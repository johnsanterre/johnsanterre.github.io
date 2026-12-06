// Circles on circles: any closed curve is a sum of turning arms, each riding the tip of the one before. The arms
// are the Fourier terms of the blue curve, longest first. The viewer sets how many arms are used, and can reshape
// the blue curve by its corners.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, NH = 8, PER = 12, M = NH * PER, MAXA = 40, NC = 14, SEG = 28, PERIOD = 9, Z0 = 1.05, RY = -1.3;
const SHAPES = [
  { name: 'Arrow', at: i => [[1.5, 0], [0.5, 0.85], [0.5, 0.35], [-1.4, 0.35], [-1.4, 0], [-1.4, -0.35], [0.5, -0.35], [0.5, -0.85]][i] },
  { name: 'Star', at: i => { const r = i % 2 ? 0.42 : 0.95, a = TWO * i / NH + Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)]; } },
  { name: 'Square', at: i => { const a = TWO * i / NH + Math.PI / 4, m = 0.8 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [m * Math.cos(a), m * Math.sin(a)]; } },
];
// The Fourier terms of a closed curve given as n points [x, y]: term k is an arm of length r that turns k times per lap.
export function dft(zs) {
  const n = zs.length, out = [];
  for (let k = -n / 2; k < n / 2; k++) { let re = 0, im = 0; for (let j = 0; j < n; j++) { const a = -TWO * k * j / n, c = Math.cos(a), s = Math.sin(a); re += zs[j][0] * c - zs[j][1] * s; im += zs[j][0] * s + zs[j][1] * c; } out.push({ k, re: re / n, im: im / n, r: Math.hypot(re, im) / n }); }
  return out;
}
// The arms, longest first. The term k = 0 does not turn: it is the centre the chain starts from.
export const arms = cs => cs.filter(c => c.k !== 0).sort((a, b) => b.r - a.r);
// The tip of the first n arms at the moment u of the lap (0 to 1).
export function tip(centre, as, n, u, out = [0, 0]) { let x = centre.re, y = centre.im; for (let i = 0; i < n; i++) { const a = TWO * as[i].k * u, c = Math.cos(a), s = Math.sin(a); x += as[i].re * c - as[i].im * s; y += as[i].re * s + as[i].im * c; } out[0] = x; out[1] = y; return out; }
// Parseval: the root-mean-square gap between the curve and its n-arm copy is the root of the summed squares of the unused arms.
export const gap = (as, n) => Math.sqrt(as.slice(n).reduce((s, a) => s + a.r * a.r, 0));
export default {
  id: 'epicycles', group: 'Fourier and signals', title: 'Circles on circles', blurb: 'A chain of turning arms draws any closed curve.',
  create(k) {
    k.refGrid(2);
    const s = { n: 5, shape: 0, u: 0, gap: 0 };
    const onWall = v => { v.x = Math.max(-1.9, Math.min(1.9, v.x)); v.y = 0; v.z = Math.max(0.1, Math.min(2, v.z)); return v; };
    const rail = k.rail(new V3(-1.5, RY, 0), new V3(1.5, RY, 0)), hn = k.handle(rail.at((s.n - 1) / (MAXA - 1)), C.yellow, { constrain: rail.constrain });
    const hs = []; for (let i = 0; i < NH; i++) hs.push(k.handle(new V3(), C.blue, { radius: 0.1, constrain: onWall }));
    const load = n => { s.shape = n; hs.forEach((h, i) => { const [x, y] = SHAPES[n].at(i); h.p.set(x, 0, Z0 + y); }); k.dirty(); };
    const target = k.dyn(M + 1, C.blue, 1, true), curve = k.dyn(2 * M + 1, C.yellow, 1, true), chain = k.dyn(MAXA + 1, C.white, 1, true), rings = k.dyn(NC * SEG * 2, C.grey, 0.5), pen = k.ball(C.yellow, 0.06);
    k.label('1 arm', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(-1.5, RY, -0.28); k.label(MAXA + ' arms', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(1.5, RY, -0.28);
    const COS = [], SIN = []; for (let j = 0; j <= SEG; j++) { COS.push(Math.cos(TWO * j / SEG)); SIN.push(Math.sin(TWO * j / SEG)); }
    const v = new V3(), q = [0, 0]; let zs = [], centre = null, as = [], gaps = [0], key = '', drawn = -1; load(0);
    return {
      hint: 'Slide the yellow ball to use more or fewer arms. Grab a blue ball to reshape the curve.',
      buttons: [{ label: () => SHAPES[(s.shape + 1) % SHAPES.length].name, act: () => load((s.shape + 1) % SHAPES.length) }],
      s, hs, hn,
      chart: () => ({ title: 'Gap left by the arms', xlabel: 'Arms used', ylabel: 'Gap to the blue curve', xmax: MAXA, series: [{ name: 'Root-mean-square gap', color: css(C.yellow), ys: gaps, mark: s.n }] }),
      update(dt) {
        s.n = 1 + Math.round(rail.t(hn.p) * (MAXA - 1));
        const kk = hs.map(h => h.p.x.toFixed(4) + ',' + h.p.z.toFixed(4)).join();
        if (kk !== key) {                                  // the blue curve changed: sample it and find its arms again
          key = kk; zs = []; for (let i = 0; i < M; i++) { const e = Math.floor(i / PER), a = hs[e].p, b = hs[(e + 1) % NH].p, t = (i % PER) / PER; zs.push([a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]); }
          const cs = dft(zs); centre = cs.find(c => c.k === 0); as = arms(cs); gaps = []; for (let i = 0; i <= MAXA; i++) gaps.push(gap(as, i));
          for (let i = 0; i <= M; i++) target.put(i, v.set(zs[i % M][0], 0, zs[i % M][1])); target.flush(); drawn = -1;
        }
        if (s.n !== drawn) { drawn = s.n; for (let i = 0; i <= 2 * M; i++) { tip(centre, as, s.n, i / (2 * M), q); curve.put(i, v.set(q[0], 0, q[1])); } curve.flush(); s.gap = gaps[s.n]; }
        s.u = (s.u + dt / PERIOD) % 1;
        let x = centre.re, y = centre.im, ring = 0; chain.put(0, v.set(x, -0.01, y));
        for (let i = 0; i < s.n; i++) {
          const A = as[i], a = TWO * A.k * s.u, c = Math.cos(a), sn = Math.sin(a);
          if (i < NC) for (let j = 0; j < SEG; j++) { rings.put(ring++, v.set(x + A.r * COS[j], -0.01, y + A.r * SIN[j])); rings.put(ring++, v.set(x + A.r * COS[j + 1], -0.01, y + A.r * SIN[j + 1])); }
          x += A.re * c - A.im * sn; y += A.re * sn + A.im * c; chain.put(i + 1, v.set(x, -0.01, y));
        }
        chain.flush(s.n + 1); rings.flush(ring); pen.position.set(x, -0.01, y); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Arms used', String(s.n), 160, css(C.yellow)); row('Longest arm', fmt(as[0].r), 216); row('Shortest arm used', fmt(as[s.n - 1].r, 3), 272);
        row('Gap to the blue curve', fmt(s.gap, 3), 328, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = s.n === 1 ? ['One arm turning at a steady rate can only draw a', 'circle. This is the closest one arm can come.']
          : ['Each arm turns at its own steady whole-number rate', 'and rides on the tip of the arm before it. The last', 'tip draws the yellow curve.'];
        msg.concat(['The arms are the Fourier terms of the blue curve,', 'longest first. Sharp corners need many short, fast', 'arms, so the gap closes slowly at the end.']).forEach((l, i) => x.fillText(l, 44, 400 + 37 * i));
      },
      reset() { s.u = 0; hn.p.copy(rail.at(4 / (MAXA - 1))); load(0); },
      test(T) {
        const o = {}; T.step();
        const direct = n => Math.sqrt(zs.reduce((a, z, j) => { const p = tip(centre, as, n, j / M); return a + (p[0] - z[0]) ** 2 + (p[1] - z[1]) ** 2; }, 0) / M);
        o.gap_is_parseval = s.n === 5 && T.near(s.gap, direct(5), 1e-9) && s.gap > 0.01;
        o.all_arms_exact = direct(M - 1) < 1e-9; o.gap_never_grows = gaps.length === MAXA + 1 && gaps.every((g, i) => i === 0 || g <= gaps[i - 1] + 1e-12);
        const circ = []; for (let j = 0; j < 64; j++) circ.push([0.3 + 0.8 * Math.cos(TWO * j / 64), 0.2 + 0.8 * Math.sin(TWO * j / 64)]);
        const cc = dft(circ), ca = arms(cc), c0 = cc.find(c => c.k === 0); o.circle_is_one_arm = ca[0].k === 1 && T.near(ca[0].r, 0.8, 1e-9) && gap(ca, 1) < 1e-9 && T.near(c0.re, 0.3, 1e-9) && T.near(c0.im, 0.2, 1e-9);
        T.step(40); const p = tip(centre, as, s.n, s.u); o.pen_is_chain_tip = s.u > 0 && T.near(pen.position.x, p[0], 1e-6) && T.near(pen.position.z, p[1], 1e-6);
        T.dragTo(hn, rail.at(1)); o.rail_top = s.n === MAXA && T.near(s.gap, direct(MAXA), 1e-9); T.dragTo(hn, new V3(-9, 2, 2)); o.rail_bottom = s.n === 1 && T.near(hn.p.x, -1.5) && T.near(hn.p.y, RY) && T.near(hn.p.z, 0);
        T.dragTo(hs[0], new V3(0.6, 1.5, 5)); T.step(); o.reshaped_on_wall = T.near(hs[0].p.y, 0) && T.near(hs[0].p.z, 2) && T.near(zs[0][0], 0.6) && T.near(tip(centre, as, M - 1, 0)[0], 0.6, 1e-9) && T.near(s.gap, direct(1), 1e-9);
        T.press(0); T.step(); o.next_shape = s.shape === 1 && T.near(hs[0].p.x, SHAPES[1].at(0)[0]) && T.near(s.gap, direct(1), 1e-9);
        return o;
      },
    };
  },
};
