// Slope field: the equation y′ = f(x, y) fixes a slope at every point, drawn as a short stroke on the wall. The solution
// through the yellow ball threads the strokes. Euler's method follows one stroke for a whole step, so it drifts off.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, HS = [0.5, 0.25, 0.1], START = [-1.5, 1.5], DX = 0.02, G = 17, WY = -1, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Each equation with its solution through (x0, y0) written out, and the straight-line solution nearest a point.
export const FIELDS = [
  { name: 'y′ = x − y', f: (x, y) => x - y, exact: (x0, y0, x) => x - 1 + (y0 - x0 + 1) * Math.exp(x0 - x), straight: x => x - 1 },
  { name: 'y′ = y − y³', f: (x, y) => y - y * y * y, exact: (x0, y0, x) => y0 / Math.sqrt(y0 * y0 + (1 - y0 * y0) * Math.exp(2 * (x0 - x))), straight: (x, y) => Math.round(clamp(y, -1, 1)) },
];
export function euler(f, x0, y0, h, n) { const ys = [y0]; for (let i = 0; i < n; i++) ys.push(ys[i] + h * f(x0 + i * h, ys[i])); return ys; }
export function rk4(f, x, y, h) { const a = f(x, y), b = f(x + h / 2, y + h * a / 2), c = f(x + h / 2, y + h * b / 2), d = f(x + h, y + h * c); return y + h * (a + 2 * b + 2 * c + d) / 6; }
export default {
  id: 'slope-field', group: 'Differential equations', title: 'Slope field', blurb: 'Drop a point and its solution threads the strokes.',
  create(k) {
    const s = { field: 0, hi: 0, n: 0, xEnd: 0, yTrue: 0, yEuler: 0, gap: 0, straight: false, key: '' }, v = new V3();
    k.add(k.segs([-2, WY, 0, 2, WY, 0, 0, WY, -2, 0, WY, 2], 0x9aa3b2, 0.6)); k.add(k.segs([-2, WY, -2, 2, WY, -2, 2, WY, -2, 2, WY, 2, 2, WY, 2, -2, WY, 2, -2, WY, 2, -2, WY, -2], 0x9aa3b2, 0.3));
    k.label('x', '#9aa3b2', { size: 0.7 }).position.set(1.9, WY, -2.25); k.label('y', '#9aa3b2', { size: 0.7 }).position.set(-2.25, WY, 1.9);
    const strokes = k.dyn(2 * G * G, C.blue, 0.8);
    function setField(n) { s.field = n; const f = FIELDS[n].f; let i = 0; for (let a = 0; a < G; a++) for (let b = 0; b < G; b++) { const x = -2 + a / 4, y = -2 + b / 4, m = f(x, y), c = 0.085 / Math.hypot(1, m); strokes.put(i++, v.set(x - c, WY, y - c * m)); strokes.put(i++, v.set(x + c, WY, y + c * m)); } strokes.flush(); }
    // The ball stays on the wall, and it catches on a straight-line solution when it comes close to one.
    const onWall = p => { p.y = WY; p.x = clamp(p.x, -2, 1); const y = FIELDS[s.field].straight(p.x, p.z); if (Math.abs(y - p.z) < 0.06) p.z = y; p.z = clamp(p.z, -2, 2); return p; };
    const ball = k.handle(new V3(START[0], WY, START[1]), C.yellow, { radius: 0.13, constrain: onWall });
    const curve = k.dyn(404, C.green, 1, true), eul = k.dyn(42, C.pink, 1, true), dots = Array.from({ length: 41 }, () => k.ball(C.pink, 0.045)), gapLine = k.dyn(2, 0xffffff, 0.9), endDot = k.ball(C.green, 0.06);
    // The solution from (x, y) in one direction, by small Runge-Kutta steps, until it leaves the wall.
    function trace(f, x, y, dir, out) { for (let i = 0; i < 201; i++) { const h = dir * Math.min(DX, 2 - dir * x); if (Math.abs(h) < 1e-9) break; const y1 = rk4(f, x, y, h); if (Math.abs(y1) > 2) { const e = 2 * Math.sign(y1); out.push(x + h * (e - y) / (y1 - y), e); break; } x += h; y = y1; out.push(x, y); } }
    setField(0);
    return {
      hint: 'Grab the yellow ball and drop it anywhere on the wall. The buttons change the step and the equation.',
      buttons: [{ label: () => 'Step ' + HS[s.hi].toFixed(2), act: () => { s.hi = (s.hi + 1) % HS.length; } }, { label: () => FIELDS[1 - s.field].name, act: () => { setField(1 - s.field); onWall(ball.p); } }],
      s, ball, strokes,
      update() {
        const F = FIELDS[s.field], h = HS[s.hi], x0 = ball.p.x, y0 = ball.p.z, key = [s.field, h, x0, y0].join(); if (key === s.key) return; s.key = key;
        const back = [], fwd = []; trace(F.f, x0, y0, -1, back); trace(F.f, x0, y0, 1, fwd); let n = 0;
        for (let i = back.length - 2; i >= 0; i -= 2) curve.put(n++, v.set(back[i], WY, back[i + 1])); curve.put(n++, v.set(x0, WY, y0)); for (let i = 0; i < fwd.length; i += 2) curve.put(n++, v.set(fwd[i], WY, fwd[i + 1])); curve.flush(n);
        s.n = Math.floor((2 - x0) / h + 1e-9); s.xEnd = x0 + s.n * h; const ys = euler(F.f, x0, y0, h, s.n);
        ys.forEach((y, i) => { eul.put(i, v.set(x0 + i * h, WY - 0.01, y)); if (i) dots[i].position.copy(v); }); eul.flush(s.n + 1); dots.forEach((d, i) => { d.visible = i > 0 && i <= s.n; });
        s.yTrue = F.exact(x0, y0, s.xEnd); s.yEuler = ys[s.n]; s.gap = s.yEuler - s.yTrue; s.straight = F.straight(x0, y0) === y0;
        endDot.position.set(s.xEnd, WY, s.yTrue); gapLine.put(0, endDot.position); gapLine.put(1, v.set(s.xEnd, WY, s.yEuler)); gapLine.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 440, y); }, at = ' at x = ' + fmt(s.xEnd);
        row('Equation', FIELDS[s.field].name, 150, css(C.blue)); row('Step size', HS[s.hi].toFixed(2) + '   (' + s.n + ' steps)', 202);
        row('True y' + at, fmt(s.yTrue, 3), 254, css(C.green)); row('Euler y' + at, fmt(s.yEuler, 3), 306, css(C.pink)); row('Gap', fmt(s.gap, 3), 358);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = s.straight ? ['This start lies on a solution that is a straight line.', 'Euler walks in straight lines, so here it makes', 'no error at all.']
          : Math.abs(s.gap) > 1 ? ['Each blue stroke has the slope the equation gives.', 'The green curve follows them. This Euler step is so', 'long that it jumps across the level it should settle', 'on and ends at the wrong one. Try a shorter step.']
          : ['Each blue stroke has the slope the equation gives', 'at that point. The green curve follows the strokes.', 'Euler (pink) follows one stroke for a whole step,', 'so it drifts off. Halve the step and the gap falls', 'to about half.'];
        msg.forEach((l, i) => x.fillText(l, 44, 426 + 38 * i));
      },
      reset() { s.hi = 0; setField(0); ball.p.set(START[0], WY, START[1]); k.dirty(); },
      test(T) {
        const o = {}, F = FIELDS[0], e0 = START[1] - START[0] + 1, fine = (f, x, y, x1) => { const m = 4000, h = (x1 - x) / m; for (let i = 0; i < m; i++) { y = rk4(f, x, y, h); x += h; } return y; };
        const closed = (h, n) => START[0] + n * h - 1 + (1 - h) ** n * e0;          // Euler on y′ = x − y, summed by hand
        T.step(); o.true_value = s.n === 7 && T.near(s.xEnd, 2) && T.near(s.yTrue, fine(F.f, START[0], START[1], 2), 1e-9); o.euler_value = T.near(s.yEuler, closed(0.5, 7), 1e-12);
        const m = F.f(-1, 0.5), a = strokes.arr, q = 2 * (4 * G + 10) * 3; o.stroke_slope = T.near((a[q + 5] - a[q + 2]) / (a[q + 3] - a[q]), m, 1e-4) && T.near((a[q] + a[q + 3]) / 2, -1, 1e-6) && T.near((a[q + 2] + a[q + 5]) / 2, 0.5, 1e-6);
        const g = [s.gap]; T.press(0); g.push(s.gap); o.euler_quarter_step = s.n === 14 && T.near(s.yEuler, closed(0.25, 14), 1e-12); T.press(0); g.push(s.gap);
        o.gap_falls_with_step = Math.abs(g[2]) < Math.abs(g[1]) && Math.abs(g[1]) < Math.abs(g[0]) && g[1] / g[0] > 0.4 && g[1] / g[0] < 0.65 && T.near(g[2], closed(0.1, 35) - fine(F.f, START[0], START[1], 2), 1e-9);
        T.dragTo(ball, new V3(-1, 0.7, -1.97)); T.step(); o.on_wall = ball.p.y === WY; o.straight_solution = s.straight && ball.p.z === -2 && Math.abs(s.gap) < 1e-12 && T.near(s.yTrue, s.xEnd - 1, 1e-12);
        T.press(1); T.press(0); T.dragTo(ball, new V3(-2, 0, 2)); T.step(); const B = FIELDS[1];
        o.second_equation = s.field === 1 && HS[s.hi] === 0.5 && T.near(s.yTrue, fine(B.f, -2, 2, 2), 1e-9) && s.yTrue > 0.99;
        o.long_step_wrong_level = s.yEuler === -1 && s.gap < -1.9; T.dragTo(ball, new V3(0, 0, 0.97)); T.step(); o.level_solution = s.straight && ball.p.z === 1 && s.gap === 0;
        T.dragTo(ball, new V3(5, 0, 5)); o.kept_on_wall = ball.p.x === 1 && ball.p.z === 2;
        return o;
      },
    };
  },
};
