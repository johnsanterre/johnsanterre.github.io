// Counting zeros by turning. A point runs round a loop on the floor while its image under a polynomial p runs along a
// curve on the wall. The image goes round 0 once for every zero of p inside the loop (the argument principle).
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, ZF = -1.3, YW = 1.95, WC = [0, 0.6], WR = 1.3, M = 360, RMIN = 0.3, EDGE = 2.1, CLIM = 1.4, EPS = 0.04;
const ZEROS = [[-0.9, 0.5], [0.7, 0.9], [0.4, -1.0]], C0 = [0.2, 0.3], R0 = 1, AL0 = -Math.PI / 4;
// p(z) = (z - a)(z - b)(z - c), multiplied out one factor at a time.
export const poly = (z, zeros) => zeros.reduce((p, a) => [p[0] * (z[0] - a[0]) - p[1] * (z[1] - a[1]), p[0] * (z[1] - a[1]) + p[1] * (z[0] - a[0])], [1, 0]);
// The turns the image of the circle (centre c, radius r) makes round 0: the small changes in the angle of p(z), added up.
export function turns(c, r, zeros, m = M) { let tot = 0, prev = poly([c[0] + r, c[1]], zeros); for (let i = 1; i <= m; i++) { const a = TWO * i / m, w = poly([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], zeros); tot += Math.atan2(prev[0] * w[1] - prev[1] * w[0], prev[0] * w[0] + prev[1] * w[1]); prev = w; } return tot / TWO; }
export const inside = (c, r, zeros) => zeros.filter(a => Math.hypot(a[0] - c[0], a[1] - c[1]) < r).length;
export default {
  id: 'argument-principle', group: 'Complex numbers', title: 'Counting zeros', blurb: 'The image of a loop winds once per zero inside.',
  create(k) {
    const g = []; for (let a = -2; a <= 2; a++) g.push(-2, a, ZF, 2, a, ZF, a, -2, ZF, a, 2, ZF);
    for (let i = 0; i < 64; i++) { const a = TWO * i / 64, b = TWO * (i + 1) / 64; g.push(WC[0] + WR * Math.cos(a), YW, WC[1] + WR * Math.sin(a), WC[0] + WR * Math.cos(b), YW, WC[1] + WR * Math.sin(b)); }
    g.push(WC[0] - WR, YW, WC[1], WC[0] + WR, YW, WC[1], WC[0], YW, WC[1] - WR, WC[0], YW, WC[1] + WR); k.add(k.segs(g, 0x9aa3b2, 0.25));
    const s = { r: R0, al: AL0, c: C0.slice(), zeros: [], turn: 0, W: 0, inside: 0, defined: true, t: 0 };
    const flat = L => v => { v.x = Math.max(-L, Math.min(L, v.x)); v.y = Math.max(-L, Math.min(L, v.y)); v.z = ZF; return v; };
    const room = () => EDGE - Math.max(Math.abs(hc.p.x), Math.abs(hc.p.y));       // the largest radius that keeps the loop on the floor grid
    const hc = k.handle(new V3(C0[0], C0[1], ZF), C.yellow, { radius: 0.12, constrain: flat(CLIM) });
    const onRim = v => { const dx = v.x - hc.p.x, dy = v.y - hc.p.y, d = Math.hypot(dx, dy); if (d > 1e-9) s.al = Math.atan2(dy, dx); s.r = Math.max(RMIN, Math.min(room(), d)); return v.set(hc.p.x + s.r * Math.cos(s.al), hc.p.y + s.r * Math.sin(s.al), ZF); };
    const hr = k.handle(new V3(C0[0] + R0 * Math.cos(AL0), C0[1] + R0 * Math.sin(AL0), ZF), C.white, { radius: 0.09, constrain: onRim }), hz = ZEROS.map(a => k.handle(new V3(a[0], a[1], ZF), C.pink, { radius: 0.1, constrain: flat(2) }));
    const loop = k.dyn(M + 1, C.yellow, 1, true), image = k.dyn(M + 1, C.blue, 1, true), m1 = k.ball(C.yellow, 0.06), m2 = k.ball(C.blue, 0.07), spoke = k.dyn(2, C.blue, 0.6), cores = hz.map(() => k.ball(C.pink, 0.05)), wr = new Float64Array(M + 1), wi = new Float64Array(M + 1), v = new V3();
    k.ball(C.white, 0.05).position.set(WC[0], YW, WC[1]); k.label('0', '#e8eaee', { size: 0.6, upright: true }).position.set(WC[0] + 0.14, YW - 0.05, WC[1] - 0.16);
    return {
      hint: 'Grab the yellow ball to move the loop, the white ball to resize it, or a pink ball to move a zero.',
      buttons: [],
      s, hc, hr, hz,
      update(dt) {
        s.r = Math.max(RMIN, Math.min(room(), s.r)); if (!hr.held) hr.p.set(hc.p.x + s.r * Math.cos(s.al), hc.p.y + s.r * Math.sin(s.al), ZF);
        s.c = [hc.p.x, hc.p.y]; s.zeros = hz.map(h => [h.p.x, h.p.y]); hz.forEach((h, j) => cores[j].position.copy(h.p)); s.inside = inside(s.c, s.r, s.zeros);
        s.defined = s.zeros.every(a => Math.abs(Math.hypot(a[0] - s.c[0], a[1] - s.c[1]) - s.r) > EPS);
        let big = 1e-12; for (let i = 0; i <= M; i++) { const a = TWO * i / M, z = [s.c[0] + s.r * Math.cos(a), s.c[1] + s.r * Math.sin(a)], w = poly(z, s.zeros); wr[i] = w[0]; wi[i] = w[1]; big = Math.max(big, Math.hypot(w[0], w[1])); loop.put(i, v.set(z[0], z[1], ZF)); }
        let tot = 0; for (let i = 1; i <= M; i++) tot += Math.atan2(wr[i - 1] * wi[i] - wi[i - 1] * wr[i], wr[i - 1] * wr[i] + wi[i - 1] * wi[i]); s.turn = tot / TWO; s.W = Math.round(s.turn);   // the angle of p(z), added up round the loop
        // on the wall a point's distance from 0 is shown as its square root (of its share of the largest), so small loops round 0 can be seen
        const onWall = (i, out) => { const m = Math.hypot(wr[i], wi[i]), q = m > 0 ? WR * Math.sqrt(m / big) / m : 0; return out.set(WC[0] + q * wr[i], YW, WC[1] + q * wi[i]); };
        for (let i = 0; i <= M; i++) image.put(i, onWall(i, v)); loop.flush(); image.flush();
        s.t = (s.t + dt * 0.1) % 1; const j = Math.floor(s.t * M); m1.position.set(loop.arr[3 * j], loop.arr[3 * j + 1], ZF); onWall(j, m2.position); spoke.put(0, v.set(WC[0], YW, WC[1])); spoke.put(1, m2.position); spoke.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 620, y); };
        row('Zeros inside the loop', String(s.inside), 156, css(C.pink));
        row('Turns of the image round 0', s.defined ? (s.W < 0 ? '−' : '') + Math.abs(s.W) : '?', 214, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.defined ? ['A yellow point runs round the loop on the floor, and its', 'image p(z) runs along the blue curve on the wall.', 'p(z) is a product, (z − a)(z − b)(z − c), and the angle of', 'a product is the sum of the angles. A factor whose zero', 'is inside the loop turns once; one whose zero is outside', 'only swings back and forth. So the turns count the zeros.']
          : ['A zero lies on the loop, so the blue curve passes through', '0 and its turns round 0 cannot be counted.', 'Move the loop or the zero a little, and the count', 'settles on one side or the other of the jump.']).forEach((l, i) => x.fillText(l, 44, 284 + 37 * i));
        x.fillStyle = '#9aa3b2'; x.fillText('The wall shrinks far distances so the curve fits. That', 44, 536); x.fillText('changes no angle, so no turn is gained or lost.', 44, 573);
      },
      reset() { s.r = R0; s.al = AL0; s.t = 0; hc.p.set(C0[0], C0[1], ZF); hr.p.set(C0[0] + R0 * Math.cos(AL0), C0[1] + R0 * Math.sin(AL0), ZF); hz.forEach((h, j) => h.p.set(ZEROS[j][0], ZEROS[j][1], ZF)); k.dirty(); },
      test(T) {
        const o = {}; T.step();
        // the same count as an integral: (1/2πi) times the integral of p'/p round the loop, with p'/p = 1/(z - a) + 1/(z - b) + 1/(z - c)
        const integral = () => { let im = 0; const n = 4000; for (let i = 0; i < n; i++) { const a = TWO * (i + 0.5) / n, e = [Math.cos(a), Math.sin(a)], z = [s.c[0] + s.r * e[0], s.c[1] + s.r * e[1]]; for (const q of s.zeros) { const d = [z[0] - q[0], z[1] - q[1]], m = d[0] * d[0] + d[1] * d[1]; im += s.r * (e[0] * d[0] + e[1] * d[1]) / m * TWO / n; } } return im / TWO; };
        const agree = n => s.defined && s.W === n && s.inside === n && T.near(s.turn, n, 1e-9) && T.near(integral(), n, 1e-6) && T.near(turns(s.c, s.r, s.zeros, 1000), n, 1e-9);
        o.one_zero_one_turn = agree(1) && T.near(s.r, R0);
        T.dragTo(hc, new V3(0, 0, 0)); T.dragTo(hr, new V3(1.6, 0, ZF)); T.step(); o.all_three_inside = agree(3) && T.near(s.r, 1.6, 1e-9) && T.near(hc.p.z, ZF);
        T.dragTo(hr, new V3(0.35, 0, 1)); T.step(); o.none_inside_no_turn = agree(0) && T.near(s.r, 0.35, 1e-9);
        T.dragTo(hz[0], new V3(0.1, 0.1, 0)); T.step(); o.zero_carried_in = agree(1) && T.near(hz[0].p.z, ZF);
        T.dragTo(hz[1], new V3(0.1, 0.1, 0)); T.step(); const dbl = poly([0.1, 0.1], s.zeros); o.double_zero_counts_twice = agree(2) && Math.hypot(dbl[0], dbl[1]) < 1e-12;
        T.dragTo(hz[2], new V3(0, 0.35, 0)); T.step(); o.zero_on_the_loop_is_undefined = !s.defined && s.inside >= 2 && T.near(Math.hypot(hz[2].p.x - hc.p.x, hz[2].p.y - hc.p.y), s.r, 1e-9);
        T.dragTo(hz[2], new V3(1.5, -1.5, 0)); T.dragTo(hc, new V3(0.6, 0.5, 0)); T.step(); o.white_ball_rides_the_loop = T.near(Math.hypot(hr.p.x - hc.p.x, hr.p.y - hc.p.y), s.r, 1e-9) && agree(0);
        T.dragTo(hr, new V3(9, 0.5, 0)); T.step(); o.loop_kept_on_the_floor = T.near(s.r, EDGE - 0.6, 1e-9) && agree(2);
        const p = poly([2, 1], [[1, 0], [0, 1]]); o.polynomial_multiplies_out = p[0] === 2 && p[1] === 2 && T.near(turns([0, 0], 1, [[0.2, 0.1]]), 1, 1e-9) && T.near(turns([0, 0], 1, [[1.2, 0.1]]), 0, 1e-9);
        return o;
      },
    };
  },
};
