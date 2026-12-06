// Vanishing gradients: two chains of eight units, every unit feeding the next through the same weight w. A column
// shows how far the output moves when that unit's value is nudged. Each layer back multiplies it by w times the
// unit's slope: a sigmoid's slope is at most 1/4, so its chain fades; a ReLU that is on has slope 1.
import { THREE, C, css, fmt, sigmoid, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, L = 8, WMIN = 0.5, WMAX = 2, X0 = 0.7, TOP = 1.9;
// One unit: a sigmoid centred so that a value of 1/2 stays 1/2, or a ReLU.
const act = (kind, w, h) => kind === 'relu' ? Math.max(0, w * h) : sigmoid(w * (h - 0.5));
// The output of the chain when layer `from` holds the value h.
export function run(kind, w, h, from = 0) { for (let l = from; l < L; l++) h = act(kind, w, h); return h; }
// The values h[0..L], each unit's slope, and g[l] = d(output)/d(h[l]) by the chain rule, from the output back.
export function chain(kind, w, x = X0) {
  const h = [x], slope = []; for (let l = 0; l < L; l++) { const a = act(kind, w, h[l]); h.push(a); slope.push(kind === 'relu' ? (a > 0 ? 1 : 0) : a * (1 - a)); }
  const g = new Array(L + 1); g[L] = 1; for (let l = L - 1; l >= 0; l--) g[l] = g[l + 1] * w * slope[l]; return { h, slope, g };
}
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sci = v => { if (v === 0) return '0'; if (v >= 0.01 && v < 1000) return fmt(v, v < 10 ? 2 : 0); const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(1) + ' × 10' + (e < 0 ? '⁻' : '') + String(Math.abs(e)).split('').map(d => SUP[d]).join(''); };
export default {
  id: 'vanishing-gradient', group: 'ML: neural networks', title: 'Vanishing gradients', blurb: 'Each layer back multiplies the gradient again.',
  create(k) {
    k.refGrid(2);
    const s = { w: 1, sig: chain('sigmoid', 1), rel: chain('relu', 1) }, rail = k.rail(new V3(-1.2, -1.6, 0), new V3(1.2, -1.6, 0)), X = l => -1.8 + 3.6 * l / L;
    const wh = k.handle(rail.at(0.5), C.yellow, { constrain: rail.constrain }), wl = k.label('w', css(C.yellow), { size: 0.7 });
    const box = new THREE.BoxGeometry(0.2, 0.2, 1).translate(0, 0, 0.5), cap = new THREE.BoxGeometry(0.26, 0.26, 0.03);
    const row = (y, c) => { k.add(k.segs([X(0), y, 0.02, X(L), y, 0.02], c, 0.7)); return Array.from({ length: L + 1 }, (_, l) => { const m = k.add(new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: c }))); m.position.set(X(l), y, 0); m.cap = k.add(new THREE.Mesh(cap, new THREE.MeshBasicMaterial({ color: 0xffffff }))); m.cap.position.set(X(l), y, TOP); return m; }); };
    const sigC = row(-0.5, C.pink), relC = row(0.7, C.green), back = k.arrow(C.grey, { shaft: 0.02, head: 0.2, headR: 0.07 }); back.set(new V3(1.6, 0.1, 0.02), new V3(-1.6, 0.1, 0.02));
    const lab = (t, c, x, y, z) => k.label(t, c, { size: 0.5, wide: 2, upright: true }).position.set(x, y, z);
    lab('sigmoid', css(C.pink), 0, -0.95, 0.12); lab('ReLU', css(C.green), 0, 0.7, 2.18); lab('input', '#9aa3b2', -1.8, -0.95, 0.12); lab('output', '#9aa3b2', 1.8, -0.95, 0.12);
    return {
      hint: 'Slide the yellow ball to set the weight w that joins each unit to the next.',
      s, wh, rail,
      chart: () => ({ title: 'Gradient size, layer by layer', xlabel: 'Layers back from the output (sizes on a log scale)', log: true, ymin: 1e-8, ymax: 1e3, xmax: L,
        series: [{ name: 'Sigmoid chain', color: css(C.pink), ys: s.sig.g.slice().reverse(), dots: true }, { name: 'ReLU chain', color: css(C.green), ys: s.rel.g.slice().reverse(), dots: true }] }),
      update() {
        let w = WMIN * (WMAX / WMIN) ** rail.t(wh.p); if (Math.abs(Math.log(w)) < 0.03) w = 1; s.w = w; s.sig = chain('sigmoid', w); s.rel = chain('relu', w); wl.position.set(wh.p.x, wh.p.y, 0.42);
        for (const [cols, c] of [[sigC, s.sig], [relC, s.rel]]) cols.forEach((m, l) => { m.scale.z = Math.max(1e-3, Math.min(TOP, c.g[l])); m.cap.visible = c.g[l] > TOP; }); k.dirty();
      },
      draw(x) {
        const row = (label, a, b, y) => { x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillStyle = css(C.pink); x.fillText(a, 400, y); x.fillStyle = css(C.green); x.fillText(b, 590, y); };
        x.font = '30px ' + SANS; x.fillStyle = css(C.pink); x.fillText('Sigmoid', 400, 128); x.fillStyle = css(C.green); x.fillText('ReLU', 590, 128); x.fillStyle = css(C.yellow); x.font = '34px ' + SERIF; x.fillText('w = ' + fmt(s.w), 44, 128);
        row('Slope of a unit', 'at most ¼', '1', 180); row('Factor each layer', fmt(s.sig.g[0] ** (1 / L), 3), fmt(s.rel.g[0] ** (1 / L), 3), 230); row('After 4 layers', sci(s.sig.g[L - 4]), sci(s.rel.g[L - 4]), 280); row('At the input', sci(s.sig.g[0]), sci(s.rel.g[0]), 330);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A column is how far the output moves when that unit', 'is nudged. Each layer further back multiplies it by w', 'times a unit’s slope. A sigmoid’s slope is never above', '¼, so its factor is at most w/4, eight times over.', 'A ReLU that is on has slope 1, so its factor is w.']
          .concat(s.w === 1 ? ['With w = 1 the ReLU gradient arrives whole.'] : s.w > 1 ? ['Above 1 it grows instead (white caps: off the scale).'] : ['Below 1 it fades too, but far more slowly.']).forEach((l, i) => { if (i === 5) x.fillStyle = css(C.green); x.fillText(l, 44, 392 + 38 * i); });
      },
      reset() { wh.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-3, fd = (kind, w, h, from) => (run(kind, w, h + e, from) - run(kind, w, h - e, from)) / (2 * e), rel = (a, b) => Math.abs(a - b) <= 5e-6 * Math.abs(b);
        T.step(); o.w_is_one = s.w === 1 && s.rel.g.every(g => g === 1) && T.near(s.rel.h[L], X0) && s.sig.g[0] < 0.25 ** L + 1e-12 && s.sig.g[0] > 0.2 ** L;
        o.chain_rule_matches_nudging = [0.5, 0.8, 1, 1.5, 2].every(w => ['sigmoid', 'relu'].every(kind => { const c = chain(kind, w); return [0, 3, 6, 7].every(l => rel(c.g[l], fd(kind, w, c.h[l], l))); }));
        o.sigmoid_factor_at_most_w_over_4 = [0.5, 1, 1.7, 2].every(w => { const c = chain('sigmoid', w); return c.g.every((g, l) => l === L || g / c.g[l + 1] <= w / 4 + 1e-12); });
        o.steepest_case = rel(chain('sigmoid', 1.6, 0.5).g[0], 0.4 ** L) && rel(chain('relu', 1.6).g[0], 1.6 ** L);
        T.dragTo(wh, rail.at(1)); o.w_two_grows = T.near(s.w, 2) && s.rel.g[0] === 256 && relC[0].cap.visible && T.near(relC[0].scale.z, TOP) && s.sig.g[0] <= 0.5 ** L;
        T.dragTo(wh, new V3(-9, 0, 2)); o.w_half_both_fade = T.near(s.w, 0.5) && T.near(wh.p.y, -1.6) && rel(s.rel.g[0], 0.5 ** L) && s.sig.g[0] < 1e-7 && !relC[0].cap.visible;
        T.dragTo(wh, rail.at(0.51)); o.snaps_to_one = s.w === 1 && T.near(sigC[L - 1].scale.z, s.sig.g[L - 1]) && T.near(sigC[L].scale.z, 1);
        return o;
      },
    };
  },
};
