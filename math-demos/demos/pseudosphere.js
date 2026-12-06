// Pseudosphere: the horn made by spinning a tractrix. It is saddle-shaped at every point with the same Gaussian
// curvature, −1/R². A triangle whose sides are geodesics has corners that add to less than 180°, and the shortfall
// is the triangle's area divided by R². (Unrolled, the horn is a strip of the hyperbolic half-plane: X is the angle
// round the axis and Y = cosh u, and its geodesics there are half-circles centred on the line Y = 0.)
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.5, UMIN = 0.05, UMAX = 2.25, PHI = 2.7, NS = 40, DEG = Math.PI / 180, START = [[-0.95, 0.45], [0.95, 0.55], [0.1, 1.85]];
// The point of the horn at angle X round the axis and height parameter u = acosh Y, lifted a little way off the surface.
export function toSpace(X, Y, out = new V3(), lift = 0) { const t = Math.sqrt(Math.max(0, Y * Y - 1)) / Y, r = R / Y + lift * t; return out.set(r * Math.sin(X), -r * Math.cos(X), R * (Math.acosh(Y) - t) + lift / Y); }
// The geodesic from p to q at the fraction s: X moves evenly, and Y² is the straight blend of the ends plus s(1 − s)ΔX² (a half-circle).
export const geodesic = (p, q, s) => [p[0] + s * (q[0] - p[0]), Math.sqrt((1 - s) * p[1] * p[1] + s * q[1] * q[1] + s * (1 - s) * (q[0] - p[0]) ** 2)];
// The angle at corner a between the geodesics to b and to c. The (X, Y) picture keeps angles, so it is the angle between the two starting directions there.
export function corner(a, b, c) { const d = q => [q[0] - a[0], (q[1] * q[1] - a[1] * a[1] + (q[0] - a[0]) ** 2) / (2 * a[1])], [bx, by] = d(b), [cx, cy] = d(c); return Math.atan2(Math.abs(bx * cy - by * cx), bx * cx + by * cy); }
// Area ÷ R² by slicing: at each X the triangle runs between two sides, and the slice from Y = lo to Y = hi has area 1/lo − 1/hi.
export function area(a, b, c) {
  const [p, q, r] = [a, b, c].sort((m, n) => m[0] - n[0]), y = (m, n, X) => { const s = (X - m[0]) / (n[0] - m[0]); return Math.sqrt((1 - s) * m[1] * m[1] + s * n[1] * n[1] + (X - m[0]) * (n[0] - X)); };
  const part = (m, n) => { const w = n[0] - m[0], N = 100; if (w < 1e-9) return 0; let I = 0; for (let i = 0; i <= N; i++) { const X = m[0] + w * Math.min(Math.max(i, 1e-7), N - 1e-7) / N; I += (i === 0 || i === N ? 1 : i % 2 ? 4 : 2) * (1 / y(p, r, X) - 1 / y(m, n, X)); } return I * w / (3 * N); };
  return Math.abs(part(p, q) + part(q, r));
}
export default {
  id: 'pseudosphere', group: 'Curves and surfaces', title: 'Pseudosphere', blurb: 'A triangle whose corners add to less than 180°.',
  create(k) {
    k.refGrid(2);
    k.param(64, 28, C.teal, { opacity: 0.55, everyU: 4, everyV: 4, wire: 0.3 }).set((a, b, out) => toSpace(Math.PI * (2 * a - 1), Math.cosh(UMAX * b), out));
    const s = { ang: [0, 0, 0], sum: 0, short: 0, area: 0 }, Q = START.map(([x, u]) => [x, Math.cosh(u)]), p = new V3();
    // A corner stays on the horn: its angle round the axis, and the nearest point of the tractrix at that angle.
    const onHorn = i => v => { const X = Math.max(-PHI, Math.min(PHI, Math.atan2(v.x, -v.y))), rho = Math.hypot(v.x, v.y); let bu = 1, bd = Infinity, span = (UMAX - UMIN) / 2, c = (UMAX + UMIN) / 2;
      for (let pass = 0; pass < 3; pass++) { for (let j = -40; j <= 40; j++) { const u = Math.max(UMIN, Math.min(UMAX, c + span * j / 40)), d = (R / Math.cosh(u) - rho) ** 2 + (R * (u - Math.tanh(u)) - v.z) ** 2; if (d < bd) { bd = d; bu = u; } } c = bu; span /= 30; }
      Q[i] = [X, Math.cosh(bu)]; return toSpace(X, Q[i][1], v); };
    const hs = Q.map((q, i) => k.handle(toSpace(q[0], q[1]), C.yellow, { radius: 0.1, solid: true, constrain: onHorn(i) })), sides = k.dyn(3 * NS + 1, C.yellow, 1, true), names = ['A', 'B', 'C'].map(n => k.label(n, css(C.yellow), { size: 0.6, upright: true }));
    return {
      hint: 'Move the three yellow balls over the horn. The yellow lines between them are the straightest paths.',
      buttons: [], s, hs, Q,
      update() {
        hs.forEach((h, i) => { if (!h.held) toSpace(Q[i][0], Q[i][1], h.p); toSpace(Q[i][0], Q[i][1], names[i].position, 0.2).z += 0.2; });
        for (let e = 0; e < 3; e++) for (let i = 0; i <= NS; i++) { const [X, Y] = geodesic(Q[e], Q[(e + 1) % 3], i / NS); sides.put(e * NS + i, toSpace(X, Y, p, 0.012)); } sides.flush();
        s.ang = [0, 1, 2].map(i => corner(Q[i], Q[(i + 1) % 3], Q[(i + 2) % 3])); s.sum = s.ang[0] + s.ang[1] + s.ang[2]; s.short = Math.PI - s.sum; s.area = area(Q[0], Q[1], Q[2]); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', X = 440) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); }, d = a => fmt(a / DEG, 1) + '°';
        row('Corners A, B, C', s.ang.map(d).join('  '), 142, css(C.yellow), 330); row('They add to', d(s.sum), 194, css(C.yellow)); row('Short of 180° by', d(s.short) + ' = ' + fmt(s.short, 3), 246, css(C.pink)); row('Area ÷ R²', fmt(s.area, 3), 298, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The yellow sides are geodesics, the straightest paths', 'on the horn. On a flat sheet the corners of a triangle', 'add to 180°. The horn is saddle-shaped at every point,', 'with the same curvature −1/R² all over (R is the', 'radius of the rim), and the corners fall short by', 'the area ÷ R², with the angle counted in radians.'].forEach((t, i) => x.fillText(t, 44, 356 + 38 * i));
        x.fillStyle = '#e8eaee'; x.fillText(s.short < 3 * DEG ? 'A small triangle is nearly flat: almost 180°.' : 'A bigger triangle falls further short.', 44, 596);
      },
      reset() { START.forEach(([x, u], i) => { Q[i] = [x, Math.cosh(u)]; }); k.dirty(); },
      test(T) {
        const o = {}, P = (X, u) => toSpace(X, Math.cosh(u)), e = 1e-3, X3 = (a, b) => new V3().crossVectors(a, b), side = (a, b, t) => { const [X, Y] = geodesic(a, b, t); return toSpace(X, Y); }, nrm = (X, u) => X3(P(X + e, u).sub(P(X - e, u)), P(X, u + e).sub(P(X, u - e))).normalize();
        // the horn's curvature from differences of its points: −1/R² wherever it is taken
        const K = (X, u) => { const xu = P(X + e, u).sub(P(X - e, u)).divideScalar(2 * e), xv = P(X, u + e).sub(P(X, u - e)).divideScalar(2 * e), n = X3(xu, xv).normalize(), p0 = P(X, u), L = P(X + e, u).add(P(X - e, u)).addScaledVector(p0, -2).dot(n) / (e * e), N = P(X, u + e).add(P(X, u - e)).addScaledVector(p0, -2).dot(n) / (e * e), M = P(X + e, u + e).sub(P(X + e, u - e)).sub(P(X - e, u + e)).add(P(X - e, u - e)).dot(n) / (4 * e * e), E = xu.dot(xu), F = xu.dot(xv), G = xv.dot(xv); return (L * N - M * M) / (E * G - F * F); };
        o.curvature_is_constant = [[0.3, 0.4], [-2, 1.1], [1.2, 2.0], [0, 0.8]].every(([X, u]) => T.near(K(X, u), -1 / (R * R), 1e-4));
        // in space, each side bends only along the surface normal: its sideways (geodesic) curvature is zero, while a plain circle of latitude's is not
        const kg = (f, t) => { const h = 1e-3, a = f(t - h), b = f(t), c = f(t + h), d1 = c.clone().sub(a).divideScalar(2 * h), d2 = c.clone().add(a).addScaledVector(b, -2).divideScalar(h * h), [X, Y] = [Math.atan2(b.x, -b.y), R / Math.hypot(b.x, b.y)]; return d2.dot(X3(nrm(X, Math.acosh(Y)), d1.clone().normalize())) / d1.lengthSq(); };
        T.step(); let straight = true; for (let i = 0; i < 3; i++) for (const t of [0.15, 0.5, 0.85]) if (Math.abs(kg(u => side(Q[i], Q[(i + 1) % 3], u), t)) > 1e-4) straight = false;
        o.sides_are_geodesics = straight && Math.abs(kg(t => P(t, 1.0), 0.3)) > 0.1;
        // the corner angles again, between the sides' directions in space
        const ang3 = i => { const d = j => side(Q[i], Q[j], 1e-5).sub(side(Q[i], Q[j], 0)); return d((i + 1) % 3).angleTo(d((i + 2) % 3)); };
        o.angles_measured_in_space = [0, 1, 2].every(i => T.near(s.ang[i], ang3(i), 1e-4));
        // and again from the lengths of the sides alone, by the hyperbolic law of cosines; the lengths are checked against the path in space
        const len = (a, b) => Math.acosh(1 + ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (2 * a[1] * b[1])), l = [len(Q[1], Q[2]), len(Q[2], Q[0]), len(Q[0], Q[1])], cosine = i => Math.acos((Math.cosh(l[(i + 1) % 3]) * Math.cosh(l[(i + 2) % 3]) - Math.cosh(l[i])) / (Math.sinh(l[(i + 1) % 3]) * Math.sinh(l[(i + 2) % 3])));
        let L3 = 0; for (let i = 0; i < 2000; i++) L3 += side(Q[0], Q[1], i / 2000).distanceTo(side(Q[0], Q[1], (i + 1) / 2000));
        o.law_of_cosines = [0, 1, 2].every(i => T.near(s.ang[i], cosine(i), 1e-9)) && T.near(L3, R * l[2], 1e-5);
        o.shortfall_is_area = s.short > 0.3 && T.near(s.short, s.area, 1e-5) && s.sum < Math.PI;
        let all = true, onIt = true; for (const [i, c] of [[2, [0.2, -0.4, 0.4]], [0, [-1.5, 0.2, 0.05]], [1, [1.2, 0.9, 0.3]], [2, [-0.3, -0.2, 1.6]], [0, [0.3, -1.4, 0.1]]]) { T.dragTo(hs[i], new V3(...c)); T.step(); if (!(s.short > 0) || !T.near(s.short, s.area, 1e-5)) all = false; const h = hs[i].p, u = Math.acosh(Q[i][1]); if (!T.near(Math.hypot(h.x, h.y), R / Math.cosh(u), 1e-9) || !T.near(h.z, R * (u - Math.tanh(u)), 1e-9) || u < UMIN - 1e-9 || u > UMAX + 1e-9) onIt = false; }
        o.every_triangle_falls_short_by_its_area = all; o.corners_stay_on_the_horn = onIt;
        Q[0] = [0, Math.cosh(1)]; Q[1] = [0.02, Math.cosh(1)]; Q[2] = [0.01, Math.cosh(1.012)]; T.step(); o.small_triangle_nearly_flat = s.short > 0 && s.short < 1e-3 && T.near(s.short, s.area, 1e-6);
        return o;
      },
    };
  },
};
