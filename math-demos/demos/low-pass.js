// Filtering: a noisy signal on the back wall and its spectrum in front, one bar for each frequency. The cut-off
// removes every bar to its right. Sliding it down smooths the signal, until it starts to cut the signal's own waves.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, N = 128, H = N / 2, XH = 1.9, TONES = [[1, 2, 0], [0.6, 5, 1], [0.4, 11, 2]], TOP = 11, NOISE = 0.35, WY = 1.0, ZS = 1.3, SA = 0.3, BY = -1.0, BA = 0.9, RY = -1.4;
// The clean signal is three waves (height, cycles, phase); the noisy one adds random jitter to every sample.
export const CLEAN = Array.from({ length: N }, (_, j) => TONES.reduce((a, [h, f, p]) => a + h * Math.sin(TWO * f * j / N + p), 0));
export const NOISY = (() => { const r = rng(21); return CLEAN.map(y => y + NOISE * 2 * (r() + r() + r() - 1.5)); })();
// The spectrum: for each whole number of cycles k from 0 to N/2, how much of that cosine and sine the signal holds.
export function spectrum(x) { const re = [], im = []; for (let k = 0; k <= H; k++) { let a = 0, b = 0; for (let j = 0; j < N; j++) { a += x[j] * Math.cos(TWO * k * j / N); b -= x[j] * Math.sin(TWO * k * j / N); } re.push(a); im.push(b); } return { re, im }; }
// The signal rebuilt from the frequencies 0 to kc only.
export function lowpass(sp, kc) { const y = []; for (let j = 0; j < N; j++) { let a = sp.re[0]; for (let k = 1; k <= kc; k++) { const th = TWO * k * j / N; a += (k === H ? 1 : 2) * (sp.re[k] * Math.cos(th) - sp.im[k] * Math.sin(th)); } y.push(a / N); } return y; }
// The root-mean-square distance between the filtered signal and the clean one for every cut-off, from the two spectra
// alone (Parseval): kept frequencies contribute their noise, removed ones contribute the clean signal they held.
export function errors(sx, sc) {
  const kept = [], lost = []; for (let k = 0; k <= H; k++) { const w = k === 0 || k === H ? 1 : 2; kept.push(w * ((sx.re[k] - sc.re[k]) ** 2 + (sx.im[k] - sc.im[k]) ** 2)); lost.push(w * (sc.re[k] ** 2 + sc.im[k] ** 2)); }
  return kept.map((_, kc) => { let e = 0; for (let k = 0; k <= H; k++) e += k <= kc ? kept[k] : lost[k]; return Math.sqrt(e) / N; });
}
const tx = j => -XH + 2 * XH * j / (N - 1), bx = k => -XH + 2 * XH * k / H;
export default {
  id: 'low-pass', group: 'Fourier and signals', title: 'Filtering out noise', blurb: 'Cut the high frequencies and the signal smooths.',
  create(k) {
    k.refGrid(2);
    const s = { kc: 32, err: 0, y: NOISY }, v = new V3(), sx = spectrum(NOISY), errs = errors(sx, spectrum(CLEAN));
    const amp = sx.re.map((r, i) => (i === 0 || i === H ? 1 : 2) / N * Math.hypot(r, sx.im[i]));
    const rail = k.rail(new V3(bx(0), RY, 0), new V3(bx(H), RY, 0)), h = k.handle(rail.at(s.kc / H), C.yellow, { constrain: rail.constrain });
    k.label('slow waves', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(-1.5, RY, -0.28); k.label('fast waves', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(1.5, RY, -0.28);
    k.add(k.segs([-XH, WY, ZS, XH, WY, ZS, -XH, BY, 0, XH, BY, 0], 0x9aa3b2, 0.4));
    const strip = (data, color, op, dy) => { const d = k.dyn(N, color, op, true); data.forEach((y, j) => d.put(j, v.set(tx(j), WY + dy, ZS + SA * y))); d.flush(); return d; };
    strip(NOISY, C.grey, 0.6, 0.02); strip(CLEAN, C.green, 1, 0.01); const filt = k.dyn(N, C.yellow, 1, true), keep = k.dyn(2 * (H + 1), C.yellow, 1), gone = k.dyn(2 * (H + 1), C.grey, 0.5), shade = k.quad(C.red, 0.12); let drawn = -1;
    return {
      hint: 'Slide the yellow ball left to remove fast waves. Find the cut-off that brings yellow closest to green.',
      s, h, errs,
      chart: () => ({ title: 'Distance from the clean signal', xlabel: 'Cut-off: cycles kept', ylabel: 'Root-mean-square distance', xmax: H, ymin: 0, series: [{ name: 'After the filter', color: css(C.yellow), ys: errs, mark: s.kc }], lines: [{ y: errs[H], color: '#9aa3b2', name: 'No filter' }] }),
      update() {
        s.kc = Math.round(rail.t(h.p) * H); if (s.kc === drawn) return; drawn = s.kc;
        s.y = lowpass(sx, s.kc); s.err = errs[s.kc]; s.y.forEach((y, j) => filt.put(j, v.set(tx(j), WY, ZS + SA * y))); filt.flush();
        let a = 0, b = 0; amp.forEach((m, i) => { const d = i <= s.kc ? keep : gone, n = i <= s.kc ? a++ : b++; d.put(2 * n, v.set(bx(i), BY, 0)); d.put(2 * n + 1, v.set(bx(i), BY, BA * m)); }); keep.flush(2 * a); gone.flush(2 * b);
        const x0 = bx(s.kc + 0.5), x1 = bx(H) + 0.04; shade.mesh.visible = shade.edge.obj.visible = s.kc < H; shade.set(new V3(x0, BY, 0), new V3(x1, BY, 0), new V3(x1, BY, 1.05), new V3(x0, BY, 1.05)); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Cut-off', s.kc + ' cycles', 160, css(C.yellow)); row('Frequencies removed', (H - s.kc) + ' of ' + (H + 1), 214);
        row('Distance from the clean signal', fmt(s.err, 3), 268, css(C.yellow)); row('With no filter', fmt(errs[H], 3), 322, '#9aa3b2');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; const fs = TONES.map(t => t[1]), lost = fs.filter(f => f > s.kc);
        (lost.length ? ['The cut-off is now below the signal’s own wave of', lost[0] + ' cycles. The filter is removing signal as well as', 'noise, and the yellow curve loses the shape of the', 'green one. Too low a cut-off is worse than none.']
          : ['The green signal is three waves, of ' + fs.join(', ').replace(/, (\d+)$/, ' and $1') + ' cycles:', 'the three tall bars. The noise is spread thinly over', 'every bar. Each bar removed to the right of ' + TOP, 'takes away noise alone, so the yellow curve moves', 'toward the green one.']).forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { h.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, setK = kc => { T.dragTo(h, rail.at(kc / H)); T.step(); }, rms = (a, b) => Math.sqrt(a.reduce((e, y, j) => e + (y - b[j]) ** 2, 0) / N);
        T.step(); o.distance_is_parseval = s.kc === 32 && T.near(s.err, rms(s.y, CLEAN), 1e-9) && [3, 11, 50].every(kc => T.near(errs[kc], rms(lowpass(sx, kc), CLEAN), 1e-9));
        setK(H); o.all_kept_is_the_signal = s.kc === H && rms(s.y, NOISY) < 1e-9 && T.near(s.err, rms(NOISY, CLEAN), 1e-9);
        setK(0); const mean = NOISY.reduce((a, b) => a + b, 0) / N; o.none_kept_is_the_mean = s.kc === 0 && s.y.every(y => Math.abs(y - mean) < 1e-9);
        // an independent filter: project the signal on each cosine and sine up to 7 cycles, and add the pieces
        setK(7); const cs = [], sn = []; for (let c = 1; c <= 7; c++) { let a = 0, b = 0; NOISY.forEach((y, i) => { a += y * Math.cos(TWO * c * i / N); b += y * Math.sin(TWO * c * i / N); }); cs.push(2 * a / N); sn.push(2 * b / N); }
        const proj = NOISY.map((_, j) => cs.reduce((a, c, i) => a + c * Math.cos(TWO * (i + 1) * j / N) + sn[i] * Math.sin(TWO * (i + 1) * j / N), mean)); o.matches_projection = s.kc === 7 && rms(s.y, proj) < 1e-9 && rms(proj, NOISY) > 0.1;
        const best = errs.indexOf(Math.min(...errs)); o.best_cut_is_the_top_wave = best === TOP && TOP === Math.max(...TONES.map(t => t[1])) && errs.slice(TOP).every((e, i, a) => i === 0 || e >= a[i - 1]) && errs[TOP] < 0.65 * errs[H];
        o.too_low_loses_the_signal = errs[4] > errs[H] && errs[1] > errs[4];
        setK(TOP); o.yellow_curve_is_the_filtered_signal = s.kc === TOP && T.near(filt.arr[3 * 40 + 2], ZS + SA * s.y[40], 1e-5) && T.near(s.err, errs[TOP], 1e-12) && Math.abs(amp[2] - 1) < 0.15 && Math.abs(amp[5] - 0.6) < 0.15;
        T.dragTo(h, new V3(9, 9, 9)); o.rail_end = s.kc === H && T.near(h.p.y, RY) && T.near(h.p.z, 0);
        return o;
      },
    };
  },
};
