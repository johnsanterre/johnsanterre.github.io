// Threshold and ROC curve: a classifier's scores for negative cases (blue) and positive cases (red) overlap.
// Sliding the threshold trades true positives against false alarms; the ROC curve on the floor is every such trade.
import { THREE, C, css, fmt, Phi, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SD = 0.6, SEPS = [{ name: 'Clear', d: 2.4 }, { name: 'Medium', d: 1.2 }, { name: 'Hard', d: 0.4 }], WY = 1.0, HZ = 2.4, RX = [-1, 1], RYY = [-2.3, -0.3], NC = 120;
const pdf = (x, m) => Math.exp(-((x - m) ** 2) / (2 * SD * SD)) / (SD * Math.sqrt(2 * Math.PI));
export const rates = (t, d) => ({ tpr: 1 - Phi((t - d / 2) / SD), fpr: 1 - Phi((t + d / 2) / SD) });
export const auc = d => Phi(d / (SD * Math.SQRT2));
const toRoc = (fpr, tpr) => new V3(RX[0] + (RX[1] - RX[0]) * fpr, RYY[0] + (RYY[1] - RYY[0]) * tpr, 0.01);
export default {
  id: 'roc', group: 'ML: data and probability', title: 'Threshold and ROC curve', blurb: 'Slide the cut-off and trade hits against false alarms.',
  create(k) {
    const s = { si: 1, t: 0, r: null };
    const rail = k.rail(new V3(-2, WY, 0), new V3(2, WY, 0)), ht = k.handle(rail.at(0.5), C.yellow, { radius: 0.13, constrain: rail.constrain });
    k.add(k.segs([-2, WY, 0, 2, WY, 0, RX[0], RYY[0], 0, RX[1], RYY[0], 0, RX[1], RYY[0], 0, RX[1], RYY[1], 0, RX[1], RYY[1], 0, RX[0], RYY[1], 0, RX[0], RYY[1], 0, RX[0], RYY[0], 0, RX[0], RYY[0], 0, RX[1], RYY[1], 0], 0x9aa3b2, 0.5));
    const neg = k.dyn(NC, C.blue, 1, true), pos = k.dyn(NC, C.red, 1, true), cut = k.dyn(2, C.yellow, 1), roc = k.dyn(NC, C.yellow, 0.9, true), dot = k.ball(C.yellow, 0.09);
    const fillN = k.dyn(2 * NC, C.blue, 0.35), fillP = k.dyn(2 * NC, C.red, 0.35);
    const lf = k.label('false alarms', '#9aa3b2', { size: 0.6, wide: 2.4, px: 54, upright: true }), lt = k.label('hits', '#9aa3b2', { size: 0.6, wide: 1.2, px: 54, upright: true });
    lf.position.set(0, RYY[0] - 0.25, 0.05); lt.position.set(RX[0] - 0.4, (RYY[0] + RYY[1]) / 2, 0.05);
    return {
      hint: 'Slide the yellow ball along the wall to move the threshold. The yellow dot shows it on the ROC curve.',
      buttons: [{ label: () => SEPS[(s.si + 1) % SEPS.length].name + ' case', act: () => { s.si = (s.si + 1) % SEPS.length; } }],
      s, ht,
      update() {
        const d = SEPS[s.si].d; s.t = -2 + 4 * rail.t(ht.p); s.r = rates(s.t, d);
        let a = 0, b = 0;
        for (let i = 0; i < NC; i++) { const x = -2 + 4 * i / (NC - 1), zn = Math.min(HZ, 2.2 * pdf(x, -d / 2)), zp = Math.min(HZ, 2.2 * pdf(x, d / 2)); neg.put(i, new V3(x, WY, zn)); pos.put(i, new V3(x, WY - 0.01, zp));
          if (x >= s.t) { fillN.put(a++, new V3(x, WY + 0.01, 0)); fillN.put(a++, new V3(x, WY + 0.01, zn)); fillP.put(b++, new V3(x, WY - 0.02, 0)); fillP.put(b++, new V3(x, WY - 0.02, zp)); }
          const r = rates(-3.5 + 7 * i / (NC - 1), d); roc.put(i, toRoc(r.fpr, r.tpr)); }
        neg.flush(NC); pos.flush(NC); roc.flush(NC); fillN.flush(a); fillP.flush(b);
        cut.put(0, new V3(s.t, WY, 0)); cut.put(1, new V3(s.t, WY, HZ)); cut.flush(2); dot.position.copy(toRoc(s.r.fpr, s.r.tpr)); k.dirty();
      },
      draw(x) {
        const r = s.r; if (!r) return; const d = SEPS[s.si].d, prec = r.tpr / (r.tpr + r.fpr + 1e-12);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Threshold', fmt(s.t), 136, css(C.yellow)); row('Hit rate (positives caught)', fmt(r.tpr, 3), 190, css(C.red)); row('False alarm rate', fmt(r.fpr, 3), 244, css(C.blue));
        row('Precision', fmt(prec, 3), 298); row('Area under the curve', fmt(auc(d), 3), 352, '#83c167');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Every threshold is one point on the curve. The area', 'under it is the chance that a random positive scores', 'above a random negative: 0.5 is guessing, 1 is perfect.', 'The threshold decides which mistake you would', 'rather make.'].forEach((l, i) => x.fillText(l, 44, 420 + 38 * i));
      },
      reset() { s.si = 1; ht.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.symmetric_at_zero = T.near(s.t, 0) && T.near(s.r.tpr, 1 - s.r.fpr, 1e-9);
        o.auc_formula = T.near(auc(1.2), 0.92135, 1e-4) && T.near(auc(0), 0.5, 1e-9);
        let area = 0, prev = rates(-6, 1.2); for (let i = 1; i <= 4000; i++) { const r = rates(-6 + 12 * i / 4000, 1.2); area += (prev.fpr - r.fpr) * (prev.tpr + r.tpr) / 2; prev = r; } o.auc_matches_curve = T.near(area, auc(1.2), 1e-4);
        T.dragTo(ht, new V3(-5, WY, 0)); T.step(); o.lowest_catches_all = s.r.tpr > 0.99 && s.r.fpr > 0.9;
        T.press(0); T.step(); o.harder = SEPS[s.si].name === 'Hard' && auc(SEPS[s.si].d) < 0.7;
        return o;
      },
    };
  },
};
