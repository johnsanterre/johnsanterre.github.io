// Gradient boosting for a curve: the yellow staircase is a sum of small trees (one cut each). Under it are the
// leftovers, each point's gap from the sum so far. The next tree is fitted to the leftovers and a share of it is
// added, so the training error falls with every tree.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NP = 16, YW = 0.3, ZT = 1.05, ZB = -1.05, MAXM = 40, RATES = [1, 0.3], NC = 240;
const truth = x => 0.65 * Math.sin(1.7 * x) + 0.1 * x;
const START = (() => { const r = rng(21), out = []; for (let i = 0; i < NP; i++) { const x = -1.7 + 3.4 * (i + 0.5 + (r() - 0.5) * 0.6) / NP; out.push([x, truth(x) + (r() + r() - 1) * 0.22]); } return out; })();
// The best tree with one cut for the leftovers rs: a level on each side (the mean there), at the cut that leaves the least squared error.
export function stump(xs, rs) {
  const o = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]), n = o.length, tot = rs.reduce((a, b) => a + b, 0); let best = null, sl = 0;
  for (let j = 1; j < n; j++) { sl += rs[o[j - 1]]; if (xs[o[j]] === xs[o[j - 1]]) continue; const gain = sl * sl / j + (tot - sl) ** 2 / (n - j); if (!best || gain > best.gain + 1e-12) best = { gain, t: (xs[o[j - 1]] + xs[o[j]]) / 2, a: sl / j, b: (tot - sl) / (n - j) }; }
  return best || { t: Infinity, a: tot / n, b: tot / n };
}
export const leaf = (h, x) => x < h.t ? h.a : h.b;
// m rounds from the mean of ys: fit a tree to the leftovers, add nu times it. hist holds the training error after 0, 1, ..., m trees.
export function boost(xs, ys, m, nu) {
  const n = xs.length, f0 = ys.reduce((a, b) => a + b, 0) / n, F = new Array(n).fill(f0), trees = [], rmse = () => Math.sqrt(ys.reduce((a, y, i) => a + (y - F[i]) ** 2, 0) / n), hist = [rmse()];
  for (let t = 0; t < m; t++) { const h = stump(xs, ys.map((y, i) => y - F[i])); trees.push(h); xs.forEach((x, i) => { F[i] += nu * leaf(h, x); }); hist.push(rmse()); }
  return { f0, trees, F, hist };
}
export const predict = (model, nu, x) => model.trees.reduce((a, h) => a + nu * leaf(h, x), model.f0);
export default {
  id: 'gradient-boosting', group: 'ML: models', title: 'Gradient boosting', blurb: 'Each small tree fits what the sum still gets wrong.',
  create(k) {
    const s = { m: 0, ri: 0, rmse: 0, model: null, next: null, res: [] }, clampZ = v => Math.max(-0.95, Math.min(0.95, v));
    k.add(k.segs([-2, YW, ZT, 2, YW, ZT, -2, YW, ZB, 2, YW, ZB, -2, YW, ZT - 0.95, -2, YW, ZT + 0.95, -2, YW, ZB - 0.95, -2, YW, ZB + 0.95], 0x9aa3b2, 0.5));
    const hs = START.map(([x, y]) => k.handle(new V3(x, YW, ZT + y), C.blue, { radius: 0.09, solid: true, constrain: v => { v.x = Math.max(-1.95, Math.min(1.95, v.x)); v.y = YW; v.z = ZT + clampZ(v.z - ZT); return v; } }));
    k.label('points and the sum of trees', css(C.yellow), { size: 0.75, wide: 4.4, px: 52, upright: true }).position.set(-0.9, YW, ZT + 1.02);
    k.label('leftovers and the next tree', css(C.pink), { size: 0.75, wide: 4.4, px: 52, upright: true }).position.set(-0.9, YW, ZB + 1.0);
    const sum = k.dyn(NC, C.yellow, 1, true), nxt = k.dyn(NC, C.pink, 1, true), gaps = k.dyn(2 * NP, C.blue, 0.6), stems = k.dyn(2 * NP, 0xffffff, 0.5), dots = hs.map(() => k.ball(C.white, 0.05)), a = new V3();
    return {
      hint: 'Press Add tree and watch the leftovers shrink. Move any blue point and every tree is fitted again.',
      buttons: [{ label: () => s.m < MAXM ? 'Add tree' : 'Start again', act: () => { s.m = s.m < MAXM ? s.m + 1 : 0; } }, { label: () => 'Rate ' + RATES[1 - s.ri], act: () => { s.ri = 1 - s.ri; } }],
      s, hs,
      chart: () => ({ title: 'Training error after each tree', xlabel: 'Trees added', ylabel: 'Error on the training points', xmax: MAXM, ymaxMin: 0.5,
        series: [{ name: 'Training error', color: css(C.yellow), ys: s.model ? s.model.hist : [0], dots: true }] }),
      update() {
        const xs = hs.map(h => h.p.x), ys = hs.map(h => h.p.z - ZT), nu = RATES[s.ri], model = s.model = boost(xs, ys, s.m, nu);
        s.res = ys.map((y, i) => y - model.F[i]); s.next = stump(xs, s.res); s.rmse = model.hist[s.m];
        for (let i = 0; i < NC; i++) { const x = -2 + 4 * i / (NC - 1); sum.put(i, a.set(x, YW - 0.01, ZT + clampZ(predict(model, nu, x)))); nxt.put(i, a.set(x, YW - 0.01, ZB + clampZ(leaf(s.next, x)))); } sum.flush(NC); nxt.flush(NC);
        xs.forEach((x, i) => { gaps.put(2 * i, hs[i].p); gaps.put(2 * i + 1, a.set(x, YW, ZT + clampZ(model.F[i]))); stems.put(2 * i, a.set(x, YW, ZB)); stems.put(2 * i + 1, a.set(x, YW, ZB + clampZ(s.res[i]))); dots[i].position.copy(a); }); gaps.flush(2 * NP); stems.flush(2 * NP);
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); }, h = s.next; if (!h) return;
        row('Trees added', s.m + ' of ' + MAXM, 140); row('Learning rate', String(RATES[s.ri]), 194); row('Training error', fmt(s.rmse, 3), 248, css(C.yellow));
        x.font = '30px ' + SERIF; x.fillStyle = css(C.pink); x.fillText('Next tree: ' + fmt(h.a) + ' left of x = ' + fmt(h.t) + ', ' + fmt(h.b) + ' right of it', 44, 306);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.m === 0 ? ['The sum starts as a flat line at the mean of the points.', 'The white dots below are the leftovers: each point’s', 'gap above or below the yellow sum. The pink tree is', 'the best single cut through the leftovers. For squared', 'error the leftovers are the downhill direction of the', 'loss: that is the gradient in the name.']
          : ['Each tree is fitted to the leftovers of the sum before', 'it, never to the points themselves. The learning rate', 'is the share of each tree that is added. Every tree', 'lowers the training error, so the sum can end up', 'fitting the noise as well as the pattern.']).forEach((l, i) => x.fillText(l, 44, 374 + 38 * i));
      },
      reset() { s.m = 0; s.ri = 0; START.forEach(([x, y], i) => hs[i].p.set(x, YW, ZT + y)); k.dirty(); },
      test(T) {
        const o = {}, xs = () => hs.map(h => h.p.x), ys = () => hs.map(h => h.p.z - ZT), mean = v => v.reduce((p, w) => p + w, 0) / v.length, X = xs(), Y = ys();
        o.starts_at_the_mean = s.m === 0 && T.near(s.model.f0, mean(Y), 1e-12) && T.near(s.rmse, Math.sqrt(mean(Y.map(y => (y - mean(Y)) ** 2))), 1e-12);
        const st = stump([0, 1, 2, 3], [1, 1, 5, 5]); o.stump_known_case = st.t === 1.5 && st.a === 1 && st.b === 5;
        // no cut tried here leaves less squared error than the cut the demo chose
        const sse = (c, R) => { const L = R.filter((_, i) => X[i] < c), G = R.filter((_, i) => X[i] >= c), e = g => g.reduce((p, w) => p + (w - mean(g)) ** 2, 0); return (L.length ? e(L) : 0) + (G.length ? e(G) : 0); }, R0 = s.res.slice();
        o.next_tree_is_best_cut = X.every(c => sse(s.next.t, R0) <= sse(c, R0) + 1e-12) && sse(s.next.t, R0) < sse(-9, R0);
        const t0 = s.next.t; T.press(0); const side = c => mean(Y.filter((_, i) => (X[i] < t0) === c)); o.first_tree_gives_side_means = s.m === 1 && X.every((x, i) => T.near(s.model.F[i], side(x < t0), 1e-12));
        T.press(1); for (let i = 0; i < 11; i++) T.press(0); const H = s.model.hist, nu = 0.3;
        o.error_never_rises = RATES[s.ri] === nu && s.m === 12 && H.length === 13 && H.every((v, i) => i === 0 || v < H[i - 1]);
        // squared error falls by exactly nu (2 - nu) times the mean square of the tree that was added
        o.drop_formula = s.model.trees.every((h, j) => T.near(H[j] ** 2 - H[j + 1] ** 2, nu * (2 - nu) * mean(X.map(x => leaf(h, x) ** 2)), 1e-12));
        o.leftovers_sum_to_zero = Math.abs(s.res.reduce((p, w) => p + w, 0)) < 1e-9 && T.near(s.rmse, Math.sqrt(mean(Y.map((y, i) => (y - predict(s.model, nu, X[i])) ** 2))), 1e-12);
        T.dragTo(hs[5], new V3(hs[5].p.x, 2, ZT + 5)); T.step(); const H2 = s.model.hist; o.stays_on_wall = hs[5].p.y === YW && T.near(hs[5].p.z, ZT + 0.95); o.refitted_after_move = H2.length === 13 && H2[0] > H[0] && H2.every((v, i) => i === 0 || v < H2[i - 1]);
        T.press(1); while (s.m < MAXM) T.press(0); o.forty_trees = s.m === MAXM && s.rmse < 0.25 * s.model.hist[0]; T.press(0); o.start_again = s.m === 0 && s.model.hist.length === 1;
        return o;
      },
    };
  },
};
