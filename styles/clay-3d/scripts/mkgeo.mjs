// Natural Earth (public domain) -> compact map data for the clay maps and the planet.
import fs from "node:fs";
import path from "node:path";
import { ROOT, get } from "../../../tools/kitconfig.mjs";
const SRC = path.join(ROOT, get("KIT_CACHE_DIR", ".cache"), "natural-earth") + "/";  // run tools/fetch_geo.py first
const r = (f) => JSON.parse(fs.readFileSync(SRC + f, "utf8"));
const round = (c) => (Array.isArray(c[0]) ? c.map(round) : [Math.round(c[0] * 1000) / 1000, Math.round(c[1] * 1000) / 1000]);
const polys = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((p) => round(p[0])); // outer rings only
fs.mkdirSync(new URL("../assets/geo/", import.meta.url), { recursive: true });
const st = r("ne_50m_admin_1_states_provinces_lakes.geojson").features.filter((f) => f.properties.admin === "United States of America");
const states = Object.fromEntries(st.map((f) => [f.properties.name, polys(f.geometry)]));
const land = r("ne_50m_land.geojson").features.flatMap((f) => polys(f.geometry));
fs.writeFileSync(new URL("../assets/geo/geo.json", import.meta.url), JSON.stringify({ states, land }));
console.log("states", Object.keys(states).length, "land rings", land.length, "bytes", fs.statSync(new URL("../assets/geo/geo.json", import.meta.url)).size);
