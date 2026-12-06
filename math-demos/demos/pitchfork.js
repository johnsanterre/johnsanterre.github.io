// A pitchfork bifurcation. The landscape is V = x⁴/4 − r x²/2, drawn for every r at once: r grows toward the viewer.
// A ball slides downhill through syrup on the slice at the chosen r. While r is below zero there is one valley. Past
// zero the centre becomes a ridge between two valleys, and the ball, kicked by noise too small to see, must choose one.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, XS = 1.25, RS = 0.75, RC = 0.5, ZS = 0.5, Z0 = -0.5, R = 0.11, RATE = 6, SIG = 0.01, RSTART = -0.5, LIFT = 0.015;
export const V = (x, r) => x ** 4 / 4 - r * x * x / 2;
export const rests = r => r > 0 ? [-Math.sqrt(r), Math.sqrt(r)] : [0];      // where the ball can rest for good
const rOf = y => RC - RS * y, yOf = r => (RC - r) / RS, f = (X, Y) => ZS * V(X / XS, rOf(Y)) + Z0;
export default {
  id: 'pitchfork', group: 'Dynamics', title: 'Pitchfork bifurcation', blurb: 'Raise r until the ball must choose a side.',
  create(k) {
    k.surface(f, { n: 44 });
    const one = [], two = [], ridge = [], top = rOf(-2), seg = (a, x0, ra, x1, rb) => a.push(x0, yOf(ra), f(x0, yOf(ra)) + LIFT, x1, yOf(rb), f(x1, yOf(rb)) + LIFT);
    seg(one, 0, rOf(2), 0, 0); seg(ridge, 0, 0, 0, top);
    for (let i = 0; i < 48; i++) { const ra = top * i / 48, rb = top * (i + 1) / 48, xa = XS * Math.sqrt(ra), xb = XS * Math.sqrt(rb); seg(two, xa, ra, xb, rb); seg(two, -xa, ra, -xb, rb); }
    k.add(k.segs(one.concat(two), C.green)); k.add(k.segs(ridge, C.red));
    const s = { r: RSTART, x: 0, drawn: NaN }, v = new V3(); let noise = rng(11);
    const ball = k.handle(new V3(0, yOf(RSTART), f(0, yOf(RSTART)) + R), C.yellow, { radius: R, solid: true, constrain: p => { p.x = Math.max(-1.9, Math.min(1.9, p.x)); p.y = hr.p.y; p.z = f(p.x, p.y) + R; return p; } });
    const edge = p => { p.x = -2; p.y = Math.max(-2, Math.min(2, p.y)); p.z = f(-2, p.y) + 0.12; return p; }, hr = k.handle(edge(new V3(-2, yOf(RSTART), 0)), C.blue, { radius: 0.13, constrain: edge });
    const slice = k.dyn(65, C.white, 1, true), lr = k.label('r', css(C.blue), { size: 0.7 }); ball.mesh.renderOrder = hr.mesh.renderOrder = 2;   // drawn after the surface, so the part of it behind a ball cannot paint over the ball
    return {
      hint: 'Slide the blue ball toward you to raise r. Pick up the yellow ball and set it down on the white curve.',
      s, ball, hr,
      update(dt) {
        const r = s.r = rOf(hr.p.y), y = hr.p.y, h = dt / 4; lr.position.set(-2.15, y, hr.p.z + 0.3);
        if (ball.held) s.x = ball.p.x / XS;
        else for (let i = 0; i < 4; i++) s.x = Math.max(-1.52, Math.min(1.52, s.x + RATE * (r * s.x - s.x ** 3) * h + SIG * Math.sqrt(h) * 2 * (noise() + noise() + noise() - 1.5)));
        ball.p.set(XS * s.x, y, f(XS * s.x, y) + R);
        if (r !== s.drawn) { s.drawn = r; for (let i = 0; i <= 64; i++) { const X = -2 + i / 16; slice.put(i, v.set(X, y, f(X, y) + LIFT)); } slice.flush(); }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 420, y); }, w = rests(s.r), up = s.r > 0;
        row('r', fmt(s.r), 150, css(C.blue)); row('The ball is at x =', fmt(s.x), 204, css(C.yellow)); row('It can rest at x =', up ? '± ' + fmt(w[1]) : fmt(0), 258, css(C.green)); row('The centre is', up ? 'a ridge' : 'a valley floor', 312, css(up ? C.red : C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (!up ? ['The white curve is the landscape V = x⁴/4 − r x²/2 at', 'this r, and the ball slides downhill through syrup.', 'Below r = 0 there is one valley: wherever the ball is', 'set down, it returns to the centre. The green lines', 'mark the valley floors for every r.']
          : Math.abs(s.x) < 0.3 * w[1] ? ['Past r = 0 the centre is a ridge. The ball can balance', 'there only for a moment: random kicks, far too small', 'to see, push it off to one side or the other.']
          : ['Past r = 0 the centre is a ridge between two valleys', 'at x = ±√r: the green line splits like a pitchfork.', 'Both sides are alike, yet the ball had to choose one.', 'Random kicks far too small to see made the choice.', 'Set the ball down across the ridge and let go.']).forEach((l, i) => x.fillText(l, 44, 394 + 38 * i));
      },
      reset() { noise = rng(11); s.x = 0; edge(hr.p.set(-2, yOf(RSTART), 0)); s.drawn = NaN; k.dirty(); },
      test(T) {
        const o = {}, d1 = (x, r) => (V(x + 1e-5, r) - V(x - 1e-5, r)) / 2e-5, d2 = (x, r) => (V(x + 1e-3, r) - 2 * V(x, r) + V(x - 1e-3, r)) / 1e-6, setR = r => T.dragTo(hr, new V3(1, yOf(r), 0));
        o.valleys_at_root_r = rests(1.44).every(x => T.near(Math.abs(x), 1.2, 1e-12) && Math.abs(d1(x, 1.44)) < 1e-6 && d2(x, 1.44) > 0) && T.near(d2(0, 1.44), -1.44, 1e-3);
        o.one_valley_below_zero = rests(-0.5).length === 1 && T.near(d2(0, -0.5), 0.5, 1e-3) && [-1.5, -0.7, 0.4, 1.2].every(x => d1(x, -0.5) * x > 0);
        o.starts_in_the_one_valley = T.near(s.r, RSTART, 1e-9) && Math.abs(s.x) < 0.02;
        T.dragTo(ball, new V3(1.5, 0, 3), false); o.ball_on_the_curve = T.near(ball.p.x, 1.5) && T.near(ball.p.y, yOf(RSTART)) && T.near(ball.p.z, ZS * V(1.5 / XS, RSTART) + Z0 + R, 1e-6) && T.near(s.x, 1.2); T.release();
        T.step(100); o.returns_to_centre = Math.abs(s.x) < 0.02;
        setR(1.44); o.r_handle_on_edge = T.near(s.r, 1.44, 1e-6) && T.near(hr.p.x, -2) && T.near(hr.p.z, ZS * V(2 / XS, 1.44) + Z0 + 0.12, 1e-6);
        T.step(130); o.must_choose_a_side = T.near(Math.abs(s.x), 1.2, 0.03);
        T.dragTo(ball, new V3(-0.3, 0, 0)); T.step(70); o.left_of_ridge_goes_left = T.near(s.x, -1.2, 0.03);
        T.dragTo(ball, new V3(0.3, 0, 0)); T.step(70); o.right_of_ridge_goes_right = T.near(s.x, 1.2, 0.03);
        setR(-0.8); T.step(100); o.valleys_merge_again = Math.abs(s.x) < 0.02; setR(9); o.r_stops_at_the_end = T.near(s.r, rOf(-2), 1e-9) && T.near(rOf(-2), 2, 1e-12) && T.near(hr.p.y, -2);
        return o;
      },
    };
  },
};
