// One-time setup: fetches the look from the third-party `cartoon-3d-short` skill (mromidev/claude-animated-shorts, MIT)
// and lays it next to our scene, crowd and film code. Nothing of the skill is stored in this repository.
//
//   node setup.mjs            copies templates/bridge/*.ts  ->  src/videos/openhouse/skill/   and adds our two props to toon.ts
//
// Where it looks for the skill (first hit wins):
//   $CARTOON3D_SKILL_DIR, <kit>/third_party/claude-animated-shorts, <kit>/.claude/skills/cartoon-3d-short,
//   ~/.claude/skills/cartoon-3d-short.     Get it with: install-skills.ps1 (it is pinned in skills.lock.json).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
let kit = HERE;
while (!fs.existsSync(path.join(kit, "tools", "kitconfig.py")) && path.dirname(kit) !== kit) kit = path.dirname(kit);

const candidates = [
  process.env.CARTOON3D_SKILL_DIR,
  path.join(kit, "third_party", "claude-animated-shorts"),
  path.join(kit, ".claude", "skills", "cartoon-3d-short"),
  path.join(os.homedir(), ".claude", "skills", "cartoon-3d-short"),
].filter(Boolean);
const skill = candidates.find((d) => fs.existsSync(path.join(d, "templates", "bridge", "toon.ts")));
if (!skill) {
  console.error("cartoon-3d-short skill not found. Looked in:\n  " + candidates.join("\n  ") + "\nRun install-skills.ps1 first, or set CARTOON3D_SKILL_DIR.");
  process.exit(1);
}
const from = path.join(skill, "templates", "bridge");
const to = path.join(HERE, "src", "videos", "openhouse", "skill");
fs.mkdirSync(to, { recursive: true });

// Bridge.tsx is the skill's own film and is not needed. These twelve modules are the look: ink, lens blur, grade,
// two-tone shading, paint, houses (build), the pen that draws the characters (toon), the card cast and the lights.
const FILES = ["build", "cardshade", "cast", "grade", "ink", "lensblur", "lights", "paint", "shade", "story", "toon", "world"];
for (const f of FILES) {
  const src = fs.readFileSync(path.join(from, f + ".ts"), "utf8").replace(/\r\n/g, "\n");
  fs.writeFileSync(path.join(to, f + ".ts"), src);
}

// Our additions to toon.ts: two held props, a paper coffee cup and a house key (about 20 lines).
const toonPath = path.join(to, "toon.ts");
let toon = fs.readFileSync(toonPath, "utf8");
const once = (needle, replacement) => {
  const n = toon.split(needle).length - 1;
  if (n !== 1) throw new Error(`toon.ts patch: expected one match for ${JSON.stringify(needle.slice(0, 60))}, found ${n}. The skill changed; adjust setup.mjs.`);
  toon = toon.replace(needle, () => replacement);
};
once('export type Prop = null | "icecream" | "shako" | ["hammer", number];',
     'export type Prop = null | "icecream" | "coffee" | "key" | "shako" | ["hammer", number];');
once('} else if (prop === "icecream") {\n      const S = sh(1);',
     '} else if (prop === "icecream" || prop === "coffee") {\n      const S = sh(1);');
once('      p.dot(hx, hy, 5.5 * u);\n    } else if (Array.isArray(prop)) {',
`      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "coffee") {
      // paper cup held out in front: white body, brown sleeve, dark lid, two wisps of steam
      p.poly([[hx - 15 * u, hy - 30 * u], [hx + 15 * u, hy - 30 * u], [hx + 11 * u, hy + 12 * u], [hx - 11 * u, hy + 12 * u]], "#f6f1e6", 2 * u);
      p.poly([[hx - 14 * u, hy - 20 * u], [hx + 14 * u, hy - 20 * u], [hx + 12.5 * u, hy - 2 * u], [hx - 12.5 * u, hy - 2 * u]], "#b9774a", 1.4 * u);
      p.poly([[hx - 17 * u, hy - 36 * u], [hx + 17 * u, hy - 36 * u], [hx + 15 * u, hy - 30 * u], [hx - 15 * u, hy - 30 * u]], "#3a2a26", 1.6 * u);
      p.stroke([[hx - 5 * u, hy - 42 * u], [hx - 9 * u, hy - 52 * u], [hx - 3 * u, hy - 62 * u]], 2.2 * u, "#e7edf5");
      p.stroke([[hx + 6 * u, hy - 42 * u], [hx + 2 * u, hy - 52 * u], [hx + 8 * u, hy - 62 * u]], 2.2 * u, "#e7edf5");
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop)) {`);
once('  if (prop === "shako") { // carried by the left hand',
`  if (prop === "key" && wave !== undefined) { // a house key held high by the raised hand
    const [hx, hy] = arms[arms.length - 1].pts[2], gold = "#f2c230";
    p.poly([[hx - 4 * u, hy - 26 * u], [hx + 4 * u, hy - 26 * u], [hx + 4 * u, hy + 18 * u], [hx + 12 * u, hy + 18 * u], [hx + 12 * u, hy + 12 * u], [hx + 4 * u, hy + 12 * u], [hx + 4 * u, hy + 5 * u], [hx + 10 * u, hy + 5 * u], [hx + 10 * u, hy - 1 * u], [hx - 4 * u, hy - 1 * u]], gold, 1.6 * u);
    p.ell(hx, hy - 40 * u, 14 * u, 14 * u, gold, 2 * u);
    p.ell(hx, hy - 40 * u, 5.5 * u, 5.5 * u, "#ffffff", 1.4 * u);
    p.dot(hx, hy - 2 * u, 5.5 * u);
  }
  if (prop === "shako") { // carried by the left hand`);
fs.writeFileSync(toonPath, toon);

let rev = "unknown";
try { rev = execFileSync("git", ["-C", skill, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch {}
fs.writeFileSync(path.join(to, "SOURCE.txt"),
  `Copied by setup.mjs from ${skill}\ncommit ${rev}\n` +
  "The skill is MIT licensed (c) 2026 Mr omi: https://github.com/mromidev/claude-animated-shorts\n" +
  "This folder is git-ignored on purpose: it is a download, not part of this repository.\n");
console.log(`skill templates copied (${FILES.length} files, commit ${rev.slice(0, 8)}) -> ${path.relative(HERE, to)}`);
console.log("next: npm install && npm run check && node scripts/design-stills.mjs design hook:0 0.5");
