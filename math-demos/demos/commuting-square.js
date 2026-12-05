// A commuting square: four copies of the plane and four linear maps between them. The square commutes when the
// two routes from A to D are the same map, which the viewer tests one point at a time and for a whole figure.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, SC = 0.62, LIM = 1.0;
const mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
const inv = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d]; };
const app = (m, p) => [m[0] * p[0] + m[1] * p[1], m[2] * p[0] + m[3] * p[1]];
const rot = deg => { const a = deg * Math.PI / 180; return [Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a)]; };
const SETS = [
  { name: 'Turn and shrink', f: rot(90), g: [0.6, 0, 0, 0.6], h: [0.6, 0, 0, 0.6], words: ['f turns a quarter turn', 'g shrinks to 0.6', 'h shrinks to 0.6', 'k turns a quarter turn'] },
  { name: 'Shear and turn', f: [1, 0.5, 0, 1], g: rot(60), h: mul(rot(-30), [0.8, 0, 0, 0.8]), words: ['f shears sideways', 'g turns 60°', 'h turns back 30° and shrinks', 'k is whatever closes the square'] },
  { name: 'Squeeze and mirror', f: [0.5, 0, 0, 1], g: [0, 1, 1, 0], h: [0, 1, 1, 0], words: ['f squeezes x to half', 'g swaps x and y', 'h swaps x and y', 'k squeezes y to half'] },
];
const TILE = { A: [0, 1.5, 1.0], B: [1.75, 0, 0.3], C: [-1.75, 0, 0.3], D: [0, -1.5, -0.4] };
const GLYPH = [[0.1, 0.1, 0.1, 0.7], [0.1, 0.7, 0.5, 0.7], [0.1, 0.4, 0.4, 0.4]];
export default {
  id: 'commuting-square', group: 'Category theory', title: 'Commuting square', blurb: 'Two routes between the same planes, and whether they agree.',
  create(k) {
    const s = { set: 0, broken: false, gap: 0, diff: 0, f: null, g: null, h: null, k: null };
    const at = (t, p, out, lift = 0) => out.set(TILE[t][0] + p[0] * SC, TILE[t][1] + p[1] * SC, TILE[t][2] + lift);
    const frame = []; for (const t in TILE) { const [x, y, z] = TILE[t], e = 1.5 * SC; frame.push(x - e, y - e, z, x + e, y - e, z, x + e, y - e, z, x + e, y + e, z, x + e, y + e, z, x - e, y + e, z, x - e, y + e, z, x - e, y - e, z, x - e, y, z, x + e, y, z, x, y - e, z, x, y + e, z); k.label(t, '#e8eaee', { size: 0.9 }).position.set(x - e - 0.1, y + e, z + 0.3); }
    k.add(k.segs(frame, 0x9aa3b2, 0.4));
    const link = (a, b, col, name) => { const A = new V3(...TILE[a]), B = new V3(...TILE[b]), d = B.clone().sub(A).normalize(), ar = k.arrow(col, { shaft: 0.03, head: 0.22, headR: 0.09, opacity: 0.85 }); ar.set(A.clone().addScaledVector(d, 0.7).setZ(A.z + (B.z - A.z) * 0.3 + 0.5), B.clone().addScaledVector(d, -0.7).setZ(A.z + (B.z - A.z) * 0.7 + 0.5)); k.label(name, css(col), { size: 0.8 }).position.copy(A).add(B).multiplyScalar(0.5).add(new V3(0, 0, 0.95)); };
    link('A', 'B', C.blue, 'f'); link('B', 'D', C.blue, 'g'); link('A', 'C', C.pink, 'h'); link('C', 'D', C.pink, 'k');
    const flatA = v => { v.x = Math.max(TILE.A[0] - LIM * SC, Math.min(TILE.A[0] + LIM * SC, v.x)); v.y = Math.max(TILE.A[1] - LIM * SC, Math.min(TILE.A[1] + LIM * SC, v.y)); v.z = TILE.A[2]; return v; };
    const hx = k.handle(at('A', [0.7, 0.5], new V3()), C.yellow, { radius: 0.11, constrain: flatA });
    const bf = k.ball(C.blue, 0.08), bgf = k.ball(C.blue, 0.07), bh = k.ball(C.pink, 0.08), bkh = k.ball(C.pink, 0.11), r1 = k.dyn(3, C.blue, 0.8, true), r2 = k.dyn(3, C.pink, 0.8, true);
    const gl = { A: k.dyn(6, 0xffffff, 1), B: k.dyn(6, C.blue, 1), C: k.dyn(6, C.pink, 1), D1: k.dyn(6, C.blue, 1), D2: k.dyn(6, C.pink, 1) }, v = new V3();
    function maps() { const S = SETS[s.set]; s.f = S.f; s.g = S.g; s.h = S.h; s.k = mul(mul(S.g, S.f), inv(S.h)); if (s.broken) s.k = mul(s.k, rot(25)); const a = mul(s.g, s.f), b = mul(s.k, s.h); s.diff = Math.max(...a.map((t, i) => Math.abs(t - b[i]))); k.dirty(); }
    const glyph = (d, tile, m, lift) => { GLYPH.forEach((sg, i) => { d.put(2 * i, at(tile, app(m, [sg[0], sg[1]]), v, lift)); d.put(2 * i + 1, at(tile, app(m, [sg[2], sg[3]]), v, lift)); }); d.flush(); };
    maps();
    return {
      hint: 'Grab the yellow ball in plane A. Blue follows f then g; pink follows h then k. Both end in plane D.',
      buttons: [{ label: () => s.broken ? 'Mend it' : 'Break it', act: () => { s.broken = !s.broken; maps(); } }, { label: () => SETS[(s.set + 1) % SETS.length].name, act: () => { s.set = (s.set + 1) % SETS.length; s.broken = false; maps(); } }],
      s, hx,
      update() {
        const x = [(hx.p.x - TILE.A[0]) / SC, (hx.p.y - TILE.A[1]) / SC], fx = app(s.f, x), gfx = app(s.g, fx), hxx = app(s.h, x), khx = app(s.k, hxx); s.x = x; s.gf = gfx; s.kh = khx; s.gap = Math.hypot(gfx[0] - khx[0], gfx[1] - khx[1]);
        at('B', fx, bf.position, 0.02); at('D', gfx, bgf.position, 0.04); at('C', hxx, bh.position, 0.02); at('D', khx, bkh.position, 0.02);
        r1.put(0, hx.p); r1.put(1, bf.position); r1.put(2, bgf.position); r1.flush(); r2.put(0, hx.p); r2.put(1, bh.position); r2.put(2, bkh.position); r2.flush();
        const I = [1, 0, 0, 1]; glyph(gl.A, 'A', I, 0.01); glyph(gl.B, 'B', s.f, 0.01); glyph(gl.C, 'C', s.h, 0.01); glyph(gl.D1, 'D', mul(s.g, s.f), 0.03); glyph(gl.D2, 'D', mul(s.k, s.h), 0.01);
      },
      draw(x) {
        const ok = s.diff < 1e-9, pt = p => '(' + fmt(p[0]) + ', ' + fmt(p[1]) + ')';
        x.font = '46px ' + SERIF; x.fillStyle = ok ? css(C.green) : css(C.red); x.fillText(ok ? 'g ∘ f = k ∘ h' : 'g ∘ f ≠ k ∘ h', 44, 160);
        x.font = '32px ' + SANS; x.fillText(ok ? 'The square commutes.' : 'The square does not commute.', 400, 156);
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('x in A', pt(s.x), 236, css(C.yellow)); row('g(f(x)) in D', pt(s.gf), 290, css(C.blue)); row('k(h(x)) in D', pt(s.kh), 344, css(C.pink)); row('Gap between them', fmt(s.gap), 398, '#e8eaee');
        x.font = '26px ' + SANS; x.fillStyle = '#c3c9d3'; const w = SETS[s.set].words; x.fillText(w[0] + '; ' + w[1] + '.', 44, 462); x.fillText(w[2] + '; ' + (s.broken ? 'k is turned 25° too far' : w[3]) + '.', 44, 498);
        x.font = '28px ' + SANS; x.fillText(ok ? 'The letter F drawn in A arrives in D in the same place' : 'The letter F drawn in A arrives in D in two different', 44, 556); x.fillText(ok ? 'by either route, so the routes agree for every point.' : 'places, so the two routes are different maps.', 44, 594);
      },
      reset() { s.set = 0; s.broken = false; maps(); at('A', [0.7, 0.5], hx.p); },
      test(T) {
        const o = {}; T.step(); o.commutes = s.diff < 1e-12 && s.gap < 1e-12 && T.near(s.x[0], 0.7) && T.near(s.gf[0], -0.3) && T.near(s.gf[1], 0.42);
        T.dragTo(hx, at('A', [-0.4, 0.9], new V3()).setZ(3)); T.step(); o.another_point = s.gap < 1e-12 && T.near(s.x[1], 0.9) && T.near(hx.p.z, TILE.A[2]) && bgf.position.distanceTo(bkh.position) < 0.03;
        T.press(0); T.step(); o.broken = s.broken && s.diff > 0.1 && s.gap > 0.1; T.dragTo(hx, at('A', [0, 0], new V3())); T.step(); o.origin_still_agrees = s.gap < 1e-12 && s.diff > 0.1;
        T.press(1); T.step(); o.next_set_commutes = s.set === 1 && !s.broken && s.diff < 1e-12; T.press(1); T.step(); o.third = s.diff < 1e-12 && T.near(s.k[0], 1) && T.near(s.k[3], 0.5);
        T.dragTo(hx, new V3(9, 9, 0)); T.step(); o.kept_in_the_plane = T.near(s.x[0], LIM) && T.near(s.x[1], LIM);
        return o;
      },
    };
  },
};
