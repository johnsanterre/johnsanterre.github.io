// Widest margin: of all the straight lines that separate red from blue, the one with the widest empty
// street on both sides. The points that touch the street are the support vectors.
import { THREE, C, css, fmt, rng, clampBox, clipLine, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 5;
const SETS = [{ name: 'Apart', gap: 0.9 }, { name: 'Close', gap: 0.45 }];
function points(n) { const r = rng(150 + n), g = SETS[n].gap, out = []; for (let i = 0; i < 2 * N; i++) { const red = i < N, sx = red ? 1 : -1; out.push({ red, p: new V3(sx * (g + r() * 1.0), (r() * 2 - 1) * 1.6, 0) }); } return out; }
// For direction angle th, the street half-width is half the gap between the lowest red and highest blue projection.
const half = (pts, th) => { const c = Math.cos(th), s = Math.sin(th); let lr = Infinity, hb = -Infinity; for (const q of pts) { const d = c * q.x + s * q.y; if (q.red) lr = Math.min(lr, d); else hb = Math.max(hb, d); } return { m: (lr - hb) / 2, off: (lr + hb) / 2 }; };
export function widest(pts) {
  let best = 0, bm = -Infinity; for (let i = 0; i < 720; i++) { const th = i * Math.PI / 360, m = half(pts, th).m; if (m > bm) { bm = m; best = th; } }
  let a = best - Math.PI / 360, b = best + Math.PI / 360;                       // golden-section search near the best sample
  for (let i = 0; i < 60; i++) { const m1 = a + (b - a) * 0.382, m2 = a + (b - a) * 0.618; if (half(pts, m1).m < half(pts, m2).m) a = m1; else b = m2; }
  const th = (a + b) / 2, h = half(pts, th); return { th, m: h.m, off: h.off, n: [Math.cos(th), Math.sin(th)] };
}
export default {
  id: 'svm', group: 'ML: models', title: 'Widest margin', blurb: 'The dividing line with the widest empty street.',
  create(k) {
    k.refGrid(2);
    const s = { set: 0, r: null, support: 0 };
    const hs = points(0).map(q => { const h = k.handle(q.p, q.red ? C.red : C.blue, { radius: 0.11, solid: true, constrain: v => { clampBox(v, 1.95); v.z = 0; return v; } }); h.red = q.red; return h; });
    const wall = k.quad(C.white, 0.16), edges = k.dyn(4, C.yellow, 0.9), rings = k.dyn(2 * 2 * N * 12, C.yellow, 0.9), c = [new V3(), new V3(), new V3(), new V3()];
    return {
      hint: 'Move any ball. The white wall is the best line; the yellow lines are the edges of its street.',
      buttons: [{ label: () => SETS[(s.set + 1) % SETS.length].name, act: () => { s.set = (s.set + 1) % SETS.length; points(s.set).forEach((q, i) => hs[i].p.copy(q.p)); } }],
      s, hs,
      update() {
        const pts = hs.map(h => ({ x: h.p.x, y: h.p.y, red: h.red })), r = s.r = widest(pts), [nx, ny] = r.n;
        const put = (off, i, z0, z1, target) => { const seg = clipLine(off * nx, off * ny, -ny, nx, 2); if (!seg) return false; target(seg, z0, z1, i); return true; };
        if (put(r.off, 0, 0, 1.2, (seg) => { c[0].set(seg[0][0], seg[0][1], 0); c[1].set(seg[1][0], seg[1][1], 0); c[2].set(seg[1][0], seg[1][1], 1.2); c[3].set(seg[0][0], seg[0][1], 1.2); wall.set(c[0], c[1], c[2], c[3]); })) wall.mesh.visible = true; else wall.mesh.visible = false;
        let m = 0; for (const off of [r.off - r.m, r.off + r.m]) { const seg = clipLine(off * nx, off * ny, -ny, nx, 2); if (seg) { edges.put(m++, new V3(seg[0][0], seg[0][1], 0.01)); edges.put(m++, new V3(seg[1][0], seg[1][1], 0.01)); } } edges.flush(m);
        let q = 0; s.support = 0;
        hs.forEach(h => { const d = h.p.x * nx + h.p.y * ny - r.off; if (Math.abs(Math.abs(d) - Math.abs(r.m)) < 2e-3) { s.support++; for (let j = 0; j < 12; j++) { const a0 = j / 12 * Math.PI * 2, a1 = (j + 1) / 12 * Math.PI * 2; rings.put(q++, new V3(h.p.x + 0.2 * Math.cos(a0), h.p.y + 0.2 * Math.sin(a0), 0.01)); rings.put(q++, new V3(h.p.x + 0.2 * Math.cos(a1), h.p.y + 0.2 * Math.sin(a1), 0.01)); } } });
        rings.flush(q); k.dirty();
      },
      draw(x) {
        const r = s.r; if (!r) return; const ok = r.m > 0;
        x.font = '50px ' + SERIF; x.fillStyle = ok ? '#83c167' : css(C.red); x.fillText(ok ? 'Street width ' + fmt(2 * r.m) : 'No line separates them', 44, 150);
        x.font = '36px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Support vectors  ' + s.support, 44, 220); x.fillText('Direction across the street  (' + fmt(r.n[0]) + ', ' + fmt(r.n[1]) + ')', 44, 276);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = ok ? ['Move a ball that is not ringed and nothing changes:', 'only the support vectors decide the line.', 'Move a ringed ball and the street turns or narrows.']
          : ['A blue ball sits past a red one in every direction.', 'A soft-margin machine would accept a few mistakes', 'and still choose a wide street.'];
        t.forEach((l, i) => x.fillText(l, 44, 370 + 40 * i));
      },
      reset() { s.set = 0; points(0).forEach((q, i) => hs[i].p.copy(q.p)); k.dirty(); },
      test(T) {
        const o = {};
        hs.forEach((h, i) => T.dragTo(h, new V3(i < N ? 1 : -1, -1.6 + 0.8 * (i % N), 0))); T.step();
        o.width_two = T.near(2 * s.r.m, 2, 1e-4) && T.near(Math.abs(s.r.n[0]), 1, 1e-4) && T.near(s.r.off, 0, 1e-4) && s.support === 2 * N;
        T.dragTo(hs[0], new V3(1.8, -1.6, 0)); T.step(); o.inner_points_rule = T.near(2 * s.r.m, 2, 1e-3);
        T.dragTo(hs[N], new V3(0.5, 0, 0)); T.step(); o.narrows = s.r.m > 0 && 2 * s.r.m < 1.6;
        T.dragTo(hs[N], new V3(1.2, 0.4, 0)); T.step(); o.not_separable = s.r.m < 0;
        return o;
      },
    };
  },
};
