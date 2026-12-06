// Flux through a surface: a flat patch in a steady wind that blows toward +x, faster higher up. The flux is the
// wind speed at the patch, times its area, times the cosine of its tilt. The blue shadow on the far wall is the
// patch as the wind sees it.
import { THREE, C, css, fmt, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ARM = 0.8, AREAS = [1, 1.5, 0.5], NS = 220, WALL = 1.98, START = [-0.3, 0, 0.2], N0 = new V3(0.72, -0.35, 0.6).normalize();
// The wind: straight along x, with a speed that grows with height.
export const speed = z => 1 + 0.4 * z;
export const field = (p, o) => o.set(speed(p.z), 0, 0);
// The four corners of a square patch with centre c, unit normal n and the given area.
export function corners(c, n, area, out) {
  const h = Math.sqrt(area) / 2, u = out[4].crossVectors(n, Math.abs(n.z) < 0.95 ? out[5].set(0, 0, 1) : out[5].set(0, 1, 0)).normalize(), v = out[5].crossVectors(n, u);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => out[i].copy(c).addScaledVector(u, a * h).addScaledVector(v, b * h)); return out;
}
// The flux of the wind through the patch. The speed changes evenly with height, so its value at the centre is its average over the patch.
export const flux = (c, n, area) => speed(c.z) * n.x * area;
export default {
  id: 'surface-flux', group: 'Vector calculus', title: 'Flux through a surface', blurb: 'Tilt a patch in the wind and see what crosses it.',
  create(k) {
    k.refGrid(2);
    const s = { size: 0, area: AREAS[0], speed: 0, cos: 0, tilt: 0, flux: 0, shadow: 0 }, n = N0.clone(), v = new V3(), w = new V3(), Q = [0, 1, 2, 3, 4, 5].map(() => new V3()), S = [0, 1, 2, 3].map(() => new V3());
    const r = rng(7), px = Array.from({ length: NS }, () => [4 * r() - 2, 3.6 * r() - 1.8, 3.6 * r() - 1.8]), streaks = k.dyn(2 * NS, C.blue, 0.55);
    const centre = k.handle(new V3(...START), C.yellow, { radius: 0.11, constrain: p => clampBox(p, 1.1) });
    const tipH = k.handle(centre.p.clone().addScaledVector(n, ARM), C.pink, { radius: 0.1, constrain: p => { p.sub(centre.p); if (p.lengthSq() < 1e-8) p.copy(n); return p.setLength(ARM).add(centre.p); } });
    const patch = k.quad(C.yellow, 0.45), shadow = k.quad(C.blue, 0.4), tube = k.dyn(8, C.blue, 0.45), normal = k.arrow(C.pink, { shaft: 0.03, head: 0.2, headR: 0.08 }), wind = k.arrow(C.blue, { shaft: 0.03, head: 0.2, headR: 0.08 });
    return {
      hint: 'Carry the patch with the yellow ball. Swing the pink ball to tilt it. The streaks are the wind.',
      buttons: [{ label: () => 'Area ' + AREAS[(s.size + 1) % AREAS.length], act: () => { s.size = (s.size + 1) % AREAS.length; } }],
      s, centre, tipH, n, Q, S,
      update(dt, t) {
        if (tipH.held) n.copy(tipH.p).sub(centre.p).normalize(); tipH.p.copy(centre.p).addScaledVector(n, ARM);
        const c = centre.p; s.area = AREAS[s.size]; s.speed = speed(c.z); s.cos = n.x; s.tilt = Math.acos(Math.max(-1, Math.min(1, n.x))) * 180 / Math.PI; s.flux = flux(c, n, s.area);
        corners(c, n, s.area, Q); patch.set(Q[0], Q[1], Q[2], Q[3]); for (let i = 0; i < 4; i++) { S[i].set(WALL, Q[i].y, Q[i].z); tube.put(2 * i, Q[i]); tube.put(2 * i + 1, S[i]); } tube.flush(); shadow.set(S[0], S[1], S[2], S[3]);
        // the shadow's area, measured from its own corners
        s.shadow = Math.abs((S[2].y - S[0].y) * (S[3].z - S[1].z) - (S[3].y - S[1].y) * (S[2].z - S[0].z)) / 2;
        normal.set(c, tipH.p); wind.set(c, v.set(c.x + 0.55 * s.speed, c.y, c.z));
        px.forEach((p, i) => { p[0] += speed(p[2]) * dt * 0.6; if (p[0] > 2) p[0] -= 4; const L = 0.16 * speed(p[2]); streaks.put(2 * i, v.set(p[0], p[1], p[2])); streaks.put(2 * i + 1, w.set(Math.max(-2, p[0] - L), p[1], p[2])); }); streaks.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 600, y); };
        row('Wind speed at the patch', fmt(s.speed), 146, css(C.blue)); row('Area of the patch', fmt(s.area), 198, css(C.yellow)); row('Tilt away from the wind', Math.round(s.tilt) + '°', 250, css(C.pink));
        row('Cosine of the tilt', fmt(s.cos), 302, css(C.pink)); row('Flux = speed × area × cosine', fmt(s.flux), 354);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = s.tilt < 5 ? ['Face on to the wind: the shadow is as large as the', 'patch, and the flux is as large as it can be here.']
          : Math.abs(s.cos) < 0.05 ? ['Edge on: the wind slides along the patch, the', 'shadow is a line, and nothing crosses.']
          : s.cos < 0 ? ['The wind now crosses against the pink arrow, so', 'the flux counts as negative.'] : ['Tilting the patch shrinks its shadow, and the flux', 'shrinks with it. Lift the patch for faster wind.'];
        ['The flux is how much wind crosses the patch each', 'second. The blue shadow on the far wall is the patch', 'as the wind sees it. Its area, ' + fmt(s.shadow) + ', is the area of the', 'patch times the size of the cosine.'].concat(msg).forEach((l, i) => x.fillText(l, 44, 412 + 36 * i + (i > 3 ? 10 : 0)));
      },
      reset() { s.size = 0; centre.p.set(...START); n.copy(N0); tipH.p.copy(centre.p).addScaledVector(n, ARM); k.dirty(); },
      test(T) {
        const o = {}, f = new V3();
        // the flux by adding the wind's push through 400 small tiles of the patch, with no use of its centre
        const tiles = () => { const a = Q[0], eu = Q[1].clone().sub(Q[0]), ev = Q[3].clone().sub(Q[0]); let sum = 0; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) sum += field(a.clone().addScaledVector(eu, (i + 0.5) / 20).addScaledVector(ev, (j + 0.5) / 20), f).dot(n) * s.area / 400; return sum; };
        o.flux_matches_tiles = T.near(s.flux, tiles(), 1e-9) && s.flux > 0.3 && T.near(Q[1].distanceTo(Q[0]) * Q[3].distanceTo(Q[0]), s.area, 1e-9) && Math.abs(Q[1].clone().sub(Q[0]).dot(n)) < 1e-9;
        o.shadow_is_area_times_cosine = T.near(s.shadow, s.area * Math.abs(s.cos), 1e-9) && T.near(s.flux, s.speed * s.area * Math.cos(s.tilt * Math.PI / 180), 1e-9);
        T.dragTo(tipH, centre.p.clone().add(new V3(3, 0, 0))); T.step(); const face = s.flux; o.face_on_is_speed_times_area = T.near(face, speed(START[2]) * AREAS[0], 1e-9) && T.near(s.tilt, 0, 1e-6) && T.near(s.shadow, s.area, 1e-9);
        T.dragTo(centre, new V3(-0.3, 0.9, 1)); T.step(); o.higher_is_faster = T.near(s.flux, face + 0.4 * (1 - START[2]) * AREAS[0], 1e-9) && T.near(tipH.p.distanceTo(centre.p), ARM, 1e-9) && T.near(s.flux, tiles(), 1e-9);
        const high = s.flux; T.dragTo(centre, new V3(0.8, -1, 1)); T.step(); o.sideways_changes_nothing = T.near(s.flux, high, 1e-12);
        T.press(0); o.more_area_more_flux = T.near(s.flux, AREAS[1] * high, 1e-9) && T.near(s.shadow, AREAS[1], 1e-9) && T.near(s.flux, tiles(), 1e-9);
        T.dragTo(tipH, centre.p.clone().add(new V3(0, 0, 2))); T.step(); o.edge_on_is_zero = T.near(s.flux, 0, 1e-12) && T.near(s.shadow, 0, 1e-9) && T.near(s.tilt, 90, 1e-6);
        T.dragTo(tipH, centre.p.clone().add(new V3(-2, 0, 0))); T.step(); o.backwards_is_negative = T.near(s.flux, -AREAS[1] * high, 1e-9) && T.near(s.tilt, 180, 1e-6) && T.near(s.shadow, AREAS[1], 1e-9);
        T.dragTo(centre, new V3(9, 9, 9)); T.step(); o.kept_in_box = T.near(centre.p.x, 1.1) && T.near(centre.p.z, 1.1);
        return o;
      },
    };
  },
};
