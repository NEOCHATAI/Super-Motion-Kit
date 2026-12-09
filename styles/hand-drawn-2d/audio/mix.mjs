// node mix.mjs -> audio/mix.wav (voice on top, steady music bed ~19 LU under, CC0 effects); then tools/finish.py
// First: python ../../../tools/make_sfx.py sfx   (whoosh, riser, swell, wobble, rattle)
import { readFileSync } from "node:fs"; import { execFileSync } from "node:child_process";
import { findSfx } from "../../../tools/kitconfig.mjs";
const DUR = 53.6, cues = readFileSync("cues.txt", "utf8").split("\n").filter(l => l.trim() && !l.startsWith("#")).map(l => l.trim().split(/\s+/));
const args = ["-y", "-loglevel", "error", "-i", "../voice/voice.wav", "-i", "music/bed.wav"];
for (const [, f] of cues) args.push("-i", findSfx(f, ["sfx"]));
let fc = `[0]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=${DUR}[v];`;
fc += `[1]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${DUR},volume=${process.env.MUSDB || -26}dB,afade=t=in:d=0.25,afade=t=out:st=${DUR - 1.1}:d=1.1[m];`;
const lab = [];
cues.forEach(([t, f, g], i) => { const ms = Math.round(Number(t) * 1000); fc += `[${i + 2}]aresample=48000,aformat=channel_layouts=stereo,volume=${g}dB,adelay=${ms}|${ms}[s${i}];`; lab.push(`[s${i}]`); });
fc += `${lab.join("")}amix=inputs=${lab.length}:normalize=0[sx];[sx]volume=${process.env.SFXDB || 3}dB[sfx];`;
fc += `[v][m][sfx]amix=inputs=3:normalize=0,atrim=0:${DUR}[pre];[pre]volume=${process.env.GAIN || 4.2}dB,alimiter=limit=0.6:level=false:attack=3:release=60[out]`;
execFileSync("ffmpeg", [...args, "-filter_complex", fc, "-map", "[out]", "-ar", "48000", "-c:a", "pcm_s16le", "mix.wav"], { stdio: "inherit" });
console.log(execFileSync("ffmpeg", ["-hide_banner", "-i", "mix.wav", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).toString());
