// The Lyapunov exponent. Two paths of the Lorenz system start a chosen distance apart. The distance is multiplied by
// the same factor in every unit of time, so the chart of its logarithm climbs in a straight line until the gap is as large
// as the attractor. The slope of that line is the exponent. A first gap a thousand times smaller buys only a little time.
import { THREE, C, css, fmt, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SIG = 10, RHO = 28, BETA = 8 / 3, H = 0.005, SPEED = 2, NT = 2000, START = [-8, 8, 27], K = 12, ZC = 25, E0 = -8, E1 = -1, ESTART = -5, DT = 0.1, SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
// The Lorenz rule for a point (n = 3), or for a point together with a tiny arrow carried along by the flow (n = 6).
const rule = (p, o, n) => { o[0] = SIG * (p[1] - p[0]); o[1] = p[0] * (RHO - p[2]) - p[1]; o[2] = p[0] * p[1] - BETA * p[2];
  if (n > 3) { o[3] = SIG * (p[4] - p[3]); o[4] = (RHO - p[2]) * p[3] - p[4] - p[0] * p[5]; o[5] = p[1] * p[3] + p[0] * p[4] - BETA * p[5]; } };
const W = [0, 1, 2, 3, 4].map(() => new Float64Array(6));
export function rk4(p, h = H) {
  const n = p.length, [a, b, c, d, t] = W; rule(p, a, n); for (let i = 0; i < n; i++) t[i] = p[i] + h / 2 * a[i]; rule(t, b, n); for (let i = 0; i < n; i++) t[i] = p[i] + h / 2 * b[i]; rule(t, c, n);
  for (let i = 0; i < n; i++) t[i] = p[i] + h * c[i]; rule(t, d, n); for (let i = 0; i < n; i++) p[i] += h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]); return p;
}
// The average rate at which a tiny arrow along x grows over time T from a start: no second path is used. The arrow is
// carried by the linear part of the flow and shrunk back to length 1 after every step; the logs of the shrink factors add up.
export function exponent(T, start = START) { const p = [...start, 1, 0, 0]; let sum = 0; const n = Math.round(T / H); for (let i = 0; i < n; i++) { rk4(p); const l = Math.hypot(p[3], p[4], p[5]); sum += Math.log(l); p[3] /= l; p[4] /= l; p[5] /= l; } return sum / (n * H); }
// The time at which two paths that start d0 apart along x are first 1 apart.
export function splitTime(d0, start = START, tmax = 60) { const a = start.slice(), b = [start[0] + d0, start[1], start[2]]; for (let i = 1; i <= tmax / H; i++) { rk4(a); rk4(b); if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) >= 1) return i * H; } return Infinity; }
const p10 = e => '10⁻' + String(-e).split('').map(c => SUP[c]).join(''), sci = v => { if (v >= 0.01) return fmt(v, v < 1 ? 3 : 1); const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(1) + ' × ' + p10(e); };
let LAM = 0;
export default {
  id: 'lyapunov', group: 'Dynamics', title: 'Lyapunov exponent', blurb: 'How fast two nearby paths pull apart.',
  create(k) {
    LAM = LAM || exponent(300);
    const toM = (p, v) => v.set(p[0] / K, p[1] / K, (p[2] - ZC) / K), v = new V3(), A = [0, 0, 0], B = [0, 0, 0];
    const s = { t: 0, e: ESTART, d0: +('1e' + ESTART), sep: 0, rate: NaN, t1: Infinity, play: true, hist: [], prev: [] }, fit = [0, 0, 0, 0, 0];
    const h0 = k.handle(toM(START, new V3()), C.yellow, { constrain: p => clampBox(p, 2), onRelease: () => restart() });
    const rg = k.rail(new V3(-1.4, -1.95, -1.9), new V3(1.4, -1.95, -1.9)), tOf = e => (e - E0) / (E1 - E0), hg = k.handle(rg.at(tOf(ESTART)), C.pink, { radius: 0.12, constrain: rg.constrain, onRelease: h => h.p.copy(rg.at(tOf(s.e))) });
    for (let e = E0; e <= E1; e++) k.label(p10(e), '#9aa3b2', { size: 0.4, upright: true }).position.copy(rg.at(tOf(e))).add(v.set(0, 0, -0.2));
    k.label('first gap', css(C.pink), { size: 0.5, wide: 2, upright: true }).position.set(-2.05, -1.95, -1.75);
    const trail = c => { const d = k.dyn(NT, c, 0.9, true); d.n = 0; return d; }, ta = trail(C.blue), tb = trail(C.pink), ha = k.ball(C.blue, 0.07), hb = k.ball(C.pink, 0.07);
    const push = (d, p) => { if (d.n === NT) { d.arr.copyWithin(0, 3); d.n--; } d.put(d.n++, toM(p, v)); }, gap = () => Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    let acc = 0;
    function restart() { if (s.hist.length > 20) s.prev = s.hist; A[0] = h0.p.x * K; A[1] = h0.p.y * K; A[2] = h0.p.z * K + ZC; B[0] = A[0] + s.d0; B[1] = A[1]; B[2] = A[2];
      s.t = 0; s.sep = s.d0; s.rate = NaN; s.t1 = Infinity; s.hist = [s.d0]; fit.fill(0); ta.n = tb.n = 0; acc = 0; push(ta, A); push(tb, B); k.dirty(); }
    restart();
    return {
      hint: 'Slide the pink ball to choose the first gap. Grab the yellow ball to move where both paths start.',
      buttons: [{ label: () => 'Start again', act: () => restart() }, { label: () => s.play ? 'Pause' : 'Play', act: () => { s.play = !s.play; } }],
      s, A, B, h0, hg,
      chart: () => ({ title: 'Distance between the two paths', xlabel: 'Time (each line up is ten times the distance)', log: true, ymin: 1e-9, ymax: 100, xstep: DT, xmax: Math.max(300, s.hist.length - 1, s.prev.length - 1),
        series: [{ name: 'Run before', color: '#9aa3b2', ys: s.prev, faint: true }, { name: 'This run', color: css(C.pink), ys: s.hist }], lines: [{ y: 1, color: css(C.green), name: 'A gap of 1' }] }),
      update(dt) {
        const e = Math.round(E0 + (E1 - E0) * rg.t(hg.p)); if (e !== s.e) { s.e = e; s.d0 = +('1e' + e); restart(); }
        if (h0.held) restart();
        else if (s.play) {
          acc += dt * SPEED; let n = 0;
          while (acc >= H && n++ < 24) { acc -= H; rk4(A); rk4(B); s.t += H; push(ta, A); push(tb, B); const d = gap(); if (d >= 1 && s.t1 === Infinity) s.t1 = s.t;
            if (s.hist.length < 600 && s.t >= s.hist.length * DT - 1e-9) { s.hist.push(d);                 // a straight line fitted to log(distance) while the gap is under 1
              if (s.t1 === Infinity) { const y = Math.log(d); fit[0]++; fit[1] += s.t; fit[2] += y; fit[3] += s.t * s.t; fit[4] += s.t * y; if (fit[0] > 9) s.rate = (fit[0] * fit[4] - fit[1] * fit[2]) / (fit[0] * fit[3] - fit[1] * fit[1]); } } }
          if (acc >= H) acc = 0;
        }
        s.sep = gap(); ta.flush(ta.n); tb.flush(tb.n); toM(A, ha.position); toM(B, hb.position); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); }, split = s.t1 < Infinity;
        row('Gap at the start', p10(s.e), 150, css(C.pink)); row('Gap now, at time ' + fmt(s.t, 1), sci(s.sep), 204, css(C.pink));
        row('Growth per unit of time', Number.isFinite(s.rate) ? '× ' + fmt(Math.exp(s.rate)) : 'measuring', 258); row('Gap reached 1 at time', split ? fmt(s.t1, 1) : 'not yet', 312, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['On the chart each line up is ten times the gap, so a', 'straight climb means the gap is multiplied by the same', 'factor in every unit of time. The long-run average is', '× ' + fmt(Math.exp(LAM)) + ': a Lyapunov exponent of ln ' + fmt(Math.exp(LAM)) + ' = ' + fmt(LAM) + '.'].forEach((l, i) => x.fillText(l, 44, 386 + 38 * i));
        (split ? ['The gap is now as large as the attractor and can grow', 'no more: the two paths have nothing in common.']
          : ['A first gap ten times smaller delays the split by only', 'about ' + fmt(Math.LN10 / LAM, 1) + ' units of time. Try it with the pink ball.']).forEach((l, i) => x.fillText(l, 44, 550 + 36 * i));
      },
      reset() { s.play = true; s.prev = []; s.hist = []; toM(START, h0.p); hg.p.copy(rg.at(tOf(ESTART))); s.e = ESTART; s.d0 = +('1e' + ESTART); restart(); },
      test(T) {
        const o = {}; o.long_run_exponent = T.near(exponent(1000), 0.906, 0.03) && T.near(LAM, 0.906, 0.05);
        o.starts_at_the_chosen_gap = s.d0 === 1e-5 && s.hist[0] === 1e-5 && s.sep < 3e-5 && s.t > 0;
        T.step(120); const viaArrow = exponent(s.t), viaPaths = Math.log(s.sep / s.d0) / s.t; o.two_paths_match_the_carried_arrow = T.near(s.t, 4.07, 0.1) && T.near(viaPaths, viaArrow, 0.01) && viaArrow > 0.3;
        const n = s.hist.length, ts = s.hist.map((d, i) => i * DT).slice(1), ys = s.hist.slice(1).map(Math.log), mt = ts.reduce((a, b) => a + b) / (n - 1), my = ys.reduce((a, b) => a + b) / (n - 1);
        o.fitted_slope = n === 41 && T.near(s.rate, ts.reduce((a, t, i) => a + (t - mt) * (ys[i] - my), 0) / ts.reduce((a, t) => a + (t - mt) ** 2, 0), 0.02);
        const t5 = splitTime(1e-5), t8 = splitTime(1e-8); T.step(Math.min(600, Math.ceil((t5 - s.t) * 30) + 20)); o.split_time = T.near(s.t1, t5, 0.011) && s.t > t5 && t5 > 4;
        o.thousand_times_smaller_buys_little = t8 - t5 > 3 && t8 - t5 < 3 * Math.LN10 / 0.906 * 1.6 && t8 < 2 * t5;
        T.step(120); o.gap_stops_at_attractor_size = Math.max(...s.hist) < 60 && Math.max(...s.hist) > 5 && s.sep < 60;
        T.press(1); const t0 = s.t; T.step(5); o.pauses = !s.play && s.t === t0; T.press(1);
        T.dragTo(hg, rg.at(tOf(-7.3))); o.gap_snaps_to_a_stop = s.e === -7 && s.d0 === 1e-7 && T.near(hg.p.x, rg.at(tOf(-7)).x, 1e-9) && s.t < 0.1 && s.prev.length > 100 && s.hist[0] === 1e-7;
        T.dragTo(h0, new V3(0.5, 0.5, 0.5)); o.restarts_from_the_ball = s.t === 0 && T.near(A[0], 6) && T.near(A[2], 31) && T.near((B[0] - A[0]) / 1e-7, 1, 1e-6);
        return o;
      },
    };
  },
};
