// Curvature of a surface: a plane that holds the normal at a point cuts the surface in a curve. Turning the plane,
// the curvature of the cut swings between a largest and a smallest value, the principal curvatures, which lie at
// right angles. Their product is the Gaussian curvature: positive on a dome, negative on a saddle.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, W = 1.7, AMP = 0.4, LIM = 1.4, RING = 0.7, NC = 48, P0 = [-0.3, -1.25], TH0 = 0.35, DEG = Math.PI / 180;
export const f = (x, y) => AMP * (Math.cos(W * x) + Math.cos(W * y)) + 0.3;
const der = (x, y) => [-AMP * W * Math.sin(W * x), -AMP * W * Math.sin(W * y), -AMP * W * W * Math.cos(W * x), -AMP * W * W * Math.cos(W * y)];
// The geometry at a point: the unit normal n, two unit tangents e1 and e2 at right angles, and the matrix S that gives the
// curvature of the cut along any tangent. Its two eigenvalues are the principal curvatures k1 >= k2; a1 is the angle of k1 from e1.
export function shape(x, y) {
  const [fx, fy, fxx, fyy] = der(x, y), w = Math.sqrt(1 + fx * fx + fy * fy), n = new V3(-fx, -fy, 1).divideScalar(w), e1 = new V3(1, 0, fx).normalize(), e2 = new V3().crossVectors(n, e1);
  const s11 = (fxx * e1.x * e1.x + fyy * e1.y * e1.y) / w, s12 = (fxx * e1.x * e2.x + fyy * e1.y * e2.y) / w, s22 = (fxx * e2.x * e2.x + fyy * e2.y * e2.y) / w, H = (s11 + s22) / 2, D = Math.hypot((s11 - s22) / 2, s12);
  return { p: new V3(x, y, f(x, y)), n, e1, e2, s11, s12, s22, k1: H + D, k2: H - D, K: s11 * s22 - s12 * s12, a1: 0.5 * Math.atan2(2 * s12, s11 - s22) };
}
export const cutCurvature = (g, th) => g.s11 * Math.cos(th) ** 2 + 2 * g.s12 * Math.sin(th) * Math.cos(th) + g.s22 * Math.sin(th) ** 2;
// The point of the cut a distance s from the centre, in the direction th: start in the tangent plane and move along the normal onto the surface.
export function cutPoint(g, th, s, out = new V3()) {
  out.copy(g.p).addScaledVector(g.e1, s * Math.cos(th)).addScaledVector(g.e2, s * Math.sin(th));
  for (let i = 0; i < 6; i++) { const [fx, fy] = der(out.x, out.y); out.addScaledVector(g.n, -(f(out.x, out.y) - out.z) / Math.min(fx * g.n.x + fy * g.n.y - g.n.z, -0.2)); }
  return out;
}
export default {
  id: 'principal-curvatures', group: 'Curves and surfaces', title: 'Curvature of a surface', blurb: 'Turn a plane through the normal and watch the cut bend.',
  create(k) {
    k.surface(f, { opacity: 0.9 });
    const s = { th: TH0, kn: 0, g: shape(P0[0], P0[1]) }, tmp = new V3(), q = [new V3(), new V3(), new V3(), new V3()];
    const onSurf = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y); return v; };
    const ring = (th, out, r = RING) => out.copy(s.g.p).addScaledVector(s.g.e1, r * Math.cos(th)).addScaledVector(s.g.e2, r * Math.sin(th));
    const onRing = v => { tmp.copy(v).sub(s.g.p); s.th = Math.atan2(tmp.dot(s.g.e2), tmp.dot(s.g.e1)); return ring(s.th, v); };
    const hp = k.handle(onSurf(new V3(P0[0], P0[1], 0)), C.yellow, { radius: 0.1, solid: true, constrain: onSurf }), hq = k.handle(ring(TH0, new V3()), C.pink, { radius: 0.11, constrain: onRing });
    const plane = k.quad(C.pink, 0.2), cut = k.dyn(NC + 1, C.pink, 1, true), track = k.dyn(NC + 1, C.pink, 0.4, true), d1 = k.dyn(2, C.green), d2 = k.dyn(2, C.blue), an = k.arrow(C.white, { shaft: 0.025, head: 0.18, headR: 0.07 });
    const angle = () => ((s.th / DEG) % 180 + 180) % 180;
    return {
      hint: 'Carry the yellow ball over the surface. Swing the pink ball round it to turn the plane.',
      buttons: [], s, hp, hq,
      chart: () => ({ title: 'Curvature of the cut as the plane turns', xlabel: 'Angle of the plane', ylabel: 'Curvature of the cut', ymin: -1.2, ymax: 1.2, yn: 4, xmax: 36,
        xticks: [0, 45, 90, 135, 180].map(a => ({ i: a / 5, label: a + '°' })), series: [{ name: 'Cut', color: css(C.pink), ys: Array.from({ length: 37 }, (_, i) => cutCurvature(s.g, i * 5 * DEG)), mark: Math.round(angle() / 5) }],
        lines: [{ y: s.g.k1, color: css(C.green), name: 'Largest' }, { y: s.g.k2, color: css(C.blue), name: 'Smallest' }] }),
      update() {
        onSurf(hp.p); const g = s.g = shape(hp.p.x, hp.p.y); if (!hq.held) ring(s.th, hq.p); s.kn = cutCurvature(g, s.th);
        for (let i = 0; i <= NC; i++) { cut.put(i, cutPoint(g, s.th, RING * (2 * i / NC - 1), tmp).addScaledVector(g.n, 0.012)); track.put(i, ring(2 * Math.PI * i / NC, tmp).addScaledVector(g.n, 0.012)); } cut.flush(); track.flush();
        [[-1, -0.55], [1, -0.55], [1, 0.8], [-1, 0.8]].forEach(([a, b], i) => ring(s.th, q[i], a * RING).addScaledVector(g.n, b)); plane.set(q[0], q[1], q[2], q[3]);
        [[d1, g.a1], [d2, g.a1 + Math.PI / 2]].forEach(([l, a]) => { l.put(0, ring(a, tmp, -0.5).addScaledVector(g.n, 0.02)); l.put(1, ring(a, tmp, 0.5).addScaledVector(g.n, 0.02)); l.flush(); });
        an.set(g.p, tmp.copy(g.p).addScaledVector(g.n, 0.75)); k.dirty();
      },
      draw(x) {
        const g = s.g, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Curvature of this cut', fmt(s.kn, 3), 142, css(C.pink)); row('Largest of all cuts, k₁', fmt(g.k1, 3), 194, css(C.green)); row('Smallest of all cuts, k₂', fmt(g.k2, 3), 246, css(C.blue)); row('Gaussian curvature k₁k₂', fmt(g.K, 3), 298);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The pink plane holds the white normal arrow, and it', 'cuts the surface in the pink curve. A plus sign means', 'the cut bends toward the arrow. Turn the plane: the', 'curvature swings between k₁ and k₂, found along the', 'green and blue lines, which cross at right angles.'].forEach((t, i) => x.fillText(t, 44, 358 + 38 * i));
        x.fillStyle = '#e8eaee'; x.fillText(Math.abs(g.K) < 0.02 ? 'Here k₁k₂ is close to 0: one cut runs almost straight.' : g.K > 0 ? 'Here k₁k₂ > 0. All cuts bend the same way: a dome.' : 'Here k₁k₂ < 0. Cuts bend both ways: a saddle.', 44, 568);
      },
      reset() { onSurf(hp.p.set(P0[0], P0[1], 0)); s.th = TH0; k.dirty(); },
      test(T) {
        const o = {}, e = 0.02;
        // The curvature of a cut from the surface's heights alone: find the height over the plane's line by halving, then take a second difference.
        const lift = (g, th, d) => { let lo = -0.5, hi = 0.5; const c = Math.cos(th), sn = Math.sin(th); for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, X = g.p.x + d * (c * g.e1.x + sn * g.e2.x) + m * g.n.x, Y = g.p.y + d * (c * g.e1.y + sn * g.e2.y) + m * g.n.y, Z = g.p.z + d * (c * g.e1.z + sn * g.e2.z) + m * g.n.z; if (f(X, Y) > Z) lo = m; else hi = m; } return (lo + hi) / 2; };
        const bend = (g, th) => (lift(g, th, e) + lift(g, th, -e)) / (e * e);
        T.step(); o.cut_matches_heights = T.near(s.kn, bend(s.g, s.th), 2e-3) && Math.abs(s.kn) > 0.1;
        T.dragTo(hp, new V3(-0.9, 0.7, 2)); T.dragTo(hq, new V3(-0.9, 1.6, 0.4)); T.step(); const g = s.g;
        o.ball_on_surface = T.near(hp.p.z, f(-0.9, 0.7), 1e-9) && T.near(hq.p.distanceTo(g.p), RING, 1e-9) && T.near(tmp.copy(hq.p).sub(g.p).dot(g.n), 0, 1e-9);
        o.moved_cut_matches = T.near(s.kn, bend(g, s.th), 2e-3) && T.near(cutPoint(g, s.th, 0.4).z, f(cutPoint(g, s.th, 0.4).x, cutPoint(g, s.th, 0.4).y), 1e-9);
        let hi = -9, lo = 9, at = 0; for (let i = 0; i < 360; i++) { const b = bend(g, i * DEG / 2); if (b > hi) { hi = b; at = i * DEG / 2; } lo = Math.min(lo, b); }
        o.extremes_are_principal = T.near(hi, g.k1, 2e-3) && T.near(lo, g.k2, 2e-3) && Math.abs(Math.sin(at - g.a1)) < 0.02;
        const h = 1e-3, x0 = hp.p.x, y0 = hp.p.y, fx = (f(x0 + h, y0) - f(x0 - h, y0)) / (2 * h), fy = (f(x0, y0 + h) - f(x0, y0 - h)) / (2 * h), fxx = (f(x0 + h, y0) - 2 * f(x0, y0) + f(x0 - h, y0)) / (h * h), fyy = (f(x0, y0 + h) - 2 * f(x0, y0) + f(x0, y0 - h)) / (h * h), fxy = (f(x0 + h, y0 + h) - f(x0 + h, y0 - h) - f(x0 - h, y0 + h) + f(x0 - h, y0 - h)) / (4 * h * h);
        o.gaussian_by_formula = T.near(g.k1 * g.k2, (fxx * fyy - fxy * fxy) / (1 + fx * fx + fy * fy) ** 2, 1e-4) && T.near(g.k1 + g.k2, ((1 + fy * fy) * fxx - 2 * fx * fy * fxy + (1 + fx * fx) * fyy) / (1 + fx * fx + fy * fy) ** 1.5, 1e-4);
        const ph = s.th - g.a1; o.euler_formula = T.near(s.kn, g.k1 * Math.cos(ph) ** 2 + g.k2 * Math.sin(ph) ** 2, 1e-9) && T.near(s.kn + cutCurvature(g, s.th + Math.PI / 2), g.k1 + g.k2, 1e-9);
        T.dragTo(hp, new V3(0, 0, 0)); T.step(); o.hilltop_same_every_way = T.near(s.g.k1, -AMP * W * W, 1e-9) && T.near(s.g.k2, -AMP * W * W, 1e-9) && T.near(s.kn, -AMP * W * W, 1e-9) && s.g.K > 0;
        T.dragTo(hp, new V3(1.4, 0, 0)); T.step(); const z = s.g, a0 = z.a1 + Math.atan(Math.sqrt(-z.k1 / z.k2));
        o.saddle = z.K < 0 && z.k1 > 0 && z.k2 < 0 && Math.abs(bend(z, a0)) < 2e-3 && T.near(cutCurvature(z, a0), 0, 1e-9);
        return o;
      },
    };
  },
};
