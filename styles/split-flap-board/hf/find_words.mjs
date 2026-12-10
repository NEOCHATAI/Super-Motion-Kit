// Look up cue times in the word timings of your delivered take.
//   node hf/find_words.mjs "whole town" ebay "street lights"      -> start of each phrase (every match), end of its last word
//   node hf/find_words.mjs --all                                  -> the whole transcript with onsets, 8 words per line
// Words come from voice/words.json (tools/word_timings.py makes it). Matching ignores case and punctuation.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const words = JSON.parse(fs.readFileSync(path.join(here, "..", "voice", "words.json"), "utf8"));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9$%'.\s-]/g, "").replace(/[.,!?]+$/g, "");
const toks = words.map((w) => norm(w.w));
const args = process.argv.slice(2);
if (args[0] === "--all") {
  for (let i = 0; i < words.length; i += 8) console.log(words.slice(i, i + 8).map((w) => `${w.w}@${w.s.toFixed(2)}`).join("  "));
} else {
  for (const phrase of args) {
    const p = phrase.split(/\s+/).map(norm);
    let hits = 0;
    for (let i = 0; i + p.length <= toks.length; i++) {
      if (p.every((x, k) => toks[i + k] === x)) { hits++; console.log(`${phrase.padEnd(28)} start ${words[i].s.toFixed(2)}  end ${words[i + p.length - 1].e.toFixed(2)}  (word #${i})`); }
    }
    if (!hits) console.log(`${phrase.padEnd(28)} not found`);
  }
}
