// Gauss map: every point of a surface has a unit normal, and moving that arrow to the centre of a sphere of radius
// one sends the point to a point of the sphere. A patch goes to an image, and the area of the image over the area
// of the patch closes on the Gaussian curvature as the patch shrinks. A cylinder's image is a line; a plane's is a point.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, CX = -1.05, Z0 = 0.25, S = new V3(1.15, 0, 1.0), RS = 0.85, M = 12, LIM = 0.7, WMIN = 0.03, WMAX = 0.28, U0 = [0.48, -0.12], T0 = 0.6, HA = 0.6, HS = 0.25, TWO = 2 * Math.PI;
// Two hills of height 0.6 centred at u = ±HA, each a bell of width² HS, with a pass between them.
export const SURF = [{ name: 'Two hills', f: (u, v) => 0.6 * (Math.exp(-((u - HA) ** 2 + v * v) / (2 * HS)) + Math.exp(-((u + HA) ** 2 + v * v) / (2 * HS))) }, { name: 'Arch', f: u => Math.sqrt(1.5625 - u * u) - 0.75 }, { name: 'Flat sheet', f: (u, v) => 0.3 * u + 0.15 * v + 0.3 }];
export function normal(f, u, v, out = new V3()) { const e = 1e-5; return out.set(-(f(u + e, v) - f(u - e, v)) / (2 * e), -(f(u, v + e) - f(u, v - e)) / (2 * e), 1).normalize(); }
// Gaussian curvature of the graph z = f: (f_uu f_vv − f_uv²) / (1 + f_u² + f_v²)², with the derivatives taken by differences.
export function curvature(f, u, v) {
  const e = 1e-3, f0 = f(u, v), fu = (f(u + e, v) - f(u - e, v)) / (2 * e), fv = (f(u, v + e) - f(u, v - e)) / (2 * e), fuu = (f(u + e, v) - 2 * f0 + f(u - e, v)) / (e * e), fvv = (f(u, v + e) - 2 * f0 + f(u, v - e)) / (e * e);
  const fuv = (f(u + e, v + e) - f(u + e, v - e) - f(u - e, v + e) + f(u - e, v - e)) / (4 * e * e); return (fuu * fvv - fuv * fuv) / (1 + fu * fu + fv * fv) ** 2;
}
// The patch's area and the signed area of its image, from M by M cells cut into triangles. An image triangle is a triangle
// on the unit sphere, and its area with a sign is 2 atan2(a · (b × c), 1 + a·b + b·c + c·a).
export function measure(f, u0, v0, w, P = [], N = []) {
  const n = M + 1, x = new V3(), y = new V3(); let patch = 0, image = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = u0 + w * (2 * i / M - 1), v = v0 + w * (2 * j / M - 1), q = j * n + i; (P[q] = P[q] || new V3()).set(u, v, f(u, v)); normal(f, u, v, N[q] = N[q] || new V3()); }
  const tri = (a, b, c) => { patch += x.subVectors(P[b], P[a]).cross(y.subVectors(P[c], P[a])).length() / 2; image += 2 * Math.atan2(N[a].dot(x.crossVectors(N[b], N[c])), 1 + N[a].dot(N[b]) + N[b].dot(N[c]) + N[c].dot(N[a])); };
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = j * n + i; tri(a, a + 1, a + n + 1); tri(a, a + n + 1, a + n); }
  return { patch, image };
}
export default {
  id: 'gauss-map', group: 'Curves and surfaces', title: 'Gauss map', blurb: 'Send a patch to the sphere by its normals.',
  create(k) {
    k.refGrid(2);
    const s = { n: 0, u: U0[0], v: U0[1], w: 0, patch: 0, image: 0, ratio: 0, K: 0 }, f = (u, v) => SURF[s.n].f(u, v), P = [], N = [], p = new V3(), q = new V3(), n0 = new V3();
    const sheet = k.liveSurface({ n: 40, half: 1, cx: CX, cy: 0, opacity: 0.9 }), grey = new THREE.Color(0x56607a), pos = new THREE.Color(C.blue), neg = new THREE.Color(C.red);
    const paint = () => sheet.set((x, y) => f(x - CX, y) + Z0, (x, y, z, c) => { const t = Math.tanh(curvature(f, x - CX, y) / 1.2); c.lerpColors(grey, t > 0 ? pos : neg, Math.abs(t)); });
    k.add(new THREE.Mesh(new THREE.SphereGeometry(RS, 32, 20), new THREE.MeshLambertMaterial({ color: C.grey, transparent: true, opacity: 0.2, depthWrite: false }))).position.copy(S);
    const w = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 36; j++) { const a = Math.PI * i / 6, t0 = TWO * j / 36, t1 = TWO * (j + 1) / 36; w.push(Math.cos(a) * Math.sin(t0), Math.sin(a) * Math.sin(t0), Math.cos(t0), Math.cos(a) * Math.sin(t1), Math.sin(a) * Math.sin(t1), Math.cos(t1)); }
    for (let j = 0; j < 36; j++) { const t0 = TWO * j / 36, t1 = TWO * (j + 1) / 36; w.push(Math.cos(t0), Math.sin(t0), 0, Math.cos(t1), Math.sin(t1), 0); }
    k.add(k.segs(w.map((v, i) => v * RS + S.getComponent(i % 3)), 0xffffff, 0.14));
    const lift = v => { v.x = Math.max(CX - LIM, Math.min(CX + LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x - CX, v.y) + Z0; return v; };
    const rail = k.rail(new V3(-0.9, -1.75, 0), new V3(0.9, -1.75, 0)), hc = k.handle(lift(new V3(CX + U0[0], U0[1], 0)), C.yellow, { radius: 0.09, solid: true, constrain: lift }), hw = k.handle(rail.at(T0), C.grey, { radius: 0.12, constrain: rail.constrain });
    const LN = 2 * 2 * 7 * M, lp = k.dyn(LN, C.yellow), li = k.dyn(LN, C.pink), a1 = k.arrow(C.white, { shaft: 0.02, head: 0.16, headR: 0.06 }), a2 = k.arrow(C.white, { shaft: 0.02, head: 0.16, headR: 0.06 });
    const dots = [C.red, C.green, C.blue].map(c => [k.ball(c, 0.045), k.ball(c, 0.04)]), ls = k.label('patch size', '#9aa3b2', { size: 0.5, wide: 3, upright: true }); paint();
    return {
      hint: 'Carry the yellow ball over the surface. The grey ball on the rail sets the size of the patch.',
      buttons: [{ label: () => SURF[(s.n + 1) % SURF.length].name, act: () => { s.n = (s.n + 1) % SURF.length; paint(); lift(hc.p); } }],
      s, hc, hw, rail, li,
      update() {
        lift(hc.p); s.u = hc.p.x - CX; s.v = hc.p.y; s.w = WMIN + (WMAX - WMIN) * rail.t(hw.p); const m = measure(f, s.u, s.v, s.w, P, N); s.patch = m.patch; s.image = m.image; s.ratio = m.image / m.patch; s.K = curvature(f, s.u, s.v);
        // the patch on the surface and its image on the sphere, as the same grid of lines
        const onS = (i, out) => out.copy(P[i]).addScaledVector(N[i], 0.012).add(q.set(CX, 0, Z0)), onI = (i, out) => out.copy(N[i]).multiplyScalar(RS * 1.01).add(S); let c = 0;
        for (let a = 0; a <= M; a += 2) for (let b = 0; b < M; b++) for (const [i, j] of [[a * (M + 1) + b, a * (M + 1) + b + 1], [b * (M + 1) + a, (b + 1) * (M + 1) + a]]) { lp.put(c, onS(i, p)); li.put(c++, onI(i, p)); lp.put(c, onS(j, p)); li.put(c++, onI(j, p)); }
        lp.flush(); li.flush(); [0, M, M * (M + 1) + M].forEach((i, d) => { onS(i, dots[d][0].position); onI(i, dots[d][1].position); });
        normal(f, s.u, s.v, n0); p.set(hc.p.x, hc.p.y, hc.p.z); a1.set(p, q.copy(p).addScaledVector(n0, 0.6)); a2.set(S, q.copy(S).addScaledVector(n0, RS)); ls.position.set(hw.p.x, hw.p.y, -0.24); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Area of the yellow patch', fmt(s.patch, 4), 142, css(C.yellow)); row('Area of its pink image', fmt(s.image, 4), 194, css(C.pink)); row('Image ÷ patch', fmt(s.ratio, 3), 246); row('Curvature at the centre', fmt(s.K, 3), 298);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each point of the patch has a unit normal, like the', 'white arrow. Carry every arrow to the centre of a', 'sphere of radius 1: the tips paint the pink image.', 'Shrink the patch, and image ÷ patch closes on the', 'curvature at its centre.'].forEach((t, i) => x.fillText(t, 44, 356 + 37 * i));
        x.fillStyle = '#e8eaee'; (s.n === 1 ? ['An arch bends one way only. Its normals fan along', 'one line, so the image has no area: curvature 0.'] : s.n === 2 ? ['A flat sheet has a single normal. The image is', 'one point: curvature 0.'] : s.K > 0
          ? ['Blue ground, a dome: the dots run the same way round', 'the patch and its image. The area counts as plus.'] : ['Red ground, a saddle: the image is turned over, and', 'the dots run the other way. Its area counts as minus.']).forEach((t, i) => x.fillText(t, 44, 560 + 37 * i));
      },
      reset() { s.n = 0; paint(); lift(hc.p.set(CX + U0[0], U0[1], 0)); hw.p.copy(rail.at(T0)); k.dirty(); },
      test(T) {
        const o = {}, hill = SURF[0].f, D = (u, v) => { let fu = 0, fv = 0, fuu = 0, fvv = 0, fuv = 0; for (const c of [HA, -HA]) { const g = 0.6 * Math.exp(-((u - c) ** 2 + v * v) / (2 * HS)); fu -= (u - c) * g / HS; fv -= v * g / HS; fuu += ((u - c) ** 2 / HS - 1) * g / HS; fvv += (v * v / HS - 1) * g / HS; fuv += (u - c) * v * g / (HS * HS); } return [1 + fu * fu + fv * fv, fuu * fvv - fuv * fuv]; }, Kx = (u, v) => { const [w2, det] = D(u, v); return det / (w2 * w2); };
        // the hills' curvature and areas again, from derivatives worked out by hand: K, and both areas as sums over a fine grid
        const sums = (u0, v0, w, n = 120) => { let A = 0, I = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [w2, det] = D(u0 + w * (2 * (i + 0.5) / n - 1), v0 + w * (2 * (j + 0.5) / n - 1)), cell = (2 * w / n) ** 2; A += Math.sqrt(w2) * cell; I += det / w2 ** 1.5 * cell; } return [A, I]; };
        T.step(); const big = Math.abs(s.ratio - s.K); let [A, I] = sums(s.u, s.v, s.w);
        o.curvature_by_formula = T.near(s.K, Kx(s.u, s.v), 1e-5) && s.K > 1; o.areas_match_fine_sums = T.near(s.patch, A, 2e-3 * A) && T.near(s.image, I, 2e-3 * I);
        T.dragTo(hw, rail.at(0)); T.step(); o.small_patch_closes_on_curvature = T.near(s.w, WMIN, 1e-9) && T.near(s.ratio, s.K, 0.01 * s.K) && Math.abs(s.ratio - s.K) < big / 10;
        T.dragTo(hw, rail.at(1)); T.dragTo(hc, new V3(CX + 0.05, 0.1, 1)); T.step(); [A, I] = sums(s.u, s.v, s.w);
        o.pass_is_negative = s.K < -1 && s.image < 0 && T.near(s.K, Kx(0.05, 0.1), 1e-5) && T.near(s.image, I, 2e-3 * Math.abs(I)) && T.near(hc.p.z, hill(0.05, 0.1) + Z0, 1e-12);
        T.dragTo(hc, new V3(-5, 5, 0)); T.step(); o.ball_kept_on_the_sheet = T.near(s.u, -LIM, 1e-9) && T.near(s.v, LIM, 1e-9);
        const spread = () => { let d = 0; for (let i = 0; i < li.arr.length; i += 3) d = Math.max(d, Math.hypot(li.arr[i] - li.arr[0], li.arr[i + 1] - li.arr[1], li.arr[i + 2] - li.arr[2])); return d; }, ys = () => { let d = 0; for (let i = 1; i < li.arr.length; i += 3) d = Math.max(d, Math.abs(li.arr[i] - S.y)); return d; };
        T.dragTo(hc, new V3(CX + 0.3, 0.1, 0)); T.press(0); T.step(); o.arch_image_is_a_line = s.n === 1 && Math.abs(s.image) < 1e-9 && Math.abs(s.K) < 1e-6 && ys() < 1e-6 && spread() > 0.2 && s.patch > 0.1;
        T.press(0); T.step(); o.flat_image_is_a_point = s.n === 2 && Math.abs(s.image) < 1e-9 && Math.abs(s.K) < 1e-6 && spread() < 1e-6 && T.near(s.patch, (2 * s.w) ** 2 * Math.sqrt(1 + 0.09 + 0.0225), 1e-9);
        T.press(0); T.step(); o.back_to_the_hills = s.n === 0 && s.K > 0;
        return o;
      },
    };
  },
};
