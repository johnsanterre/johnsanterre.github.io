// Stereographic projection: a light at the top of a sphere throws every other point onto the plane below.
// The plane is the sphere with its top point removed, and circles on the sphere land as circles on the plane.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ZMAX = 0.4, SIZES = [0.15, 0.3, 0.45], NC = 64, P0 = [0.55, -0.6, -0.58], TWO = 2 * Math.PI;
// The circle through three points of the plane, as [centre x, centre y, radius].
export function circle3(a, b, c) {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)), A = a.x * a.x + a.y * a.y, B = b.x * b.x + b.y * b.y, Cc = c.x * c.x + c.y * c.y;
  const ux = (A * (b.y - c.y) + B * (c.y - a.y) + Cc * (a.y - b.y)) / d, uy = (A * (c.x - b.x) + B * (a.x - c.x) + Cc * (b.x - a.x)) / d;
  return [ux, uy, Math.hypot(a.x - ux, a.y - uy)];
}
export default {
  id: 'stereographic', group: 'Topology', title: 'Sphere onto the plane', blurb: 'A light at the top throws the sphere onto the plane.',
  create(k) {
    const g = []; for (let a = -3; a <= 3; a++) g.push(-3, a, -1, 3, a, -1, a, -3, -1, a, 3, -1); k.add(k.segs(g, 0x9aa3b2, 0.22));
    k.add(new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshLambertMaterial({ color: C.blue, transparent: true, opacity: 0.22, depthWrite: false })));
    const w = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 48; j++) { const a = Math.PI * i / 12, t0 = TWO * j / 48, t1 = TWO * (j + 1) / 48; w.push(Math.cos(a) * Math.sin(t0), Math.sin(a) * Math.sin(t0), Math.cos(t0), Math.cos(a) * Math.sin(t1), Math.sin(a) * Math.sin(t1), Math.cos(t1)); }
    for (const z of [-0.8, -0.4, 0, 0.4, 0.8]) for (let j = 0; j < 48; j++) { const r = Math.sqrt(1 - z * z), t0 = TWO * j / 48, t1 = TWO * (j + 1) / 48; w.push(r * Math.cos(t0), r * Math.sin(t0), z, r * Math.cos(t1), r * Math.sin(t1), z); }
    k.add(k.segs(w, 0xffffff, 0.14)); const pole = new V3(0, 0, 1); k.ball(C.white, 0.06).position.copy(pole);
    const on = v => { if (v.lengthSq() < 1e-9) v.set(0, 0, -1); v.normalize(); if (v.z > ZMAX) { const r = Math.hypot(v.x, v.y) || 1, f = Math.sqrt(1 - ZMAX * ZMAX) / r; v.set(v.x * f, v.y * f, ZMAX); } return v; };
    // The point of the plane z = -1 on the straight line from the top of the sphere through p.
    const proj = (p, out) => { const t = 2 / (1 - p.z); return out.set(p.x * t, p.y * t, -1); };
    const h = k.handle(on(new V3(...P0)), C.yellow, { radius: 0.1, solid: true, constrain: on }), img = k.ball(C.pink, 0.08), ray = k.dyn(2, 0xffffff, 0.8);
    const cs = k.dyn(NC + 1, C.yellow, 1, true), ci = k.dyn(NC + 1, C.pink, 1, true), s = { size: 1, stretch: 1, centre: [0, 0], radius: 0, round: 0 };
    const u = new V3(), v = new V3(), p = new V3(), q = new V3(), pts = [];
    return {
      hint: 'Grab the yellow ball and move it over the sphere. The white dot at the top is the light.',
      buttons: [{ label: () => 'Circle size', act: () => { s.size = (s.size + 1) % SIZES.length; } }],
      s, h, img,
      update() {
        proj(h.p, img.position); ray.put(0, pole); ray.put(1, img.position); ray.flush(); s.stretch = 2 / (1 - h.p.z);
        u.set(0, 0, 1).cross(h.p); if (u.lengthSq() < 1e-9) u.set(1, 0, 0); u.normalize(); v.crossVectors(h.p, u); const d = SIZES[s.size]; pts.length = 0;
        for (let i = 0; i <= NC; i++) { const a = TWO * i / NC; p.copy(h.p).multiplyScalar(Math.cos(d)).addScaledVector(u, Math.sin(d) * Math.cos(a)).addScaledVector(v, Math.sin(d) * Math.sin(a)); cs.put(i, p); ci.put(i, proj(p, q)); if (i < NC) pts.push(q.clone()); }
        cs.flush(); ci.flush(); const c = circle3(pts[0], pts[21], pts[42]); s.centre = [c[0], c[1]]; s.radius = c[2];
        s.round = Math.max(...pts.map(t => Math.abs(Math.hypot(t.x - c[0], t.y - c[1]) - c[2])));
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '34px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 430, y); };
        row('Point on the sphere', '(' + fmt(h.p.x) + ', ' + fmt(h.p.y) + ', ' + fmt(h.p.z) + ')', 150, css(C.yellow)); row('Its shadow on the plane', '(' + fmt(img.position.x) + ', ' + fmt(img.position.y) + ')', 204, css(C.pink));
        row('Radius of the pink circle', fmt(s.radius), 258, css(C.pink)); row('Enlargement here', fmt(s.stretch) + ' times', 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('The yellow circle on the sphere lands as a true circle', 44, 392); x.fillText('on the plane: the pink curve is round to within ' + s.round.toExponential(0) + '.', 44, 430);
        x.fillText('Near the bottom the shadow is life size. Toward the', 44, 482); x.fillText('top it grows without limit, and the top point itself', 44, 520); x.fillText('has no shadow.', 44, 558);
        x.fillText('So the plane is a sphere with one point missing.', 44, 606);
      },
      reset() { s.size = 1; on(h.p.set(...P0)); k.dirty(); },
      test(T) {
        const o = {}; T.dragTo(h, new V3(0, 0, -3)); T.step(); o.bottom = T.near(h.p.z, -1) && T.near(img.position.x, 0) && T.near(s.stretch, 1) && T.near(s.radius, 2 * Math.tan(SIZES[1] / 2));
        T.dragTo(h, new V3(2, 0, 0)); T.step(); o.equator = T.near(h.p.x, 1) && T.near(img.position.x, 2) && T.near(img.position.z, -1) && T.near(s.stretch, 2);
        T.dragTo(h, new V3(0.3, -0.5, 0.9)); T.step(); o.kept_below_the_top = T.near(h.p.z, ZMAX) && T.near(h.p.length(), 1);
        o.circle_stays_round = s.round < 1e-9 && s.radius > 1; T.press(0); o.bigger_circle = s.size === 2 && s.round < 1e-9;
        const a = new V3(0.6, 0, -0.8), b = new V3(); proj(a, b); o.on_the_line = T.near(b.x, 0.6 * 2 / 1.8) && Math.abs(new V3().subVectors(b, pole).cross(new V3().subVectors(a, pole)).length()) < 1e-9;
        return o;
      },
    };
  },
};
