// Decision tree: the floor is cut by straight splits, each chosen to make its two sides as pure as possible
// (lowest Gini impurity), until the tree reaches its depth.
import { THREE, C, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 8, DEPTHS = [1, 2, 3, 4];
function points(n) {
  const r = rng(120 + n), out = [];
  for (let i = 0; i < 2 * N; i++) {
    const red = i < N; let x, y;
    if (n === 0) { x = (r() * 2 - 1) * 1.7; y = (r() * 2 - 1) * 1.7; if (red) { x = Math.abs(x) * (r() < 0.6 ? 1 : 0.4); y = y * 0.9 + 0.3; } else { x = -Math.abs(x) * 0.9 - 0.1; } }
    else { const sx = r() < 0.5 ? -1 : 1, sy = red ? sx : -sx; x = sx * (0.35 + r() * 1.4); y = sy * (0.35 + r() * 1.4); }   // a checkerboard of four corners
    out.push({ red, p: new V3(x, y, 0) });
  }
  return out;
}
const gini = (nr, n) => n ? 1 - (nr / n) ** 2 - (1 - nr / n) ** 2 : 0;
// Grows the tree; returns its leaves (each a box with its majority colour) and its splits.
export function grow(pts, depth) {
  const leaves = [], splits = [];
  (function node(idx, box, d) {
    const nr = idx.filter(i => pts[i].red).length, n = idx.length, leaf = () => leaves.push({ box, red: 2 * nr >= n, n, nr });
    if (d === 0 || nr === 0 || nr === n) return leaf();
    let best = null;
    for (const ax of ['x', 'y']) {
      const vals = [...new Set(idx.map(i => pts[i][ax]))].sort((a, b) => a - b);
      for (let j = 1; j < vals.length; j++) {
        const t = (vals[j - 1] + vals[j]) / 2, L = idx.filter(i => pts[i][ax] < t), R = idx.filter(i => pts[i][ax] >= t);
        const lr = L.filter(i => pts[i].red).length, rr = R.filter(i => pts[i].red).length, g = (L.length * gini(lr, L.length) + R.length * gini(rr, R.length)) / n;
        if (!best || g < best.g - 1e-12) best = { ax, t, L, R, g };
      }
    }
    if (!best) return leaf();                              // as in common libraries, a node that is not pure splits even when no cut lowers the impurity
    splits.push({ ax: best.ax, t: best.t, depth: depth - d });
    const [x0, x1, y0, y1] = box;
    node(best.L, best.ax === 'x' ? [x0, best.t, y0, y1] : [x0, x1, y0, best.t], d - 1);
    node(best.R, best.ax === 'x' ? [best.t, x1, y0, y1] : [x0, x1, best.t, y1], d - 1);
  })(pts.map((_, i) => i), [-2, 2, -2, 2], depth);
  const correct = leaves.reduce((a, l) => a + (l.red ? l.nr : l.n - l.nr), 0);
  return { leaves, splits, correct };
}
export default {
  id: 'decision-tree', group: 'ML: models', title: 'Decision tree', blurb: 'Straight cuts split the floor into one-colour pieces.',
  create(k) {
    const s = { set: 0, di: 1, tree: null };
    const hs = points(0).map((q, i) => { const h = k.handle(q.p, q.red ? C.red : C.blue, { radius: 0.1, solid: true, constrain: v => { clampBox(v, 1.95); v.z = 0; return v; } }); h.red = q.red; return h; });
    const tiles = Array.from({ length: 16 }, () => k.quad(C.red, 0.22)), walls = k.dyn(2 * 32, 0xffffff, 0.8), c = [new V3(), new V3(), new V3(), new V3()];
    return {
      hint: 'Move any red or blue ball. The tree grows again, and the tiles show the colour of each piece.',
      buttons: [{ label: () => 'Depth ' + DEPTHS[(s.di + 1) % DEPTHS.length], act: () => { s.di = (s.di + 1) % DEPTHS.length; } },
        { label: () => s.set === 0 ? 'Corners' : 'Halves', act: () => { s.set = 1 - s.set; points(s.set).forEach((q, i) => hs[i].p.copy(q.p)); } }],
      s, hs,
      update() {
        const pts = hs.map(h => ({ x: h.p.x, y: h.p.y, red: h.red })); s.tree = grow(pts, DEPTHS[s.di]);
        tiles.forEach((t, i) => {
          const l = s.tree.leaves[i]; t.mesh.visible = t.edge.obj.visible = !!l; if (!l) return; const [x0, x1, y0, y1] = l.box, e = 0.015;
          c[0].set(x0 + e, y0 + e, -0.01); c[1].set(x1 - e, y0 + e, -0.01); c[2].set(x1 - e, y1 - e, -0.01); c[3].set(x0 + e, y1 - e, -0.01);
          t.set(c[0], c[1], c[2], c[3]); t.mesh.material.color.setHex(l.red ? C.red : C.blue); t.edge.obj.material.color.setHex(l.red ? C.red : C.blue);
        });
        let m = 0; for (const l of s.tree.leaves) { const [x0, x1, y0, y1] = l.box; for (const [a, b] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]]]) { walls.put(m++, new V3(a[0], a[1], 0.4)); walls.put(m++, new V3(b[0], b[1], 0.4)); } } walls.flush(m);
        k.dirty();
      },
      draw(x) {
        const t = s.tree; if (!t) return;
        const row = (label, text, y) => { x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('Depth', String(DEPTHS[s.di]), 140); row('Pieces of floor', String(t.leaves.length), 196); row('Points classified right', t.correct + ' of ' + 2 * N, 252);
        x.font = '30px ' + SERIF; x.fillStyle = '#c3c9d3'; x.fillText('Splits, first to last:', 44, 318);
        t.splits.slice(0, 5).forEach((sp, i) => { x.fillText('  '.repeat(sp.depth) + sp.ax + ' < ' + sp.t.toFixed(2), 60, 358 + 36 * i); });
        x.font = '27px ' + SANS; x.fillText('Each split picks the cut that leaves the two sides purest.', 44, 568);
      },
      reset() { s.set = 0; s.di = 1; points(0).forEach((q, i) => hs[i].p.copy(q.p)); k.dirty(); },
      test(T) {
        const o = {}; s.di = 0; T.step(); o.depth1_two_pieces = s.tree.leaves.length === 2 && s.tree.splits.length === 1;
        const xor = [[1, 1, true], [-1, -1, true], [1, -1, false], [-1, 1, false]].map(([x, y, red]) => ({ x, y, red }));
        o.xor_depth1 = grow(xor, 1).correct < 4; o.xor_depth2 = grow(xor, 2).correct === 4 && grow(xor, 2).leaves.length === 4;
        T.press(1); s.di = 3; T.step(); o.corners_depth4 = s.tree.correct === 2 * N;
        T.dragTo(hs[0], new V3(0.5, 0.5, 1)); T.step(); o.on_floor = hs[0].p.z === 0;
        return o;
      },
    };
  },
};
