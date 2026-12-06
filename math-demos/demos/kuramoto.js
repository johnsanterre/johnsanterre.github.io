// Kuramoto oscillators. Sixty balls go round a ring, stacked by natural speed: the middle ones barely turn and the top
// and bottom ones race in opposite directions. Each is pulled toward the average of them all, the pink arrow. Below a
// critical coupling the arrow stays short; above it the balls of middling speed lock into step and the arrow grows.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 60, GAM = 0.5, KC = 2 * GAM, RC = 1.3, K1 = 3, KSTART = 0.5, SUB = 1 / 120, HZ = 1.6;
// Natural speeds: n evenly spaced quantiles of a Lorentzian of half-width GAM, for which the critical coupling is 2 GAM.
export const speeds = n => Array.from({ length: n }, (_, i) => GAM * Math.tan(Math.PI * ((i + 0.5) / n - 0.5)));
// The average of the unit arrows e^(i angle): o = [cos part, sin part]. Its length is the order parameter r.
export const field = (th, o = [0, 0]) => { let c = 0, s = 0; for (let i = 0; i < th.length; i++) { c += Math.cos(th[i]); s += Math.sin(th[i]); } o[0] = c / th.length; o[1] = s / th.length; return o; };
const F = [0, 0];
// One step: each angle moves at its own speed plus K r sin(psi − angle), the pull toward the average arrow r e^(i psi).
export function advance(th, om, K, h) { field(th, F); for (let i = 0; i < th.length; i++) th[i] += h * (om[i] + K * (F[1] * Math.cos(th[i]) - F[0] * Math.sin(th[i]))); }
export const expected = K => K > KC ? Math.sqrt(1 - KC / K) : 0;                // the arrow's length for an endless crowd
export function phases(seed, n = N) { const r = rng(seed), th = Array.from({ length: n }, () => 2 * Math.PI * r()), [c, s] = field(th), turn = Math.atan2(s, c) + Math.PI / 2; return th.map(t => t - turn); }
export default {
  id: 'kuramoto', group: 'Dynamics', title: 'Synchronization', blurb: 'Raise the coupling until the crowd locks in step.',
  create(k) {
    const g = [0, 0, -HZ, 0, 0, HZ]; for (const z of [-HZ, 0, HZ]) for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32, b = a + Math.PI / 32; g.push(RC * Math.cos(a), RC * Math.sin(a), z, RC * Math.cos(b), RC * Math.sin(b), z); }
    k.add(k.segs(g, 0x9aa3b2, 0.25));
    const om = speeds(N), zOf = i => -HZ + 2 * HZ * (i + 0.5) / N, s = { K: KSTART, r: 0, psi: 0, rs: 0, locked: 0, t: 0, acc: 0, seed: 4, play: true }; let th = phases(s.seed); const hist = [];
    const rk = k.rail(new V3(-1.5, -1.95, -1.9), new V3(1.5, -1.95, -1.9)), hk = k.handle(rk.at(KSTART / K1), C.yellow, { constrain: rk.constrain });
    [['0', 0], ['critical', KC], [String(K1), K1]].forEach(([t, K]) => { k.label(t, '#9aa3b2', { size: 0.42, wide: 2, upright: true }).position.copy(rk.at(K / K1)).z -= 0.2; }); k.ball(C.white, 0.035).position.copy(rk.at(KC / K1));
    const geo = new THREE.SphereGeometry(0.055, 12, 8), mg = new THREE.MeshBasicMaterial({ color: C.green }), md = new THREE.MeshBasicMaterial({ color: C.grey }), balls = om.map(() => k.add(new THREE.Mesh(geo, md)));
    const arrow = k.arrow(C.pink, { shaft: 0.04, head: 0.22, headR: 0.09 }), O = new V3(), tip = new V3();
    return {
      hint: 'Slide the yellow ball to change how strongly each ball is pulled toward the average.',
      buttons: [{ label: () => 'Scatter', act: () => { th = phases(++s.seed); s.rs = 0; } }, { label: () => s.play ? 'Pause' : 'Play', act: () => { s.play = !s.play; } }],
      s, hk, hist, om, get th() { return th; },
      chart: () => ({ title: 'How far in step the crowd is', xlabel: 'Seconds, over the last minute', ylabel: 'Length of the pink arrow, r', ymin: 0, ymax: 1, xmax: 300, xstep: 0.2,
        series: [{ name: 'r', color: css(C.pink), ys: hist }], lines: [{ y: expected(s.K), color: '#e8eaee', name: 'Expected for an endless crowd' }] }),
      update(dt) {
        const K = s.K = K1 * rk.t(hk.p);
        if (s.play) { const n = Math.max(1, Math.min(12, Math.ceil(dt / SUB - 1e-9))); for (let i = 0; i < n; i++) advance(th, om, K, dt / n); s.t += dt; s.acc += dt; }
        field(th, F); s.r = Math.hypot(F[0], F[1]); s.psi = Math.atan2(F[1], F[0]); s.rs += (s.r - s.rs) * Math.min(1, dt / 1.5); s.locked = 0;
        for (let i = 0; i < N; i++) { const lock = K > KC && Math.abs(om[i]) < K * s.rs; if (lock) s.locked++; balls[i].material = lock ? mg : md; balls[i].position.set(RC * Math.cos(th[i]), RC * Math.sin(th[i]), zOf(i)); }
        arrow.set(O, tip.set(RC * F[0], RC * F[1], 0)); if (!hist.length || s.acc >= 0.2) { s.acc = Math.max(0, s.acc - 0.2); hist.push(s.r); if (hist.length > 301) hist.shift(); } k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Coupling K', fmt(s.K), 150, css(C.yellow)); row('Critical coupling', fmt(KC), 202); row('Length of the arrow, r', fmt(s.r), 254, css(C.pink)); row('Expected, endless crowd', fmt(expected(s.K)), 306); row('Balls locked in step', s.locked + ' of ' + N, 358, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.K <= KC ? ['Height sorts the balls by natural speed: the middle', 'ones barely turn, the top and bottom ones race round', 'in opposite directions. Each is pulled toward the pink', 'arrow, the average of them all. Below the critical', 'coupling the pull is too weak: the arrow stays short.']
          : ['Above the critical coupling the balls of middling', 'speed lock into one group and stay in step (green).', 'They lengthen the arrow, which then holds faster balls', 'too. For an endless crowd r = √(1 − critical / K).', 'A ball locks when its speed is under K r; grey run free.']).forEach((l, i) => x.fillText(l, 44, 424 + 38 * i));
      },
      reset() { s.seed = 4; th = phases(4); s.t = 0; s.acc = 0; s.rs = 0; s.play = true; hist.length = 0; hk.p.copy(rk.at(KSTART / K1)); k.dirty(); },
      test(T) {
        const o = {}, w = speeds(N), mean = a => a.reduce((p, q) => p + q, 0) / a.length;
        o.half_the_speeds_inside_the_width = w.filter(v => Math.abs(v) < GAM).length === N / 2 && Math.abs(mean(w)) < 1e-9 && T.near(KC, 2 * GAM);
        const free = phases(9), was = free.slice(); for (let i = 0; i < 120; i++) advance(free, w, 0, SUB); o.no_coupling_natural_speed = free.every((t, i) => T.near(t - was[i], w[i], 1e-9));
        const cur = th.slice(), [c, sn] = field(cur), r = Math.hypot(c, sn), psi = Math.atan2(sn, c); o.arrow_is_the_average = T.near(s.r, r, 1e-12) && T.near(s.psi, psi, 1e-12);
        o.pull_toward_arrow_equals_pairwise_sum = [0, 7, 33, 59].every(i => T.near(cur.reduce((a, t) => a + Math.sin(t - cur[i]), 0) / N, r * Math.sin(psi - cur[i]), 1e-12));
        const run = (K, secs) => { const a = phases(4); let sum = 0, m = 0; for (let i = 0; i < secs * 120; i++) { advance(a, w, K, SUB); if (i >= secs * 60) { const [p, q] = field(a); sum += Math.hypot(p, q); m++; } } return { r: sum / m, a }; };
        const hi = run(2.5, 60), mid = run(1.5, 60), lo = run(0.5, 60); o.above_critical_matches_theory = T.near(hi.r, expected(2.5), 0.05) && T.near(mid.r, expected(1.5), 0.07) && T.near(expected(2.5), Math.sqrt(0.6), 1e-12);
        o.below_critical_stays_scattered = lo.r < 0.25 && expected(0.5) === 0 && expected(KC) === 0;
        const [p, q] = field(hi.a), rr = Math.hypot(p, q), ps = Math.atan2(q, p); o.locked_balls_sit_at_asin = w.every((v, i) => Math.abs(v) > 0.8 * 2.5 * rr || Math.abs(Math.sin(hi.a[i] - ps) - v / (2.5 * rr)) < 0.1) && w.filter(v => Math.abs(v) < 0.8 * 2.5 * rr).length > 30;
        T.step(150); o.live_short_arrow = T.near(s.K, KSTART, 1e-9) && s.locked === 0 && mean(hist.slice(-10)) < 0.3 && T.near(s.t, 152 / 60, 0.01);
        T.dragTo(hk, new V3(1, 3, 3)); o.on_rail = T.near(s.K, 2.5, 1e-9) && T.near(hk.p.y, -1.95) && T.near(hk.p.z, -1.9); T.step(330); o.live_locks = mean(hist.slice(-10)) > 0.6 && s.locked > 30 && s.locked < N;
        T.press(1); const t0 = s.t, a0 = th[30]; T.step(5); o.pauses = !s.play && s.t === t0 && th[30] === a0; T.press(1); T.press(0); o.scatter = s.seed === 5 && s.r < 0.4;
        return o;
      },
    };
  },
};
