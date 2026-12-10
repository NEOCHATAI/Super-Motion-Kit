// Copies three.js (MIT) into assets/vendor (not committed). Run once after `npm install` at the kit root:
//   node styles/iso-data-map/vendor.mjs [path-to-node_modules]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const nm = path.resolve(process.argv[2] || path.join(here, "..", "..", "node_modules"));
const dir = path.join(nm, "three");
const files = [["build/three.module.min.js", "three.module.min.js"], ["LICENSE", "three-LICENSE.txt"]];
for (const [from] of files) if (!fs.existsSync(path.join(dir, from))) { console.error(`three not found at ${path.join(dir, from)}. Run "npm install" in the kit root first (three 0.170.x).`); process.exit(1); }
fs.mkdirSync(path.join(here, "assets", "vendor"), { recursive: true });
for (const [from, to] of files) { fs.copyFileSync(path.join(dir, from), path.join(here, "assets", "vendor", to)); console.log("copied assets/vendor/" + to); }
