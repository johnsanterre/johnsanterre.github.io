// Predator and prey (Lotka-Volterra): prey x′ = x − xy, predators y′ = xy − y. The quantity V = x − ln x + y − ln y
// never changes, so on the bowl whose height is V the two populations circle at one level, round and round for ever.
import { THREE, C, css, fmt, contour, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RIM = 0.8, HS = 0.6, R = 0.1, N = 160, DTC = 0.1, SPEED = 1.5, M = 240, START = [1.8, 1], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const U = sx => 0.2 + 0.75 * (sx + 2), SX = u => (u - 0.2) / 0.75 - 2, height = (x, y) => HS * (kept(x, y) - 2);     // populations 0.2 to 3.2 across the floor
export const deriv = (x, y) => [x * (1 - y), y * (x - 1)];
export const kept = (x, y) => x - Math.log(x) + y - Math.log(y);      // smallest, 2, at the rest point (1, 1)
export function step(x, y, h) {                                       // one Runge-Kutta step
  const [a1, b1] = deriv(x, y), [a2, b2] = deriv(x + h * a1 / 2, y + h * b1 / 2), [a3, b3] = deriv(x + h * a2 / 2, y + h * b2 / 2), [a4, b4] = deriv(x + h * a3, y + h * b3);
  return [x + h * (a1 + 2 * a2 + 2 * a3 + a4) / 6, y + h * (b1 + 2 * b2 + 2 * b3 + b4) / 6];
}
// Time for one trip round the loop through (x, y): run until the direction seen from the rest point has turned once.
export function period(x, y, h = 0.005) {
  if (Math.hypot(x - 1, y - 1) < 1e-6) return 2 * Math.PI;
  for (let i = 1, turn = 0; i < 20000; i++) { const [a, b] = step(x, y, h), d = Math.atan2((x - 1) * (b - 1) - (y - 1) * (a - 1), (x - 1) * (a - 1) + (y - 1) * (b - 1)); if (turn + d >= 2 * Math.PI) return (i - 1 + (2 * Math.PI - turn) / d) * h; turn += d; x = a; y = b; }
  return 2 * Math.PI;
}
export default {
  id: 'predator-prey', group: 'Differential equations', title: 'Predator and prey', blurb: 'Two populations chase each other round a loop.',
  create(k) {
    const s = { x: START[0], y: START[1], t: 0, P: 0, V: 0, key: '' }, v = new V3();
    k.surface((a, b) => Math.min(1.9, height(U(a), U(b))), { n: 40, opacity: 0.55 });
    const rim = contour((a, b) => kept(U(a), U(b)) - 2 - RIM, 2, 48), rp = []; for (let i = 0; i < rim.length; i += 4) rp.push(rim[i], rim[i + 1], HS * RIM + 0.012, rim[i + 2], rim[i + 3], HS * RIM + 0.012);
    k.add(k.segs(rp, 0xffffff, 0.45)); k.ball(C.white, 0.05).position.set(SX(1), SX(1), 0.03);
    k.label('prey', css(C.green), { size: 0.7, upright: true }).position.set(0.6, -2.3, 0.25); k.label('predators', css(C.red), { size: 0.7, wide: 2, upright: true }).position.set(-1.9, 1.7, 1.25);
    // the ball stays on the bowl, and inside the white rim, the largest loop that fits on the floor
    const onBowl = p => { let a = clamp(U(p.x), 0.2, 3.2), b = clamp(U(p.y), 0.2, 3.2); if (kept(a, b) - 2 > RIM) { let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (kept(1 + m * (a - 1), 1 + m * (b - 1)) - 2 > RIM) hi = m; else lo = m; } a = 1 + lo * (a - 1); b = 1 + lo * (b - 1); } return p.set(SX(a), SX(b), height(a, b) + R); };
    const ball = k.handle(onBowl(new V3(SX(START[0]), SX(START[1]), 0)), C.yellow, { radius: R, solid: true, constrain: onBowl });
    const loop = k.dyn(M + 1, C.yellow, 1, true), xs = new Array(N + 1).fill(1), ys = new Array(N + 1).fill(1);
    function plan() {                                   // the loop through the ball and the two curves of the chart
      s.V = kept(s.x, s.y); s.P = period(s.x, s.y); let x = s.x, y = s.y; for (let i = 0; i <= M; i++) { loop.put(i, v.set(SX(x), SX(y), height(x, y) + 0.015)); [x, y] = step(x, y, s.P / M); } loop.flush();
      x = s.x; y = s.y; for (let i = 0; i <= N; i++) { xs[i] = x; ys[i] = y; for (let j = 0; j < 4; j++) [x, y] = step(x, y, DTC / 4); }
    }
    return {
      hint: 'Grab the yellow ball and drop it anywhere in the bowl. Across is prey, depth is predators.',
      s, ball, xs, ys,
      chart: () => { const mark = Math.round((s.t % s.P) / DTC); return { title: 'Both populations over time', xlabel: 'Time since the drop', ylabel: 'Population', ymin: 0, ymax: 3, yn: 3, xmax: N, xticks: [0, 4, 8, 12, 16].map(t => ({ i: t / DTC, label: String(t) })),
        series: [{ name: 'Prey', color: css(C.green), ys: xs, mark }, { name: 'Predators', color: css(C.red), ys, mark }] }; },
      update(dt) {
        if (ball.held) { s.x = U(ball.p.x); s.y = U(ball.p.y); s.t = 0; const key = s.x + ':' + s.y; if (key !== s.key) { s.key = key; plan(); } }
        else { if (!s.P) plan(); for (let i = 0; i < 2; i++) [s.x, s.y] = step(s.x, s.y, dt * SPEED / 2); s.t += dt * SPEED; ball.p.set(SX(s.x), SX(s.y), height(s.x, s.y) + R); }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col, eq) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, eq ? 300 : 420, y); if (eq) { x.font = 'italic 36px ' + SERIF; x.fillText(eq, 500, y); } };
        row('Prey x', fmt(s.x), 150, css(C.green), 'x′ = x − xy'); row('Predators y', fmt(s.y), 202, css(C.red), 'y′ = xy − y'); row('Kept quantity V', fmt(kept(s.x, s.y), 3), 254, css(C.yellow)); row('Time round the loop', fmt(s.P), 306, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.V - 2 < 1e-6 ? ['At the bottom of the bowl births and deaths balance,', 'and both populations stay where they are. Drop the', 'ball anywhere else and it circles this point.']
          : ['Many prey feed the predators, which multiply and eat', 'the prey down; then the predators starve and the prey', 'recover. The ball stays at one height in the bowl,', 'because V = x − ln x + y − ln y never changes. So its', 'path is a closed loop, and the cycle repeats for ever.']).forEach((l, i) => x.fillText(l, 44, 376 + 38 * i));
      },
      reset() { s.x = START[0]; s.y = START[1]; s.t = 0; s.P = 0; s.key = ''; ball.p.set(SX(s.x), SX(s.y), height(s.x, s.y) + R); k.dirty(); },
      test(T) {
        const o = {}, run = (x, y, t) => { const n = Math.ceil(t / 0.002), h = t / n; for (let i = 0; i < n; i++) [x, y] = step(x, y, h); return [x, y]; }, v0 = kept(...START), z0 = HS * (v0 - 2) + R, d0 = deriv(...START);
        o.starts_with_predators_rising = T.near(d0[0], 0, 1e-12) && T.near(d0[1], 0.8, 1e-12) && T.near(deriv(1, 1)[0], 0) && T.near(deriv(1, 1)[1], 0);
        T.step(120); o.kept_quantity_constant = T.near(kept(s.x, s.y), v0, 1e-7) && T.near(ball.p.z, z0, 1e-6) && T.near(s.t, 122 / 60 * SPEED, 1e-9);
        const P = period(...START), back = run(...START, P), now = run(...START, s.t); o.loop_closes = Math.hypot(back[0] - START[0], back[1] - START[1]) < 1e-4 && T.near(s.P, P, 1e-9) && Math.hypot(now[0] - s.x, now[1] - s.y) < 1e-5;
        o.small_loop_takes_two_pi = T.near(period(1.02, 1), 2 * Math.PI, 1e-3) && P > 2 * Math.PI + 0.05;
        let ax = 0, ay = 0, [x, y] = START; const m = 4000; for (let i = 0; i < m; i++) { ax += x; ay += y; [x, y] = step(x, y, P / m); } o.averages_are_the_rest_point = T.near(ax / m, 1, 1e-4) && T.near(ay / m, 1, 1e-4);
        const far = run(...START, 3); o.chart_follows_the_equations = T.near(xs[30], far[0], 1e-6) && T.near(ys[30], far[1], 1e-6) && xs[0] === START[0];
        const p2 = period(1.01, 1), q = run(1.01, 1, p2 / 4); o.predators_peak_a_quarter_loop_later = Math.abs(q[0] - 1) < 5e-4 && q[1] > 1.0099;
        T.dragTo(ball, new V3(SX(1), SX(1), 3)); T.step(40); o.rest_point_stays = Math.hypot(s.x - 1, s.y - 1) < 1e-9 && T.near(ball.p.z, R, 1e-9);
        T.dragTo(ball, new V3(2, 2, 0), false); o.kept_inside_the_rim = T.near(kept(s.x, s.y) - 2, RIM, 1e-6) && T.near(ball.p.z, HS * RIM + R, 1e-6) && s.t === 0;
        T.release(); T.step(30); o.runs_after_release = T.near(s.t, 0.75, 1e-9) && T.near(kept(s.x, s.y) - 2, RIM, 1e-6) && s.P > P;
        return o;
      },
    };
  },
};
