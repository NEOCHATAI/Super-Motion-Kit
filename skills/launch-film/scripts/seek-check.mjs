#!/usr/bin/env node
// seek-check.mjs — prove one HyperFrames frame is seek-safe and hits its cues, in headless Chrome, with no dependencies.
//
// The renderer seeks frame-by-frame in any order, so a frame must look identical at time t no matter how you got there.
// This loads the frame's <template> alone (served from the project root so assets/... resolves), then:
//   1. seeks every --times value forward, reverse, shuffled and from a fresh load → any element whose computed
//      opacity / transform / filter / clip-path / visibility differs is a seek-safety bug (keyframe arrays, set() order,
//      springs on opacity, Math.random…)
//   2. for every --cues value compares t−4 ms with t+40 ms → "nothing starts on this cue" is a sync bug
//   3. reports console errors, timeline length vs the root's data-duration, and text leaving the --inset safe area
//   4. --shots <dir> saves a PNG per time + contact-sheet.jpg (needs ffmpeg) for you to LOOK at
//
// usage: node seek-check.mjs --project <dir> --frame compositions/frames/03-x.html --times 0,0.5,1.2 [--cues 0,0.684]
//                            [--shots out/] [--inset 56] [--chrome <path>]
// Exit code 1 on seek mismatches, page errors or a timeline/duration mismatch. Stops only the Chrome it started (by PID).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execSync, execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const PROJECT = path.resolve(opt('project', '.'));
const FRAME = opt('frame');
if (!FRAME) { console.error('usage: node seek-check.mjs --project <dir> --frame compositions/frames/NN-x.html --times 0,0.5 [--cues ...] [--shots dir]'); process.exit(2); }
const nums = (s) => (s ? s.split(',').map(Number).filter(Number.isFinite) : []);
const CUES = nums(opt('cues'));
let TIMES = [...new Set([...nums(opt('times')), ...CUES])].sort((a, b) => a - b);
const INSET = Number(opt('inset', 56));
// the stage size comes from the frame's root (1920×1080 landscape, 1080×1920 vertical, …)
const SRC_HTML = fs.readFileSync(path.resolve(PROJECT, FRAME), 'utf8');
const W = Number((/data-width="(\d+)"/.exec(SRC_HTML) || [0, 1920])[1]);
const H = Number((/data-height="(\d+)"/.exec(SRC_HTML) || [0, 1080])[1]);
const SHOTS = opt('shots');
const PORT = 8800 + (process.pid % 400), DBG = 9300 + (process.pid % 400);

function findChrome() {
  const c = [opt('chrome'), process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  const hit = c.find((p) => { try { return fs.existsSync(p); } catch { return false; } });
  if (!hit) throw new Error('Chrome not found — pass --chrome <path> or set CHROME_PATH');
  return hit;
}

const HARNESS = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000;width:${W}px;height:${H}px;overflow:hidden}</style></head><body><script>
window.__errors=[];window.addEventListener('error',function(e){__errors.push(String(e.message||e));});
(async function(){
  var src=new URLSearchParams(location.search).get('frame');
  var html=await (await fetch('/'+src)).text();
  var holder=document.createElement('div');holder.innerHTML=html;
  var t=holder.querySelector('template'); if(!t){__errors.push('file is not a <template> fragment');window.__ready=1;return;}
  var frag=t.content.cloneNode(true), scripts=[].slice.call(frag.querySelectorAll('script'));
  scripts.forEach(function(s){s.remove();}); document.body.appendChild(frag);
  for (var i=0;i<scripts.length;i++){ var s=scripts[i]; await new Promise(function(res){ var n=document.createElement('script');
    if(s.getAttribute('src')){ n.src=s.getAttribute('src'); n.onload=res; n.onerror=function(){__errors.push('failed to load '+n.src);res();}; document.body.appendChild(n); }
    else { n.textContent=s.textContent; document.body.appendChild(n); res(); } }); }
  await document.fonts.ready;
  await Promise.all([].slice.call(document.images).map(function(im){return im.complete?0:new Promise(function(r){im.onload=im.onerror=r;});}));
  var root=document.querySelector('[data-composition-id]'); window.__id=root&&root.getAttribute('data-composition-id');
  window.__rootDur=root?Number(root.getAttribute('data-duration')):NaN; window.__tl=(window.__timelines||{})[window.__id];
  if(!window.__tl) __errors.push('no window.__timelines["'+window.__id+'"]');
  window.__ready=1;
})().catch(function(e){__errors.push(String(e));window.__ready=1;});
window.__seek=function(t){ window.__tl.seek(t,false); return 1; };
window.__sig=function(){ var out={}; var r=document.querySelector('[data-composition-id]'); if(!r) return out;
  var n=function(v){return String(v).replace(/-?\\d+\\.?\\d*(e-?\\d+)?/g,function(m){var x=+m;return Math.abs(x)<5e-4?'0':x.toFixed(3);}).replace('matrix(1.000, 0, 0, 1.000, 0, 0)','none');};
  r.querySelectorAll('*').forEach(function(el,i){ var cs=getComputedStyle(el), key=(el.id||el.tagName.toLowerCase()+'#'+i);
    if(parseFloat(cs.opacity)===0||cs.visibility==='hidden'||cs.display==='none'){ out[key]='hidden'; return; } /* invisible: its transform can't be seen */
    out[key]=[n(cs.opacity),n(cs.transform),n(cs.filter),n(cs.clipPath)].join(' | '); });
  return out; };
window.__textOut=function(inset){ var bad=[]; var r=document.querySelector('[data-composition-id]'); if(!r) return bad;
  var eff=function(el){var o=1;while(el&&el.nodeType===1){o*=parseFloat(getComputedStyle(el).opacity);el=el.parentElement;}return o;};
  r.querySelectorAll('*').forEach(function(el){ var own=[].some.call(el.childNodes,function(c){return c.nodeType===3&&c.textContent.trim();}); if(!own) return;
    if(el.closest('[data-layout-allow-overflow]')) return;
    var b=el.getBoundingClientRect(); if(!b.width||eff(el)<0.5) return;
    if(b.left<inset-1||b.top<inset-1||b.right>${W}-inset+1||b.bottom>${H}-inset+1) bad.push((el.id||el.textContent.trim().slice(0,24))+' ['+[b.left,b.top,b.right,b.bottom].map(Math.round).join(',')+']'); });
  return bad; };
</script></body></html>`;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/__seek.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(HARNESS); return; }
  const file = path.resolve(PROJECT, '.' + u);
  if (!file.toLowerCase().startsWith(PROJECT.toLowerCase())) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'seek-check-'));
const chrome = spawn(findChrome(), ['--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${W},${H}`,
  '--disable-background-timer-throttling', 'about:blank'], { stdio: 'ignore' });
const stopChrome = () => {
  try { if (process.platform === 'win32') execSync(`taskkill /PID ${chrome.pid} /T /F`, { stdio: 'ignore' }); else process.kill(chrome.pid); } catch {}
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
};
let exitCode = 0;
try {
  let targets;
  for (let i = 0; i < 80; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${DBG}/json`)).json(); if (targets.some((t) => t.type === 'page')) break; } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { const { r, j } = pending.get(d.id); pending.delete(d.id); d.error ? j(new Error(JSON.stringify(d.error))) : r(d.result); } };
  const send = (method, params = {}) => new Promise((r, j) => { const i = ++id; pending.set(i, { r, j }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const load = async () => {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/__seek.html?frame=${encodeURIComponent(FRAME.replace(/\\/g, '/'))}` });
    for (let i = 0; i < 200; i++) { await new Promise((r) => setTimeout(r, 100)); try { if (await ev('window.__ready')) return; } catch {} }
    throw new Error('frame never became ready');
  };
  await load();
  const errors = await ev('window.__errors');
  const info = await ev('({id: window.__id, root: window.__rootDur, tl: window.__tl ? window.__tl.duration() : null})');
  if (!TIMES.length && info.root) TIMES = Array.from({ length: 13 }, (_, i) => +((info.root * i) / 12).toFixed(3));
  console.log(`frame     ${FRAME}  id=${info.id}  root data-duration=${info.root}  timeline=${info.tl?.toFixed(3)}`);
  if (info.tl != null && Math.abs(info.tl - info.root) > 0.01) { console.log(`✗ timeline length ${info.tl.toFixed(3)} ≠ data-duration ${info.root} (pin it: tl.to({}, {duration: D}, 0))`); exitCode = 1; }
  if (errors.length) { console.log('✗ page errors:\n  ' + errors.join('\n  ')); exitCode = 1; }

  const sigAt = async (t) => { await ev(`window.__seek(${t})`); return ev('window.__sig()'); };
  const fwd = {};
  for (const t of TIMES) fwd[t] = await sigAt(t);
  const diffs = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]);
  const report = [];
  const compare = async (name, order) => {
    let bad = 0;
    for (const t of order) { const s = await sigAt(t); const d = diffs(fwd[t], s); if (d.length) { bad++; report.push(`${name} t=${t}: ${d.length} el differ, e.g. ${d.slice(0, 3).map((k) => `${k} [${fwd[t][k]}] vs [${s[k]}]`).join('; ')}`); } }
    console.log(`${bad ? '✗' : '✓'} ${name.padEnd(9)} ${TIMES.length - bad}/${TIMES.length} times identical to forward`);
    if (bad) exitCode = 1;
  };
  await compare('reverse', [...TIMES].reverse());
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  await compare('shuffled', [...TIMES].sort(() => rnd() - 0.5));
  let coldBad = 0; const coldTimes = TIMES.filter((_, i) => i % Math.max(1, Math.floor(TIMES.length / 5)) === 0).slice(0, 6);
  for (const t of coldTimes) { await load(); const s = await sigAt(t); const d = diffs(fwd[t], s); if (d.length) { coldBad++; report.push(`fresh-load t=${t}: ${d.slice(0, 3).join(', ')}`); } }
  console.log(`${coldBad ? '✗' : '✓'} fresh-load ${coldTimes.length - coldBad}/${coldTimes.length} direct jumps identical`);
  if (coldBad) exitCode = 1;
  report.slice(0, 12).forEach((l) => console.log('   ' + l));

  for (const c of CUES) {
    const before = await sigAt(Math.max(0, c - 0.004)), after = await sigAt(c + 0.04);
    const n = diffs(before, after).length;
    console.log(`${n ? '✓' : '⚠'} cue ${c.toFixed(3)}  ${n ? n + ' elements start moving' : 'NOTHING starts on this cue'}`);
  }
  const out = new Set();
  for (const t of TIMES) { await ev(`window.__seek(${t})`); for (const b of await ev(`window.__textOut(${INSET})`)) out.add(`t=${t} ${b}`); }
  if (out.size) console.log(`⚠ text outside the ${INSET}px inset (fine only for intentional slams/crops — mark those data-layout-allow-overflow):\n   ` + [...out].slice(0, 10).join('\n   '));
  else console.log(`✓ inset     all visible text inside ${INSET}px at every sampled time`);

  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const files = [];
    for (const t of TIMES) {
      await ev(`window.__seek(${t})`);
      const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 1 } });
      const f = path.join(SHOTS, `t-${String(t.toFixed(3)).padStart(7, '0')}.png`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); files.push(f);
    }
    try {
      const cols = 4, rows = Math.ceil(files.length / cols);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-pattern_type', 'glob', '-i', path.join(SHOTS, 't-*.png').replace(/\\/g, '/'), '-vf', `scale=480:-1,tile=${cols}x${rows}:padding=6`, '-frames:v', '1', path.join(SHOTS, 'contact-sheet.jpg')], { stdio: 'ignore' });
    } catch {
      try { execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}:v]scale=480:-1[v${i}]`).join(';') + ';' + files.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${files.length}:layout=` + files.map((_, i) => `${(i % 4) * 480}_${Math.floor(i / 4) * Math.round((480 * H) / W)}`).join('|') + ':fill=black', '-frames:v', '1', path.join(SHOTS, 'contact-sheet.jpg')], { stdio: 'ignore' }); } catch {}
    }
    console.log(`shots     ${files.length} PNGs${fs.existsSync(path.join(SHOTS, 'contact-sheet.jpg')) ? ' + contact-sheet.jpg' : ''} in ${SHOTS}`);
  }
  ws.close();
} catch (e) {
  console.error('✗ harness error:', e.message); exitCode = 1;
} finally {
  stopChrome(); server.close();
}
process.exit(exitCode);
