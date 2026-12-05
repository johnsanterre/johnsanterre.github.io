// Overfitting: a polynomial fitted to eight training points, on a wall. A higher degree always lowers the error on
// the training points, while the error on eight fresh points from the same curve falls and then climbs.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NP = 8, DEGS = [1, 2, 3, 5, 7], YW = 0, ZC = 0.9, NC = 160;
export const truth = x => 0.9 * Math.sin(1.6 * x);
const make = (seed, off) => { const r = rng(seed), out = []; for (let i = 0; i < NP; i++) { const x = -1.8 + 3.6 * (i + off + (r() - 0.5) * 0.5) / NP; out.push([x, truth(x) + (r() + r() - 1) * 0.35]); } return out; };
export const TRAIN = make(5, 0.5), TEST = make(6, 0.0);
// Least squares polynomial of degree d by the normal equations, with x scaled to [-1, 1] and a tiny ridge for safety.
export function polyfit(pts, d) {
  const m = d + 1, A = Array.from({ length: m }, () => new Array(m + 1).fill(0));
  for (const [x0, y] of pts) { const x = x0 / 2, p = []; for (let j = 0; j < m; j++) p.push(x ** j); for (let a = 0; a < m; a++) { for (let b = 0; b < m; b++) A[a][b] += p[a] * p[b]; A[a][m] += p[a] * y; } }
  for (let a = 0; a < m; a++) A[a][a] += 1e-10;
  for (let c = 0; c < m; c++) { let piv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r; [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j <= m; j++) A[r][j] -= f * A[c][j]; } }
  const coef = A.map((row, i) => row[m] / row[i]); return x => coef.reduce((a, c, j) => a + c * (x / 2) ** j, 0);
}
const rmse = (fn, pts) => Math.sqrt(pts.reduce((a, [x, y]) => a + (fn(x) - y) ** 2, 0) / pts.length);
export default {
  id: 'overfit', group: 'ML: training', title: 'Overfitting', blurb: 'A curve that fits its points too well misses new ones.',
  create(k) {
    const s = { di: 2, train: 0, test: 0, showTest: true, etrain: [], etest: [] };
    const frame = [-2, YW, ZC, 2, YW, ZC, -2, YW, ZC - 1.6, -2, YW, ZC + 1.6]; k.add(k.segs(frame, 0x9aa3b2, 0.5));
    const hs = TRAIN.map(([x, y]) => k.handle(new V3(x, YW, ZC + y), C.blue, { radius: 0.1, solid: true, constrain: v => { v.x = Math.max(-1.95, Math.min(1.95, v.x)); v.y = YW; v.z = Math.max(ZC - 1.5, Math.min(ZC + 1.5, v.z)); return v; } }));
    const tests = TEST.map(([x, y]) => { const b = k.ball(C.green, 0.07); b.position.set(x, YW - 0.02, ZC + y); return b; });
    const curve = k.dyn(NC, C.yellow, 1, true), truthLine = k.dyn(NC, 0xffffff, 0.3, true), miss = k.dyn(2 * NP, C.green, 0.8);
    for (let i = 0; i < NC; i++) { const x = -2 + 4 * i / (NC - 1); truthLine.put(i, new V3(x, YW + 0.01, ZC + truth(x))); } truthLine.flush(NC);
    return {
      hint: 'Change the degree. Move a blue training point. Green points are fresh data the curve never saw.',
      buttons: [{ label: () => 'Degree ' + DEGS[(s.di + 1) % DEGS.length], act: () => { s.di = (s.di + 1) % DEGS.length; } }],
      s, hs,
      chart: () => ({ title: 'Error against degree', xlabel: 'Degree of the polynomial', ylabel: 'Error', xticks: DEGS.map((d, i) => ({ i, label: String(d) })), xmax: DEGS.length - 1, ymaxMin: 0.5, ytop: 2,
        series: [{ name: 'Training points', color: css(C.blue), ys: s.etrain, dots: true, mark: s.di }, { name: 'Fresh points', color: css(C.green), ys: s.etest, dots: true, mark: s.di }] }),
      update() {
        const pts = hs.map(h => [h.p.x, h.p.z - ZC]), fn = polyfit(pts, DEGS[s.di]);
        for (let i = 0; i < NC; i++) { const x = -2 + 4 * i / (NC - 1); curve.put(i, new V3(x, YW - 0.01, ZC + Math.max(-1.7, Math.min(1.7, fn(x))))); } curve.flush(NC);
        TEST.forEach(([x, y], i) => { miss.put(2 * i, new V3(x, YW - 0.02, ZC + y)); miss.put(2 * i + 1, new V3(x, YW - 0.02, ZC + Math.max(-1.7, Math.min(1.7, fn(x))))); }); miss.flush(2 * NP);
        s.train = rmse(fn, pts); s.test = rmse(fn, TEST);
        DEGS.forEach((d, i) => { const g = i === s.di ? fn : polyfit(pts, d); s.etrain[i] = rmse(g, pts); s.etest[i] = rmse(g, TEST); }); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Degree', String(DEGS[s.di]), 140, '#e8eaee'); row('Error on training points', fmt(s.train, 3), 210, css(C.blue)); row('Error on fresh points', fmt(s.test, 3), 270, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = DEGS[s.di] >= 7 ? ['Degree 7 has eight numbers to set and passes through', 'all eight training points, so its training error is zero.', 'Between the points it swings wildly: it learned the', 'noise, and the fresh points show it.']
          : ['The faint white curve is the truth the points came from.', 'Each step up in degree lowers the training error.', 'The fresh-point error is the one that matters: it', 'shows whether the curve learned the pattern.'];
        t.forEach((l, i) => x.fillText(l, 44, 380 + 40 * i));
      },
      reset() { s.di = 2; TRAIN.forEach(([x, y], i) => hs[i].p.set(x, YW, ZC + y)); k.dirty(); },
      test(T) {
        const o = {}, errs = DEGS.map(d => { s.di = DEGS.indexOf(d); T.step(); return [s.train, s.test]; });
        o.train_falls = errs.every((e, i) => i === 0 || e[0] <= errs[i - 1][0] + 1e-9); o.degree7_interpolates = errs[4][0] < 1e-5;
        o.overfits = errs[4][1] > errs[2][1]; o.curve = errs.every((e, i) => T.near(e[0], s.etrain[i], 1e-9) && T.near(e[1], s.etest[i], 1e-9)); const line = polyfit([[0, 1], [1, 3], [2, 5]], 1); o.exact_line = T.near(line(3), 7, 1e-6);
        T.dragTo(hs[0], new V3(-1.5, 1, ZC + 1.0)); o.stays_on_wall = hs[0].p.y === YW;
        return o;
      },
    };
  },
};
