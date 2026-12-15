// Draws the film in headless Chrome and pipes the frames to ffmpeg.
//   node render.mjs stills <outDir> 0.5 2 3.2 ...
//   node render.mjs video <out.mp4> [from] [to]
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
import { existsSync } from 'node:fs';
// Chrome / Edge / Chromium: CHROME_PATH or KIT_CHROME first, then the usual places on Windows, macOS and Linux
const CHROME = [process.env.CHROME_PATH, process.env.KIT_CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean).find(p => existsSync(p));
if (!CHROME) throw new Error('Chrome not found: set CHROME_PATH to a Chrome, Edge or Chromium binary');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };

const server = http.createServer(async (req, res) => {
  const file = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split('?')[0])));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const profile = await mkdtemp(path.join(os.tmpdir(), 'collage-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-angle=d3d11',
  '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--no-first-run', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const port = await new Promise((resolve, reject) => {
  let log = '';
  chrome.stderr.on('data', d => { log += d; const m = log.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/); if (m) resolve(m[1]); });
  chrome.on('exit', () => reject(new Error('chrome closed: ' + log.slice(-600))));
});
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await once(ws, 'open');
let nextId = 0; const waiting = new Map(); const errors = [];
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url||'') + ':' + (m.params.entry.lineNumber||''));
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
});
const send = (method, params = {}) => new Promise(r => { const id = ++nextId; waiting.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async expression => {
  const m = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description || m.result.exceptionDetails.text);
  return m.result.result.value;
};
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Page.navigate', { url: `${base}/film/index.html` });
for (let i = 0; i < 100; i++) {
  await new Promise(r => setTimeout(r, 200));
  if (await evaluate('typeof window.paint === "function"')) break;
}

const grab = async (t, type) => Buffer.from((await evaluate(`window.frame(${t}, ${JSON.stringify(type)}, 0.93)`)).split(',')[1], 'base64');

try {
  await evaluate('window.ready');
  const [mode, out, ...rest] = process.argv.slice(2);
  if (mode === 'eval') { console.log(await evaluate(out)); }
  if (mode === 'stills') {
    await mkdir(out, { recursive: true });
    for (const t of rest.map(Number)) await writeFile(path.join(out, `t${t.toFixed(2).padStart(5, '0')}.jpg`), await grab(t, 'image/jpeg'));
    console.log('stills', rest.length);
  } else if (mode === 'video') {
    const dur = await evaluate('DUR');
    const from = Number(rest[0] ?? 0), to = Number(rest[1] ?? dur);
    const n = Math.round((to - from) * 60);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', '60', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '6', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = 0; f < n; f++) {
      const buf = await grab(from + f / 60, 'image/jpeg');
      if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain');
      if (f % 300 === 299) console.log(`${f + 1}/${n} frames, ${((f + 1) / ((Date.now() - t0) / 1000)).toFixed(1)} fps`);
    }
    ff.stdin.end();
    await once(ff, 'close');
    await mkdir(path.join(ROOT, 'audio'), { recursive: true });
    await writeFile(path.join(ROOT, 'audio', 'hits.json'), JSON.stringify(await evaluate('window.hits()')));
    console.log('done', out);
  }
} finally {
  if (errors.length) console.log('page errors:', errors.slice(0, 3).join('\n'));
  await send('Browser.close').catch(() => {});
  ws.close();
  server.close();
  chrome.kill();
  await new Promise(r => setTimeout(r, 500));
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
