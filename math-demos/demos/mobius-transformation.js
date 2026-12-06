// Möbius transformations. A square grid on the floor is lifted onto a sphere by the light at the sphere's top. Move or
// turn the sphere and let the light throw the grid back down: the plane has undergone a Möbius transformation,
// z to (az + b)/(cz + d), and every circle is still a circle.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, R = 0.6, F = -1.4, HOME = [0, 0, F + R], D0 = new V3(0.8, -0.6, 0), G = 1.5, M = 24, NC = 48, CIRC = [0.55, 0.45, 0.4], FAR = 2.3;
// The point of the unit sphere that the light at its top throws onto the floor point (x, y), with the sphere standing on 0.
export const lift = (x, y, out) => { const a = x / R, b = y / R, d = a * a + b * b + 4; return out.set(4 * a / d, 4 * b / d, (d - 8) / d); };
// The floor point lit through the sphere point s (a unit vector) when the sphere's centre is c: [x, y], or null at the light itself.
export const drop = (s, c) => { const t = 1 - s.z; if (t < 1e-9) return null; const h = (c.z + R - F) / t; return [c.x + h * s.x, c.y + h * s.y]; };
// The whole map: lift with the sphere at home, turn by q, move to c, project.
export const mobius = (x, y, c, q, tmp) => drop(lift(x, y, tmp).applyQuaternion(q), c);
export const circle3 = (a, b, c) => { const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])), A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, E = c[0] ** 2 + c[1] ** 2;
  const ux = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + E * (a[1] - b[1])) / d, uy = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + E * (b[0] - a[0])) / d; return [ux, uy, Math.hypot(a[0] - ux, a[1] - uy)]; };
const GRID = (() => { const g = []; for (let a = -G; a <= G + 1e-9; a += 0.5) for (let i = 0; i < M; i++) { const u = -G + 2 * G * i / M, w = -G + 2 * G * (i + 1) / M; g.push([a, u], [a, w], [u, a], [w, a]); } return g; })();
const cx = p => p ? fmt(p[0]) + (p[1] < 0 ? ' − ' : ' + ') + fmt(Math.abs(p[1])) + 'i' : 'infinity';
export default {
  id: 'mobius-transformation', group: 'Complex numbers', title: 'Möbius transformations', blurb: 'Move a sphere and its shadow grid bends, circles intact.',
  create(k) {
    const base = []; GRID.forEach(p => base.push(p[0], p[1], F)); k.add(k.segs(base, 0x9aa3b2, 0.25));
    const ball = k.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), new THREE.MeshLambertMaterial({ color: C.blue, transparent: true, opacity: 0.2, depthWrite: false })));
    const s = { d: D0.clone(), q: new Q(), zero: null, one: null, inf: null, radius: 0, round: 0, turn: 0 };
    const keep = v => { v.x = Math.max(-1.2, Math.min(1.2, v.x)); v.y = Math.max(-1.2, Math.min(1.2, v.y)); v.z = Math.max(F + R, Math.min(F + R + 1, v.z)); return v; };
    const hc = k.handle(new V3(...HOME), C.yellow, { radius: 0.13, constrain: keep });
    const onBall = v => { v.sub(hc.p); if (v.lengthSq() < 1e-9) v.copy(s.d); s.d.copy(v.normalize()); return v.multiplyScalar(R).add(hc.p); };
    const hd = k.handle(new V3(...HOME).addScaledVector(D0, R), C.green, { radius: 0.1, constrain: onBall });
    const onS = k.dyn(GRID.length, 0xffffff, 0.5), img = k.dyn(GRID.length, C.blue), cS = k.dyn(NC + 1, C.pink, 1, true), cI = k.dyn(2 * NC, C.pink), cH = k.dyn(NC + 1, C.pink, 0.35, true);
    const light = k.ball(C.white, 0.06), ray = k.dyn(2, 0xffffff, 0.7), mark = k.ball(C.white, 0.06), u = new V3(), v = new V3(), pts = [], lastC = new V3(9, 9, 9), lastD = new V3();
    for (let i = 0; i <= NC; i++) { const a = 2 * Math.PI * i / NC; cH.put(i, v.set(CIRC[0] + CIRC[2] * Math.cos(a), CIRC[1] + CIRC[2] * Math.sin(a), F)); } cH.flush();
    return {
      hint: 'Grab the yellow ball to slide or raise the sphere, the green ball to turn it. The white dot is the light.',
      buttons: [],
      s, hc, hd,
      update() {
        const c = hc.p; if (!hd.held) hd.p.copy(c).addScaledVector(s.d, R); if (c.equals(lastC) && s.d.equals(lastD)) return; lastC.copy(c); lastD.copy(s.d);
        s.q.setFromUnitVectors(D0, s.d); s.turn = 2 * Math.acos(Math.min(1, Math.abs(s.q.w)));
        ball.position.copy(c); light.position.set(c.x, c.y, c.z + R);
        for (let i = 0; i < GRID.length; i += 2) {                       // one grid segment at a time: on the sphere, then on the floor
          const a = drop(lift(GRID[i][0], GRID[i][1], u).applyQuaternion(s.q), c), b = drop(lift(GRID[i + 1][0], GRID[i + 1][1], v).applyQuaternion(s.q), c);
          onS.put(i, u.multiplyScalar(R).add(c)); onS.put(i + 1, v.multiplyScalar(R).add(c));
          const ok = a && b && Math.hypot(a[0], a[1]) < FAR && Math.hypot(b[0], b[1]) < FAR; img.put(i, ok ? u.set(a[0], a[1], F) : u.set(0, 0, F)); img.put(i + 1, ok ? v.set(b[0], b[1], F) : u);
        }
        onS.flush(); img.flush(); pts.length = 0; let n = 0;
        for (let i = 0; i <= NC; i++) { const a = 2 * Math.PI * i / NC; pts.push(drop(lift(CIRC[0] + CIRC[2] * Math.cos(a), CIRC[1] + CIRC[2] * Math.sin(a), u).applyQuaternion(s.q), c)); cS.put(i, u.multiplyScalar(R).add(c)); }
        for (let i = 0; i < NC; i++) { const a = pts[i], b = pts[i + 1]; if (a && b && Math.hypot(a[0], a[1]) < FAR && Math.hypot(b[0], b[1]) < FAR) { cI.put(n++, v.set(a[0], a[1], F + 0.01)); cI.put(n++, v.set(b[0], b[1], F + 0.01)); } }
        cS.flush(); cI.flush(n); pts.pop();
        // the circle through three of the pink curve's points, and how far the other points stray from it
        if (pts.every(p => p)) { const f = circle3(pts[0], pts[NC / 3], pts[2 * NC / 3]); s.radius = f[2]; s.round = Math.max(...pts.map(p => Math.abs(Math.hypot(p[0] - f[0], p[1] - f[1]) - f[2]))) / f[2]; } else { s.radius = Infinity; s.round = 0; }
        s.zero = mobius(0, 0, c, s.q, u); s.one = mobius(1, 0, c, s.q, u); s.inf = drop(u.set(0, 0, 1).applyQuaternion(s.q), c);
        mark.visible = ray.obj.visible = !!s.zero && Math.hypot(...s.zero) < FAR; if (mark.visible) { mark.position.set(s.zero[0], s.zero[1], F); ray.put(0, light.position); ray.put(1, mark.position); ray.flush(); } k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('0 goes to', cx(s.zero), 146); row('1 goes to', cx(s.one), 194); row('Infinity goes to', cx(s.inf), 242); row('Pink circle’s radius', s.radius < 1e4 ? fmt(s.radius) : 'very large', 290, css(C.pink)); row('It is out of round by', s.round < 1e-12 ? 'nothing measurable' : s.round.toExponential(0), 338, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The grey grid is lifted onto the sphere along rays from', 'the light at its top. Move the sphere, and the light', 'throws it back down as the blue grid: a Möbius', 'transformation of the plane, z to (az + b)/(cz + d).', 'Sliding shifts it, raising enlarges it, and turning bends', 'lines into circles. A circle stays a circle, or at most', 'opens into a straight line, a circle through infinity.'].forEach((l, i) => x.fillText(l, 44, 394 + 35 * i));
      },
      reset() { hc.p.set(...HOME); s.d.copy(D0); hd.p.copy(hc.p).addScaledVector(D0, R); k.dirty(); },
      test(T) {
        const o = {}, t = new V3(), P = [[0.3, -0.7], [1.2, 0.4], [-0.9, 1.1], [-0.4, -0.2]], map = p => mobius(p[0], p[1], hc.p, s.q, t); T.step();
        const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
        const cross = p => div(mul(sub(p[0], p[2]), sub(p[1], p[3])), mul(sub(p[0], p[3]), sub(p[1], p[2])));   // the cross-ratio, the number every Möbius transformation keeps
        const all = f => P.every(p => { const m = map(p), e = f(p); return T.near(m[0], e[0], 1e-9) && T.near(m[1], e[1], 1e-9); });
        o.home_is_the_identity = all(p => p) && T.near(img.arr[0], GRID[0][0], 1e-6) && T.near(img.arr[1], GRID[0][1], 1e-6) && T.near(s.radius, CIRC[2], 1e-9) && s.inf === null;
        o.lift_lands_on_the_sphere = P.every(p => T.near(lift(p[0], p[1], t).length(), 1, 1e-12)) && T.near(lift(2 * R, 0, t).z, 0, 1e-12) && T.near(lift(0, 0, t).z, -1, 1e-12);
        T.dragTo(hc, new V3(0.5, -0.3, F + R)); T.step(); o.sliding_shifts = all(p => [p[0] + 0.5, p[1] - 0.3]) && hd.p.distanceTo(hc.p.clone().addScaledVector(D0, R)) < 1e-9;
        T.dragTo(hc, new V3(0, 0, F + R + 0.6)); T.step(); o.raising_enlarges = all(p => [1.5 * p[0], 1.5 * p[1]]) && T.near(s.radius, 1.5 * CIRC[2], 1e-9);
        T.dragTo(hc, new V3(0, 0, -9)); T.dragTo(hd, new V3(0.6, 0.8, F + R)); T.step(); o.turning_about_the_pole_rotates = T.near(hc.p.z, F + R) && all(p => [-p[1], p[0]]) && T.near(s.turn, Math.PI / 2, 1e-9);
        const before = cross(P); T.dragTo(hc, new V3(0.4, 0.2, F + R + 0.3)); T.dragTo(hd, new V3(0.9, -0.2, 0.5)); T.step(); const after = cross(P.map(map));
        o.cross_ratio_kept = T.near(before[0], after[0], 1e-9) && T.near(before[1], after[1], 1e-9) && !all(p => p) && T.near(hd.p.distanceTo(hc.p), R, 1e-9);
        o.circle_stays_round = s.round < 1e-9 && Math.abs(s.radius - CIRC[2]) > 0.01; const far = map([1e7, 3e6]); o.infinity_has_a_place = s.inf !== null && T.near(far[0], s.inf[0], 1e-4) && T.near(far[1], s.inf[1], 1e-4);
        return o;
      },
    };
  },
};
