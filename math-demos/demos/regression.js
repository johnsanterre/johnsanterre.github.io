// Least squares: a plane fitted through points the viewer can move. The pink lines are the misses it makes as small as it can.
import { THREE, C, css, fmt, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 7, S = 2;
function points(seed) { const r = rng(seed), a = r() - 0.5, b = (r() - 0.5) * 0.9, c = (r() - 0.5) * 0.9, out = []; for (let i = 0; i < N; i++) { const x = (r() * 2 - 1) * 1.6, y = (r() * 2 - 1) * 1.6; out.push(new V3(x, y, a + b * x + c * y + (r() - 0.5) * 1.7)); } return out; }
// Solve the three normal equations for z = a + b x + c y by Cramer's rule; null when the points line up in x and y.
export function fit(P) {
  let n = P.length, sx = 0, sy = 0, sz = 0, sxx = 0, sxy = 0, syy = 0, sxz = 0, syz = 0;
  for (const p of P) { sx += p.x; sy += p.y; sz += p.z; sxx += p.x * p.x; sxy += p.x * p.y; syy += p.y * p.y; sxz += p.x * p.z; syz += p.y * p.z; }
  const det = (m) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
  const D = det([n, sx, sy, sx, sxx, sxy, sy, sxy, syy]); if (Math.abs(D) < 1e-9) return null;
  return [det([sz, sx, sy, sxz, sxx, sxy, syz, sxy, syy]) / D, det([n, sz, sy, sx, sxz, sxy, sy, syz, syy]) / D, det([n, sx, sz, sx, sxx, sxz, sy, sxy, syz]) / D];
}
export default {
  id: 'regression', group: 'ML: models', title: 'Least squares plane', blurb: 'Move a point and the fitted plane follows.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 1, w: [0, 0, 0], sse: 0, r2: 0, res: [] };
    const hs = points(s.seed).map(p => k.handle(p, C.blue, { radius: 0.1, solid: true, constrain: v => clampBox(v, S) }));
    const sheet = k.quad(C.yellow, 0.22), miss = k.dyn(2 * N, C.pink, 1), q = [new V3(), new V3(), new V3(), new V3()], v = new V3();
    return {
      hint: 'Grab any blue ball and move it. The plane settles where the pink misses, squared and added, are smallest.',
      buttons: [{ label: () => 'New points', act: () => { s.seed++; points(s.seed).forEach((p, i) => hs[i].p.copy(p)); } }],
      s, hs,
      update() {
        const w = fit(hs.map(h => h.p)) || s.w; s.w = w; const z = (x, y) => w[0] + w[1] * x + w[2] * y;
        [[-S, -S], [S, -S], [S, S], [-S, S]].forEach(([a, b], i) => q[i].set(a, b, z(a, b))); sheet.set(q[0], q[1], q[2], q[3]);
        let mean = 0; hs.forEach(h => mean += h.p.z / N); s.sse = 0; let tot = 0;
        s.res = hs.map((h, i) => { const r = h.p.z - z(h.p.x, h.p.y); s.sse += r * r; tot += (h.p.z - mean) ** 2; miss.put(2 * i, h.p); miss.put(2 * i + 1, v.set(h.p.x, h.p.y, h.p.z - r)); return r; });
        miss.flush(); s.r2 = tot > 1e-9 ? 1 - s.sse / tot : 1;
      },
      draw(x) {
        const sg = n => (n < 0 ? '− ' : '+ ') + fmt(Math.abs(n));
        x.font = '40px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('z = ' + fmt(s.w[0]) + ' ' + sg(s.w[1]) + ' x ' + sg(s.w[2]) + ' y', 44, 160);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('Points', String(N), 250); row('Sum of squared misses', fmt(s.sse, 3), 310, css(C.pink)); row('R²', fmt(s.r2, 3), 370);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('Each pink line runs straight up or down from a point', 44, 450); x.fillText('to the plane. Its length is that point’s miss.', 44, 488);
        x.fillText('Lift one point far from the rest, and the whole', 44, 540); x.fillText('plane tilts toward it.', 44, 578);
      },
      reset() { s.seed = 1; points(1).forEach((p, i) => hs[i].p.copy(p)); k.dirty(); },
      test(T) {
        const o = {}, pl = (x, y) => 0.5 + 0.3 * x - 0.2 * y; T.step(); o.starts_with_misses = s.sse > 0.05 && s.r2 < 1;
        hs.forEach(h => T.dragTo(h, new V3(h.p.x, h.p.y, pl(h.p.x, h.p.y)))); T.step();
        o.exact_plane = T.near(s.w[0], 0.5) && T.near(s.w[1], 0.3) && T.near(s.w[2], -0.2) && s.sse < 1e-9 && T.near(s.r2, 1);
        T.dragTo(hs[0], new V3(hs[0].p.x, hs[0].p.y, hs[0].p.z + 0.9)); T.step(); o.one_outlier = s.sse > 0.1 && Math.abs(s.res.reduce((a, b) => a + b, 0)) < 1e-9 && Math.abs(s.res[0]) > 0.3;
        const before = hs[1].p.clone(); T.press(0); o.new_points = s.seed === 2 && hs[1].p.distanceTo(before) > 0.05;
        return o;
      },
    };
  },
};
