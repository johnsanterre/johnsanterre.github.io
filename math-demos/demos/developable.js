// Surfaces that unroll: a cone and a cylinder open out flat with no stretching. They can, because each is made of
// straight lines along which it does not bend, so its two principal curvatures multiply to zero at every point.
// A curve drawn on the sheet keeps its length all the way, and on the flat sheet it is a straight line.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R0 = 0.6, HC = 1.5, YW = 0.6, ZC = 0.1, ALPHA = Math.PI / 6, L = 1.7, APEX = new V3(0, 0.2, 1.8), NC = 160, HALF = Math.PI / 2, NAMES = ['Cone', 'Cylinder'];
const F0 = [[-1.2, -0.5], [-1.3, 0.25]], AB1 = [[0.82, 0.8], [0.84, 0.85]], lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// A point (X, Y) of the flat sheet from two numbers a and b between 0 and 1. The cone's sheet is a half disc, the cylinder's a rectangle.
export const flat = (kind, a, b) => kind === 0 ? [L * b * Math.sin(HALF * (2 * a - 1)), -L * b * Math.cos(HALF * (2 * a - 1))] : [Math.PI * R0 * (2 * a - 1), HC * b];
// Where the point (X, Y) of the flat sheet sits when the sheet is unrolled by t, from 0 (closed) to 1 (flat). Every stage of
// the cylinder is part of a wider cylinder, and every stage of the cone is part of a wider cone, which is tipped up to stand flat.
export function place(kind, t, X, Y, out = new V3()) {
  if (kind === 1) { const q = (1 - t) / R0; return q < 1e-9 ? out.set(X, YW, ZC + Y) : out.set(Math.sin(X * q) / q, YW - (1 - Math.cos(X * q)) / q, ZC + Y); }
  const be = ALPHA + t * (HALF - ALPHA), g = t * HALF, l = Math.hypot(X, Y), ph = Math.atan2(X, -Y) / Math.sin(be), sb = Math.sin(be), cb = Math.cos(be), c = sb * Math.cos(ph);
  return out.set(l * sb * Math.sin(ph), l * (c * Math.cos(g) - cb * Math.sin(g)), -l * (c * Math.sin(g) + cb * Math.cos(g))).add(APEX);
}
// The stretch of the sheet (E, F, G: 1, 0, 1 means none) and its two principal curvatures at a point, by differences of place().
export function curvatures(kind, t, X, Y) {
  const e = 1e-3, P = (a, b) => place(kind, t, X + a * e, Y + b * e), p0 = P(0, 0), xu = P(1, 0).sub(P(-1, 0)).divideScalar(2 * e), xv = P(0, 1).sub(P(0, -1)).divideScalar(2 * e), n = new V3().crossVectors(xu, xv).normalize();
  const Lu = P(1, 0).add(P(-1, 0)).addScaledVector(p0, -2).dot(n) / (e * e), N = P(0, 1).add(P(0, -1)).addScaledVector(p0, -2).dot(n) / (e * e), M = P(1, 1).sub(P(1, -1)).sub(P(-1, 1)).add(P(-1, -1)).dot(n) / (4 * e * e);
  const E = xu.dot(xu), F = xu.dot(xv), G = xv.dot(xv), D = E * G - F * F, H = (E * N - 2 * F * M + G * Lu) / (2 * D), K = (Lu * N - M * M) / D, r = Math.sqrt(Math.max(0, H * H - K)), k1 = H + r, k2 = H - r;
  return { E, F, G, K, big: Math.abs(k1) > Math.abs(k2) ? k1 : k2, small: Math.abs(k1) > Math.abs(k2) ? k2 : k1 };
}
// The length in space of the curve that is the straight line from p to q on the flat sheet.
export function curveLength(kind, t, p, q, n = NC) { let len = 0; const a = place(kind, t, p[0], p[1]), b = new V3(); for (let i = 1; i <= n; i++) { place(kind, t, p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, b); len += a.distanceTo(b); a.copy(b); } return len; }
export default {
  id: 'developable', group: 'Curves and surfaces', title: 'Surfaces that unroll', blurb: 'Unroll a cone and a cylinder flat with no stretching.',
  create(k) {
    k.refGrid(2);
    const s = { kind: 0, t: 0, sheet: '', ab: AB1[0].slice(), len: 0, flatLen: 0, big: 0, small: 0, K: 0, go: 0, drawn: '' }, p = new V3();
    const rail = k.rail(new V3(-1.2, -1.95, 0), new V3(1.2, -1.95, 0)), sheet = k.param(48, 10, C.teal, { opacity: 0.55, everyU: 4, everyV: 5, wire: 0.35 }), line = k.dyn(NC + 1, C.yellow, 1, true), foot = k.ball(C.yellow, 0.06);
    // The yellow ball stays on the sheet: the nearest point of a coarse grid in (a, b), then of two finer grids round it.
    const onSheet = x => { let ba = 0.5, bb = 0.5, bd = Infinity, sa = 0.48, sb = 0.46, ca = 0.5, cb = 0.52; for (let pass = 0; pass < 3; pass++) { for (let i = -12; i <= 12; i++) for (let j = -8; j <= 8; j++) { const a = lim(ca + sa * i / 12, 0.02, 0.98), b = lim(cb + sb * j / 8, 0.06, 0.98), f = flat(s.kind, a, b), d = place(s.kind, s.t, f[0], f[1], p).distanceToSquared(x); if (d < bd) { bd = d; ba = a; bb = b; } } ca = ba; cb = bb; sa /= 10; sb /= 7; } s.ab = [ba, bb]; const f = flat(s.kind, ba, bb); return place(s.kind, s.t, f[0], f[1], x); };
    const hy = k.handle(new V3(), C.yellow, { radius: 0.1, solid: true, constrain: onSheet }), hr = k.handle(rail.at(0), C.pink, { radius: 0.12, constrain: rail.constrain });
    k.label('closed', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(-1.2, -1.95, -0.25); k.label('flat', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(1.2, -1.95, -0.25);
    return {
      hint: 'Slide the pink ball to unroll the sheet. Move the yellow ball to draw another curve on it.',
      buttons: [{ label: () => NAMES[1 - s.kind], act: () => { s.kind = 1 - s.kind; s.ab = AB1[s.kind].slice(); } }, { label: () => rail.t(hr.p) > 0.5 ? 'Roll up' : 'Unroll', act: () => { s.go = rail.t(hr.p) > 0.5 ? -1 : 1; } }],
      s, hy, hr, rail,
      update(dt) {
        if (hr.held) s.go = 0; if (s.go) { const u = lim(rail.t(hr.p) + s.go * dt / 3, 0, 1); hr.p.copy(rail.at(u)); if (u <= 0 || u >= 1) s.go = 0; }
        const t = rail.t(hr.p), f1 = flat(s.kind, s.ab[0], s.ab[1]), f0 = F0[s.kind], key = [s.kind, t, f1].join('|');
        s.t = t; if (s.sheet !== s.kind + '|' + t) { s.sheet = s.kind + '|' + t; sheet.set((a, b, out) => { const f = flat(s.kind, a, b); return place(s.kind, t, f[0], f[1], out); }); }
        if (!hy.held) place(s.kind, t, f1[0], f1[1], hy.p);
        if (key !== s.drawn) { s.drawn = key; for (let i = 0; i <= NC; i++) line.put(i, place(s.kind, t, f0[0] + (f1[0] - f0[0]) * i / NC, f0[1] + (f1[1] - f0[1]) * i / NC, p)); line.flush(); place(s.kind, t, f0[0], f0[1], foot.position);
          s.len = curveLength(s.kind, t, f0, f1); s.flatLen = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]); const c = curvatures(s.kind, t, f1[0], f1[1]); s.big = c.big; s.small = c.small; s.K = c.K; k.dirty(); }
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', X = 440) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        row('Yellow curve now', fmt(s.len, 3), 142, css(C.yellow)); row('Its length when flat', fmt(s.flatLen, 3), 194, css(C.yellow)); row('Curvatures at the ball', fmt(s.big) + ' and ' + fmt(s.small), 246); row('Their product', fmt(s.K, 3), 298);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The sheet is made of straight lines, the white lines', 'that run ' + (s.kind ? 'up the cylinder' : 'down from the tip') + '. Along them it does not', 'bend, so one curvature is 0 and the product is 0.', 'A sheet like that can open out flat with no stretch:', 'the yellow curve keeps its length all the way.'].forEach((t, i) => x.fillText(t, 44, 358 + 38 * i));
        x.fillStyle = '#e8eaee'; x.fillText(s.t >= 1 ? 'Flat: the yellow curve is a straight line.' : s.t <= 0 ? 'Closed: the yellow curve winds round the ' + NAMES[s.kind].toLowerCase() + '.' : 'Part-way: bent less, and still not stretched.', 44, 566);
      },
      reset() { s.kind = 0; s.ab = AB1[0].slice(); s.go = 0; s.sheet = ''; hr.p.copy(rail.at(0)); k.dirty(); },
      test(T) {
        const o = {}, spots = [[0.2, 0.5], [0.85, 0.9], [0.5, 0.3], [0.07, 0.7]], stages = [0, 0.25, 0.6, 0.9, 1]; let still = true, zero = true, bend = true;
        // from differences of the points alone: no stretch at any stage (E, F, G = 1, 0, 1), curvature product 0, and the one bend equal to the cone's or cylinder's own formula
        for (const kind of [0, 1]) for (const t of stages) for (const [a, b] of spots) { const f = flat(kind, a, b), c = curvatures(kind, t, f[0], f[1]), be = ALPHA + t * (HALF - ALPHA), want = kind ? (1 - t) / R0 : 1 / (Math.tan(be) * Math.hypot(f[0], f[1]));
          if (!T.near(c.E, 1, 1e-5) || !T.near(c.G, 1, 1e-5) || !T.near(c.F, 0, 1e-5)) still = false; if (Math.abs(c.K) > 1e-5 || Math.abs(c.small) > 1e-4) zero = false; if (!T.near(Math.abs(c.big), want, 1e-4)) bend = false; }
        o.no_stretch_at_any_stage = still; o.curvature_product_is_zero = zero; o.one_bend_matches_formula = bend;
        // closed, the cone is a true cone (every point at 30° from the axis, seam shut) and the cylinder a true cylinder
        let shut = true; for (const b of [0.2, 0.6, 1]) { const c0 = place(0, 0, ...flat(0, 0, b)), c1 = place(0, 0, ...flat(0, 1, b)), m = place(0, 0, ...flat(0, 0.3, b)).sub(APEX), y0 = place(1, 0, ...flat(1, 0, b)), y1 = place(1, 0, ...flat(1, 1, b)), ym = place(1, 0, ...flat(1, 0.3, b));
          if (c0.distanceTo(c1) > 1e-9 || y0.distanceTo(y1) > 1e-9 || !T.near(-m.z / m.length(), Math.cos(ALPHA), 1e-9) || !T.near(Math.hypot(ym.x, ym.y), R0, 1e-9)) shut = false; }
        o.closed_shapes_are_true = shut;
        T.step(); const l0 = s.len, f0 = F0[0], f1 = flat(0, ...s.ab); o.closed_curve_length = s.t === 0 && T.near(l0, Math.hypot(f1[0] - f0[0], f1[1] - f0[1]), 2e-4) && T.near(s.flatLen, l0, 2e-4) && Math.abs(s.big) > 0.5 && Math.abs(s.K) < 1e-5;
        T.dragTo(hr, rail.at(0.4)); T.step(); const l1 = s.len; T.dragTo(hr, rail.at(1)); T.step(); const mid = place(0, 1, (f0[0] + f1[0]) / 2, (f0[1] + f1[1]) / 2);
        o.curve_keeps_its_length = T.near(l1, l0, 2e-4) && T.near(s.len, l0, 2e-4); o.flat_and_straight = s.t === 1 && T.near(hy.p.y, APEX.y, 1e-9) && mid.distanceTo(hy.p.clone().add(place(0, 1, f0[0], f0[1])).multiplyScalar(0.5)) < 1e-9 && Math.abs(s.big) < 1e-5;
        T.dragTo(hr, rail.at(0.3)); const target = new V3(-0.7, -0.2, 0.9); T.dragTo(hy, target); T.step(); let closer = false; for (let i = 0; i <= 150; i++) for (let j = 0; j <= 60; j++) { const f = flat(0, 0.02 + 0.96 * i / 150, 0.06 + 0.92 * j / 60); if (place(0, s.t, f[0], f[1]).distanceTo(target) < hy.p.distanceTo(target) - 0.01) closer = true; }
        o.ball_stays_on_sheet = !closer && hy.p.distanceTo(place(0, s.t, ...flat(0, ...s.ab))) < 1e-12 && T.near(s.len, s.flatLen, 2e-4);
        T.press(0); T.step(); const lc = s.len; o.cylinder = s.kind === 1 && T.near(lc, s.flatLen, 2e-4) && T.near(Math.abs(s.big), 0.7 / R0, 1e-4) && Math.abs(s.K) < 1e-5;
        T.press(1); T.step(3); const part = s.t; hr.p.copy(rail.at(0.97)); T.step(8); o.unroll_button = part > 0.3 && part < 0.4 && s.t === 1 && s.go === 0 && T.near(s.len, lc, 2e-4) && T.near(hy.p.y, YW, 1e-9); T.press(1); hr.p.copy(rail.at(0.03)); T.step(8); o.roll_up_button = s.t === 0 && s.go === 0 && T.near(Math.hypot(hy.p.x, hy.p.y), R0, 1e-9);
        return o;
      },
    };
  },
};
