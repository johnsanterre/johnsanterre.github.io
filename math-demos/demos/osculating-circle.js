// Curvature: a curve in space and the circle that fits it best at the ball. The circle is small where the
// curve bends hard and large where it runs nearly straight, and the curvature is one over the circle's radius.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, NS = 240, NCH = 120, A = new V3(), B = new V3(), X = new V3();
export const CURVES = [
  { name: 'Wavy loop', t0: 0, t1: TWO, closed: true, start: 5.5,
    r: (t, o) => o.set(1.4 * Math.cos(t), Math.sin(t), 0.5 + 0.4 * Math.cos(2 * t)), d1: (t, o) => o.set(-1.4 * Math.sin(t), Math.cos(t), -0.8 * Math.sin(2 * t)), d2: (t, o) => o.set(-1.4 * Math.cos(t), -Math.sin(t), -1.6 * Math.cos(2 * t)) },
  { name: 'Helix', t0: -7, t1: 7, closed: false, start: -1.2,
    r: (t, o) => o.set(Math.cos(t), Math.sin(t), 0.3 + 0.22 * t), d1: (t, o) => o.set(-Math.sin(t), Math.cos(t), 0.22), d2: (t, o) => o.set(-Math.cos(t), -Math.sin(t), 0) },
];
// The best-fitting circle of the curve c at t. It fills o.p (the point), o.T (the direction of travel), o.N (the
// direction the curve turns toward) and o.centre, and returns the curvature |r' x r''| / |r'|^3.
export function osculate(c, t, o) {
  c.r(t, o.p); c.d1(t, A); c.d2(t, B); const speed = A.length(); o.T.copy(A).divideScalar(speed);
  X.crossVectors(A, B); const kappa = X.length() / speed ** 3; o.N.crossVectors(X, A).normalize(); o.centre.copy(o.p).addScaledVector(o.N, 1 / kappa); return kappa;
}
// the parameter of the point of c nearest to v: the nearest of many samples, then narrowed between its neighbours
export function nearest(c, v) {
  const dt = (c.t1 - c.t0) / NS; let best = 0, bd = Infinity; for (let i = 0; i <= NS; i++) { const d = c.r(c.t0 + i * dt, A).distanceToSquared(v); if (d < bd) { bd = d; best = i; } }
  let a = c.t0 + (best - 1) * dt, b = a + 2 * dt; if (!c.closed) { a = Math.max(c.t0, a); b = Math.min(c.t1, b); }
  for (let j = 0; j < 48; j++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (c.r(m1, A).distanceToSquared(v) < c.r(m2, A).distanceToSquared(v)) b = m2; else a = m1; }
  return (a + b) / 2;
}
export default {
  id: 'osculating-circle', group: 'Calculus', title: 'Curvature', blurb: 'The circle that best fits a curve at each point.',
  create(k) {
    k.refGrid(2);
    const tubes = CURVES.map(c => { const pts = [], n = 200; for (let i = 0; i < (c.closed ? n : n + 1); i++) pts.push(c.r(c.t0 + (c.t1 - c.t0) * i / n, new V3()));
      return k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, c.closed), 400, 0.022, 6, c.closed), new THREE.MeshBasicMaterial({ color: C.blue }))); });
    const s = { n: 0, t: CURVES[0].start, kappa: 1, R: 1, kmin: 0, kmax: 0, ks: [] }, o = { p: new V3(), T: new V3(), N: new V3(), centre: new V3() }, tmp = { p: new V3(), T: new V3(), N: new V3(), centre: new V3() };
    const hb = k.handle(CURVES[0].r(s.t, new V3()), C.yellow, { radius: 0.13, constrain: v => { s.t = nearest(CURVES[s.n], v); return CURVES[s.n].r(s.t, v); } });
    // the circle: a unit ring and a faint disc, scaled to the radius and turned into the plane the curve bends in
    const ring = new THREE.Group(); ring.matrixAutoUpdate = false; k.add(ring);
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 8, 96), new THREE.MeshBasicMaterial({ color: C.pink })), new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })));
    const spoke = k.dyn(2, 0xffffff, 0.9), hub = k.ball(C.pink, 0.05), dot = k.ball(C.yellow, 0.06);
    function load(n) { s.n = n; const c = CURVES[n]; s.t = c.start; tubes.forEach((m, i) => { m.visible = i === n; }); s.kmin = Infinity; s.kmax = 0;
      for (let i = 0; i <= NCH; i++) { const kp = osculate(c, c.t0 + (c.t1 - c.t0) * i / NCH, tmp); s.ks[i] = kp; s.kmin = Math.min(s.kmin, kp); s.kmax = Math.max(s.kmax, kp); } k.dirty(); }
    load(0);
    return {
      hint: 'Slide the yellow ball along the blue curve and watch the pink circle grow and shrink.',
      buttons: [{ label: () => CURVES[(s.n + 1) % CURVES.length].name, act: () => load((s.n + 1) % CURVES.length) }],
      s, hb, o,
      chart: () => { const c = CURVES[s.n], u = (s.t - c.t0) / (c.t1 - c.t0); return { title: 'Curvature along the curve', xlabel: 'Place along the curve', ylabel: 'Curvature', ymin: 0, ymax: 2.5, xmax: NCH, xticks: [{ i: 0, label: 'start' }, { i: NCH, label: 'end' }],
        series: [{ name: 'Curvature', color: css(C.pink), ys: s.ks, mark: Math.round((u - Math.floor(u)) * NCH) }] }; },
      update() {
        const c = CURVES[s.n]; s.kappa = osculate(c, s.t, o); s.R = 1 / s.kappa; hb.p.copy(o.p); dot.position.copy(o.p); hub.position.copy(o.centre);
        ring.matrix.makeBasis(A.copy(o.T).multiplyScalar(s.R), B.copy(o.N).multiplyScalar(s.R), X.crossVectors(o.T, o.N)).setPosition(o.centre); ring.matrixWorldNeedsUpdate = true;
        spoke.put(0, o.p); spoke.put(1, o.centre); spoke.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Curvature', fmt(s.kappa, 3), 156, css(C.pink)); row('Radius of the circle', fmt(s.R, 3), 212, css(C.pink)); row('Hardest bend on this curve', fmt(s.kmax, 3), 268); row('Gentlest bend', fmt(s.kmin, 3), 324);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const here = s.kmax - s.kmin < 1e-6 ? ['A helix bends by the same amount everywhere, so', 'the circle keeps one size as the ball climbs.']
          : s.kappa > 0.85 * s.kmax ? ['The curve bends hard here, so only a small circle', 'fits it: the curvature is large.']
          : s.kappa < 1.2 * s.kmin ? ['The curve runs nearly straight here, so the circle', 'that fits it is large: the curvature is small.'] : ['Slide toward a tight bend and the circle shrinks.', 'Slide toward a straighter stretch and it grows.'];
        ['The pink circle touches the curve at the ball with', 'the same direction and the same bending. No other', 'circle stays as close to the curve near the ball.', 'Curvature is one over its radius.'].forEach((l, i) => x.fillText(l, 44, 388 + 38 * i)); here.forEach((l, i) => x.fillText(l, 44, 550 + 38 * i));
      },
      reset() { load(0); hb.p.copy(CURVES[0].r(s.t, new V3())); },
      test(T) {
        const o2 = {}, P = (c, t) => c.r(t, new V3());
        const three = (c, t, h) => { const a = P(c, t - h), b = P(c, t), d = P(c, t + h); return a.distanceTo(b) * b.distanceTo(d) * a.distanceTo(d) / (2 * new V3().crossVectors(b.clone().sub(a), d.clone().sub(a)).length()); };   // radius of the circle through three near points
        T.step(); const c0 = CURVES[0]; o2.circle_through_three_near_points = T.near(s.R, three(c0, s.t, 1e-3), 1e-4) && T.near(s.R * s.kappa, 1, 1e-12);
        o2.centre_and_contact = T.near(o.centre.distanceTo(o.p), s.R, 1e-9) && T.near(o.centre.clone().sub(o.p).dot(o.T), 0, 1e-9) && Math.abs(P(c0, s.t + 0.02).distanceTo(o.centre) - s.R) < 3e-5 && Math.abs(P(c0, s.t - 0.02).distanceTo(o.centre) - s.R) < 3e-5;
        const flat = { r: (t, v) => v.set(2 * Math.cos(t), 2 * Math.sin(t), 0), d1: (t, v) => v.set(-2 * Math.sin(t), 2 * Math.cos(t), 0), d2: (t, v) => v.set(-2 * Math.cos(t), -2 * Math.sin(t), 0) }, q = { p: new V3(), T: new V3(), N: new V3(), centre: new V3() };
        o2.plain_circle = T.near(osculate(flat, 0.7, q), 0.5, 1e-12) && q.centre.length() < 1e-12;
        T.dragTo(hb, new V3(5, 5, 5)); T.step(); let bd = Infinity; for (let i = 0; i < 20000; i++) bd = Math.min(bd, P(c0, i * TWO / 20000).distanceTo(new V3(5, 5, 5)));
        o2.ball_stays_on_curve = T.near(hb.p.distanceTo(new V3(5, 5, 5)), bd, 1e-6) && hb.p.distanceTo(P(c0, s.t)) < 1e-12;
        o2.extremes = T.near(Math.max(...s.ks), s.kmax, 1e-12) && s.kmax > 3 * s.kmin && s.ks.every(v => v >= s.kmin && v <= s.kmax);
        T.dragTo(hb, new V3(1.4, 0, 0.9)); T.step(); const tight = s.R, slack = s.ks.indexOf(Math.min(...s.ks)) * TWO / NCH; T.dragTo(hb, P(c0, slack)); T.step();
        o2.small_circle_at_tight_bend = T.near(tight, 1 / s.kmax, 1e-6) && tight < 0.5 && s.R > 1.8 && T.near(s.R, three(c0, s.t, 1e-3), 1e-4) && T.near(s.kappa, s.kmin, 1e-6);
        T.press(0); T.step(); const k1 = s.kappa; T.dragTo(hb, new V3(-1, 0.2, 1.5)); T.step(); o2.helix_bends_evenly = s.n === 1 && T.near(k1, 1 / (1 + 0.22 * 0.22), 1e-12) && T.near(s.kappa, k1, 1e-12) && T.near(o.centre.x, -0.0484 * o.p.x, 1e-9) && tubes[1].visible && !tubes[0].visible;
        T.press(0); o2.back_to_loop = s.n === 0 && T.near(s.t, c0.start);
        return o2;
      },
    };
  },
};
