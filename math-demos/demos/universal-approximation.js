// One hidden layer can follow any continuous curve: the yellow target is copied by a sum of sigmoid steps (pink).
// The range is cut into equal strips with one step in each, as tall as the target's rise across that strip (the
// blue steps behind). Few units give a rough staircase; more units give narrower strips and a closer fit.
import { THREE, C, css, fmt, sigmoid, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = -1.8, B = 1.8, NC = 6, KAPPA = 14, NMAX = 40, M = 181, CX = Array.from({ length: NC }, (_, i) => A + (B - A) * i / (NC - 1));
const PRESETS = [{ name: 'Wave', z: [0.5, 1.5, 0.6, 1.1, 1.7, 0.9] }, { name: 'Hill', z: [0.3, 0.5, 1.6, 1.6, 0.5, 0.3] }, { name: 'Ramp', z: [0.3, 0.6, 0.9, 1.2, 1.5, 1.8] }];
// The target: a smooth cubic curve through the six control heights, flat beyond the two ends.
export function target(zs, x) {
  const u = Math.max(0, Math.min(NC - 1 - 1e-9, (x - A) / (B - A) * (NC - 1))), i = Math.floor(u), t = u - i, p = j => zs[Math.max(0, Math.min(NC - 1, j))], p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
}
// n sigmoid units, set by rule and not trained: strip i is d wide, and its step sits in the middle of it, as tall as the target's rise across it.
export function fit(zs, n) { const d = (B - A) / n, steps = []; for (let i = 0; i < n; i++) steps.push({ at: A + (i + 0.5) * d, a: target(zs, A + (i + 1) * d) - target(zs, A + i * d), s: KAPPA / d }); return { c: target(zs, A), d, steps }; }
export const stepOut = (st, x) => st.a * sigmoid(st.s * (x - st.at));
export const sum = (f, x) => { let acc = f.c; for (const st of f.steps) acc += stepOut(st, x); return acc; };
export function worst(zs, n) { const f = fit(zs, n); let w = 0; for (let j = 0; j < M; j++) { const x = A + (B - A) * j / (M - 1); w = Math.max(w, Math.abs(sum(f, x) - target(zs, x))); } return w; }
// The most the target changes between two places no further apart than d.
export function swing(zs, d, m = 361) { const T = Array.from({ length: m }, (_, j) => target(zs, A + (B - A) * j / (m - 1))), span = Math.ceil(d / ((B - A) / (m - 1))); let w = 0; for (let i = 0; i < m; i++) for (let j = i + 1; j <= Math.min(m - 1, i + span); j++) w = Math.max(w, Math.abs(T[i] - T[j])); return w; }
export default {
  id: 'universal-approximation', group: 'ML: neural networks', title: 'Sums of sigmoid steps', blurb: 'Enough sigmoid units can copy any curve.',
  create(k) {
    k.refGrid(2);
    const s = { preset: 0, n: 6, err: 0, swing: 0, d: 0, errs: [] }, rail = k.rail(new V3(A, -1.2, 0), new V3(B, -1.2, 0)), tOf = n => (n - 1) / (NMAX - 1);
    const nh = k.handle(rail.at(tOf(s.n)), C.pink, { radius: 0.13, constrain: rail.constrain });
    const hs = CX.map((x, i) => k.handle(new V3(x, 0, PRESETS[0].z[i]), C.yellow, { radius: 0.11, constrain: v => { v.x = x; v.y = 0; v.z = Math.max(0.2, Math.min(1.8, v.z)); return v; } }));
    const tc = k.dyn(91, C.yellow, 1, true), sc = k.dyn(M, C.pink, 1, true), PER = 15, stepLines = k.dyn(NMAX * (PER - 1) * 2, C.blue, 0.8), v = new V3(), w = new V3();
    const nl = k.label('units', css(C.pink), { size: 0.55, wide: 2, upright: true }), tl = k.label('target', css(C.yellow), { size: 0.55, wide: 2, upright: true });
    let last = '', lastZ = '';
    return {
      hint: 'Slide the pink ball to set the number of units. Lift or lower a yellow ball to bend the target.',
      buttons: [{ label: () => PRESETS[(s.preset + 1) % PRESETS.length].name, act: () => { s.preset = (s.preset + 1) % PRESETS.length; hs.forEach((h, i) => { h.p.z = PRESETS[s.preset].z[i]; }); } }],
      s, hs, nh, rail,
      chart: () => ({ title: 'Worst gap for each number of units', xlabel: 'Sigmoid units', ylabel: 'Worst gap, on a log scale', log: true, floor: 0.01, ymaxMin: 1, xmax: NMAX - 1, xticks: [1, 10, 20, 30, 40].map(n => ({ i: n - 1, label: String(n) })),
        series: [{ name: 'Worst gap between the sum and the target', color: css(C.pink), ys: s.errs, mark: s.n - 1 }] }),
      update() {
        const zs = hs.map(h => h.p.z), n = s.n = 1 + Math.round(rail.t(nh.p) * (NMAX - 1)), kz = zs.join(); nl.position.set(nh.p.x, nh.p.y, 0.4); tl.position.set(A, 0, hs[0].p.z + 0.36);
        if (kz !== lastZ) { lastZ = kz; s.errs = Array.from({ length: NMAX }, (_, i) => worst(zs, i + 1)); for (let j = 0; j <= 90; j++) { const x = A + (B - A) * j / 90; tc.put(j, v.set(x, 0, target(zs, x))); } tc.flush(91); last = ''; }
        if (kz + n === last) return; last = kz + n;
        const f = fit(zs, n); s.err = s.errs[n - 1]; s.d = f.d; s.swing = swing(zs, f.d);
        for (let j = 0; j < M; j++) { const x = A + (B - A) * j / (M - 1); sc.put(j, v.set(x, 0, sum(f, x))); } sc.flush(M);
        let q = 0; f.steps.forEach((st, i) => { const y = 0.3 + (n > 1 ? 1.5 * i / (n - 1) : 0); for (let j = 0; j < PER - 1; j++) { const xa = j === 0 ? A : Math.max(A, Math.min(B, st.at + (j - 7) / st.s)), xb = j === PER - 2 ? B : Math.max(A, Math.min(B, st.at + (j - 6) / st.s)); stepLines.put(q++, v.set(xa, y, stepOut(st, xa))); stepLines.put(q++, w.set(xb, y, stepOut(st, xb))); } });
        stepLines.flush(q); k.dirty();
      },
      draw(x) {
        const row = (label, val, y, c = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(val, 620, y); };
        row('Sigmoid units', String(s.n), 150, css(C.pink)); row('Width of one strip', fmt(s.d), 204); row('Most the target changes in a strip', fmt(s.swing), 258, css(C.yellow)); row('Worst gap, sum to target', fmt(s.err, 3), 312, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each blue step is one unit: a sigmoid placed in the', 'middle of its strip, as tall as the target’s rise across', 'that strip. Their sum can never miss the target by', 'more than twice the yellow number, so narrower strips', 'force a closer fit. These heights are set by this rule,', 'not trained; training would only do better.'].forEach((l, i) => x.fillText(l, 44, 386 + 38 * i));
      },
      reset() { s.preset = 0; nh.p.copy(rail.at(tOf(6))); hs.forEach((h, i) => h.p.set(CX[i], 0, PRESETS[0].z[i])); last = lastZ = ''; k.dirty(); },
      test(T) {
        const o = {}, zs = () => hs.map(h => h.p.z); T.step(); const z0 = zs(), f = fit(z0, 7);
        o.starts_with_six = s.n === 6 && T.near(s.err, worst(z0, 6), 1e-12) && T.near(s.d, 0.6) && s.errs.length === NMAX;
        o.curve_passes_controls = CX.every((x, i) => T.near(target(z0, x), z0[i], 1e-6));
        o.steps_add_to_the_rise = T.near(f.steps.reduce((a, st) => a + st.a, 0), target(z0, B) - target(z0, A), 1e-12) && T.near(sum(f, 9), target(z0, B), 1e-6) && T.near(sum(f, -9), target(z0, A), 1e-6);
        o.more_units_closer = worst(z0, 3) > worst(z0, 10) && worst(z0, 10) > worst(z0, 40) && worst(z0, 40) < 0.1;
        o.gap_within_twice_the_swing = PRESETS.every(p => [1, 2, 3, 6, 12, 25, 40].every(n => worst(p.z, n) <= 1.6 * swing(p.z, (B - A) / n, 1441)));
        T.dragTo(nh, rail.at(1)); o.forty_units = s.n === 40 && T.near(s.err, worst(z0, 40), 1e-12) && s.err < 0.5 * s.errs[5];
        T.dragTo(nh, new V3(-9, 3, 3)); const f1 = fit(z0, 1); o.one_unit_one_step = s.n === 1 && T.near(nh.p.y, -1.2) && T.near(sum(f1, 0), (target(z0, A) + target(z0, B)) / 2, 1e-9);
        T.dragTo(hs[2], new V3(1, 1, 9)); o.target_bends = T.near(hs[2].p.x, CX[2]) && hs[2].p.y === 0 && T.near(hs[2].p.z, 1.8) && T.near(target(zs(), CX[2]), 1.8, 1e-6) && T.near(s.errs[0], worst(zs(), 1), 1e-12);
        T.press(0); o.next_target = s.preset === 1 && T.near(target(zs(), CX[3]), 1.6, 1e-6) && T.near(s.errs[9], worst(PRESETS[1].z, 10), 1e-12);
        return o;
      },
    };
  },
};
