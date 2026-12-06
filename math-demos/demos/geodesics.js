// Geodesics: two points on a sphere, the great circle through them, and a second path the viewer bends through a
// third point. The arc of the great circle is the shortest path that stays on the sphere; every other path is longer.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.6, N = 96, DEG = Math.PI / 180, TWO = 2 * Math.PI, X = new V3();
const at = (lon, lat) => new V3(Math.cos(lat * DEG) * Math.sin(lon * DEG), -Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.sin(lat * DEG)).multiplyScalar(R);
const A0 = at(-50, 5), B0 = at(50, 25), M0 = at(8, 62);
export const angle = (a, b) => Math.atan2(X.crossVectors(a, b).length(), a.dot(b));
// The bent path: the parabola in space through a, m and b (at t = 0, 1/2 and 1), pushed out from the centre onto the sphere.
export function path(a, m, b, t, out = new V3()) {
  out.set(0, 0, 0).addScaledVector(a, 2 * (t - 0.5) * (t - 1)).addScaledVector(m, -4 * t * (t - 1)).addScaledVector(b, 2 * t * (t - 0.5));
  return out.lengthSq() < 1e-12 ? out.copy(m) : out.setLength(R);
}
// Its length: the sum of the short great-circle hops between n + 1 points along it.
export function pathLength(a, m, b, n = N) { let L = 0; const p = path(a, m, b, 0), q = new V3(); for (let i = 1; i <= n; i++) { path(a, m, b, i / n, q); L += R * angle(p, q); p.copy(q); } return L; }
export default {
  id: 'geodesics', group: 'Curves and surfaces', title: 'Shortest path on a sphere', blurb: 'Bend a path between two points. The great circle wins.',
  create(k) {
    k.add(new THREE.Mesh(new THREE.SphereGeometry(R, 40, 24), new THREE.MeshLambertMaterial({ color: C.blue, transparent: true, opacity: 0.22, depthWrite: false })));
    const w = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 48; j++) { const a = Math.PI * i / 6, t0 = TWO * j / 48, t1 = TWO * (j + 1) / 48; w.push(Math.cos(a) * Math.sin(t0), Math.sin(a) * Math.sin(t0), Math.cos(t0), Math.cos(a) * Math.sin(t1), Math.sin(a) * Math.sin(t1), Math.cos(t1)); }
    for (const z of [-0.866, -0.5, 0, 0.5, 0.866]) for (let j = 0; j < 48; j++) { const r = Math.sqrt(1 - z * z), t0 = TWO * j / 48, t1 = TWO * (j + 1) / 48; w.push(r * Math.cos(t0), r * Math.sin(t0), z, r * Math.cos(t1), r * Math.sin(t1), z); }
    k.add(k.segs(w.map(v => v * R), 0xffffff, 0.12));
    const on = v => { if (v.lengthSq() < 1e-9) v.set(0, -1, 0); return v.setLength(R); };
    const hm = k.handle(M0, C.yellow, { radius: 0.11, solid: true, constrain: on }), ha = k.handle(A0, C.blue, { radius: 0.11, solid: true, constrain: on }), hb = k.handle(B0, C.blue, { radius: 0.11, solid: true, constrain: on });
    const bent = k.dyn(N + 1, C.yellow, 1, true), arc = k.dyn(49, C.green, 1, true), ring = k.dyn(97, C.green, 0.3, true), chord = k.dyn(2, C.grey, 0.8);
    const s = { great: 0, bent: 0, chord: 0, ang: 0, go: false }, p = new V3(), u = new V3(), v = new V3(), mid = new V3();
    return {
      hint: 'Move the yellow ball to bend the yellow path. The blue balls are its two ends, and they move too.',
      buttons: [{ label: () => 'Straighten', act: () => { s.go = true; } }],
      s, hm, ha, hb,
      update(dt) {
        const a = ha.p, b = hb.p; if (hm.held || ha.held || hb.held) s.go = false;
        s.ang = angle(a, b); s.great = R * s.ang; s.chord = a.distanceTo(b); s.opposite = s.ang > Math.PI - 0.02;
        if (s.go && !s.opposite) { mid.copy(a).add(b).setLength(R); hm.p.lerp(mid, 1 - Math.exp(-6 * dt)).setLength(R); if (hm.p.distanceTo(mid) < 0.01) { hm.p.copy(mid); s.go = false; } }
        s.bent = pathLength(a, hm.p, b); for (let i = 0; i <= N; i++) bent.put(i, path(a, hm.p, b, i / N, p).multiplyScalar(1.008)); bent.flush();
        // the great circle through a and b: turn a toward b in the plane the two share with the centre
        u.copy(a).normalize(); v.copy(b).addScaledVector(u, -b.dot(u)); if (v.lengthSq() < 1e-9) v.set(u.y, -u.x, 0); v.normalize();
        for (let i = 0; i <= 96; i++) { const t = TWO * i / 96; ring.put(i, p.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)).multiplyScalar(R * 1.004)); if (i <= 48) { const g = s.ang * i / 48; arc.put(i, p.copy(u).multiplyScalar(Math.cos(g)).addScaledVector(v, Math.sin(g)).multiplyScalar(R * 1.006)); } }
        ring.flush(); arc.flush(); chord.put(0, a); chord.put(1, b); chord.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        const extra = s.bent - s.great, same = extra < 0.003;
        row('Your yellow path', fmt(s.bent, 3), 142, css(C.yellow)); row('Great circle arc', fmt(s.great, 3), 194, css(C.green)); row('Yellow is longer by', fmt(Math.max(0, extra), 3), 246); row('Straight line inside', fmt(s.chord, 3), 298, css(C.grey));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A great circle is where a flat plane through the', 'centre cuts the sphere. Its green arc is the shortest', 'path between the blue balls that stays on the sphere.', 'The grey line is shorter, but it tunnels inside.'].forEach((t, i) => x.fillText(t, 44, 362 + 38 * i));
        x.fillStyle = '#e8eaee'; (s.opposite ? ['The blue balls are opposite. Every great circle', 'through them is a shortest path, half-way round.'] : same ? ['The yellow path now lies along the great circle,', 'and the two lengths agree.'] : ['However you bend it, the yellow path is longer. It', 'ties only when it lies along the green arc.']).forEach((t, i) => x.fillText(t, 44, 534 + 38 * i));
      },
      reset() { hm.p.copy(M0); ha.p.copy(A0); hb.p.copy(B0); s.go = false; k.dirty(); },
      test(T) {
        const o = {}, r = rng(11), a = ha.p, b = hb.p; T.step();
        o.great_circle_length = T.near(s.great, 2 * R * Math.asin(a.distanceTo(b) / (2 * R)), 1e-9) && T.near(s.great, R * Math.acos(a.dot(b) / (R * R)), 1e-9) && s.chord < s.great && s.bent > s.great + 0.3;
        // the yellow length again, as the integral of the speed along the path by Simpson's rule
        const speed = t => path(a, hm.p, b, t + 1e-5).distanceTo(path(a, hm.p, b, t - 1e-5)) / 2e-5; let I = speed(0) + speed(1); for (let i = 1; i < 400; i++) I += (i % 2 ? 4 : 2) * speed(i / 400);
        o.length_matches_integral = T.near(s.bent, I / 1200, 1e-3);
        o.path_goes_through_the_balls = path(a, hm.p, b, 0).distanceTo(a) < 1e-9 && path(a, hm.p, b, 0.5).distanceTo(hm.p) < 1e-9 && path(a, hm.p, b, 1).distanceTo(b) < 1e-9;
        let never = true, onSphere = true; for (let i = 0; i < 14; i++) { T.dragTo(i % 3 === 2 ? ha : hm, new V3(r() * 4 - 2, r() * 4 - 2, r() * 4 - 2)); T.step(); if (s.bent < s.great - 1e-9) never = false; if (!T.near(hm.p.length(), R, 1e-9) || !T.near(ha.p.length(), R, 1e-9)) onSphere = false; for (let j = 0; j <= N; j += 8) if (!T.near(bent.arr[j * 3] ** 2 + bent.arr[j * 3 + 1] ** 2 + bent.arr[j * 3 + 2] ** 2, (R * 1.008) ** 2, 1e-4)) onSphere = false; }
        o.never_shorter_than_great_circle = never; o.everything_stays_on_sphere = onSphere;
        const m = a.clone().add(b).setLength(R); T.dragTo(hm, m); T.step(); o.ties_on_the_great_circle = T.near(s.bent, s.great, 1e-9);
        T.dragTo(hm, new V3(0.2, 0.3, 1.5)); T.step(); const before = s.bent - s.great; T.press(0); T.step(4); const part = s.bent - s.great; T.step(70); o.straighten = before > 0.05 && part < before && part > 0 && s.bent - s.great < 1e-9 && !s.go;
        T.dragTo(ha, new V3(0, -R, 0)); T.dragTo(hb, new V3(R, 0, 0)); T.dragTo(hm, new V3(1, -1, 0)); T.step(); o.quarter_turn = T.near(s.great, R * Math.PI / 2, 1e-9) && T.near(s.chord, R * Math.SQRT2, 1e-9) && T.near(s.bent, s.great, 1e-9);
        T.dragTo(hb, new V3(0, R, 0)); T.step(); o.opposite_points = s.opposite && T.near(s.great, Math.PI * R, 1e-6);
        return o;
      },
    };
  },
};
