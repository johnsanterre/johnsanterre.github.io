// Attention: a query arrow scores each of five keys by a dot product, softmax turns the scores into weights, and
// the output is the weighted average of the keys' values (here each value is the key's own position, the pink ball).
import { THREE, C, css, fmt, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NK = 5, SCALES = [1, 3, 0.3], KCOL = [C.blue, C.green, C.red, C.teal, C.grey];
const KEYS = [[1.4, 0.6, 0.5], [-1.2, 1.0, 0.8], [0.2, -1.5, 1.2], [-0.8, -0.9, -0.9], [1.0, 1.3, -1.0]];
export function attend(q, keys, scale) { const sc = keys.map(k => q.dot(k) * scale / Math.sqrt(3)), m = Math.max(...sc), e = sc.map(v => Math.exp(v - m)), t = e.reduce((a, b) => a + b); const w = e.map(v => v / t), out = new V3(); keys.forEach((k, i) => out.addScaledVector(k, w[i])); return { sc, w, out }; }
export default {
  id: 'attention', group: 'ML: neural networks', title: 'Attention weights', blurb: 'A query picks which keys to listen to, softly.',
  create(k) {
    k.refGrid(2);
    const s = { si: 0, r: null }, O = new V3();
    const q = k.handle(new V3(1.2, 0.4, 0.6), C.yellow, { radius: 0.13, constrain: v => clampBox(v, 2) });
    const ks = KEYS.map((p, i) => k.handle(new V3(...p), KCOL[i], { radius: 0.11, constrain: v => clampBox(v, 2) }));
    const qa = k.arrow(C.yellow), ka = ks.map((h, i) => k.arrow(KCOL[i], { shaft: 0.02, head: 0.16, headR: 0.06, opacity: 0.6 }));
    const cores = ks.map((h, i) => k.ball(KCOL[i], 0.1)), outB = k.ball(C.pink, 0.12), spokes = ks.map(() => k.dyn(2, C.pink, 0.9));
    return {
      hint: 'Move the yellow ball to aim the query, or move any key. The pink ball is the output.',
      buttons: [{ label: () => 'Sharpness ×' + SCALES[(s.si + 1) % SCALES.length], act: () => { s.si = (s.si + 1) % SCALES.length; } }],
      s, q, ks,
      update() {
        const r = s.r = attend(q.p, ks.map(h => h.p), SCALES[s.si]); qa.set(O, q.p); outB.position.copy(r.out);
        ks.forEach((h, i) => { ka[i].set(O, h.p); cores[i].position.copy(h.p); cores[i].scale.setScalar(0.25 + 1.6 * Math.sqrt(r.w[i])); spokes[i].put(0, r.out); spokes[i].put(1, h.p); spokes[i].flush(2); spokes[i].obj.material.opacity = Math.min(1, 0.08 + r.w[i]); });
        k.dirty();
      },
      draw(x) {
        const r = s.r; if (!r) return; x.font = '30px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('Key', 44, 132); x.fillText('Score', 200, 132); x.fillText('Weight', 360, 132);
        r.w.forEach((w, i) => { const y = 180 + 54 * i; x.font = '34px ' + SERIF; x.fillStyle = css(KCOL[i]); x.fillText(String(i + 1), 60, y); x.fillText(fmt(r.sc[i]), 200, y); x.fillText(fmt(w, 3), 360, y); x.fillStyle = '#2a2f38'; x.fillRect(500, y - 28, 220, 30); x.fillStyle = css(KCOL[i]); x.fillRect(500, y - 28, 220 * w, 30); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Score = query · key / √3, times the sharpness.', 'Weights are the softmax of the scores, so they sum', 'to one. The output always lies among the keys, pulled', 'toward the keys that point the way the query does.'].forEach((l, i) => x.fillText(l, 44, 470 + 38 * i));
      },
      reset() { s.si = 0; q.p.set(1.2, 0.4, 0.6); KEYS.forEach((p, i) => ks[i].p.set(...p)); k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.sums_to_one = T.near(s.r.w.reduce((a, b) => a + b), 1, 1e-12);
        T.dragTo(q, new V3(0, 0, 0)); T.step(); const mean = new V3(); ks.forEach(h => mean.addScaledVector(h.p, 1 / NK)); o.zero_query_averages = s.r.w.every(w => T.near(w, 0.2)) && s.r.out.distanceTo(mean) < 1e-9;
        T.dragTo(q, ks[2].p.clone().multiplyScalar(1.5)); T.press(0); T.step(); o.sharp_picks_key3 = SCALES[s.si] === 3 && s.r.w[2] > 0.7 && s.r.w.indexOf(Math.max(...s.r.w)) === 2;
        return o;
      },
    };
  },
};
