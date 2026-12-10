// usage: node scripts/film-stills.mjs <outDir> <seconds,seconds,...> [scale]   (composition "OpenHouse")
// Looks at the film at the given times. Scale 0.5 is enough for layout; the post chain scales with the output height.
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import { browserExecutable, chromiumOptions, onBrowserLog } from "./_env.mjs";

const [outDir, list, scale = "1"] = process.argv.slice(2);
if (!outDir || !list) { console.error("usage: node scripts/film-stills.mjs <outDir> <seconds,...> [scale]"); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, inputProps: {}, id: "OpenHouse", browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
for (const s of list.split(",")) {
  const frame = Math.round(Number(s) * composition.fps), t0 = Date.now();
  await renderStill({ composition, serveUrl, inputProps: {}, frame, output: path.join(outDir, "t" + s.replace(".", "_") + ".jpg"), imageFormat: "jpeg", jpegQuality: 90, scale: Number(scale), browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
  console.log(s, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
