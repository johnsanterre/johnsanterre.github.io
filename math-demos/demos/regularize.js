// L1 and L2 penalties: the floor is the space of two weights. The rings are the loss's contours around its best
// point. A penalty keeps the weights inside a budget: a circle for L2, a diamond for L1. The chosen weights are where
// the lowest contour first touches the budget; the diamond's corners often make one weight exactly zero.
import { THREE, C, css, fmt, clampBox, contour, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A1 = 1.0, A2 = 1.8, RAIL_Y = -2.6, TMAX = 2.4;
export const loss = (w1, w2, c) => 0.5 * (A1 * (w1 - c[0]) ** 2 + A2 * (w2 - c[1]) ** 2);
// Euclidean projection onto the L1 ball of radius t (2D case of the sort-and-threshold rule).
export function projL1(v, t) { const a = Math.abs(v[0]), b = Math.abs(v[1]); if (a + b <= t) return v.slice(); const hi = Math.max(a, b), lo = Math.min(a, b); let lam = (a + b - t) / 2; if (lo - lam < 0) lam = hi - t; return [Math.sign(v[0]) * Math.max(0, a - lam), Math.sign(v[1]) * Math.max(0, b - lam)]; }
export function projL2(v, t) { const n = Math.hypot(v[0], v[1]); return n <= t ? v.slice() : [v[0] * t / n, v[1] * t / n]; }
// Projected gradient descent on the loss inside the budget.
export function solve(c, t, kind) { let w = [0, 0]; const P = kind === 'L1' ? projL1 : projL2; for (let i = 0; i < 600; i++) { w = P([w[0] - 0.5 * A1 * (w[0] - c[0]), w[1] - 0.5 * A2 * (w[1] - c[1])], t); } return w; }
export default {
  id: 'regularize', group: 'ML: training', title: 'L1 and L2 penalties', blurb: 'A budget on the weights; L1 sets some to zero.',
  create(k) {
    k.refGrid(2);
    const s = { kind: 'L1', t: 0.6, w: [0, 0] }, rail = k.rail(new V3(-2, RAIL_Y, 0), new V3(2, RAIL_Y, 0)), tOf = v => TMAX * rail.t(v);
    const ht = k.handle(rail.at(0.6 / TMAX), C.white, { radius: 0.12, constrain: rail.constrain });
    const hc = k.handle(new V3(1.5, 0.3, 0), C.pink, { radius: 0.12, constrain: v => { clampBox(v, 1.9); v.z = 0; return v; } });
    const rings = k.dyn(20000, 0x58c4dd, 0.55), touch = k.dyn(4000, C.yellow, 0.95), budget = k.dyn(2 * 96, C.white, 0.9), sol = k.ball(C.yellow, 0.09), lift = k.dyn(2, C.yellow, 0.8);
    const key = { a: '' };
    return {
      hint: 'Slide the white ball to change the budget. Move the pink ball to move the loss’s best point.',
      buttons: [{ label: () => s.kind === 'L1' ? 'Use L2 (circle)' : 'Use L1 (diamond)', act: () => { s.kind = s.kind === 'L1' ? 'L2' : 'L1'; } }],
      s, ht, hc,
      update() {
        s.t = Math.max(0.02, tOf(ht.p)); const c = [hc.p.x, hc.p.y], K = [c[0], c[1], s.t, s.kind].join();
        if (K !== key.a) {
          key.a = K; s.w = solve(c, s.t, s.kind); let m = 0;
          for (const lev of [0.05, 0.2, 0.45, 0.8, 1.25, 1.8, 2.5]) { const seg = contour((x, y) => loss(x, y, c) - lev, 2, 64); for (let i = 0; i < seg.length / 2 && m < 20000; i++) rings.put(m++, new V3(seg[2 * i], seg[2 * i + 1], 0.005)); } rings.flush(m);
          const L = loss(s.w[0], s.w[1], c), seg = L > 1e-6 ? contour((x, y) => loss(x, y, c) - L, 2, 90) : []; let q = 0; for (let i = 0; i < seg.length / 2 && q < 4000; i++) touch.put(q++, new V3(seg[2 * i], seg[2 * i + 1], 0.01)); touch.flush(q);
          for (let i = 0; i < 48; i++) { const a0 = i / 48 * Math.PI * 2, a1 = (i + 1) / 48 * Math.PI * 2, pt = a => s.kind === 'L2' ? [s.t * Math.cos(a), s.t * Math.sin(a)] : (() => { const cx = Math.cos(a), cy = Math.sin(a), r = s.t / (Math.abs(cx) + Math.abs(cy)); return [r * cx, r * cy]; })();
            const p0 = pt(a0), p1 = pt(a1); budget.put(2 * i, new V3(p0[0], p0[1], 0.012)); budget.put(2 * i + 1, new V3(p1[0], p1[1], 0.012)); } budget.flush(96);
          sol.position.set(s.w[0], s.w[1], 0.05); lift.put(0, new V3(s.w[0], s.w[1], 0)); lift.put(1, new V3(s.w[0], s.w[1], 0.6)); lift.flush(2);
        }
        k.dirty();
      },
      draw(x) {
        const zero = Math.abs(s.w[0]) < 1e-6 || Math.abs(s.w[1]) < 1e-6, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Penalty', s.kind === 'L1' ? 'L1  |w₁| + |w₂| ≤ t' : 'L2  w₁² + w₂² ≤ t²', 140); row('Budget t', fmt(s.t), 196);
        row('Best weights', '(' + fmt(hc.p.x) + ', ' + fmt(hc.p.y) + ')', 252, css(C.pink)); row('Chosen weights', '(' + fmt(s.w[0], 3) + ', ' + fmt(s.w[1], 3) + ')', 308, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = zero ? '#83c167' : '#c3c9d3';
        const t = zero && s.t < Math.abs(hc.p.x) + Math.abs(hc.p.y) ? ['One weight is exactly zero: the lowest ring touched', 'the budget at a corner. This is why L1 picks out', 'a few features and drops the rest.'] :
          s.kind === 'L2' ? ['The circle has no corners, so L2 shrinks both weights', 'toward zero but rarely makes either exactly zero.'] : ['The lowest ring touches an edge of the diamond here.', 'Shrink the budget and watch for a corner.'];
        t.forEach((l, i) => x.fillText(l, 44, 400 + 40 * i));
      },
      reset() { s.kind = 'L1'; ht.p.copy(rail.at(0.6 / TMAX)); hc.p.set(1.5, 0.3, 0); key.a = ''; k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.l1_corner = T.near(s.w[0], 0.6, 1e-4) && T.near(s.w[1], 0, 1e-6);
        T.press(0); T.step(); o.l2_both = s.kind === 'L2' && s.w[1] > 0.05 && T.near(Math.hypot(s.w[0], s.w[1]), 0.6, 1e-4);
        T.dragTo(ht, new V3(2, RAIL_Y, 0)); T.step(); o.big_budget_free = T.near(s.w[0], 1.5, 1e-4) && T.near(s.w[1], 0.3, 1e-4);
        o.proj = T.near(projL1([1.4, 0.5], 0.6)[0], 0.6) && projL1([1.4, 0.5], 0.6)[1] === 0 && T.near(projL1([0.5, 0.5], 0.6)[0], 0.3);
        return o;
      },
    };
  },
};
