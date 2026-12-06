// Vector fields and flow: each arrow is the velocity a particle has at that place. The viewer sets a particle
// down anywhere, and the yellow line is the path that follows the arrows from there: a flow line.
import { THREE, C, css, fmt, vecText, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, H = 0.02, MAXN = 700, LIM = 1.95, START = [1.2, -0.6, -0.9], CUT = Math.round(100 * (1 - Math.exp(-0.25)));
export const FIELDS = [
  { name: 'Helix', formula: '(−y, x, 0.3)', F: (p, o) => o.set(-p.y, p.x, 0.3), keep: ['Distance from the axis', p => Math.hypot(p.x, p.y)],
    why: ['Here the arrows turn round the upright axis and climb,', 'so the path is a helix at a fixed distance from it.'] },
  { name: 'Saddle', formula: '(x/2, −y/2, 0)', F: (p, o) => o.set(p.x / 2, -p.y / 2, 0), keep: ['x times y', p => p.x * p.y],
    why: ['Here the arrows push outward along x and inward', 'along y, so x times y never changes along a path.'] },
  { name: 'Drain', formula: '(−y − x/4, x − y/4, −z/4)', F: (p, o) => o.set(-p.y - p.x / 4, p.x - p.y / 4, -p.z / 4), keep: ['Distance from the centre', p => p.length()],
    why: ['Here the arrows turn and lean inward, so the path', 'spirals in. Each second cuts the distance by ' + CUT + '%.'] },
];
const ka = new V3(), kb = new V3(), kc = new V3(), kd = new V3(), q = new V3(), tp = new V3();
// One Runge-Kutta step of length h along the field F; p is moved in place.
export function rk4(F, p, h) {
  F(p, ka); F(q.copy(p).addScaledVector(ka, h / 2), kb); F(q.copy(p).addScaledVector(kb, h / 2), kc); F(q.copy(p).addScaledVector(kc, h), kd);
  return p.addScaledVector(ka, h / 6).addScaledVector(kb, h / 3).addScaledVector(kc, h / 3).addScaledVector(kd, h / 6);
}
// The flow line from p0 as points H apart in time, written into arr until it leaves the box; returns how many.
export function trace(F, p0, arr, max = MAXN) {
  tp.copy(p0); let n = 0;
  while (n < max && Math.max(Math.abs(tp.x), Math.abs(tp.y), Math.abs(tp.z)) <= LIM + 1e-9) { arr[3 * n] = tp.x; arr[3 * n + 1] = tp.y; arr[3 * n + 2] = tp.z; n++; rk4(F, tp, H); }
  return n;
}
// A crowd of arrows drawn as one instanced cone: put(i, place, direction, length).
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const M = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), d = new V3(), UP = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(UP, d.copy(v).divideScalar(L)); else len = 0;
    M.compose(d.multiplyScalar(-len / 2).add(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, M); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'flow-lines', group: 'Vector calculus', title: 'Vector fields and flow', blurb: 'Drop a particle and it follows the arrows.',
  create(k) {
    k.refGrid(2);
    const s = { field: 0, t: 0, n: 0, go: true, done: false }, drop = new V3(...START), v = new V3(), tip = new V3(), G = [];
    for (const z of [-1.2, 0, 1.2]) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) G.push(new V3(0.8 * i, 0.8 * j, z));
    const field = darts(k, G.length, C.blue), line = k.dyn(MAXN, C.yellow, 1, true), arrow = k.arrow(C.pink, { shaft: 0.03, head: 0.2, headR: 0.08 });
    const ball = k.handle(drop, C.yellow, { radius: 0.12, solid: true, constrain: p => clampBox(p, LIM), onRelease: () => { s.go = true; s.done = false; s.t = 0; } });
    const F = () => FIELDS[s.field].F;
    function retrace(go) { s.n = trace(F(), drop, line.arr); line.flush(s.n); s.t = 0; s.go = go; s.done = false; }
    function load(n) { s.field = n; G.forEach((p, i) => { F()(p, v); field.put(i, p, v, Math.min(0.55, 0.26 * v.length())); }); field.flush(); retrace(true); k.dirty(); }
    // the place on the traced line after time t, between the two stored points on either side
    const at = (t, out) => { const a = line.arr, u = Math.min(t / H, s.n - 1), i = Math.max(0, Math.min(Math.floor(u), s.n - 2)), f = s.n > 1 ? u - i : 0, j = 3 * i;
      return out.set(a[j] + (a[j + 3] - a[j]) * f, a[j + 1] + (a[j + 4] - a[j + 1]) * f, a[j + 2] + (a[j + 5] - a[j + 2]) * f); };
    load(0);
    return {
      hint: 'Grab the yellow ball, carry it anywhere in the box and let go. It rides the arrows from there.',
      buttons: [{ label: () => FIELDS[(s.field + 1) % FIELDS.length].name + ' field', act: () => load((s.field + 1) % FIELDS.length) }, { label: () => 'Drop again', act: () => retrace(true) }],
      s, ball, line, drop,
      update(dt) {
        if (ball.held) { drop.copy(ball.p); retrace(false); }
        else { if (s.go) { s.t += dt; if (s.t >= (s.n - 1) * H) { s.t = (s.n - 1) * H; s.go = false; s.done = true; } } at(s.t, ball.p); }
        F()(ball.p, v); arrow.set(ball.p, tip.copy(ball.p).addScaledVector(v, 0.45)); k.dirty();
      },
      draw(x) {
        const f = FIELDS[s.field]; f.F(ball.p, v);
        const row = (label, text, y, col = '#e8eaee', X = 250) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        x.font = '36px ' + SERIF; x.fillStyle = css(C.blue); x.fillText(f.name + ':  F = ' + f.formula, 44, 146);
        row('Position', vecText(ball.p), 204, css(C.yellow)); row('Velocity', vecText(v), 258, css(C.pink)); row('Time on the path', fmt(s.t, 1) + ' s', 312, '#e8eaee', 520); row(f.keep[0], fmt(f.keep[1](ball.p)), 366, '#e8eaee', 520);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = ball.held ? ['The yellow line is the path that starts in your hand.', 'Let go, and the ball rides along it.']
          : s.done ? [s.n < MAXN ? 'The ball has reached the edge of the box.' : 'The path is drawn for ' + Math.round(MAXN * H) + ' seconds, and stops there.', 'Press Drop again, or carry the ball somewhere new.']
          : ['Each arrow is the velocity a particle has at that', 'place. The yellow line follows the arrows.'];
        msg.concat(f.why).forEach((l, i) => x.fillText(l, 44, 440 + 38 * i + (i > 1 ? 14 : 0)));
      },
      reset() { drop.set(...START); ball.p.copy(drop); load(0); },
      test(T) {
        const o = {}, P0 = new V3(0.7, -0.5, 0.2), rot = (p, t, e) => new V3(e * (p.x * Math.cos(t) - p.y * Math.sin(t)), e * (p.x * Math.sin(t) + p.y * Math.cos(t)), 0);
        // the three flows in closed form, to set against the stepped paths
        const exact = [(p, t) => rot(p, t, 1).setZ(p.z + 0.3 * t), (p, t) => new V3(p.x * Math.exp(t / 2), p.y * Math.exp(-t / 2), p.z), (p, t) => rot(p, t, Math.exp(-t / 4)).setZ(p.z * Math.exp(-t / 4))];
        o.steps_match_closed_form = FIELDS.every((f, i) => { const p = P0.clone(); for (let n = 0; n < 100; n++) rk4(f.F, p, H); return p.distanceTo(exact[i](P0, 100 * H)) < 1e-7; });
        T.step(28); o.rides_the_helix = T.near(s.t, 0.5, 1e-9) && ball.p.distanceTo(exact[0](drop, s.t)) < 1e-3 && T.near(Math.hypot(ball.p.x, ball.p.y), Math.hypot(START[0], START[1]), 1e-4);
        const before = ball.p.clone(), mid = exact[0](drop, s.t + 1 / 120), fv = FIELDS[0].F(mid, new V3()); T.step();
        o.velocity_is_the_arrow = ball.p.clone().sub(before).multiplyScalar(60).distanceTo(fv) < 0.01;
        T.dragTo(ball, new V3(1, 1.5, 0.5), false); o.held_path_starts_in_hand = !s.go && s.t === 0 && T.near(line.arr[0], 1) && T.near(line.arr[1], 1.5) && ball.p.distanceTo(drop) < 1e-9;
        T.release(); T.press(0); o.next_field = s.field === 1 && s.go; T.step(29);
        o.saddle_keeps_xy = T.near(s.t, 0.5, 1e-9) && T.near(ball.p.x * ball.p.y, 1.5, 1e-4) && ball.p.distanceTo(exact[1](drop, s.t)) < 1e-3;
        T.step(60); o.stops_at_the_wall = s.done && !s.go && Math.abs(ball.p.x) <= LIM && Math.abs(ball.p.x) > LIM - 0.03 && T.near(s.t, 2 * Math.log(ball.p.x / drop.x), 1e-3);
        T.press(1); o.drop_again = s.go && s.t < 0.02 && ball.p.distanceTo(drop) < 0.02;
        T.press(0); T.step(59); o.drain_shrinks = s.field === 2 && T.near(s.t, 1, 1e-9) && T.near(ball.p.length(), drop.length() * Math.exp(-s.t / 4), 1e-4) && ball.p.distanceTo(exact[2](drop, s.t)) < 1e-3;
        T.dragTo(ball, new V3(9, -9, 9), false); o.kept_in_box = T.near(ball.p.x, LIM) && T.near(ball.p.y, -LIM) && T.near(ball.p.z, LIM); T.release();
        return o;
      },
    };
  },
};
