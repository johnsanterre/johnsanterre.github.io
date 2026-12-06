// Two mirrors make a turn: reflect a point in one mirror and then in a second mirror through the same line, and the
// point has turned about that line by twice the angle between the mirrors. Neither its height nor its distance
// from the line changes.
import { THREE, C, css, vecText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.9, P0 = [1.4, 0.3, 1.0], DEG = Math.PI / 180, ANG0 = [15 * DEG, 60 * DEG], MC = [C.blue, C.green], NA = 40, MNAME = ['blue', 'green'];
// The mirror image of p in the upright plane that holds the vertical axis and the floor direction at angle th.
export const reflect = (p, th, out = new V3()) => { const c = Math.cos(2 * th), s = Math.sin(2 * th); return out.set(c * p.x + s * p.y, s * p.x - c * p.y, p.z); };
// The angle from mirror a to mirror b, between −90° and 90°: a mirror turned by 180° is the same mirror.
export const between = (a, b) => { let d = (b - a) % Math.PI; if (d > Math.PI / 2 + 1e-12) d -= Math.PI; if (d <= -Math.PI / 2 + 1e-12) d += Math.PI; return d; };
export default {
  id: 'reflections', group: 'Linear algebra', title: 'Two mirrors make a turn', blurb: 'Two reflections in a row are one rotation.',
  create(k) {
    k.refGrid(2); k.add(k.segs([0, 0, 0, 0, 0, 2], 0xffffff, 0.9));
    const hp = k.handle(new V3(...P0), C.yellow, { constrain: v => { v.x = Math.max(-R, Math.min(R, v.x)); v.y = Math.max(-R, Math.min(R, v.y)); v.z = Math.max(0.1, Math.min(1.9, v.z)); return v; } });
    // a mirror's ball rides a circle on the floor and settles on every 15 degrees
    const ring = v => { let a = Math.atan2(v.y, v.x); const r = Math.round(a / (15 * DEG)) * 15 * DEG; if (Math.abs(a - r) < 3 * DEG) a = r; return v.set(R * Math.cos(a), R * Math.sin(a), 0); };
    const hm = ANG0.map((a, i) => k.handle(new V3(R * Math.cos(a), R * Math.sin(a), 0), MC[i], { radius: 0.13, constrain: ring }));
    const quads = MC.map(c => k.quad(c, 0.2)), mid = k.ball(C.grey, 0.06), end = k.ball(C.pink, 0.1), hops = [k.dyn(2, C.grey, 0.9), k.dyn(2, C.grey, 0.9)], arc = k.dyn(NA + 1, C.pink, 1, true), wedge = k.dyn(NA + 1, 0xffffff, 0.9, true);
    const lt = k.label('θ', '#ffffff', { size: 0.7 }), l2 = k.label('2θ', css(C.pink), { size: 0.8 }), q = [0, 1, 2, 3].map(() => new V3()), v = new V3();
    const s = { ang: [0, 0], delta: 0, turn: 0, order: 0, p1: new V3(), p2: new V3() };
    return {
      hint: 'Move the yellow point, or slide a mirror’s ball round the floor. The pink ball is the point after both.',
      buttons: [{ label: () => 'Swap order', act: () => { s.order = 1 - s.order; } }],
      s, hp, hm,
      update() {
        hm.forEach((h, i) => { const a = s.ang[i] = Math.atan2(h.p.y, h.p.x), cx = R * Math.cos(a), cy = R * Math.sin(a); quads[i].set(q[0].set(-cx, -cy, 0), q[1].set(cx, cy, 0), q[2].set(cx, cy, 2), q[3].set(-cx, -cy, 2)); });
        const first = s.order, second = 1 - s.order; s.delta = between(s.ang[first], s.ang[second]); s.turn = 2 * s.delta;
        reflect(hp.p, s.ang[first], s.p1); reflect(s.p1, s.ang[second], s.p2); mid.position.copy(s.p1); end.position.copy(s.p2);
        hops[0].put(0, hp.p); hops[0].put(1, s.p1); hops[0].flush(); hops[1].put(0, s.p1); hops[1].put(1, s.p2); hops[1].flush();
        const rho = Math.hypot(hp.p.x, hp.p.y), phi = Math.atan2(hp.p.y, hp.p.x);
        for (let i = 0; i <= NA; i++) { let a = phi + s.turn * i / NA; arc.put(i, v.set(rho * Math.cos(a), rho * Math.sin(a), hp.p.z)); a = s.ang[first] + s.delta * i / NA; wedge.put(i, v.set(0.7 * Math.cos(a), 0.7 * Math.sin(a), 0.01)); }
        arc.flush(); wedge.flush(); let a = s.ang[first] + s.delta / 2; lt.position.set(0.95 * Math.cos(a), 0.95 * Math.sin(a), 0.12);
        a = phi + s.turn / 2; l2.position.set((rho + 0.3) * Math.cos(a), (rho + 0.3) * Math.sin(a), hp.p.z + 0.15); lt.visible = l2.visible = Math.abs(s.delta) > 4 * DEG; k.dirty();
      },
      draw(x) {
        const deg = r => Math.round(Math.abs(r) / DEG * 10) / 10 + '°', way = s.turn > 1e-9 ? ' anticlockwise' : s.turn < -1e-9 ? ' clockwise' : '';
        const row = (label, text, y, col, X = 500, px = 36) => { x.font = px + 'px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); };
        row('Between mirrors', 'θ = ' + deg(s.delta), 150, '#ffffff', 330, 32); row('Turn of the point', '2θ = ' + deg(s.turn) + way, 198, css(C.pink), 330, 32);
        row('The point', vecText(hp.p), 270, css(C.yellow), 380, 32); row('After the ' + MNAME[s.order] + ' mirror', vecText(s.p1), 316, css(C.grey), 380, 32); row('After both mirrors', vecText(s.p2), 362, css(C.pink), 380, 32);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const flat = Math.abs(s.delta) < 1e-9, square = Math.abs(Math.abs(s.delta) - Math.PI / 2) < 1e-9;
        const msg = flat ? ['The two mirrors are the same plane. The second', 'reflection undoes the first, and the point is back', 'where it began.']
          : ['The ' + MNAME[s.order] + ' mirror reflects the point first, then the', MNAME[1 - s.order] + ' one. Each reflection reverses left and right;', 'two of them leave a plain turn about the line where', 'the mirrors meet, by twice the angle between them.',
            square ? 'At a right angle it is a half turn in either order.' : 'Swapping the order turns the point the other way.'];
        msg.forEach((l, i) => x.fillText(l, 44, 434 + 38 * i));
      },
      reset() { s.order = 0; hp.p.set(...P0); hm.forEach((h, i) => h.p.set(R * Math.cos(ANG0[i]), R * Math.sin(ANG0[i]), 0)); k.dirty(); },
      test(T) {
        const o = {}, Z = new V3(0, 0, 1), turned = a => hp.p.clone().applyAxisAngle(Z, a), put = (i, a) => T.dragTo(hm[i], new V3(2.4 * Math.cos(a), 2.4 * Math.sin(a), 0.3));
        T.step(); o.start_is_a_quarter_turn = T.near(s.delta, 45 * DEG, 1e-9) && T.near(s.turn, 90 * DEG, 1e-9) && s.p2.distanceTo(turned(90 * DEG)) < 1e-9;
        // one reflection: done twice it undoes itself, it keeps the distance to the mirror, and the midpoint of p and its image is on the mirror
        const n = new V3(-Math.sin(s.ang[0]), Math.cos(s.ang[0]), 0); o.one_reflection = reflect(s.p1, s.ang[0]).distanceTo(hp.p) < 1e-12 && T.near(s.p1.dot(n), -hp.p.dot(n), 1e-12) && Math.abs(s.p1.clone().add(hp.p).dot(n)) < 1e-12 && s.p1.clone().sub(hp.p).cross(n).length() < 1e-12;
        T.dragTo(hp, new V3(-0.8, 1.1, 1.6)); put(1, 100 * DEG); put(0, -22 * DEG); T.step(); const d = between(s.ang[0], s.ang[1]);
        o.turn_is_twice_the_angle = T.near(s.ang[1], 100 * DEG, 1e-9) && T.near(s.turn, 2 * d, 1e-12) && s.p2.distanceTo(turned(2 * (s.ang[1] - s.ang[0]))) < 1e-9 && s.p2.distanceTo(turned(s.turn)) < 1e-9;
        o.height_and_distance_kept = T.near(s.p2.z, hp.p.z, 1e-12) && T.near(Math.hypot(s.p2.x, s.p2.y), Math.hypot(hp.p.x, hp.p.y), 1e-12);
        T.press(0); o.swapped_order_turns_back = s.order === 1 && T.near(s.turn, -2 * d, 1e-12) && s.p2.distanceTo(turned(-2 * d)) < 1e-9; T.press(0);
        put(0, 30 * DEG); put(1, 121 * DEG); T.step(); const half = new V3(-hp.p.x, -hp.p.y, hp.p.z); o.right_angle_is_a_half_turn = T.near(s.ang[1], 120 * DEG, 1e-9) && s.p2.distanceTo(half) < 1e-9; T.press(0); o.half_turn_either_order = s.p2.distanceTo(half) < 1e-9; T.press(0);
        put(1, 211 * DEG); T.step(); o.same_mirror_undoes_itself = Math.abs(s.delta) < 1e-9 && s.p2.distanceTo(hp.p) < 1e-9 && s.p1.distanceTo(hp.p) > 0.5;
        o.mirror_balls_stay_on_the_ring = hm.every(h => T.near(h.p.length(), R, 1e-9) && h.p.z === 0); T.dragTo(hp, new V3(5, 5, -5), false); o.point_kept_in_the_box = hp.p.x === R && hp.p.y === R && hp.p.z === 0.1; T.release();
        return o;
      },
    };
  },
};
