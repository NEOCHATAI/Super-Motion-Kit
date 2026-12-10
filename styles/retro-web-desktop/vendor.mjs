// Copies GSAP into hf/assets/lib (it is not committed). Run once after `npm install` at the kit root:
//   node styles/retro-web-desktop/vendor.mjs [path-to-node_modules]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const nm = path.resolve(process.argv[2] || path.join(here, "..", "..", "node_modules"));
const from = path.join(nm, "gsap", "dist", "gsap.min.js");
if (!fs.existsSync(from)) { console.error(`gsap not found at ${from}. Run "npm install" in the kit root first.`); process.exit(1); }
const to = path.join(here, "hf", "assets", "lib", "gsap.min.js");
fs.mkdirSync(path.dirname(to), { recursive: true });
fs.copyFileSync(from, to);
console.log("copied", path.relative(process.cwd(), to));
