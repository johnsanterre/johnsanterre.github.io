// Sampling distribution: 2000 samples are drawn from a lopsided population and the mean of each is piled into a
// histogram. The pile is centred on the population mean, turns into a bell as the sample size n grows, and its
// spread follows the population spread divided by the square root of n.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 2000, NS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 36], I0 = 2, BINS = 48, VMAX = 4, BW = VMAX / BINS, X0 = -1.8, SX = 0.9, SZ = 0.72, YB = -0.9, YF = 0.5;
export const pdf = v => v < 0 ? 0 : Math.exp(-v);        // the population: waiting times, with mean 1 and standard deviation 1
// m sample means, each the mean of n draws from the population (a draw is −ln of a uniform number).
export function sampleMeans(seed, n, m = M) { const r = rng(seed), out = new Float64Array(m); for (let j = 0; j < m; j++) { let t = 0; for (let i = 0; i < n; i++) t -= Math.log(1 - r()); out[j] = t / n; } return out; }
export function moments(a, m = a.length) { let mu = 0; for (let i = 0; i < m; i++) mu += a[i] / m; let s2 = 0, s3 = 0; for (let i = 0; i < m; i++) { s2 += (a[i] - mu) ** 2 / m; s3 += (a[i] - mu) ** 3 / m; } return { mean: mu, sd: Math.sqrt(s2), skew: s2 > 0 ? s3 / s2 ** 1.5 : 0 }; }
export default {
  id: 'sampling-distribution', group: 'Statistics', title: 'Sampling distribution', blurb: 'Means of samples pile into a narrowing bell.',
  create(k) {
    k.refGrid(2);
    const s = { n: 0, seed: 1, shown: M, mean: 0, sd: 0, skew: 0, off: 0, counts: new Array(BINS).fill(0), key: '', curveSeed: 0 }, X = v => X0 + SX * v, Mx = new THREE.Matrix4(), v = new V3();
    const rail = k.rail(new V3(-1.6, -2.4, 0), new V3(1.6, -2.4, 0)), tOf = i => i / (NS.length - 1);
    const hn = k.handle(rail.at(tOf(I0)), C.yellow, { constrain: rail.constrain }), ln = k.label('n', css(C.yellow), { size: 0.8 });
    // the population stands in front as a grey outline; a white line on the floor marks its mean
    const pop = [X(0), YB, 0, X(VMAX), YB, 0, X(0), YB, 0, X(0), YB, SZ]; for (let i = 0; i < 96; i++) { const a = VMAX * i / 96, b = VMAX * (i + 1) / 96; pop.push(X(a), YB, SZ * pdf(a), X(b), YB, SZ * pdf(b)); if (i % 3 === 0) pop.push(X(a), YB, 0, X(a), YB, SZ * pdf(a)); }
    k.add(k.segs(pop, C.grey, 0.9)); k.add(k.segs([X(1), YB, 0, X(1), YF, 0, X(1), YB, 0, X(1), YB, SZ * pdf(1)], 0xffffff, 0.7));
    k.label('population', css(C.grey), { size: 0.8, wide: 2.4, px: 64, upright: true }).position.set(X(2.9), YB - 0.35, 0.06); k.label('means of samples', css(C.blue), { size: 0.8, wide: 3, px: 64, upright: true }).position.set(X(3.0), YF, 0.75);
    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new THREE.MeshLambertMaterial({ color: C.blue, emissive: C.blue, emissiveIntensity: 0.2 }), BINS); bars.frustumCulled = false; k.add(bars);
    const draws = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 36); draws.frustumCulled = false; k.add(draws);
    const bell = k.dyn(97, C.green, 1, true), one = k.ball(C.pink, 0.07), link = k.dyn(2, C.pink, 0.9);
    let means = new Float64Array(M), curve = [];           // curve: the measured spread of the means at every n on the rail
    function build() {
      const m = Math.floor(s.shown); s.counts.fill(0); s.off = 0;
      for (let j = 0; j < m; j++) { const b = Math.floor(means[j] / BW); if (b < BINS) s.counts[b]++; else s.off++; }
      for (let b = 0; b < BINS; b++) { Mx.makeScale(SX * BW * 0.9, 0.1, Math.max(1e-4, SZ * s.counts[b] / (M * BW))).setPosition(X((b + 0.5) * BW), YF, 0); bars.setMatrixAt(b, Mx); }
      bars.instanceMatrix.needsUpdate = true; Object.assign(s, moments(means, Math.max(1, m))); k.dirty();
    }
    function fresh(pile) {
      means = sampleMeans(s.seed, s.n); s.shown = pile ? 0 : M;
      if (s.curveSeed !== s.seed) { s.curveSeed = s.seed; curve = NS.map(n => moments(sampleMeans(s.seed, n)).sd); }
      const r = rng(s.seed), sd = 1 / Math.sqrt(s.n);      // the first sample: its n draws in front, its mean at the foot of the pile
      for (let i = 0; i < 36; i++) { Mx.makeTranslation(X(Math.min(4.3, i < s.n ? -Math.log(1 - r()) : 0)), YB, i < s.n ? 0 : -50); draws.setMatrixAt(i, Mx); } draws.instanceMatrix.needsUpdate = true;
      one.position.set(X(Math.min(4.3, means[0])), YF - 0.14, 0); link.put(0, v.set(one.position.x, YB, 0)); link.put(1, one.position); link.flush();
      for (let i = 0; i <= 96; i++) { const u = VMAX * i / 96; bell.put(i, v.set(X(u), YF - 0.07, SZ * Math.exp(-((u - 1) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)))); } bell.flush();
      build();
    }
    return {
      hint: 'Slide the yellow ball to change the sample size n. Each sample is n draws from the grey population.',
      buttons: [{ label: () => 'New samples', act: () => { s.seed++; s.key = ''; s.pile = true; } }],
      s, hn, rail,
      chart: () => ({ title: 'Spread of the sample means', xlabel: 'Sample size n', ylabel: 'Standard deviation', ymin: 0, ymax: 1.2, yn: 4, xmax: NS.length - 1, xticks: NS.map((n, i) => ({ i, label: String(n) })).filter((t, i) => i % 2 === 0 && i < 12 || i === NS.length - 1),
        series: [{ name: '1 / √n', color: css(C.green), ys: NS.map(n => 1 / Math.sqrt(n)), faint: true }, { name: 'Measured from the pile', color: css(C.blue), ys: curve, dots: true, mark: NS.indexOf(s.n) }] }),
      update(dt) {
        s.n = NS[Math.round(rail.t(hn.p) * (NS.length - 1))]; const key = s.n + '|' + s.seed;
        if (key !== s.key) { s.key = key; fresh(s.pile); s.pile = false; } else if (s.shown < M) { s.shown = Math.min(M, s.shown + dt * 1400); build(); }
        ln.position.set(hn.p.x, hn.p.y, 0.42);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 590, y); };
        row('Sample size n', String(s.n), 136, css(C.yellow)); row('Samples in the pile', String(Math.floor(s.shown)), 186); row('Mean of the sample means', fmt(s.mean, 3), 236);
        row('Spread of the sample means', fmt(s.sd, 3), 286, css(C.blue)); row('Population spread ÷ √n', fmt(1 / Math.sqrt(s.n), 3), 336, css(C.green)); row('Lopsidedness (skewness)', fmt(s.skew), 386);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.n === 1 ? ['With n = 1 every “mean” is one draw, so the pile', 'is a copy of the lopsided population itself.', 'Slide n up and watch the pile change shape.']
          : ['The white dots are one sample and the pink ball is', 'its mean. The pile holds ' + M + ' such means. It sits on', 'the population mean, 1, and its spread is the', 'population’s spread divided by √n. The green bell', 'is that forecast: the pile grows into it as n grows.']).forEach((l, i) => x.fillText(l, 44, 446 + 38 * i));
      },
      reset() { s.seed = 1; s.key = ''; s.pile = false; hn.p.copy(rail.at(tOf(I0))); k.dirty(); },
      test(T) {
        const o = {}, direct = () => { const a = sampleMeans(s.seed, s.n); let p = 0, q = 0; for (const u of a) { p += u; q += u * u; } return { mean: p / M, sd: Math.sqrt(q / M - (p / M) ** 2) }; };
        // the population itself, by Simpson's rule: total 1, mean 1, variance 1
        let i0 = 0, i1 = 0, i2 = 0; for (let i = 0; i <= 4000; i++) { const u = i * 0.01, w = (i === 0 || i === 4000 ? 1 : i % 2 ? 4 : 2) * 0.01 / 3; i0 += w * pdf(u); i1 += w * u * pdf(u); i2 += w * u * u * pdf(u); }
        o.population_mean_and_spread_are_one = T.near(i0, 1, 1e-6) && T.near(i1, 1, 1e-6) && T.near(i2 - i1 * i1, 1, 1e-6);
        T.step(); let d = direct(); o.starts_at_three = s.n === 3 && s.shown === M && T.near(s.sd, d.sd, 1e-9) && T.near(s.sd, 1 / Math.sqrt(3), 0.03) && T.near(s.mean, 1, 0.04);
        o.every_sample_is_in_a_bar = s.counts.reduce((a, b) => a + b, 0) + s.off === M;
        T.dragTo(hn, new V3(-5, -2, 1)); T.step(); const below = sampleMeans(s.seed, 1).filter(u => u < Math.LN2).length / M;
        o.one_draw_copies_the_population = s.n === 1 && T.near(s.sd, 1, 0.06) && T.near(s.skew, 2, 0.5) && T.near(below, 0.5, 0.035) && T.near(hn.p.y, -2.4) && T.near(hn.p.z, 0);
        T.dragTo(hn, new V3(5, -2.4, 0)); T.step(); d = direct(); o.thirty_six_is_a_narrow_bell = s.n === 36 && T.near(s.sd, 1 / 6, 0.01) && T.near(d.sd, s.sd, 1e-9) && T.near(s.skew, 2 / 6, 0.2) && T.near(s.mean, 1, 0.015);
        o.root_n_law_at_every_size = NS.every((n, i) => { const a = sampleMeans(1, n); let p = 0, q = 0; for (const u of a) { p += u; q += u * u; } const sd = Math.sqrt(q / M - (p / M) ** 2); return Math.abs(sd * Math.sqrt(n) - 1) < 0.06 && Math.abs(p / M - 1) < 4 / Math.sqrt(n * M) && T.near(curve[i], sd, 1e-9); });
        T.press(0); o.new_samples_pile_up = s.seed === 2 && s.shown < 100; T.step(120); o.pile_fills = s.shown === M && T.near(s.sd, 1 / 6, 0.01) && s.counts.reduce((a, b) => a + b, 0) + s.off === M;
        return o;
      },
    };
  },
};
