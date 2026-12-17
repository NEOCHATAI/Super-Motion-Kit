// Reads a scene's own sound events from the engine and writes a cue list in OUR format
// (tools/mix.py: "<time s>  <recorded file>  <gain dB>"), so the finished film uses recorded sounds,
// not the engine's code-made effects.
//
//   node events_to_cues.mjs <engine dir> <style id or scene.html> <aspect 16:9|9:16> <out cues.txt> [<out meta.json>]
//
// The mapping below is a STARTER (Kenney CC0 names, see sound/SOURCES.md). Listen to the result and swap
// any cue for a better recorded sound; a code-made sound never ships in a finished film.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [engine, target, aspect = "9:16", outCues, outMeta] = process.argv.slice(2);
if (!engine || !target || !outCues) {
  console.error("usage: node events_to_cues.mjs <engine dir> <style id|html> <16:9|9:16> <out cues.txt> [out meta.json]");
  process.exit(1);
}
const imp = (rel) => import(pathToFileURL(path.resolve(engine, rel)).href);
const { launchHeadlessBrowser, resolveTargetUrl } = await imp("core/render/browser.mjs");
const { startStaticServer, REPO_ROOT } = await imp("core/render/server.mjs");

// engine event name -> [recorded file, gain dB]
const MAP = {
  whoosh: ["maximize_004.ogg", -12], pop: ["select_002.ogg", -10], click: ["click_003.ogg", -14],
  keystroke: ["tick_001.ogg", -16], marker: ["tick_002.ogg", -14], paper_flip: ["scroll_002.ogg", -12],
  data_tick: ["tick_001.ogg", -16], chime: ["confirmation_001.ogg", -8], radar_ping: ["glass_002.ogg", -12],
  sub_drop: ["impactSoft_heavy_000.ogg", -6], stamp: ["impactWood_heavy_000.ogg", -6],
  glitch: ["switch_001.ogg", -14], shutter: ["click_005.ogg", -12],
  // riser: no starter file; pick a recorded riser by hand (mixkit/riser) and add the line yourself.
};

const browser = await launchHeadlessBrowser();
try {
  const resolved = resolveTargetUrl(target, "", REPO_ROOT);
  const srv = await startStaticServer({ rootDir: REPO_ROOT, extraMount: resolved.extraMount });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const page = await ctx.newPage();
  const q = resolved.extraQuery ? `&${resolved.extraQuery}` : "";
  await page.goto(`${srv.baseUrl}${resolved.urlPath}?aspect=${encodeURIComponent(aspect)}&capture=1${q}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.READY === true, null, { timeout: 12000 });
  const meta = await page.evaluate(() => ({
    ...(window.EXPLAINER_META || {}),
    duration: window.DUR || (window.EXPLAINER_META && window.EXPLAINER_META.duration) || 12,
    events: window.EV || (window.EXPLAINER_META && window.EXPLAINER_META.events) || [],
  }));
  await ctx.close();
  await srv.close();

  const lines = ["# time_s  file  gain_dB   (from the engine's own events; starter mapping, check by ear)"];
  const unmapped = new Set();
  for (const e of [...meta.events].sort((a, b) => a.t - b.t)) {
    const m = MAP[e.sfx];
    if (!m) { unmapped.add(e.sfx); lines.push(`# ${e.t.toFixed(2)}  (no recorded sound chosen for "${e.sfx}")`); continue; }
    lines.push(`${e.t.toFixed(2)}  ${m[0]}  ${Math.round(m[1] + (e.gain ? 20 * Math.log10(Math.max(e.gain, 0.05)) : 0))}`);
  }
  fs.mkdirSync(path.dirname(path.resolve(outCues)), { recursive: true });
  fs.writeFileSync(outCues, lines.join("\n") + "\n");
  if (outMeta) fs.writeFileSync(outMeta, JSON.stringify({ duration: meta.duration, narration: meta.narration || null, bgm: meta.bgm || null, eventCount: meta.events.length }, null, 1));
  console.log(`${meta.events.length} events, ${meta.duration}s -> ${outCues}` + (unmapped.size ? `; unmapped: ${[...unmapped].join(", ")}` : ""));
} finally {
  await browser.close();
}
