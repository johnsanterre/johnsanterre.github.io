// Stokes' theorem: a fixed rim with a cap the viewer pulls into any dome, bowl or leaning tent. The flux of the
// curl through the cap never changes, because it equals the push of the field round the rim, and the rim stays put.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.3, TWO = 2 * Math.PI, START = [0, 0, 0.9];
// Four-point Gauss rule on the stretch from 0 to 1: [place, weight].
const g1 = Math.sqrt(3 / 7 - 2 / 7 * Math.sqrt(1.2)), g2 = Math.sqrt(3 / 7 + 2 / 7 * Math.sqrt(1.2)), w1 = (18 + Math.sqrt(30)) / 72, w2 = (18 - Math.sqrt(30)) / 72, GL = [[(1 - g2) / 2, w2], [(1 - g1) / 2, w1], [(1 + g1) / 2, w1], [(1 + g2) / 2, w2]];
// Three fields, each with its curl worked out by hand.
export const FIELDS = [
  { formula: 'F = ½ (z − y, x, xy)', F: (p, o) => o.set((p.z - p.y) / 2, p.x / 2, p.x * p.y / 2), curl: (p, o) => o.set(p.x / 2, (1 - p.y) / 2, 1) },
  { formula: 'F = (z², x/2, y)', F: (p, o) => o.set(p.z * p.z, p.x / 2, p.y), curl: (p, o) => o.set(1, 2 * p.z, 0.5) },
  { formula: 'F = (yz, 0, 0)', F: (p, o) => o.set(p.y * p.z, 0, 0), curl: (p, o) => o.set(0, p.y, -p.z) },
];
// The cap: the flat disc inside the rim, with each point pushed toward the apex a by 1 − (ρ/R)², so the rim itself never moves.
export const cap = (rho, th, a, o) => o.set(rho * Math.cos(th), rho * Math.sin(th), 0).addScaledVector(a, 1 - rho * rho / (R * R));
const pp = new V3(), cc = new V3(), su = new V3(), sv = new V3(), nn = new V3();
// The cap's two edge directions at a point, crossed: a vector square to the cap whose length is area per unit of ρ and θ.
function normal(rho, th, a, o) { su.set(Math.cos(th), Math.sin(th), 0).addScaledVector(a, -2 * rho / (R * R)); sv.set(-rho * Math.sin(th), rho * Math.cos(th), 0); return o.crossVectors(su, sv); }
// The flux of a field G through the cap: four Gauss points across ρ and 24 equal steps round θ, exact for these fields.
export function capFlux(G, a) { let sum = 0; for (const [t, w] of GL) for (let j = 0; j < 24; j++) { const th = TWO * j / 24; sum += w * G(cap(R * t, th, a, pp), cc).dot(normal(R * t, th, a, nn)); } return sum * R * TWO / 24; }
// The push of the field F round the rim, anticlockwise seen from above: 48 equal steps, exact for these fields.
export function rimPush(F) { let sum = 0; for (let j = 0; j < 48; j++) { const th = TWO * j / 48; sum += F(pp.set(R * Math.cos(th), R * Math.sin(th), 0), cc).dot(nn.set(-R * Math.sin(th), R * Math.cos(th), 0)); } return sum * TWO / 48; }
export function capArea(a, n = 6, m = 48) { let sum = 0; for (let i = 0; i < n; i++) for (const [t, w] of GL) for (let j = 0; j < m; j++) sum += w * normal(R * (i + t) / n, TWO * j / m, a, nn).length(); return sum * R / n * TWO / m; }
function darts(k, n, color) {
  const m = k.add(new THREE.InstancedMesh(new THREE.ConeGeometry(0.045, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color }), n)); m.frustumCulled = false;
  const Mx = new THREE.Matrix4(), qu = new THREE.Quaternion(), sc = new V3(), u = new V3(), Y = new V3(0, 1, 0);
  return { put(i, p, v, len) { const L = v.length(), w = Math.min(1, len / 0.25); if (L > 1e-9) qu.setFromUnitVectors(Y, u.copy(v).divideScalar(L)); else len = 0;
    Mx.compose(u.copy(p), qu, sc.set(w, len, w)); m.setMatrixAt(i, Mx); }, flush() { m.instanceMatrix.needsUpdate = true; } };
}
export default {
  id: 'stokes-theorem', group: 'Vector calculus', title: 'Stokes’ theorem', blurb: 'Reshape the cap; the curl through it stays put.',
  create(k) {
    k.refGrid(2);
    const s = { field: 0, flux: 0, push: 0, area: 0, key: '' }, v = new V3(), p = new V3(), RIM = 16, RINGS = [0.3, 0.6, 0.88];
    k.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 8, 72), new THREE.MeshBasicMaterial({ color: C.white })));
    const sheet = k.param(36, 8, C.teal, { opacity: 0.45, everyU: 3, everyV: 2, wire: 0.3 }), rim = darts(k, RIM, C.blue), onCap = darts(k, 1 + 12 * RINGS.length, C.pink);
    const apex = k.handle(new V3(...START), C.yellow, { radius: 0.12, constrain: q => { q.x = Math.max(-1.5, Math.min(1.5, q.x)); q.y = Math.max(-1.5, Math.min(1.5, q.y)); q.z = Math.max(-1.9, Math.min(1.9, q.z)); return q; } });
    function build() {
      const f = FIELDS[s.field], a = apex.p; s.flux = capFlux(f.curl, a); s.push = rimPush(f.F); s.area = capArea(a);
      sheet.set((u, w, out) => cap(R * w, TWO * u, a, out));
      for (let j = 0; j < RIM; j++) { const th = TWO * j / RIM; f.F(p.set(R * Math.cos(th), R * Math.sin(th), 0), v); rim.put(j, p, v, Math.min(0.6, 0.4 * v.length())); } rim.flush();
      // the curl where it crosses the cap, at the middle and on three rings
      let n = 0; const dart = (rho, th) => { cap(rho, th, a, p); f.curl(p, v); onCap.put(n++, p, v, Math.min(0.6, 0.28 * v.length())); };
      dart(0, 0); for (const g of RINGS) for (let j = 0; j < 12; j++) dart(R * g, TWO * (j + 0.5) / 12); onCap.flush(); k.dirty();
    }
    return {
      hint: 'Grab the yellow ball at the top of the cap and pull it anywhere: up, down or off to one side.',
      buttons: [{ label: () => 'Next field', act: () => { s.field = (s.field + 1) % FIELDS.length; } }],
      s, apex,
      update() { const key = s.field + '|' + apex.p.x + '|' + apex.p.y + '|' + apex.p.z; if (key !== s.key) { s.key = key; build(); } },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); };
        x.font = '36px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(FIELDS[s.field].formula, 44, 146);
        row('Push round the rim', fmt(s.push, 3), 204, css(C.blue)); row('Curl flux through the cap', fmt(s.flux, 3), 258, css(C.pink));
        row('Area of the cap', fmt(s.area), 312, css(C.teal)); row('Height of the cap', fmt(apex.p.z), 366, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = Math.abs(s.push) < 1e-9 ? ['This field is zero on the rim, so its push round the', 'rim is zero. Its curl still crosses the cap, but as', 'much goes out through one part as in through another.']
          : ['Pull the cap into any shape: its area changes and', 'the curl on it changes, yet the total through it', 'stays put, because the rim has not moved.'];
        ['Blue arrows are the field on the white rim, which', 'pushes round it. Pink arrows are its curl on the cap.'].concat(msg).forEach((l, i) => x.fillText(l, 44, 432 + 38 * i + (i > 1 ? 14 : 0)));
      },
      reset() { s.field = 0; apex.p.set(...START); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-5, A = [new V3(0, 0, 0.9), new V3(1.2, -0.7, 1.6), new V3(-1.5, 1.5, -1.9), new V3(0, 0, 0), new V3(0.4, 0.3, -0.8)];
        const part = (F, q, i, j) => { const a = q.clone(), b = q.clone(); a.setComponent(j, a.getComponent(j) + e); b.setComponent(j, b.getComponent(j) - e); return (F(a, new V3()).getComponent(i) - F(b, new V3()).getComponent(i)) / (2 * e); };
        o.curls_match_slopes = FIELDS.every(f => [new V3(0.3, -0.8, 0.5), new V3(-1.1, 0.4, 1.3)].every(q => f.curl(q, new V3()).distanceTo(new V3(part(f.F, q, 2, 1) - part(f.F, q, 1, 2), part(f.F, q, 0, 2) - part(f.F, q, 2, 0), part(f.F, q, 1, 0) - part(f.F, q, 0, 1))) < 1e-8));
        o.rim_push_by_hand = T.near(rimPush(FIELDS[0].F), Math.PI * R * R, 1e-12) && T.near(rimPush(FIELDS[1].F), Math.PI * R * R / 2, 1e-12) && T.near(rimPush(FIELDS[2].F), 0, 1e-12) && T.near(s.push, Math.PI * R * R, 1e-12);
        o.flux_equals_push_for_every_cap = FIELDS.every(f => A.every(a => T.near(capFlux(f.curl, a), rimPush(f.F), 1e-9)));
        // the same flux by brute force: 200 by 400 small tiles of the cap, each a little parallelogram
        const tiles = (G, a) => { let sum = 0; const q = new V3(), g = new V3(), n = new V3(); for (let i = 0; i < 200; i++) for (let j = 0; j < 400; j++) { const rho = R * (i + 0.5) / 200, th = TWO * (j + 0.5) / 400; sum += G(cap(rho, th, a, q), g).dot(normal(rho, th, a, n)); } return sum * R / 200 * TWO / 400; };
        o.flux_matches_tiles = T.near(s.flux, tiles(FIELDS[0].curl, apex.p), 1e-4) && T.near(capFlux(FIELDS[1].curl, A[1]), tiles(FIELDS[1].curl, A[1]), 1e-4);
        const h = 0.9, dome = Math.PI * R ** 4 / (6 * h * h) * ((1 + 4 * h * h / (R * R)) ** 1.5 - 1); o.dome_area_by_formula = T.near(s.area, dome, 1e-6) && T.near(capArea(new V3(0, 0, 0)), Math.PI * R * R, 1e-9);
        const f0 = s.flux, a0 = s.area; T.dragTo(apex, new V3(1.2, -0.7, 1.6)); T.step(); o.pulled_cap_same_flux = T.near(s.flux, f0, 1e-9) && s.area > a0 + 1 && T.near(s.flux, s.push, 1e-9);
        T.press(0); o.second_field = s.field === 1 && T.near(s.flux, Math.PI * R * R / 2, 1e-9) && T.near(s.flux, s.push, 1e-9);
        T.press(0); const q = cap(0.6, 1, apex.p, new V3()); o.zero_push_zero_flux = s.field === 2 && Math.abs(s.flux) < 1e-9 && Math.abs(s.push) < 1e-12 && Math.abs(FIELDS[2].curl(q, new V3()).dot(normal(0.6, 1, apex.p, new V3()))) > 0.05;
        T.dragTo(apex, new V3(9, -9, -9)); T.step(); o.kept_in_box = T.near(apex.p.x, 1.5) && T.near(apex.p.y, -1.5) && T.near(apex.p.z, -1.9) && Math.abs(s.flux) < 1e-9;
        return o;
      },
    };
  },
};
