// Resonance: a mass hangs by a spring from a hand that shakes up and down. The viewer sets how fast the hand shakes.
// Near the spring's own frequency the mass swings far more than the hand, and it lags the hand by a quarter turn.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ZETAS = [0.1, 0.2, 0.4], NAMES = ['light', 'medium', 'heavy'], HAND = 0.12, TOP = 1.85, REST = 0.75, W0 = 2 * Math.PI * 0.6, R0 = 0.6, N = 96;
const rOf = x => 0.2 + (x + 1.8) / 1.8, xOf = r => -1.8 + 1.8 * (r - 0.2);         // the rail: 0.2 to 2.2 times the natural frequency
// The steady motion of x″ + 2ζ x′ + x = cos(rt) is gain · cos(rt − lag), with r the driving frequency over the natural one.
export const gain = (r, z) => 1 / Math.hypot(1 - r * r, 2 * z * r);
export const lag = (r, z) => Math.atan2(2 * z * r, 1 - r * r);
export default {
  id: 'resonance', group: 'Differential equations', title: 'Resonance', blurb: 'Shake a spring at the right rate and it swings wide.',
  create(k) {
    k.refGrid(2);
    const s = { r: R0, zi: 0, th: 0, gain: 0, lag: 0 }, v = new V3();
    const rail = k.rail(new V3(-1.8, -0.7, 0), new V3(1.8, -0.7, 0)), onRail = p => { rail.constrain(p); if (Math.abs(p.x - xOf(1)) < 0.05) p.x = xOf(1); return p; };
    const hr = k.handle(new V3(xOf(R0), -0.7, 0), C.yellow, { constrain: onRail });
    k.add(k.segs([-1.8, 0, TOP + HAND, 1.8, 0, TOP + HAND, -1.8, 0, TOP - HAND, 1.8, 0, TOP - HAND], C.blue, 0.6)); k.add(k.segs([-1.8, 0, REST, 1.8, 0, REST, xOf(1), 0, 0, xOf(1), 0, 2, xOf(1), -0.7, 0, xOf(1), 0, 0], 0xffffff, 0.35));
    k.label('natural frequency', '#e8eaee', { size: 0.6, wide: 3, px: 62, upright: true }).position.set(xOf(1), 0, 2.15);
    k.label('slow', '#9aa3b2', { size: 0.55, upright: true }).position.set(-1.8, -0.7, -0.25); k.label('fast', '#9aa3b2', { size: 0.55, upright: true }).position.set(1.8, -0.7, -0.25);
    const env = [k.dyn(101, C.pink, 0.8, true), k.dyn(101, C.pink, 0.8, true)], spring = k.dyn(97, 0xffffff, 0.9, true), mass = k.ball(C.pink, 0.13);
    const hand = k.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), new THREE.MeshLambertMaterial({ color: C.blue })));
    const hs = new Array(N + 1).fill(0), ms = new Array(N + 1).fill(0); let drawn = '';
    function curves() {                                 // how far the mass swings at every driving frequency: the pink band it moves in
      const z = ZETAS[s.zi]; for (let i = 0; i <= 100; i++) { const r = 0.2 + 0.02 * i, a = HAND * gain(r, z); env[0].put(i, v.set(xOf(r), 0, REST + a)); env[1].put(i, v.set(xOf(r), 0, REST - a)); } env[0].flush(); env[1].flush();
    }
    return {
      hint: 'Slide the yellow ball to shake the blue hand slower or faster. The pink band is the swing of the mass.',
      buttons: [{ label: () => 'Friction: ' + NAMES[s.zi], act: () => { s.zi = (s.zi + 1) % ZETAS.length; } }],
      s, hr, mass, hand,
      chart: () => ({ title: 'Hand and mass over two shakes', xlabel: 'Shakes of the hand', ylabel: 'Height, in swings of the hand', xmax: N, yn: 4, ymaxMin: 1, xticks: [0, 1, 2].map(c => ({ i: c * N / 2, label: String(c) })),
        series: [{ name: 'Hand', color: css(C.blue), ys: hs, mark: Math.round((s.th / (2 * Math.PI) % 2) * N / 2) }, { name: 'Mass', color: css(C.pink), ys: ms, mark: Math.round((s.th / (2 * Math.PI) % 2) * N / 2) }] }),
      update(dt) {
        const z = ZETAS[s.zi], r = rOf(hr.p.x), key = r + ':' + z; s.r = Math.abs(r - 1) < 1e-9 ? 1 : r; s.gain = gain(s.r, z); s.lag = lag(s.r, z); s.th += s.r * W0 * dt;
        if (key !== drawn) { if (!drawn.endsWith(':' + z)) curves(); drawn = key; for (let i = 0; i <= N; i++) { const a = 4 * Math.PI * i / N; hs[i] = Math.cos(a); ms[i] = s.gain * Math.cos(a - s.lag); } }
        const X = hr.p.x, zh = TOP + HAND * Math.cos(s.th), zm = REST + HAND * s.gain * Math.cos(s.th - s.lag); hand.position.set(X, 0, zh); mass.position.set(X, 0, zm);
        for (let i = 0; i <= 96; i++) { const u = i / 96, a = 20 * Math.PI * u; spring.put(i, v.set(X + 0.09 * Math.cos(a), 0.09 * Math.sin(a), zm + 0.13 + (zh - 0.08 - zm - 0.13) * u)); } spring.flush(); k.dirty();
      },
      draw(x) {
        const z = ZETAS[s.zi], deg = s.lag * 180 / Math.PI, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 420, y); };
        row('Shaking rate', fmt(s.r) + ' × natural', 150, css(C.yellow)); row('Swing of the mass', fmt(s.gain) + ' × the hand’s', 202, css(C.pink));
        row('Lag behind the hand', Math.round(deg) + '°  (' + fmt(deg / 360) + ' turn)', 254); row('Friction ζ', fmt(z), 306);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.r === 1 ? ['At the natural frequency the mass is exactly a quarter', 'turn behind the hand, so every push lands in step', 'with the motion. The swing is 1/(2ζ) = ' + fmt(1 / (2 * z)) + ' times', 'the hand’s, so less friction means a wilder swing.']
          : s.r < 1 ? ['Below the natural frequency the mass moves with the', 'hand, less than a quarter turn behind it. The swing', 'is widest close to the natural frequency: with this', 'friction, at ' + fmt(Math.sqrt(1 - 2 * z * z)) + ' of it.']
          : ['Above the natural frequency the mass is more than a', 'quarter turn behind, so it moves against the hand.', 'The faster the hand shakes, the less the mass moves.']).forEach((l, i) => x.fillText(l, 44, 374 + 38 * i));
        x.fillStyle = '#9aa3b2'; x.fillText('Shown: the steady motion, after the start-up fades.', 44, 566);
      },
      reset() { s.zi = 0; s.th = 0; hr.p.set(xOf(R0), -0.7, 0); k.dirty(); },
      test(T) {
        const o = {};       // an independent answer: Runge-Kutta on x″ + 2z x′ + x = cos(rt) from rest, run until the start-up has gone
        const sim = (r, z, t) => { const f = (q, u) => [q[1], Math.cos(r * u) - 2 * z * q[1] - q[0]], n = Math.round(t / 0.02), h = t / n, ax = (q, a, c) => [q[0] + c * a[0], q[1] + c * a[1]]; let q = [0, 0];
          for (let i = 0; i < n; i++) { const u = i * h, a = f(q, u), b = f(ax(q, a, h / 2), u + h / 2), c = f(ax(q, b, h / 2), u + h / 2), d = f(ax(q, c, h), u + h); q = [q[0] + h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), q[1] + h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])]; } return q[0]; };
        o.steady_motion_matches_simulation = [[0.6, 0.1, 150], [1, 0.1, 151.3], [1.7, 0.2, 150], [0.97, 0.4, 151.3]].every(([r, z, t]) => T.near(sim(r, z, t), gain(r, z) * Math.cos(r * t - lag(r, z)), 1e-5));
        T.step(); o.starts_below_resonance = T.near(s.r, R0) && T.near(s.gain, 1 / Math.hypot(0.64, 0.12)) && s.lag < Math.PI / 2;
        T.dragTo(hr, new V3(xOf(1) + 0.03, 0, 0.5)); T.step(); o.on_rail = hr.p.y === -0.7 && hr.p.z === 0;
        let top = -9, tm = 0, th = 0, hi = -9; for (let i = 0; i < 130; i++) { T.step(); if (mass.position.z > top) { top = mass.position.z; tm = i; } if (hand.position.z > hi) { hi = hand.position.z; th = i; } }
        const per = 2 * Math.PI / (W0 / 60), late = (((tm - th) % per) + per) % per;      // frames in one shake, and how many frames the mass's peak comes after the hand's
        o.mass_on_screen_swings_and_lags = T.near(top - REST, HAND * 5, 2e-3) && T.near(hi - TOP, HAND, 2e-3) && Math.abs(late - per / 4) < 1.5;
        o.quarter_turn_at_natural = s.r === 1 && T.near(s.lag, Math.PI / 2, 1e-12) && T.near(s.gain, 1 / (2 * ZETAS[0]), 1e-12);
        o.slow_and_fast_limits = T.near(gain(0.01, 0.1), 1, 1e-3) && lag(0.01, 0.1) < 0.01 && gain(30, 0.1) < 0.002 && lag(30, 0.1) > Math.PI - 0.01;
        o.peak_near_natural = ZETAS.every(z => { const rp = Math.sqrt(1 - 2 * z * z), g = gain(rp, z); return g >= gain(rp - 0.01, z) && g >= gain(rp + 0.01, z) && T.near(g, 1 / (2 * z * Math.sqrt(1 - z * z)), 1e-12) && rp > 0.8 && rp <= 1; });
        T.press(0); o.more_friction_less_swing = s.zi === 1 && T.near(s.gain, 2.5, 1e-12) && T.near(ms[12], 2.5 * Math.cos(Math.PI / 2 - Math.PI / 2), 1e-9);
        T.dragTo(hr, new V3(9, 0, 0)); T.step(); o.fast_end = T.near(s.r, 2.2) && s.lag > 2.9 && s.gain < 0.27;
        return o;
      },
    };
  },
};
