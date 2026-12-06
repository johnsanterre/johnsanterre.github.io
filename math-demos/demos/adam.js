// Adam: a ravine 80 times steeper across (x) than along (y), walked with noisy slopes. White takes plain steps, one
// step size times the slope, so it bounces across the walls and creeps along the floor. Pink is Adam: it divides
// each coordinate's step by that coordinate's recent slope size, so both coordinates move at about the same pace.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.1, LIM = 1.95, A = 0.05, B = 4, STEPS = 150, ETA = 0.4, ALPHA = 0.15, B1 = 0.9, B2 = 0.999, EPS = 1e-8, NOISE = [0.15, 0.4, 0], NAMES = ['some', 'more', 'none'], START = [1.2, -1.7], Hs = 0.18;
export const f = (x, y) => 0.5 * (B * x * x + A * y * y);
export const grad = (x, y) => [B * x, A * y];
const H = (x, y) => Hs * f(x, y), cl = v => Math.max(-LIM, Math.min(LIM, v));
// Both walks from one start with the same noisy slopes. The noise in each coordinate is in proportion to the square
// root of its steepness, as it is when the slope comes from a small batch of data. scale multiplies the whole loss.
export function run(x0, y0, sigma, seed, scale = 1) {
  const r = rng(seed), g = () => (r() + r() + r() + r() - 2) * 1.73, noise = []; for (let i = 0; i < STEPS; i++) noise.push([sigma * Math.sqrt(B) * g(), sigma * Math.sqrt(A) * g()]);
  const slope = (x, y, i) => grad(x, y).map((q, j) => scale * (q + noise[i][j])), plain = [[x0, y0]], adam = [[x0, y0]], size = [[0, 0]]; let x = x0, y = y0, m = [0, 0], v = [0, 0];
  for (let i = 0; i < STEPS; i++) { const s = slope(x, y, i); x -= ETA * s[0]; y -= ETA * s[1]; plain.push([x, y]); }
  x = x0; y = y0;
  for (let i = 0; i < STEPS; i++) { const s = slope(x, y, i), t = i + 1; m = m.map((q, j) => B1 * q + (1 - B1) * s[j]); v = v.map((q, j) => B2 * q + (1 - B2) * s[j] * s[j]);
    const rms = v.map(q => Math.sqrt(q / (1 - B2 ** t))); x -= ALPHA * (m[0] / (1 - B1 ** t)) / (rms[0] + EPS); y -= ALPHA * (m[1] / (1 - B1 ** t)) / (rms[1] + EPS); adam.push([x, y]); size.push(rms); }
  return { plain, adam, noise, size };
}
export default {
  id: 'adam', group: 'ML: training', title: 'Adam', blurb: 'A step size of its own for every coordinate.',
  create(k) {
    k.surface(H, { n: 44, opacity: 0.8 });
    const onSurface = v => { v.x = cl(v.x); v.y = cl(v.y); v.z = H(v.x, v.y) + R; return v; }, s = { ni: 0, seed: 1, t: 0, step: 0, run: null, fp: [], fa: [] }, w = new V3();
    const start = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: 0.13, constrain: onSurface, onRelease: () => go() });
    const bp = k.ball(C.white, R), ba = k.ball(C.pink, R), tp = k.dyn(STEPS + 1, C.white, 0.8, true), ta = k.dyn(STEPS + 1, C.pink, 0.95, true);
    const put = (d, pts, n) => { for (let i = 0; i < n; i++) { const x = cl(pts[i][0]), y = cl(pts[i][1]); d.put(i, w.set(x, y, H(x, y) + 0.02)); } d.flush(n); }, sit = (b, p) => { const x = cl(p[0]), y = cl(p[1]); b.position.set(x, y, H(x, y) + R); };
    const tail = (a, n) => { let t = 0, c = 0; for (let i = Math.max(0, n - 19); i <= Math.min(n, a.length - 1); i++) { t += a[i]; c++; } return t / c; };   // mean loss over the last 20 steps
    function go() { s.run = run(start.p.x, start.p.y, NOISE[s.ni], s.seed); s.fp = s.run.plain.map(p => f(p[0], p[1])); s.fa = s.run.adam.map(p => f(p[0], p[1])); s.t = 0; s.step = 0; k.dirty(); }
    go();
    return {
      hint: 'Set the yellow ball anywhere on the ravine and let go. White takes plain steps; pink is Adam.',
      buttons: [{ label: () => 'Noise: ' + NAMES[(s.ni + 1) % 3], act: () => { s.ni = (s.ni + 1) % 3; go(); } }, { label: () => 'New noise', act: () => { s.seed++; go(); } }],
      s, start,
      chart: () => ({ title: 'Loss at each step', xlabel: 'Step', ylabel: 'Loss, on a log scale', log: true, floor: 1e-4, ymax: 10, xmax: STEPS,
        series: [{ name: 'Plain steps', color: '#e8eaee', ys: s.fp, n: s.step + 1 }, { name: 'Adam', color: css(C.pink), ys: s.fa, n: s.step + 1 }] }),
      update(dt) {
        if (start.held) { s.t = 0; s.step = 0; s.fp = s.fa = [f(start.p.x, start.p.y)]; tp.flush(0); ta.flush(0); bp.position.copy(start.p); ba.position.copy(start.p); k.dirty(); return; }
        s.t = Math.min(STEPS, s.t + dt * 20); const n = Math.floor(s.t) + 1; put(tp, s.run.plain, n); put(ta, s.run.adam, n); sit(bp, s.run.plain[n - 1]); sit(ba, s.run.adam[n - 1]); s.step = n - 1; k.dirty();
      },
      draw(x) {
        const n = s.step, held = start.held || s.fp.length < 2, P = s.run.plain, Ad = s.run.adam, last = (pts, j) => held || !n ? '·' : fmt(Math.abs(pts[n][j] - pts[n - 1][j]), 3), sm = v => { if (v >= 0.001 || v === 0) return fmt(v, 3); const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(1) + ' × 10⁻' + String(-e).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''); };
        const row = (label, a, b, y) => { x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(a, 430, y); x.fillStyle = css(C.pink); x.fillText(b, 600, y); };
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('Plain', 430, 128); x.fillStyle = css(C.pink); x.fillText('Adam', 600, 128); x.fillStyle = '#9aa3b2'; x.fillText('Step ' + n + ' of ' + STEPS + ', noise: ' + NAMES[s.ni], 44, 128);
        const lp = tail(s.fp, n), la = tail(s.fa, n); row('Loss, last 20 steps', sm(lp), sm(la), 180); row('Step along the floor', last(P, 1), last(Ad, 1), 230); row('Step across the walls', last(P, 0), last(Ad, 0), 280);
        x.font = '30px ' + SERIF; x.fillStyle = css(C.pink); const z = held ? null : s.run.size[n]; x.fillText('Recent slope size: along ' + (z && n ? fmt(z[1], 3) : '·') + ', across ' + (z && n ? fmt(z[0], 2) : '·'), 44, 330);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A plain step is ' + ETA + ' times the slope. Past ' + 2 / B + ' it would', 'fly off the steep walls, yet along the flat floor that', 'is a crawl. Adam divides each coordinate’s step', 'by that coordinate’s recent slope size, so both move', 'about ' + ALPHA + ' a step at first, however steep or flat.'].forEach((l, i) => x.fillText(l, 44, 392 + 37 * i));
        const done = !held && n === STEPS, r = lp / la; x.fillStyle = !done ? '#9aa3b2' : r > 1 ? css(C.green) : css(C.yellow);
        x.fillText(!done ? 'Adam may overshoot and swing back before it settles.' : r >= 2 ? 'Adam ends with a loss ' + fmt(r, 0) + ' times lower.' : r > 1 ? 'Adam ends a little lower.' : 'Here plain steps end lower: little floor to cover.', 44, 584);
      },
      reset() { s.ni = 0; s.seed = 1; onSurface(start.p.set(START[0], START[1], 0)); go(); },
      test(T) {
        const o = {}, clean = run(START[0], START[1], 0, 1), close = (p, q, e) => Math.abs(p[0] - q[0]) < e && Math.abs(p[1] - q[1]) < e; T.step();
        o.first_adam_step_is_its_step_size = T.near(clean.adam[1][0], START[0] - ALPHA, 1e-6) && T.near(clean.adam[1][1], START[1] + ALPHA, 1e-6) && T.near(clean.plain[1][0], START[0] * (1 - ETA * B), 1e-12) && T.near(clean.plain[1][1], START[1] * (1 - ETA * A), 1e-12);
        o.plain_closed_form = T.near(clean.plain[STEPS][1], START[1] * (1 - ETA * A) ** STEPS, 1e-9) && T.near(clean.plain[40][0], START[0] * (1 - ETA * B) ** 40, 1e-9);
        const big = run(START[0], START[1], 0.15, 3, 100), one = run(START[0], START[1], 0.15, 3); o.adam_ignores_the_scale_of_the_loss = one.adam.every((p, i) => close(p, big.adam[i], 1e-6)) && !close(one.plain[3], big.plain[3], 1);
        let x = 0.8, y = -0.6, m = [0, 0], v = [0, 0], same = true; const chk = run(0.8, -0.6, 0.4, 7);   // Adam's rule written out again, step by step
        for (let t = 1; t <= 12; t++) { const gx = B * x + chk.noise[t - 1][0], gy = A * y + chk.noise[t - 1][1]; m = [0.9 * m[0] + 0.1 * gx, 0.9 * m[1] + 0.1 * gy]; v = [0.999 * v[0] + 0.001 * gx * gx, 0.999 * v[1] + 0.001 * gy * gy];
          x -= ALPHA * (m[0] / (1 - 0.9 ** t)) / (Math.sqrt(v[0] / (1 - 0.999 ** t)) + EPS); y -= ALPHA * (m[1] / (1 - 0.9 ** t)) / (Math.sqrt(v[1] / (1 - 0.999 ** t)) + EPS); if (!close([x, y], chk.adam[t], 1e-12)) same = false; }
        o.adam_rule_step_by_step = same && T.near(chk.size[12][0], Math.sqrt(v[0] / (1 - 0.999 ** 12)), 1e-12);
        let sx = 0, sy = 0, mx = 0, cnt = 0; for (let seed = 1; seed <= 40; seed++) for (const q of run(0, 0, 1, seed).noise) { sx += q[0] * q[0]; sy += q[1] * q[1]; mx += q[0]; cnt++; } o.noise_sizes = T.near(Math.sqrt(sx / cnt), Math.sqrt(B), 0.08) && T.near(Math.sqrt(sy / cnt), Math.sqrt(A), 0.01) && Math.abs(mx / cnt) < 0.08;
        const mean = (a, from) => a.slice(from).reduce((p, q) => p + q, 0) / (a.length - from); o.adam_ends_lower = s.fa.length === STEPS + 1 && mean(s.fa, 100) < mean(s.fp, 100) / 3 && T.near(tail(s.fa, STEPS), mean(s.fa, STEPS - 19), 1e-12) && tail(s.fa, STEPS) < tail(s.fp, STEPS) / 3 && T.near(tail(s.fp, 3), (s.fp[0] + s.fp[1] + s.fp[2] + s.fp[3]) / 4, 1e-12) && clean.adam.slice(100).every((p, i) => f(...p) < f(...clean.plain[100 + i]));
        T.step(12); const n = s.step; o.walk_plays = n >= 4 && n <= 6 && T.near(bp.position.x, cl(s.run.plain[n][0]), 1e-6) && T.near(ba.position.z, H(cl(s.run.adam[n][0]), cl(s.run.adam[n][1])) + R, 1e-6);
        T.dragTo(start, new V3(-9, 1.5, 3), false); o.on_the_ravine = T.near(start.p.x, -LIM) && T.near(start.p.z, H(-LIM, 1.5) + R) && s.step === 0; T.release(); T.step(3); o.restarts = s.step <= 3 && s.fp.length === STEPS + 1 && T.near(s.run.plain[0][1], 1.5);
        T.press(0); T.press(0); const quiet = s.run.adam[STEPS].slice(); T.press(1); o.no_noise_no_change = NOISE[s.ni] === 0 && s.seed === 2 && close(quiet, s.run.adam[STEPS], 1e-15) && s.run.noise.every(q => q[0] === 0 && q[1] === 0);
        T.press(0); const a1 = s.run.adam[STEPS].slice(); T.press(1); o.new_noise_new_path = NOISE[s.ni] === 0.15 && !close(a1, s.run.adam[STEPS], 1e-9);
        return o;
      },
    };
  },
};
