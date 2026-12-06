// Spectrogram: a tone that rises in pitch. Over the whole time its spectrum (pink, at the left edge) is a smear
// that cannot say when. Looking through a short sliding window gives the wall: time across, pitch up, and a
// bulge wherever that pitch is sounding. A longer window is sharper in pitch and blurrier in time.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, FS = 128, DUR = 2, N = FS * DUR, F0 = 8, RATE = 16, FTOP = 48, G = 48, WMIN = 0.03, WMAX = 0.25, STEPS = 24, TONE = 16, CLICK = 6, TCLICK = 1.5, PAD = 1.25, OFF = PAD * FS, NP = N + 2 * OFF;
const SX = 1.7, SZ = 0.72, ZC = 1.25, WY = 0.8, DEPTH = 0.9, SIGZ = 0.25, RY = -1.5, tx = t => -SX + 2 * SX * t / DUR, fz = f => ZC - SZ + 2 * SZ * f / FTOP, RIDGE = '#f0e6a0';
// Two signals, each a rule for its height at time t: a tone that lasts DUR seconds and climbs from F0 by RATE cycles a
// second every second, and a steady tone that never stops, with one sharp click added at TCLICK. A signal is kept as
// FS samples a second, from PAD seconds before the time shown to PAD seconds after it; sample n is the time (n − OFF)/FS.
export const SIGNALS = [
  { name: 'Rising tone', at: t => t < 0 || t >= DUR ? 0 : Math.sin(TWO * (F0 * t + RATE / 2 * t * t)), click: -1, mid: 1, fc: F0 + RATE },
  { name: 'Tone and click', at: t => Math.sin(TWO * TONE * t), click: TCLICK * FS + OFF, mid: 0.5, fc: TONE },
];
export const samples = sg => Float64Array.from({ length: NP }, (_, n) => sg.at((n - OFF) / FS) + (n === sg.click ? CLICK : 0));
// The short-time transform: the signal seen through a bell-shaped window of width w centred at time tau, at pitch f.
// It is divided by half the window's area, so that a steady tone of height 1 reads 1.
export function stft(x, tau, f, w) {
  let re = 0, im = 0; const n0 = Math.max(0, Math.ceil((tau - 5 * w) * FS) + OFF), n1 = Math.min(NP - 1, Math.floor((tau + 5 * w) * FS) + OFF);
  for (let n = n0; n <= n1; n++) { const t = (n - OFF) / FS, g = x[n] * Math.exp(-((t - tau) ** 2) / (2 * w * w)); re += g * Math.cos(TWO * f * t); im -= g * Math.sin(TWO * f * t); }
  return Math.hypot(re, im) / (w * FS * Math.sqrt(TWO) / 2);
}
// The width s of a ridge whose height falls away as exp(−d²/(2s²)), measured from heights taken step apart.
export function ridgeWidth(vals, step) { let e = 0, m1 = 0, m2 = 0; vals.forEach((y, i) => { const p = y * y; e += p; m1 += i * p; m2 += i * i * p; }); return Math.sqrt(2 * (m2 / e - (m1 / e) ** 2)) * step; }
export const pitchBlur = (x, sg, w) => ridgeWidth(Array.from({ length: 129 }, (_, i) => stft(x, sg.mid, sg.fc + (i - 64) / 4, w)), 0.25);
export const timeBlur = (x, w) => ridgeWidth(Array.from({ length: 129 }, (_, i) => stft(x, TCLICK + (i - 64) * w / 12, 36, w)), w / 12);
export default {
  id: 'chirp', group: 'Fourier and signals', title: 'Spectrogram', blurb: 'A sliding window shows a pitch climbing over time.',
  create(k) {
    const s = { sig: 0, w: 0, thick: 0, clickw: 0 }, v = new V3(), lo = new THREE.Color(0x10243c), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(RIDGE);
    const rail = k.rail(new V3(-1.5, RY, 0), new V3(1.5, RY, 0)), h = k.handle(rail.at(0.5), C.yellow, { constrain: rail.constrain }), tag = (t, x, y, z) => k.label(t, '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(x, y, z);
    tag('short window', -1.5, RY, -0.28); tag('long window', 1.5, RY, -0.28); tag('time', SX - 0.3, WY, -0.08); tag('pitch', -SX - 0.25, WY, ZC + SZ + 0.14);
    k.add(k.segs([-SX, WY, ZC - SZ, SX, WY, ZC - SZ, SX, WY, ZC - SZ, SX, WY, ZC + SZ, SX, WY, ZC + SZ, -SX, WY, ZC + SZ, -SX, WY, ZC + SZ, -SX, WY, ZC - SZ, -SX, WY, SIGZ, SX, WY, SIGZ], 0x9aa3b2, 0.4));
    // cosines and sines of every pitch on the grid at every sample, worked out once
    const COS = [], SIN = []; for (let j = 0; j <= G; j++) { const c = new Float64Array(NP), sn = new Float64Array(NP); for (let n = 0; n < NP; n++) { c[n] = Math.cos(TWO * FTOP * j / G * (n - OFF) / FS); sn[n] = Math.sin(TWO * FTOP * j / G * (n - OFF) / FS); } COS.push(c); SIN.push(sn); }
    // the surface stands up as a wall: its own x is time, its own y (pitch) points up, and its height bulges toward the viewer
    const mag = new Float64Array((G + 1) * (G + 1)), xw = new Float64Array(NP), whole = [], surf = k.liveSurface({ n: G, half: 1, opacity: 0.95 }); surf.mesh.rotation.x = Math.PI / 2; surf.mesh.scale.set(SX, SZ, 1); surf.mesh.position.set(0, WY, ZC);
    const wave = k.dyn(1025, C.blue, 1, true), spike = k.dyn(2, C.blue, 1), env = [k.dyn(121, C.yellow, 1, true), k.dyn(121, C.yellow, 1, true)], smear = k.dyn(97, C.pink, 1, true); let x = samples(SIGNALS[0]), drawn = '', drawnSig = -1;
    function grid() {                                      // one column of the wall for each place the window stops
      const norm = s.w * FS * Math.sqrt(TWO) / 2;
      for (let i = 0; i <= G; i++) { const tau = DUR * i / G, n0 = Math.max(0, Math.ceil((tau - 5 * s.w) * FS) + OFF), n1 = Math.min(NP - 1, Math.floor((tau + 5 * s.w) * FS) + OFF); for (let n = n0; n <= n1; n++) xw[n] = x[n] * Math.exp(-(((n - OFF) / FS - tau) ** 2) / (2 * s.w * s.w));
        for (let j = 0; j <= G; j++) { let re = 0, im = 0; const c = COS[j], sn = SIN[j]; for (let n = n0; n <= n1; n++) { re += xw[n] * c[n]; im += xw[n] * sn[n]; } mag[j * (G + 1) + i] = Math.hypot(re, im) / norm; } }
      surf.set((X, Y) => DEPTH * mag[Math.round((Y + 1) / 2 * G) * (G + 1) + Math.round((X + 1) / 2 * G)], (X, Y, z, c) => { const t = Math.min(1, z / DEPTH); if (t < 0.4) c.lerpColors(lo, mid, t / 0.4); else c.lerpColors(mid, hi, (t - 0.4) / 0.6); });
    }
    return {
      hint: 'Slide the yellow ball to make the window shorter or longer, and watch the ridge get thicker or thinner.',
      buttons: [{ label: () => SIGNALS[1 - s.sig].name, act: () => { s.sig = 1 - s.sig; } }],
      s, h,
      update() {
        const sg = SIGNALS[s.sig]; s.w = WMIN * (WMAX / WMIN) ** (Math.round(rail.t(h.p) * STEPS) / STEPS);
        if (s.sig !== drawnSig) {                          // a new signal: its trace under the wall and its whole-time spectrum at the left edge
          drawnSig = s.sig; x = samples(sg); for (let p = 0; p <= 1024; p++) wave.put(p, v.set(tx(DUR * p / 1024), WY, SIGZ + 0.16 * sg.at(Math.min(DUR * p / 1024, DUR - 1e-9)))); wave.flush();
          spike.put(0, v.set(tx(TCLICK), WY, SIGZ)); spike.put(1, v.set(tx(TCLICK), WY, SIGZ + 0.26)); spike.flush(); spike.obj.visible = sg.click >= 0;
          whole.length = 0; for (let i = 0; i <= 96; i++) { let re = 0, im = 0; for (let n = OFF; n < OFF + N; n++) { re += x[n] * Math.cos(TWO * i / 2 * n / FS); im += x[n] * Math.sin(TWO * i / 2 * n / FS); } whole.push(Math.hypot(re, im)); }
          const top = Math.max(...whole); whole.forEach((y, i) => { whole[i] = y / top; smear.put(i, v.set(-SX - 0.05 - 0.4 * y / top, WY, fz(i / 2))); }); smear.flush();
        }
        const key = s.sig + '|' + s.w; if (key === drawn) return; drawn = key; grid();
        s.thick = pitchBlur(x, sg, s.w); s.clickw = s.sig ? timeBlur(x, s.w) : 0;
        env.forEach((d, e) => { for (let p = 0; p <= 120; p++) { const t = Math.max(0, Math.min(DUR, sg.mid + (p - 60) / 60 * 4 * s.w)); d.put(p, v.set(tx(t), WY - 0.01, SIGZ + (e ? -0.16 : 0.16) * Math.exp(-((t - sg.mid) ** 2) / (2 * s.w * s.w)))); } d.flush(); }); k.dirty();
      },
      draw(c) {
        const row = (label, text, y, col = '#e8eaee') => { c.font = '34px ' + SERIF; c.fillStyle = col; c.fillText(label, 44, y); c.fillText(text, 520, y); };
        row('Window length', fmt(s.w, 3) + ' s', 160, css(C.yellow));
        if (s.sig) { row('Thickness of the tone’s ridge', fmt(s.thick) + ' cycles/s', 212); row('Length of the click’s ridge', fmt(s.clickw, 3) + ' s', 264); row('Product of the two', fmt(s.thick * s.clickw, 3), 316, RIDGE); }
        else { row('Pitch blur from the window', fmt(1 / (TWO * s.w)) + ' cycles/s', 212); row('Pitch climbs in one window by', fmt(RATE * s.w) + ' cycles/s', 264); row('Thickness of the ridge', fmt(s.thick) + ' cycles/s', 316, RIDGE); }
        c.font = '28px ' + SANS; c.fillStyle = '#c3c9d3';
        (s.sig ? ['A longer window pins the steady tone to a thinner', 'ridge, and smears the click over a longer time.', 'A shorter window does the opposite. The product', 'of the two blurs never changes: it is 1/(2π) = ' + fmt(1 / TWO, 3), 'for this bell-shaped window.', 'Pink, left: the whole signal’s spectrum shows the', 'tone, and cannot say when the click came.']
          : ['Time runs across and pitch runs up. The wall bulges', 'where a pitch is sounding: the ridge climbs, ' + F0 + ' to ' + (F0 + RATE * DUR) + '.', 'A short window cannot tell close pitches apart. A', 'long one stays open while the pitch climbs. Either', 'way the ridge is thick; it is thinnest in between.', 'Pink, left: the whole signal’s spectrum is a smear', 'that cannot say when.']).forEach((l, i) => c.fillText(l, 44, 378 + 36 * i));
      },
      reset() { s.sig = 0; h.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, setW = m => { T.dragTo(h, rail.at(m / STEPS)); T.step(); }, theory = w => Math.hypot(1 / (TWO * w), RATE * w), x0 = samples(SIGNALS[0]);
        // a slow, direct transform to check the surface against
        const slow = (xs, tau, f, w) => { let re = 0, im = 0, sw = 0; for (let n = 0; n < NP; n++) { const t = (n - OFF) / FS, g = Math.exp(-((t - tau) ** 2) / (2 * w * w)); sw += g; re += xs[n] * g * Math.cos(TWO * f * t); im += xs[n] * g * Math.sin(TWO * f * t); } return Math.hypot(re, im) / (sw / 2); };
        T.step(); const w0 = s.w; o.surface_is_the_transform = T.near(w0, Math.sqrt(WMIN * WMAX), 1e-9) && [[24, 20], [24, 24], [30, 31], [10, 40]].every(([i, j]) => T.near(mag[j * (G + 1) + i], slow(x0, DUR * i / G, FTOP * j / G, w0), 1e-3));
        o.ridge_climbs_with_the_pitch = [12, 24, 36].every(i => { let b = 0; for (let j = 0; j <= G; j++) if (mag[j * (G + 1) + i] > mag[b * (G + 1) + i]) b = j; return b * FTOP / G === F0 + RATE * DUR * i / G; });
        o.thickness_matches_theory = T.near(s.thick / theory(w0), 1, 0.02);
        setW(0); const short = s.thick; o.short_window_is_thick = T.near(s.w, WMIN, 1e-9) && T.near(short / theory(WMIN), 1, 0.02);
        setW(STEPS); const long = s.thick; o.long_window_is_thick_too = T.near(s.w, WMAX, 1e-9) && T.near(long / theory(WMAX), 1, 0.03);
        let best = 0, bt = 9; for (let m = 0; m <= STEPS; m++) { const w = WMIN * (WMAX / WMIN) ** (m / STEPS), y = pitchBlur(x0, SIGNALS[0], w); if (y < bt) { bt = y; best = w; } } o.thinnest_in_between = Math.abs(Math.log(best * Math.sqrt(TWO * RATE))) < 0.1 && bt < 0.6 * Math.min(short, long);
        const span = () => whole.filter(y => y > 0.5).length / 2; o.whole_spectrum_is_a_smear = span() > 0.8 * RATE * DUR;
        T.press(0); T.step(); o.tone_and_click_trade = s.sig === 1 && span() < 2 && T.near(s.thick * TWO * s.w, 1, 0.02) && T.near(s.clickw / s.w, 1, 0.02) && T.near(s.thick * s.clickw * TWO, 1, 0.03);
        setW(4); const a = [s.thick, s.clickw]; setW(20); o.longer_window_sharper_pitch_blurrier_time = s.thick < a[0] / 3 && s.clickw > 3 * a[1] && T.near(s.thick * s.clickw, a[0] * a[1], 0.01);
        T.dragTo(h, new V3(-9, 9, 9)); o.rail_end = T.near(h.p.x, -1.5) && T.near(h.p.y, RY) && T.near(s.w, WMIN, 1e-9);
        return o;
      },
    };
  },
};
