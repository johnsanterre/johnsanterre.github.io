// Rolling curves: a point on the rim of a wheel that rolls without slipping, along a line (a cycloid), round the
// outside of a fixed circle (an epicycloid) or round the inside (a hypocycloid). The viewer sets both radii. When the
// fixed circle is a whole number of times as big as the wheel, the curve closes with that many points.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, ZC = 0.2, ZL = -0.5, XL = -1.88, RMIN = 0.12, RMAX = 0.6, RFIX = [0, 0.6, 1.2], N = 721, R0 = 0.4, TH0 = 2.2, DX = -Math.SQRT1_2, DZ = -Math.SQRT1_2, FIT = 1.95;
// mode 0: on a line; 1: round the outside of a fixed circle of radius R; 2: round its inside. th is how far the wheel
// has gone: the angle it has turned on the line, or the angle of its centre round the fixed circle.
export const centre = (mode, R, r, th) => mode === 0 ? [XL + r * th, r] : [(R + (mode === 1 ? r : -r)) * Math.cos(th), (R + (mode === 1 ? r : -r)) * Math.sin(th)];
export const contact = (mode, R, r, th) => mode === 0 ? [XL + r * th, 0] : [R * Math.cos(th), R * Math.sin(th)];
export function pen(mode, R, r, th) {
  const [cx, cy] = centre(mode, R, r, th); if (mode === 0) return [cx - r * Math.sin(th), cy - r * Math.cos(th)];
  const a = mode === 1 ? (R + r) * th / r : -(R - r) * th / r, sg = mode === 1 ? -1 : 1; return [cx + sg * r * Math.cos(a), cy + sg * r * Math.sin(a)];
}
export const arch = (mode, R, r) => mode === 0 ? 8 * r : mode === 1 ? 8 * r * (R + r) / R : 8 * r * (R - r) / R;       // length from one touch-down to the next
export const whole = (R, r) => Math.abs(R / r - Math.round(R / r)) < 1e-9;
export const thMax = (mode, R, r) => mode === 0 ? -2 * XL / r : TWO * (whole(R, r) ? 1 : 3);
const NAME = [() => 'Cycloid', n => n === 1 ? 'Cardioid' : n === 2 ? 'Nephroid' : 'Epicycloid', n => n === 2 ? 'A straight line' : n === 3 ? 'Deltoid' : n === 4 ? 'Astroid' : 'Hypocycloid'];
export default {
  id: 'cycloid', group: 'Geometry', title: 'Rolling curves', blurb: 'Roll a wheel and watch a point on its rim.',
  create(k) {
    const s = { mode: 0, R: 0, Rs: RFIX.slice(), r: R0, raw: R0, th: TH0, max: 1, play: false, fresh: false, n: 0, whole: false }, v = new V3(), unit = [];
    const W = ([x, z], out) => out.set(x, 0, (s.mode ? ZC : ZL) + z), wrap = a => a - TWO * Math.round(a / TWO);
    for (let i = 0; i < 64; i++) for (const j of [i, i + 1]) unit.push(Math.cos(j * TWO / 64), 0, Math.sin(j * TWO / 64));
    const line = k.add(k.segs([XL - 0.05, 0, ZL, -XL + 0.05, 0, ZL], 0xffffff, 0.9)), fixed = k.add(k.segs(unit, 0xffffff, 0.9)), wheel = k.add(k.segs(unit, C.blue));
    // the wheel's centre is the ball to hold: it stays on its track, and round a circle its angle keeps counting past one turn
    const hc = k.handle(W(centre(0, 0, R0, TH0), new V3()), C.yellow, { radius: 0.11, constrain: p => { s.th = Math.max(0, Math.min(s.max, s.mode ? s.th + wrap(Math.atan2(p.z - ZC, p.x) - s.th) : (p.x - XL) / s.r)); return W(centre(s.mode, s.R, s.r, s.th), p); } });
    const rr = k.rail(new V3(-1, -0.8, -1.9), new V3(1, -0.8, -1.9)), hr = k.handle(rr.at((R0 - RMIN) / (RMAX - RMIN)), C.blue, { radius: 0.12, constrain: rr.constrain });
    // the white ball sits on the fixed circle and sets its radius, kept small enough for the whole picture to fit
    const lim = () => s.mode === 1 ? [0.3, FIT - 2 * s.raw] : [s.raw + 0.08, 1.75], fit = R => Math.max(lim()[0], Math.min(lim()[1], R));
    const hR = k.handle(new V3(0, 0, 1e4), C.white, { radius: 0.1, constrain: p => { const R = s.Rs[s.mode] = fit(p.x * DX + (p.z - ZC) * DZ); return p.set(R * DX, 0, ZC + R * DZ); } });
    k.label('wheel radius', css(C.blue), { size: 0.6, wide: 3, upright: true, px: 64 }).position.set(0, -0.8, -2.2);
    const full = k.dyn(N, C.pink, 0.3, true), trace = k.dyn(N + 1, C.pink, 1, true), spoke = k.dyn(2, C.blue), tip = k.ball(C.pink, 0.06), touch = k.ball(C.white, 0.035); let drawn = '';
    return {
      hint: 'Roll the wheel by its yellow centre. The blue ball sets the wheel\'s radius, the white ball the circle\'s.',
      buttons: [{ label: () => ['Roll outside', 'Roll inside', 'Roll on a line'][s.mode], act: () => { s.mode = (s.mode + 1) % 3; s.fresh = true; s.play = false; } }, { label: () => s.play ? 'Rolling' : 'Roll', act: () => { s.play = true; s.th = 0; } }],
      s, hc, hr, hR, rr, tip, full,
      update(dt) {
        let r = s.raw = RMIN + rr.t(hr.p) * (RMAX - RMIN); if (s.mode) s.Rs[s.mode] = fit(s.Rs[s.mode]); const R = s.R = s.mode ? s.Rs[s.mode] : 0; if (s.mode && Math.abs(R / r - Math.round(R / r)) < 0.08) r = R / Math.round(R / r);     // click to a whole-number ratio
        s.r = r; s.n = R / r; s.whole = s.mode > 0 && whole(R, r); s.max = thMax(s.mode, R, r); if (s.fresh) { s.th = 0.3 * s.max; s.fresh = false; }
        if (hc.held) s.play = false; if (s.play) { s.th += dt * (s.mode ? TWO : s.max) / 6; if (s.th >= s.max) s.play = false; } s.th = Math.max(0, Math.min(s.max, s.th));
        if (!hc.held) W(centre(s.mode, R, r, s.th), hc.p); hR.mesh.visible = !!s.mode; if (!s.mode) hR.p.set(0, 0, 1e4); else if (!hR.held) hR.p.set(R * DX, 0, ZC + R * DZ);
        const key = s.mode + ':' + r + ':' + R; if (key !== drawn) { drawn = key; for (let i = 0; i < N; i++) full.put(i, W(pen(s.mode, R, r, s.max * i / (N - 1)), v)); full.flush(); }
        const m = Math.floor(s.th / s.max * (N - 1)) + 1; trace.arr.set(full.arr.subarray(0, 3 * m)); W(pen(s.mode, R, r, s.th), tip.position); trace.put(m, tip.position); trace.flush(m + 1);
        W(centre(s.mode, R, r, s.th), v); wheel.position.copy(v); wheel.scale.set(r, 1, r); spoke.put(0, v); spoke.put(1, tip.position); spoke.flush(); W(contact(s.mode, R, r, s.th), touch.position);
        line.visible = !s.mode; fixed.visible = !!s.mode; fixed.position.set(0, 0, ZC); fixed.scale.set(R || 1, 1, R || 1); k.dirty();
      },
      draw(x) {
        const n = Math.round(s.n), row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        x.font = '58px ' + SERIF; x.fillStyle = css(C.pink); x.fillText(NAME[s.mode](s.whole ? n : 0), 44, 166);
        row('Wheel radius r', fmt(s.r, 3), 234, css(C.blue)); row('Fixed circle radius R', s.mode ? fmt(s.R, 3) : 'a straight line', 286, '#e8eaee'); row('R ÷ r', s.mode ? fmt(s.n, 3) : 'none', 338, '#e8eaee'); row('Length of one arch', fmt(arch(s.mode, s.R, s.r), 3), 390, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; const side = s.mode === 1 ? 'outside' : 'inside';
        (s.mode === 0 ? ['The wheel rolls without slipping, so the pink point', 'comes down to the line once in every turn. One arch', 'is exactly 8 times the wheel\'s radius: the length of', 'this curve has no π in it.']
          : s.mode === 2 && s.whole && n === 2 ? ['The wheel is half as wide as the circle it rolls inside,', 'and the pink point does not curve at all: it slides', 'to and fro along a diameter of the circle.']
          : s.whole ? ['The wheel rolls round the ' + side + ' of the white circle.', 'The circle\'s edge is ' + (n === 1 ? 'as long as' : n + ' times as long as') + ' the wheel\'s rim,', 'so the pink point touches down ' + (n === 1 ? 'once' : n + ' times') + ' and the', 'curve closes after one trip round.']
          : ['The wheel rolls round the ' + side + ' of the white circle.', 'R ÷ r is not a whole number, so the pink point does', 'not come back to its start after one trip round. Slide', 'the blue ball until the ratio clicks to a whole number.']).forEach((l, i) => x.fillText(l, 44, 462 + 38 * i));
      },
      reset() { s.mode = 0; s.Rs = RFIX.slice(); s.th = TH0; s.play = false; s.fresh = false; hr.p.copy(rr.at((R0 - RMIN) / (RMAX - RMIN))); k.dirty(); },
      test(T) {
        const o = {}, len = (mode, R, r, n = 20000) => { let L = 0, p = pen(mode, R, r, 0); const end = mode ? TWO * r / R : TWO; for (let i = 1; i <= n; i++) { const q = pen(mode, R, r, end * i / n); L += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return L; };
        const setR = r => { T.dragTo(hr, rr.at((r - RMIN) / (RMAX - RMIN))); T.step(); };
        // Independent: rolling without slipping means the wheel is turning about the point where it touches the track, so
        // the pen's velocity is at right angles to the line from that point, with speed (distance) × (rate of turning).
        const rolls = (mode, R, r) => [0.7, 1.9, 3.3, 5.2].every(th => { const h = 1e-5, a = pen(mode, R, r, th - h), b = pen(mode, R, r, th + h), p = pen(mode, R, r, th), c = contact(mode, R, r, th), vx = (b[0] - a[0]) / (2 * h), vy = (b[1] - a[1]) / (2 * h), dx = p[0] - c[0], dy = p[1] - c[1], rate = mode === 0 ? 1 : mode === 1 ? (R + r) / r : (R - r) / r;
          return Math.abs(vx * dx + vy * dy) < 1e-6 && T.near(Math.hypot(vx, vy), Math.hypot(dx, dy) * rate, 1e-6); });
        T.step(); o.starts_as_cycloid = s.mode === 0 && T.near(s.r, R0, 1e-9) && T.near(s.th, TH0, 1e-9) && T.near(tip.position.distanceTo(hc.p), s.r, 1e-9) && T.near(hc.p.z, ZL + s.r, 1e-9);
        o.rolls_without_slipping = rolls(0, 0, 0.37) && rolls(1, 0.6, 0.37) && rolls(2, 1.2, 0.37) && [0, 1, 2].every(m => { const p = pen(m, RFIX[m], 0.3, 0), c = contact(m, RFIX[m], 0.3, 0); return Math.hypot(p[0] - c[0], p[1] - c[1]) < 1e-12; });
        o.cycloid_arch_is_8r = T.near(len(0, 0, s.r), 8 * s.r, 1e-5) && T.near(arch(s.mode, s.R, s.r), 8 * R0, 1e-9) && T.near(pen(0, 0, R0, Math.PI)[1], 2 * R0, 1e-12);
        T.dragTo(hc, new V3(0.4, 0.5, 1.5)); T.step(); o.centre_stays_on_its_track = T.near(hc.p.z, ZL + s.r, 1e-9) && T.near(hc.p.y, 0) && T.near(s.th, (0.4 - XL) / s.r, 1e-9) && T.near(tip.position.distanceTo(hc.p), s.r, 1e-9);
        T.press(0); T.step(); setR(0.203); const pts = []; for (let i = 0; i < 3000; i++) pts.push(Math.hypot(...pen(1, s.R, s.r, TWO * i / 3000)));
        o.epicycloid_three_points = s.mode === 1 && s.r === 0.6 / 3 && s.whole && T.near(s.max, TWO, 1e-12) && pts.filter((d, i) => d <= pts[(i + 1) % 3000] && d < pts[(i + 2999) % 3000] && T.near(d, s.R, 1e-9)).length === 3 && T.near(len(1, s.R, s.r), arch(1, s.R, s.r), 1e-5);
        T.dragTo(hc, new V3(-3, 0, ZC + 0.4)); T.step(); o.wheel_rides_outside = T.near(Math.hypot(hc.p.x, hc.p.z - ZC), s.R + s.r, 1e-9) && T.near(tip.position.distanceTo(hc.p), s.r, 1e-9);
        const toR = R => { T.dragTo(hR, new V3(R * DX, 0.3, ZC + R * DZ)); T.step(); }; toR(0.45); o.white_ball_sets_the_circle = T.near(s.R, 0.45, 1e-9) && !s.whole && T.near(Math.hypot(hc.p.x, hc.p.z - ZC), s.R + s.r, 1e-9) && T.near(hR.p.y, 0);
        toR(0.613); o.wheel_clicks_to_a_whole_ratio = s.whole && Math.round(s.n) === 3 && T.near(s.r, 0.613 / 3, 1e-9) && T.near(len(1, s.R, s.r), arch(1, s.R, s.r), 1e-5); toR(5); o.picture_is_kept_in_the_box = T.near(s.R + 2 * s.raw, FIT, 1e-9); toR(0.6);
        setR(0.6); o.cardioid = s.whole && Math.round(s.n) === 1 && [0.4, 1.3, 2.6, 4, 5.5].every(th => { const [X, Y] = pen(1, 0.6, 0.6, th), qx = X - 0.6, rho = Math.hypot(qx, Y); return T.near(rho, 1.2 * (1 - qx / rho), 1e-9); });
        setR(0.45); o.not_whole_takes_three_trips = !s.whole && T.near(s.max, 3 * TWO, 1e-12);
        T.press(0); T.step(); setR(0.6); let flat = s.mode === 2 && s.whole && Math.round(s.n) === 2; for (let i = 0; i < N; i++) if (!T.near(full.arr[3 * i + 2], ZC, 1e-6)) flat = false; o.half_size_wheel_draws_a_diameter = flat && T.near(arch(2, 1.2, 0.6), 2 * 1.2, 1e-12);
        setR(0.3); o.astroid = s.r === 0.3 && [0.3, 1.1, 2.9, 4.4].every(th => { const [X, Y] = pen(2, 1.2, 0.3, th); return T.near(Math.cbrt(X * X) + Math.cbrt(Y * Y), Math.cbrt(1.44), 1e-9); }) && T.near(len(2, 1.2, 0.3), arch(2, 1.2, 0.3), 1e-5);
        T.press(1); o.roll_button_starts = s.play && s.th < 0.1; T.step(120); o.roll_button_moves = s.th > 1.5 && T.near(Math.hypot(hc.p.x, hc.p.z - ZC), s.R - s.r, 1e-9); T.step(400); o.roll_stops_at_the_end = !s.play && T.near(s.th, TWO, 1e-9);
        T.press(0); T.step(); o.back_to_line = s.mode === 0 && T.near(s.th, 0.3 * s.max, 1e-9);
        return o;
      },
    };
  },
};
