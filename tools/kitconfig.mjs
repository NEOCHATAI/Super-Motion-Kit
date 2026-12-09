// Shared settings for the Node scripts. Same rules as kitconfig.py:
// environment variable, then kit.config.json at the kit root, then the default.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "kit.config.json");
const CFG = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8").replace(/^\uFEFF/, "")) : {};
export const get = (name, def = "") => process.env[name] || CFG[name] || def;
const abs = (name, def) => path.resolve(ROOT, get(name, def));
export const SFX_DIR = abs("KIT_SFX_DIR", "sound/packs");
/** Options for playwright's chromium.launch(). Set KIT_CHROME only if you want a specific browser. */
export const launchOptions = (extra = {}) => (get("KIT_CHROME") ? { executablePath: get("KIT_CHROME"), ...extra } : { ...extra });

/** Find a sound effect by file name: first in the local folders given, then anywhere under SFX_DIR. */
export function findSfx(name, local = []) {
  for (const d of local) { const p = path.join(d, name); if (fs.existsSync(p)) return p; }
  const stack = [SFX_DIR];
  while (stack.length) {
    const d = stack.pop();
    if (!fs.existsSync(d)) continue;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) stack.push(path.join(d, e.name));
      else if (e.name === name) return path.join(d, e.name);
    }
  }
  throw new Error(`sound effect "${name}" not found. See sound/SOURCES.md (looked in ${[...local, SFX_DIR].join(", ")})`);
}
