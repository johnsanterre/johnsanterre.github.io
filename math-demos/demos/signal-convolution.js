// Convolution of signals: a window slides along a signal, and the output at each shift is the area of the signal
// times the window. A wide box averages the jitter away. A pair of spikes adds a late, quieter copy: an echo.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 200, XH = 1.9, DX = 2 * XH / (N - 1), HMAX = 20, DMIN = 5, DMAX = 60, ECHO = 0.6, BY = 1.0, BZ = 1.05, FY = -0.8, FZ = 0.15, SA = 0.8, RY = -1.7, START = 70;
// The signal: a sharp clap that dies away, a flat block, and jitter on top. It is zero near both ends.
export const SIGNAL = (() => { const r = rng(11), f = []; for (let i = 0; i < N; i++) { const clap = i >= 45 ? Math.exp(-(i - 45) / 14) : 0, block = i >= 95 && i < 115 ? 0.55 : 0; f.push(i < 30 || i >= 140 ? 0 : clap + block + 0.22 * (r() - 0.5)); } return f; })();
// A window is a list of weights w at offsets o. The box has 2h + 1 equal weights that add to one; the echo is two spikes.
export const box = h => { const ker = []; for (let o = -h; o <= h; o++) ker.push({ o, w: 1 / (2 * h + 1) }); return ker; };
export const echo = d => [{ o: 0, w: 1 }, { o: d, w: ECHO }];
// out[i] = the sum over the window of w × f[i − o]: the signal times the flipped window shifted to i, added up.
export const convolve = (f, ker) => f.map((_, i) => ker.reduce((a, { o, w }) => a + w * (f[i - o] || 0), 0));
export const rough = f => Math.sqrt(f.reduce((a, v, i) => a + (i ? (v - f[i - 1]) ** 2 : 0), 0) / (f.length - 1));   // the typical step between neighbouring samples
const px = i => -XH + i * DX;
export default {
  id: 'signal-convolution', group: 'Fourier and signals', title: 'Convolution of signals', blurb: 'Slide a window along a signal: smoothing, or an echo.',
  create(k) {
    k.refGrid(2);
    const s = { i: START, mode: 0, h: 10, d: 33, out: SIGNAL, sum: 0, rough: 1 }, v = new V3(), w = new V3();
    const onRow = u => { s.i = Math.max(0, Math.min(N - 1, Math.round((u.x + XH) / DX))); return u.set(px(s.i), BY, BZ - 0.32); };
    const hs = k.handle(onRow(new V3(px(START), 0, 0)), C.yellow, { radius: 0.12, constrain: onRow });
    const rail = k.rail(new V3(-1.5, RY, 0), new V3(1.5, RY, 0)), hw = k.handle(rail.at(0.5), C.pink, { constrain: rail.constrain });
    k.label('narrow', css(C.pink), { size: 0.5, wide: 2, upright: true }).position.set(-1.5, RY, -0.28); k.label('wide', css(C.pink), { size: 0.5, wide: 2, upright: true }).position.set(1.5, RY, -0.28);
    k.label('signal', css(C.blue), { size: 0.5, wide: 2, upright: true }).position.set(-2.2, BY, BZ + 0.15); k.label('output', css(C.green), { size: 0.5, wide: 2, upright: true }).position.set(-2.2, FY, FZ + 0.15);
    k.add(k.segs([-XH, BY, BZ, XH, BY, BZ, -XH, FY, FZ, XH, FY, FZ], 0x9aa3b2, 0.4));
    const sig = k.dyn(N, C.blue, 1, true); SIGNAL.forEach((f, i) => sig.put(i, v.set(px(i), BY, BZ + SA * f))); sig.flush();
    const out = k.dyn(N, C.green, 1, true), win = k.dyn(6, C.pink, 1), bars = k.dyn(2 * (2 * HMAX + 1), C.yellow, 0.9), link = k.dyn(2, C.yellow, 0.4), ball = k.ball(C.yellow, 0.075); let drawn = '';
    const at = i => SIGNAL[i] || 0, bar = (n, i) => { const x = px(Math.max(0, Math.min(N - 1, i))); bars.put(2 * n, v.set(x, BY, BZ)); bars.put(2 * n + 1, w.set(x, BY, BZ + SA * at(i))); };
    return {
      hint: 'Slide the yellow ball to move the window along the signal. The pink ball sets its width, or the echo’s delay.',
      buttons: [{ label: () => s.mode ? 'Box window' : 'Two spikes', act: () => { s.mode = 1 - s.mode; } }],
      s, hs, hw,
      update() {
        const t = rail.t(hw.p); s.h = Math.round(t * HMAX); s.d = DMIN + Math.round(t * (DMAX - DMIN));
        const key = s.mode + ':' + (s.mode ? s.d : s.h);
        if (key !== drawn) { drawn = key; s.out = convolve(SIGNAL, s.mode ? echo(s.d) : box(s.h)); s.rough = rough(s.out) / rough(SIGNAL); s.out.forEach((f, i) => out.put(i, v.set(px(i), FY, FZ + SA * f))); out.flush(); }
        const x0 = px(s.i), top = BZ + SA; let nb = 0; s.sum = 0;
        if (s.mode) {                                      // two spikes: one at the shift, a shorter one d samples before it
          const x1 = px(Math.max(0, s.i - s.d)); win.put(0, v.set(x0, BY - 0.01, BZ)); win.put(1, v.set(x0, BY - 0.01, BZ + SA)); win.put(2, v.set(x1, BY - 0.01, BZ)); win.put(3, v.set(x1, BY - 0.01, BZ + SA * ECHO)); win.flush(4);
          bar(nb++, s.i); bar(nb++, s.i - s.d); s.sum = at(s.i) + ECHO * at(s.i - s.d);
        } else {                                           // the box, and the part of the signal under it
          const a = px(Math.max(0, s.i - s.h)) - DX / 2, b = px(Math.min(N - 1, s.i + s.h)) + DX / 2; [[a, BZ], [a, top], [a, top], [b, top], [b, top], [b, BZ]].forEach((p, n) => win.put(n, v.set(p[0], BY - 0.01, p[1]))); win.flush(6);
          for (let u = s.i - s.h; u <= s.i + s.h; u++) { bar(nb++, u); s.sum += at(u); }
        }
        bars.flush(2 * nb); ball.position.set(x0, FY, FZ + SA * s.out[s.i]); link.put(0, hs.p); link.put(1, ball.position); link.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '34px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        if (s.mode) { row('Window: two spikes', s.d + ' apart', 160, css(C.pink)); row('Signal at the first spike', fmt(at(s.i)), 212); row('Signal at the second spike', fmt(at(s.i - s.d)), 264); row('Output = first + ' + ECHO + ' × second', fmt(s.out[s.i]), 316, css(C.yellow)); }
        else { row('Window: a box', (2 * s.h + 1) + ' samples', 160, css(C.pink)); row('Sum of the yellow bars', fmt(s.sum), 212); row('Output = sum ÷ width', fmt(s.out[s.i]), 264, css(C.yellow)); row('Jitter left in the output', fmt(100 * s.rough, 0) + '%', 316, css(C.green)); }
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.mode ? ['The window is now two spikes. The second is ' + ECHO, 'tall and reads the signal ' + s.d + ' samples earlier.', 'So the output is the signal plus a quieter copy of', 'itself that arrives late: an echo. Each spike in a', 'window makes one copy of the signal.']
          : ['The green output at each shift is the area of the', 'signal times the window. The box has area one, so', 'that area is the average of the signal under it.', s.h === 0 ? 'A box one sample wide changes nothing.' : 'A wide box averages the jitter away, and it rounds', s.h === 0 ? '' : 'off the clap’s sharp start as well.']).forEach((l, i) => x.fillText(l, 44, 386 + 38 * i));
      },
      reset() { s.mode = 0; onRow(hs.p.set(px(START), 0, 0)); hw.p.copy(rail.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}; T.step();
        // the definition, written out in full: out[i] = Σ f[u]·g[i − u], with g held as an array whose middle is offset 0
        const dense = (f, g) => f.map((_, i) => { let a = 0; for (let u = 0; u < N; u++) a += f[u] * g[i - u + N]; return a; });
        const gb = h => { const g = new Array(2 * N + 1).fill(0); for (let q = -h; q <= h; q++) g[q + N] = 1 / (2 * h + 1); return g; }, same = (a, b) => a.every((y, i) => Math.abs(y - b[i]) < 1e-12), total = a => a.reduce((p, q) => p + q, 0);
        o.matches_the_definition = s.h === 10 && !s.mode && same(s.out, dense(SIGNAL, gb(10)));
        let m = 0; for (let u = s.i - 10; u <= s.i + 10; u++) m += SIGNAL[u]; o.output_is_the_average = s.i === START && T.near(s.sum, m, 1e-12) && T.near(s.out[s.i], m / 21, 1e-12) && T.near(ball.position.z, FZ + SA * m / 21, 1e-6);
        o.area_is_kept = T.near(total(s.out), total(SIGNAL), 1e-9);
        T.dragTo(hw, rail.at(1)); o.wide_box_smooths = s.h === HMAX && s.rough < 0.3 && T.near(s.rough, rough(dense(SIGNAL, gb(HMAX))) / rough(SIGNAL), 1e-9) && T.near(total(s.out), total(SIGNAL), 1e-9);
        T.dragTo(hw, rail.at(0)); o.one_sample_changes_nothing = s.h === 0 && same(s.out, SIGNAL) && T.near(s.rough, 1, 1e-12);
        T.dragTo(hs, new V3(0.5, -3, 3)); o.shift_ball_stays_on_its_row = T.near(hs.p.y, BY) && T.near(hs.p.z, BZ - 0.32) && s.i === Math.round((0.5 + XH) / DX) && T.near(ball.position.x, hs.p.x, 1e-6);
        T.press(0); T.dragTo(hw, rail.at(0.5)); const d = s.d; o.two_spikes_make_an_echo = s.mode === 1 && d > DMIN && d < DMAX && s.out.every((y, i) => Math.abs(y - (SIGNAL[i] + ECHO * (SIGNAL[i - d] || 0))) < 1e-12) && T.near(s.sum, s.out[s.i], 1e-12);
        const ge = new Array(2 * N + 1).fill(0); ge[N] = 1; ge[N + d] = ECHO; o.echo_matches_the_definition = same(s.out, dense(SIGNAL, ge));
        return o;
      },
    };
  },
};
