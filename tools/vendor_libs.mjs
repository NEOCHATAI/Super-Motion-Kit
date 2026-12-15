// Copy the browser libraries the style pages load (GSAP, d3, three.js) from node_modules into each style.
// They are not committed to the repo. Run once after `npm install`:  node tools/vendor_libs.mjs
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./kitconfig.mjs";

const nm = path.join(ROOT, "node_modules");
const styles = path.join(ROOT, "styles");
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.cpSync(path.join(nm, from), to, { recursive: true }); };

for (const s of ["flat-2d-globe", "swiss-poster"]) copy("gsap/dist/gsap.min.js", path.join(styles, s, "hf/assets/lib/gsap.min.js"));
copy("d3-array/dist/d3-array.min.js", path.join(styles, "flat-2d-globe/hf/assets/lib/d3-array.min.js"));
copy("d3-geo/dist/d3-geo.min.js", path.join(styles, "flat-2d-globe/hf/assets/lib/d3-geo.min.js"));
const vendor = path.join(styles, "clay-3d/engine/vendor");
copy("three/build/three.module.js", path.join(vendor, "three.module.js"));
if (fs.existsSync(path.join(nm, "three/build/three.core.js"))) copy("three/build/three.core.js", path.join(vendor, "three.core.js"));
copy("three/examples/jsm/utils", path.join(vendor, "addons/utils"));
// the brick stop-motion style: three.js, the rounded-box geometry and the geometry utils
const brickVendor = path.join(styles, "brick-stop-motion/engine/vendor");
copy("three/build/three.module.js", path.join(brickVendor, "three.module.js"));
if (fs.existsSync(path.join(nm, "three/build/three.core.js"))) copy("three/build/three.core.js", path.join(brickVendor, "three.core.js"));
copy("three/examples/jsm/utils", path.join(brickVendor, "addons/utils"));
copy("three/examples/jsm/geometries/RoundedBoxGeometry.js", path.join(brickVendor, "addons/geometries/RoundedBoxGeometry.js"));
console.log("libraries copied into styles/");
