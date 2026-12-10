// usage: node scripts/render.mjs <out.mp4> [startFrame endFrame]
// Renders the silent picture of the "OpenHouse" composition (1080x1920, 30 fps). Take the shared render lock first
// (CLAUDE.md: one heavy render at a time). Mux the mix with: tools/finish.py.
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
import { browserExecutable, chromiumOptions, onBrowserLog } from "./_env.mjs";

const [out, a, b] = process.argv.slice(2);
if (!out) { console.error("usage: node scripts/render.mjs <out.mp4> [startFrame endFrame]"); process.exit(2); }
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, inputProps: {}, id: "OpenHouse", browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog });
const t0 = Date.now();
await renderMedia({
  composition, serveUrl, codec: "h264", crf: 16, outputLocation: out, concurrency: 2, browserExecutable, chromiumOptions, timeoutInMilliseconds: 300000, onBrowserLog,
  ...(a !== undefined ? { frameRange: [Number(a), Number(b)] } : {}),
  onProgress: ({ renderedFrames, encodedFrames }) => { if (renderedFrames % 60 === 0) console.log("frames", renderedFrames, encodedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); },
});
console.log("done", ((Date.now() - t0) / 1000).toFixed(0) + "s");
