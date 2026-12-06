// The Jacobian: a small square on the left is pushed through a map of the plane and lands on the right. Near one
// point the map acts like its matrix of slopes, so the square lands close to a parallelogram, and the area of the
// image divided by the area of the square is the determinant of that matrix.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, XI = -1.05, XO = 1.05, ZC = 0.15, NL = 9, NS = 24, SIZES = [0.5, 0.25, 0.1], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Each map: the rule f, its matrix of slopes J = [dx/du, dx/dv, dy/du, dy/dv] worked out by hand, the stretch of (u, v) drawn, and the drawing scale.
export const MAPS = [
  { name: 'Polar', rule: '(r, θ) → (r cos θ, r sin θ)', vars: 'r, θ', f: (u, v) => [u * Math.cos(v), u * Math.sin(v)], J: (u, v) => [Math.cos(v), -u * Math.sin(v), Math.sin(v), u * Math.cos(v)], dom: [0, 1.5, 0, Math.PI], oc: [0, 0.75], S: 0.58, start: [0.9, 0.8] },
  { name: 'Shear', rule: '(u, v) → (1.5u + 0.5v, v)', vars: 'u, v', f: (u, v) => [1.5 * u + 0.5 * v, v], J: () => [1.5, 0.5, 0, 1], dom: [-0.8, 0.8, -0.8, 0.8], oc: [0, 0], S: 0.55, start: [0.2, 0.3] },
  { name: 'Fold', rule: '(u, v) → (u, v²)', vars: 'u, v', f: (u, v) => [u, v * v], J: (u, v) => [1, 0, 0, 2 * v], dom: [-1.2, 1.2, -1.2, 1.2], oc: [0, 0.72], S: 0.6, start: [0.3, 0.7] },
];
export const det = (m, u, v) => { const [a, b, c, d] = m.J(u, v); return a * d - b * c; };
// The signed area of the image of the square of side d centred at (u, v): the image of its edge, n points a side, by the shoelace rule.
export function imageArea(m, u, v, d, n = 24) {
  const P = []; for (const [a0, b0, a1, b1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < n; i++) { const t = i / n; P.push(m.f(u + d / 2 * (a0 + (a1 - a0) * t), v + d / 2 * (b0 + (b1 - b0) * t))); }
  return P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
}
export default {
  id: 'jacobian-stretch', group: 'Vector calculus', title: 'The Jacobian', blurb: 'A map turns a small square into a parallelogram.',
  create(k) {
    const s = { map: 0, size: 0, u: 0, v: 0, det: 0, ratio: 0, key: '' }, t = new V3(), q = [0, 1, 2, 3].map(() => new V3()), M = () => MAPS[s.map];
    // the picture stands on the wall y = 0: the plane of (u, v) on the left and the plane of (x, y) on the right, drawn at one scale
    const toIn = (u, v, o, y = 0) => { const m = M(); return o.set(XI + m.S * (u - (m.dom[0] + m.dom[1]) / 2), y, ZC + m.S * (v - (m.dom[2] + m.dom[3]) / 2)); };
    const toOut = (x, y, o, yy = 0) => { const m = M(); return o.set(XO + m.S * (x - m.oc[0]), yy, ZC + m.S * (y - m.oc[1])); };
    const uv = p => { const m = M(); return [(p.x - XI) / m.S + (m.dom[0] + m.dom[1]) / 2, (p.z - ZC) / m.S + (m.dom[2] + m.dom[3]) / 2]; };
    const hold = p => { const m = M(), h = SIZES[s.size] / 2, [u, v] = uv(p); return toIn(clamp(u, m.dom[0] + h, m.dom[1] - h), clamp(v, m.dom[2] + h, m.dom[3] - h), p); };
    const sq = k.handle(new V3(), C.yellow, { radius: 0.09, constrain: hold });
    const gu = k.dyn(4 * NL * NS, C.blue, 0.5), gv = k.dyn(4 * NL * NS, C.green, 0.5), inSq = k.quad(C.yellow, 0.5), image = k.param(8, 8, C.yellow, { opacity: 0.55, everyU: 8, everyV: 8, wire: 0.8 }), para = k.dyn(5, C.pink, 1, true);
    const ar = c => k.arrow(c, { shaft: 0.012, head: 0.06, headR: 0.03 }), inU = ar(C.blue), inV = ar(C.green), outU = ar(C.blue), outV = ar(C.green);
    k.label('before', '#e8eaee', { size: 0.7, wide: 2, upright: true, px: 60 }).position.set(XI, 0, 1.45); k.label('after', '#e8eaee', { size: 0.7, wide: 2, upright: true, px: 60 }).position.set(XO, 0, 1.45);
    function load(n) {
      s.map = n; const m = M(), [u0, u1, v0, v1] = m.dom, H = 2 * NL * NS; let a = 0;
      // blue lines run in the direction of the first variable and green lines in the direction of the second, before and after the map
      for (let i = 0; i < NL; i++) for (let j = 0; j < NS; j++) for (const e of [0, 1]) { const c = i / (NL - 1), r = (j + e) / NS, ub = u0 + (u1 - u0) * r, vb = v0 + (v1 - v0) * c, ug = u0 + (u1 - u0) * c, vg = v0 + (v1 - v0) * r;
        gu.put(a, toIn(ub, vb, t)); gu.put(H + a, toOut(...m.f(ub, vb), t)); gv.put(a, toIn(ug, vg, t)); gv.put(H + a, toOut(...m.f(ug, vg), t)); a++; }
      gu.flush(); gv.flush(); toIn(m.start[0], m.start[1], sq.p); s.key = ''; k.dirty();
    }
    function build() {
      const m = M(), d = SIZES[s.size], [u, v] = uv(sq.p), J = m.J(u, v), c = m.f(u, v), h = d / 2; s.u = u; s.v = v; s.det = det(m, u, v); s.ratio = imageArea(m, u, v, d) / (d * d);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => toIn(u + a * h, v + b * h, q[i], -0.01)); inSq.set(q[0], q[1], q[2], q[3]); inU.set(q[0], q[1]); inV.set(q[0], q[3]);
      image.set((a, b, o) => toOut(...m.f(u + d * (a - 0.5), v + d * (b - 0.5)), o, -0.01));
      // the pink parallelogram: the image of the centre, plus the matrix applied to each corner's offset from the centre
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => toOut(c[0] + (J[0] * a + J[1] * b) * h, c[1] + (J[2] * a + J[3] * b) * h, q[i], -0.02)); [0, 1, 2, 3, 0].forEach((n, i) => para.put(i, q[n])); para.flush(); outU.set(q[0], q[1]); outV.set(q[0], q[3]); k.dirty();
    }
    load(0);
    return {
      hint: 'Grab the yellow ball and carry the small square over the left picture. Its image moves on the right.',
      buttons: [{ label: () => MAPS[(s.map + 1) % MAPS.length].name + ' map', act: () => load((s.map + 1) % MAPS.length) }, { label: () => 'Square side ' + SIZES[(s.size + 1) % SIZES.length], act: () => { s.size = (s.size + 1) % SIZES.length; } }],
      s, sq, toIn,
      update() { hold(sq.p); const key = [s.map, s.size, sq.p.x, sq.p.z].join(); if (key !== s.key) { s.key = key; build(); } },
      draw(x) {
        const m = M(), J = m.J(s.u, s.v), row = (label, text, y, col = '#e8eaee', X = 560) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(m.name + ':  ' + m.rule, 44, 142); row('Square centre ' + m.vars, '(' + fmt(s.u) + ', ' + fmt(s.v) + ')', 196, css(C.yellow), 460); row('Jacobian matrix there', '', 272);
        x.textAlign = 'right'; [[J[0], J[2]], [J[1], J[3]]].forEach((col, c) => { x.fillStyle = css(c ? C.green : C.blue); col.forEach((val, r) => x.fillText(fmt(val), 570 + 130 * c, 252 + 44 * r)); }); x.textAlign = 'left';
        x.strokeStyle = '#e8eaee'; x.lineWidth = 3; for (const [X, e] of [[470, 12], [716, -12]]) { x.beginPath(); x.moveTo(X + e, 216); x.lineTo(X, 216); x.lineTo(X, 308); x.lineTo(X + e, 308); x.stroke(); }
        row('Its determinant', fmt(s.det, 3), 354, css(C.pink)); row('Image area ÷ square area', fmt(s.ratio, 3), 406, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const why = s.map === 0 ? ['Here the determinant is r: a square farther from the', 'centre covers more ground. It is the r in r dr dθ.']
          : s.map === 1 ? ['This map has the same matrix everywhere, so the', 'image is the parallelogram exactly, at any size.']
          : Math.abs(s.v) < 0.03 ? ['On the fold line the determinant is zero: the square', 'is squashed flat and its image has no area.']
          : s.v < 0 ? ['Below the fold line the image is turned over, so the', 'determinant and the area ratio are negative.'] : ['Here the determinant is 2v. Carry the square down', 'to the fold line and its image is squashed flat.'];
        ['The Jacobian matrix holds the slopes of the map at', 'one point. Near that point the map acts like the', 'matrix: the image is close to the pink parallelogram.'].concat(why).forEach((l, i) => x.fillText(l, 44, 454 + 36 * i + (i > 2 ? 8 : 0)));
      },
      reset() { s.size = 0; load(0); },
      test(T) {
        const o = {}, e = 1e-6, go = (u, v) => { T.dragTo(sq, toIn(u, v, new V3())); T.step(); };
        o.matrices_match_slopes = MAPS.every(m => [[0.7, 0.4], [1.3, 2.1], [0.2, -0.9]].every(([u, v]) => { const J = m.J(u, v), a = m.f(u + e, v), b = m.f(u - e, v), c = m.f(u, v + e), d = m.f(u, v - e);
          return T.near(J[0], (a[0] - b[0]) / (2 * e), 1e-8) && T.near(J[2], (a[1] - b[1]) / (2 * e), 1e-8) && T.near(J[1], (c[0] - d[0]) / (2 * e), 1e-8) && T.near(J[3], (c[1] - d[1]) / (2 * e), 1e-8); }));
        o.tiny_square_ratio_is_determinant = MAPS.every(m => [[0.7, 0.4], [1.3, 1.1], [0.9, -0.6]].every(([u, v]) => T.near(imageArea(m, u, v, 1e-3) / 1e-6, det(m, u, v), 1e-4)));
        o.polar_determinant_is_r = T.near(s.u, 0.9, 1e-9) && T.near(s.det, 0.9, 1e-12) && T.near(s.ratio, 0.9, 1e-3);
        // a polar square is a piece of a ring, whose area is known: half the difference of the squared radii, times the angle
        const ring = (r, d) => ((r + d / 2) ** 2 - (r - d / 2) ** 2) / 2 * d; o.polar_area_by_hand = T.near(s.ratio * 0.25, ring(0.9, 0.5), 1e-4);
        go(0.4, 2); const near = s.ratio; go(1.2, 2); o.farther_out_covers_more = T.near(s.ratio / near, 3, 1e-3) && T.near(s.det, 1.2, 1e-9) && T.near(sq.p.y, 0, 1e-12);
        go(-5, 9); o.kept_inside_the_picture = T.near(s.u, 0.25, 1e-9) && T.near(s.v, Math.PI - 0.25, 1e-9);
        T.press(1); T.step(); o.smaller_square = SIZES[s.size] === 0.25 && T.near(s.u, 0.25, 1e-9) && T.near(s.ratio, 0.25, 1e-3);
        // the true image and the parallelogram part company by an amount that falls four times when the side is halved
        const gap = d => { const m = MAPS[0], c = m.f(1, 1), J = m.J(1, 1), p = m.f(1 + d / 2, 1 + d / 2); return Math.hypot(p[0] - c[0] - (J[0] + J[1]) * d / 2, p[1] - c[1] - (J[2] + J[3]) * d / 2); }; o.parallelogram_fits_better_when_small = T.near(gap(0.02) / gap(0.01), 4, 0.05) && gap(0.5) > 0.05 && gap(0.1) < 0.005;
        T.press(0); go(0.4, -0.5); o.shear_is_exact = s.map === 1 && T.near(s.det, 1.5, 1e-12) && T.near(s.ratio, 1.5, 1e-10) && T.near(imageArea(MAPS[1], -0.3, 0.6, 0.5) / 0.25, 1.5, 1e-10);
        T.press(0); go(0.3, 0); o.fold_line_is_flat = s.map === 2 && T.near(s.det, 0, 1e-9) && T.near(s.ratio, 0, 1e-9); go(0.3, -0.6); o.below_the_fold_is_negative = T.near(s.det, -1.2, 1e-9) && T.near(s.ratio, -1.2, 1e-9);
        return o;
      },
    };
  },
};
