// "Pebble Planet" world renderer. Everything drawn is a pure function of t (seconds).
// Map data: Natural Earth (public domain), loaded as window.GEO by geo-data.js.
(function () {
  const W = 1080, H = 1920, CX = 540, CY = 1100;
  const C = {
    bg: '#0E1636', sea: '#1B2E6B', seaHi: '#22397F', rim: '#3354A8', land: '#2F8F83', landSh: '#16304F',
    landEmpty: '#5E7A86', city: '#FF6B4A', citySh: '#B8402A', glow: '#FFB199', yel: '#FFD23F',
    cyan: '#4CC9F0', cream: '#F6F1E7', street: '#3A3F63', night: '#0A1029', nightLand: '#173A4A'
  };
  const SKINS = ['#FFC49B', '#E8956A', '#A86B4C', '#6B4330'];
  const SHIRTS = [C.city, C.yel, C.cyan, C.cream];

  // ---------- helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const E = {
    l: p => p,
    io: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
    o: p => 1 - Math.pow(1 - p, 3),
    i: p => p * p * p,
    ex: p => p === 0 ? 0 : p === 1 ? 1 : p < .5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2,
    bk: p => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
    s: p => p * p * (3 - 2 * p)
  };
  // keys: [[t, v, ease], ...]; ease names the segment that ENDS at that key
  function trk(keys) {
    return t => {
      if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1, e = 'io'] = keys[i];
        return v0 + (v1 - v0) * E[e]((t - t0) / (t1 - t0));
      }
      return keys[keys.length - 1][1];
    };
  }
  const win = (t, a, b, fi = .3, fo = .3) => clamp((t - a) / fi) * clamp((b - t) / fo); // fade window
  function R(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function mix(a, b, p) { const A = hex(a), B = hex(b); return '#' + A.map((x, i) => Math.round(lerp(x, B[i], p)).toString(16).padStart(2, '0')).join(''); }

  // ---------- camera tracks (word-timed, see voice/words.json) ----------
  const T = {
    lon: trk([[0, -99], [5.3, -95, 'l'], [6.4, -74, 'i'], [10.3, -74], [11.5, -97, 'o'], [12.4, -98, 'l'], [13.2, -99, 'io'],
      [14.8, -97], [15.6, -97, 'l'], [16.5, -100, 'io'], [17.3, -102, 'l'], [18.4, -226, 'io'], [19.4, -222, 'l'],
      [20.4, -98, 'io'], [23.3, -100, 'l'], [24.4, -101], [30.0, -103, 'l'], [31.2, -100], [37.6, -98, 'l'], [38.9, -88, 'io'],
      [40.4, -80, 'io'], [41.1, -80, 'l'], [48.5, -80, 'l'], [55.6, -52, 'l']]),
    lat: trk([[0, 31], [5.3, 34, 'l'], [6.4, 40.7, 'i'], [10.3, 40.7], [11.5, 31, 'o'], [13.2, 31], [14.8, 30], [15.6, 30, 'l'],
      [16.5, 58, 'io'], [17.3, 57, 'l'], [18.4, -26, 'io'], [19.4, -25, 'l'], [20.4, 39, 'io'], [30.0, 40, 'l'], [31.2, 39.5],
      [37.6, 39, 'l'], [38.9, 39, 'io'], [40.4, 30, 'io'], [41.1, 30, 'l'], [48.5, 30, 'l'], [55.6, 15, 'l']]),
    logR: trk([[0, Math.log(540)], [5.3, Math.log(640), 'l'], [6.4, Math.log(90000), 'ex'], [10.3, Math.log(90000)],
      [11.5, Math.log(560), 'o'], [12.45, Math.log(600), 'l'], [13.2, Math.log(9000), 'io'], [13.8, Math.log(9600), 'l'],
      [14.8, Math.log(450), 'io'], [15.6, Math.log(460), 'l'], [16.5, Math.log(560), 'io'], [17.3, Math.log(580), 'l'],
      [18.4, Math.log(600), 'io'], [19.4, Math.log(620), 'l'], [20.4, Math.log(1250), 'io'], [23.3, Math.log(1320), 'l'],
      [24.4, Math.log(1330)], [30.0, Math.log(1400), 'l'], [31.2, Math.log(1300)], [37.6, Math.log(1300), 'l'],
      [38.9, Math.log(1500), 'io'], [40.4, Math.log(440), 'io'], [41.1, Math.log(440), 'l'], [48.5, Math.log(440), 'l'],
      [55.6, Math.log(500), 'l']])
  };
  // morph: 0 Texas, 1 California, 2 Washington, 3 Delaware
  const MORPH = trk([[23.3, 0], [24.4, 1, 'io'], [30.2, 1], [31.1, 2, 'io'], [38.0, 2], [38.9, 3, 'io']]);
  // blob scale-in / visibility
  const BLOB = trk([[0, 1], [5.5, 1], [5.9, 0, 'i'], [11.35, 0], [11.9, 1, 'bk'], [48.5, 1], [49.1, 0, 'i']]);
  const EMPTY = trk([[15.0, 0], [15.4, 1, 'o'], [19.6, 1], [20.4, 0]]);
  const NIGHT = trk([[50.2, 0], [51.2, 1, 'io']]);
  const STREET = t => win(t, 5.8, 11.55, .4, .35);
  const TOWER = t => win(t, 31.95, 37.85, .3, .3);
  const GRID = t => win(t, 41.1, 48.9, .45, .45);

  // ---------- data prep ----------
  let land, lakes, states, ringsLL, landPts, crowdNYC, tileDots, cities, kTiles, kThr;
  const N = 260;
  function largestRing(geom) {
    const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
    let best = null, ba = -1;
    for (const p of polys) { const a = Math.abs(d3.geoArea({ type: 'Polygon', coordinates: [p[0]] })); if (a > ba) { ba = a; best = p[0]; } }
    // keep the ring's winding as Natural Earth gives it
    return best;
  }
  function resample(ring, n) {
    const pts = ring.map(([x, y]) => [x * Math.cos(y * Math.PI / 180), y]);
    const segs = []; let tot = 0;
    for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); segs.push(d); tot += d; }
    const out = []; let si = 0, acc = 0;
    for (let k = 0; k < n; k++) {
      const target = tot * k / n;
      while (si < segs.length - 1 && acc + segs[si] < target) { acc += segs[si]; si++; }
      const p = segs[si] ? (target - acc) / segs[si] : 0;
      out.push([lerp(ring[si][0], ring[si + 1][0], p), lerp(ring[si][1], ring[si + 1][1], p)]);
    }
    return out;
  }
  function centroid(r) { let x = 0, y = 0; r.forEach(p => { x += p[0]; y += p[1]; }); return [x / r.length, y / r.length]; }
  function align(a, b) { // rotate b's start index to best match a (shapes centred first)
    const ca = centroid(a), cb = centroid(b);
    const sa = Math.sqrt(a.reduce((s, p) => s + (p[0] - ca[0]) ** 2 + (p[1] - ca[1]) ** 2, 0) / a.length);
    const sb = Math.sqrt(b.reduce((s, p) => s + (p[0] - cb[0]) ** 2 + (p[1] - cb[1]) ** 2, 0) / b.length);
    let best = 0, bd = Infinity;
    for (let o = 0; o < b.length; o++) {
      let d = 0;
      for (let k = 0; k < a.length; k += 4) { const q = b[(k + o) % b.length]; d += ((a[k][0] - ca[0]) / sa - (q[0] - cb[0]) / sb) ** 2 + ((a[k][1] - ca[1]) / sa - (q[1] - cb[1]) / sb) ** 2; }
      if (d < bd) { bd = d; best = o; }
    }
    return b.map((_, k) => b[(k + best) % b.length]);
  }
  function init() {
    land = GEO.land; lakes = GEO.lakes; states = GEO.states;
    const names = ['Texas', 'California', 'Washington', 'Delaware'];
    ringsLL = names.map(n => resample(largestRing(states[n].geometry), N));
    for (let i = 1; i < 4; i++) ringsLL[i] = align(ringsLL[i - 1], ringsLL[i]);
    // random land points (for the scatter ending)
    const rnd = R(42); landPts = [];
    let guard = 0;
    while (landPts.length < 420 && guard++ < 40000) {
      const lon = -170 + rnd() * 160, lat = -50 + rnd() * 120; // Americas side + Atlantic edge
      if (land.features.some(f => d3.geoContains(f, [lon, lat]))) landPts.push([lon, lat]);
    }
    // NYC tile crowd: exactly 377 pebbles -> 1 pebble = 30 people (11,314 / 377 = 30.0)
    const r2 = R(7); crowdNYC = [];
    for (let i = 0; i < 377; i++) crowdNYC.push({ x: 150 + r2() * 780, y: 660 + r2() * 1020, d: 6.35 + Math.pow(r2(), .8) * 1.65, ph: r2(), s: .8 + r2() * .25, i });
    crowdNYC.sort((a, b) => a.y - b.y);
    const r3 = R(9); tileDots = []; for (let i = 0; i < 160; i++) tileDots.push([r3(), r3(), (r3() * 16) | 0]);
    cities = [[-74, 40.7, 1], [-118.2, 34, .8], [-99.1, 19.4, .9], [-46.6, -23.5, .9], [-58.4, -34.6, .7], [-77, -12, .6], [-74.1, 4.7, .6],
      [-79.4, 43.7, .55], [-87.6, 41.9, .6], [-0.1, 51.5, .8], [2.35, 48.86, .7], [3.4, 6.5, .8], [-3.7, 40.4, .55], [-43.2, -22.9, .7],
      [-73.6, 45.5, .45], [-80.2, 25.8, .55], [-122.4, 37.8, .5], [-95.4, 29.8, .5], [-84.4, 33.7, .45], [-66.9, 10.5, .5], [-70.6, -33.4, .55], [-17.4, 14.7, .45], [-7.6, 33.6, .45]];
    const r4 = R(21); kTiles = []; for (let i = 0; i < 100; i++) kTiles.push(r4());
    kThr = kTiles.slice(1).sort((a, b) => a - b)[36]; // exactly 37 farm squares = 37% (OWID/FAO)
  }

  // ---------- drawing primitives ----------
  function pebble(ctx, x, y, s, i, t, look = 0) {
    const bob = Math.sin((t * 2.2 + (i % 13) / 13) * Math.PI * 2) * 3 * s;
    ctx.save(); ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(10 * s, 34 * s - bob, 16 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = SHIRTS[(i >> 2) % 4]; rr(ctx, -11 * s, 2 * s, 22 * s, 30 * s, 11 * s); ctx.fill();
    ctx.fillStyle = SKINS[i % 4]; ctx.beginPath(); ctx.arc(0, -8 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14142a';
    ctx.beginPath(); ctx.arc((-4 + look) * s, -9 * s, 1.9 * s, 0, 7); ctx.arc((4 + look) * s, -9 * s, 1.9 * s, 0, 7); ctx.fill();
    ctx.restore();
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  let stars, grain;
  function makeStatics() {
    const r = R(5); stars = []; for (let i = 0; i < 140; i++) stars.push([r() * W, r() * H, r() * 1.8 + .4, r()]);
    grain = document.createElement('canvas'); grain.width = W; grain.height = H;
    const g = grain.getContext('2d'), im = g.createImageData(W, H), rg = R(77);
    for (let i = 0; i < im.data.length; i += 4) { const v = rg() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 11; }
    g.putImageData(im, 0, 0);
  }

  // ---------- layers ----------
  function background(ctx, t, night) {
    ctx.fillStyle = mix(C.bg, C.night, night); ctx.fillRect(0, 0, W, H);
    for (const [x, y, s, p] of stars) {
      ctx.globalAlpha = .25 + .35 * (0.5 + 0.5 * Math.sin(t * 1.3 + p * 20));
      ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc((x + t * 6 * (p - .5)) % W, y, s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function globe(ctx, t) {
    const lon = T.lon(t), lat = T.lat(t), Rr = Math.exp(T.logR(t));
    const night = NIGHT(t), empty = EMPTY(t);
    const proj = d3.geoOrthographic().rotate([-lon, -lat]).scale(Rr).translate([CX, CY]).clipAngle(90).precision(.6);
    const path = d3.geoPath(proj, ctx);
    const big = Rr > 3000;
    // long shadow + sphere
    if (!big) {
      const sg = ctx.createLinearGradient(CX, CY, CX + Rr * 1.3, CY + Rr * 1.3);
      sg.addColorStop(0, 'rgba(0,0,0,.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg; ctx.beginPath();
      ctx.moveTo(CX - Rr * .707, CY + Rr * .707); ctx.lineTo(CX + Rr * .707, CY - Rr * .707);
      ctx.lineTo(CX + Rr * .707 + Rr * 1.4, CY - Rr * .707 + Rr * 1.4); ctx.lineTo(CX - Rr * .707 + Rr * 1.4, CY + Rr * .707 + Rr * 1.4); ctx.fill();
      ctx.beginPath(); ctx.arc(CX + Rr * .5, CY + Rr * .5, Rr, 0, 7); ctx.fill();
    }
    ctx.fillStyle = mix(C.sea, '#101C45', night); ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    // sea highlight
    if (!big) {
      const hg = ctx.createRadialGradient(CX - Rr * .35, CY - Rr * .4, Rr * .1, CX - Rr * .35, CY - Rr * .4, Rr * 1.1);
      hg.addColorStop(0, `rgba(80,120,220,${.28 * (1 - night)})`); hg.addColorStop(1, 'rgba(80,120,220,0)');
      ctx.fillStyle = hg; ctx.beginPath(); path({ type: 'Sphere' }); ctx.fill();
    }
    ctx.save(); ctx.beginPath(); path({ type: 'Sphere' }); ctx.clip();
    // land: shadow pass then land pass
    const lc = mix(mix(C.land, C.landEmpty, empty * .75), C.nightLand, night);
    ctx.save(); ctx.translate(Math.min(14, Rr * .02), Math.min(16, Rr * .024));
    ctx.fillStyle = 'rgba(8,14,40,.55)'; ctx.beginPath(); path(land); ctx.fill(); ctx.restore();
    ctx.fillStyle = lc; ctx.beginPath(); path(land); ctx.fill();
    ctx.fillStyle = mix(C.sea, '#101C45', night); ctx.beginPath(); path(lakes); ctx.fill();
    // US state lines, faint, in map view
    const sl = clamp((Rr - 800) / 500) * (1 - night);
    if (sl > 0) { ctx.strokeStyle = `rgba(246,241,231,${.13 * sl})`; ctx.lineWidth = 1.5; ctx.beginPath(); path(GEO.us); ctx.stroke(); }
    ctx.restore();
    // rim
    if (!big) {
      ctx.strokeStyle = `rgba(90,130,230,${.35 * (1 - night) + .1})`; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(CX, CY, Rr - 5, Math.PI * .9, Math.PI * 1.6); ctx.stroke();
    }
    return { proj, path, Rr, lon, lat };
  }

  function visible(g, ll) { return d3.geoDistance(ll, [g.lon, g.lat]) < Math.PI / 2 - .02; }

  function blobRing(m) {
    const i = Math.min(2, Math.floor(m)), p = E.s(m - i);
    const A = ringsLL[i], B = ringsLL[Math.min(3, i + 1)];
    return A.map((a, k) => [lerp(a[0], B[k][0], p), lerp(a[1], B[k][1], p)]);
  }

  function cityBlob(ctx, g, t) {
    const vis = BLOB(t); if (vis <= .001) return;
    const m = MORPH(t), ring = blobRing(m);
    if (!visible(g, centroid(ring))) return;
    const pts = ring.map(ll => g.proj(ll)).filter(Boolean);
    if (pts.length < 10) return;
    const c = centroid(pts);
    const sc = vis;
    const P = pts.map(p => [c[0] + (p[0] - c[0]) * sc, c[1] + (p[1] - c[1]) * sc]);
    // ghost outlines of the bigger versions
    const ghosts = [[0, clamp(m / .9)], [1, clamp((m - 1) / .9)], [2, clamp((m - 2) / .9)]];
    ctx.save(); ctx.setLineDash([10, 9]); ctx.lineWidth = 3;
    for (const [gi, a] of ghosts) {
      if (a <= 0 || t > 41) continue;
      ctx.strokeStyle = `rgba(246,241,231,${.5 * a})`; ctx.beginPath();
      ringsLL[gi].forEach((ll, k) => { const q = g.proj(ll); if (q) k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
      ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    P.forEach(p => { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); });
    const size = Math.max(maxx - minx, maxy - miny);
    // glow so small cities still read
    const gr = Math.max(60, size * .9);
    const glow = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], gr);
    glow.addColorStop(0, `rgba(255,177,153,${.75 * vis})`); glow.addColorStop(1, 'rgba(255,177,153,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(c[0], c[1], gr, 0, 7); ctx.fill();
    const shape = () => { ctx.beginPath(); P.forEach((p, k) => k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
    // long shadow (extrude down-right)
    const depth = Math.min(16, size * .06);
    ctx.fillStyle = C.citySh;
    for (let d = depth; d > 0; d -= 2) { ctx.save(); ctx.translate(d, d); shape(); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = C.city; shape(); ctx.fill();
    // crowd texture: heads packed tighter as density rises
    if (size > 40) {
      ctx.save(); shape(); ctx.clip();
      const sp = [15, 11, 8, 5][Math.round(Math.min(3, m))] * Math.min(1.6, Math.max(.7, size / 420));
      let n = 0;
      for (let y = miny; y < maxy; y += sp) for (let x = minx + ((y / sp) & 1) * sp / 2; x < maxx; x += sp) {
        n++;
        const j = Math.sin(n * 12.9898) * 43758.5453, fr = j - Math.floor(j);
        const bob = Math.sin(t * 9 + n) * sp * .08;
        ctx.fillStyle = SKINS[(fr * 4) | 0]; ctx.beginPath(); ctx.arc(x + bob, y, sp * .28, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
    // pin when tiny
    const pin = clamp((60 - size) / 30) * vis;
    if (pin > 0) {
      const py = c[1] - 26 - 6 * Math.sin(t * 4);
      ctx.globalAlpha = pin; ctx.fillStyle = C.yel; ctx.beginPath();
      ctx.moveTo(c[0], py + 22); ctx.bezierCurveTo(c[0] - 26, py - 6, c[0] - 22, py - 38, c[0], py - 40);
      ctx.bezierCurveTo(c[0] + 22, py - 38, c[0] + 26, py - 6, c[0], py + 22); ctx.fill();
      ctx.fillStyle = C.city; ctx.beginPath(); ctx.arc(c[0], py - 14, 9, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(c[0], c[1], 7, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  // neighbour close-up crowd inside the Texas blob (12.6-14)
  function neighbours(ctx, t) {
    const a = win(t, 12.85, 14.0, .3, .35); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    const zoom = 1 + (t - 12.85) * .08;
    ctx.translate(CX, CY); ctx.scale(zoom, zoom); ctx.translate(-CX, -CY);
    ctx.fillStyle = C.city; ctx.fillRect(-100, -100, W + 200, H + 200);
    let i = 0;
    for (let y = 330; y < 1900; y += 74) for (let x = 30 + ((y / 74) & 1) * 40; x < 1080; x += 80) {
      const look = Math.sin(t * 3 + i * .7) * 3; pebble(ctx, x, y, 1.55, i++, t, look);
    }
    ctx.restore();
  }

  function street(ctx, t) {
    const a = STREET(t); if (a <= 0) return;
    // camera: settle in, slow push, then pull back as the tile copies itself
    const pull = E.io(clamp((t - 10.3) / 1.2));
    const sc = lerp(1 + clamp((t - 6.4) / 4) * .05, .085, pull);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    ctx.translate(CX, 1180); ctx.scale(sc, sc); ctx.translate(-CX, -1180);
    const tileW = 900, tileH = 1080, ox = 90, oy = 640;
    const reach = pull > 0 ? Math.min(9, Math.ceil(pull * 9)) : 0;
    for (let gx = -reach; gx <= reach; gx++) for (let gy = -reach; gy <= reach; gy++) {
      const ring = Math.max(Math.abs(gx), Math.abs(gy));
      const appear = clamp((pull * 9 - ring + 1)); if (ring > 0 && appear <= 0) continue;
      const x0 = ox + gx * (tileW + 20), y0 = oy + gy * (tileH + 20);
      ctx.save(); ctx.translate(x0 + tileW / 2, y0 + tileH / 2); const s = ring ? E.bk(appear) : 1; ctx.scale(s, s); ctx.translate(-tileW / 2, -tileH / 2);
      ctx.fillStyle = C.street; rr(ctx, 0, 0, tileW, tileH, 30); ctx.fill();
      for (let bx = 0; bx < 5; bx++) for (let by = 0; by < 6; by++) {
        const x = 40 + bx * 168, y = 36 + by * 172;
        ctx.fillStyle = 'rgba(0,0,0,.25)'; rr(ctx, x + 14, y + 16, 128, 136, 16); ctx.fill();
        ctx.fillStyle = [C.city, '#E85C3F', '#FF8466'][(bx + by) % 3]; rr(ctx, x, y, 128, 136, 16); ctx.fill();
        ctx.fillStyle = C.citySh; rr(ctx, x + 16, y + 16, 42, 42, 8); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, x + 72, y + 80, 40, 40, 8); ctx.fill();
      }
      if (ring > 0) { for (const [u, v, k] of tileDots) { ctx.fillStyle = SKINS[k % 4]; ctx.beginPath(); ctx.arc(u * tileW, v * tileH, 9, 0, 7); ctx.fill(); } }
      ctx.restore();
    }
    // the dashed 1 km² frame
    ctx.strokeStyle = C.yel; ctx.lineWidth = 7; ctx.setLineDash([26, 16]); ctx.lineDashOffset = -t * 40;
    rr(ctx, ox, oy, tileW, tileH, 30); ctx.stroke(); ctx.setLineDash([]);
    // pebbles pour in (drop + squash), 377 of them
    for (const p of crowdNYC) {
      const k = clamp((t - p.d) / .32); if (k <= 0) continue;
      const y = p.y - (1 - E.o(k)) * 150; const sq = k < 1 ? 1 : 1;
      ctx.globalAlpha = a * clamp(k * 3);
      pebble(ctx, p.x, y, p.s * sq, p.i, t, Math.sin(t * 2 + p.ph * 6) * 2);
    }
    ctx.globalAlpha = 1; ctx.restore();
  }

  function kangaroo(ctx, g, t) {
    const a = win(t, 18.45, 19.75, .2, .3); if (a <= 0) return;
    const base = g.proj([128 + (t - 18.45) * 9, -25]); if (!base) return;
    const hop = Math.abs(Math.sin((t - 18.45) * Math.PI * 2.2)) * 70;
    const s = 1.25;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(base[0], base[1]);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(22, 8, 46 * (1 - hop / 180), 9, 0, 0, 7); ctx.fill();
    ctx.translate(0, -hop); ctx.scale(s, s); ctx.rotate(Math.sin((t - 18.45) * Math.PI * 4.4) * .08);
    ctx.fillStyle = '#D98B55';
    ctx.beginPath(); ctx.moveTo(-20, -30); ctx.quadraticCurveTo(-70, -10, -88, 4); ctx.quadraticCurveTo(-60, -4, -14, -14); ctx.fill(); // tail
    ctx.beginPath(); ctx.ellipse(0, -36, 26, 34, -.35, 0, 7); ctx.fill(); // body
    ctx.beginPath(); ctx.ellipse(12, -6, 26, 9, 0, 0, 7); ctx.fill(); // foot
    ctx.beginPath(); ctx.ellipse(16, -76, 14, 12, .2, 0, 7); ctx.fill(); // head
    ctx.beginPath(); ctx.ellipse(8, -94, 5, 12, -.3, 0, 7); ctx.ellipse(16, -95, 5, 12, .1, 0, 7); ctx.fill(); // ears
    ctx.fillStyle = '#F2C9A0'; ctx.beginPath(); ctx.ellipse(8, -36, 12, 22, -.35, 0, 7); ctx.fill(); // belly
    ctx.fillStyle = '#14142a'; ctx.beginPath(); ctx.arc(22, -79, 2.4, 0, 7); ctx.fill();
    ctx.restore();
  }

  // Kowloon-style tower (flat side view), camera pedestals up it
  function tower(ctx, t) {
    const a = TOWER(t); if (a <= 0) return;
    const wipe = E.o(clamp((t - 31.95) / .45)), outp = E.i(clamp((t - 37.45) / .4));
    const camY = lerp(0, 1650, E.io(clamp((t - 32.3) / 3.1)));
    ctx.save();
    ctx.beginPath(); ctx.rect(0, H * (1 - wipe), W, H * wipe); ctx.clip();
    ctx.translate(0, -outp * H);
    ctx.fillStyle = '#121C44'; ctx.fillRect(0, 0, W, H);
    ctx.translate(0, camY);
    const r = R(3);
    const blocks = [[40, 260, 3200], [300, 230, 3550], [530, 260, 3350], [790, 250, 3050]];
    for (const [bx, bw, bh] of blocks) {
      const top = 1900 - bh;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(bx + 18, top + 18, bw, bh);
      ctx.fillStyle = ['#FF8466', '#F6E3C8', '#FF6B4A', '#E9C9A3'][blocks.indexOf(blocks.find(b => b[0] === bx))];
      ctx.fillRect(bx, top, bw, bh);
      for (let y = top + 20; y < 1900; y += 58) for (let x = bx + 14; x < bx + bw - 30; x += 52) {
        const lit = r() > .25;
        ctx.fillStyle = lit ? '#FFD23F' : '#2A3570'; rr(ctx, x, y, 38, 40, 6); ctx.fill();
        if (lit) { const k = (r() * 4) | 0; ctx.fillStyle = SKINS[k]; ctx.beginPath(); ctx.arc(x + 12, y + 22, 7, 0, 7); ctx.arc(x + 27, y + 24, 7, 0, 7); ctx.fill(); }
        if (r() > .85) { ctx.fillStyle = C.cyan; ctx.fillRect(x - 4, y + 36, 46, 5); } // laundry bars / AC units
      }
      // rooftop antennas
      ctx.strokeStyle = '#9DB2E0'; ctx.lineWidth = 4;
      for (let k = 0; k < 4; k++) { const x = bx + 30 + k * (bw / 4); ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top - 50 - r() * 50); ctx.stroke(); }
    }
    ctx.translate(0, -camY);
    const band = ctx.createLinearGradient(0, 250, 0, 820); band.addColorStop(0, 'rgba(14,22,54,.9)'); band.addColorStop(.75, 'rgba(14,22,54,.75)'); band.addColorStop(1, 'rgba(14,22,54,0)');
    ctx.fillStyle = band; ctx.fillRect(0, 0, W, 820);
    ctx.restore();
  }

  // 100 squares = all land on Earth
  function grid(ctx, t) {
    const a = GRID(t); if (a <= 0) return;
    const S = 74, G = 8, x0 = CX - (10 * S + 9 * G) / 2, y0 = 760;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(14,22,54,.82)'; ctx.fillRect(0, 0, W, H);
    for (let k = 0; k < 100; k++) {
      const gx = k % 10, gy = (k / 10) | 0;
      const appear = E.bk(clamp((t - 41.15 - (gx + gy) * .025) / .35));
      const farm = k > 0 && kTiles[k] <= kThr ? clamp((t - 46.3 - kTiles[k] / kThr * 1.4) / .18) : 0;
      const x = x0 + gx * (S + G), y = y0 + gy * (S + G);
      ctx.save(); ctx.translate(x + S / 2, y + S / 2); ctx.scale(appear, appear * (1 - .3 * Math.sin(Math.PI * farm)));
      ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(ctx, -S / 2 + 6, -S / 2 + 7, S, S, 10); ctx.fill();
      ctx.fillStyle = farm >= .5 ? '#E7C04A' : C.land; rr(ctx, -S / 2, -S / 2, S, S, 10); ctx.fill();
      if (farm >= .5) { ctx.fillStyle = '#7FB65A'; for (let s = -S / 2 + 6; s < S / 2; s += 16) { ctx.fillRect(-S / 2 + 4, s, S - 8, 7); } }
      if (k === 0) { // the 0.56% square
        const hl = clamp((t - 43.0) / .4);
        ctx.strokeStyle = C.yel; ctx.lineWidth = 5 * hl; rr(ctx, -S / 2 - 5, -S / 2 - 5, S + 10, S + 10, 13); if (hl) ctx.stroke();
        const fill = E.o(clamp((t - 41.6) / .8)) * .56; // Texas-version city = 0.56 of one square
        ctx.fillStyle = C.city; rr(ctx, -S / 2, -S / 2, S * fill, S, 10 * Math.min(1, fill * 3)); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function scatterAndLights(ctx, g, t) {
    const a = clamp((t - 48.6) / .3); if (a <= 0) return;
    const night = NIGHT(t);
    // city light pools
    if (night > 0) for (const [lon, lat, w] of cities) {
      if (!visible(g, [lon, lat])) continue; const p = g.proj([lon, lat]);
      const rad = (30 + 46 * w) * night * (1 + .06 * Math.sin(t * 3 + lon));
      const gg = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], rad);
      gg.addColorStop(0, 'rgba(255,226,140,.95)'); gg.addColorStop(.35, 'rgba(255,170,90,.55)'); gg.addColorStop(1, 'rgba(255,140,80,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p[0], p[1], rad, 0, 7); ctx.fill();
    }
    // people: out of Delaware -> spread over land -> pile up at the bright cities
    const de = [-75.5, 39];
    landPts.forEach((ll, i) => {
      const spread = E.o(clamp((t - 48.6 - (i % 40) * .012) / 1.4));
      const ci = cities[i % cities.length];
      const pile = E.io(clamp((t - 50.7 - (i % 30) * .03) / 1.6));
      const jitter = [Math.sin(i * 7.1) * 2.2 * (0.4 + ci[2]), Math.cos(i * 3.3) * 1.6 * (0.4 + ci[2])];
      const target = [ci[0] + jitter[0], ci[1] + jitter[1]];
      const p1 = [lerp(de[0], ll[0], spread), lerp(de[1], ll[1], spread)];
      const pos = [lerp(p1[0], target[0], pile), lerp(p1[1], target[1], pile)];
      if (!visible(g, pos)) return;
      const p = g.proj(pos);
      ctx.fillStyle = SKINS[i % 4]; ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(p[0], p[1], 4.2, 0, 7); ctx.fill();
      ctx.fillStyle = SHIRTS[(i >> 2) % 4]; ctx.beginPath(); ctx.arc(p[0], p[1] + 5, 3, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  let ctx;
  function render(t) {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    background(ctx, t, NIGHT(t));
    const streetA = STREET(t);
    const g = globe(ctx, t);
    cityBlob(ctx, g, t);
    kangaroo(ctx, g, t);
    scatterAndLights(ctx, g, t);
    neighbours(ctx, t);
    street(ctx, t);
    tower(ctx, t);
    grid(ctx, t);
    // vignette + grain
    const v = ctx.createRadialGradient(CX, 900, 500, CX, 900, 1250);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(grain, 0, 0);
  }

  window.WORLD = {
    mount(canvas) { canvas.width = W; canvas.height = H; ctx = canvas.getContext('2d'); if (!ringsLL) { init(); makeStatics(); } },
    render
  };
})();
