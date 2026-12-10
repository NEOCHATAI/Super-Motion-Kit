// usage: node scripts/design-stills.mjs <outDir> <view[:n[:frame]],view...> [scale]
// Phase 1 style frames (composition "Design", src/videos/openhouse/Design.tsx): one still per view, with n = how many
// instances the crowd gets. Prints wall time per still and the STATS line (draw calls, instances).
// Example: node scripts/design-stills.mjs design hook:0,one:0,party:0,concert:0,jam:0,back:0 1
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import { browserExecutable, chromiumOptions } from "./_env.mjs";

const [outDir, list, scale = "1"] = process.argv.slice(2);
if (!outDir || !list) { console.error("usage: node scripts/design-stills.mjs <outDir> <view[:n[:frame]],...> [scale]"); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
let stats = "";
const onBrowserLog = (l) => { if (l.text.startsWith("STATS")) stats = l.text; else if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 600)); };
for (const item of list.split(",")) {
  const [view, n = "0", frame = "12"] = item.split(":");
  const inputProps = { view, n: Number(n) };
  const composition = await selectComposition({ serveUrl, inputProps, id: "Design", browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
  const t0 = Date.now(); stats = "";
  const out = path.join(outDir, `${view}${Number(n) ? "_n" + n : ""}.jpg`);
  await renderStill({ composition, serveUrl, inputProps, frame: Number(frame), output: out, imageFormat: "jpeg", jpegQuality: 90, scale: Number(scale), browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
  console.log(item, ((Date.now() - t0) / 1000).toFixed(1) + "s", stats);
}
