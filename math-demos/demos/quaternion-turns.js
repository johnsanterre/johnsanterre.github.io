// Two turns to come home: a belt clamped at one end, with a buckle that never turns. How the belt turns along its
// length is a path on the sphere of unit quaternions. Two full turns of twist make a closed loop from +1 back to
// +1, which shrinks to a point, and the belt comes out flat. One full turn is a path from +1 to -1. Those two
// points are the same rotation but different quaternions, so that path can swing round and never shrink.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, TWO = 2 * Math.PI, NS = 96, LEN = 2.0, WID = 0.34, P0 = new V3(-1.95, 0, 1.15), S0 = new V3(1.15, 0, 1.15), RS = 0.72;
// The turn of the belt at the fraction s of the way from the clamp to the buckle, as a unit quaternion
// a + b K + c I (K turns about the belt's length, I about its width). u is where the viewer holds the path.
// Two turns: the circle through +1 on the sphere whose far point the ball holds. At u = 0 it is a great circle
// (two full twists) and at u = 90° it has shrunk to the point +1. One turn: half a great circle from +1 to -1,
// swung round the sphere by the angle u.
export function quat(turns, u, s, out = [0, 0, 0]) {
  const ca = Math.cos(u), sa = Math.sin(u);
  if (turns === 2) { const c2 = Math.cos(TWO * s), s2 = Math.sin(TWO * s); out[0] = sa * sa + ca * ca * c2; out[1] = ca * s2; out[2] = sa * ca * (1 - c2); }
  else { out[0] = Math.cos(Math.PI * s); out[1] = Math.sin(Math.PI * s) * ca; out[2] = Math.sin(Math.PI * s) * sa; }
  return out;
}
export const toQ = (p, out = new Q()) => out.set(p[1], p[2], 0, p[0]);
const onSphere = (p, out) => out.set(S0.x - RS * p[2], S0.y - RS * p[1], S0.z + RS * p[0]);
export default {
  id: 'quaternion-turns', group: 'Groups and symmetry', title: 'Two turns to come home', blurb: 'Two full twists of a belt undo; one never does.',
  create(k) {
    k.refGrid(2);
    const s = { turns: 2, u: 0, len: 0, end: 1, key: '' }, P = [], W = [], v = new V3(), t = new V3(), p = new V3(), qq = new Q(), qa = [0, 0, 0], qb = [0, 0, 0];
    for (let i = 0; i <= NS; i++) { P.push(new V3()); W.push(new V3()); }
    k.add(new THREE.Mesh(new THREE.SphereGeometry(RS, 32, 20), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.13, depthWrite: false }))).position.copy(S0);
    const ring = f => { const pts = []; for (let i = 0; i < 64; i++) pts.push(...f(i * TWO / 64), ...f((i + 1) * TWO / 64)); return k.add(k.segs(pts, 0xffffff, 0.3)); };
    const eq = ring(a => [S0.x + RS * Math.cos(a), S0.y + RS * Math.sin(a), S0.z]), mer = ring(a => [S0.x + RS * Math.cos(a), S0.y, S0.z + RS * Math.sin(a)]);
    k.label('+1', '#e8eaee', { size: 0.6, upright: true }).position.set(S0.x, S0.y, S0.z + RS + 0.2); k.label('−1', '#e8eaee', { size: 0.6, upright: true }).position.set(S0.x + 0.3, S0.y, S0.z - RS - 0.12);
    // the belt: blue on top and pink underneath, so a twist shows; the clamp at the left, the buckle at the right
    const ribbon = k.param(NS, 1, C.blue, { opacity: 1, everyU: 4, everyV: 1, wire: 0.45 }); ribbon.mesh.material.side = THREE.FrontSide;
    const under = k.add(new THREE.Mesh(ribbon.mesh.geometry, new THREE.MeshLambertMaterial({ color: C.pink, side: THREE.BackSide }))); under.frustumCulled = false;
    k.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.7), new THREE.MeshLambertMaterial({ color: C.grey }))).position.set(P0.x - 0.05, P0.y, P0.z);
    const buckle = k.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.09).translate(0.11, 0, 0), new THREE.MeshLambertMaterial({ color: C.white })));
    const path = k.dyn(NS + 1, C.yellow, 1, true), endBall = k.ball(C.white, 0.06);
    // the yellow ball holds the middle of the path: on the half circle from -1 up to +1 (two turns), or on the equator (one turn)
    const up = w => { const a = Math.atan2(S0.x - w.x, S0.z - w.z); return a < 0 ? (a < -Math.PI / 2 ? Math.PI : 0) : a; };
    const track = w => { if (s.turns === 2) { const a = up(w); w.set(S0.x - RS * Math.sin(a), S0.y, S0.z - RS * Math.cos(a)); }
      else { const a = Math.atan2(S0.x - w.x, S0.y - w.y); w.set(S0.x - RS * Math.sin(a), S0.y - RS * Math.cos(a), S0.z); } return w; };
    const h = k.handle(onSphere(quat(2, 0, 0.5), new V3()), C.yellow, { radius: 0.12, constrain: track });
    function build() {
      let len = 0; p.copy(P0);
      for (let i = 0; i <= NS; i++) {
        quat(s.turns, s.u, i / NS, qa); W[i].set(0, 1, 0).applyQuaternion(toQ(qa, qq)); P[i].copy(p); path.put(i, onSphere(qa, v));
        if (i) len += Math.hypot(qa[0] - qb[0], qa[1] - qb[1], qa[2] - qb[2]); qb[0] = qa[0]; qb[1] = qa[1]; qb[2] = qa[2];
        if (i < NS) p.addScaledVector(t.set(1, 0, 0).applyQuaternion(toQ(quat(s.turns, s.u, (i + 0.5) / NS, qa), qq)), LEN / NS);   // the belt runs along its own turned length
      }
      path.flush(); ribbon.set((u, w, out) => { const i = Math.round(u * NS); return out.copy(P[i]).addScaledVector(W[i], (w - 0.5) * WID); });
      s.len = len; s.end = qb[0]; buckle.position.copy(P[NS]); buckle.quaternion.copy(toQ(qb, qq)).normalize(); endBall.position.copy(onSphere(qb, v)); k.dirty();
    }
    const place = () => h.p.copy(onSphere(quat(s.turns, s.u, 0.5, qa), v));
    return {
      hint: 'Slide the yellow ball along the bright track on the sphere. The belt changes shape; the buckle never turns.',
      buttons: [{ label: () => s.turns === 2 ? 'One full turn' : 'Two full turns', act: () => { s.turns = 3 - s.turns; s.u = 0; place(); } }],
      s, h, P, W, buckle,
      update() {
        s.u = s.turns === 2 ? up(h.p) / 2 : (Math.atan2(S0.x - h.p.x, S0.y - h.p.y) + TWO) % TWO;
        const key = s.turns + ':' + s.u; if (key !== s.key) { s.key = key; eq.material.opacity = s.turns === 1 ? 0.9 : 0.25; mer.material.opacity = s.turns === 2 ? 0.9 : 0.25; build(); }
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); }, flat = s.len < 0.02;
        row('Full turns put in the belt', String(s.turns), 150); row('Quaternion at the buckle', (s.end > 0 ? '+' : '−') + fmt(Math.abs(s.end), 0), 204);
        row('Length of the yellow path', fmt(s.len), 258, css(C.yellow)); row('Shortest it can be', fmt(Math.acos(Math.max(-1, Math.min(1, s.end)))), 312, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.turns === 2 ? ['The yellow path records how the belt turns between', 'the clamp and the buckle. Two full turns walk a whole', 'circle from +1 back to +1. A closed loop can shrink', 'to a point: slide the ball up to +1 and watch.']
          : ['One full turn walks half a circle, from +1 to −1.', 'Both points mean "facing the way it began", but', 'they are different points, so the path can never be', 'shorter than ' + fmt(Math.PI) + '. The twist turns into a loop and', 'then into the opposite twist.']).forEach((l, i) => x.fillText(l, 44, 380 + 38 * i));
        x.fillStyle = flat ? css(C.green) : css(C.yellow); x.fillText(flat ? 'The belt is flat, and the buckle never turned.' : s.turns === 2 ? 'Every rotation has two quaternions, q and −q.' : 'No sliding removes it: the buckle would have to turn.', 44, 602);
      },
      reset() { s.turns = 2; s.u = 0; place(); k.dirty(); },
      test(T) {
        const o = {}; T.step(); const Y = () => new V3(0, 1, 0), N = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        // Two full twists: the width of the belt must turn about its length by 4 pi s, worked out here with plain sines.
        o.starts_with_two_twists = s.turns === 2 && T.near(s.u, 0) && T.near(s.len, TWO, 5e-3) && T.near(s.end, 1) && W.every((w, i) => T.near(w.y, Math.cos(4 * Math.PI * i / NS), 1e-9) && T.near(w.z, Math.sin(4 * Math.PI * i / NS), 1e-9)) && P[NS].distanceTo(P0.clone().setX(P0.x + LEN)) < 1e-9;
        o.unit_and_ends_fixed = [1, 2].every(n => N.every(a => N.every(b => { const q = quat(n, a * Math.PI / 20 * (3 - n) * (n === 1 ? 2 : 1), b / 10); return T.near(Math.hypot(...q), 1, 1e-12); })) && N.every(a => T.near(quat(n, a * 0.15, 0)[0], 1, 1e-12) && T.near(quat(n, a * 0.15, 1)[0], n === 2 ? 1 : -1, 1e-12)));
        // The deformation is gradual: a small move of the ball turns every part of the belt only a little.
        let jump = 0; for (let a = 0; a < 157; a++) for (let b = 0; b <= 20; b++) jump = Math.max(jump, toQ(quat(2, a / 100, b / 20)).angleTo(toQ(quat(2, (a + 1) / 100, b / 20)))); o.shrinks_without_a_jump = jump < 0.05 && T.near(Math.hypot(...quat(2, Math.PI / 2, 0.37)) - quat(2, Math.PI / 2, 0.37)[0], 0, 1e-12);
        T.dragTo(h, new V3(S0.x - 0.6, 0.3, S0.z + 0.2), false); const mid = s.len, stretch = P.reduce((sum, q, i) => i ? sum + q.distanceTo(P[i - 1]) : 0, 0);
        o.half_way_on_track = T.near(h.p.distanceTo(S0), RS) && T.near(h.p.y, S0.y) && T.near(mid, TWO * Math.cos(s.u), 5e-3) && mid < 6 && mid > 0.5 && T.near(stretch, LEN, 1e-9) && T.near(Y().applyQuaternion(buckle.quaternion).y, 1, 1e-9); T.release();
        T.dragTo(h, new V3(S0.x, 0, S0.z + 3)); T.step(); o.two_turns_come_out_flat = T.near(s.u, Math.PI / 2, 1e-9) && s.len < 1e-9 && W.every(w => T.near(w.y, 1, 1e-9)) && P[NS].distanceTo(P0.clone().setX(P0.x + LEN)) < 1e-9 && T.near(s.end, 1);
        T.press(0); const q1 = toQ(quat(1, 0, 1)); o.one_turn_ends_at_minus_one = s.turns === 1 && T.near(s.end, -1) && T.near(q1.w, -1) && T.near(s.len, Math.PI, 1e-3) && Y().applyQuaternion(buckle.quaternion).distanceTo(Y()) < 1e-9 && W.every((w, i) => T.near(w.y, Math.cos(TWO * i / NS), 1e-9) && T.near(w.z, Math.sin(TWO * i / NS), 1e-9));
        // q and -q turn every vector the same way
        o.q_and_minus_q_same_rotation = N.every(a => { const q = toQ(quat(2, 0.3, a / 10)), m = new Q(-q.x, -q.y, -q.z, -q.w), w = new V3(0.3, -0.5, 0.8); return w.clone().applyQuaternion(q).distanceTo(w.clone().applyQuaternion(m)) < 1e-12; });
        let least = 9, ends = true; for (const a of [0.4, 1.2, Math.PI / 2, 2.2, Math.PI, 4, 5.5]) { T.dragTo(h, new V3(S0.x - Math.sin(a), S0.y - Math.cos(a), S0.z + 0.4)); T.step(); least = Math.min(least, s.len); if (!T.near(s.end, -1) || !T.near(s.u, a, 1e-6) || !T.near(h.p.z, S0.z)) ends = false;
          if (a === Math.PI / 2) o.twist_becomes_a_loop = P[NS].distanceTo(P0) < 1e-3 && W.every(w => T.near(w.y, 1, 1e-9)); if (a === Math.PI) o.then_the_opposite_twist = W.every((w, i) => T.near(w.y, Math.cos(TWO * i / NS), 1e-6) && T.near(w.z, -Math.sin(TWO * i / NS), 1e-6)); }
        o.one_turn_never_shrinks = ends && T.near(least, Math.PI, 1e-3);
        T.press(0); o.back_to_two = s.turns === 2 && T.near(s.u, 0) && T.near(s.len, TWO, 5e-3);
        return o;
      },
    };
  },
};
