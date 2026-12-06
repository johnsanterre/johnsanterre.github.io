// Learning curves: the error on the training points and on fresh validation points, against how many training
// points there are, averaged over thirty draws of the data. A flexible curve starts with a wide gap that more data
// closes; a straight line is stuck far above the noise however much data it gets.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NS = Array.from({ length: 15 }, (_, i) => 12 + 4 * i), NMAX = 68, REP = 30, NV = 200, SIG = 0.25, WY = 0.6, ZC = 1.0, SY = 0.7, NC = 160, I0 = 2;
const MODELS = [{ name: 'Flexible (degree 6)', deg: 6 }, { name: 'Simple (a straight line)', deg: 1 }];
export const truth = x => 0.8 * Math.sin(2 * x);
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export function sample(seed, n) { const r = rng(seed), out = []; for (let i = 0; i < n; i++) { const x = -1.8 + 3.6 * r(); out.push({ x, y: truth(x) + SIG * gauss(r) }); } return out; }
// Least squares polynomial of degree d. The powers are replaced by Chebyshev polynomials of x / 2, which keeps the equations well behaved.
export function polyfit(pts, d) {
  const m = d + 1, A = Array.from({ length: m }, () => new Array(m + 1).fill(0)), basis = x => { const u = x / 2, t = [1, u]; for (let j = 2; j < m; j++) t.push(2 * u * t[j - 1] - t[j - 2]); return t; };
  for (const p of pts) { const t = basis(p.x); for (let a = 0; a < m; a++) { for (let b = 0; b < m; b++) A[a][b] += t[a] * t[b]; A[a][m] += t[a] * p.y; } }
  for (let c = 0; c < m; c++) { let piv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r; [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < m; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j <= m; j++) A[r][j] -= f * A[c][j]; } }
  const coef = A.map((row, i) => row[m] / row[i]); return x => { const t = basis(x); let s = 0; for (let j = 0; j < m; j++) s += coef[j] * t[j]; return s; };
}
export const rmse = (f, pts) => Math.sqrt(pts.reduce((s, p) => s + (f(p.x) - p.y) ** 2, 0) / pts.length);
export const POOLS = Array.from({ length: REP }, (_, r) => sample(500 + r, NMAX)), VAL = sample(999, NV);
// The two curves for one model: for each size n, fit the first n points of every draw and average the two errors.
export function curves(deg) { const train = [], val = []; for (const n of NS) { let a = 0, b = 0; for (const pool of POOLS) { const pts = pool.slice(0, n), f = polyfit(pts, deg); a += rmse(f, pts); b += rmse(f, VAL); } train.push(a / REP); val.push(b / REP); } return { train, val }; }
export default {
  id: 'learning-curves', group: 'ML: evaluation', title: 'Learning curves', blurb: 'More data closes the gap, if the model can bend.',
  create(k) {
    k.refGrid(2);
    const s = { mi: 0, idx: I0, w: 0, cur: MODELS.map(m => curves(m.deg)), one: [0, 0], built: '' }, clampZ = v => ZC + Math.max(-1, Math.min(1, SY * v));
    const rail = k.rail(new V3(-1.6, -1.6, 0), new V3(1.6, -1.6, 0)), hn = k.handle(rail.at(I0 / (NS.length - 1)), C.yellow, { radius: 0.13, constrain: rail.constrain });
    k.label('training points', '#e8eaee', { size: 0.6, wide: 3, px: 56, upright: true }).position.set(0, -1.6, -0.32);
    k.add(k.segs([-2, WY, ZC, 2, WY, ZC, -2, WY, ZC - 1, -2, WY, ZC + 1], 0x9aa3b2, 0.5));
    const tr = []; for (let i = 0; i < NC; i++) for (const u of [i, i + 1]) { const x = -1.9 + 3.8 * u / NC; tr.push(x, WY + 0.01, clampZ(truth(x))); } k.add(k.segs(tr, 0xffffff, 0.35));
    const mat = new THREE.Matrix4(), blob = (c, r, n) => { const m = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: c }), n)); m.frustumCulled = false; return m; };
    const dots = blob(C.blue, 0.055, NMAX), vdots = blob(C.green, 0.03, 50), curve = k.dyn(NC, C.yellow, 1, true), a = new V3();
    VAL.slice(0, 50).forEach((p, i) => vdots.setMatrixAt(i, mat.makeTranslation(p.x, WY + 0.02, clampZ(p.y))));
    return {
      hint: 'Slide the yellow ball to change how many training points the curve is fitted to.',
      buttons: [{ label: () => s.mi ? 'Flexible model' : 'Simple model', act: () => { s.mi = 1 - s.mi; } }, { label: () => 'New draw', act: () => { s.w = (s.w + 1) % REP; } }],
      s, hn, rail,
      chart: () => ({ title: 'Error against the amount of data', xlabel: 'Training points', ylabel: 'Error, averaged over ' + REP + ' draws', xmax: NS.length - 1, ymax: 1.5, yn: 3, xticks: [12, 28, 44, 60, 68].map(n => ({ i: (n - 12) / 4, label: String(n) })),
        series: [{ name: 'Validation, other model', color: '#9aa3b2', ys: s.cur[1 - s.mi].val, faint: true }, { name: 'Training', color: css(C.blue), ys: s.cur[s.mi].train, mark: s.idx }, { name: 'Validation', color: css(C.green), ys: s.cur[s.mi].val, mark: s.idx }], lines: [{ y: SIG, color: '#e8eaee', name: 'Noise in the data' }] }),
      update() {
        s.idx = Math.round(rail.t(hn.p) * (NS.length - 1)); const key = [s.mi, s.idx, s.w].join(); if (key === s.built) return; s.built = key;
        const n = NS[s.idx], pts = POOLS[s.w].slice(0, n), f = polyfit(pts, MODELS[s.mi].deg); s.one = [rmse(f, pts), rmse(f, VAL)];
        pts.forEach((p, i) => dots.setMatrixAt(i, mat.makeTranslation(p.x, WY, clampZ(p.y)))); dots.count = n; dots.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < NC; i++) { const x = -1.9 + 3.8 * i / (NC - 1); curve.put(i, a.set(x, WY - 0.01, clampZ(f(x)))); } curve.flush(NC); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 430, y); }, c = s.cur[s.mi], t = c.train[s.idx], v = c.val[s.idx];
        x.font = '36px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText(MODELS[s.mi].name + ', ' + NS[s.idx] + ' training points', 44, 138);
        row('Training error', fmt(t, 3), 196, css(C.blue)); row('Validation error', fmt(v, 3), 248, css(C.green)); row('Gap between them', fmt(v - t, 3), 300); row('Noise in the data', fmt(SIG, 3), 352, '#9aa3b2');
        x.font = '24px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('Averages of ' + REP + ' draws. The draw on the wall alone: ' + fmt(s.one[0]) + ', ' + fmt(s.one[1]) + '.', 44, 398);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.mi ? ['A straight line cannot follow the bends of the white', 'curve. Its two errors meet early, far above the noise,', 'and stay there. More data does not help a model that', 'is too simple; it needs a model that can bend.']
          : v - t > 0.15 ? ['With few points the flexible curve hugs them (low', 'training error) and swings between them (high error', 'on the green validation points). That wide gap is', 'the sign that more data will help.']
          : ['More data has closed the gap: the flexible curve can', 'no longer chase each point, so both errors settle', 'near the noise in the data, the best any model can', 'do on fresh points.']).forEach((l, i) => x.fillText(l, 44, 452 + 38 * i));
      },
      reset() { s.mi = 0; s.w = 0; hn.p.copy(rail.at(I0 / (NS.length - 1))); s.built = ''; k.dirty(); },
      test(T) {
        const o = {}, mean = v => v.reduce((p, q) => p + q, 0) / v.length, L = NS.length - 1, F = s.cur[0], S = s.cur[1];
        const line = polyfit([[0, 1], [1, 3], [-1, -1], [0.5, 2]].map(([x, y]) => ({ x, y })), 1); o.fits_an_exact_line = T.near(line(1.5), 4, 1e-9);
        const seven = POOLS[0].slice(0, 7), f7 = polyfit(seven, 6); o.seven_points_fitted_exactly = seven.every(p => Math.abs(f7(p.x) - p.y) < 1e-6) && rmse(f7, VAL) > 2 * SIG;
        // the straight line's curve, worked out again with the textbook slope (covariance over variance)
        const lineAt = n => { let a = 0, b = 0; for (const pool of POOLS) { const p = pool.slice(0, n), mx = mean(p.map(q => q.x)), my = mean(p.map(q => q.y)), sl = mean(p.map(q => (q.x - mx) * (q.y - my))) / mean(p.map(q => (q.x - mx) ** 2)), g = x => my + sl * (x - mx); a += rmse(g, p); b += rmse(g, VAL); } return [a / REP, b / REP]; };
        o.line_curve_recomputed = [0, 6, L].every(i => { const [a, b] = lineAt(NS[i]); return T.near(S.train[i], a, 1e-9) && T.near(S.val[i], b, 1e-9); });
        o.starts_flexible_20_points = s.mi === 0 && NS[s.idx] === 20 && F.val[s.idx] - F.train[s.idx] > 0.15;
        o.flexible_gap_closes = F.val[L] - F.train[L] < 0.3 * (F.val[I0] - F.train[I0]) && Math.abs(F.val[L] - SIG) < 0.05 && F.train[L] < SIG && F.train[L] > F.train[0];
        o.simple_stays_high = S.val[L] > 1.5 * SIG && S.train[L] > 1.5 * SIG && Math.abs(S.val[L] - S.val[6]) < 0.02 && S.val[L] - S.train[L] < 0.05;
        o.validation_above_training = NS.every((_, i) => F.val[i] > F.train[i] && S.val[i] > S.train[i]);
        const d = POOLS[0].slice(0, 20), f = polyfit(d, 6); o.wall_draw_errors = T.near(s.one[0], rmse(f, d), 1e-12) && T.near(s.one[1], rmse(f, VAL), 1e-12) && dots.count === 20;
        T.dragTo(hn, new V3(9, -1.6, 0.4)); T.step(); o.rail_top_is_68 = NS[s.idx] === 68 && dots.count === 68 && hn.p.z === 0; T.dragTo(hn, rail.at(0)); T.step(); o.rail_low_is_12 = NS[s.idx] === 12;
        T.press(0); o.simple_button = s.mi === 1 && T.near(s.one[0], rmse(polyfit(POOLS[0].slice(0, 12), 1), POOLS[0].slice(0, 12)), 1e-12); const before = s.one[0]; T.press(1); o.new_draw = s.w === 1 && s.one[0] !== before;
        return o;
      },
    };
  },
};
