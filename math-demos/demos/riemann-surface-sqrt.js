// The surface of the square root. Over every z except 0 there are two points, one for each root, and their height is
// the real part of that root. Carry the ball once round 0 and it arrives on the other sheet, at the other root;
// a second turn brings it home.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, RMIN = 0.15, RMAX = 1.9, H = 0.85, ZC = 0.45, ZF = -1.5, R0 = 1.2, TH0 = Math.PI / 3, TURN_S = 2.4;
// The root reached by following the angle th of z without a jump: th and th + 360° give the two roots of the same z.
export const root = (r, th) => [Math.sqrt(r) * Math.cos(th / 2), Math.sqrt(r) * Math.sin(th / 2)];
export const onSheet = (r, th, out) => out.set(r * Math.cos(th), r * Math.sin(th), ZC + H * Math.sqrt(r) * Math.cos(th / 2));
const cx = (a, b) => fmt(a) + (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) + 'i';
export default {
  id: 'riemann-surface-sqrt', group: 'Complex numbers', title: 'Square root surface', blurb: 'One turn round 0 swaps the two square roots.',
  create(k) {
    const fl = []; for (const r of [0.5, 1, 1.5, RMAX]) for (let i = 0; i < 64; i++) { const a = TWO * i / 64, b = TWO * (i + 1) / 64; fl.push(r * Math.cos(a), r * Math.sin(a), ZF, r * Math.cos(b), r * Math.sin(b), ZF); }
    fl.push(-2, 0, ZF, 2, 0, ZF, 0, -2, ZF, 0, 2, ZF); k.add(k.segs(fl, 0x9aa3b2, 0.25));
    k.add(k.segs([0, 0, ZF, 0, 0, ZC + 1.3], 0xffffff, 0.8)); k.add(k.segs([-RMAX, 0, ZC, -RMIN, 0, ZC], 0xffffff, 0.9));   // the axis over 0, and the line where the drawing passes through itself
    const sheet = k.param(120, 6, C.teal, { opacity: 0.42, everyU: 6, everyV: 3, wire: 0.25 }); sheet.set((u, w, out) => onSheet(RMIN + (RMAX - RMIN) * w, 2 * TWO * u, out));
    const s = { r: R0, th: TH0, w: [0, 0], z: [0, 0], go: 0 };
    const on = v => { const r = Math.hypot(v.x, v.y); s.r = Math.max(RMIN, Math.min(RMAX, r)); if (r > 1e-9) { const d = Math.atan2(v.y, v.x) - s.th; s.th += d - TWO * Math.round(d / TWO); } return onSheet(s.r, s.th, v); };
    const h = k.handle(onSheet(R0, TH0, new V3()), C.yellow, { radius: 0.12, solid: true, constrain: on });
    const twin = k.ball(C.grey, 0.07), foot = k.ball(C.pink, 0.08), dropL = k.dyn(2, 0xffffff, 0.6), loop = k.dyn(121, C.yellow, 0.9, true), lz = k.label('z', css(C.pink), { size: 0.7 }), v = new V3(); let built = -1;
    return {
      hint: 'Grab the yellow ball and carry it round the white axis. The pink ball on the floor is z.',
      buttons: [{ label: () => 'Go round once', act: () => { if (s.go <= 0) s.go = TWO; } }],
      s, h,
      update(dt) {
        if (h.held) s.go = 0; else if (s.go > 0) { const d = Math.min(s.go, TWO * dt / TURN_S); s.th += d; s.go -= d; }
        onSheet(s.r, s.th, h.p); s.z = [h.p.x, h.p.y]; s.w = root(s.r, s.th); onSheet(s.r, s.th + TWO, twin.position); foot.position.set(h.p.x, h.p.y, ZF); lz.position.set(h.p.x, h.p.y, ZF - 0.25);
        dropL.put(0, v.set(h.p.x, h.p.y, Math.max(h.p.z, twin.position.z))); dropL.put(1, foot.position); dropL.flush();
        if (built !== s.r) { built = s.r; for (let i = 0; i <= 120; i++) loop.put(i, onSheet(s.r, 2 * TWO * i / 120, v)); loop.flush(); }   // the ball's track: twice round before it closes
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        const turns = (s.th - TH0) / TWO, n = Math.round(turns), whole = Math.abs(turns - n) < 0.02, near = Math.abs(Math.sin(s.th)) < 0.04 && Math.cos(s.th) < 0;
        row('z', cx(s.z[0], s.z[1]), 150, css(C.pink)); row('Root on this sheet', cx(s.w[0], s.w[1]), 204, css(C.yellow)); row('The other root', cx(-s.w[0], -s.w[1]), 258, css(C.grey)); row('Turns round 0', fmt(turns), 312);
        x.font = '28px ' + SANS; x.fillStyle = whole && n ? css(C.yellow) : '#c3c9d3';
        (whole && n % 2 ? ['z is back where it began, but the ball is on the other', 'sheet and its root has changed sign. No jump took', 'place anywhere on the way: the two roots cannot be', 'pulled apart into two separate functions.', 'One more turn brings the ball home.']
          : whole && n ? ['Two turns round 0: the ball and its root are home.', 'The yellow track closes only after going round twice.']
            : near ? ['The sheets only seem to cross along the white line.', 'There the two roots are ' + fmt(Math.abs(s.w[1])) + 'i and −' + fmt(Math.abs(s.w[1])) + 'i: different', 'numbers with the same real part, 0, so the drawing', 'puts them at the same height. The ball goes through.']
              : ['Height is the real part of the root. Over each z there', 'are two points, the grey ball being the other one.', 'Carry the yellow ball round the white axis: it slides', 'from sheet to sheet without ever jumping.']).forEach((l, i) => x.fillText(l, 44, 376 + 38 * i));
      },
      reset() { s.r = R0; s.th = TH0; s.go = 0; onSheet(R0, TH0, h.p); k.dirty(); },
      test(T) {
        const o = {}, mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; T.step();
        const sq = () => { const q = mul(s.w, s.w), m = Math.hypot(h.p.x, h.p.y); return T.near(q[0], h.p.x, 1e-9) && T.near(q[1], h.p.y, 1e-9) && T.near(Math.abs(h.p.z - ZC), H * Math.sqrt((m + h.p.x) / 2), 1e-9) && T.near(twin.position.z - ZC, -(h.p.z - ZC), 1e-9) && T.near(twin.position.x, h.p.x, 1e-9); };
        const w0 = s.w.slice(), p0 = h.p.clone(), t0 = twin.position.clone(), round = dir => { const th = s.th; for (let i = 1; i <= 12; i++) T.dragTo(h, new V3(R0 * Math.cos(th + dir * TWO * i / 12), R0 * Math.sin(th + dir * TWO * i / 12), -0.7)); T.step(); };
        o.root_squared_is_z = sq() && T.near(w0[0], Math.sqrt(R0) * Math.cos(Math.PI / 6), 1e-9) && T.near(foot.position.z, ZF);
        round(1); o.one_turn_other_root = T.near(s.w[0], -w0[0], 1e-9) && T.near(s.w[1], -w0[1], 1e-9) && h.p.distanceTo(t0) < 1e-9 && twin.position.distanceTo(p0) < 1e-9 && sq();
        round(1); o.two_turns_home = T.near(s.w[0], w0[0], 1e-9) && T.near(s.w[1], w0[1], 1e-9) && h.p.distanceTo(p0) < 1e-9 && T.near(s.th - TH0, 2 * TWO, 1e-9);
        round(-1); o.back_the_other_way = T.near(s.w[0], -w0[0], 1e-9) && h.p.distanceTo(t0) < 1e-9; round(-1);
        T.press(0); T.step(40); const mid = s.go > 0 && s.go < TWO && sq(); T.step(160); o.button_goes_round_once = mid && s.go === 0 && T.near(s.th - TH0, TWO, 1e-9) && T.near(s.w[0], -w0[0], 1e-9) && h.p.distanceTo(t0) < 1e-9;
        T.dragTo(h, new V3(-1, 1e-12, 0)); T.step(); o.sheets_meet_where_roots_are_imaginary = T.near(h.p.z, ZC, 1e-9) && T.near(twin.position.z, ZC, 1e-9) && T.near(s.w[0], 0, 1e-9) && T.near(Math.abs(s.w[1]), 1, 1e-9) && sq();
        T.dragTo(h, new V3(0.01, 0.01, 0)); T.step(); const inner = T.near(s.r, RMIN, 1e-9) && sq(); T.dragTo(h, new V3(6, 2, 3)); T.step(); o.kept_in_the_ring = inner && T.near(s.r, RMAX, 1e-9) && sq();
        return o;
      },
    };
  },
};
