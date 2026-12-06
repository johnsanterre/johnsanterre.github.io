// Lifting paths. A helix lies over a circle: every point of the circle has one point of the helix above it on each
// floor. Once the floor where it starts is chosen, a path on the circle has exactly one lift to the helix, and a
// loop that goes n times round the circle lifts to a path that ends n floors above where it began.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RAD = 1.3, H = 0.55, BASE = -1.9, Z0 = 0.15, TWO = 2 * Math.PI, A0 = -Math.PI / 2, MAXT = 2, NP = 240;
export const wrap = a => a - TWO * Math.round(a / TWO);
// The point of the circle at angle th from the start, and the point of the helix above it after starting on a given floor.
export const below = (th, out, r = RAD) => out.set(r * Math.cos(A0 + th), r * Math.sin(A0 + th), BASE), above = (th, floor, out) => out.set(RAD * Math.cos(A0 + th), RAD * Math.sin(A0 + th), Z0 + H * (floor + th / TWO));
export default {
  id: 'covering-lift', group: 'Groupoids', title: 'Lifting paths', blurb: 'A loop on the circle climbs a helix.',
  create(k) {
    const s = { turn: 0, floor: 0, n: 0, loop: true, go: 0 }, v = new V3(), w = new V3();
    const circle = [], helix = []; for (let i = 0; i < 72; i++) { below(TWO * i / 72, v); below(TWO * (i + 1) / 72, w); circle.push(v.x, v.y, v.z, w.x, w.y, w.z); }
    for (let i = -216; i < 216; i++) { above(TWO * i / 72, 0, v); above(TWO * (i + 1) / 72, 0, w); helix.push(v.x, v.y, v.z, w.x, w.y, w.z); }
    k.add(k.segs(circle, 0x9aa3b2, 0.7)); k.add(k.segs(helix, 0xffffff, 0.35));
    // the ball on the circle remembers how far round it has been carried, and stops two turns from the start either way
    let raw = 0; const onCircle = p => { raw += wrap(Math.atan2(p.y, p.x) - A0 - raw); s.turn = Math.max(-MAXT * TWO, Math.min(MAXT * TWO, raw)); return below(s.turn, p); };
    const hb = k.handle(below(0, new V3()), C.yellow, { radius: 0.15, constrain: onCircle, onRelease: () => { const near = TWO * Math.round(s.turn / TWO); if (Math.abs(s.turn - near) < 0.14) s.turn = near; } });
    const rail = k.rail(above(0, -1, new V3()), above(0, 1, new V3())), hf = k.handle(rail.at(0.5), C.pink, { radius: 0.12, constrain: rail.constrain, onRelease: h => h.p.copy(rail.at(Math.round(rail.t(h.p) * 2) / 2)) });
    [-1, 0, 1].forEach(f => { k.label(String(f).replace('-', '−'), css(C.pink), { size: 0.5, upright: true }).position.copy(above(0, f, v)).add(w.set(-0.3, -0.05, 0)); }); k.label('floor', css(C.pink), { size: 0.5, wide: 2, upright: true }).position.copy(above(0, 1, v)).add(w.set(-0.3, -0.05, 0.3));
    const path = k.dyn(NP + 1, C.blue, 1, true), lift = k.dyn(NP + 1, C.yellow, 1, true), drop = k.dyn(2, 0xffffff, 0.5), dots = [-3, -2, -1, 0, 1, 2, 3].map(() => k.ball(C.grey, 0.045)), top = k.ball(C.yellow, 0.1), from = k.ball(C.pink, 0.08);
    k.ball(C.white, 0.06).position.copy(below(0, v));
    return {
      hint: 'Carry the yellow ball round the circle and its lift climbs the helix. The pink ball sets the starting floor.',
      buttons: [{ label: () => 'Once round', act: () => { s.go = Math.max(0, Math.min(TWO, MAXT * TWO - s.turn)); } }, { label: () => 'Start again', act: () => { s.turn = 0; s.go = 0; } }],
      s, hb, hf, rail, lift, path,
      update(dt) {
        if (hb.held) s.go = 0; else { const step = Math.min(s.go, dt * TWO / 1.2); s.turn += step; s.go -= step; raw = s.turn; below(s.turn, hb.p); }
        s.floor = Math.round(rail.t(hf.p) * 2) - 1; s.n = Math.round(s.turn / TWO); s.loop = Math.abs(s.turn - TWO * s.n) < 1e-9;
        for (let i = 0; i <= NP; i++) { const th = s.turn * i / NP; path.put(i, below(th, v, RAD + 0.07 * Math.abs(s.turn - th) / TWO)); lift.put(i, above(th, s.floor, v)); } path.flush(); lift.flush();
        above(s.turn, s.floor, top.position); above(0, s.floor, from.position); const frac = Math.max(0, s.turn / TWO - Math.floor(s.turn / TWO + 1e-9));
        dots.forEach((d, i) => { above(TWO * frac, i - 3, d.position); d.visible = i - 3 + frac < 3 + 1e-9; });   // the drawn helix stops three floors up drop.put(0, hb.p); drop.put(1, v.copy(hb.p).setZ(Z0 + H * 3.6)); drop.flush(); k.dirty();
      },
      draw(x) {
        const turns = s.turn / TWO, one = a => Math.abs(Math.abs(a) - 1) < 1e-9, num = (a, d = 2) => (Math.abs(a - Math.round(a)) < 1e-9 ? fmt(a, 0) : fmt(a, d)), row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('Path on the circle', num(turns) + (one(turns) ? ' turn' : ' turns'), 150, css(C.blue)); row('Its lift starts on floor', num(s.floor), 204, css(C.pink)); row('and ends at height', num(s.floor + turns) + (one(s.floor + turns) ? ' floor' : ' floors'), 258, css(C.yellow));
        x.font = '32px ' + SANS; x.fillStyle = s.loop && s.n ? css(C.green) : '#e8eaee';
        x.fillText(!s.loop ? 'Not a loop: the path ends away from its start.' : s.n ? 'A loop that goes ' + num(Math.abs(s.n)) + (Math.abs(s.n) === 1 ? ' time' : ' times') + ' round' + (s.n < 0 ? ', backwards.' : '.') : 'The path has not left its start.', 44, 322);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Above each point of the circle the helix has one point', 'on every floor: the grey dots. Choose the floor where', 'the lift starts, and the path has exactly one lift.'].concat(s.loop && s.n ? ['The loop closes up on the circle, but its lift ends', num(Math.abs(s.n)) + (Math.abs(s.n) === 1 ? ' floor ' : ' floors ') + (s.n > 0 ? 'above' : 'below') + ' its start. The climb counts the turns.']
          : ['Two paths between the same two points bend into each', 'other exactly when their lifts from one floor end together.']).forEach((l, i) => x.fillText(l, 44, 384 + 38 * i + (i > 2 ? 14 : 0)));
      },
      reset() { s.turn = 0; s.go = 0; below(0, hb.p); hf.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, carry = list => { for (const q of list) T.dragTo(hb, below(q * TWO / 4, new V3()).add(new V3(0, 0, 0.4))); T.step(); };
        // an independent reading of the drawn lift: its shadow turns through this angle, added up link by link, and it rises this many floors
        const shadow = () => { let t = 0; const a = lift.arr; for (let i = 1; i <= NP; i++) t += Math.atan2(a[3 * i - 3] * a[3 * i + 1] - a[3 * i - 2] * a[3 * i], a[3 * i - 3] * a[3 * i] + a[3 * i - 2] * a[3 * i + 1]); return t; }, rise = () => (lift.arr[3 * NP + 2] - lift.arr[2]) / H;
        const over = () => { for (let i = 0; i <= NP; i += 8) if (Math.hypot(lift.arr[3 * i] - path.arr[3 * i] * RAD / Math.hypot(path.arr[3 * i], path.arr[3 * i + 1]), lift.arr[3 * i + 1] - path.arr[3 * i + 1] * RAD / Math.hypot(path.arr[3 * i], path.arr[3 * i + 1])) > 1e-5) return false; return true; };
        T.step(); o.starts_as_a_point = s.turn === 0 && s.loop && s.n === 0 && T.near(top.position.z, Z0) && top.position.distanceTo(from.position) < 1e-9;
        carry([1]); o.a_quarter_turn_climbs_a_quarter_floor = !s.loop && T.near(s.turn, TWO / 4) && T.near(rise(), 0.25) && T.near(shadow(), s.turn) && over() && T.near(hb.p.z, BASE) && T.near(Math.hypot(hb.p.x, hb.p.y), RAD);
        carry([2, 3, 4]); o.once_round_climbs_one_floor = s.loop && s.n === 1 && T.near(rise(), 1) && T.near(shadow(), TWO) && hb.p.distanceTo(below(0, new V3())) < 1e-9 && T.near(top.position.z - from.position.z, H) && over();
        T.dragTo(hf, rail.at(1).add(new V3(0.2, 0.1, 0.3))); T.step(); o.another_floor_another_lift = s.floor === 1 && s.n === 1 && T.near(from.position.z, Z0 + H) && T.near(top.position.z, Z0 + 2 * H) && T.near(rise(), 1) && hf.p.distanceTo(rail.at(1)) < 1e-9;
        carry([5, 6, 7, 8, 9, 10, 11, 12]); o.stops_two_turns_out = T.near(s.turn, MAXT * TWO) && s.n === 2 && T.near(rise(), 2) && T.near(shadow(), 2 * TWO, 1e-2);
        T.press(1); carry([-1, -2, -3, -4]); o.backwards_goes_down = s.n === -1 && s.loop && T.near(rise(), -1) && T.near(shadow(), -TWO) && over();
        T.press(1); T.press(0); T.step(30); const mid = s.turn > 0.5 && s.turn < TWO - 0.5 && !s.loop; T.step(50); o.the_button_goes_once_round = mid && s.go === 0 && T.near(s.turn, TWO) && s.n === 1 && T.near(rise(), 1);
        return o;
      },
    };
  },
};
