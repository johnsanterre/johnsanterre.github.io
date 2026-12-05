// Logistic regression: red and blue points on the floor, and the S-shaped surface of the probability of red,
// trained again by gradient steps every frame, so it follows the points as the viewer moves them.
import { THREE, C, fmt, rng, clampBox, sigmoid, clipLine, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 6, HZ = 1.6, LAM = 0.01;
// Three training steps a frame (it was 30 until 2026-12-05), so the surface is seen following the points and the
// log loss on the chart falls as a curve instead of a single drop.
const PER_FRAME = 3;
const SETS = [{ name: 'Apart', gap: 0.95, spread: 0.55 }, { name: 'Overlapping', gap: 0.3, spread: 0.85 }];
function points(n) {
  const r = rng(70 + n), g = SETS[n], out = [];
  for (let i = 0; i < 2 * N; i++) { const red = i < N, sx = red ? 1 : -1; out.push({ red, p: new V3(sx * g.gap + (r() * 2 - 1) * g.spread, (r() * 2 - 1) * 1.4 + sx * 0.3, 0) }); }
  return out;
}
// Full-batch gradient steps on the mean log loss plus a small L2 penalty on the two weights.
export function fit(pts, w, steps, lr = 0.6) {
  for (let s = 0; s < steps; s++) {
    let g0 = 0, g1 = 0, g2 = 0;
    for (const q of pts) { const e = sigmoid(w[0] * q.x + w[1] * q.y + w[2]) - (q.red ? 1 : 0); g0 += e * q.x; g1 += e * q.y; g2 += e; }
    const n = pts.length; w[0] -= lr * (g0 / n + LAM * w[0]); w[1] -= lr * (g1 / n + LAM * w[1]); w[2] -= lr * g2 / n;
  }
}
export default {
  id: 'logistic', group: 'ML: models', title: 'Logistic regression', blurb: 'The probability of red, as a surface that learns.',
  create(k) {
    k.refGrid(2);
    const s = { set: 0, w: [0, 0, 0], loss: 0, correct: 0, steps: 0 };
    const hs = points(0).map(q => k.handle(q.p, q.red ? C.red : C.blue, { radius: 0.11, solid: true, constrain: v => { clampBox(v, 2); v.z = 0; return v; } }));
    hs.forEach((h, i) => { h.red = i < N; });
    const surf = k.liveSurface({ n: 36, opacity: 0.55 }), lo = new THREE.Color(C.blue), hi = new THREE.Color(C.red), line = k.dyn(2, 0xffffff, 0.9), half = k.dyn(2, 0xffffff, 0.5);
    const data = () => hs.map(h => ({ x: h.p.x, y: h.p.y, red: h.red }));
    const hist = [], HIST = 360;                       // the log loss after each frame's steps, latest last (about five seconds)
    return {
      hint: 'Move any red or blue ball across the floor. The surface is the probability of red, retrained as you move.',
      buttons: [{ label: () => SETS[(s.set + 1) % SETS.length].name, act: () => { s.set = (s.set + 1) % SETS.length; points(s.set).forEach((q, i) => hs[i].p.copy(q.p)); s.w = [0, 0, 0]; s.steps = 0; hist.length = 0; } }],
      s, hs, hist,
      chart: () => ({ title: 'Log loss while it trains', xlabel: 'Training steps, latest on the right', ylabel: 'Log loss', xticks: [], xmax: HIST - 1, ymaxMin: 0.8, ytop: 5,
        series: [{ name: 'Log loss', color: '#e8eaee', ys: hist }], lines: [{ y: Math.LN2, color: '#9aa3b2', name: 'A coin flip, 0.69' }] }),
      update() {
        const d = data(); fit(d, s.w, PER_FRAME); s.steps += PER_FRAME;
        const [a, b, c] = s.w; surf.set((x, y) => HZ * sigmoid(a * x + b * y + c), (x, y, z, col) => col.lerpColors(lo, hi, z / HZ));
        s.loss = 0; s.correct = 0;
        for (const q of d) { const p = sigmoid(a * q.x + b * q.y + c); s.loss -= (q.red ? Math.log(Math.max(p, 1e-12)) : Math.log(Math.max(1 - p, 1e-12))) / d.length; if ((p > 0.5) === q.red) s.correct++; }
        hist.push(s.loss); if (hist.length > HIST) hist.shift();
        const n2 = a * a + b * b, seg = n2 > 1e-9 ? clipLine(-c * a / n2, -c * b / n2, -b, a, 2) : null;
        if (seg) { line.put(0, new V3(seg[0][0], seg[0][1], 0.01)); line.put(1, new V3(seg[1][0], seg[1][1], 0.01)); half.put(0, new V3(seg[0][0], seg[0][1], HZ / 2)); half.put(1, new V3(seg[1][0], seg[1][1], HZ / 2)); line.flush(2); half.flush(2); }
        else { line.flush(0); half.flush(0); }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('P(red) = σ(' + fmt(s.w[0]) + ' x + ' + fmt(s.w[1]) + ' y + ' + fmt(s.w[2]) + ')', 44, 140);
        row('Log loss', fmt(s.loss, 3), 220); row('Classified right', s.correct + ' of ' + 2 * N, 280, s.correct === 2 * N ? '#83c167' : '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('The white line on the floor is where the probability', 44, 380); x.fillText('is one half: the model’s boundary between colours.', 44, 418);
        x.fillText('Training lowers the log loss, which punishes', 44, 476); x.fillText('a confident wrong answer more than an unsure one.', 44, 514);
      },
      reset() { s.set = 0; points(0).forEach((q, i) => hs[i].p.copy(q.p)); s.w = [0, 0, 0]; s.steps = 0; hist.length = 0; k.dirty(); },
      test(T) {
        const o = {}; T.step(80); o.apart_all_right = s.correct === 2 * N && s.loss < 0.2;
        o.curve_falls = hist.length > 80 && hist[0] < Math.LN2 && hist.every((v, i) => i === 0 || v <= hist[i - 1] + 1e-12); const settled = s.loss;
        o.surface_high_on_red = sigmoid(s.w[0] * hs[0].p.x + s.w[1] * hs[0].p.y + s.w[2]) > 0.8;
        T.dragTo(hs[0], new V3(-1.9, -1.0, 0.7)); T.step(80); o.flat_floor = hs[0].p.z === 0; o.one_wrong = s.correct < 2 * N && s.correct >= 2 * N - 2; o.curve_jumps = Math.max(...hist) > settled + 0.1 && hist.length <= HIST;
        const w = [0, 0, 0]; fit([{ x: 1, y: 0, red: true }, { x: -1, y: 0, red: false }], w, 4000); o.symmetric_fit = T.near(w[1], 0) && T.near(w[2], 0) && w[0] > 2;
        T.press(0); o.next_set = s.set === 1;
        return o;
      },
    };
  },
};
