// Precision and recall: sixty cases with a score each, twenty really positive (red, upper row) and forty really
// negative (blue, lower row). Everything at or right of the yellow threshold is called positive. The four pillars
// are the four counts of the confusion matrix, and sliding the threshold trades precision against recall.
import { THREE, C, css, fmt, rng, sigmoid, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NPOS = 20, NNEG = 40, WY = 1.2, X0 = -1.8, X1 = 1.8, ZN = 0.5, ZP = 1.3, RZ = 2.15, BINS = 30, PH = 0.022, NT = 50;
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export function sample(seed) { const r = rng(seed), out = []; for (let i = 0; i < NPOS + NNEG; i++) { const pos = i < NPOS; out.push({ pos, score: sigmoid((pos ? 1 : -1) + 1.1 * gauss(r)) }); } return out; }
// The four counts at a threshold t: a case is called positive when its score is t or more.
export function counts(cases, t) { const c = { tp: 0, fp: 0, fn: 0, tn: 0 }; for (const q of cases) c[q.score >= t ? (q.pos ? 'tp' : 'fp') : (q.pos ? 'fn' : 'tn')]++; return c; }
export const precision = c => c.tp + c.fp ? c.tp / (c.tp + c.fp) : NaN;   // of the cases called positive, the share that really are
export const recall = c => c.tp / (c.tp + c.fn);                           // of the real positives, the share that were caught
export default {
  id: 'confusion-matrix', group: 'ML: evaluation', title: 'Precision and recall', blurb: 'Slide a threshold; four counts trade off.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 1, t: 0.5, c: null, prec: 0, rec: 0, cases: sample(1), pr: [], rc: [], defined: 0, built: '' };
    const rail = k.rail(new V3(X0, WY, RZ), new V3(X1, WY, RZ)), ht = k.handle(rail.at(0.5), C.yellow, { radius: 0.13, constrain: rail.constrain });
    k.add(k.segs([X0, WY, ZN - 0.08, X1, WY, ZN - 0.08, X0, WY, ZP - 0.08, X1, WY, ZP - 0.08], 0x9aa3b2, 0.5));
    const lab = (t, c, x, z, wide = 2.6) => { const l = k.label(t, c, { size: 0.62, wide, px: 56, upright: true }); l.position.set(x, WY, z); return l; };
    lab('really positive', css(C.red), -1.15, ZP + 0.3); lab('really negative', css(C.blue), 1.15, ZN + 0.3); lab('score 0', '#9aa3b2', X0, 0.22, 1.4); lab('score 1', '#9aa3b2', X1, 0.22, 1.4);
    const yes = lab('called positive', css(C.yellow), 0, RZ, 2.6), no = lab('called negative', '#9aa3b2', 0, RZ, 2.6);
    const tint = { true: [new THREE.Color(C.red), new THREE.Color(C.red).multiplyScalar(0.38)], false: [new THREE.Color(C.blue), new THREE.Color(C.blue).multiplyScalar(0.38)] };
    const dots = s.cases.map(() => k.ball(C.white, 0.055)), cut = k.dyn(2, C.yellow, 1), a = new V3();
    // the confusion matrix as four pillars: called positive on the right like the wall, really positive at the front
    const geo = new THREE.BoxGeometry(0.62, 0.62, 1).translate(0, 0, 0.5), CELLS = [['tp', 0.5, -1.3, true, 0], ['fn', -0.5, -1.3, true, 1], ['fp', 0.5, -0.45, false, 0], ['tn', -0.5, -0.45, false, 1]];
    const pillars = CELLS.map(([key, x, y, pos, dim]) => { const c = tint[pos][dim], m = k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.3 }))); m.position.set(x, y, 0); k.label(key.toUpperCase(), '#e8eaee', { size: 0.7, upright: true }).position.set(x + Math.sign(x) * 0.62, y, 0.16); return m; });
    function place() { const stack = {}; s.cases.forEach((q, i) => { const b = Math.min(BINS - 1, Math.floor(q.score * BINS)), key = b + (q.pos ? 'p' : 'n'), n = stack[key] = (stack[key] || 0) + 1; dots[i].position.set(X0 + (X1 - X0) * q.score, WY - 0.02, (q.pos ? ZP : ZN) + 0.115 * (n - 1)); });
      s.pr = []; s.rc = []; s.defined = 0; for (let i = 0; i <= NT; i++) { const c = counts(s.cases, i / NT); s.rc.push(recall(c)); if (c.tp + c.fp) { s.pr.push(precision(c)); s.defined = i + 1; } } }
    place();
    return {
      hint: 'Slide the yellow ball along the top of the wall to move the threshold.',
      buttons: [{ label: () => 'New sample', act: () => { s.seed++; s.cases = sample(s.seed); place(); s.built = ''; } }],
      s, ht, rail, pillars,
      chart: () => ({ title: 'Precision and recall', xlabel: 'Threshold', ylabel: 'Share', xmax: NT, ymax: 1, yn: 4, xticks: [0, 0.25, 0.5, 0.75, 1].map(v => ({ i: v * NT, label: String(v) })),
        series: [{ name: 'Precision', color: css(C.green), ys: s.pr, n: s.defined, mark: Math.round(s.t * NT) < s.defined ? Math.round(s.t * NT) : -1 }, { name: 'Recall', color: css(C.pink), ys: s.rc, mark: Math.round(s.t * NT) }] }),
      update() {
        s.t = rail.t(ht.p); const x = ht.p.x; yes.position.set(x + 0.95, WY, RZ); no.position.set(x - 0.95, WY, RZ);
        const key = s.seed + ':' + s.t; if (key === s.built) return; s.built = key;
        const c = s.c = counts(s.cases, s.t); s.prec = precision(c); s.rec = recall(c);
        s.cases.forEach((q, i) => { dots[i].material.color.copy(tint[q.pos][q.score >= s.t ? 0 : 1]); });
        cut.put(0, a.set(x, WY - 0.02, RZ)); cut.put(1, a.set(x, WY - 0.02, 0.3)); cut.flush(2);
        pillars.forEach((m, j) => { const h = PH * c[CELLS[j][0]]; m.scale.z = Math.max(0.004, h); }); k.dirty();
      },
      draw(x) {
        const c = s.c; if (!c) return; const called = c.tp + c.fp;
        x.font = '36px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Threshold  ' + fmt(s.t), 44, 138);
        x.font = '26px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('called positive', 300, 186); x.fillText('called negative', 530, 186);
        const line = (label, col, y, l1, n1, l2, n2) => { x.font = '30px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(l1 + '  ' + n1, 300, y); x.fillText(l2 + '  ' + n2, 530, y); };
        line('really positive', css(C.red), 232, 'TP', c.tp, 'FN', c.fn); line('really negative', css(C.blue), 280, 'FP', c.fp, 'TN', c.tn);
        const rate = (label, col, y, text) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.font = '32px ' + SERIF; x.fillText(text, 230, y); };
        rate('Precision', css(C.green), 344, 'TP / (TP + FP) = ' + (called ? c.tp + ' / ' + called + ' = ' + fmt(s.prec) : 'nothing to divide by')); rate('Recall', css(C.pink), 396, 'TP / (TP + FN) = ' + c.tp + ' / ' + NPOS + ' = ' + fmt(s.rec));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (!called ? ['Nothing is called positive, so there are no false', 'alarms and precision has nothing to divide by.', 'Recall is zero: every real positive is missed.']
          : c.fn === 0 ? ['Every real positive is caught, so recall is 1. The', 'price is the false positives (FP) called with them:', 'at threshold 0 precision is just the share of', 'positives among all the cases.']
          : ['Precision asks how many of the cases called positive', 'really are. Recall asks how many of the real positives', 'were caught. Raising the threshold can only lower', 'recall; it usually raises precision, but not always.']).forEach((l, i) => x.fillText(l, 44, 458 + 38 * i));
      },
      reset() { ht.p.copy(rail.at(0.5)); if (s.seed !== 1) { s.seed = 1; s.cases = sample(1); place(); } s.built = ''; k.dirty(); },
      test(T) {
        const o = {}, cs = s.cases, n = f => cs.filter(f).length, c = s.c, t = s.t;
        o.starts_at_half = T.near(t, 0.5, 1e-12) && cs.length === NPOS + NNEG && n(q => q.pos) === NPOS;
        o.counts_recounted = c.tp === n(q => q.pos && q.score >= t) && c.fp === n(q => !q.pos && q.score >= t) && c.fn === n(q => q.pos && q.score < t) && c.tn === n(q => !q.pos && q.score < t);
        o.counts_add_up = c.tp + c.fn === NPOS && c.fp + c.tn === NNEG && c.tp > 0 && c.fp > 0 && c.fn > 0;
        o.precision_and_recall = T.near(s.prec, c.tp / (c.tp + c.fp), 1e-12) && T.near(s.rec, c.tp / NPOS, 1e-12) && T.near(pillars[0].scale.z, PH * c.tp, 1e-12) && T.near(pillars[3].scale.z, PH * c.tn, 1e-12);
        T.dragTo(ht, new V3(-9, 0, 0)); T.step(); o.threshold_zero_calls_all = s.t === 0 && s.rec === 1 && T.near(s.prec, NPOS / (NPOS + NNEG), 1e-12) && s.c.tn === 0 && s.c.fn === 0 && ht.p.y === WY && ht.p.z === RZ;
        T.dragTo(ht, rail.at(1)); T.step(); o.threshold_one_calls_none = s.c.tp + s.c.fp === 0 && s.rec === 0 && Number.isNaN(s.prec) && s.c.tn === NNEG;
        let falls = true, dips = false; for (let i = 1; i <= NT; i++) { if (s.rc[i] > s.rc[i - 1]) falls = false; if (i < s.defined && s.pr[i] < s.pr[i - 1] - 1e-12) dips = true; } o.recall_never_rises = falls && s.rc[0] === 1 && s.rc[NT] === 0; o.precision_can_dip = dips;
        const at = i => { const tp = n(q => q.pos && q.score >= i / NT), all = n(q => q.score >= i / NT); return [tp / all, tp / NPOS]; }; o.chart_recounted = [5, 20, 30].every(i => T.near(s.pr[i], at(i)[0], 1e-12) && T.near(s.rc[i], at(i)[1], 1e-12)) && s.defined <= NT && s.pr.length === s.defined && n(q => q.score >= s.defined / NT) === 0;
        const first = cs[0].score; T.press(0); o.new_sample = s.seed === 2 && s.cases[0].score !== first && s.cases.filter(q => q.pos).length === NPOS;
        return o;
      },
    };
  },
};
