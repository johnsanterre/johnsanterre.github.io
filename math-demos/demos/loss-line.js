// Loss surface of a line: every slope and intercept of a line is a point on the floor, and the height there is the
// line's mean squared error on six data points. The chart on the back wall shows the line the ball stands for.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.11, WY = 2.4, Z0 = 1.3, ZS = 0.5, HS = 0.12, LIM = 1.95;
export const X = [-1.6, -1.0, -0.35, 0.3, 0.95, 1.6], Y = [-0.62, -0.05, 0.08, 0.5, 0.72, 1.32];
export const mse = (w, b) => X.reduce((a, x, i) => a + (w * x + b - Y[i]) ** 2, 0) / X.length;
export function best() { const n = X.length, mx = X.reduce((a, b) => a + b) / n, my = Y.reduce((a, b) => a + b) / n; let sxy = 0, sxx = 0; X.forEach((x, i) => { sxy += (x - mx) * (Y[i] - my); sxx += (x - mx) ** 2; }); const w = sxy / sxx; return { w, b: my - w * mx }; }
const H = (w, b) => Math.min(2.6, HS * mse(w, b));
export default {
  id: 'loss-line', group: 'ML: training', title: 'Loss surface of a line', blurb: 'Every possible line is a point; its error is the height.',
  create(k) {
    const surf = k.surface(H, { n: 44, opacity: 0.85 }), B = best();
    k.ball(C.green, 0.06).position.set(B.w, B.b, H(B.w, B.b) + 0.02);
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = H(v.x, v.y) + R; return v; };
    const ball = k.handle(onSurface(new V3(-0.8, 1.2, 0)), C.yellow, { radius: R, solid: true, constrain: onSurface });
    const frame = []; frame.push(-2, WY, Z0, 2, WY, Z0, 0, WY, Z0 - 1.1, 0, WY, Z0 + 1.1); k.add(k.segs(frame, 0x9aa3b2, 0.5));
    X.forEach((x, i) => k.ball(C.blue, 0.07).position.set(x, WY, Z0 + ZS * Y[i]));
    const line = k.dyn(2, C.yellow, 1), res = k.dyn(2 * X.length, C.pink, 0.9), s = { w: 0, b: 0, loss: 0 };
    const trail = [], TRAIL = 200; let lw = 0, lb = 0;   // the error at every 0.03 the ball has moved, latest last
    return {
      hint: 'Slide the yellow ball over the surface. The green dot marks the lowest point.',
      buttons: [{ label: () => 'Jump to the best', act: () => { onSurface(ball.p.set(B.w, B.b, 0)); } }],
      s, ball, B, trail,
      chart: () => ({ title: 'Error along the ball’s path', xlabel: 'Distance moved, latest on the right', ylabel: 'Mean squared error', xticks: [], xmax: Math.max(40, trail.length - 1), ymaxMin: 1,
        series: [{ name: 'This line', color: css(C.yellow), ys: trail }], lines: [{ y: mse(B.w, B.b), color: css(C.green), name: 'Lowest possible' }] }),
      update() {
        s.w = ball.p.x; s.b = ball.p.y; s.loss = mse(s.w, s.b);
        if (!trail.length || Math.hypot(s.w - lw, s.b - lb) > 0.03) { trail.push(s.loss); lw = s.w; lb = s.b; if (trail.length > TRAIL) trail.shift(); } else trail[trail.length - 1] = s.loss;
        const yAt = x => Math.max(-2.2, Math.min(2.2, s.w * x + s.b));
        line.put(0, new V3(-2, WY - 0.01, Z0 + ZS * yAt(-2))); line.put(1, new V3(2, WY - 0.01, Z0 + ZS * yAt(2))); line.flush(2);
        X.forEach((x, i) => { res.put(2 * i, new V3(x, WY - 0.02, Z0 + ZS * Y[i])); res.put(2 * i + 1, new V3(x, WY - 0.02, Z0 + ZS * (s.w * x + s.b))); }); res.flush(2 * X.length);
        k.dirty();
      },
      draw(x) {
        x.font = '40px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('y = ' + fmt(s.w) + ' x + ' + fmt(s.b), 44, 140);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 480, y); };
        row('Mean squared error', fmt(s.loss, 3), 214, css(C.pink)); row('Lowest possible', fmt(mse(B.w, B.b), 3), 270, css(C.green)); row('Best slope, intercept', fmt(B.w) + ', ' + fmt(B.b), 326);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The pink lines on the wall are the misses. The error', 'is the average of their squares, so the surface is a', 'bowl with one lowest point: the least squares line.', 'Training a model walks down a surface like this.'].forEach((l, i) => x.fillText(l, 44, 410 + 38 * i));
      },
      reset() { onSurface(ball.p.set(-0.8, 1.2, 0)); trail.length = 0; k.dirty(); },
      test(T) {
        const o = {}; T.press(0); T.step(); o.jump_is_lowest = T.near(s.loss, mse(B.w, B.b), 1e-9) && mse(B.w + 0.01, B.b) > s.loss && mse(B.w, B.b - 0.01) > s.loss;
        T.dragTo(ball, new V3(0, 0, 3)); T.step(); o.zero_line = T.near(s.loss, Y.reduce((a, y) => a + y * y, 0) / Y.length, 1e-9) && T.near(ball.p.z, H(0, 0) + R);
        o.slope_positive = B.w > 0.4 && B.w < 0.7;
        o.trail = trail.length === 3 && T.near(trail[1], mse(B.w, B.b), 1e-9) && trail[2] === s.loss; T.step(5); o.trail_waits = trail.length === 3;
        return o;
      },
    };
  },
};
