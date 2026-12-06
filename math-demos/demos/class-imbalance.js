// Rare classes: six hundred cases stacked by score, positives red and negatives blue. Cases at or above the yellow
// threshold are called positive and step forward. When positives are rare, a threshold so high that nothing is
// called positive still scores a high accuracy, and it finds none of them.
import { THREE, C, css, fmt, rng, Phi, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 600, D = 1.0, SD = 0.6, WY = 0.7, BINS = 48, X0 = -2, W = 4 / BINS, PMIN = 0.01, PMAX = 0.5, TY = -0.5, RY = -1.7, tAt = i => X0 + 4 * i / BINS;
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
// Each case has a rank u (it is positive when u is below the share of positives, so the count is exact) and its own noise z.
export const CASES = (() => { const r = rng(31), rank = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rank[i], rank[j]] = [rank[j], rank[i]]; } return rank.map(k => ({ u: (k + 0.5) / N, z: gauss(r) })); })();
export const scoreOf = (q, pi) => Math.max(-1.9, Math.min(1.9, (q.u < pi ? D / 2 : -D / 2) + SD * q.z));
export function counts(pi, t) { const c = { tp: 0, fp: 0, fn: 0, tn: 0 }; for (const q of CASES) { const pos = q.u < pi; c[scoreOf(q, pi) >= t ? (pos ? 'tp' : 'fp') : (pos ? 'fn' : 'tn')]++; } return c; }
export const measures = c => ({ acc: (c.tp + c.tn) / N, rec: c.tp / (c.tp + c.fn), prec: c.tp + c.fp ? c.tp / (c.tp + c.fp) : NaN, no: (c.fp + c.tn) / N });   // no: the accuracy of always saying no
// The same three measures on endless data, from the two bell curves and the share of positives (for thresholds inside ±1.9).
export const theory = (pi, t) => { const tpr = 1 - Phi((t - D / 2) / SD), fpr = 1 - Phi((t + D / 2) / SD); return { acc: pi * tpr + (1 - pi) * (1 - fpr), rec: tpr, prec: pi * tpr / (pi * tpr + (1 - pi) * fpr) }; };
export default {
  id: 'class-imbalance', group: 'ML: evaluation', title: 'Rare classes', blurb: 'High accuracy that finds nothing.',
  create(k) {
    k.refGrid(2);
    const s = { pi: 0, ti: 0, t: 0, c: null, m: null, ac: [], rc: [], pr: [], defined: 0, built: '', built2: -1 };
    const trail = k.rail(new V3(-2, TY, 0), new V3(2, TY, 0)), ht = k.handle(trail.at(0.5), C.yellow, { radius: 0.13, constrain: trail.constrain });
    const rrail = k.rail(new V3(-1.6, RY, 0), new V3(1.6, RY, 0)), hp = k.handle(rrail.at(0.5), C.red, { radius: 0.13, constrain: rrail.constrain });
    const lab = (t, c, x, y, z, wide) => k.label(t, c, { size: 0.55, wide, px: 56, upright: true }).position.set(x, y, z);
    lab('threshold', css(C.yellow), -1.55, TY, -0.28, 1.8); lab('share of positives: 1% to 50%', css(C.red), 0, RY, -0.3, 4.6); lab('low score', '#9aa3b2', -1.6, WY, -0.22, 1.8); lab('high score', '#9aa3b2', 1.6, WY, -0.22, 1.8);
    const mat = new THREE.Matrix4(), col = new THREE.Color(), tint = [new THREE.Color(C.red), new THREE.Color(C.blue)], cubes = k.add(new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.043), new THREE.MeshBasicMaterial({ color: 0xffffff }), N)); cubes.frustumCulled = false;
    const cut = k.dyn(4, C.yellow, 1), a = new V3(), bin = new Int16Array(N), lvl = new Int16Array(N);
    return {
      hint: 'Slide the yellow ball to set the threshold and the red ball to set how rare the positives are.',
      buttons: [{ label: () => 'Always say no', act: () => { ht.p.copy(trail.at(1)); } }],
      s, ht, hp, trail, rrail,
      chart: () => ({ title: 'Three measures against the threshold', xlabel: 'Threshold', ylabel: 'Share', xmax: BINS, ymax: 1, yn: 4, xticks: [-2, -1, 0, 1, 2].map(v => ({ i: (v - X0) / W, label: String(v) })),
        series: [{ name: 'Accuracy', color: '#ffffff', ys: s.ac, mark: s.ti }, { name: 'Recall', color: css(C.pink), ys: s.rc, mark: s.ti }, { name: 'Precision', color: css(C.green), ys: s.pr, n: s.defined, mark: s.ti < s.defined ? s.ti : -1 }], lines: [{ y: s.m ? s.m.no : 0, color: '#9aa3b2', name: 'Always saying no' }] }),
      update() {
        s.pi = PMIN * (PMAX / PMIN) ** rrail.t(hp.p); s.ti = Math.round(trail.t(ht.p) * BINS); s.t = tAt(s.ti);
        if (s.pi !== s.built2) {                        // a new rarity: stack the cases again (positives at the foot of each column) and redraw the curves
          s.built2 = s.pi; s.built = ''; const fill = new Int16Array(BINS);
          for (const want of [true, false]) CASES.forEach((q, i) => { if ((q.u < s.pi) !== want) return; bin[i] = Math.min(BINS - 1, Math.floor((scoreOf(q, s.pi) - X0) / W)); lvl[i] = fill[bin[i]]++; });
          s.ac = []; s.rc = []; s.pr = []; s.defined = 0; for (let i = 0; i <= BINS; i++) { const m = measures(counts(s.pi, tAt(i))); s.ac.push(m.acc); s.rc.push(m.rec); if (!Number.isNaN(m.prec)) { s.pr.push(m.prec); s.defined = i + 1; } }
        }
        if (String(s.ti) === s.built) return; s.built = String(s.ti); s.c = counts(s.pi, s.t); s.m = measures(s.c);
        CASES.forEach((q, i) => { const yes = bin[i] >= s.ti; cubes.setMatrixAt(i, mat.makeTranslation(X0 + (bin[i] + 0.5) * W, WY - (yes ? 0.32 : 0), 0.05 + 0.05 * (lvl[i] + 0.5))); cubes.setColorAt(i, col.copy(tint[q.u < s.pi ? 0 : 1]).multiplyScalar(yes ? 1 : 0.4)); });
        cubes.instanceMatrix.needsUpdate = true; cubes.instanceColor.needsUpdate = true;
        cut.put(0, a.set(s.t, TY, 0)); cut.put(1, a.set(s.t, WY - 0.16, 0)); cut.put(2, a); cut.put(3, a.set(s.t, WY - 0.16, 2)); cut.flush(4); k.dirty();
      },
      draw(x) {
        const c = s.c, m = s.m; if (!c) return; const pos = c.tp + c.fn, called = c.tp + c.fp;
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 330, y); };
        row('Positives', pos + ' of ' + N + '  (' + fmt(100 * pos / N, 1) + '%)', 138, css(C.red)); row('Called positive', String(called), 188, css(C.yellow));
        row('Accuracy', fmt(m.acc, 3), 248, '#ffffff'); row('Recall', c.tp + ' of ' + pos + ' = ' + fmt(m.rec), 298, css(C.pink)); row('Precision', called ? c.tp + ' of ' + called + ' = ' + fmt(m.prec) : 'nothing was called', 348, css(C.green)); row('Always saying no', fmt(m.no, 3) + ' accuracy', 398, '#9aa3b2');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (!called ? ['This model says no to every case. It is right ' + fmt(100 * m.acc, 1) + '%', 'of the time, and it finds none of the ' + pos + ' positives.', 'Accuracy alone cannot tell it from a good model.']
          : m.acc < m.no ? ['This threshold finds ' + c.tp + ' of the ' + pos + ' positives, yet its', 'accuracy is below that of always saying no. Accuracy', 'counts every case alike, and most cases are', 'negative: read recall and precision beside it.']
          : ['Accuracy is above that of always saying no. With', 'rare positives it can only get there by calling very', 'few cases positive; with balanced classes accuracy', 'is a fair summary again.']).forEach((l, i) => x.fillText(l, 44, 458 + 38 * i));
      },
      reset() { ht.p.copy(trail.at(0.5)); hp.p.copy(rrail.at(0.5)); s.built = ''; k.dirty(); },
      test(T) {
        const o = {}, score = (q, pi) => Math.max(-1.9, Math.min(1.9, (q.u < pi ? 0.5 : -0.5) + SD * q.z)), n = f => CASES.filter(f).length, c = s.c, pi = s.pi, t = s.t;
        o.starts_rare_at_zero = t === 0 && s.ti === BINS / 2 && T.near(pi, Math.sqrt(PMIN * PMAX), 1e-12) && c.tp + c.fn === Math.round(N * pi) && c.tp + c.fn === n(q => q.u < pi);
        o.counts_recounted = c.tp === n(q => q.u < pi && score(q, pi) >= t) && c.fp === n(q => q.u >= pi && score(q, pi) >= t) && c.tn === n(q => q.u >= pi && score(q, pi) < t) && c.tp + c.fp + c.fn + c.tn === N;
        o.three_measures = T.near(s.m.acc, (c.tp + c.tn) / N, 1e-12) && T.near(s.m.rec, c.tp / (c.tp + c.fn), 1e-12) && T.near(s.m.prec, c.tp / (c.tp + c.fp), 1e-12);
        const before = s.m; o.useful_but_below_always_no = before.rec > 0.6 && before.acc < before.no && T.near(before.no, 1 - Math.round(N * pi) / N, 1e-12);
        T.press(0); T.step(); o.always_no_wins_on_accuracy = s.t === 2 && s.c.tp + s.c.fp === 0 && s.m.rec === 0 && Number.isNaN(s.m.prec) && T.near(s.m.acc, s.m.no, 1e-12) && s.m.acc > 0.9 && s.m.acc > before.acc + 0.05;
        o.chart_recounted = [10, 24, 30].every(i => { const tt = -2 + 4 * i / BINS, tp = n(q => q.u < pi && score(q, pi) >= tt), all = n(q => score(q, pi) >= tt), tn = n(q => q.u >= pi && score(q, pi) < tt); return T.near(s.ac[i], (tp + tn) / N, 1e-12) && T.near(s.rc[i], tp / Math.round(N * pi), 1e-12) && T.near(s.pr[i], tp / all, 1e-12); }) && s.ac.length === BINS + 1 && s.pr.length === s.defined;
        T.dragTo(ht, new V3(0.01, 3, 1)); T.dragTo(hp, new V3(9, RY, 0)); T.step(); const th = theory(0.5, 0);
        o.balanced_matches_the_bells = T.near(s.pi, 0.5, 1e-12) && s.t === 0 && ht.p.y === TY && ht.p.z === 0 && Math.abs(s.m.acc - th.acc) < 0.04 && Math.abs(s.m.rec - th.rec) < 0.05 && Math.abs(s.m.prec - th.prec) < 0.05 && T.near(s.m.no, 0.5, 1e-12) && s.m.acc > s.m.no + 0.2;
        T.dragTo(hp, new V3(-9, RY, 0)); T.step(); o.one_in_a_hundred = T.near(s.pi, PMIN, 1e-12) && s.c.tp + s.c.fn === 6 && T.near(s.m.no, 0.99, 1e-12) && s.m.acc < s.m.no;
        T.dragTo(ht, new V3(-9, TY, 0)); T.step(); o.always_yes = s.c.fn + s.c.tn === 0 && s.m.rec === 1 && T.near(s.m.prec, 0.01, 1e-12) && T.near(s.m.acc, 0.01, 1e-12);
        return o;
      },
    };
  },
};
