import fs from 'node:fs';
import path from 'node:path';
import { ROOT, get } from '../../../tools/kitconfig.mjs';
const NE = path.join(ROOT, get('KIT_CACHE_DIR', '.cache'), 'natural-earth');  // run tools/fetch_geo.py first
const r = f => JSON.parse(fs.readFileSync(path.join(NE, f),'utf8'));
const OUT = new URL('../hf/assets/lib/', import.meta.url);
const round = c => Array.isArray(c[0]) ? c.map(round) : [Math.round(c[0]*100)/100, Math.round(c[1]*100)/100];
const land = r('ne_50m_land.geojson');
const lakes = r('ne_50m_lakes.geojson');
const st = r('ne_50m_admin_1_states_provinces_lakes.geojson');
const pick = n => st.features.find(f => f.properties.name===n && f.properties.admin==='United States of America');
const states = {};
for (const n of ['Texas','California','Washington','Delaware']) { const f=pick(n); states[n]={type:'Feature',properties:{name:n},geometry:{type:f.geometry.type,coordinates:round(f.geometry.coordinates)}}; }
const us = st.features.filter(f=>f.properties.admin==='United States of America').map(f=>({type:'Feature',properties:{name:f.properties.name},geometry:{type:f.geometry.type,coordinates:round(f.geometry.coordinates)}}));
const out = {land:{type:'FeatureCollection',features:land.features.map(f=>({type:'Feature',properties:{},geometry:{type:f.geometry.type,coordinates:round(f.geometry.coordinates)}}))},
 lakes:{type:'FeatureCollection',features:lakes.features.filter(f=>f.properties.scalerank<=1).map(f=>({type:'Feature',properties:{},geometry:{type:f.geometry.type,coordinates:round(f.geometry.coordinates)}}))},
 states, us:{type:'FeatureCollection',features:us}};
fs.mkdirSync(OUT,{recursive:true});
fs.writeFileSync(new URL('geo-data.js', OUT),'window.GEO='+JSON.stringify(out)+';');
console.log('size', fs.statSync(new URL('geo-data.js', OUT)).size);
