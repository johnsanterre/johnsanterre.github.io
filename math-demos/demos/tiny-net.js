// A tiny network: two inputs, four tanh units, one output, trained live on four points. The four points start as
// XOR, which no single straight cut can fit; the faint lines on the floor are where each hidden unit switches.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, HID = 4, ZT = 1.5, LR = 0.03;
// Two training steps a frame (it was 25 until 2026-12-05): XOR then takes about half a second to learn, so the
// surface is seen moving into place and the error curve on the chart has a shape instead of a single drop.
const PER_FRAME = 2;
const XOR = [[1, 1, 0], [-1, -1, 0], [1, -1, 1], [-1, 1, 1]];
export function init(seed) { const r = rng(seed), g = () => (r() * 2 - 1) * 1.2; return { W: Array.from({ length: HID }, () => [g(), g()]), b: Array.from({ length: HID }, g), V: Array.from({ length: HID }, g), c: 0, m: null, v: null, t: 0 }; }
export function out(n, x, y) { let o = n.c; for (let j = 0; j < HID; j++) o += n.V[j] * Math.tanh(n.W[j][0] * x + n.W[j][1] * y + n.b[j]); return o; }
const flat = n => [...n.W.flat(), ...n.b, ...n.V, n.c];
const unflat = (n, p) => { for (let j = 0; j < HID; j++) { n.W[j][0] = p[2 * j]; n.W[j][1] = p[2 * j + 1]; n.b[j] = p[2 * HID + j]; n.V[j] = p[3 * HID + j]; } n.c = p[4 * HID]; };
export const lossOf = (n, pts) => pts.reduce((a, [x, y, t]) => a + (out(n, x, y) - t) ** 2, 0) / pts.length;
// Adam steps on the mean squared error, with gradients by backpropagation.
export function train(n, pts, steps) {
  const P = flat(n); if (!n.m) { n.m = P.map(() => 0); n.v = P.map(() => 0); }
  for (let s = 0; s < steps; s++) {
    const g = P.map(() => 0);
    for (const [x, y, t] of pts) {
      const h = n.W.map((w, j) => Math.tanh(w[0] * x + w[1] * y + n.b[j])), e = 2 * (n.c + h.reduce((a, hj, j) => a + n.V[j] * hj, 0) - t) / pts.length;
      for (let j = 0; j < HID; j++) { const d = e * n.V[j] * (1 - h[j] * h[j]); g[2 * j] += d * x; g[2 * j + 1] += d * y; g[2 * HID + j] += d; g[3 * HID + j] += e * h[j]; } g[4 * HID] += e;
    }
    n.t++; for (let i = 0; i < P.length; i++) { n.m[i] = 0.9 * n.m[i] + 0.1 * g[i]; n.v[i] = 0.999 * n.v[i] + 0.001 * g[i] * g[i]; P[i] -= LR * (n.m[i] / (1 - 0.9 ** n.t)) / (Math.sqrt(n.v[i] / (1 - 0.999 ** n.t)) + 1e-8); }
    unflat(n, P);
  }
}
export default {
  id: 'tiny-net', group: 'ML: neural networks', title: 'A tiny network learns XOR', blurb: 'Four hidden units bend a surface through four points.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 1, net: init(1), loss: 0, playing: true };
    const hs = XOR.map(([x, y, t]) => k.handle(new V3(x, y, t * ZT), t ? C.red : C.blue, { radius: 0.12, solid: true, constrain: v => { v.x = Math.max(-1.9, Math.min(1.9, v.x)); v.y = Math.max(-1.9, Math.min(1.9, v.y)); v.z = Math.max(0, Math.min(ZT, v.z)); return v; } }));
    const surf = k.liveSurface({ n: 34, opacity: 0.7 }), lo = new THREE.Color(C.blue), hi = new THREE.Color(C.red), cuts = k.dyn(2 * HID, 0xffffff, 0.45), stems = k.dyn(8, 0xffffff, 0.35);
    const pts = () => hs.map(h => [h.p.x, h.p.y, h.p.z / ZT]);
    const hist = [], HIST = 360;                       // the error after each frame's steps, latest last (about five seconds)
    return {
      hint: 'Move any ball; up and down changes its target. The network keeps training as you move.',
      buttons: [{ label: () => s.playing ? 'Pause' : 'Train', act: () => { s.playing = !s.playing; } }, { label: () => 'New start', act: () => { s.seed++; s.net = init(s.seed); s.playing = true; hist.length = 0; } }],
      s, hs, hist,
      chart: () => ({ title: 'Squared error while it trains', xlabel: 'Training steps, latest on the right', ylabel: 'Error, on a log scale', log: true, floor: 1e-4, ymaxMin: 1, xticks: [], xmax: HIST - 1,
        series: [{ name: 'Squared error', color: '#e8eaee', ys: hist }], lines: [{ y: 1e-3, color: css(C.green), name: 'Learned, 0.001' }] }),
      update() {
        const P = pts(); if (s.playing) train(s.net, P, PER_FRAME); s.loss = lossOf(s.net, P);
        if (s.playing || s.loss !== hist[hist.length - 1]) { hist.push(s.loss); if (hist.length > HIST) hist.shift(); }
        surf.set((x, y) => ZT * Math.max(-0.3, Math.min(1.3, out(s.net, x, y))), (x, y, z, c) => c.lerpColors(lo, hi, Math.max(0, Math.min(1, z / ZT))));
        s.net.W.forEach((w, j) => { const n2 = w[0] * w[0] + w[1] * w[1], b = s.net.b[j]; if (n2 < 1e-6) { cuts.put(2 * j, new V3()); cuts.put(2 * j + 1, new V3()); return; }
          const px = -b * w[0] / n2, py = -b * w[1] / n2, d = new V3(-w[1], w[0], 0).normalize().multiplyScalar(3); cuts.put(2 * j, new V3(px - d.x, py - d.y, 0.01)); cuts.put(2 * j + 1, new V3(px + d.x, py + d.y, 0.01)); });
        cuts.flush(2 * HID); hs.forEach((h, i) => { stems.put(2 * i, new V3(h.p.x, h.p.y, 0)); stems.put(2 * i + 1, h.p); }); stems.flush(8); k.dirty();
      },
      draw(x) {
        x.font = '40px ' + SERIF; x.fillStyle = s.loss < 1e-3 ? '#83c167' : '#e8eaee'; x.fillText('Squared error  ' + fmt(s.loss, 4), 44, 140);
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Steps  ' + s.net.t, 44, 196);
        hs.forEach((h, i) => { x.fillStyle = css(h.color); x.fillText('target ' + fmt(h.p.z / ZT) + '   output ' + fmt(out(s.net, h.p.x, h.p.y)), 44, 250 + 46 * i); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each hidden unit is a soft step across one white line.', 'The output adds four of them, which is enough to', 'raise two opposite corners and keep the others low.'].forEach((l, i) => x.fillText(l, 44, 470 + 38 * i));
      },
      reset() { s.seed = 1; s.net = init(1); s.playing = true; hist.length = 0; XOR.forEach(([x, y, t], i) => hs[i].p.set(x, y, t * ZT)); k.dirty(); },
      test(T) {
        const o = {}; T.step(300); o.learns_xor = s.loss < 1e-3 && XOR.every(([x, y, t]) => Math.abs(out(s.net, x, y) - t) < 0.05);
        o.curve = hist.length > 300 && hist.length <= HIST && hist[hist.length - 1] === s.loss; T.press(1); T.step(40); o.curve_has_shape = hist.length === 41 && hist[0] > 0.05 && hist.filter(v => v > 1e-3).length >= 10;
        const m = init(3), f0 = lossOf(m, XOR); train(m, XOR, 1); o.one_step_lowers = lossOf(m, XOR) < f0;
        T.press(0); o.paused = !s.playing; const t0 = s.net.t, h0 = hist.length; T.step(3); o.stays_paused = s.net.t === t0 && hist.length === h0; T.press(1); o.new_start = s.playing && s.net.t <= 50;
        return o;
      },
    };
  },
};
