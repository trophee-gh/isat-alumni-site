// usage: node scripts/map-land.mjs <world-atlas land-50m.json> [tolerance] > src/_data/land.js
// Projects the land (equirectangular, x = 2·lon + 360, y = 164 − 2·lat, the map's 720×280 frame): prints the simplified outline (d) and the 5-unit dot grid (dots).
import { readFileSync } from "node:fs";

const [file, tol = "0.25"] = process.argv.slice(2);
const topo = JSON.parse(readFileSync(file, "utf8"));
const { scale, translate } = topo.transform;
const arcs = topo.arcs.map((arc) => {
  let x = 0, y = 0;
  return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; });
});
const arc = (i) => (i < 0 ? arcs[~i].slice().reverse() : arcs[i]);
const ring = (ids) => ids.flatMap((i, k) => (k ? arc(i).slice(1) : arc(i)));
// A ring crossing the 180° meridian jumps across the map: split it there into one ring per side.
const splitDateline = (r) => {
  const parts = [[]];
  r.forEach((pt, i) => { if (i && Math.abs(pt[0] - r[i - 1][0]) > 180) parts.push([]); parts[parts.length - 1].push(pt); });
  if (parts.length === 1) return [r];
  const first = parts.shift(); parts[parts.length - 1].push(...first);
  const sides = new Map();
  for (const p of parts) { const k = Math.sign(p[0][0]); sides.set(k, [...(sides.get(k) || []), ...p]); }
  return [...sides.values()].map((p) => [...p, p[0]]);
};
const proj = ([lon, lat]) => [2 * lon + 360, 164 - 2 * lat];

function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    let far = -1, dmax = 0;
    for (let i = a + 1; i < b; i++) {
      const d = len === 1 && dx === 0 && dy === 0 ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay) : Math.abs(dy * (pts[i][0] - ax) - dx * (pts[i][1] - ay)) / len;
      if (d > dmax) { dmax = d; far = i; }
    }
    if (dmax > eps) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (p) => Math.abs(p.reduce((s, [x, y], i) => { const [x2, y2] = p[(i + 1) % p.length]; return s + x * y2 - x2 * y; }, 0)) / 2;
const r1 = (n) => Math.round(n * 10) / 10;

const rings = [];
let d = "";
for (const g of topo.objects.land.geometries) {
  const polys = g.type === "Polygon" ? [g.arcs] : g.arcs;
  for (const poly of polys) {
    for (const full of poly.flatMap((ids) => splitDateline(ring(ids))).map((r) => r.map(proj))) {
      rings.push(full);
      const p = simplify(full, Number(tol));
      if (p.length < 4 || area(p) < 0.6) continue;
      if (p.every(([, y]) => y > 282 || y < -2)) continue;
      let prev = null, seg = "";
      for (const [x, y] of p.slice(0, -1)) {
        const q = [r1(x), r1(y)];
        if (prev && q[0] === prev[0] && q[1] === prev[1]) continue;
        seg += (seg ? " " : "M") + q[0] + " " + q[1]; prev = q;
      }
      d += seg + "Z";
    }
  }
}
const boxes = rings.map((r) => r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]));
const inside = (x, y) => {
  let n = 0;
  rings.forEach((r, k) => {
    const b = boxes[k]; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i], [xj, yj] = r[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) n++;
    }
  });
  return n % 2 === 1;
};
let dots = "";
for (let y = 4; y <= 276; y += 5) for (let x = 0; x <= 720; x += 5) if (inside(x + 0.003, y + 0.007)) dots += `M${x} ${y}h0`;
process.stdout.write(`export default {\n  d: "${d}",\n  dots: "${dots}",\n};\n`);
