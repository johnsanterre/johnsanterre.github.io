// Dropout: two networks of 30 hidden units learn the same 14 noisy points from the same start. The blue one
// trains as usual and bends through every point. The pink one has a random share of its units switched off at
// every step, so it cannot lean on any single unit, and its curve stays closer to the true grey curve.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, H = 30, N = 14, SD = 0.3, LR = 0.02, DECAY = 1200, PER_FRAME = 6, TOTAL = 3600, PMAX = 0.8, G = 60, NP = 3 * H + 1, gx = i => -1.8 + 3.6 * i / G;
export const truth = x => 0.9 + 0.55 * Math.sin(1.6 * x);
export function data(seed) { const r = rng(7 * seed), g = () => (r() + r() + r() + r() - 2) * 1.73; return Array.from({ length: N }, (_, i) => { const x = -1.8 + 3.6 * (i + 0.5) / N + (r() - 0.5) * 0.15; return [x, truth(x) + SD * g()]; }); }
// The parameters in one row: H input weights, H biases, H output weights, one output bias.
export function init(seed) { const r = rng(seed), u = () => r() * 2 - 1, P = new Float64Array(NP); for (let j = 0; j < H; j++) { P[j] = 3 * u(); P[H + j] = 3 * u(); P[2 * H + j] = 0.3 * u(); } P[3 * H] = 0.9; return { P, m: new Float64Array(NP), s: new Float64Array(NP), t: 0 }; }
export const hid = (n, j, x) => Math.tanh(n.P[j] * x + n.P[H + j]);
// keep[j] is 0 for a unit that is switched off and 1/(1 − p) for one that stays, so the expected output is unchanged.
export const mask = (p, r) => Array.from({ length: H }, () => p > 0 && r() < p ? 0 : 1 / (1 - p));
export function out(n, x, keep) { let o = n.P[3 * H]; for (let j = 0; j < H; j++) o += (keep ? keep[j] : 1) * n.P[2 * H + j] * hid(n, j, x); return o; }
export const loss = (n, pts, keep) => pts.reduce((a, [x, y]) => a + (out(n, x, keep) - y) ** 2, 0) / pts.length;
export function grads(n, pts, keep) {
  const g = new Float64Array(NP);
  for (const [x, y] of pts) { const e = 2 * (out(n, x, keep) - y) / pts.length; for (let j = 0; j < H; j++) { const h = hid(n, j, x), d = e * keep[j] * n.P[2 * H + j] * (1 - h * h); g[j] += d * x; g[H + j] += d; g[2 * H + j] += e * keep[j] * h; } g[3 * H] += e; }
  return g;
}
// Adam steps, each with a fresh mask, the step size shrinking as training goes on; returns the last mask.
export function train(n, pts, steps, p, r) {
  let keep; for (let q = 0; q < steps; q++) { keep = mask(p, r); const g = grads(n, pts, keep); n.t++;
    for (let i = 0; i < NP; i++) { n.m[i] = 0.9 * n.m[i] + 0.1 * g[i]; n.s[i] = 0.999 * n.s[i] + 0.001 * g[i] * g[i]; n.P[i] -= LR * Math.exp(-n.t / DECAY) * (n.m[i] / (1 - 0.9 ** n.t)) / (Math.sqrt(n.s[i] / (1 - 0.999 ** n.t)) + 1e-8); } }
  return keep;
}
export const testErr = n => { let a = 0; for (let i = 0; i <= G; i++) a += (out(n, gx(i)) - truth(gx(i))) ** 2; return a / (G + 1); };
// How far the curve moves (root mean square) when the one hidden unit that matters most is removed.
export const lean = n => { let w = 0; for (let j = 0; j < H; j++) { let a = 0; for (let i = 0; i <= G; i++) a += (n.P[2 * H + j] * hid(n, j, gx(i))) ** 2; w = Math.max(w, Math.sqrt(a / (G + 1))); } return w; };
export default {
  id: 'dropout', group: 'ML: neural networks', title: 'Dropout', blurb: 'Units switched off at random stop a net overfitting.',
  create(k) {
    k.refGrid(2);
    const s = { p: 0.4, seed: 1, pts: data(1), plain: null, drop: null, r: null, show: null, frame: 0 }, histP = [], histD = [], v = new V3();
    const rail = k.rail(new V3(-1.2, -1.7, 0), new V3(1.2, -1.7, 0)), ph = k.handle(rail.at(0.5), C.pink, { constrain: rail.constrain }), pl = k.label('drop rate', css(C.pink), { size: 0.5, wide: 2, upright: true });
    const dots = s.pts.map(() => k.ball(C.white, 0.06)), units = Array.from({ length: H }, (_, j) => { const b = k.ball(C.pink, 0.045); b.position.set(-1.74 + 3.48 * j / (H - 1), -0.7, 0.05); return b; });
    const tr = []; for (let i = 0; i < G; i++) tr.push(gx(i), 0, truth(gx(i)), gx(i + 1), 0, truth(gx(i + 1))); k.add(k.segs(tr, C.grey, 0.8));
    const cp = k.dyn(G + 1, C.blue, 1, true), cd = k.dyn(G + 1, C.pink, 1, true), place = () => dots.forEach((d, i) => d.position.set(s.pts[i][0], 0, s.pts[i][1]));
    function restart() { s.plain = init(1); s.drop = init(1); s.r = rng(100 + s.seed); s.show = null; histP.length = histD.length = 0; measure(); }
    function measure() { s.trP = loss(s.plain, s.pts); s.trD = loss(s.drop, s.pts); s.teP = testErr(s.plain); s.teD = testErr(s.drop); s.leanP = lean(s.plain); s.leanD = lean(s.drop); histP.push(s.teP); histD.push(s.teD); }
    place(); restart();
    return {
      hint: 'Slide the pink ball to set the share of units switched off at each step. Both networks then train again.',
      buttons: [{ label: () => 'New points', act: () => { s.seed++; s.pts = data(s.seed); place(); restart(); } }, { label: () => s.plain.t < TOTAL ? 'Training' : 'Train again', act: restart }],
      s, ph, rail, histP, histD,
      chart: () => ({ title: 'Error against the true curve', xlabel: 'Training steps', ylabel: 'Error, on a log scale', log: true, floor: 1e-3, ymaxMin: 1, xmax: TOTAL / PER_FRAME, xstep: PER_FRAME,
        series: [{ name: 'No dropout', color: css(C.blue), ys: histP }, { name: 'Dropout ' + Math.round(s.p * 100) + '%', color: css(C.pink), ys: histD }] }),
      update() {
        const p = Math.round(rail.t(ph.p) * PMAX * 20) / 20; if (p !== s.p) { s.p = p; restart(); } pl.position.set(ph.p.x, ph.p.y, 0.4);
        const on = s.plain.t < TOTAL; if (on) { train(s.plain, s.pts, PER_FRAME, 0, null); const keep = train(s.drop, s.pts, PER_FRAME, s.p, s.r); if (s.frame++ % 12 === 0) s.show = keep; measure(); }
        for (let i = 0; i <= G; i++) { cp.put(i, v.set(gx(i), 0, Math.max(-0.4, Math.min(2.2, out(s.plain, gx(i)))))); cd.put(i, v.set(gx(i), 0.01, Math.max(-0.4, Math.min(2.2, out(s.drop, gx(i)))))); } cp.flush(); cd.flush();
        units.forEach((b, j) => { const off = on && s.show && s.show[j] === 0; b.material.color.setHex(off ? 0x3a414d : C.pink); b.scale.setScalar(off ? 0.6 : 1); }); k.dirty();
      },
      draw(x) {
        const row = (label, a, b, y) => { x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillStyle = css(C.blue); x.fillText(a, 430, y); x.fillStyle = css(C.pink); x.fillText(b, 600, y); };
        x.font = '28px ' + SANS; x.fillStyle = css(C.blue); x.fillText('No dropout', 400, 128); x.fillStyle = css(C.pink); x.fillText('Drop ' + Math.round(s.p * 100) + '%', 600, 128);
        row('Error on the ' + N + ' points', fmt(s.trP, 3), fmt(s.trD, 3), 180); row('Error against the truth', fmt(s.teP, 3), fmt(s.teD, 3), 230); row('Most one unit matters', fmt(s.leanP), fmt(s.leanD), 280);
        x.font = '30px ' + SERIF; x.fillStyle = '#9aa3b2'; x.fillText('Training step ' + s.plain.t + ' of ' + TOTAL, 44, 330); x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Both networks start the same, with ' + H + ' hidden units.', 'Without dropout the blue curve bends through every', 'noisy point and comes to lean on single units. With', 'dropout each step trains a random part of the units,', 'so none can be relied on and the curve stays smooth.'].forEach((l, i) => x.fillText(l, 44, 392 + 38 * i));
        x.fillStyle = s.p === 0 ? css(C.yellow) : s.teD < s.teP ? css(C.green) : css(C.yellow); x.fillText(s.p === 0 ? 'Drop rate 0: the two are the same network.' : s.teD < s.teP ? 'Here dropout is nearer the true grey curve.' : 'Here dropout is not nearer the truth: it is no promise.', 44, 582);
      },
      reset() { s.seed = 1; s.pts = data(1); place(); ph.p.copy(rail.at(0.5)); s.p = 0.4; s.frame = 0; restart(); k.dirty(); },
      test(T) {
        const o = {}, n = init(5), pts = data(3), keep = mask(0.5, rng(9)), g = grads(n, pts, keep), e = 1e-5, off = keep.indexOf(0), onj = keep.findIndex(q => q > 0);
        const fd = i => { const P0 = n.P[i]; n.P[i] = P0 + e; const a = loss(n, pts, keep); n.P[i] = P0 - e; const b = loss(n, pts, keep); n.P[i] = P0; return (a - b) / (2 * e); };
        o.backprop_matches_nudging = [onj, H + onj, 2 * H + onj, off, H + off, 2 * H + off, 3 * H].every(i => T.near(g[i], fd(i), 1e-6)) && Math.abs(g[2 * H + onj]) > 1e-4;
        o.switched_off_unit_learns_nothing = off >= 0 && g[off] === 0 && g[H + off] === 0 && g[2 * H + off] === 0 && T.near(keep[onj], 2);
        const r = rng(4); let sum = 0; for (let q = 0; q < 400; q++) sum += mask(0.4, r).reduce((a, b) => a + b, 0) / H; o.expected_output_unchanged = T.near(sum / 400, 1, 0.02);
        T.step(); o.starts_training = s.p === 0.4 && s.plain.t > 0 && s.plain.t <= 3 * PER_FRAME && histP.length === s.plain.t / PER_FRAME + 1;
        const left = TOTAL - 2 * PER_FRAME - s.plain.t; train(s.plain, s.pts, left, 0, null); train(s.drop, s.pts, left, s.p, s.r); T.step(5);   // the same training, without drawing each frame
        const a = init(1), b = init(1); train(a, data(1), TOTAL, 0, null); train(b, data(1), TOTAL, 0.4, rng(101));
        o.stops_at_the_end = s.plain.t === TOTAL && s.drop.t === TOTAL && histP.length === 6 && histD[histD.length - 1] === s.teD;
        o.panel_matches_a_fresh_run = T.near(s.trP, loss(a, data(1)), 1e-12) && T.near(s.teD, testErr(b), 1e-12) && T.near(s.leanP, lean(a), 1e-12);
        o.plain_fits_the_noise = s.trP < 0.01 && s.trP < s.trD / 5; o.dropout_nearer_the_truth = s.teD < s.teP / 2; o.dropout_leans_less = s.leanD < s.leanP / 3;
        T.dragTo(ph, new V3(-9, 0, 0)); T.step(5); o.rate_zero_is_the_same_network = s.p === 0 && s.plain.t === s.drop.t && s.plain.t > 20 && [-1, 0.2, 1.5].every(x => out(s.plain, x) === out(s.drop, x));
        T.dragTo(ph, rail.at(1)); o.rail_end = T.near(s.p, PMAX) && s.plain.t <= 2 * PER_FRAME;
        T.press(0); o.new_points = s.seed === 2 && s.plain.t <= 2 * PER_FRAME && T.near(dots[3].position.z, data(2)[3][1]) && data(2)[3][1] !== data(1)[3][1];
        T.step(4); const t0 = s.plain.t; T.press(1); o.train_again = t0 > 20 && s.plain.t <= 2 * PER_FRAME && histP.length <= 3;
        return o;
      },
    };
  },
};
