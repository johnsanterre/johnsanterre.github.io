// Sampling and aliasing: a wave is known only at the yellow dots. With more than two dots per cycle the wave is
// pinned down. With fewer, the same dots also fit a slower wave (pink) that is not there. On the floor, the wave's
// frequency folds back at half the sample rate.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, FTOP = 12, XH = 1.9, WY = 0.8, WZ = 1.25, WA = 0.6, PTS = 480, MAXD = 25, FY = -1.3, NY = -1.8;
// The slowest wave through the samples of a wave of f cycles a second, taken fs times a second.
export const alias = (f, fs) => Math.abs(f - fs * Math.round(f / fs));
const fx = f => -XH + 2 * XH * f / FTOP, tx = t => -XH + 2 * XH * t;
export default {
  id: 'aliasing', group: 'Fourier and signals', title: 'Sampling and aliasing', blurb: 'Too few samples show a slower wave that is not there.',
  create(k) {
    k.refGrid(2);
    const s = { f: 3, fs: 16, fa: 3, nd: 0, aliased: false }, v = new V3();
    const railF = k.rail(new V3(fx(0.5), FY, 0), new V3(fx(FTOP), FY, 0)), railS = k.rail(new V3(fx(1), NY, 0), new V3(fx(FTOP), NY, 0));
    const hf = k.handle(railF.at((s.f - 0.5) / (FTOP - 0.5)), C.blue, { constrain: railF.constrain }), hs = k.handle(railS.at((s.fs / 2 - 1) / (FTOP - 1)), C.yellow, { constrain: railS.constrain });
    k.add(k.segs([-XH, WY, WZ, XH, WY, WZ], 0x9aa3b2, 0.4));
    const wave = k.dyn(PTS + 1, C.blue, 1, true), ghost = k.dyn(PTS + 1, C.pink, 1, true), stems = k.dyn(2 * MAXD, C.yellow, 0.45), fold = k.dyn(25, C.pink, 1, true), band = k.quad(C.yellow, 0.1);
    const dots = []; for (let i = 0; i < MAXD; i++) dots.push(k.ball(C.yellow, 0.055)); const seen = k.ball(C.pink, 0.1);
    const lw = k.label('the wave', css(C.blue), { size: 0.5, wide: 2, upright: true }), ln = k.label('half the sample rate', css(C.yellow), { size: 0.5, wide: 4, upright: true }); let drawn = '';
    return {
      hint: 'Slide the blue ball to change the wave and the yellow ball to change how often it is sampled.',
      s, hf, hs, dots,
      update() {
        s.f = Math.round((0.5 + (FTOP - 0.5) * railF.t(hf.p)) * 10) / 10; s.fs = Math.round((1 + (FTOP - 1) * railS.t(hs.p)) * 10) / 5;
        s.fa = alias(s.f, s.fs); s.aliased = s.fs < 2 * s.f - 1e-9; s.nd = Math.floor(s.fs + 1e-9) + 1;
        lw.position.set(hf.p.x, FY, 0.34); ln.position.set(Math.min(1.2, hs.p.x), NY, -0.3);
        const key = s.f + '|' + s.fs; if (key === drawn) return; drawn = key;
        for (let p = 0; p <= PTS; p++) { const t = p / PTS; wave.put(p, v.set(tx(t), WY, WZ + WA * Math.cos(TWO * s.f * t))); ghost.put(p, v.set(tx(t), WY, WZ + WA * Math.cos(TWO * s.fa * t))); }
        wave.flush(); ghost.flush(); ghost.obj.visible = s.aliased;
        dots.forEach((d, n) => { const t = n / s.fs; d.visible = n < s.nd; if (n >= s.nd) return; d.position.set(tx(t), WY, WZ + WA * Math.cos(TWO * s.f * t)); stems.put(2 * n, v.set(tx(t), WY, WZ)); stems.put(2 * n + 1, d.position); });
        stems.flush(2 * s.nd);
        const half = fx(s.fs / 2); band.set(v.set(fx(0), -2.05, 0.004).clone(), new V3(half, -2.05, 0.004), new V3(half, -1.05, 0.004), new V3(fx(0), -1.05, 0.004));
        seen.position.set(fx(s.fa), FY, 0); seen.visible = fold.obj.visible = s.aliased;
        for (let i = 0; i < 25; i++) { const u = i / 24; fold.put(i, v.set(hf.p.x + (fx(s.fa) - hf.p.x) * u, FY, 0.55 * Math.sin(Math.PI * u))); } fold.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 370, y); };
        row('The wave', fmt(s.f, 1) + ' cycles a second', 160, css(C.blue)); row('Samples', fmt(s.fs, 1) + ' a second', 216, css(C.yellow));
        row('Samples per cycle', fmt(s.fs / s.f), 272); row('The dots trace', fmt(s.fa, 1) + ' cycles a second', 328, s.aliased ? css(C.pink) : '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const edge = Math.abs(s.fs - 2 * s.f) < 1e-9;
        (edge ? ['Exactly two samples per cycle is the edge. These', 'dots catch every crest and trough, but the same', 'wave shifted a quarter cycle would read zero at', 'every dot. It takes more than two per cycle.']
          : s.aliased ? ['Fewer than two samples per cycle. The pink wave', 'is slower, it passes through every dot, and it is', 'not there. Nothing in the dots can tell the two', 'apart. On the floor, the wave’s frequency has', 'folded back at half the sample rate.']
          : ['More than two samples per cycle. The slowest wave', 'that passes through every dot is the true one. On', 'the floor, the blue ball is inside the yellow band:', 'below half the sample rate.']).forEach((l, i) => x.fillText(l, 44, 400 + 38 * i));
      },
      reset() { hf.p.copy(railF.at((3 - 0.5) / (FTOP - 0.5))); hs.p.copy(railS.at((8 - 1) / (FTOP - 1))); drawn = ''; k.dirty(); },
      test(T) {
        const o = {}, setTo = (f, fs) => { T.dragTo(hf, railF.at((f - 0.5) / (FTOP - 0.5))); T.dragTo(hs, railS.at((fs / 2 - 1) / (FTOP - 1))); T.step(); };
        const brute = (f, fs) => { let b = 1e9; for (let m = 0; m <= 40; m++) b = Math.min(b, Math.abs(f - m * fs)); return b; };
        // every dot lies on the true wave and on the slower wave the panel names
        const dotsFit = () => { let ok = s.nd === Math.floor(s.fs + 1e-9) + 1 && dots.filter(d => d.visible).length === s.nd; for (let n = 0; n < s.nd; n++) { const t = n / s.fs; if (!T.near(dots[n].position.z, WZ + WA * Math.cos(TWO * s.fa * t), 1e-6) || !T.near(dots[n].position.z, WZ + WA * Math.cos(TWO * s.f * t), 1e-6)) ok = false; } return ok; };
        T.step(); o.start_is_not_aliased = s.f === 3 && s.fs === 16 && s.fa === 3 && !s.aliased && dotsFit() && !ghost.obj.visible;
        setTo(9, 10); o.nine_sampled_at_ten_looks_like_one = T.near(s.fa, 1, 1e-9) && s.aliased && dotsFit() && T.near(seen.position.x, fx(1), 1e-6);
        setTo(8, 8); o.one_sample_per_cycle_is_flat = T.near(s.fa, 0, 1e-9) && dotsFit() && T.near(dots[3].position.z, WZ + WA, 1e-6);
        setTo(7.3, 5.4); o.dots_fit_both_waves = s.f === 7.3 && s.fs === 5.4 && s.aliased && dotsFit() && T.near(s.fa, brute(7.3, 5.4), 1e-9);
        let ok = true; for (let f = 0.5; f <= 12; f += 0.1) for (let fs = 2; fs <= 24; fs += 0.2) { const a = alias(f, fs); if (Math.abs(a - brute(f, fs)) > 1e-9 || a > fs / 2 + 1e-9 || (fs > 2 * f + 1e-6 && Math.abs(a - f) > 1e-9)) ok = false; } o.folds_into_half_the_rate = ok;
        setTo(6, 12); o.exactly_two_is_the_edge = !s.aliased && T.near(s.fa, 6, 1e-9) && T.near(s.fs / s.f, 2, 1e-9) && dotsFit();
        T.dragTo(hf, new V3(-9, 4, 4)); o.rail_keeps_the_ball = T.near(hf.p.y, FY) && T.near(hf.p.z, 0) && s.f === 0.5;
        return o;
      },
    };
  },
};
