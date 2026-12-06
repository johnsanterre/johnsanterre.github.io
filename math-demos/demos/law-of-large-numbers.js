// Law of large numbers: eight runs of die rolls, each drawn as its running average, side by side in depth.
// Every run closes on the mean of the die, and the green funnel that holds them narrows like 1 / sqrt(rolls).
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RUNS = 8, N = 300, LMAX = 0.5, RATE = 50, SEED = 3;
// A die whose six faces have chances in the ratios 1 : r : r^2 : ..., with r = exp(lam); lam = 0 is the fair die.
export const dieP = lam => { const w = [0, 1, 2, 3, 4, 5].map(i => Math.exp(lam * i)), t = w.reduce((a, b) => a + b); return w.map(x => x / t); };
// The face a uniform number u picks: the first face whose running total of chances passes u.
export const face = (u, p) => { let c = 0; for (let i = 0; i < 5; i++) { c += p[i]; if (u < c) return i + 1; } return 6; };
export const stats = p => { const mean = p.reduce((a, x, i) => a + x * (i + 1), 0); return { mean, sd: Math.sqrt(p.reduce((a, x, i) => a + x * (i + 1 - mean) ** 2, 0)) }; };
export default {
  id: 'law-of-large-numbers', group: 'Probability', title: 'Law of large numbers', blurb: 'Averages of many rolls close on the mean.',
  create(k) {
    k.refGrid(2);
    const s = { seed: SEED, lam: null, n: 0, count: 1, mean: 3.5, sd: 1, lo: 0, hi: 0, miss: 0, p: dieP(0) };
    const X = n => -2 + 4 * n / N, Y = r => -1.4 + 2.8 * r / (RUNS - 1), Z = a => 0.4 * (a - 1), v = new V3();
    const rail = k.rail(new V3(-1.2, -2, 0), new V3(1.2, -2, 0)), h = k.handle(rail.at(0.5), C.yellow, { constrain: rail.constrain });
    const U = new Float64Array(RUNS * N), avgs = new Float64Array(RUNS * N), lines = [], dots = [];
    for (let r = 0; r < RUNS; r++) { lines.push(k.dyn(N, C.blue, 1, true)); dots.push(k.ball(C.blue, 0.055)); }
    const plane = k.quad(C.pink, 0.12), top = k.param(40, 1, C.green, { opacity: 0.12, everyU: 4 }), bot = k.param(40, 1, C.green, { opacity: 0.12, everyU: 4 });
    const lm = k.label('mean', css(C.pink), { size: 0.7, wide: 1.5, px: 64 }), grey = (t, x, y, z) => k.label(t, '#9aa3b2', { size: 0.6, wide: 1.5, px: 60, upright: true }).position.set(x, y, z);
    grey('1', -2.15, 1.5, 0.05); grey('6', -2.15, 1.5, 2); grey('low', -1.55, -2, 0.05); grey('high', 1.6, -2, 0.05);
    let built = null;
    function build() {
      if (built !== s.seed) { built = s.seed; const r = rng(s.seed); for (let i = 0; i < U.length; i++) U[i] = r(); }
      s.p = dieP(s.lam); Object.assign(s, stats(s.p));
      for (let r = 0; r < RUNS; r++) { let sum = 0; for (let i = 0; i < N; i++) { sum += face(U[r * N + i], s.p); avgs[r * N + i] = sum / (i + 1); lines[r].put(i, v.set(X(i + 1), Y(r), Z(sum / (i + 1)))); } lines[r].flush(); }
      // the funnel: the mean plus and minus two spreads of the die over the square root of the rolls, kept between 1 and 6
      const z = Z(s.mean), edge = sg => (a, b, out) => { const n = 1 + (N - 1) * a * a; return out.set(X(n), -1.5 + 3 * b, Z(Math.max(1, Math.min(6, s.mean + sg * 2 * s.sd / Math.sqrt(n))))); };
      plane.set(new V3(-2, -1.5, z), new V3(2, -1.5, z), new V3(2, 1.5, z), new V3(-2, 1.5, z)); top.set(edge(1)); bot.set(edge(-1)); lm.position.set(1.9, -1.5, z + 0.16); k.dirty();
    }
    return {
      hint: 'Slide the yellow ball to load the die toward low or high faces. Every run follows the new mean.',
      buttons: [{ label: () => 'New rolls', act: () => { s.seed++; s.n = 0; } }],
      s, h, rail, avgs,
      chart: () => ({ title: 'Running average of each run', xlabel: 'Rolls', ylabel: 'Average so far', ymin: 1, ymax: 6, yn: 5, xmax: N - 1, xticks: [1, 100, 200, 300].map(n => ({ i: n - 1, label: String(n) })),
        series: lines.map((_, r) => ({ name: r === 0 ? 'One run' : r === 1 ? 'Seven more runs' : '', color: css(C.blue), ys: avgs.subarray(r * N, (r + 1) * N), n: s.count, faint: r > 0 })),
        lines: [{ y: s.mean, color: css(C.pink), name: 'Mean of the die' }] }),
      update(dt) {
        const l = (2 * rail.t(h.p) - 1) * LMAX, lam = Math.abs(l) < 0.03 ? 0 : l; if (lam !== s.lam || built !== s.seed) { s.lam = lam; build(); }
        if (s.n < N) { s.n = Math.min(N, s.n + RATE * dt); k.dirty(); }
        const n = s.count = Math.max(1, Math.floor(s.n)); let q = 0; s.lo = 9; s.hi = 0;
        for (let r = 0; r < RUNS; r++) { const a = avgs[r * N + n - 1]; lines[r].obj.geometry.setDrawRange(0, n); dots[r].position.set(X(n), Y(r), Z(a)); s.lo = Math.min(s.lo, a); s.hi = Math.max(s.hi, a); q += (a - s.mean) ** 2; }
        s.miss = Math.sqrt(q / RUNS);
      },
      draw(x) {
        const n = s.count, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 510, y); };
        row('Rolls in each run', String(n), 140); row('Mean of the die', fmt(s.mean, 3), 192, css(C.pink)); row('The runs lie between', fmt(s.lo) + ' and ' + fmt(s.hi), 244, css(C.blue));
        row('Typical miss of a run', fmt(s.miss, 3), 296, css(C.blue)); row('Spread of the die ÷ √rolls', fmt(s.sd / Math.sqrt(n), 3), 348, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('Chance of each face', 44, 436);
        s.p.forEach((p, i) => { x.fillStyle = css(C.yellow); x.fillRect(330 + 62 * i, 440 - 140 * p, 44, 140 * p); x.fillStyle = '#9aa3b2'; x.fillText(String(i + 1), 344 + 62 * i, 472); });
        x.fillStyle = '#c3c9d3';
        (s.lam === 0 ? ['Each blue line is one run of rolls of a fair die, drawn', 'as its average so far. Every run closes on ' + fmt(s.mean, 1) + '. The', 'green funnel is the mean ± 2 spreads ÷ √rolls.']
          : ['This die is loaded toward ' + (s.lam > 0 ? 'high' : 'low') + ' faces, so its mean has', 'moved, and every run closes on the new mean.', 'Four times the rolls makes the green funnel half as wide.']).forEach((t, i) => x.fillText(t, 44, 522 + 38 * i));
      },
      reset() { s.seed = SEED; s.n = 0; h.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, fair = stats(dieP(0)), end = r => avgs[r * N + N - 1], all = f => lines.every((_, r) => f(r));
        o.fair_die = T.near(fair.mean, 3.5, 1e-12) && T.near(fair.sd ** 2, 35 / 12, 1e-12) && s.lam === 0 && s.mean === fair.mean;
        // the same rolls replayed straight from the seed, with the fair die's own rule floor(6u) + 1
        const g = rng(SEED), u = []; for (let i = 0; i < RUNS * N; i++) u.push(g());
        o.running_average = all(r => { let sum = 0; for (let i = 0; i < N; i++) { sum += Math.floor(6 * u[r * N + i]) + 1; if (Math.abs(avgs[r * N + i] - sum / (i + 1)) > 1e-12) return false; } return true; });
        const early = Math.sqrt(lines.reduce((a, _, r) => a + (avgs[r * N + 9] - 3.5) ** 2, 0) / RUNS);
        s.n = N; T.step(); o.every_run_near_mean = s.count === N && all(r => Math.abs(end(r) - 3.5) < 3.5 * fair.sd / Math.sqrt(N)) && s.miss < early && T.near(s.sd / Math.sqrt(N), Math.sqrt(35 / 12 / 300), 1e-12);
        // the 1 / sqrt(n) law, on 2000 fresh runs: the typical miss after 25 and after 100 rolls
        const big = rng(99), miss = n => { let q = 0; for (let j = 0; j < 2000; j++) { let t = 0; for (let i = 0; i < n; i++) t += face(big(), dieP(0)); q += (t / n - 3.5) ** 2; } return Math.sqrt(q / 2000); };
        o.root_n_law = T.near(miss(25) / (fair.sd / 5), 1, 0.08) && T.near(miss(100) / (fair.sd / 10), 1, 0.08);
        T.dragTo(h, new V3(9, 1, 1)); T.step(); const w = [0, 1, 2, 3, 4, 5].map(i => Math.exp(LMAX * i)), mu = w.reduce((a, x, i) => a + x * (i + 1), 0) / w.reduce((a, b) => a + b);
        let tot = 0; for (let i = 0; i < 200000; i++) tot += face(big(), s.p);
        o.loaded_die = T.near(h.p.x, 1.2) && T.near(h.p.y, -2) && T.near(h.p.z, 0) && T.near(s.mean, mu, 1e-12) && mu > 4.5 && T.near(tot / 200000, mu, 0.02) && all(r => Math.abs(end(r) - mu) < 3.5 * s.sd / Math.sqrt(N));
        T.dragTo(h, rail.at(0.52)); T.step(); o.snaps_to_fair = s.lam === 0 && s.mean === fair.mean;
        const before = end(0); T.press(0); o.new_rolls = s.seed === SEED + 1 && s.count < 5 && end(0) !== before;
        return o;
      },
    };
  },
};
