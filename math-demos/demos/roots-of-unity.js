// The n-th roots of a complex number w: n points at the corners of a regular polygon centred on 0.
// The pink path multiplies one root by itself n times and ends on w. Carry w once round 0 and each root moves to the next corner.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, NMIN = 2, NMAX = 8, N0 = 5, RMIN = 0.2, RMAX = 2, W0 = [1.1, 1.2], DEG = 180 / Math.PI;
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const power = (z, n) => { let p = [1, 0]; for (let i = 0; i < n; i++) p = mul(p, z); return p; };
// The n roots of the number with length r and angle th; th may be any real number, so a root can be followed as th grows.
export const roots = (r, th, n) => { const out = []; for (let j = 0; j < n; j++) { const a = (th + TWO * j) / n, m = Math.pow(r, 1 / n); out.push([m * Math.cos(a), m * Math.sin(a)]); } return out; };
const cx = (a, b) => fmt(a) + (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) + 'i';
export default {
  id: 'roots-of-unity', group: 'Complex numbers', title: 'Roots of a complex number', blurb: 'The n-th roots of w stand on a regular polygon.',
  create(k) {
    k.refGrid(2);
    const ring = []; for (let i = 0; i < 64; i++) { const a = TWO * i / 64, b = TWO * (i + 1) / 64; ring.push(Math.cos(a), Math.sin(a), 0, Math.cos(b), Math.sin(b), 0); } k.add(k.segs(ring, 0xffffff, 0.22));
    const s = { n: N0, r: 0, th: Math.atan2(W0[1], W0[0]), th0: Math.atan2(W0[1], W0[0]), roots: [] };
    const ann = v => { v.z = 0; const r = Math.hypot(v.x, v.y); if (r < 1e-9) v.set(RMIN, 0, 0); else if (r < RMIN || r > RMAX) v.multiplyScalar(Math.max(RMIN, Math.min(RMAX, r)) / r); return v; };
    const hw = k.handle(new V3(W0[0], W0[1], 0), C.yellow, { radius: 0.14, constrain: ann });
    const aw = k.arrow(C.yellow, { shaft: 0.025, head: 0.18, headR: 0.07 }), lw = k.label('w', css(C.yellow), { size: 0.75 });
    const balls = []; for (let j = 0; j < NMAX; j++) balls.push(k.ball(j ? C.blue : C.pink, j ? 0.075 : 0.095));
    const poly = k.dyn(NMAX + 1, C.blue, 1, true), spokes = k.dyn(2 * NMAX, C.blue, 0.35), circ = k.dyn(65, C.blue, 0.3, true), path = k.dyn(NMAX + 1, C.pink, 1, true), v = new V3();
    return {
      hint: 'Grab the yellow ball w and move it on the floor. The buttons change n, the number of roots.',
      buttons: [{ label: () => 'One more root', act: () => { s.n = Math.min(NMAX, s.n + 1); } }, { label: () => 'One fewer', act: () => { s.n = Math.max(NMIN, s.n - 1); } }],
      s, hw,
      update() {
        // the angle of w is followed without jumps, so the pink root is the same root all the way round
        const d = Math.atan2(hw.p.y, hw.p.x) - s.th; s.th += d - TWO * Math.round(d / TWO); s.r = Math.hypot(hw.p.x, hw.p.y); s.roots = roots(s.r, s.th, s.n);
        const m = Math.pow(s.r, 1 / s.n), O = v.set(0, 0, 0); aw.set(O, hw.p); lw.position.set(hw.p.x * (1 + 0.25 / s.r), hw.p.y * (1 + 0.25 / s.r), 0.2);
        balls.forEach((b, j) => { b.visible = j < s.n; if (j < s.n) b.position.set(s.roots[j][0], s.roots[j][1], 0); });
        for (let j = 0; j <= s.n; j++) { const q = s.roots[j % s.n]; poly.put(j, v.set(q[0], q[1], 0)); if (j < s.n) { spokes.put(2 * j, v); spokes.put(2 * j + 1, v.set(0, 0, 0)); } }
        poly.flush(s.n + 1); spokes.flush(2 * s.n);
        for (let i = 0; i <= 64; i++) circ.put(i, v.set(m * Math.cos(TWO * i / 64), m * Math.sin(TWO * i / 64), 0)); circ.flush();
        // the pink root, its square, its cube, ... up to its n-th power, which is w
        for (let j = 1; j <= s.n; j++) { const q = power(s.roots[0], j); path.put(j - 1, v.set(q[0], q[1], 0.02)); } path.flush(s.n); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '34px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        const m = Math.pow(s.r, 1 / s.n), turns = (s.th - s.th0) / TWO, whole = Math.round(turns), at = Math.abs(turns - whole) < 0.02 && whole !== 0;
        row('w', cx(hw.p.x, hw.p.y), 150, css(C.yellow)); row('Length and angle of w', fmt(s.r) + ',  ' + fmt(s.th * DEG, 0) + '°', 202, css(C.yellow));
        row('Number of roots n', String(s.n), 254); row('Length of every root', fmt(m), 306, css(C.blue)); row('Angle of the pink root', fmt(s.th * DEG / s.n, 1) + '°', 358, css(C.pink)); row('Angle between neighbours', fmt(360 / s.n, 1) + '°', 410, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const N = Math.abs(whole), msg = at ? ['w has gone ' + (N === 1 ? 'once' : N + ' times') + ' round 0 and its angle is back,', 'yet the pink root has moved on by ' + N + (N === 1 ? ' corner.' : ' corners.'), 'The roots have changed places among themselves.', whole % s.n === 0 ? 'After ' + s.n + ' turns every root is home again.' : '']
          : ['A root’s length is the n-th root of the length of w,', 'and n times its angle must land on the angle of w.', 'Adding a full turn to that angle moves the root on by', '360°/n, so there are exactly ' + s.n + ', evenly spaced.', 'The pink path is the pink root’s powers, ending on w.'];
        msg.forEach((l, i) => x.fillText(l, 44, 468 + 36 * i));
      },
      reset() { s.n = N0; hw.p.set(W0[0], W0[1], 0); s.th = s.th0; k.dirty(); },
      test(T) {
        const o = {}; T.step();
        const ok = () => s.roots.length === s.n && s.roots.every(q => { const p = power(q, s.n); return T.near(p[0], hw.p.x, 1e-9) && T.near(p[1], hw.p.y, 1e-9); });
        const sum = () => s.roots.reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]), prod = () => s.roots.reduce((a, q) => mul(a, q), [1, 0]);
        o.every_root_to_the_n_is_w = ok() && s.n === N0 && balls.filter(b => b.visible).length === N0;
        o.roots_sum_to_zero = Math.hypot(...sum()) < 1e-9;
        // the product of all n roots is w when n is odd and -w when n is even (the constant term of z^n - w)
        const vieta = () => { const p = prod(), sg = s.n % 2 ? 1 : -1; return T.near(p[0], sg * hw.p.x, 1e-9) && T.near(p[1], sg * hw.p.y, 1e-9); }; o.product_of_roots = vieta();
        const side = () => s.roots.every((q, j) => { const b = s.roots[(j + 1) % s.n]; return T.near(Math.hypot(q[0] - b[0], q[1] - b[1]), 2 * Math.pow(Math.hypot(hw.p.x, hw.p.y), 1 / s.n) * Math.sin(Math.PI / s.n), 1e-9); }); o.regular_polygon = side();
        const first = s.roots[0].slice(), next = s.roots[1].slice(), r = Math.hypot(W0[0], W0[1]);
        for (let i = 1; i <= 12; i++) { const a = s.th0 + TWO * i / 12; T.dragTo(hw, new V3(r * Math.cos(a), r * Math.sin(a), 0.4)); }
        T.step(); o.one_turn_moves_a_root_one_corner = T.near(s.th - s.th0, TWO, 1e-9) && T.near(s.roots[0][0], next[0], 1e-9) && T.near(s.roots[0][1], next[1], 1e-9) && Math.hypot(s.roots[0][0] - first[0], s.roots[0][1] - first[1]) > 0.5 && T.near(hw.p.z, 0) && ok();
        T.press(0); T.press(0); T.press(0); T.press(0); o.more_roots = s.n === NMAX && ok() && vieta() && side() && Math.hypot(...sum()) < 1e-9;
        for (let i = 0; i < 9; i++) T.press(1); o.two_square_roots = s.n === NMIN && ok() && T.near(s.roots[0][0], -s.roots[1][0], 1e-9) && T.near(s.roots[0][1], -s.roots[1][1], 1e-9);
        T.dragTo(hw, new V3(0.01, 0.02, 0)); T.step(); const near0 = T.near(s.r, RMIN, 1e-9); T.dragTo(hw, new V3(-7, 3, 0)); T.step(); o.kept_in_the_ring = near0 && T.near(s.r, RMAX, 1e-9) && ok();
        return o;
      },
    };
  },
};
