// The exponential map. The plane of z stands upright (Re z across, Im z up) and is twisted round a pole into a spiral
// stair; the stair's shadow on the floor is exp(z). Level lines cast rays, upright lines cast circles, and the point
// one floor up, z + 2πi, casts the same shadow.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, X0 = -1.6, X1 = Math.log(2), XM = (X0 + X1) / 2, YM = TWO, CZ = 1.7 / TWO, ZF = -1.95, START = [0.3, Math.PI / 3], NV = 96, NX = 5, NY = 16, DEG = 180 / Math.PI;
export const cexp = (x, y) => [Math.exp(x) * Math.cos(y), Math.exp(x) * Math.sin(y)];
// Where the point re + i im of the sheet sits when the sheet is twisted by s: 0 is the flat wall, 1 is the spiral stair.
export function place(re, im, s, out) { const f = (1 - s) * (re - XM) + s * Math.exp(re), a = s * im; return out.set(f * Math.cos(a), f * Math.sin(a), CZ * im); }
const cx = (a, b) => fmt(a) + (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) + 'i', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export default {
  id: 'complex-exponential', group: 'Complex numbers', title: 'The exponential map', blurb: 'Twist the plane into a spiral stair; exp is its shadow.',
  create(k) {
    k.add(k.segs([-2, 0, ZF, 2, 0, ZF, 0, -2, ZF, 0, 2, ZF], 0x9aa3b2, 0.3)); const pole = k.add(k.segs([0, 0, ZF, 0, 0, 1.9], 0xffffff, 0.6));
    const st = { s: 1, goal: 1, re: START[0], im: START[1], built: -1, e: [0, 0] };
    const sheet = k.param(6, NV, C.teal, { opacity: 0.2 }); sheet.wire.visible = false;
    const level = k.dyn(2 * (NY + 1), C.blue), upr = k.dyn(2 * NV * NX, C.green), shL = k.dyn(2 * (NY + 1), C.blue, 0.75), shU = k.dyn(2 * NV * NX, C.green, 0.75);
    // On the flat wall the hand's place reads off z directly. On the stair the hand's distance from the pole gives Re z and its
    // angle round the pole gives Im z, followed without jumps, so carrying the ball round the pole climbs the stair.
    const on = v => {
      if (st.goal < 0.5) { st.re = clamp(v.x + XM, X0, X1); st.im = clamp(v.z / CZ, -YM, YM); }
      else { st.re = clamp(Math.log(Math.max(Math.hypot(v.x, v.y), 1e-6)), X0, X1); const d = Math.atan2(v.y, v.x) - st.im; st.im += d - TWO * Math.round(d / TWO); if (st.im > YM) st.im -= TWO; if (st.im < -YM) st.im += TWO; }
      return place(st.re, st.im, st.s, v);
    };
    const h = k.handle(place(st.re, st.im, 1, new V3()), C.yellow, { radius: 0.12, constrain: on }), shadow = k.ball(C.pink, 0.085), drop = k.dyn(2, 0xffffff, 0.6), ghosts = [-TWO, TWO].map(d => ({ d, b: k.ball(C.yellow, 0.055) }));
    const tags = [[-TWO, '−2πi'], [0, '0'], [TWO, '2πi']].map(([im, t]) => ({ im, l: k.label(t, '#e8eaee', { size: 0.6, wide: 2, upright: true }) })), v = new V3(), w = new V3();
    function build() {
      const s = st.s; st.built = s;
      for (let j = 0; j <= NY; j++) { const im = -YM + 2 * YM * j / NY; level.put(2 * j, place(X0, im, s, v)); shL.put(2 * j, w.set(v.x, v.y, ZF)); level.put(2 * j + 1, place(X1, im, s, v)); shL.put(2 * j + 1, w.set(v.x, v.y, ZF)); }
      for (let i = 0, n = 0; i < NX; i++) for (let j = 0; j < NV; j++) for (let e = 0; e < 2; e++, n++) { place(X0 + (X1 - X0) * i / (NX - 1), -YM + 2 * YM * (j + e) / NV, s, v); upr.put(n, v); shU.put(n, w.set(v.x, v.y, ZF)); }
      level.flush(); shL.flush(); upr.flush(); shU.flush(); sheet.set((a, b, out) => place(X0 + (X1 - X0) * a, -YM + 2 * YM * b, s, out));
      tags.forEach(t => place(X0 - 0.35, t.im, s, t.l.position)); pole.visible = s > 0.5;   // the tags number the floors, up the pole
    }
    return {
      hint: 'Grab the yellow ball and carry it round the white pole, or over the flat wall. The pink ball is its shadow.',
      buttons: [{ label: () => st.goal ? 'Unroll' : 'Roll up', act: () => { st.goal = 1 - st.goal; } }],
      st, h,
      update(dt) {
        if (st.s !== st.goal) st.s = st.goal > st.s ? Math.min(1, st.s + dt / 1.4) : Math.max(0, st.s - dt / 1.4);
        if (st.built !== st.s) build();
        place(st.re, st.im, st.s, h.p); shadow.position.set(h.p.x, h.p.y, ZF); drop.put(0, h.p); drop.put(1, shadow.position); drop.flush(); st.e = cexp(st.re, st.im);
        ghosts.forEach(g => { g.b.visible = Math.abs(st.im + g.d) <= YM; if (g.b.visible) place(st.re, st.im + g.d, st.s, g.b.position); }); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        const ang = st.im - TWO * Math.round(st.im / TWO);
        row('z', cx(st.re, st.im), 150, css(C.yellow)); row('exp(z)', cx(st.e[0], st.e[1]), 202, css(C.pink)); row('Length of exp(z)', fmt(Math.hypot(...st.e)) + '  (e to the ' + fmt(st.re) + ')', 254, css(C.pink));
        row('Angle of exp(z)', (ang < 0 ? '−' : '') + Math.abs(Math.round(ang * DEG)) + '°', 306, css(C.pink)); row('Im z in full turns', fmt(st.im / TWO), 358);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (st.goal ? ['The plane of z is twisted round the white pole into a', 'spiral stair, and exp(z) is its shadow on the floor.', 'Blue lines (Im z fixed) stay level and cast rays.', 'Green lines (Re z fixed) climb and cast circles.', 'The small balls are z + 2πi and z − 2πi, one floor up', 'and down. Same shadow: exp repeats every 2πi.']
          : ['This is the plane of z standing upright: Re z runs', 'across and Im z runs up. Blue lines are level and', 'green lines are upright. Press Roll up to twist the', 'plane into the spiral stair whose shadow is exp(z).']).forEach((l, i) => x.fillText(l, 44, 420 + 36 * i));
      },
      reset() { st.goal = st.s = 1; st.re = START[0]; st.im = START[1]; place(st.re, st.im, 1, h.p); k.dirty(); },
      test(T) {
        const o = {}, mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]; T.step();
        // exp by its power series, 1 + z + z²/2 + z³/6 + ..., to compare with the demo's e^x (cos y + i sin y)
        const series = (x, y) => { let sum = [1, 0], t = [1, 0]; for (let n = 1; n <= 60; n++) { t = mul(t, [x / n, y / n]); sum = [sum[0] + t[0], sum[1] + t[1]]; } return sum; };
        const sh = () => { const e = series(st.re, st.im); return T.near(shadow.position.x, e[0], 1e-7) && T.near(shadow.position.y, e[1], 1e-7) && T.near(shadow.position.z, ZF); };
        o.shadow_is_exp = sh() && T.near(st.re, START[0]) && T.near(Math.hypot(shadow.position.x, shadow.position.y), Math.exp(START[0]), 1e-9) && T.near(Math.atan2(shadow.position.y, shadow.position.x), START[1], 1e-9);
        const a = cexp(0.3, 1), b = cexp(-1.1, 2.5), ab = mul(a, b), c = cexp(-0.8, 3.5), e2 = series(-0.8, 3.5); o.exp_of_a_sum_is_the_product = T.near(ab[0], c[0], 1e-12) && T.near(ab[1], c[1], 1e-12) && T.near(c[0], e2[0], 1e-9) && T.near(c[1], e2[1], 1e-9);
        const p0 = h.p.clone(), r = Math.hypot(p0.x, p0.y), below = ghosts[0].b.position.clone(), seen = ghosts[0].b.visible && !ghosts[1].b.visible;
        for (let i = 1; i <= 12; i++) { const t = START[1] - TWO * i / 12; T.dragTo(h, new V3(r * Math.cos(t), r * Math.sin(t), 1.5)); }
        T.step(); o.one_turn_down_same_shadow = T.near(st.im, START[1] - TWO, 1e-9) && T.near(h.p.z - p0.z, -1.7, 1e-9) && T.near(h.p.x, p0.x, 1e-9) && T.near(h.p.y, p0.y, 1e-9) && sh() && seen && h.p.distanceTo(below) < 1e-9;
        T.dragTo(h, new V3(-1, 1e-9, 0)); T.step(); o.e_to_the_i_pi = T.near(st.re, 0, 1e-9) && T.near(Math.abs(st.im), Math.PI, 1e-6) && T.near(shadow.position.x, -1, 1e-9) && T.near(shadow.position.y, 0, 1e-6);
        T.press(0); const mid = (T.step(30), st.s); T.step(90); o.unrolls_flat = mid > 0 && mid < 1 && st.s === 0 && T.near(h.p.y, 0, 1e-12) && T.near(h.p.x, st.re - XM, 1e-9) && T.near(h.p.z, CZ * st.im, 1e-9);
        T.dragTo(h, new V3(0.5, 0.7, 1.0)); T.step(); o.flat_wall_reads_z = T.near(st.re, 0.5 + XM, 1e-9) && T.near(st.im, 1 / CZ, 1e-9) && T.near(h.p.y, 0, 1e-12);
        T.dragTo(h, new V3(9, 0, 9)); T.step(); const top = T.near(st.re, X1, 1e-9) && T.near(st.im, YM, 1e-9); T.press(0); T.step(120);
        o.rolls_up_again = top && st.s === 1 && T.near(shadow.position.x, 2, 1e-9) && T.near(shadow.position.y, 0, 1e-9) && sh();
        return o;
      },
    };
  },
};
