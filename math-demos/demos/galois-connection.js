// Rounding as a pair of adjoint maps. The whole numbers sit inside the real line, and read "≤" as an arrow. The floor is
// the right adjoint of that inclusion: n ≤ x exactly when n ≤ floor(x). The ceiling is the left adjoint: x ≤ n exactly
// when ceiling(x) ≤ n. Rounding to the nearest whole number is neither, and the viewer can find where it fails.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SC = 0.45, LIM = 4, YR = -0.5, ZR = 0.35, YZ = 0.5, ZZ = 1.5, X0 = 1.4, N0 = 2;
// Each adjoint found from its defining property alone: the largest whole number n with n ≤ x, and the smallest with x ≤ n.
export const floorOf = x => { let n = -LIM - 2; while (n + 1 <= x) n++; return n; };
export const ceilOf = x => { let n = LIM + 2; while (n - 1 >= x) n--; return n; };
export const nearest = x => floorOf(x + 0.5);
export default {
  id: 'galois-connection', group: 'Category theory', title: 'Rounding as an adjunction', blurb: 'Floor and ceiling are the adjoints of an inclusion.',
  create(k) {
    const s = { x: X0, n: N0, lo: 1, hi: 2, near: false, a: false, b: false, c: true, d: true }, v = new V3(), w = new V3(), inc = [];
    const rr = k.rail(new V3(-LIM * SC, YR, ZR), new V3(LIM * SC, YR, ZR)), rz = k.rail(new V3(-LIM * SC, YZ, ZZ), new V3(LIM * SC, YZ, ZZ));
    for (let n = -LIM; n <= LIM; n++) { k.ball(C.grey, 0.05).position.set(n * SC, YZ, ZZ); k.label((n < 0 ? '−' : '') + Math.abs(n), '#e8eaee', { size: 0.5, upright: true }).position.set(n * SC, YZ, ZZ + 0.42); inc.push(n * SC, YZ, ZZ, n * SC, YR, ZR, n * SC, YR, ZR - 0.07, n * SC, YR, ZR + 0.07); }
    k.add(k.segs(inc, 0x9aa3b2, 0.35));   // the inclusion: each whole number, and the same number on the real line
    k.label('whole numbers', '#9aa3b2', { size: 0.6, wide: 3, px: 64, upright: true }).position.set(-1.1, YZ, ZZ + 0.8); k.label('real line', '#9aa3b2', { size: 0.6, wide: 3, px: 64, upright: true }).position.set(-1.3, YR, ZR - 0.55);
    const onR = p => { rr.constrain(p); const r = Math.round(p.x / SC); if (Math.abs(p.x / SC - r) < 0.06) p.x = r * SC; return p; };   // x catches on the whole numbers
    const hx = k.handle(new V3(X0 * SC, YR, ZR), C.yellow, { radius: 0.12, constrain: onR }), hn = k.handle(new V3(N0 * SC, YZ, ZZ), C.blue, { radius: 0.12, constrain: rz.constrain, onRelease: h => { h.p.x = Math.round(h.p.x / SC) * SC; } });
    const lx = k.label('x', css(C.yellow), { size: 0.7 }), ln = k.label('n', css(C.blue), { size: 0.7 }), bl = k.ball(C.green, 0.08), bh = k.ball(C.pink, 0.08), round = k.dyn(4, 0xffffff, 0.55);
    const thin = { shaft: 0.025, head: 0.16, headR: 0.07 }, gR = k.arrow(C.green, thin), gZ = k.arrow(C.green, thin), pR = k.arrow(C.pink, thin), pZ = k.arrow(C.pink, thin);
    return {
      hint: 'Slide the yellow ball x along the real line and the blue ball n along the whole numbers.',
      buttons: [{ label: () => s.near ? 'Use floor' : 'Use nearest', act: () => { s.near = !s.near; } }],
      s, hx, hn,
      update() {
        const raw = hx.p.x / SC, x = Math.abs(raw - Math.round(raw)) < 1e-9 ? Math.round(raw) : raw, n = Math.round(hn.p.x / SC), lo = s.near ? nearest(x) : floorOf(x), hi = s.near ? nearest(x) : ceilOf(x);
        s.x = x; s.n = n; s.lo = lo; s.hi = hi; s.a = n <= x; s.b = n <= lo; s.c = x <= n; s.d = hi <= n;
        bl.position.set(lo * SC, YZ, ZZ + 0.13); bh.position.set(hi * SC, YZ, ZZ - 0.13); round.put(0, hx.p); round.put(1, bl.position); round.put(2, hx.p); round.put(3, bh.position); round.flush();
        lx.position.set(hx.p.x, YR, ZR - 0.25); ln.position.set(hn.p.x, YZ, ZZ - 0.4);
        // an arrow on the real line and its partner among the whole numbers: for an adjoint they come and go together
        gR.visible = s.a; gR.set(v.set(n * SC, YR, ZR + 0.12), w.set(hx.p.x, YR, ZR + 0.12)); gZ.visible = s.b; gZ.set(v.set(n * SC, YZ, ZZ + 0.13), w.set(lo * SC, YZ, ZZ + 0.13));
        pR.visible = s.c; pR.set(v.set(hx.p.x, YR, ZR - 0.12), w.set(n * SC, YR, ZR - 0.12)); pZ.visible = s.d; pZ.set(v.set(hi * SC, YZ, ZZ - 0.13), w.set(n * SC, YZ, ZZ - 0.13)); k.dirty();
      },
      draw(x) {
        const yn = t => (t ? 'true' : 'false'), lo = s.near ? 'nearest(x)' : 'floor(x)', hi = s.near ? 'nearest(x)' : 'ceiling(x)', int = t => (t < 0 ? '−' : '') + Math.abs(t), okG = s.a === s.b, okP = s.c === s.d;
        const row = (l, r, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(l, 44, y); x.fillText(r, 390, y); };
        x.font = '38px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('x = ' + fmt(s.x), 44, 150); x.fillStyle = css(C.blue); x.fillText('n = ' + int(s.n), 390, 150);
        x.fillStyle = css(C.green); x.fillText(lo + ' = ' + int(s.lo), 44, 204); x.fillStyle = css(C.pink); x.fillText(hi + ' = ' + int(s.hi), 390, 204);
        row('n ≤ x :  ' + yn(s.a), 'n ≤ ' + lo + ' :  ' + yn(s.b), 280, okG ? css(C.green) : css(C.red)); row('x ≤ n :  ' + yn(s.c), hi + ' ≤ n :  ' + yn(s.d), 334, okP ? css(C.pink) : css(C.red));
        x.font = '30px ' + SANS; x.fillStyle = okG && okP ? '#e8eaee' : css(C.red); x.fillText(okG && okP ? 'In each row the two statements agree.' : 'The two statements in the ' + (okG ? 'second' : 'first') + ' row disagree.', 44, 394);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.near ? ['Rounding to the nearest whole number is not an', 'adjoint of the inclusion. Put x within a half of n, on', 'either side, and one row of statements disagrees.']
          : ['Read ≤ as an arrow. An arrow from n to x on the real', 'line appears exactly when one from n to floor(x)', 'appears among the whole numbers: floor is the right', 'adjoint of the inclusion. Ceiling is its left adjoint.']).forEach((l, i) => x.fillText(l, 44, 452 + 38 * i));
      },
      reset() { s.near = false; hx.p.set(X0 * SC, YR, ZR); hn.p.set(N0 * SC, YZ, ZZ); k.dirty(); },
      test(T) {
        const o = {}, grid = []; for (let i = -80; i <= 80; i++) grid.push(i / 20); const NS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
        T.step(); o.start = T.near(s.x, X0) && s.n === N0 && s.lo === Math.floor(X0) && s.hi === Math.ceil(X0) && !s.a && !s.b && s.c && s.d;
        o.search_matches_the_library = grid.every(x => floorOf(x) === Math.floor(x) && ceilOf(x) === Math.ceil(x));
        o.both_adjunctions_on_a_grid = grid.every(x => NS.every(n => (n <= x) === (n <= Math.floor(x)) && (x <= n) === (Math.ceil(x) <= n)));
        // uniqueness: for each x exactly one whole number m has "n ≤ x exactly when n ≤ m" for every n, and it is the floor
        o.the_right_adjoint_is_unique = grid.every(x => { const ms = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].filter(m => [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].every(n => (n <= x) === (n <= m))); return ms.length === 1 && ms[0] === floorOf(x); });
        let bad = 0; for (const x of grid) for (const n of NS) if ((n <= x) !== (n <= nearest(x))) bad++; o.nearest_fails_on_80_pairs = bad === 80;
        T.dragTo(hx, new V3(2.02 * SC, 0, 1)); T.step(); o.whole_x = s.x === 2 && s.lo === 2 && s.hi === 2 && s.a && s.b && s.c && s.d && T.near(hx.p.z, ZR);
        T.dragTo(hx, new V3(1.3 * SC, YR, ZR)); T.dragTo(hn, new V3(0.8 * SC, 0, 0)); T.step(); o.arrows_come_together = s.n === 1 && T.near(hn.p.x, SC) && s.a && s.b && gR.visible && gZ.visible && !s.c && !s.d && !pR.visible && !pZ.visible;
        T.dragTo(hn, new V3(9, 0, 0)); T.step(); o.n_stays_on_its_line = s.n === LIM && T.near(hn.p.x, LIM * SC) && T.near(hn.p.z, ZZ) && s.c && s.d && !s.a && !s.b;
        T.press(0); T.dragTo(hn, new V3(2 * SC, YZ, ZZ)); T.dragTo(hx, new V3(1.7 * SC, YR, ZR)); T.step(); o.nearest_is_no_adjoint = s.near && s.lo === 2 && !s.a && s.b && s.c && s.d;
        T.press(0); T.step(); o.floor_again = !s.near && s.lo === 1 && s.hi === 2 && !s.a && !s.b;
        return o;
      },
    };
  },
};
