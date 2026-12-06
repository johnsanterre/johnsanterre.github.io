// Currying. A function f of two variables is a surface over the floor. Fixing the first variable a cuts the surface in
// a curve, which is a function of b alone; so f is the same thing as a rule g that takes a and returns a whole function.
// The cut is drawn again on the wall above as its own graph, and reading it at b gives f(a, b) again.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, H = 1.4, WALL = 1.95, LIFT = 1, M = 40, GHOST = [-1.2, -0.6, 0, 0.6, 1.2], A0 = -0.6, B0 = 0.5;
export const curry = f => a => b => f(a, b), uncurry = g => (a, b) => g(a)(b);
// a is the distance away from the viewer and b runs to the right; every height stays between 0.2 and 1
export const FS = [
  { name: 'Hills', f: (a, b) => 0.6 + 0.27 * Math.sin(1.7 * b) * Math.cos(1.4 * a) + 0.07 * a, note: a => 'Here g(a) is a wave whose size changes with a.' },
  { name: 'Saddle', f: (a, b) => 0.6 + 0.2 * a * b, note: a => 'Here g(a) is the straight line of slope ' + fmt(0.2 * a) + '.' },
  { name: 'Sum', f: (a, b) => 0.6 + 0.15 * a + 0.18 * Math.sin(2 * b), note: a => 'Here g(a) is always the same wave, lifted by ' + fmt(0.15 * a) + '.' },
];
export default {
  id: 'currying', group: 'Category theory', title: 'Currying a surface', blurb: 'A surface is a rule that returns curves.',
  create(k) {
    k.refGrid(2);
    const s = { fn: 0, a: A0, b: B0, val: 0, read: 0 }, v = new V3(), w = new V3(), p3 = new V3(), p4 = new V3(), lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0);
    const surf = k.liveSurface({ n: 32, half: H, opacity: 0.8 }), ghosts = k.dyn(GHOST.length * M * 4, 0xffffff, 0.3), cut = k.dyn(M + 1, C.yellow, 1, true), copy = k.dyn(M + 1, C.yellow, 1, true), plane = k.quad(C.yellow, 0.1), drop = k.dyn(6, C.pink, 0.9);
    k.add(k.segs([-H, WALL, LIFT, H, WALL, LIFT, -H, WALL, LIFT, -H, WALL, 2, H, WALL, LIFT, H, WALL, 2, -H, WALL, 2, H, WALL, 2], 0x9aa3b2, 0.5));   // the frame on the wall for the curve g(a)
    const rb = k.rail(new V3(-H, -1.75, 0), new V3(H, -1.75, 0)), ra = k.rail(new V3(1.75, -H, 0), new V3(1.75, H, 0));
    const hb = k.handle(rb.at((B0 + H) / (2 * H)), C.pink, { radius: 0.13, constrain: rb.constrain }), ha = k.handle(ra.at((A0 + H) / (2 * H)), C.yellow, { radius: 0.13, constrain: ra.constrain });
    const la = k.label('a', css(C.yellow), { size: 0.7 }), lb = k.label('b', css(C.pink), { size: 0.7 }), lg = k.label('g(a)', css(C.yellow), { size: 0.7, wide: 2 }), on = k.ball(C.pink, 0.08), at = k.ball(C.pink, 0.08);
    function load(n) {
      s.fn = n; const f = FS[n].f; surf.set((x, y) => f(y, x), (x, y, z, c) => { const t = Math.max(0, Math.min(1, (z - 0.2) / 0.8)); if (t < 0.4) c.lerpColors(lo, mid, t / 0.4); else c.lerpColors(mid, hi, (t - 0.4) / 0.6); });
      // the same cut at five fixed values of a, on the surface and on the wall: the family of curves that the surface is
      let n2 = 0; for (const a of GHOST) for (let i = 0; i < M; i++) { const b0 = -H + 2 * H * i / M, b1 = b0 + 2 * H / M; ghosts.put(n2++, v.set(b0, a, f(a, b0) + 0.012)); ghosts.put(n2++, v.set(b1, a, f(a, b1) + 0.012)); ghosts.put(n2++, v.set(b0, WALL, LIFT + f(a, b0))); ghosts.put(n2++, v.set(b1, WALL, LIFT + f(a, b1))); } ghosts.flush(); k.dirty();
    }
    load(0);
    return {
      hint: 'Slide the yellow ball to choose a, and watch the cut. Slide the pink ball to read the curve at b.',
      buttons: [{ label: () => FS[(s.fn + 1) % FS.length].name, act: () => load((s.fn + 1) % FS.length) }],
      s, ha, hb, cut, copy, on, at,
      update() {
        const f = FS[s.fn].f, a = -H + 2 * H * ra.t(ha.p), b = -H + 2 * H * rb.t(hb.p), g = curry(f), ga = g(a); s.a = a; s.b = b; s.val = f(a, b); s.read = ga(b);
        for (let i = 0; i <= M; i++) { const t = -H + 2 * H * i / M, z = ga(t); cut.put(i, v.set(t, a, z + 0.015)); copy.put(i, v.set(t, WALL, LIFT + z)); } cut.flush(); copy.flush();
        plane.set(v.set(-H, a, 0), w.set(H, a, 0), p3.set(H, a, 1.05), p4.set(-H, a, 1.05));
        on.position.set(b, a, s.val); at.position.set(b, WALL, LIFT + s.read); drop.put(0, hb.p); drop.put(1, v.set(b, a, 0)); drop.put(2, v); drop.put(3, on.position); drop.put(4, on.position); drop.put(5, at.position); drop.flush();
        la.position.set(ha.p.x - 0.3, ha.p.y, 0.12); lb.position.set(hb.p.x, hb.p.y, 0.36); lg.position.set(-H - 0.4, WALL, LIFT + ga(-H)); k.dirty();
      },
      draw(x) {
        const row = (l, r, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(l, 44, y); x.fillText(r, 440, y); };
        row('a', fmt(s.a), 150, css(C.yellow)); row('b', fmt(s.b), 204, css(C.pink)); row('f(a, b)  on the surface', fmt(s.val, 3), 272, '#e8eaee'); row('g(a)(b)  on the curve', fmt(s.read, 3), 326, '#e8eaee');
        x.font = '30px ' + SANS; x.fillStyle = css(C.yellow); x.fillText(FS[s.fn].note(s.a), 44, 388);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The plane at a cuts the surface in the yellow curve.', 'That curve is a function of b alone, drawn again on the', 'wall above: it is g(a). So the surface f is the same as', 'the rule g that hands back one curve for each a.'].forEach((l, i) => x.fillText(l, 44, 448 + 38 * i));
      },
      reset() { ha.p.copy(ra.at((A0 + H) / (2 * H))); hb.p.copy(rb.at((B0 + H) / (2 * H))); load(0); },
      test(T) {
        const o = {}, grid = [-1.4, -0.7, 0, 0.35, 1.4], zc = (d, i) => d.arr[3 * i + 2];
        T.step(); o.start = T.near(s.a, A0) && T.near(s.b, B0) && T.near(s.val, 0.6 + 0.27 * Math.sin(0.85) * Math.cos(0.84) - 0.042, 1e-9) && s.read === s.val && T.near(on.position.z + LIFT, at.position.z, 1e-12) && T.near(at.position.y, WALL);
        o.round_trip = FS.every(F => grid.every(a => grid.every(b => uncurry(curry(F.f))(a, b) === F.f(a, b) && curry(uncurry(curry(F.f)))(a)(b) === F.f(a, b))) && grid.every(a => grid.every(b => F.f(a, b) > 0.2 && F.f(a, b) < 1)));
        o.cut_is_the_surface_at_a = [0, 13, 27, M].every(i => { const b = -H + 2 * H * i / M; return T.near(zc(cut, i), FS[0].f(A0, b) + 0.015, 1e-6) && T.near(zc(copy, i), LIFT + FS[0].f(A0, b), 1e-6) && T.near(cut.arr[3 * i + 1], A0, 1e-6) && T.near(copy.arr[3 * i], b, 1e-6); });
        T.dragTo(ha, new V3(0, 9, 1)); T.dragTo(hb, new V3(-9, 0, 1)); T.step(); o.kept_on_the_rails = T.near(s.a, H) && T.near(s.b, -H) && T.near(ha.p.x, 1.75) && T.near(hb.p.y, -1.75) && T.near(s.val, FS[0].f(H, -H), 1e-9);
        T.press(0); T.dragTo(ha, ra.at(0.75)); T.step(); const slope = (zc(copy, M) - zc(copy, 0)) / (2 * H), bend = zc(copy, 0) - 2 * zc(copy, M / 2) + zc(copy, M);
        o.saddle_returns_straight_lines = s.fn === 1 && T.near(s.a, 0.7) && T.near(slope, 0.2 * 0.7, 1e-6) && Math.abs(bend) < 1e-6 && T.near(s.read, 0.6 + 0.2 * 0.7 * s.b, 1e-9);
        T.dragTo(ha, ra.at(0.5)); T.step(); o.flat_at_zero = T.near(s.a, 0) && [0, 9, M].every(i => T.near(zc(copy, i), LIFT + 0.6, 1e-6));
        T.press(0); T.step(); const z0 = [0, 10, 25, M].map(i => zc(copy, i)); T.dragTo(ha, ra.at(1)); T.step(); const z1 = [0, 10, 25, M].map(i => zc(copy, i));
        o.sum_returns_one_wave_lifted = s.fn === 2 && z1.every((z, i) => T.near(z - z0[i], 0.15 * H, 1e-6));
        T.press(0); T.step(); o.back_to_hills = s.fn === 0;
        return o;
      },
    };
  },
};
