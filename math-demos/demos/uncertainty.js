// Time and frequency: a pulse on the left wall and its spectrum on the right wall of a corner. Squeezing the pulse
// in time spreads its spectrum. The box on the floor is as wide as the pulse and as deep as the spectrum, and its
// corner can never come inside the pink curve: width in time × width in frequency is at least 1/2.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SX = 0.46, SY = 0.23, SMIN = 0.25, SMAX = 1, ZA = 1.5, PTS = 200, L = 1.4, FLOOR = 0.5, R10 = Math.sqrt(10), R2 = Math.SQRT1_2;
// The floor is turned 45°: time runs to the back right and frequency to the back left, so both walls face the viewer.
const at = (out, t, f, z) => out.set((t - f) * R2, (t + f) * R2, z);
const sinc = x => Math.abs(x) < 1e-9 ? 1 : Math.sin(x) / x;
// Each pulse g(u) is written with width 1 in time, and G(v) is its spectrum with G(0) = 1. Stretched to width s the
// pulse is g(t / s) and its spectrum is G(s·ω): the wider the one, the narrower the other.
export const SHAPES = [
  { name: 'Bell curve', g: u => Math.exp(-u * u / 4), G: v => Math.exp(-v * v) },
  { name: 'Triangle', g: u => Math.max(0, 1 - Math.abs(u) / R10), G: v => sinc(v * R10 / 2) ** 2 },
  { name: 'Two-sided decay', g: u => Math.exp(-Math.abs(u) / Math.SQRT2), G: v => 1 / (1 + 2 * v * v) },
];
// The two widths by direct sums: the standard deviation of g² in time, and of the squared spectrum in frequency. The
// second uses ∫ω²|G|²dω / ∫|G|²dω = ∫|g′|²dt / ∫|g|²dt, so that no slow tail of the spectrum is cut short.
export function widths(g, U = 40, n = 16000) { const h = 2 * U / n; let e = 0, m = 0, d = 0; for (let i = 0; i < n; i++) { const a = -U + i * h, b = a + h, ga = g(a), gb = g(b); e += (ga * ga + gb * gb) / 2 * h; m += (a * a * ga * ga + b * b * gb * gb) / 2 * h; d += (gb - ga) ** 2 / h; } return { time: Math.sqrt(m / e), freq: Math.sqrt(d / e) }; }
export default {
  id: 'uncertainty', group: 'Fourier and signals', title: 'Time and frequency', blurb: 'Squeeze a pulse in time and its spectrum spreads.',
  create(k) {
    const WID = SHAPES.map(S => widths(S.g)), s = { shape: 0, st: 0.6, wt: 0, sw: 0, prod: 0 }, v = new V3(), q = [new V3(), new V3(), new V3(), new V3()];
    const corner = out => at(out, -2 * SX * s.st * WID[s.shape].time, -2 * SY * WID[s.shape].freq / s.st, 0);   // the near corner of the box
    const h = k.handle(corner(new V3()), C.yellow, { radius: 0.13, constrain: u => { s.st = Math.max(SMIN, Math.min(SMAX, -(u.x + u.y) * R2 / (2 * SX * WID[s.shape].time))); return corner(u); } });
    const pulse = k.dyn(PTS + 1, C.blue, 1, true), spec = k.dyn(PTS + 1, C.green, 1, true), marks = k.dyn(16, 0xffffff, 0.45), box = k.quad(C.yellow, 0.16);
    const lines = [], put = (t, f, z) => { at(v, t, f, z); lines.push(v.x, v.y, v.z); }; [[-L, L, L, L], [L, -L, L, L], [-L, -L, -L, L], [-L, -L, L, -L], [0, -L, 0, L], [-L, 0, L, 0]].forEach(([a, b, c, d]) => { put(a, b, 0); put(c, d, 0); }); k.add(k.segs(lines, 0x9aa3b2, 0.3));
    const lim = [], K = 4 * SX * SY * FLOOR; for (let i = 0; i < 60; i++) { const a = K / L + (L - K / L) * i / 60, b = K / L + (L - K / L) * (i + 1) / 60; at(v, -a, -K / a, 0.01); lim.push(v.x, v.y, v.z); at(v, -b, -K / b, 0.01); lim.push(v.x, v.y, v.z); } k.add(k.segs(lim, C.pink));
    at(k.label('pulse, over time', css(C.blue), { size: 0.5, wide: 3, upright: true }).position, 0, L, 1.85); at(k.label('spectrum, over frequency', css(C.green), { size: 0.5, wide: 4, upright: true }).position, L, 0, 1.85);
    at(k.label('the floor', css(C.pink), { size: 0.5, wide: 2, upright: true }).position, -L - 0.3, -K / L, 0.12);
    return {
      hint: 'Grab the yellow corner of the box and pull it sideways to squeeze or stretch the pulse.',
      buttons: [{ label: () => SHAPES[(s.shape + 1) % SHAPES.length].name, act: () => { s.shape = (s.shape + 1) % SHAPES.length; } }],
      s, h,
      update() {
        const S = SHAPES[s.shape], W = WID[s.shape]; s.wt = s.st * W.time; s.sw = W.freq / s.st; s.prod = s.wt * s.sw; corner(h.p);
        for (let p = 0; p <= PTS; p++) { const u = -L + 2 * L * p / PTS; pulse.put(p, at(v, u, L, ZA * S.g(u / SX / s.st))); spec.put(p, at(v, L, u, ZA * S.G(s.st * u / SY))); } pulse.flush(); spec.flush();
        const bx = 2 * SX * s.wt, by = 2 * SY * s.sw; box.set(at(q[0], -bx, -by, 0.005), at(q[1], bx, -by, 0.005), at(q[2], bx, by, 0.005), at(q[3], -bx, by, 0.005));
        // two widths each way: lines from the sides of the box across the floor to each wall, and up the wall to the curve
        let n = 0; for (const sg of [-1, 1]) { const zp = ZA * S.g(2 * W.time), zs = ZA * S.G(2 * W.freq); marks.put(n++, at(v, sg * bx, by, 0)); marks.put(n++, at(v, sg * bx, L, 0)); marks.put(n++, v); marks.put(n++, at(v, sg * bx, L, zp));
          marks.put(n++, at(v, bx, sg * by, 0)); marks.put(n++, at(v, L, sg * by, 0)); marks.put(n++, v); marks.put(n++, at(v, L, sg * by, zs)); } marks.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 440, y); };
        row('Width in time', fmt(s.wt), 160, css(C.blue)); row('Width in frequency', fmt(s.sw), 216, css(C.green)); row('Product of the two', fmt(s.prod, 3), 272, css(C.yellow)); row('The floor', fmt(FLOOR, 3), 328, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Squeeze the pulse and its spectrum spreads: the box', 'changes shape and keeps its area.'].concat(s.prod < FLOOR + 1e-3 ? ['The bell curve is the one pulse that reaches the', 'floor, so the corner of its box rides the pink curve.'] : ['This pulse stays above the floor, so its corner', 'rides outside the pink curve and never crosses it.'],
          ['Width is the standard deviation of the squared', 'curve, frequency is in radians per second, and the', 'box reaches two widths each way.']).forEach((l, i) => x.fillText(l, 44, 388 + 36 * i));
      },
      reset() { s.shape = 0; s.st = 0.6; corner(h.p); k.dirty(); },
      test(T) {
        const o = {}, P = () => (-(h.p.x + h.p.y) * R2 / (2 * SX)) * ((h.p.x - h.p.y) * R2 / (2 * SY));   // the box's two half-sides, in widths, multiplied
        // an independent route: the spectrum by direct integration of the pulse, then the standard deviation of its square
        const spec1 = (g, st, w) => { let a = 0; const n = 4000, U = 12 * st, hh = 2 * U / n; for (let i = 0; i <= n; i++) { const t = -U + i * hh; a += (i === 0 || i === n ? 0.5 : 1) * g(t / st) * Math.cos(w * t) * hh; } return a; };
        const fwidth = (g, st, W) => { let e = 0, m = 0; const n = 400; for (let i = 0; i <= n; i++) { const w = -W + 2 * W * i / n, y = spec1(g, st, w) ** 2; e += y; m += w * w * y; } return Math.sqrt(m / e); };
        T.step(); o.bell_sits_on_the_floor = s.shape === 0 && T.near(s.prod, FLOOR, 1e-4) && T.near(P(), FLOOR, 1e-4) && T.near(s.wt, 0.6, 1e-4);
        o.width_measured_on_the_spectrum = T.near(fwidth(SHAPES[0].g, s.st, 8 / s.st), s.sw, 1e-3);
        T.dragTo(h, at(new V3(), -2 * SX * 0.3, 0.4, 1)); o.squeeze_spreads = T.near(s.wt, 0.3, 1e-4) && T.near(s.sw, 0.5 / 0.3, 1e-3) && T.near(h.p.z, 0) && T.near(P(), FLOOR, 1e-4) && T.near(fwidth(SHAPES[0].g, s.st, 8 / s.st), s.sw, 2e-3);
        o.spectra_match_the_integral = SHAPES.every(S => [0.4, 1, 2.2].every(w => T.near(spec1(S.g, 1, w) / spec1(S.g, 1, 0), S.G(w), 2e-3)));
        T.press(0); T.step(); o.triangle_is_above = s.shape === 1 && T.near(s.prod, Math.sqrt(0.3), 1e-3) && P() > FLOOR + 0.04 && T.near(s.wt, 0.3, 1e-3);
        T.press(0); T.step(); o.decay_is_higher_still = s.shape === 2 && T.near(s.prod, Math.SQRT1_2, 1e-3) && P() > FLOOR + 0.2;
        o.widths_are_one_by_design = WID.every(w => T.near(w.time, 1, 1e-3)) && WID.every(w => w.time * w.freq > FLOOR - 1e-4);
        T.dragTo(h, new V3(0, -9, 3)); o.widest = T.near(s.st, SMAX) && T.near(h.p.z, 0); T.dragTo(h, new V3(0, 9, 0)); o.narrowest = T.near(s.st, SMIN) && T.near(s.wt * s.sw, s.prod, 1e-12) && Math.abs(h.p.x) < 2 && Math.abs(h.p.y) < 2;
        return o;
      },
    };
  },
};
