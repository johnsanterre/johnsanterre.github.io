// Beats: two waves of nearby frequency drift in and out of step. Where they line up the sum is tall, and where
// they are opposite it cancels, so the sum swells and fades at the difference of the two frequencies.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, DUR = 2, PTS = 480, XH = 1.9, FLO = 4, FHI = 12, A = 0.3, SCROLL = 0.25, RY = -1.8;
const ROWS = [{ y: 1.8, z: 1.62 }, { y: 0.9, z: 1.28 }, { y: -0.4, z: 0.72 }];
export const beatRate = (f1, f2) => Math.abs(f1 - f2);     // swells per second
export const envelope = (f1, f2, t) => 2 * Math.abs(Math.cos(Math.PI * (f1 - f2) * t));   // the height the sum can reach at time t
export default {
  id: 'beats', group: 'Fourier and signals', title: 'Beats', blurb: 'Two close frequencies add to a tone that swells and fades.',
  create(k) {
    k.refGrid(2);
    const s = { f1: 8, f2: 9, beat: 1, period: 1, t0: 0 }, v = new V3(), fOf = t => FLO + Math.round(t * (FHI - FLO) * 4) / 4;
    const r1 = k.rail(new V3(-1.9, RY, 0), new V3(-0.25, RY, 0)), r2 = k.rail(new V3(0.25, RY, 0), new V3(1.9, RY, 0));
    const h1 = k.handle(r1.at((s.f1 - FLO) / (FHI - FLO)), C.blue, { constrain: r1.constrain }), h2 = k.handle(r2.at((s.f2 - FLO) / (FHI - FLO)), C.green, { constrain: r2.constrain });
    k.label('first wave', css(C.blue), { size: 0.5, wide: 3, upright: true }).position.set(-1.07, RY, -0.28); k.label('second wave', css(C.green), { size: 0.5, wide: 3, upright: true }).position.set(1.07, RY, -0.28);
    k.label('sum', css(C.yellow), { size: 0.55, wide: 2, upright: true }).position.set(-2.15, ROWS[2].y, ROWS[2].z);
    k.add(k.segs(ROWS.flatMap(r => [-XH, r.y, r.z, XH, r.y, r.z]), 0x9aa3b2, 0.35));
    const w1 = k.dyn(PTS + 1, C.blue, 1, true), w2 = k.dyn(PTS + 1, C.green, 1, true), sumS = k.dyn(PTS + 1, C.yellow, 1, true), up = k.dyn(PTS + 1, C.pink, 1, true), down = k.dyn(PTS + 1, C.pink, 1, true);
    return {
      hint: 'Slide the blue and green balls to set the two frequencies. Bring them close together, then make them equal.',
      s, h1, h2,
      update(dt) {
        s.f1 = fOf(r1.t(h1.p)); s.f2 = fOf(r2.t(h2.p)); s.beat = beatRate(s.f1, s.f2); s.period = s.beat ? 1 / s.beat : Infinity; s.t0 += dt * SCROLL;
        for (let p = 0; p <= PTS; p++) {
          const t = s.t0 + DUR * p / PTS, x = -XH + 2 * XH * p / PTS, a = Math.cos(TWO * s.f1 * t), b = Math.cos(TWO * s.f2 * t), e = envelope(s.f1, s.f2, t);
          w1.put(p, v.set(x, ROWS[0].y, ROWS[0].z + A * a)); w2.put(p, v.set(x, ROWS[1].y, ROWS[1].z + A * b)); sumS.put(p, v.set(x, ROWS[2].y, ROWS[2].z + A * (a + b)));
          up.put(p, v.set(x, ROWS[2].y, ROWS[2].z + A * e)); down.put(p, v.set(x, ROWS[2].y, ROWS[2].z - A * e));
        }
        w1.flush(); w2.flush(); sumS.flush(); up.flush(); down.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 330, y); };
        row('First wave', fmt(s.f1) + ' cycles a second', 160, css(C.blue)); row('Second wave', fmt(s.f2) + ' cycles a second', 216, css(C.green));
        row('Beats', fmt(s.beat) + ' a second', 272, css(C.pink)); row('Pitch of the sum', fmt((s.f1 + s.f2) / 2) + ' cycles a second', 328, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.beat === 0 ? ['The two waves have the same frequency, so they', 'stay in step for ever. There are no beats: the sum', 'is one steady wave, twice as tall.']
          : ['Where the two waves are in step they add to a wave', 'twice as tall. Where they are opposite they cancel.', 'They fall out of step and back in ' + fmt(s.beat) + ' times a', 'second, the difference of the two frequencies, so', 'each swell (pink outline) lasts ' + fmt(s.period) + ' seconds.',
            'The closer the frequencies, the slower the beat.']).forEach((l, i) => x.fillText(l, 44, 400 + 38 * i));
      },
      reset() { h1.p.copy(r1.at((8 - FLO) / (FHI - FLO))); h2.p.copy(r2.at((9 - FLO) / (FHI - FLO))); s.t0 = 0; k.dirty(); },
      test(T) {
        const o = {}, setF = (h, r, f) => { T.dragTo(h, r.at((f - FLO) / (FHI - FLO))); T.step(); }, val = (strip, row, p) => (strip.arr[3 * p + 2] - ROWS[row].z) / A;
        // the drawn sum against the product form 2·cos(π(f1 − f2)t)·cos(π(f1 + f2)t): inside the pink outline everywhere, and reaching it
        const check = () => { let ok = true, top = 0; for (let p = 0; p <= PTS; p++) { const t = s.t0 + DUR * p / PTS, y = val(sumS, 2, p), prod = 2 * Math.cos(Math.PI * (s.f1 - s.f2) * t) * Math.cos(Math.PI * (s.f1 + s.f2) * t); if (Math.abs(y - prod) > 1e-5 || Math.abs(y) > val(up, 2, p) + 1e-5 || !T.near(val(down, 2, p), -val(up, 2, p), 1e-5)) ok = false; top = Math.max(top, Math.abs(y)); } return ok && top > 1.9; };
        // the number of times the drawn sum fades in the two seconds shown, counted from its size in 32 slices of time
        const fades = () => { const B = 32, m = new Array(B).fill(0); for (let p = 0; p < PTS; p++) { const b = Math.floor(p * B / PTS); m[b] = Math.max(m[b], Math.abs(val(sumS, 2, p))); } let n = 0; for (let b = 1; b < B - 1; b++) if (m[b] < 1.4 && m[b] <= m[b - 1] && m[b] < m[b + 1]) n++; return n; };
        T.step(3); o.sum_is_the_product = s.f1 === 8 && s.f2 === 9 && check(); o.one_beat_a_second = s.beat === 1 && fades() === DUR * 1;
        setF(h2, r2, 10); o.two_beats_a_second = s.beat === 2 && fades() === DUR * 2 && check();
        setF(h2, r2, 8); o.equal_frequencies_no_beat = s.beat === 0 && fades() === 0 && check() && T.near(val(sumS, 2, 100), 2 * val(w1, 0, 100), 1e-5);
        setF(h1, r1, 11.5); o.difference_either_way_round = s.beat === 3.5 && T.near(s.period, 1 / 3.5, 1e-12) && fades() === DUR * 3.5 && check();
        T.dragTo(h1, new V3(-9, 0, 2)); o.rail_keeps_the_ball = T.near(h1.p.x, -1.9) && T.near(h1.p.y, RY) && T.near(h1.p.z, 0) && s.f1 === FLO;
        const t0 = s.t0; T.step(60); o.scrolls_steadily = T.near(s.t0 - t0, SCROLL, 1e-9);
        return o;
      },
    };
  },
};
