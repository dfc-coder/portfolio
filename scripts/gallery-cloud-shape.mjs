// Prints the CSS `clip-path: shape(...)` used for the gallery "cloud" outline.
//   node scripts/gallery-cloud-shape.mjs            -> default cloud
//   node scripts/gallery-cloud-shape.mjs 14 6 0.3   -> N puffs, puff height, lean
// Paste the output into the @supports block of src/experiences/gallery.css.
//
// N      number of puffs around the outline (more = smaller puffs)
// puff   how far each puff bulges outwards, in % of the element height
// lean   0 = steep, pointed valleys; higher = rounder puffs and softer valleys
// Geometry is built in a 1.4:1 virtual box (a typical image), then written as percentages of the element.
export function cloud({ N = 22, puff = 5.2, lean = 0.14, inset = 5.2, n = 5, aspect = 1.4 } = {}) {
  const W = 100 * aspect, H = 100;
  const hx = W / 2 - inset, hy = H / 2 - inset;
  // dense superellipse for arc-length parametrisation
  const D = 2400, dense = [];
  for (let i = 0; i <= D; i++) {
    const t = (i / D) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    const k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n);
    dense.push([W / 2 + hx * k * c, H / 2 + hy * k * s]);
  }
  const cum = [0];
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = cum.at(-1);
  const at = (L) => { let i = 0; while (cum[i + 1] < L) i++; const f = (L - cum[i]) / (cum[i + 1] - cum[i]); return [dense[i][0] + f * (dense[i + 1][0] - dense[i][0]), dense[i][1] + f * (dense[i + 1][1] - dense[i][1])]; };
  const pts = Array.from({ length: N }, (_, i) => at((i / N) * total));
  const pct = ([x, y]) => `${(x / W * 100).toFixed(2)}% ${y.toFixed(2)}%`;
  const cmds = [];
  for (let i = 0; i < N; i++) {
    const p0 = pts[i], p1 = pts[(i + 1) % N];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1], c = Math.hypot(dx, dy);
    let nx = dy / c, ny = -dx / c; // outward for clockwise traversal in y-down space
    const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    if ((mid[0] - W / 2) * nx + (mid[1] - H / 2) * ny < 0) { nx = -nx; ny = -ny; }
    const up = puff * 1.3333;
    const c1 = [p0[0] + dx * lean + nx * up, p0[1] + dy * lean + ny * up];
    const c2 = [p1[0] - dx * lean + nx * up, p1[1] - dy * lean + ny * up];
    cmds.push(`curve to ${pct(p1)} with ${pct(c1)} / ${pct(c2)}`);
  }
  return `shape(from ${pct(pts[0])}, ${cmds.join(", ")}, close)`;
}

const [N, puff, lean] = process.argv.slice(2).map(Number);
console.log(cloud({ N: N || 18, puff: puff || 5.5, lean: lean || 0.3, inset: puff || 5.5 }));
