// Bayesian updating: a belief about a coin's chance of heads, drawn as a curve. The grey curve at the front is the
// belief before any flip; each flip multiplies the curve by the chance of what was seen, and the new curve stands one
// step further back. Whatever the prior, the curves narrow onto the coin's true bias.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, MAXF = 40, F0 = 10, NC = 64, SZ = 0.25, ZTOP = 2.25, Y0 = -1.3, DY = 0.066, PMIN = 0.1, PMAX = 0.9, DMAX = 4, M0 = 0.5, D0 = 1.6, T0 = 0.7;
const X = p => -1.8 + 3.6 * p;
export function lgamma(x) { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5, q = 1.000000000190015; t -= (x + 0.5) * Math.log(t); for (const c of g) q += c / ++y; return -t + Math.log(2.5066282746310005 * q / x); }
// The belief curve Beta(a, b): proportional to p^(a − 1) (1 − p)^(b − 1), scaled to have area 1.
export const betaPdf = (p, a, b) => Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + (a - 1) * Math.log(p) + (b - 1) * Math.log(1 - p));
// A prior with its peak at p = m and peak height d: a = 1 + m w, b = 1 + (1 − m) w, where w is the number of imagined
// earlier flips the prior is worth. The height grows with w, so w is found by halving. d = 1 is the flat prior, w = 0.
export function priorFor(m, d) { let lo = 0, hi = 400; for (let i = 0; i < 60; i++) { const w = (lo + hi) / 2; if (betaPdf(m, 1 + m * w, 1 + (1 - m) * w) < d) lo = w; else hi = w; } const w = d <= 1 ? 0 : (lo + hi) / 2; return { a: 1 + m * w, b: 1 + (1 - m) * w, w }; }
export const flips = (seed, bias, n = MAXF) => { const r = rng(seed), out = []; for (let i = 0; i < n; i++) out.push(r() < bias ? 1 : 0); return out; };
export default {
  id: 'bayes-coin', group: 'Statistics', title: 'Bayesian updating', blurb: 'Each coin flip sharpens a belief about its bias.',
  create(k) {
    k.refGrid(2);
    const s = { n: F0, seed: 1, bias: T0, heads: 0, prior: null, a: 1, b: 1, mean: 0, sd: 0, means: [], sds: [], key: '' }, v = new V3(), Mx = new THREE.Matrix4(), col = new THREE.Color();
    const hp = k.handle(new V3(X(M0), Y0, SZ * D0), C.grey, { radius: 0.12, constrain: p => { p.x = Math.max(X(PMIN), Math.min(X(PMAX), p.x)); p.y = Y0; p.z = Math.max(SZ, Math.min(SZ * DMAX, p.z)); return p; } });
    const rail = k.rail(new V3(X(0.05), -2.2, 0), new V3(X(0.95), -2.2, 0)), ht = k.handle(rail.at((T0 - 0.05) / 0.9), C.pink, { radius: 0.12, constrain: rail.constrain });
    const past = k.dyn(MAXF * NC * 2, C.blue, 0.5), prior = k.dyn(NC + 1, 0xc8ced8, 1, true), now = k.dyn(NC + 1, C.yellow, 1, true), truth = k.dyn(4, C.pink, 0.9);
    const marks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXF); marks.frustumCulled = false; k.add(marks);
    k.add(k.segs([X(0), Y0, 0, X(1), Y0, 0, X(0), Y0, 0, X(0), Y0 + MAXF * DY, 0, X(1), Y0, 0, X(1), Y0 + MAXF * DY, 0], 0x9aa3b2, 0.7));
    [['0', 0], ['½', 0.5], ['1', 1]].forEach(([t, p]) => { k.label(t, '#9aa3b2', { size: 0.7, upright: true }).position.set(X(p), Y0 - 0.3, 0.02); });
    const pt = (i, a, b, y, out) => { const p = 0.004 + 0.992 * i / NC; return out.set(X(p), y, Math.min(ZTOP, SZ * betaPdf(p, a, b))); };
    function build() {
      const f = flips(s.seed, s.bias), pr = s.prior = priorFor((hp.p.x - X(0)) / 3.6, hp.p.z / SZ); let a = pr.a, b = pr.b, m = 0, heads = 0; s.means = [a / (a + b)]; s.sds = [Math.sqrt(a * b / ((a + b) ** 2 * (a + b + 1)))];
      for (let i = 0; i <= NC; i++) prior.put(i, pt(i, a, b, Y0, v)); prior.flush();
      for (let j = 1; j <= s.n; j++) {
        if (f[j - 1]) { a++; heads++; } else b++; const y = Y0 + j * DY; s.means.push(a / (a + b)); s.sds.push(Math.sqrt(a * b / ((a + b) ** 2 * (a + b + 1))));
        if (j < s.n) for (let i = 0; i < NC; i++) { past.put(m++, pt(i, a, b, y, v)); past.put(m++, pt(i + 1, a, b, y, v)); }
        Mx.makeTranslation(X(1) + 0.18, y, 0.03); marks.setMatrixAt(j - 1, Mx); marks.setColorAt(j - 1, col.setHex(f[j - 1] ? C.green : C.red));
      }
      past.flush(m); marks.count = s.n; marks.instanceMatrix.needsUpdate = true; if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
      const yn = Y0 + s.n * DY; for (let i = 0; i <= NC; i++) now.put(i, pt(i, a, b, yn, v)); now.flush(); now.obj.visible = s.n > 0;
      s.a = a; s.b = b; s.heads = heads; s.mean = s.means[s.n]; s.sd = s.sds[s.n];
      const xt = X(s.bias); truth.put(0, v.set(xt, Y0, 0.01)); truth.put(1, v.set(xt, Y0 + MAXF * DY, 0.01)); truth.put(2, v.set(xt, yn, 0)); truth.put(3, v.set(xt, yn, 1.5)); truth.flush(); k.dirty();
    }
    return {
      hint: 'Grab the grey ball to reshape the prior belief. Slide the pink ball to set the coin’s true bias.',
      buttons: [{ label: () => s.n < MAXF ? 'Flip once' : 'Start again', act: () => { if (s.n < MAXF) s.n++; else { s.n = 0; s.seed++; } } }, { label: () => 'Flip ten', act: () => { s.n = Math.min(MAXF, s.n + 10); } }],
      s, hp, ht, rail,
      chart: () => ({ title: 'The belief after each flip', xlabel: 'Flips', ylabel: 'Chance of heads', ymin: 0, ymax: 1, yn: 4, xmax: MAXF,
        series: [{ name: 'Spread of the belief', color: '#e8eaee', ys: s.sds }, { name: 'Mean of the belief', color: css(C.yellow), ys: s.means }], lines: [{ y: s.bias, color: css(C.pink), name: 'True bias' }] }),
      update() { s.bias = Math.round((0.05 + 0.9 * rail.t(ht.p)) * 100) / 100; const key = [hp.p.x.toFixed(4), hp.p.z.toFixed(4), s.bias, s.n, s.seed].join(); if (key !== s.key) { s.key = key; build(); } },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        if (!s.prior) return; row('True chance of heads', fmt(s.bias), 136, css(C.pink)); row('Flips so far', s.n + ': ' + s.heads + ' heads, ' + (s.n - s.heads) + ' tails', 186);
        row('The prior is worth', s.prior.w < 0.05 ? 'nothing: it is flat' : fmt(s.prior.w, 1) + ' earlier flips', 236, '#c8ced8'); row('Belief now: mean', fmt(s.mean, 3), 286, css(C.yellow)); row('Belief now: spread', fmt(s.sd, 3), 336);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Along each curve is the coin’s chance of heads, p; its', 'height is how much belief sits there. A head (green', 'dot) multiplies the curve by p, a tail (red) by 1 − p;', 'the result, rescaled to area 1, stands one step back.', 'A tall prior takes many flips to move; a flat one', 'follows the flips at once. Both close in on the truth.'].forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.n = F0; s.seed = 1; s.key = ''; hp.p.set(X(M0), Y0, SZ * D0); ht.p.copy(rail.at((T0 - 0.05) / 0.9)); k.dirty(); },
      test(T) {
        const o = {}, G = 4000, grid = (f) => { let t = 0, m = 0; for (let i = 0; i < G; i++) { const p = (i + 0.5) / G, w = f(p); t += w / G; m += w * p / G; } return { area: t, mean: m / t }; };
        o.gamma_function = T.near(lgamma(5), Math.log(24), 1e-9) && T.near(lgamma(0.5), Math.log(Math.sqrt(Math.PI)), 1e-9) && T.near(grid(p => betaPdf(p, 3.5, 6)).area, 1, 1e-6);
        T.step(); const pr = s.prior, f = flips(1, T0), h = f.slice(0, F0).reduce((a, b) => a + b, 0);
        o.prior_peak_is_under_the_ball = T.near(betaPdf(M0, pr.a, pr.b), D0, 1e-6) && T.near((pr.a - 1) / (pr.a + pr.b - 2), M0, 1e-9) && T.near(hp.p.z, SZ * D0);
        // Bayes' rule done the long way on a grid: prior times p for each head and 1 − p for each tail, then the mean
        const long = grid(p => betaPdf(p, pr.a, pr.b) * p ** h * (1 - p) ** (F0 - h));
        o.ten_flips_by_bayes_rule = s.n === F0 && s.heads === h && T.near(s.mean, long.mean, 1e-6) && T.near(s.a, pr.a + h, 1e-12) && T.near(s.b, pr.b + F0 - h, 1e-12) && T.near(betaPdf(0.6, s.a, s.b), betaPdf(0.6, pr.a, pr.b) * 0.6 ** h * 0.4 ** (F0 - h) / long.area, 1e-6);
        const sd0 = s.sds[0]; T.press(0); o.one_more_flip = s.n === F0 + 1 && s.heads === h + f[F0] && s.means.length === F0 + 2;
        T.press(1); T.press(1); T.press(1); o.forty_flips_narrow_onto_the_truth = s.n === MAXF && s.sd < sd0 / 2 && Math.abs(s.mean - T0) < 3 * s.sd && T.near(s.sd, Math.sqrt(s.a * s.b / ((s.a + s.b) ** 2 * (s.a + s.b + 1))), 1e-12);
        T.dragTo(hp, new V3(X(0.3), 1, -1)); T.step(); const all = f.reduce((a, b) => a + b, 0);
        o.flat_prior_peaks_at_the_share_of_heads = s.prior.w === 0 && T.near(hp.p.z, SZ) && T.near(hp.p.y, Y0) && T.near((s.a - 1) / (s.a + s.b - 2), all / MAXF, 1e-12) && T.near(s.mean, (all + 1) / (MAXF + 2), 1e-12);
        T.dragTo(ht, new V3(X(0.2), 0, 1)); T.step(); const f2 = flips(1, 0.2); o.true_bias_sets_the_flips = s.bias === 0.2 && s.heads === f2.reduce((a, b) => a + b, 0) && s.heads < all && T.near(ht.p.y, -2.2) && T.near(ht.p.z, 0);
        T.press(0); o.start_again = s.n === 0 && s.seed === 2 && T.near(s.mean, 0.5, 1e-12) && s.means.length === 1;
        return o;
      },
    };
  },
};
