// Building a square wave: odd sine waves added one at a time. Each row on the floor is one wave, and the yellow
// curve on the back wall is their sum. The crest beside the jump gets narrower but never lower: it stays about
// nine percent of the jump above the square wave (the Gibbs effect).
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, PI = Math.PI, NMAX = 30, PTS = 160, SUMPTS = 800, XH = 1.9, WIDE = PI, CLOSE = PI / 8;
const SY = 1.9, SZ = 1.25, SA = 0.52, RZ = 0.45, RA = 0.33, RY = -2, rowY = j => -1.5 + 2.8 * (j - 1) / (NMAX - 1);
// The sum of the first n odd sine waves, sin t + sin 3t / 3 + sin 5t / 5 + ..., scaled to approach a square wave of height 1.
export const partial = (n, t) => { let s = 0; for (let j = 1; j <= n; j++) s += Math.sin((2 * j - 1) * t) / (2 * j - 1); return 4 / PI * s; };
// The slope of the sum is (2/π)·sin(2nt)/sin(t), so the first crest after the jump at t = 0 is at π/(2n).
export const peakAt = n => PI / (2 * n);
export const overshoot = n => (partial(n, peakAt(n)) - 1) / 2;      // the crest's height above the square wave, as a share of the jump from −1 to 1
// The limit of the overshoot: ((2/π)·Si(π) − 1) / 2, with Si(π) the integral of sin(t)/t from 0 to π, by Simpson's rule.
export const GIBBS = (() => { const m = 2000, h = PI / m, f = t => t === 0 ? 1 : Math.sin(t) / t; let a = f(0) + f(PI); for (let i = 1; i < m; i++) a += (i % 2 ? 4 : 2) * f(i * h); return (2 / PI * a * h / 3 - 1) / 2; })();
export default {
  id: 'square-wave', group: 'Fourier and signals', title: 'Building a square wave', blurb: 'Add sine waves; the crest by the jump never goes.',
  create(k) {
    k.refGrid(2);
    const s = { n: 4, zoom: false, over: 0 }, v = new V3();
    const rail = k.rail(new V3(-1.5, RY, 0), new V3(1.5, RY, 0)), h = k.handle(rail.at((s.n - 1) / (NMAX - 1)), C.yellow, { constrain: rail.constrain });
    k.label('1 wave', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(-1.5, RY, -0.28); k.label(NMAX + ' waves', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(1.5, RY, -0.28);
    // the square wave itself, and the level the crest settles at
    k.add(k.segs([-XH, SY, SZ - SA, 0, SY, SZ - SA, 0, SY, SZ - SA, 0, SY, SZ + SA, 0, SY, SZ + SA, XH, SY, SZ + SA], 0xffffff, 0.55));
    const lim = SZ + SA * (1 + 2 * GIBBS); k.add(k.segs([-XH, SY, lim, XH, SY, lim], C.pink, 0.6));
    const rows = []; for (let j = 0; j < NMAX; j++) rows.push(k.dyn(PTS + 1, C.blue, 0.9, true));
    const sum = k.dyn(SUMPTS + 1, C.yellow, 1, true), peak = k.ball(C.pink, 0.06); let drawn = '';
    const overs = []; for (let n = 1; n <= NMAX; n++) overs.push(100 * overshoot(n));
    function fill() {
      const W = s.zoom ? CLOSE : WIDE;
      rows.forEach((r, i) => { const m = 2 * i + 1; for (let p = 0; p <= PTS; p++) r.put(p, v.set(-XH + 2 * XH * p / PTS, rowY(i + 1), RZ + RA * 4 / PI * Math.sin(m * (-W + 2 * W * p / PTS)) / m)); r.flush();
        r.obj.material.color.setHex(i < s.n ? C.blue : C.grey); r.obj.material.opacity = i < s.n ? 1 : 0.22; });
      for (let p = 0; p <= SUMPTS; p++) sum.put(p, v.set(-XH + 2 * XH * p / SUMPTS, SY, SZ + SA * partial(s.n, -W + 2 * W * p / SUMPTS))); sum.flush();
      const px = XH * peakAt(s.n) / W; peak.visible = px <= XH; peak.position.set(px, SY, SZ + SA * (1 + 2 * s.over));
    }
    return {
      hint: 'Slide the yellow ball to add sine waves. The pink line is the height the crest settles at.',
      buttons: [{ label: () => s.zoom ? 'Whole wave' : 'Zoom on jump', act: () => { s.zoom = !s.zoom; } }],
      s, h,
      chart: () => ({ title: 'Overshoot beside the jump', xlabel: 'Sine waves added', ylabel: 'Percent of the jump', ymin: 8, ymax: 14, yn: 3, xmax: NMAX - 1, xticks: [1, 10, 20, 30].map(n => ({ i: n - 1, label: String(n) })),
        series: [{ name: 'Overshoot', color: css(C.yellow), ys: overs, mark: s.n - 1 }], lines: [{ y: 100 * GIBBS, color: css(C.pink), name: 'Limit ' + fmt(100 * GIBBS) + '%' }] }),
      update() {
        s.n = 1 + Math.round(rail.t(h.p) * (NMAX - 1)); s.over = overshoot(s.n);
        const key = s.n + '|' + s.zoom; if (key !== drawn) { drawn = key; fill(); k.dirty(); }
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 340, y); };
        row('Waves added', String(s.n), 160, css(C.yellow)); row('Fastest wave', (2 * s.n - 1) + ' cycles', 216, css(C.blue));
        row('Overshoot', fmt(100 * s.over) + '% of the jump', 272, css(C.pink)); row('Crest to jump', fmt(25 / s.n) + '% of a cycle', 328);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each blue row is a sine wave of 1, 3, 5, ... cycles.', 'The 3-cycle wave is a third as tall, and so on.', 'Yellow, on the back wall, is their sum.',
          'More waves press the sum onto the square wave,', 'but the crest beside the jump only moves closer.', 'Its height settles at ' + fmt(100 * GIBBS) + '% of the jump, never zero.'].forEach((l, i) => x.fillText(l, 44, 396 + 37 * i));
      },
      reset() { s.zoom = false; h.p.copy(rail.at(3 / (NMAX - 1))); k.dirty(); },
      test(T) {
        const o = {}; T.step();
        const scan = n => { let best = -9, at = 0; for (let i = 1; i < 20000; i++) { const t = PI * i / 20000, y = partial(n, t); if (y > best) { best = y; at = t; } } return [best, at]; };
        const [b4, a4] = scan(4); o.crest_is_the_highest_point = s.n === 4 && T.near(s.over, (b4 - 1) / 2, 1e-6) && T.near(a4, peakAt(4), 2e-4);
        o.one_wave = T.near(overshoot(1), (4 / PI - 1) / 2, 1e-12);
        let dec = true; for (let n = 2; n <= 200; n++) if (!(overshoot(n) < overshoot(n - 1) && overshoot(n) > GIBBS)) dec = false; o.falls_but_stays_above_limit = dec;
        o.limit_is_the_known_constant = T.near(GIBBS, 0.0894899, 1e-6) && T.near(overshoot(3000), GIBBS, 1e-6);
        o.sum_tends_to_the_square = Math.abs(partial(400, PI / 2) - 1) < 2e-3 && Math.abs(partial(400, 0.3) - 1) < 0.01 && T.near(partial(7, -1.1), -partial(7, 1.1), 1e-12);
        T.dragTo(h, rail.at(1)); o.rail_top = s.n === NMAX && T.near(s.over, (scan(NMAX)[0] - 1) / 2, 1e-5) && T.near(peak.position.z, SZ + SA * scan(NMAX)[0], 1e-5) && T.near(overs[NMAX - 1], 100 * s.over, 1e-9);
        T.press(0); o.zoom_spreads_the_jump = s.zoom && T.near(peak.position.x, XH * (PI / (2 * NMAX)) / CLOSE, 1e-6) && T.near(sum.arr[3 * (SUMPTS / 2) + 2], SZ, 1e-6);
        T.dragTo(h, new V3(-9, 3, 3)); o.rail_bottom = s.n === 1 && T.near(h.p.x, -1.5) && T.near(h.p.y, RY) && T.near(h.p.z, 0) && !peak.visible;
        return o;
      },
    };
  },
};
