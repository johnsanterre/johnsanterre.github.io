// The projective plane: a disc whose opposite rim points are one point. A path that leaves the disc comes back in
// on the far side. Drawn in space as a cross-cap, the rim is zipped shut along a line the surface passes through.
// A loop that crosses the rim once can never shrink; a loop that crosses twice slides off the rim to a point.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, D0 = new V3(-1.1, 0, 0.2), RD = 0.85, C0 = new V3(1.05, 0, 0.2), SC = 0.9, PHI = 0.6, NL = 64, NT = 240, START = [0.35, -0.3], T0 = 0.35;
// The cross-cap as a map of the whole sphere. It gives a point and its opposite the same image.
export const cap3 = (X, Y, Z, out) => out.set(Y * Z, 2 * X * Y, X * X - Y * Y);
// The disc is the half of the sphere with Y >= 0 seen from the front: (a, b) stands for (a, sqrt(1 - a^2 - b^2), b).
const lift = (a, b) => Math.sqrt(Math.max(0, 1 - a * a - b * b));
export const cap = (a, b, out) => cap3(a, lift(a, b), b, out);
// The pink loop as points [a, b] of the disc. Twice round: two parallel chords pushed t of the way to the rim, which
// on the sphere is one circle sliding off the equator. Once round: a diameter, turned by t.
export function loop(twice, t) {
  const out = [], phi = twice ? PHI : PHI + 0.9 * Math.PI * t, c = twice ? t : 0, w = Math.sqrt(1 - c * c), dx = Math.cos(phi), dy = Math.sin(phi);
  for (const sg of twice ? [1, -1] : [1]) for (let i = 0; i <= NL; i++) { const tau = w * Math.sin(Math.PI * (i / NL - 0.5)); out.push([-sg * c * dy + tau * dx, sg * c * dx + tau * dy]); }
  return out;
}
// Its length on the sphere, chord by chord (the step from one chord to the next is a step across the rim, of no length).
export function sphereLength(pts) { let L = 0; for (let i = 1; i < pts.length; i++) if (i !== NL + 1) { const [a, b] = pts[i - 1], [c, d] = pts[i]; L += Math.hypot(c - a, d - b, lift(c, d) - lift(a, b)); } return L; }
export default {
  id: 'cross-cap', group: 'Topology', title: 'Projective plane', blurb: 'Leave a disc and come back on the far side.',
  create(k) {
    const s = { cross: 0, twice: true, t: T0, len: 0, key: '' }, CA = Math.cos(0.6), SA = Math.sin(0.6), K = 1.5, v = new V3(); let lastK = 0, nt = 0, seen = 0, pts = [];
    const place = o => o.set(C0.x + SC * (o.y * CA + K * o.x * SA), C0.y + SC * (-o.y * SA + K * o.x * CA), C0.z + SC * o.z);   // the cap, turned so both sheets show
    const capM = (a, b, out) => place(cap(a, b, out)), discM = (a, b, out) => out.set(D0.x + RD * a, 0, D0.z + RD * b);
    k.add(new THREE.Mesh(new THREE.CircleGeometry(RD, 64).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }))).position.copy(D0);
    const white = [], z0 = place(new V3(0, 0, 0)), z1 = place(new V3(0, 0, 1)); white.push(z0.x, z0.y, z0.z, z1.x, z1.y, z1.z);
    for (let i = 0; i < 96; i++) for (const j of [i, i + 1]) white.push(D0.x + RD * Math.cos(TWO * j / 96), 0, D0.z + RD * Math.sin(TWO * j / 96));
    k.add(k.segs(white, 0xffffff, 0.9));
    k.param(72, 24, C.blue, { opacity: 0.5, everyU: 6, everyV: 6, wire: 0.16 }).set((u, w, out) => { const rho = Math.sin(w * Math.PI / 2); return capM(rho * Math.cos(TWO * u), rho * Math.sin(TWO * u), out); });
    // The hand may carry the ball out of the disc; the ball itself re-enters at the opposite point, once for every rim it passes.
    const fold = w => {
      const qx = (w.x - D0.x) / RD, qz = (w.z - D0.z) / RD, r = Math.hypot(qx, qz), kk = Math.round(r / 2), f = r > 1e-9 ? (r - 2 * kk) / r : 0;
      s.cross += Math.abs(kk - lastK); lastK = kk; return w.set(D0.x + RD * qx * f, 0, D0.z + RD * qz * f);
    };
    const h = k.handle(discM(...START, new V3()), C.yellow, { radius: 0.1, constrain: fold }), img = k.ball(C.yellow, 0.07);
    const rail = k.rail(new V3(-0.9, -0.9, -1.2), new V3(0.9, -0.9, -1.2)), hr = k.handle(rail.at(T0), C.pink, { radius: 0.12, constrain: rail.constrain });
    const ta = new Float32Array(NT), tb = new Float32Array(NT), tj = new Uint8Array(NT), td = k.dyn(2 * NT, C.yellow, 0.8), tc = k.dyn(NT, C.yellow, 0.8, true);
    const l1 = k.dyn(NL + 1, C.pink, 1, true), l2 = k.dyn(NL + 1, C.pink, 1, true), lc = k.dyn(2 * NL + 2, C.pink, 1, true);
    const ab = () => [(h.p.x - D0.x) / RD, (h.p.z - D0.z) / RD];
    return {
      hint: 'Carry the yellow ball out through the rim of the disc. Slide the pink ball to push the pink loop aside.',
      buttons: [{ label: () => s.twice ? 'Once round' : 'Twice round', act: () => { s.twice = !s.twice; } }],
      s, h, hr, rail, img, ab, get pts() { return pts; }, capM,
      update() {
        const [a, b] = ab(); if (!h.held) lastK = 0; capM(a, b, img.position);
        if (nt === 0 || Math.hypot(a - ta[nt - 1], b - tb[nt - 1]) > 0.02) {           // the yellow trail, on the disc and on the cap
          if (nt === NT) { ta.copyWithin(0, 1); tb.copyWithin(0, 1); tj.copyWithin(0, 1); nt--; }
          ta[nt] = a; tb[nt] = b; tj[nt] = s.cross !== seen ? 1 : 0; seen = s.cross; nt++; let n = 0;
          for (let i = 0; i < nt; i++) { tc.put(i, capM(ta[i], tb[i], v)); if (i && !tj[i]) { td.put(n++, discM(ta[i - 1], tb[i - 1], v)); td.put(n++, discM(ta[i], tb[i], v)); } }
          tc.flush(nt); td.flush(n); k.dirty();
        }
        s.t = rail.t(hr.p); const key = s.twice + '|' + s.t; if (key === s.key) return; s.key = key; pts = loop(s.twice, s.t); s.len = sphereLength(pts);
        pts.forEach((p, i) => { (i <= NL ? l1 : l2).put(i <= NL ? i : i - NL - 1, discM(p[0], p[1], v)); lc.put(i, capM(p[0], p[1], v)); }); l1.flush(); l2.flush(s.twice ? NL + 1 : 0); lc.flush(pts.length); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        row('Yellow ball: rim crossings', s.cross + (s.cross % 2 ? ' (odd)' : ' (even)'), 150, css(C.yellow)); row('Pink loop: rim crossings', s.twice ? '2' : '1', 204, css(C.pink)); row('Pink loop: length on a sphere', fmt(s.len), 258, css(C.pink));
        x.font = '32px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(!s.twice ? 'Once round: this loop can never shrink.' : s.len < 0.02 ? 'Twice round has shrunk to a single point.' : 'Twice round: this loop can shrink to a point.', 44, 334);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Opposite points of the rim are one point, so a path', 'that leaves the disc comes back in on the far side. On', 'the surface the rim is zipped shut along the white line.'].concat(s.twice
          ? ['The disc is half a sphere seen from the front. There', 'the pink loop is a whole circle, which slides off to a', 'point: going twice round can be undone.']
          : ['On the sphere this loop joins two opposite points, so', 'it is never shorter than half a great circle, ' + fmt(Math.PI) + '.', 'A trail with an odd count of crossings cannot shrink.']).forEach((l, i) => x.fillText(l, 44, 392 + 38 * i));
      },
      reset() { s.cross = 0; s.twice = true; lastK = 0; nt = 0; seen = 0; discM(...START, h.p); hr.p.copy(rail.at(T0)); td.flush(0); tc.flush(0); k.dirty(); },
      test(T) {
        const o = {}, p = new V3(), q = new V3(), at = (r, th) => discM(r * Math.cos(th), r * Math.sin(th), new V3()), slide = t => { T.dragTo(hr, rail.at(t)); T.step(); };
        let even = 0, zip = 0; for (const [X, Y, Z] of [[0.6, 0.48, 0.64], [-0.36, 0.8, 0.48], [0.28, -0.96, 0]]) even = Math.max(even, cap3(X, Y, Z, p).distanceTo(cap3(-X, -Y, -Z, q)));
        for (const th of [0.3, 1.1, 2.5]) { const a = Math.cos(th), b = Math.sin(th); zip = Math.max(zip, cap(a, b, p).distanceTo(cap(-a, -b, q)), cap(a, b, p).distanceTo(cap(-a, b, q)), p.distanceTo(q.set(0, 0, a * a))); }
        o.opposite_points_agree = even < 1e-12; o.rim_zipped_onto_a_line = zip < 1e-7;
        T.step(); T.dragTo(h, at(0.99999, 0.4), false); T.step(); p.copy(img.position); T.dragTo(h, at(1.00001, 0.4), false); T.step();
        o.returns_on_the_far_side = s.cross === 1 && T.near(ab()[0], -Math.cos(0.4)) && T.near(ab()[1], -Math.sin(0.4)); o.surface_path_unbroken = img.position.distanceTo(p) < 0.03 && p.distanceTo(capM(Math.cos(0.4), Math.sin(0.4), q)) < 0.03;
        T.dragTo(h, at(3.2, 0.4)); T.step(); o.second_crossing = s.cross === 2 && T.near(ab()[0], -0.8 * Math.cos(0.4)) && h.p.y === 0 && Math.hypot(...ab()) <= 1;
        o.twice_is_a_circle = s.twice && T.near(s.len, TWO * Math.sqrt(1 - T0 * T0), 2e-3) && capM(...pts[NL], p).distanceTo(capM(...pts[NL + 1], q)) < 1e-6 && capM(...pts[0], p).distanceTo(capM(...pts[2 * NL + 1], q)) < 1e-6;
        slide(0.8); const mid = s.len; slide(1); o.twice_shrinks_to_a_point = T.near(mid, TWO * 0.6, 2e-3) && s.len < 1e-6 && capM(...pts[0], p).distanceTo(capM(...pts[70], q)) < 1e-6;
        T.press(0); let once = !s.twice; for (const t of [0, 0.4, 1]) { slide(t); const a = pts[0], b = pts[NL]; once = once && pts.length === NL + 1 && T.near(s.len, Math.PI, 1e-3) && Math.hypot(a[0] + b[0], a[1] + b[1]) < 1e-9 && T.near(Math.hypot(...a), 1, 1e-9) && capM(...a, p).distanceTo(capM(...b, q)) < 1e-6; }
        o.once_never_shrinks = once;
        return o;
      },
    };
  },
};
