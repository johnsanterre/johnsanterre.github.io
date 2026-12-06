// Frenet frame: a tangent T, a normal N and a binormal B ride a coil. Curvature is the rate at which T turns
// toward N, and torsion is the rate at which the frame tips out of its own plane. A flat coil has no torsion,
// and a coil wound the other way has torsion of the other sign.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = 1.2, B = 0.8, TMAX = 1.5 * Math.PI, PMAX = 1.4, NS = 240, T0 = -2.4, U0 = 0.85, LEN = 0.75;
// The coil: an ellipse with half-widths A and B that climbs `pitch` in each turn. d = 1, 2, 3 gives its derivatives in t.
export function curve(t, pitch, d = 0, out = new V3()) {
  const b = pitch / (2 * Math.PI), c = Math.cos(t), s = Math.sin(t);
  return d === 0 ? out.set(A * c, B * s, b * t) : d === 1 ? out.set(-A * s, B * c, b) : d === 2 ? out.set(-A * c, -B * s, 0) : out.set(A * s, -B * c, 0);
}
// The frame and the two rates from the derivatives: κ = |r′ × r″| / |r′|³ and τ = (r′ × r″) · r‴ / |r′ × r″|².
export function frenet(t, pitch) {
  const r1 = curve(t, pitch, 1), r2 = curve(t, pitch, 2), r3 = curve(t, pitch, 3), x = new V3().crossVectors(r1, r2), speed = r1.length();
  const T = r1.clone().divideScalar(speed), Bn = x.clone().normalize(), N = new V3().crossVectors(Bn, T);
  return { p: curve(t, pitch), T, N, B: Bn, kappa: x.length() / speed ** 3, tau: x.dot(r3) / x.lengthSq(), speed };
}
export default {
  id: 'frenet-frame', group: 'Curves and surfaces', title: 'Frenet frame', blurb: 'Three arrows ride a coil as it bends and twists.',
  create(k) {
    k.refGrid(2);
    const s = { t: T0, pitch: 0, kappa: 0, tau: 0, f: null, drawn: null }, rail = k.rail(new V3(-1.2, -1.9, 0), new V3(1.2, -1.9, 0)), tmp = new V3(), tip = new V3(), r1 = new V3(), r2 = new V3();
    // The nearest point of the coil: the closest of NS samples, then three Newton steps on (r − v) · r′ = 0.
    const onCurve = v => {
      let best = 0, bd = Infinity; for (let i = 0; i <= NS; i++) { const d = curve(-TMAX + 2 * TMAX * i / NS, s.pitch, 0, tmp).distanceToSquared(v); if (d < bd) { bd = d; best = i; } }
      let t = -TMAX + 2 * TMAX * best / NS;
      for (let n = 0; n < 3; n++) { curve(t, s.pitch, 0, tmp).sub(v); curve(t, s.pitch, 1, r1); curve(t, s.pitch, 2, r2); t -= tmp.dot(r1) / Math.max(r1.lengthSq() + tmp.dot(r2), 0.3 * r1.lengthSq()); }
      s.t = Math.max(-TMAX, Math.min(TMAX, t)); return curve(s.t, s.pitch, 0, v);
    };
    const hc = k.handle(curve(T0, 0), C.yellow, { radius: 0.11, solid: true, constrain: onCurve }), hp = k.handle(rail.at(U0), C.pink, { radius: 0.12, constrain: rail.constrain });
    const coil = k.dyn(NS + 1, 0xffffff, 0.9, true), circ = k.dyn(65, C.yellow, 1, true), ar = { T: k.arrow(C.red, { shaft: 0.03, head: 0.2, headR: 0.08 }), N: k.arrow(C.green, { shaft: 0.03, head: 0.2, headR: 0.08 }), B: k.arrow(C.blue, { shaft: 0.03, head: 0.2, headR: 0.08 }) };
    const lab = { T: k.label('T', css(C.red), { size: 0.7 }), N: k.label('N', css(C.green), { size: 0.7 }), B: k.label('B', css(C.blue), { size: 0.7 }) }, lp = k.label('climb', css(C.pink), { size: 0.55, wide: 2, upright: true }), lf = k.label('flat', css(C.pink), { size: 0.55, wide: 2, upright: true });
    return {
      hint: 'Slide the yellow ball along the coil. The pink ball sets how fast the coil climbs; mid-rail is flat.',
      buttons: [], s, hc, hp, rail,
      update() {
        let p = (2 * rail.t(hp.p) - 1) * PMAX; if (Math.abs(p) < 0.05) p = 0; s.pitch = p;
        if (!hc.held) curve(s.t, p, 0, hc.p);
        if (s.drawn !== p) { s.drawn = p; for (let i = 0; i <= NS; i++) coil.put(i, curve(-TMAX + 2 * TMAX * i / NS, p, 0, tmp)); coil.flush(); }
        const f = s.f = frenet(s.t, p), R = 1 / f.kappa, amax = Math.min(Math.PI, 1.7 / R); s.kappa = f.kappa; s.tau = f.tau;
        for (const n of ['T', 'N', 'B']) { ar[n].set(f.p, tip.copy(f.p).addScaledVector(f[n], LEN)); lab[n].position.copy(f.p).addScaledVector(f[n], LEN + 0.16); }
        // the circle that fits the coil best at the ball: centre one radius along N, in the plane of T and N
        for (let i = 0; i <= 64; i++) { const a = -amax + 2 * amax * i / 64; circ.put(i, tmp.copy(f.p).addScaledVector(f.N, R * (1 - Math.cos(a))).addScaledVector(f.T, R * Math.sin(a))); } circ.flush();
        lp.position.set(hp.p.x, hp.p.y, -0.26); lf.position.copy(lp.position); lf.visible = p === 0; lp.visible = p !== 0; k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 440, y); };
        row('Curvature κ', fmt(s.kappa, 3), 142, css(C.yellow)); row('Circle radius 1/κ', fmt(1 / s.kappa, 3), 194, css(C.yellow)); row('Torsion τ', fmt(s.tau, 3), 246, css(C.blue)); row('Climb in one turn', fmt(s.pitch), 298, css(C.pink));
        x.font = 'italic 32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('T′ = κN      N′ = −κT + τB      B′ = −τN', 44, 358);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const l = ['T points along the coil and turns toward N at the', 'rate κ. The yellow circle of radius 1/κ is the circle', 'that fits the coil best at the ball.'].concat(s.pitch === 0
          ? ['This coil is flat. It never leaves the plane of its', 'circle, so B never tips and the torsion is 0.']
          : ['B stands square to that circle. As the coil climbs', 'out of the circle\'s plane, B tips at the rate τ. This', 'coil winds like a ' + (s.pitch > 0 ? 'right' : 'left') + '-hand screw, so τ is ' + (s.pitch > 0 ? 'positive.' : 'negative.')]);
        l.forEach((t, i) => x.fillText(t, 44, 410 + 38 * i));
      },
      reset() { s.t = T0; hp.p.copy(rail.at(U0)); s.drawn = null; k.dirty(); },
      test(T) {
        const o = {}, h = 5e-3, X = (a, b) => new V3().crossVectors(a, b);
        // curvature and torsion again, from differences of the points of the coil alone
        const fd = (t, p) => { const r = d => curve(t + d * h, p), a = r(1).sub(r(-1)).divideScalar(2 * h), b = r(1).add(r(-1)).addScaledVector(r(0), -2).divideScalar(h * h), c = r(2).addScaledVector(r(1), -2).addScaledVector(r(-1), 2).sub(r(-2)).divideScalar(2 * h ** 3), x = X(a, b); return [x.length() / a.length() ** 3, x.dot(c) / x.lengthSq()]; };
        T.step(); let f = s.f, [kf, tf] = fd(s.t, s.pitch);
        o.frame_is_orthonormal = T.near(f.T.dot(f.N), 0, 1e-9) && T.near(f.T.length(), 1, 1e-9) && T.near(f.N.length(), 1, 1e-9) && f.B.distanceTo(X(f.T, f.N)) < 1e-9;
        o.rates_match_differences = T.near(s.kappa, kf, 1e-3) && T.near(s.tau, tf, 1e-3) && s.tau > 0;
        const target = new V3(1.4, 0.6, 0.5); T.dragTo(hc, target); T.step(); let closer = false; for (let i = 0; i <= 4000; i++) if (curve(-TMAX + 2 * TMAX * i / 4000, s.pitch).distanceTo(target) < hc.p.distanceTo(target) - 1e-5) closer = true;
        o.ball_stays_on_coil = hc.p.distanceTo(curve(s.t, s.pitch)) < 1e-9 && !closer;
        f = s.f; [kf, tf] = fd(s.t, s.pitch); const b = s.pitch / (2 * Math.PI), c = Math.cos(s.t), sn = Math.sin(s.t);
        o.moved_rates_match = T.near(s.kappa, kf, 1e-3) && T.near(s.tau, tf, 1e-3) && T.near(s.tau, b * A * B / (b * b * (B * B * sn * sn + A * A * c * c) + A * A * B * B), 1e-9);
        // the three Frenet equations, from the frame a little before and a little after the ball
        const e = 1e-4, g = frenet(s.t + e, s.pitch), l = frenet(s.t - e, s.pitch), ds = n => g[n].clone().sub(l[n]).divideScalar(2 * e * f.speed);
        o.frenet_equations = ds('T').distanceTo(f.N.clone().multiplyScalar(f.kappa)) < 1e-5 && ds('B').distanceTo(f.N.clone().multiplyScalar(-f.tau)) < 1e-5 && ds('N').distanceTo(f.T.clone().multiplyScalar(-f.kappa).addScaledVector(f.B, f.tau)) < 1e-5;
        o.circle_touches_coil = T.near(tmp.fromArray(circ.arr, 32 * 3).distanceTo(hc.p), 0, 1e-6) && T.near(tmp.fromArray(circ.arr, 0).distanceTo(f.p.clone().addScaledVector(f.N, 1 / f.kappa)), 1 / f.kappa, 1e-5);
        const tau1 = s.tau, k1 = s.kappa; T.dragTo(hp, rail.at(1 - U0)); T.step(); o.other_hand_flips_torsion = T.near(s.tau, -tau1, 1e-9) && T.near(s.kappa, k1, 1e-9) && s.pitch < 0;
        T.dragTo(hp, rail.at(0.51)); T.step(); o.flat_coil_has_no_torsion = s.pitch === 0 && s.tau === 0 && T.near(Math.abs(s.f.B.z), 1, 1e-12) && T.near(s.kappa, A * B / (A * A * sn * sn + B * B * c * c) ** 1.5, 1e-9);
        return o;
      },
    };
  },
};
