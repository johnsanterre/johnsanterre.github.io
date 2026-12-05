// Momentum: in a long narrow valley, plain gradient descent creeps along the floor of the valley. A ball with
// momentum keeps part of its last step, so it builds speed along the valley and reaches the bottom sooner.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.1, LIM = 1.95, A = 0.1, B = 2.0, ANG = 0.5, ETA = 0.45, BETAS = [0.3, 0.7, 0.9], MAX = 150, TOL = 1e-3, START = [-1.7, 1.2];
const cs = Math.cos(ANG), sn = Math.sin(ANG);
export const f = (x, y) => { const u = x * cs + y * sn, v = -x * sn + y * cs; return 0.5 * (A * u * u + B * v * v); };
export const grad = (x, y) => { const u = x * cs + y * sn, v = -x * sn + y * cs, gu = A * u, gv = B * v; return [gu * cs - gv * sn, gu * sn + gv * cs]; };
const Hs = 0.22, H = (x, y) => Math.min(2.4, Hs * f(x, y));
// Both paths from one start: plain steps, and heavy-ball steps that add beta times the previous step.
export function paths(x0, y0, beta) {
  const run = mom => { const out = [[x0, y0]]; let x = x0, y = y0, vx = 0, vy = 0, done = -1; for (let i = 0; i < MAX; i++) { const [gx, gy] = grad(x, y); vx = mom * vx - ETA * gx; vy = mom * vy - ETA * gy; x += vx; y += vy; out.push([x, y]); if (done < 0 && f(x, y) < TOL) done = i + 1; } return { out, done }; };
  return { plain: run(0), heavy: run(beta) };
}
export default {
  id: 'momentum', group: 'ML: training', title: 'Momentum', blurb: 'Two balls race down a valley; one keeps its speed.',
  create(k) {
    k.surface(H, { n: 44, opacity: 0.8 });
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = H(v.x, v.y) + R; return v; };
    const s = { bi: 1, t: 0, run: null, playing: false, step: 0 };
    const start = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: 0.13, constrain: onSurface, onRelease: () => go() });
    const bp = k.ball(C.white, R), bh = k.ball(C.pink, R), tp = k.dyn(MAX + 1, C.white, 0.8, true), th = k.dyn(MAX + 1, C.pink, 0.95, true);
    const put = (d, pts, n) => { for (let i = 0; i < n; i++) d.put(i, new V3(pts[i][0], pts[i][1], H(pts[i][0], pts[i][1]) + 0.02)); d.flush(n); };
    const heights = r => r.out.map(p => f(p[0], p[1]));
    function go() { s.run = paths(start.p.x, start.p.y, BETAS[s.bi]); s.fp = heights(s.run.plain); s.fh = heights(s.run.heavy); s.t = 0; s.step = 0; s.playing = true; k.dirty(); }
    go();
    return {
      hint: 'Set the yellow ball on the valley side and let go. White takes plain steps; pink keeps momentum.',
      buttons: [{ label: () => 'Momentum ' + BETAS[(s.bi + 1) % BETAS.length], act: () => { s.bi = (s.bi + 1) % BETAS.length; go(); } }, { label: () => 'Race again', act: () => go() }],
      s, start,
      chart: () => ({ title: 'Height at each step', xlabel: 'Step', ylabel: 'Height, on a log scale', log: true, floor: 1e-4, ymax: 10, xmax: MAX,
        series: [{ name: 'Plain', color: '#e8eaee', ys: s.fp, n: s.step + 1 }, { name: 'Momentum ' + BETAS[s.bi], color: css(C.pink), ys: s.fh, n: s.step + 1 }],
        lines: [{ y: TOL, color: css(C.green), name: 'The bottom' }] }),
      update(dt) {
        if (start.held) { s.playing = false; s.t = 0; s.step = 0; s.fp = s.fh = [f(start.p.x, start.p.y)]; tp.flush(0); th.flush(0); bp.position.copy(start.p); bh.position.copy(start.p); return; }
        if (!s.run) return; if (s.playing) { s.t = Math.min(MAX, s.t + dt * 30); if (s.t >= MAX) s.playing = false; }
        const n = Math.floor(s.t) + 1, a = s.run.plain.out[n - 1], b = s.run.heavy.out[n - 1];
        put(tp, s.run.plain.out, n); put(th, s.run.heavy.out, n);
        bp.position.set(a[0], a[1], H(a[0], a[1]) + R); bh.position.set(b[0], b[1], H(b[0], b[1]) + R); s.step = n - 1; k.dirty();
      },
      draw(x) {
        if (!s.run) return; const n = s.step || 0, a = s.run.plain.out[n], b = s.run.heavy.out[n];
        const row = (label, v1, v2, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillStyle = '#e8eaee'; x.fillText(v1, 420, y); x.fillStyle = css(C.pink); x.fillText(v2, 590, y); };
        x.font = '30px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('Plain', 420, 132); x.fillStyle = css(C.pink); x.fillText('β = ' + BETAS[s.bi], 590, 132);
        row('Step', String(n), String(n), 190); row('Height', fmt(f(a[0], a[1]), 3), fmt(f(b[0], b[1]), 3), 246);
        row('Steps to the bottom', s.run.plain.done > 0 ? String(s.run.plain.done) : 'over ' + MAX, s.run.heavy.done > 0 ? String(s.run.heavy.done) : 'over ' + MAX, 302);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The valley is twenty times steeper across than along.', 'A step size safe for the steep walls is tiny along', 'the floor, so plain descent creeps. Momentum adds up', 'the small steps and gains speed. Too much momentum', '(0.9) overshoots and swings back and forth.'].forEach((l, i) => x.fillText(l, 44, 400 + 38 * i));
      },
      reset() { s.bi = 1; onSurface(start.p.set(START[0], START[1], 0)); go(); },
      test(T) {
        const o = {}; T.step(); o.momentum_faster = s.run.heavy.done > 0 && s.run.plain.done > s.run.heavy.done * 2;
        T.step(500); o.race_ends = s.step === MAX && !s.playing;
        o.curves = s.fp.length === MAX + 1 && s.fh.length === MAX + 1 && s.fh.findIndex(v => v < TOL) === s.run.heavy.done && s.fp.findIndex(v => v < TOL) === s.run.plain.done;
        const g = grad(0.3, -0.4), e = 1e-6; o.gradient = T.near(g[0], (f(0.3 + e, -0.4) - f(0.3 - e, -0.4)) / (2 * e), 1e-6) && T.near(g[1], (f(0.3, -0.4 + e) - f(0.3, -0.4 - e)) / (2 * e), 1e-6);
        T.dragTo(start, new V3(1.5, 1.5, 0)); o.restart = s.playing && s.step <= 1; T.press(0); o.next_beta = BETAS[s.bi] === 0.9 && s.playing; const p9 = paths(START[0], START[1], 0.9); o.too_much_overshoots = p9.heavy.done > p9.plain.done;
        return o;
      },
    };
  },
};
