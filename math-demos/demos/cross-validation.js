// Cross-validation: thirty points dealt into five folds. Each fold takes a turn as the test set while a line is
// fitted to the other four. The five bars are the five test errors: any one of them alone can mislead, and their
// mean is the steadier number.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 30, K = 5, WY = 0.9, ZC = 1.25, BAR = 2, BY = -0.9, RY = -1.6, SHUF = 40, bx = j => -1.6 + 0.8 * j;
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const DATA = (() => { const r = rng(17), out = []; for (let i = 0; i < N; i++) { const x = -1.8 + 3.6 * r(), wild = r() < 0.15 ? 2.2 : 1; out.push({ x, y: Math.max(-0.78, Math.min(0.78, 0.3 * x + 0.2 * Math.sin(2.2 * x) + 0.2 * wild * gauss(r))) }); } return out; })();
// The fold of each point: the points are shuffled and dealt round five hands, so every fold gets six.
export function deal(n, kf, seed) { const r = rng(seed), order = Array.from({ length: n }, (_, i) => i), f = new Array(n); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } order.forEach((p, rank) => { f[p] = rank % kf; }); return f; }
export function fitLine(pts) { let n = pts.length, sx = 0, sy = 0, sxx = 0, sxy = 0; for (const p of pts) { sx += p.x; sy += p.y; sxx += p.x * p.x; sxy += p.x * p.y; } const a = (n * sxy - sx * sy) / (n * sxx - sx * sx); return { a, b: (sy - a * sx) / n }; }
export const rmse = (m, pts) => Math.sqrt(pts.reduce((s, p) => s + (m.a * p.x + m.b - p.y) ** 2, 0) / pts.length);
// For each fold: the line fitted without it, its error on the fold (test) and on the rest (train).
export const scores = (pts, f, kf) => Array.from({ length: kf }, (_, j) => { const tr = pts.filter((_, i) => f[i] !== j), m = fitLine(tr); return { m, test: rmse(m, pts.filter((_, i) => f[i] === j)), train: rmse(m, tr) }; });
const sd = v => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
// Over many shuffles: how much one fold's error moves, and how much the mean of five moves.
export function steadiness(pts, kf, count) { const one = [], mean = []; for (let s = 0; s < count; s++) { const sc = scores(pts, deal(pts.length, kf, 100 + s), kf).map(v => v.test); one.push(sc[0]); mean.push(sc.reduce((a, b) => a + b, 0) / kf); } return { one: sd(one), mean: sd(mean) }; }
export default {
  id: 'cross-validation', group: 'ML: evaluation', title: 'Cross-validation', blurb: 'Five folds, five scores, and how far they spread.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 1, fold: 2, f: deal(N, K, 1), sc: [], mean: 0, lo: 0, hi: 0, st: steadiness(DATA, K, SHUF), built: '' }, hist = [];   // hist: the five test errors of every shuffle so far
    const rail = k.rail(new V3(bx(0), RY, 0), new V3(bx(4), RY, 0)), hf = k.handle(rail.at(0.5), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: h => h.p.copy(rail.at(Math.round(rail.t(h.p) * (K - 1)) / (K - 1))) });
    k.add(k.segs([-2, WY, ZC, 2, WY, ZC, -2, WY, ZC - 0.8, -2, WY, ZC + 0.8], 0x9aa3b2, 0.5));
    const balls = DATA.map(p => { const b = k.ball(C.blue, 0.06); b.position.set(p.x, WY, ZC + p.y); return b; }), line = k.dyn(2, C.yellow, 1), miss = k.dyn(2 * N / K, C.green, 0.9), level = k.dyn(2, 0xffffff, 0.8), a = new V3();
    const geo = new THREE.BoxGeometry(0.4, 0.4, 1).translate(0, 0, 0.5), bars = Array.from({ length: K }, (_, j) => { const m = k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: C.grey, emissive: C.grey, emissiveIntensity: 0.25 }))); m.position.set(bx(j), BY, 0); k.label(String(j + 1), '#e8eaee', { size: 0.6, upright: true }).position.set(bx(j), RY, -0.32); return m; });
    const lm = k.label('mean', '#ffffff', { size: 0.55, wide: 1.2, px: 60, upright: true });
    return {
      hint: 'Slide the yellow ball to choose which fold is the test set. Shuffle deals the points into new folds.',
      buttons: [{ label: () => 'Shuffle folds', act: () => { s.seed++; s.f = deal(N, K, s.seed); hist.push(scores(DATA, s.f, K).map(v => v.test)); } }],
      s, hf, rail, hist,
      chart: () => ({ title: 'One fold against the mean of five', xlabel: 'Shuffles so far', ylabel: 'Test error', xmax: Math.max(8, hist.length - 1), ymax: 0.6, yn: 3,
        series: [{ name: 'Fold ' + (s.fold + 1) + ' alone', color: css(C.green), ys: hist.map(h => h[s.fold]), dots: true }, { name: 'Mean of the five folds', color: '#ffffff', ys: hist.map(h => h.reduce((p, q) => p + q, 0) / K), dots: true }] }),
      update() {
        s.fold = Math.round(rail.t(hf.p) * (K - 1)); const key = s.seed + ':' + s.fold; if (key === s.built) return; s.built = key;
        s.sc = scores(DATA, s.f, K); const t = s.sc.map(v => v.test); if (!hist.length) hist.push(t); const m = s.sc[s.fold].m; s.mean = t.reduce((p, q) => p + q, 0) / K; s.lo = Math.min(...t); s.hi = Math.max(...t);
        let n = 0; DATA.forEach((p, i) => { const test = s.f[i] === s.fold; balls[i].material.color.setHex(test ? C.green : C.blue); balls[i].scale.setScalar(test ? 1.35 : 1); if (test) { miss.put(n++, balls[i].position); miss.put(n++, a.set(p.x, WY, ZC + m.a * p.x + m.b)); } }); miss.flush(n);
        line.put(0, a.set(-1.9, WY, ZC + m.b - 1.9 * m.a)); line.put(1, a.set(1.9, WY, ZC + m.b + 1.9 * m.a)); line.flush(2);
        bars.forEach((b, j) => { b.scale.z = Math.max(0.01, BAR * t[j]); const c = j === s.fold ? C.green : C.grey; b.material.color.setHex(c); b.material.emissive.setHex(c); });
        level.put(0, a.set(-2, BY, BAR * s.mean)); level.put(1, a.set(2, BY, BAR * s.mean)); level.flush(2); lm.position.set(-2.05, BY, BAR * s.mean + 0.16); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 480, y); }, v = s.sc[s.fold]; if (!v) return;
        row('Test fold', (s.fold + 1) + ' of ' + K, 140, css(C.green)); row('Error on this fold', fmt(v.test, 3), 194, css(C.green)); row('Error on the other four', fmt(v.train, 3), 248, css(C.blue)); row('Mean of the five folds', fmt(s.mean, 3), 302, '#ffffff'); row('Lowest and highest fold', fmt(s.lo) + ' to ' + fmt(s.hi), 356);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The line is fitted to the 24 blue points and scored on', 'the 6 green ones it never saw; each fold takes a turn.', 'One split alone could have reported any of the bars.', 'Over ' + SHUF + ' shuffles one fold’s error moves by ±' + fmt(s.st.one, 3) + ',', 'and the mean of the five by only ±' + fmt(s.st.mean, 3) + '.'].forEach((l, i) => x.fillText(l, 44, 426 + 38 * i));
      },
      reset() { s.seed = 1; s.f = deal(N, K, 1); hist.length = 0; hf.p.copy(rail.at(0.5)); s.built = ''; k.dirty(); },
      test(T) {
        const o = {}, mean = v => v.reduce((p, q) => p + q, 0) / v.length, sizes = f => Array.from({ length: K }, (_, j) => f.filter(v => v === j).length);
        o.five_folds_of_six = s.fold === 2 && s.f.length === N && sizes(s.f).every(n => n === N / K);
        // the same line and the same error, from the textbook slope: covariance over variance, on the training points only
        const check = j => { const tr = DATA.filter((_, i) => s.f[i] !== j), te = DATA.filter((_, i) => s.f[i] === j), mx = mean(tr.map(p => p.x)), my = mean(tr.map(p => p.y)), sl = mean(tr.map(p => (p.x - mx) * (p.y - my))) / mean(tr.map(p => (p.x - mx) ** 2)), ic = my - sl * mx;
          return T.near(s.sc[j].m.a, sl, 1e-9) && T.near(s.sc[j].test, Math.sqrt(mean(te.map(p => (sl * p.x + ic - p.y) ** 2))), 1e-9) && T.near(s.sc[j].train, Math.sqrt(mean(tr.map(p => (sl * p.x + ic - p.y) ** 2))), 1e-9); };
        o.scores_recomputed = [0, 1, 2, 3, 4].every(check);
        const m = s.sc[2].m, res = p => m.a * p.x + m.b - p.y, tr = DATA.filter((_, i) => s.f[i] !== 2), te = DATA.filter((_, i) => s.f[i] === 2); o.test_fold_left_out_of_fit = Math.abs(tr.reduce((p, q) => p + res(q), 0)) < 1e-9 && Math.abs(te.reduce((p, q) => p + res(q), 0)) > 1e-3;
        const t = s.sc.map(v => v.test); o.mean_and_range = T.near(s.mean, mean(t), 1e-12) && s.lo === Math.min(...t) && s.hi === Math.max(...t) && s.hi > 1.3 * s.lo;
        T.dragTo(hf, new V3(-9, RY, 0.5)); T.step(); o.rail_low_end = s.fold === 0 && T.near(hf.p.x, bx(0)) && hf.p.z === 0; T.dragTo(hf, new V3(0.7, RY, 0)); T.step(); o.snaps_to_a_fold = s.fold === 4 - 1 && T.near(hf.p.x, bx(3)) && bars[3].material.color.getHex() === C.green;
        const old = s.f.slice(), oldMean = s.mean; T.press(0); T.step(); o.shuffle_redeals = s.seed === 2 && sizes(s.f).every(n => n === N / K) && s.f.some((v, i) => v !== old[i]) && s.mean !== oldMean && hist.length === 2 && hist[1].every((v, j) => v === s.sc[j].test);
        // the claim on the panel, counted again here: across the shuffles the mean of five moves less than half as much as one fold
        const one = [], five = []; for (let q = 0; q < SHUF; q++) { const sc = scores(DATA, deal(N, K, 100 + q), K).map(v => v.test); one.push(sc[0]); five.push(mean(sc)); }
        const dev = v => Math.sqrt(mean(v.map(w => (w - mean(v)) ** 2))); o.mean_is_steadier = T.near(s.st.one, dev(one), 1e-12) && T.near(s.st.mean, dev(five), 1e-12) && s.st.mean < 0.5 * s.st.one;
        return o;
      },
    };
  },
};
