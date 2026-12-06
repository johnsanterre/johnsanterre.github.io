// Flat maps of a sphere: a small circle on the globe and its image on three flat maps. Mercator keeps a small circle
// round but swells it, the equal-area map keeps its size but squashes it, and the plain grid of degrees does neither.
// No flat map keeps both shape and size everywhere, because that would flatten the sphere without stretching it.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, G = new V3(-1.15, 0, 0.2), RG = 0.85, MS = 0.42, MX = 0.92, DEG = Math.PI / 180, N = 64, SIZES = [6, 12, 18], EDGE = 120 * DEG, LON = 80 * DEG, P0 = [-20 * DEG, 45 * DEG], TWO = 2 * Math.PI;
// Each map draws longitude evenly across, and differs only in the height y it gives to a latitude (on a globe of radius one).
// The maps show the front of the globe, 120° of longitude each way, at MS times the size of a globe of radius one.
export const MAPS = [
  { name: 'Mercator', color: C.pink, zc: 1.2, top: 70 * DEG, y: lat => Math.log(Math.tan(Math.PI / 4 + lat / 2)) },
  { name: 'Plain grid', color: C.blue, zc: -0.295, top: 80 * DEG, y: lat => lat },
  { name: 'Equal-area', color: C.green, zc: -1.48, top: 90 * DEG, y: lat => Math.sin(lat) },
];
// How map m stretches a tiny shape at a latitude. East-west: a degree of longitude is drawn equally wide at every latitude, but on
// the globe it shrinks by cos(lat). North-south: the slope of the map's height rule, taken by a difference.
export function stretch(m, lat) { const e = 1e-5, ew = 1 / Math.cos(lat), ns = (MAPS[m].y(lat + e) - MAPS[m].y(lat - e)) / (2 * e); return { ew, ns, area: ew * ns, shape: ew / ns }; }
// Point number i of n on the circle of angular radius rho round (lon, lat), as [lon, lat].
export function ring(lon, lat, rho, i, n) {
  const a = TWO * i / n, cl = Math.cos(lat), sl = Math.sin(lat), cr = Math.cos(rho), ea = Math.sin(rho) * Math.cos(a), no = Math.sin(rho) * Math.sin(a);
  const x = cl * Math.sin(lon) * cr + Math.cos(lon) * ea - sl * Math.sin(lon) * no, y = -cl * Math.cos(lon) * cr + Math.sin(lon) * ea + sl * Math.cos(lon) * no, z = sl * cr + cl * no;
  return [Math.atan2(x, -y), Math.asin(Math.max(-1, Math.min(1, z)))];
}
const onGlobe = (lon, lat, out, r = RG) => out.set(Math.cos(lat) * Math.sin(lon), -Math.cos(lat) * Math.cos(lon), Math.sin(lat)).multiplyScalar(r).add(G);
const onMap = (m, lon, lat, out) => out.set(MX + MS * lon, 0, MAPS[m].zc + MS * MAPS[m].y(lat));
export default {
  id: 'map-distortion', group: 'Curves and surfaces', title: 'Flat maps of a sphere', blurb: 'One circle on the globe, three flat maps of it.',
  create(k) {
    k.add(new THREE.Mesh(new THREE.SphereGeometry(RG, 36, 24), new THREE.MeshLambertMaterial({ color: C.teal, transparent: true, opacity: 0.25, depthWrite: false }))).position.copy(G);
    const s = { lon: P0[0], lat: P0[1], size: 1, st: [] }, p = new V3(), q = new V3(), grid = [], push = (arr, a, b) => arr.push(a.x, a.y, a.z, b.x, b.y, b.z);
    for (let d = -180; d < 180; d += 30) for (let j = -90; j < 90; j += 5) push(grid, onGlobe(d * DEG, j * DEG, p), onGlobe(d * DEG, (j + 5) * DEG, q));
    for (let d = -60; d <= 60; d += 30) for (let j = -180; j < 180; j += 5) push(grid, onGlobe(j * DEG, d * DEG, p), onGlobe((j + 5) * DEG, d * DEG, q));
    k.add(k.segs(grid, 0xffffff, 0.16));
    MAPS.forEach((mp, m) => { const g = [], t = mp.top, c = [[-EDGE, -t], [EDGE, -t], [EDGE, t], [-EDGE, t]].map(([a, b]) => onMap(m, a, b, new V3()));
      for (let d = -120; d <= 120; d += 30) push(g, onMap(m, d * DEG, -t, p), onMap(m, d * DEG, t, q)); for (let d = -60; d <= 60; d += 30) push(g, onMap(m, -EDGE, d * DEG, p), onMap(m, EDGE, d * DEG, q));
      k.add(k.segs(g, mp.color, 0.3)); k.quad(mp.color, 0.07).set(c[0], c[1], c[2], c[3]); k.label(mp.name, css(mp.color), { size: 0.5, wide: 3, upright: true }).position.copy(c[3]).add(p.set(0.4, 0, 0.1)); });
    const hold = v => { v.sub(G); if (v.lengthSq() < 1e-9) v.set(0, -1, 0); v.normalize(); const top = (68 - SIZES[s.size]) * DEG; s.lat = Math.max(-top, Math.min(top, Math.asin(v.z))); s.lon = Math.max(-LON, Math.min(LON, Math.atan2(v.x, -v.y))); return onGlobe(s.lon, s.lat, v); };
    const h = k.handle(onGlobe(P0[0], P0[1], new V3()), C.yellow, { radius: 0.09, solid: true, constrain: hold }), circ = k.dyn(N + 1, C.yellow, 1, true);
    const img = MAPS.map(mp => k.dyn(N + 1, mp.color, 1, true)), tru = MAPS.map(() => k.dyn(N + 1, C.grey, 0.7, true)), dot = MAPS.map(() => k.ball(C.yellow, 0.02));
    return {
      hint: 'Carry the yellow ball over the front of the globe. Each map redraws its circle; a grey ring is the true size.',
      buttons: [{ label: () => 'Circle size', act: () => { s.size = (s.size + 1) % SIZES.length; hold(h.p); } }],
      s, h, img, dot,
      update() {
        if (!h.held) onGlobe(s.lon, s.lat, h.p); const rho = SIZES[s.size] * DEG; s.st = MAPS.map((mp, m) => stretch(m, s.lat));
        for (let i = 0; i <= N; i++) { const [lo, la] = ring(s.lon, s.lat, rho, i, N), a = TWO * i / N; circ.put(i, onGlobe(lo, la, p, RG * 1.006));
          MAPS.forEach((mp, m) => { img[m].put(i, onMap(m, lo, la, p)); tru[m].put(i, onMap(m, s.lon, s.lat, p).add(q.set(MS * rho * Math.cos(a), 0, MS * rho * Math.sin(a)))); }); }
        circ.flush(); MAPS.forEach((mp, m) => { img[m].flush(); tru[m].flush(); onMap(m, s.lon, s.lat, dot[m].position); }); k.dirty();
      },
      draw(x) {
        x.font = '34px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Circle at latitude ' + fmt(Math.abs(s.lat) / DEG, 1) + '° ' + (s.lat >= 0 ? 'north' : 'south'), 44, 138);
        x.font = '25px ' + SANS; x.fillStyle = '#9aa3b2'; ['East-west', 'North-south', 'Area'].forEach((t, i) => x.fillText(t, 270 + 165 * i, 186));
        MAPS.forEach((mp, m) => { const t = s.st[m] || stretch(m, s.lat), y = 232 + 50 * m; x.font = '36px ' + SERIF; x.fillStyle = css(mp.color); x.fillText(mp.name, 44, y); [t.ew, t.ns, t.area].forEach((v, i) => x.fillText('× ' + fmt(v), 270 + 165 * i, y)); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (Math.abs(s.lat) < 1.5 * DEG ? ['On the equator all three maps draw the circle true.', 'Carry it north or south and each map must choose', 'what to spoil.'] : ['Mercator stretches both ways alike, so a small circle', 'stays round but swells. The equal-area map squashes', 'it by as much as it widens it: true size, wrong shape.', 'The plain grid of degrees keeps neither.']).forEach((t, i) => x.fillText(t, 44, 382 + 36 * i));
        x.fillStyle = '#e8eaee'; ['No flat map keeps both shape and size everywhere.', 'That would lay the globe flat with no stretching,', 'and a sphere\'s curvature does not allow it.'].forEach((t, i) => x.fillText(t, 44, 534 + 36 * i));
      },
      reset() { s.size = 1; s.lon = P0[0]; s.lat = P0[1]; k.dirty(); },
      test(T) {
        const o = {}, r2 = Math.SQRT2; T.step();
        o.at_45_degrees = T.near(s.st[0].ew, r2, 1e-6) && T.near(s.st[0].ns, r2, 1e-6) && T.near(s.st[0].area, 2, 1e-6) && T.near(s.st[1].ns, 1, 1e-6) && T.near(s.st[1].area, r2, 1e-6) && T.near(s.st[2].ns, 1 / r2, 1e-6) && T.near(s.st[2].area, 1, 1e-6);
        // the images themselves: a tiny circle's outline on each map, its area by the shoelace rule against the cap's area on the globe, and its width over its height
        const image = (m, lon, lat, rho, n = 2000) => { let A = 0, x0 = 9, x1 = -9, y0 = 9, y1 = -9, px, py; for (let i = 0; i <= n; i++) { const [lo, la] = ring(lon, lat, rho, i, n), X = lo, Y = MAPS[m].y(la); if (i) A += (px * Y - X * py) / 2; px = X; py = Y; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } return { area: Math.abs(A) / (TWO * (1 - Math.cos(rho))), shape: (x1 - x0) / (y1 - y0) }; };
        let tiny = true, mercatorRound = true, equalArea = true; for (const lat of [-60, -33, 10, 45, 62]) { const la = lat * DEG, sec = 1 / Math.cos(la);
          MAPS.forEach((mp, m) => { const im = image(m, 0.3, la, 0.2 * DEG), st = stretch(m, la); if (!T.near(im.area, st.area, 2e-3 * st.area) || !T.near(im.shape, st.shape, 2e-3 * st.shape)) tiny = false; });
          if (!T.near(stretch(0, la).shape, 1, 1e-6) || !T.near(stretch(0, la).area, sec * sec, 1e-5) || !T.near(MAPS[0].y(la), Math.atanh(Math.sin(la)), 1e-12)) mercatorRound = false;
          for (const rho of [1, 10, 18]) if (!T.near(image(2, -1, la, rho * DEG).area, 1, 1e-5)) equalArea = false; if (!T.near(stretch(2, la).shape, sec * sec, 1e-5) || !T.near(stretch(1, la).shape, sec, 1e-6)) equalArea = false; }
        o.tiny_circle_images_match = tiny; o.mercator_keeps_shape_not_size = mercatorRound && image(0, 0, 60 * DEG, 0.2 * DEG).area > 3.9; o.equal_area_keeps_size_not_shape = equalArea && image(2, 0, 60 * DEG, 0.2 * DEG).shape > 3.9;
        o.no_map_keeps_both = [0, 1, 2].every(m => Math.abs(s.st[m].area - 1) > 0.2 || Math.abs(s.st[m].shape - 1) > 0.2);
        T.dragTo(h, G.clone().add(new V3(0, -3, 0))); T.step(); o.true_on_the_equator = T.near(s.lat, 0, 1e-12) && [0, 1, 2].every(m => T.near(s.st[m].ew, 1, 1e-6) && T.near(s.st[m].ns, 1, 1e-6)) && T.near(h.p.distanceTo(G), RG, 1e-9);
        T.dragTo(h, G.clone().add(new V3(0.5, -0.2, 3))); T.step(); const la = s.lat; o.kept_off_the_poles = T.near(la, 56 * DEG, 1e-9) && T.near(h.p.distanceTo(G), RG, 1e-9) && T.near(dot[0].position.z, MAPS[0].zc + MS * Math.atanh(Math.sin(la)), 1e-9) && T.near(dot[2].position.z, MAPS[2].zc + MS * Math.sin(la), 1e-9);
        // the drawn outline on the equal-area map encloses the cap's area at the map's scale (a 64-sided outline falls short of its curve by 0.16%)
        const shoelace = d => { let A = 0; for (let i = 0; i < N; i++) A += (d.arr[i * 3] * d.arr[i * 3 + 5] - d.arr[i * 3 + 3] * d.arr[i * 3 + 2]) / 2; return Math.abs(A); }, cap = MS * MS * TWO * (1 - Math.cos(SIZES[1] * DEG)) * N / TWO * Math.sin(TWO / N);
        o.drawn_outline_area = T.near(shoelace(img[2]) / cap, 1, 2e-3) && shoelace(img[0]) / cap > 0.9 / Math.cos(la) ** 2;
        T.press(0); T.step(); o.circle_size_button = s.size === 2 && T.near(s.lat, 50 * DEG, 1e-9); T.press(0); o.size_cycles = s.size === 0;
        return o;
      },
    };
  },
};
