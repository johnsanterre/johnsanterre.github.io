// Bootstrap: ten measurements (blue), resampled with replacement 1000 times. Each resample draws ten values from the
// sample itself, so some repeat and some are left out, and gives its own mean or median. The spread of that pink
// pile estimates how uncertain the statistic is, with no formula. For the mean it lands on the textbook answer.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 10, B = 1000, BINS = 50, BW = 4 / BINS, YD = -1.0, YH = 1.0, STATS = ['mean', 'median'];
export const mean = a => { let t = 0; for (const v of a) t += v; return t / a.length; };
export const median = a => { const b = Float64Array.from(a).sort(), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };
// b resamples of n things: for each, n whole numbers from 0 to n − 1 chosen with replacement.
export function picksFor(n, b, seed) { const r = rng(seed), p = new Uint8Array(n * b); for (let i = 0; i < p.length; i++) p[i] = Math.floor(r() * n); return p; }
// The statistic of every resample.
export function statsFor(data, picks, stat) { const n = data.length, b = picks.length / n, out = new Float64Array(b), tmp = new Float64Array(n); for (let j = 0; j < b; j++) { for (let i = 0; i < n; i++) tmp[i] = data[picks[j * n + i]]; out[j] = stat(tmp); } return out; }
export const spread = a => { const m = mean(a); let q = 0; for (const v of a) q += (v - m) ** 2; return Math.sqrt(q / a.length); };
// A lopsided sample: most values bunch at the left and a few trail off to the right. No two are closer than 0.14, and the largest comes first.
function start() { const r = rng(10), out = []; for (let i = 0; i < N; i++) out.push(Math.min(1.5, -1.5 + 0.9 * -Math.log(1 - r()))); out.sort((a, b) => a - b); for (let i = 1; i < N; i++) out[i] = Math.max(out[i], out[i - 1] + 0.14); return out.reverse(); }
export default {
  id: 'bootstrap', group: 'Statistics', title: 'The bootstrap', blurb: 'Resample one sample to see its uncertainty.',
  create(k) {
    k.refGrid(2);
    const s = { stat: 0, r: 0, value: 0, se: 0, lo: 0, hi: 0, cur: 0, formula: 0, counts: new Array(BINS).fill(0), key: '' }, picks = picksFor(N, B, 11); let stats = new Float64Array(B);
    const line = v => { v.x = Math.max(-1.9, Math.min(1.9, v.x)); v.y = YD; v.z = 0; return v; };
    const hs = start().map(x => k.handle(new V3(x, YD, 0), C.blue, { radius: 0.09, solid: true, constrain: line }));
    k.add(k.segs([-2, YD, 0, 2, YD, 0, -2, YH, 0, 2, YH, 0], 0x9aa3b2, 0.7));
    const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new THREE.MeshLambertMaterial({ color: C.pink, emissive: C.pink, emissiveIntensity: 0.2 }), BINS), stack = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: C.yellow }), N);
    bars.frustumCulled = stack.frustumCulled = false; k.add(bars); k.add(stack);
    const own = k.dyn(2, 0xffffff, 1), path = k.dyn(2, C.yellow, 0.9), range = k.dyn(6, C.green, 1), cur = k.ball(C.yellow, 0.08), Mx = new THREE.Matrix4(), v = new V3();
    k.label('the sample', css(C.blue), { size: 0.8, wide: 2.4, px: 64, upright: true }).position.set(1.3, YD, 0.95); k.label(B + ' resamples', css(C.pink), { size: 0.8, wide: 3, px: 64, upright: true }).position.set(1.15, YH, 1.25);
    function build() {
      const data = hs.map(h => h.p.x), f = s.stat ? median : mean; stats = statsFor(data, picks, f); s.value = f(data); s.se = spread(stats);
      s.formula = spread(data) * Math.sqrt(N / (N - 1)) / Math.sqrt(N);                        // s / √n, with s dividing by n − 1
      const sorted = Float64Array.from(stats).sort(); s.lo = sorted[Math.floor(0.025 * B)]; s.hi = sorted[Math.ceil(0.975 * B) - 1];
      s.counts.fill(0); for (const u of stats) s.counts[Math.max(0, Math.min(BINS - 1, Math.floor((u + 2) / BW)))]++; const top = Math.max(...s.counts);
      for (let b = 0; b < BINS; b++) { Mx.makeScale(BW * 0.9, 0.1, Math.max(1e-4, 1.6 * s.counts[b] / top)).setPosition(-2 + (b + 0.5) * BW, YH, 0); bars.setMatrixAt(b, Mx); } bars.instanceMatrix.needsUpdate = true;
      // the resample on show: a yellow ball over a value each time that value was drawn
      const seen = new Array(N).fill(0); for (let i = 0; i < N; i++) { const p = picks[s.r * N + i]; Mx.makeTranslation(data[p], YD, 0.24 + 0.17 * seen[p]++); stack.setMatrixAt(i, Mx); } stack.instanceMatrix.needsUpdate = true;
      s.cur = stats[s.r]; s.left = seen.filter(c => c === 0).length; cur.position.set(s.cur, YH - 0.13, 0); path.put(0, v.set(s.cur, YD, 0)); path.put(1, cur.position); path.flush();
      own.put(0, v.set(s.value, YH, 0)); own.put(1, v.set(s.value, YH, 1.85)); own.flush();
      [[s.lo, 0], [s.hi, 0], [s.lo, -0.08], [s.lo, 0.08], [s.hi, -0.08], [s.hi, 0.08]].forEach(([x, dz], i) => range.put(i, v.set(x, YH - 0.3, 0.1 + dz))); range.flush(); k.dirty();
    }
    return {
      hint: 'Grab any blue ball and move that measurement. Press Next resample to see another draw of ten.',
      buttons: [{ label: () => 'Next resample', act: () => { s.r = (s.r + 1) % B; s.key = ''; } }, { label: () => 'Use the ' + STATS[1 - s.stat], act: () => { s.stat = 1 - s.stat; s.key = ''; } }],
      s, hs, picks, get stats() { return stats; },
      update() { const key = hs.map(h => h.p.x.toFixed(4)).join() + s.stat + s.r; if (key !== s.key) { s.key = key; build(); } },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('The sample’s ' + STATS[s.stat], fmt(s.value, 3), 136); row('This resample’s ' + STATS[s.stat], fmt(s.cur, 3), 186, css(C.yellow)); row('Spread of the pink pile', fmt(s.se, 3), 236, css(C.pink));
        row('Textbook formula s ÷ √n', s.stat ? 'none' : fmt(s.formula, 3), 286); row('Middle 95% of the pile', fmt(s.lo) + ' to ' + fmt(s.hi), 336, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The yellow balls are one resample: ten draws from', 'the sample itself, each put back, so ' + (s.left === 1 ? '1 value is' : s.left + ' values are'), 'left out and others repeat. The pink pile holds the', STATS[s.stat] + ' of every one of ' + B + ' resamples. Its spread', 'is the bootstrap’s standard error.', s.stat ? 'The median has no simple formula; this still works.' : 'It sits just under the formula, which divides by n − 1.']
          .forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.stat = 0; s.r = 0; s.key = ''; start().forEach((x, i) => hs[i].p.set(x, YD, 0)); k.dirty(); },
      test(T) {
        const o = {}, data = () => hs.map(h => h.p.x), plug = d => { let a = 0, q = 0; for (const u of d) { a += u; q += u * u; } return Math.sqrt(q / N - (a / N) ** 2) / Math.sqrt(N); };
        T.step(); const d0 = data(), se0 = s.se;
        o.each_resample_draws_ten_of_the_ten = picks.length === N * B && picks.every(p => p < N) && [0, 1, 500, 999].every(j => { let t = 0; for (let i = 0; i < N; i++) t += d0[picks[j * N + i]]; return T.near(stats[j], t / N, 1e-12); });
        // for the mean the exact bootstrap answer is known: the spread of the data (dividing by n) over √n
        o.mean_matches_the_formula = T.near(s.se / plug(d0), 1, 0.07) && T.near(s.formula, plug(d0) * Math.sqrt(N / (N - 1)), 1e-12) && Math.abs(mean(stats) - s.value) < 4 * s.se / Math.sqrt(B) && T.near(s.value, d0.reduce((a, b) => a + b) / N, 1e-12);
        let distinct = 0; for (let j = 0; j < B; j++) distinct += new Set(picks.subarray(j * N, j * N + N)).size; o.about_a_third_left_out = T.near(distinct / (B * N), 1 - 0.9 ** 10, 0.012);
        const inside = stats.filter(u => u >= s.lo && u <= s.hi).length / B; o.middle_95 = inside >= 0.95 && inside <= 0.953 && s.lo < s.value && s.value < s.hi;
        // four values have only 256 resamples, so the exact spread of their median can be listed and compared
        const four = [0.1, 0.5, 0.7, 1.9], all = []; for (let a = 0; a < 256; a++) all.push(median([0, 1, 2, 3].map(i => four[(a >> (2 * i)) & 3])));
        o.agrees_with_every_resample_listed = T.near(spread(statsFor(four, picksFor(4, 6000, 5), median)) / spread(all), 1, 0.05) && T.near(median(four), 0.6, 1e-12) && T.near(median([3, 1, 2]), 2, 1e-12);
        T.press(0); o.next_resample = s.r === 1 && T.near(s.cur, stats[1], 1e-12) && T.near(s.se, se0, 1e-12);
        T.dragTo(hs[0], new V3(5, 0, 1)); T.step(); const se1 = s.se; o.outlier_widens_the_mean = T.near(hs[0].p.x, 1.9) && T.near(hs[0].p.y, YD) && T.near(hs[0].p.z, 0) && se1 > se0 && T.near(se1 / plug(data()), 1, 0.07);
        T.press(1); const sorted = data().sort((a, b) => a - b); o.median_button = s.stat === 1 && T.near(s.value, (sorted[4] + sorted[5]) / 2, 1e-12) && T.near(s.se, spread(statsFor(data(), picks, median)), 1e-12) && s.se > 0;
        return o;
      },
    };
  },
};
