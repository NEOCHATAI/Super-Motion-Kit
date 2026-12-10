// Shared by the render and still scripts: where Chrome is, and where Remotion may write its big bundles.
// KIT_CHROME (env or kit.config.json) = a Chrome / Chromium binary. Empty = Remotion downloads its own.
// KIT_REMOTION_TMP = folder for the bundles. Each bundle is a full copy of public/ and is never deleted by Remotion,
// so point it at a big drive (not the system drive). Default: .cache/remotion-tmp at the kit root.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

let root = path.dirname(fileURLToPath(import.meta.url));
while (!fs.existsSync(path.join(root, "tools", "kitconfig.py")) && path.dirname(root) !== root) root = path.dirname(root);
const cfgFile = path.join(root, "kit.config.json");
const cfg = fs.existsSync(cfgFile) ? JSON.parse(fs.readFileSync(cfgFile, "utf8").replace(/^\uFEFF/, "")) : {};
const get = (k, d = "") => process.env[k] || cfg[k] || d;

const tmp = path.resolve(root, get("KIT_REMOTION_TMP", ".cache/remotion-tmp"));
fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = tmp;

export const browserExecutable = get("KIT_CHROME") || null;
// ANGLE gives a real GPU in headless Chrome on Windows (the crowd and the post chain need it).
export const chromiumOptions = { gl: "angle" };
export const KIT_ROOT = root;
export const onBrowserLog = (l) => { if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 600)); };
