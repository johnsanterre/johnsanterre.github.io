// Perceptron: a tilted sheet whose height is the score w·x + b; the line where it meets the floor is the boundary.
// Each update takes one wrongly placed point and adds it to w (red) or subtracts it (blue). If a straight line can
// separate the colours the updates stop; if none can, they never do.
import { THREE, C, css, fmt, rng, clampBox, clipLine, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 6, TILT = 0.3, SETS = ['Apart points', 'Mixed points'];
function points(set, seed = 44) {
  const r = rng(seed), out = [];                           // red above the line x + 0.8 y = 0.5, blue below it, with a gap between
  for (let i = 0; i < 2 * N; i++) { const red = i < N; let x, y, t; do { x = (r() * 2 - 1) * 1.7; y = (r() * 2 - 1) * 1.7; t = x + 0.8 * y - 0.5; } while (red ? t < 0.3 : t > -0.3 || t < -2.2); out.push(new V3(x, y, 0)); }
  if (set === 1) out[0].copy(out[N]).add(out[N + 1]).multiplyScalar(0.5);   // a red point half way between two blue ones: no line can split them
  return out;
}
export const score = (w, p) => w[0] * p.x + w[1] * p.y + w[2];
// One update: the first wrong point at or after place `from` (a point on the line counts as wrong) pulls w. Returns its place, or -1.
export function step(w, pts, from = 0) {
  for (let j = 0; j < pts.length; j++) { const i = (from + j) % pts.length, p = pts[i], y = p.red ? 1 : -1; if (y * score(w, p) <= 0) { w[0] += y * p.x; w[1] += y * p.y; w[2] += y; return i; } }
  return -1;
}
export default {
  id: 'perceptron', group: 'ML: models', title: 'Perceptron', blurb: 'Each wrong point pulls the line toward itself.',
  create(k) {
    k.refGrid(2);
    const s = { set: 0, w: [0, 0, 0], steps: 0, wrong: 0, next: -1, last: -1, counts: new Array(2 * N).fill(0), built: '' }, hist = [];
    const hs = points(0).map((p, i) => { const h = k.handle(p, i < N ? C.red : C.blue, { radius: 0.1, solid: true, constrain: v => { clampBox(v, 1.95); v.z = 0; return v; } }); h.red = i < N; return h; });
    const data = () => hs.map(h => ({ x: h.p.x, y: h.p.y, red: h.red }));
    const sheet = k.liveSurface({ n: 20, opacity: 0.32 }), cr = new THREE.Color(C.red), cb = new THREE.Color(C.blue), cg = new THREE.Color(C.grey);
    const line = k.dyn(2, 0xffffff, 1), rings = k.dyn(2 * N * 32, 0xffffff, 0.9), pull = k.dyn(32, C.yellow, 1), arrow = k.arrow(C.pink, { shaft: 0.035, head: 0.2, headR: 0.09 }), lw = k.label('w', css(C.pink), { size: 0.8 }), a = new V3(), b = new V3();
    const ring = (d, m, p, r) => { for (let i = 0; i < 16; i++) for (const u of [i, i + 1]) d.put(m++, a.set(p.x + r * Math.cos(u * Math.PI / 8), p.y + r * Math.sin(u * Math.PI / 8), 0.02)); return m; };
    const wrongNow = () => data().filter(p => (p.red ? 1 : -1) * score(s.w, p) <= 0).length, start = () => { s.w = [0, 0, 0]; s.steps = 0; s.last = -1; s.counts.fill(0); hist.length = 0; hist[0] = wrongNow(); };
    return {
      hint: 'Press Step: the point in the yellow ring pulls the line. Move any ball to change the problem.',
      buttons: [{ label: () => s.wrong ? 'Step' : 'Settled', act: () => { const d = data(), i = step(s.w, d, s.last + 1); if (i >= 0) { s.last = i; s.counts[i]++; s.steps++; hist[s.steps] = wrongNow(); } } },
        { label: () => SETS[1 - s.set], act: () => { s.set = 1 - s.set; points(s.set).forEach((p, i) => hs[i].p.copy(p)); start(); } }],
      s, hs, hist,
      chart: () => ({ title: 'Wrong points after each update', xlabel: 'Updates', ylabel: 'Points on the wrong side', xmax: Math.max(20, hist.length - 1), ymax: 2 * N, yn: 4,
        series: [{ name: 'Wrong points', color: '#e8eaee', ys: hist }] }),
      update() {
        const d = data(), [w0, w1, w2] = s.w, n = Math.hypot(w0, w1); let m = 0; s.wrong = 0; s.next = -1;
        for (let j = 0; j < d.length; j++) { const i = (s.last + 1 + j) % d.length; if ((d[i].red ? 1 : -1) * score(s.w, d[i]) <= 0) { s.wrong++; if (s.next < 0) s.next = i; } }
        d.forEach((p, i) => { if ((p.red ? 1 : -1) * score(s.w, p) <= 0 && i !== s.next) m = ring(rings, m, p, 0.17); }); rings.flush(m); pull.obj.visible = s.next >= 0; if (s.next >= 0) { ring(pull, 0, d[s.next], 0.21); pull.flush(32); }
        if (s.steps < hist.length - 1) hist.length = 0; hist[s.steps] = s.wrong;
        const key = s.w.join();
        if (key !== s.built) { s.built = key; sheet.set((x, y) => n > 1e-9 ? Math.max(-1.8, Math.min(1.8, TILT * (w0 * x + w1 * y + w2) / n)) : 0.004 * Math.sign(w2), (x, y, z, c) => c.copy(z > 0.002 ? cr : z < -0.002 ? cb : cg)); }
        const seg = n > 1e-9 ? clipLine(-w2 * w0 / (n * n), -w2 * w1 / (n * n), -w1, w0, 2) : null; arrow.visible = lw.visible = !!seg;
        if (seg) { line.put(0, a.set(seg[0][0], seg[0][1], 0.012)); line.put(1, b.set(seg[1][0], seg[1][1], 0.012)); line.flush(2); a.add(b).multiplyScalar(0.5); b.set(a.x + 0.7 * w0 / n, a.y + 0.7 * w1 / n, 0.012); arrow.set(a, b); lw.position.set(b.x + 0.15 * w0 / n, b.y + 0.15 * w1 / n, 0.25); } else { line.flush(0); arrow.set(a.set(0, 0, 0), a); }
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 330, y); };
        row('Updates', String(s.steps), 140); row('Weights w', '(' + fmt(s.w[0]) + ', ' + fmt(s.w[1]) + ')', 196, css(C.pink)); row('Bias b', fmt(s.w[2], 0), 252); row('Wrong side', s.wrong + ' of ' + 2 * N + ' points', 308, s.wrong ? '#e8eaee' : css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = !s.wrong ? ['Settled after ' + s.steps + ' updates: every point is on its own side,', 'so no point is left to pull the line.', 'When a straight line can separate the colours, the', 'updates are sure to stop (the convergence theorem).']
          : s.steps > 40 ? ['Still wrong after ' + s.steps + ' updates. Fixing one point', 'breaks another. If no straight line can separate the', 'colours, the updates never stop: the line keeps', 'swinging and the count on the chart never stays at 0.']
          : ['The sheet’s height is the score w·x + b: red where it', 'is above the floor. The ringed points are on the', 'wrong side. An update adds a wrong red point to', '(w, b), or subtracts a wrong blue one, and that', 'raises the point’s own score toward its side.'];
        t.forEach((l, i) => x.fillText(l, 44, 384 + 38 * i));
      },
      reset() { s.set = 0; points(0).forEach((p, i) => hs[i].p.copy(p)); start(); k.dirty(); },
      test(T) {
        const o = {}, d = data(), margin = () => Math.min(...data().map(p => (p.red ? 1 : -1) * (s.w[0] * p.x + s.w[1] * p.y + s.w[2])));
        o.starts_flat = s.wrong === 2 * N && s.next === 0 && s.w.every(v => v === 0);
        T.press(0); o.first_update_adds_the_point = T.near(s.w[0], d[0].x, 1e-12) && T.near(s.w[1], d[0].y, 1e-12) && s.w[2] === 1 && s.steps === 1;
        const before = s.w.slice(), i = s.next, p = d[i], y = p.red ? 1 : -1; T.press(0); o.update_raises_own_score = s.last === i && T.near(y * (score(s.w, p) - score(before, p)), p.x * p.x + p.y * p.y + 1, 1e-9);
        let n = 0; while (s.wrong > 0 && n++ < 300) T.press(0); o.settles = s.wrong === 0 && margin() > 0 && s.steps < 300;
        o.w_is_sum_of_pulls = [0, 1, 2].every(c => T.near(s.w[c], d.reduce((t, q, j) => t + s.counts[j] * (q.red ? 1 : -1) * [q.x, q.y, 1][c], 0), 1e-9)) && s.counts.reduce((t, v) => t + v, 0) === s.steps;
        const done = s.steps; T.press(0); o.settled_stays = s.steps === done && hist.length === done + 1 && hist[done] === 0 && hist[0] === 2 * N;
        T.press(1); T.step(); const m = data(); o.mixed_has_no_line = s.set === 1 && s.steps === 0 && T.near(m[0].x, (m[N].x + m[N + 1].x) / 2, 1e-12) && T.near(m[0].y, (m[N].y + m[N + 1].y) / 2, 1e-12);
        let least = 99; for (let j = 0; j < 300; j++) { T.press(0); least = Math.min(least, s.wrong); } o.never_settles = least >= 1 && s.steps === 300 && margin() <= 0;
        T.dragTo(hs[0], new V3(1.5, 1.6, 1)); o.on_floor = hs[0].p.z === 0; n = 0; while (s.wrong > 0 && n++ < 2000) T.press(0); o.settles_once_moved = s.wrong === 0 && margin() > 0;
        return o;
      },
    };
  },
};
