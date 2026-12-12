#!/usr/bin/env node
// Super-Motion-Kit installer for macOS and Linux (EXPERIMENTAL: written for Mac, only the platform-neutral
// parts have been run, on Windows). Windows users: use install.ps1. Safe to run again. It never signs in anywhere,
// never accepts a licence for you and never spends money.
//
//   bash install.sh --dir ~/super-motion            (checks Node, then runs this file)
//   node tools/install.mjs --dir ~/super-motion
//
// Options: --global            also link the skills into ~/.claude/skills (never replaces an existing entry)
//          --skip-nc           leave out repositories that have non-commercial parts
//          --skip-extras       leave out the optional style and craft libraries (about 600 MB)
//          --skip-skills       do not fetch third-party skills
//          --skip-deps         copy files and fetch skills only
//          --with-product-film also install the Remotion packages for styles/product-film (read Remotion's licence first)
//          --yes               answer yes when offering to install a missing tool with Homebrew
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WIN = process.platform === 'win32';
const MAC = process.platform === 'darwin';
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const problems = [];
const todo = [];

// On Windows only npm and npx are .cmd files that need a shell; everything else runs directly so paths with spaces stay intact.
const sh = (cmd) => WIN && (cmd === 'npm' || cmd === 'npx');
const run = (cmd, args, o = {}) => spawnSync(cmd, args, { stdio: 'inherit', shell: sh(cmd), ...o });
const out = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', shell: sh(cmd), ...o }); return r.status === 0 ? String(r.stdout).trim() : null; };
const has = (cmd) => out(WIN ? 'where' : 'which', [cmd]) !== null;
const step = (t) => console.log(`\n== ${t}`);
const expand = (p) => path.resolve(p.replace(/^~(?=$|[\\/])/, os.homedir()));

async function ask(q) {
  if (flag('--yes')) return true;
  if (!process.stdin.isTTY) return false;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const a = (await rl.question(`  ${q} (y/N) `)).trim().toLowerCase();
  rl.close();
  return a === 'y' || a === 'yes';
}

let DIR = opt('--dir');
if (!DIR) {
  if (!process.stdin.isTTY) { console.log('Run again with:  --dir <folder>'); process.exit(2); }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  DIR = (await rl.question('Install into which folder? (needs several GB free; example ~/super-motion) ')).trim();
  rl.close();
}
if (!DIR) process.exit(2);
DIR = expand(DIR);
const same = DIR.toLowerCase() === SOURCE.toLowerCase();
if (!same && (DIR + path.sep).toLowerCase().startsWith((SOURCE + path.sep).toLowerCase())) { console.log('Choose a folder outside the downloaded kit.'); process.exit(2); }
fs.mkdirSync(DIR, { recursive: true });

// ------------------------------------------------------------ 1. copy the kit
step(`Copying the kit into ${DIR}`);
const SKIP = new Set(['.git', '.venv', 'node_modules', 'third_party', '.cache', '.claude', 'projects', 'FINAL VIDEOS']);
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function walk(dir, rel = '') {
  let files = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) files = files.concat(walk(path.join(dir, e.name), r));
    else if (e.isFile() && r !== 'kit.config.json') files.push(r);
  }
  return files;
}
if (same) console.log('  installing in place');
else {
  const manifestPath = path.join(DIR, '.kit-manifest.json');
  const old = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
  const next = {}; const kept = [];
  const files = walk(SOURCE);
  for (const rel of files) {
    const src = path.join(SOURCE, rel); const dest = path.join(DIR, rel);
    const h = sha(src);
    if (fs.existsSync(dest)) {
      const have = sha(dest);
      if (have !== h && have !== old[rel]) { kept.push(rel); next[rel] = old[rel]; continue; }
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    next[rel] = h;
  }
  fs.writeFileSync(manifestPath, JSON.stringify(next, null, 1));
  console.log(`  ${files.length} files`);
  if (kept.length) console.log(`  kept your edited versions of: ${kept.join(', ')}`);
}
fs.mkdirSync(path.join(DIR, 'projects'), { recursive: true });
fs.mkdirSync(path.join(DIR, 'sound', 'packs'), { recursive: true });
const cfg = path.join(DIR, 'kit.config.json');
if (!fs.existsSync(cfg)) fs.copyFileSync(path.join(DIR, 'kit.config.example.json'), cfg);

// ------------------------------------------------------------ 2. system tools
step('Checking system tools');
async function offerBrew(label, formula) {
  if (!has('brew')) return;
  if (await ask(`${label} is missing. Install it with Homebrew now (brew install ${formula})?`)) run('brew', ['install', formula]);
}
if (!has('git')) await offerBrew('Git', 'git');
if (!has('node')) await offerBrew('Node.js', 'node');
if (!has('ffmpeg')) await offerBrew('ffmpeg', 'ffmpeg');
if (!has('uv') && !findPython()) await offerBrew('Python 3.12', 'python@3.12');

function findPython() {
  for (const c of ['python3.12', 'python3.11', 'python3.13', 'python3.10', 'python3', 'python']) {
    const v = out(c, ['-c', 'import sys; print(sys.version_info[0]*100+sys.version_info[1])']);
    if (v && +v >= 310 && +v <= 313) return c;
  }
  return null;
}
const haveGit = has('git');
let haveNode = false;
const nodeMajor = +process.versions.node.split('.')[0];
if (nodeMajor >= 22) haveNode = true; else problems.push(`Node ${nodeMajor} found; HyperFrames needs Node 22 or newer (brew install node).`);
if (!haveGit) problems.push('Git is not on PATH (brew install git, or install Xcode command line tools).');
if (!has('ffmpeg') || !has('ffprobe')) problems.push('ffmpeg and ffprobe are not on PATH (brew install ffmpeg).');

// ------------------------------------------------------------ 3. skills
const lock = JSON.parse(fs.readFileSync(path.join(SOURCE, 'skills.lock.json'), 'utf8'));
const third = path.join(DIR, 'third_party');
const skillDir = path.join(DIR, '.claude', 'skills');
function git(...a) { return out('git', a); }
function head(p) { return out('git', ['-C', p, 'rev-parse', 'HEAD']) || ''; }
function syncRepo(repo) {
  const p = path.join(third, repo.name);
  if (fs.existsSync(path.join(p, '.git'))) {
    if (head(p) === repo.commit) { console.log(`  ok       ${repo.name}`); return true; }
    const dirty = out('git', ['-C', p, 'status', '--porcelain', '--untracked-files=no']);
    if (dirty && head(p)) { console.warn(`  ${repo.name} has local changes; left as it is.`); return true; }
  } else if (fs.existsSync(p)) { console.warn(`  ${p} exists but is not a git clone; left as it is.`); return false; }
  else {
    fs.mkdirSync(p, { recursive: true });
    git('init', '-q', p); git('-C', p, 'config', 'core.longpaths', 'true'); git('-C', p, 'remote', 'add', 'origin', repo.url);
  }
  if (repo.sparse) git('-C', p, 'sparse-checkout', 'set', repo.sparse);
  console.log(`  fetching ${repo.name} @ ${repo.commit.slice(0, 8)}`);
  const f = spawnSync('git', ['-C', p, 'fetch', '-q', '--depth', '1', 'origin', repo.commit], { stdio: 'inherit' });
  if (f.status !== 0) return false;
  return spawnSync('git', ['-C', p, 'checkout', '-q', '--detach', 'FETCH_HEAD'], { stdio: 'inherit' }).status === 0;
}
function link(root, name, target) {
  const l = path.join(root, name);
  try {
    const st = fs.lstatSync(l);
    if (st.isSymbolicLink() && path.resolve(path.dirname(l), fs.readlinkSync(l)) === path.resolve(target)) return;
    console.warn(`  ${l} already exists; not replaced.`); return;
  } catch { /* does not exist */ }
  fs.symlinkSync(target, l, 'junction');
}
if (!flag('--skip-skills')) {
  step('Fetching third-party skills');
  if (!haveGit) problems.push('Skills skipped because Git is missing.');
  else {
    fs.mkdirSync(third, { recursive: true }); fs.mkdirSync(skillDir, { recursive: true });
    const roots = [skillDir];
    if (flag('--global')) { const u = path.join(os.homedir(), '.claude', 'skills'); fs.mkdirSync(u, { recursive: true }); roots.push(u); }
    const failed = [];
    console.log('Third-party skills (each keeps its own licence):');
    for (const repo of lock.repos) {
      if (flag('--skip-extras') && repo.group === 'extras') { console.log(`  skipped  ${repo.name} (optional extra)`); continue; }
      if (flag('--skip-nc') && repo.nc) { console.log(`  skipped  ${repo.name} (has non-commercial parts)`); continue; }
      if (!syncRepo(repo)) { failed.push(repo.name); continue; }
      console.log(`           licence: ${repo.licence}${repo.nc ? '   <-- HAS NON-COMMERCIAL PARTS' : ''}`);
      for (const [skill, sub] of Object.entries(repo.skills || {})) {
        const target = sub === '.' ? path.join(third, repo.name) : path.join(third, repo.name, sub);
        if (!fs.existsSync(target)) { console.warn(`  missing folder for skill ${skill}`); failed.push(skill); continue; }
        for (const r of roots) link(r, skill, target);
      }
    }
    console.log("This kit's own skills:");
    for (const e of fs.readdirSync(path.join(DIR, 'skills'), { withFileTypes: true }).filter((e) => e.isDirectory())) {
      for (const r of roots) link(r, e.name, path.join(DIR, 'skills', e.name));
      console.log(`  linked   ${e.name}`);
    }
    if (failed.length) problems.push(`Some skills did not install (${failed.join(', ')}). Check your connection and run this again.`);
    // two Apache-2.0 helper files the product film needs
    const fx = path.join(third, 'video-shotcraft', 'demos', '_fixtures');
    if (fs.existsSync(fx)) for (const f of ['Motion.tsx', 'Polish.tsx']) {
      const dest = path.join(DIR, 'styles', 'product-film', 'src', 'fx'); fs.mkdirSync(dest, { recursive: true });
      fs.copyFileSync(path.join(fx, f), path.join(dest, f));
    }
    const lemo = path.join(third, 'lemo-opuscar'); const settings = path.join(DIR, '.claude', 'settings.json');
    if (fs.existsSync(lemo) && !fs.existsSync(settings)) {
      fs.writeFileSync(settings, JSON.stringify({ env: { LEMO_OPUSCAR_HOME: lemo.replace(/\\/g, '/') } }, null, 2));
      console.log('  wrote .claude/settings.json (sets LEMO_OPUSCAR_HOME for this workspace)');
    }
  }
}

// ------------------------------------------------------------ 4. dependencies
if (!flag('--skip-deps')) {
  step('Python environment');
  const venv = path.join(DIR, '.venv');
  const venvPy = path.join(venv, WIN ? 'Scripts' : 'bin', WIN ? 'python.exe' : 'python');
  if (!fs.existsSync(venvPy)) {
    if (has('uv')) run('uv', ['venv', '--python', '3.12', venv]);
    else { const py = findPython(); if (py) run(py, ['-m', 'venv', venv]); }
  }
  if (fs.existsSync(venvPy)) {
    const req = path.join(DIR, 'requirements.txt');
    const r = has('uv') ? run('uv', ['pip', 'install', '--python', venvPy, '-r', req]) : run(venvPy, ['-m', 'pip', 'install', '-q', '-r', req]);
    if (r.status !== 0) problems.push('Python packages failed to install.');
  } else problems.push('No usable Python (3.10 to 3.13) found (brew install python@3.12).');

  step('Node packages and headless browser');
  if (haveNode) {
    const inDir = { cwd: DIR };
    if (run('npm', ['install', '--no-audit', '--no-fund'], inDir).status !== 0) problems.push('npm install failed.');
    else {
      if (run('npx', ['playwright', 'install', 'chromium'], inDir).status !== 0) problems.push('The headless browser did not install: npx playwright install chromium');
      run('node', ['tools/vendor_libs.mjs'], inDir);
      for (const v of ['retro-web-desktop', 'split-flap-board', 'iso-data-map']) {
        if (run('node', [path.join('styles', v, 'vendor.mjs')], inDir).status !== 0) problems.push(`styles/${v}/vendor.mjs failed (it copies GSAP or three.js into the style).`);
      }
    }
    if (flag('--with-product-film')) {
      if (run('npm', ['install', '--no-audit', '--no-fund'], { cwd: path.join(DIR, 'styles', 'product-film') }).status !== 0) problems.push('Remotion packages failed to install.');
    }
  } else problems.push('Node packages skipped because Node 22+ is missing.');
}

// ------------------------------------------------------------ 5. what is left
const vs = 'https://github.com/VoiceStudio-Labs/VoiceStudio/releases/tag/v0.5.10';
todo.push('Claude Code: install it and sign in with your own account (https://claude.com/claude-code). Open it in the workspace folder.');
todo.push('ElevenLabs (optional, the only outside API that improves quality): create your own account, add the ElevenLabs plugin in Claude Code (/plugin), sign in yourself. A PAID plan is needed before you publish anything: see ELEVENLABS.md. The free local narrator works fine without it.');
todo.push('Sound effects: download the free packs listed in sound/SOURCES.md and unzip them into sound/packs. Read each licence.');
todo.push(MAC
  ? 'Music (optional): ACE-Step on a Mac (Apple Silicon, no NVIDIA GPU) is UNTESTED and may be slow or unsupported. Try it only if you are curious: cd third_party/ACE-Step-1.5 ; uv sync ; uv run acestep-download (more than 10 GB). Otherwise use another music source.'
  : 'Music (optional, NVIDIA GPU with 8 GB): cd third_party/ACE-Step-1.5 ; uv sync ; uv run acestep-download ; uv run acestep-download --model acestep-5Hz-lm-0.6B --skip-main (more than 10 GB)');
todo.push('Exact word timing (optional, recommended for launch and brand films): uv venv .venv-whisperx --python 3.12 ; uv pip install --python .venv-whisperx/bin/python whisperx (about 3 GB with PyTorch; used by skills/launch-craft).');
todo.push('First use also downloads: the Whisper speech model (word timings) and a cut-out model (photo styles). HyperFrames is fetched by npx the first time you render.');
todo.push(`Local narrator (the free voice): install VoiceStudio yourself (tested on Windows: v0.5.10, ${vs}; the same release has ${MAC ? 'Mac (arm64 and x64) ' : ''}builds), open its Model Catalogue and accept the model licences yourself. Then put its CLI path in kit.config.json (VOICESTUDIO_CLI). On a Mac the CLI sits inside the app bundle: look inside VoiceStudio.app (Contents/Resources). Mac is untested.`);
if (!flag('--with-product-film')) todo.push('Product film (optional): read https://www.remotion.dev/license then run this installer again with --with-product-film.');
todo.push('Licences: read LICENSES.md. Some skills and models are non-commercial.');

step('Still manual');
todo.forEach((t, i) => console.log(`  [ ] ${i + 1}. ${t}`));
if (problems.length) { console.log('\nProblems:'); problems.forEach((p) => console.log(`  ! ${p}`)); }
console.log(`\n${problems.length ? 'Finished with problems above.' : 'Done.'} Workspace: ${DIR}`);
console.log(`Open Claude Code in that folder and say: make my first video.${MAC ? '\n(macOS support is EXPERIMENTAL: please report what breaks.)' : ''}`);
process.exit(problems.length ? 1 : 0);
