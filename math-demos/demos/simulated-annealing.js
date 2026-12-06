// Simulated annealing: a walker tries a random step. A step down is always taken; a step up by h is taken with
// chance e^(-h/T). While the temperature T is high the walker climbs out of shallow dips, and as it cools it settles.
// At temperature zero it never climbs, so it stays in the dip it started in.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DROP = 0.9, R = 0.09, LIM = 1.95, N = 600, STEP = 0.3, TMAX = 0.5, COOL = Math.pow(0.02, 1 / N), RY = -2.5, RATE = 120, START = [-1.1, -1.0];
const DIPS = [[-1.1, -1.0, 0.4, 0.3], [1.0, 0.8, 1.2, 0.7], [1.2, -1.1, 0.55, 0.3], [-0.9, 1.2, 0.6, 0.3]];   // each dip: x, y, depth, width
export const f = (x, y) => DIPS.reduce((a, d) => a - d[2] * Math.exp(-((x - d[0]) ** 2 + (y - d[1]) ** 2) / d[3]), 0.1 * (x * x + y * y) + 1.25);
// The floor of a dip: many small steps downhill from near it, using differences of the height for the slope.
const settle = (x, y) => { for (let i = 0; i < 3000; i++) { const e = 1e-5, gx = (f(x + e, y) - f(x - e, y)) / (2 * e), gy = (f(x, y + e) - f(x, y - e)) / (2 * e); x -= 0.05 * gx; y -= 0.05 * gy; } return f(x, y); };
export const DEEP = settle(1.0, 0.8), SHALLOW = settle(-1.1, -1.0);
// The acceptance rule, with u a random number between 0 and 1.
export const accept = (rise, T, u) => rise <= 0 || (T > 0 && u < Math.exp(-rise / T));
// One whole run: the place, height, best height so far, temperature and number of climbs after every step.
export function anneal(x, y, T0, seed, n = N) {
  const r = rng(seed), xs = [[x, y]], hs = [f(x, y)], best = [hs[0]], at = [0], Ts = [T0], ups = [0]; let T = T0;
  for (let i = 0; i < n; i++) {
    const nx = x + (2 * r() - 1) * STEP, ny = y + (2 * r() - 1) * STEP, u = r(), rise = f(nx, ny) - hs[i]; let up = 0;
    if (Math.abs(nx) <= LIM && Math.abs(ny) <= LIM && accept(rise, T, u)) { x = nx; y = ny; if (rise > 0) up = 1; }
    T *= COOL; xs.push([x, y]); hs.push(f(x, y)); const better = hs[i + 1] < best[i]; best.push(better ? hs[i + 1] : best[i]); at.push(better ? i + 1 : at[i]); Ts.push(T); ups.push(ups[i] + up);
  }
  return { xs, hs, best, at, Ts, ups };
}
export default {
  id: 'simulated-annealing', group: 'Optimization', title: 'Simulated annealing', blurb: 'A walker that sometimes climbs, less often as it cools.',
  create(k) {
    k.surface((x, y) => f(x, y) - DROP, { n: 44, opacity: 0.85 });   // drawn DROP lower, so the viewer looks down into the dips
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y) - DROP + R; return v; };
    const s = { seed: 1, T0: TMAX / 2, t: 0, step: 0, playing: false, run: null };
    const start = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: 0.12, constrain: onSurface, onRelease: () => go() });
    const rail = k.rail(new V3(-1.6, RY, 0), new V3(1.6, RY, 0)), ht = k.handle(rail.at(0.5), C.pink, { radius: 0.12, constrain: rail.constrain, onRelease: () => go() });
    k.label('cold', '#e8eaee', { size: 0.6, wide: 2, px: 64, upright: true }).position.set(-1.6, RY, 0.3); k.label('hot', '#e8eaee', { size: 0.6, wide: 2, px: 64, upright: true }).position.set(1.6, RY, 0.3);
    start.mesh.renderOrder = 2; const walker = k.ball(C.pink, R), bestBall = k.ball(C.green, 0.07), path = k.dyn(N + 1, C.pink, 0.8, true), p = new V3();
    for (const b of [walker, bestBall]) { b.material.transparent = true; b.material.depthTest = false; b.renderOrder = 3; }   // seen through a ridge, so a walker deep in a far dip is never lost
    function go() { s.T0 = TMAX * rail.t(ht.p); if (s.T0 < 0.01) s.T0 = 0; s.run = anneal(start.p.x, start.p.y, s.T0, s.seed); s.run.xs.forEach((q, i) => path.put(i, p.set(q[0], q[1], f(q[0], q[1]) - DROP + 0.02))); s.t = 0; s.step = 0; s.playing = true; k.dirty(); }
    go();
    return {
      hint: 'Set the yellow ball in a dip and let go. Slide the pink ball to set the starting temperature.',
      buttons: [{ label: () => 'New random run', act: () => { s.seed++; go(); } }],
      s, start, ht, rail,
      chart: () => ({ title: 'Height at each step', xlabel: 'Step', ylabel: 'Height', ymin: 0, ymax: 2, xmax: N,
        series: [{ name: 'Height now', color: css(C.pink), ys: s.run.hs, n: s.step + 1, faint: true }, { name: 'Best so far', color: css(C.green), ys: s.run.best, n: s.step + 1 }],
        lines: [{ y: DEEP, color: css(C.blue), name: 'Deepest dip' }] }),
      update(dt) {
        if (start.held || ht.held) { if (ht.held) { s.T0 = TMAX * rail.t(ht.p); if (s.T0 < 0.01) s.T0 = 0; } s.playing = false; s.t = 0; }
        else if (s.playing) { s.t = Math.min(N, s.t + dt * RATE); if (s.t >= N) s.playing = false; }
        const n = s.step = Math.floor(s.t), q = start.held ? [start.p.x, start.p.y] : s.run.xs[n], b = s.run.xs[s.run.at[n]];
        walker.position.set(q[0], q[1], f(q[0], q[1]) - DROP + R); bestBall.position.set(b[0], b[1], f(b[0], b[1]) - DROP + 0.07); bestBall.visible = !start.held; path.flush(start.held ? 0 : n + 1); k.dirty();
      },
      draw(x) {
        const n = s.step, r = s.run, T = start.held || ht.held ? s.T0 : r.Ts[n], done = n === N && !start.held && !ht.held;
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Temperature', fmt(T, 3), 150, css(C.pink)); row('Chance to climb 0.1', Math.round(100 * (T > 0 ? Math.exp(-0.1 / T) : 0)) + '%', 204, css(C.pink)); row('Step', n + ' of ' + N, 258); row('Climbs taken', String(r.ups[n]), 312); row('Best height so far', fmt(r.best[n], 3), 366, css(C.green)); row('Deepest dip', fmt(DEEP, 3), 420, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = s.T0 === 0 ? ['At temperature zero the walker never climbs. It can', 'only settle into the dip it started in, as plain', 'descent would. Slide the pink ball toward hot.']
          : done && r.best[N] < DEEP + 0.1 ? ['This run found the deepest dip. While it was hot the', 'walker climbed over the ridges; as it cooled, the', 'climbs stopped and it settled.']
          : done ? ['This run settled in a shallower dip. Annealing', 'improves the odds; it does not promise the deepest', 'dip. Press New random run and compare.']
          : ['A step down is always taken. A step up by h is taken', 'with chance e^(−h/T). Hot, the walker wanders over', 'ridges; the temperature falls with every step, and', 'cold, it can only go down.'];
        t.forEach((l, i) => x.fillText(l, 44, 486 + 38 * i));
      },
      reset() { s.seed = 1; onSurface(start.p.set(START[0], START[1], 0)); ht.p.copy(rail.at(0.5)); go(); },
      test(T) {
        const o = {}, rnd = rng(11); T.step(); let hits = 0; for (let i = 0; i < 40000; i++) if (accept(0.2, 0.2, rnd())) hits++;
        o.acceptance_rule = T.near(hits / 40000, Math.exp(-1), 0.01) && accept(-0.1, 0, 0.99) && accept(0, 0, 0.5) && !accept(0.1, 0, 0) && accept(0.1, 0.1, 0.36) && !accept(0.1, 0.1, 0.37);
        // the run on show, replayed here step by step from the same random numbers
        const r = s.run, q = rng(1); let x = START[0], y = START[1], same = true, T1 = TMAX / 2, ups = 0, low = f(x, y);
        for (let i = 0; i < N; i++) { const nx = x + (2 * q() - 1) * STEP, ny = y + (2 * q() - 1) * STEP, u = q(), d = f(nx, ny) - f(x, y); if (Math.abs(nx) <= LIM && Math.abs(ny) <= LIM && (d <= 0 || u < Math.exp(-d / T1))) { x = nx; y = ny; if (d > 0) ups++; } T1 *= COOL; low = Math.min(low, f(x, y));
          if (r.xs[i + 1][0] !== x || r.xs[i + 1][1] !== y || !T.near(r.best[i + 1], low, 1e-12) || !T.near(r.Ts[i + 1], T1, 1e-12) || r.ups[i + 1] !== ups || !T.near(r.hs[r.at[i + 1]], low, 1e-12)) same = false; }
        o.replay_matches = same && s.T0 === TMAX / 2 && r.xs.length === N + 1 && T.near(r.Ts[N], 0.02 * s.T0, 1e-9) && ups > 20;
        // forty runs cold and forty runs hot from the shallow dip
        let coldRise = false, coldDeep = 0, coldHome = 0, hotDeep = 0; for (let sd = 1; sd <= 40; sd++) { const c = anneal(START[0], START[1], 0, sd), w = anneal(START[0], START[1], TMAX / 2, sd); if (c.hs.some((v, i) => i > 0 && v > c.hs[i - 1]) || c.ups[N] > 0) coldRise = true; if (c.best[N] < DEEP + 0.1) coldDeep++; if (c.hs[N] < SHALLOW + 0.02 && c.hs[N] >= SHALLOW - 1e-9) coldHome++; if (w.best[N] < DEEP + 0.1) hotDeep++; }
        o.cold_never_climbs = !coldRise && coldDeep === 0 && coldHome === 40; o.hot_usually_escapes = hotDeep > 24 && DEEP < SHALLOW - 0.3;
        T.step(10); o.playing = s.playing && s.step > 15 && s.step < 40 && T.near(walker.position.z, r.hs[s.step] - DROP + R, 1e-9); s.t = N - 3; T.step(3); o.run_ends = !s.playing && s.step === N && T.near(walker.position.z, r.hs[N] - DROP + R, 1e-9);
        T.press(0); o.new_run = s.seed === 2 && s.playing && s.step <= 2 && s.run.xs[40].join() !== r.xs[40].join();
        T.dragTo(ht, rail.at(0)); T.step(); o.cold_rail = s.T0 === 0 && s.run.ups[N] === 0 && s.playing;
        T.dragTo(start, new V3(9, 9, 0), false); o.on_surface = T.near(start.p.x, LIM) && T.near(start.p.z, f(LIM, LIM) - DROP + R, 1e-9) && !s.playing; T.release(); o.release_restarts = s.playing && s.run.xs[0][0] === LIM;
        return o;
      },
    };
  },
};
