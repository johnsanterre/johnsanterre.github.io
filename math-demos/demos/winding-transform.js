// Finding a frequency: the signal on the back wall is wound round a circle on the floor, like thread on a spool.
// At most winding rates the crests land on every side and the wound curve's centre of mass stays in the middle.
// When the winding rate matches a frequency in the signal, the crests pile up on one side and it moves out.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, DUR = 2, N = 400, R = 0.8, CX = 0, CY = 0.15, NU0 = 0.5, NU1 = 7, NS = 131, SPEC = 2.4, RY = -1.9, WY = 1.9, WZ = 1.3, WA = 0.3;
const SIGNALS = [{ name: 'One tone', tones: [[1, 3]], noise: 0 }, { name: 'Two tones', tones: [[1, 2], [0.6, 5]], noise: 0 }, { name: 'Tone in noise', tones: [[0.7, 4]], noise: 0.45 }];
export const tj = j => (j + 0.5) * DUR / N;               // the middle of each short slice of time
export function signal(n) { const S = SIGNALS[n], r = rng(7), g = []; for (let j = 0; j < N; j++) { let y = S.noise * 2 * (r() + r() + r() - 1.5); for (const [a, f] of S.tones) y += a * Math.cos(TWO * f * tj(j)); g.push(y); } return g; }
// The centre of mass of the signal wound round the origin nu times a second: the average of g(t)·e^(−2πi·nu·t).
export function centre(g, nu) { let re = 0, im = 0; for (let j = 0; j < N; j++) { const a = TWO * nu * tj(j); re += g[j] * Math.cos(a); im -= g[j] * Math.sin(a); } return [re / N, im / N]; }
export default {
  id: 'winding-transform', group: 'Fourier and signals', title: 'Finding a frequency', blurb: 'Wind a signal round a circle and watch its centre.',
  create(k) {
    k.refGrid(2);
    const s = { sig: 0, nu: 2.2, re: 0, im: 0, r: 0, best: 0, match: false }, v = new V3(), nuOf = t => NU0 + (NU1 - NU0) * t;
    const rail = k.rail(new V3(-1.8, RY, 0), new V3(1.8, RY, 0)), h = k.handle(rail.at((s.nu - NU0) / (NU1 - NU0)), C.yellow, { constrain: rail.constrain });
    k.label('slow winding', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(-1.45, RY, -0.28); k.label('fast winding', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(1.45, RY, -0.28);
    const ring = []; for (let i = 0; i < 64; i++) { const a = TWO * i / 64, b = TWO * (i + 1) / 64; ring.push(CX + R * Math.cos(a), CY + R * Math.sin(a), 0.01, CX + R * Math.cos(b), CY + R * Math.sin(b), 0.01); } k.add(k.segs(ring, 0x9aa3b2, 0.35));
    k.add(k.segs([-1.9, WY, WZ, 1.9, WY, WZ], 0x9aa3b2, 0.4));
    const wave = k.dyn(N, C.blue, 1, true), wound = k.dyn(N, C.blue, 1, true), spec = k.dyn(NS, C.pink, 1, true), post = k.dyn(2, C.pink, 0.6), mark = k.ball(C.pink, 0.06), com = k.ball(C.pink, 0.1), arm = k.dyn(2, C.pink, 1);
    let g = [], sp = [], drawn = -1;
    return {
      hint: 'Slide the yellow ball to change how fast the signal is wound. Hunt for the rate that pulls the pink ball out.',
      buttons: [{ label: () => SIGNALS[(s.sig + 1) % SIGNALS.length].name, act: () => { s.sig = (s.sig + 1) % SIGNALS.length; } }],
      s, h,
      update() {
        if (s.sig !== drawn) {                             // a new signal: draw it, and its centre's distance at every winding rate
          drawn = s.sig; g = signal(s.sig); g.forEach((y, j) => wave.put(j, v.set(-1.9 + 3.8 * tj(j) / DUR, WY, WZ + WA * y))); wave.flush();
          sp = []; let b = 0; for (let i = 0; i < NS; i++) { const c = centre(g, nuOf(i / (NS - 1))); sp.push(Math.hypot(c[0], c[1])); if (sp[i] > sp[b]) b = i; spec.put(i, v.set(rail.at(i / (NS - 1)).x, RY, SPEC * sp[i])); } spec.flush(); s.best = nuOf(b / (NS - 1));
        }
        s.nu = nuOf(rail.t(h.p)); [s.re, s.im] = centre(g, s.nu); s.r = Math.hypot(s.re, s.im); s.match = s.r > 0.2;
        for (let j = 0; j < N; j++) { const a = TWO * s.nu * tj(j); wound.put(j, v.set(CX + R * g[j] * Math.cos(a), CY - R * g[j] * Math.sin(a), 0.02)); } wound.flush();
        com.position.set(CX + R * s.re, CY + R * s.im, 0.03); arm.put(0, v.set(CX, CY, 0.03)); arm.put(1, com.position); arm.flush();
        mark.position.set(h.p.x, RY, SPEC * s.r); post.put(0, h.p); post.put(1, mark.position); post.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 380, y); };
        row('Winding rate', fmt(s.nu) + ' turns a second', 160, css(C.yellow)); row('Centre of mass', fmt(s.r, 3) + ' from the middle', 216, css(C.pink)); row('Pink curve peaks at', fmt(s.best) + ' turns a second', 272);
        x.font = '28px ' + SANS; x.fillStyle = s.match ? css(C.yellow) : '#c3c9d3';
        (s.match ? ['The winding rate matches a frequency in the signal.', 'Every crest lands on the same side of the circle,', 'and the centre of mass is pulled out of the middle.']
          : ['The blue signal is wound round the circle on the', 'floor. Its crests land on every side and pull', 'against each other, so the centre of mass stays put.']).forEach((l, i) => x.fillText(l, 44, 346 + 38 * i));
        x.fillStyle = '#c3c9d3'; ['The pink curve in front records that distance for', 'every winding rate. Its tall peaks mark the', 'frequencies in the signal: it is the spectrum.'].forEach((l, i) => x.fillText(l, 44, 480 + 38 * i));
      },
      reset() { s.sig = 0; h.p.copy(rail.at((2.2 - NU0) / (NU1 - NU0))); k.dirty(); },
      test(T) {
        const o = {}, setNu = nu => { T.dragTo(h, rail.at((nu - NU0) / (NU1 - NU0))); T.step(); }, sinc = x => Math.abs(x) < 1e-12 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
        // the exact centre of mass of a·cos(2πft) wound nu times a second for DUR seconds, from the integral
        const exact = (a, f, nu) => { const p = Math.PI * (f - nu) * DUR, q = Math.PI * (f + nu) * DUR, sp = sinc((f - nu) * DUR), sq = sinc((f + nu) * DUR); return [a / 2 * (Math.cos(p) * sp + Math.cos(q) * sq), a / 2 * (Math.sin(p) * sp - Math.sin(q) * sq)]; };
        setNu(2.3); const e = exact(1, 3, 2.3); o.centre_matches_the_integral = T.near(s.nu, 2.3, 1e-9) && T.near(s.re, e[0], 2e-4) && T.near(s.im, e[1], 2e-4) && !s.match;
        o.curve_is_the_signal_wound = [9, 137, 366].every(j => { const a = TWO * s.nu * tj(j); return T.near(wound.arr[3 * j], CX + R * Math.cos(TWO * 3 * tj(j)) * Math.cos(a), 1e-5) && T.near(wound.arr[3 * j + 1], CY - R * Math.cos(TWO * 3 * tj(j)) * Math.sin(a), 1e-5); });
        setNu(3); o.matched_rate_pulls_the_centre_out = T.near(s.r, 0.5, 1e-6) && s.match && T.near(com.position.x, CX + R * 0.5, 1e-5); setNu(4); o.whole_turns_cancel = s.r < 1e-6 && !s.match;
        o.peak_is_the_tone = T.near(s.best, 3, 0.06) && T.near(mark.position.z, SPEC * s.r, 1e-6);
        T.press(0); setNu(5); const e2 = exact(1, 2, 5), e5 = exact(0.6, 5, 5); o.two_tones_add = s.sig === 1 && T.near(s.re, e2[0] + e5[0], 2e-4) && T.near(s.im, e2[1] + e5[1], 2e-4) && T.near(s.r, 0.3, 1e-3);
        setNu(2); o.other_tone_found = T.near(s.r, 0.5, 1e-3) && T.near(s.best, 2, 0.06);
        T.press(0); T.step(); o.tone_found_in_noise = s.sig === 2 && T.near(s.best, 4, 0.11);
        T.dragTo(h, new V3(9, 9, 9)); o.rail_end = T.near(s.nu, NU1) && T.near(h.p.y, RY) && T.near(h.p.z, 0);
        return o;
      },
    };
  },
};
