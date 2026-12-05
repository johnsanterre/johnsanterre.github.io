// Minibatches: the same line-fitting bowl as "Loss surface of a line", walked two ways. White uses all forty data
// points for every step; pink uses a small random batch, so each step is cheap but noisy.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 0.1, LIM = 1.95, NPTS = 40, STEPS = 60, ETA = 0.15, BATCH = [1, 4, 16], START = [-1.6, 1.6];
export const DATA = (() => { const r = rng(311), out = []; for (let i = 0; i < NPTS; i++) { const x = (r() * 2 - 1) * 1.8; out.push([x, 0.55 * x + 0.3 + (r() + r() + r() - 1.5) * 0.5]); } return out; })();
const loss = (w, b, idx) => idx.reduce((a, i) => a + (w * DATA[i][0] + b - DATA[i][1]) ** 2, 0) / idx.length;
const ALL = DATA.map((_, i) => i), full = (w, b) => loss(w, b, ALL), H = (w, b) => Math.min(2.6, 0.14 * full(w, b));
// The lowest error any line can reach on these points: the least squares line.
export const LOW = (() => { const mx = DATA.reduce((a, d) => a + d[0], 0) / NPTS, my = DATA.reduce((a, d) => a + d[1], 0) / NPTS; let sxy = 0, sxx = 0; for (const d of DATA) { sxy += (d[0] - mx) * (d[1] - my); sxx += (d[0] - mx) ** 2; } const w = sxy / sxx; return full(w, my - w * mx); })();
export function walk(w0, b0, batch, seed) {
  const r = rng(seed), out = [[w0, b0]]; let w = w0, b = b0;
  for (let t = 0; t < STEPS; t++) {
    const idx = batch >= NPTS ? ALL : Array.from({ length: batch }, () => Math.floor(r() * NPTS));
    let gw = 0, gb = 0; for (const i of idx) { const e = w * DATA[i][0] + b - DATA[i][1]; gw += 2 * e * DATA[i][0] / idx.length; gb += 2 * e / idx.length; }
    w -= ETA * gw; b -= ETA * gb; out.push([w, b]);
  }
  return out;
}
export default {
  id: 'minibatch', group: 'ML: training', title: 'Minibatch steps', blurb: 'Noisy steps from a few points, or careful steps from all.',
  create(k) {
    k.surface(H, { n: 44, opacity: 0.8 });
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = H(v.x, v.y) + R; return v; };
    const s = { bi: 0, seed: 1, t: 0, full: null, mini: null };
    const start = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: 0.13, constrain: onSurface, onRelease: () => go() });
    const bf = k.ball(C.white, R), bm = k.ball(C.pink, R), tf = k.dyn(STEPS + 1, C.white, 0.85, true), tm = k.dyn(STEPS + 1, C.pink, 0.95, true);
    const put = (d, pts, n) => { for (let i = 0; i < n; i++) d.put(i, new V3(pts[i][0], pts[i][1], H(pts[i][0], pts[i][1]) + 0.02)); d.flush(n); };
    function go() { s.full = walk(start.p.x, start.p.y, NPTS, 0); s.mini = walk(start.p.x, start.p.y, BATCH[s.bi], s.seed); s.ef = s.full.map(p => full(p[0], p[1])); s.em = s.mini.map(p => full(p[0], p[1])); s.t = 0; s.step = 0; k.dirty(); }
    go();
    return {
      hint: 'Set the yellow ball anywhere and let go. Both walkers take sixty steps of the same size.',
      buttons: [{ label: () => 'Batch of ' + BATCH[(s.bi + 1) % BATCH.length], act: () => { s.bi = (s.bi + 1) % BATCH.length; go(); } }, { label: () => 'New draw', act: () => { s.seed++; go(); } }],
      s, start,
      chart: () => ({ title: 'Error on all data at each step', xlabel: 'Step', ylabel: 'Error, on a log scale', log: true, floor: 0.01, ymaxMin: 10, xmax: STEPS,
        series: [{ name: 'All 40', color: '#e8eaee', ys: s.ef, n: s.step + 1 }, { name: 'Batch of ' + BATCH[s.bi], color: css(C.pink), ys: s.em, n: s.step + 1 }],
        lines: [{ y: LOW, color: css(C.green), name: 'Lowest possible' }] }),
      update(dt) {
        if (start.held) { s.t = 0; s.step = 0; s.ef = s.em = [full(start.p.x, start.p.y)]; tf.flush(0); tm.flush(0); bf.position.copy(start.p); bm.position.copy(start.p); return; }
        s.t = Math.min(STEPS, s.t + dt * 12); const n = Math.floor(s.t) + 1; put(tf, s.full, n); put(tm, s.mini, n);
        const a = s.full[n - 1], b = s.mini[n - 1]; bf.position.set(a[0], a[1], H(a[0], a[1]) + R); bm.position.set(b[0], b[1], H(b[0], b[1]) + R); s.step = n - 1; k.dirty();
      },
      draw(x) {
        if (!s.full) return; const n = s.step || 0, a = s.full[n], b = s.mini[n];
        x.font = '30px ' + SANS; x.fillStyle = '#c3c9d3'; x.fillText('All 40', 400, 132); x.fillStyle = css(C.pink); x.fillText('Batch ' + BATCH[s.bi], 600, 132);
        const row = (label, v1, v2, y) => { x.font = '36px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(v1, 400, y); x.fillStyle = css(C.pink); x.fillText(v2, 600, y); };
        row('Step', String(n), String(n), 190); row('Error on all data', fmt(full(a[0], a[1]), 3), fmt(full(b[0], b[1]), 3), 246); row('Points read so far', String(n * NPTS), String(n * BATCH[s.bi]), 302);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A small batch reads far fewer points per step, so on', 'real data with millions of rows it takes many more', 'steps in the same time. The price is a wobbling path', 'that never quite settles at the bottom.'].forEach((l, i) => x.fillText(l, 44, 400 + 38 * i));
      },
      reset() { s.bi = 0; s.seed = 1; onSurface(start.p.set(START[0], START[1], 0)); go(); },
      test(T) {
        const o = {}; T.step(200);
        const ef = full(...s.full[STEPS]), em = full(...s.mini[STEPS]), path = p => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
        o.full_converges = ef < full(...s.full[0]) * 0.2 && full(...s.full[STEPS - 1]) >= ef - 1e-12;
        o.batch1_noisier = em > ef && path(s.mini) > path(s.full);
        const w = walk(0, 0, NPTS, 0), w2 = walk(0, 0, NPTS, 99); o.full_has_no_noise = T.near(w[STEPS][0], w2[STEPS][0], 1e-12);
        o.curves = s.ef.length === STEPS + 1 && T.near(s.ef[STEPS], LOW, 0.01) && s.em.every(v => v >= LOW - 1e-12) && s.ef.every((v, i) => i === 0 || v <= s.ef[i - 1] + 1e-12);
        T.press(0); o.batch4 = BATCH[s.bi] === 4 && s.t < 0.5;
        return o;
      },
    };
  },
};
