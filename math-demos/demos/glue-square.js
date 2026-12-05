// Gluing a sheet into a torus: roll it until one pair of opposite edges meets (a tube), then bend the tube
// until the other pair meets. Stretching is allowed; tearing is not.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LU = 4, LV = 1.8, TWO = 2 * Math.PI, REST = 0.1;
// The first tenth of the rail leaves the sheet flat, so the ball starts a little way in from the rail's end.
const onRail = t => REST + (1 - REST) * t, offRail = u => Math.max(0, (u - REST) / (1 - REST));
export default {
  id: 'glue-square', group: 'Topology', title: 'Gluing a sheet into a torus', blurb: 'Roll a sheet into a tube, then bend the tube into a ring.',
  create(k) {
    const s = { t: 0, a: 0, b: 0, pink: LV, green: LU, play: false, built: -1 };
    // Where the point (u, v) of the sheet sits once the sheet is rolled by a and the tube bent by b (each 0 to 1).
    const P = (u, v, out) => {
      const a = Math.max(s.a, 1e-4), b = Math.max(s.b, 1e-4), al = TWO * a * (v - 0.5), rho = LV / (TWO * a), be = TWO * b * (u - 0.5), Rb = LU / (TWO * b);
      const y1 = rho * Math.sin(al), z1 = rho * (1 - Math.cos(al)) - s.a * LV / TWO, sc = 1 + 1.1 * s.b ** 3;   // the ring is enlarged late, so the half-bent tube stays clear of the panel
      return out.set(sc * (Rb + y1) * Math.sin(be), sc * ((Rb + y1) * Math.cos(be) - Rb + s.b * LU / TWO), sc * z1);
    };
    const sheet = k.param(64, 24, C.blue, { opacity: 0.7, everyU: 8, everyV: 6 });
    const pinkA = k.dyn(65, C.pink, 1, true), pinkB = k.dyn(65, C.pink, 1, true), greenA = k.dyn(25, C.green, 1, true), greenB = k.dyn(25, C.green, 1, true);
    const rail = k.rail(new V3(-1.8, -2.7, 0), new V3(1.8, -2.7, 0)), h = k.handle(rail.at(REST), C.white, { constrain: rail.constrain }), p = new V3(), q = new V3();
    return {
      hint: 'Slide the white ball along its rail. The first half rolls the sheet; the second half bends the tube.',
      buttons: [{ label: () => s.play ? 'Pause' : 'Play', act: () => { s.play = !s.play; if (s.play && rail.t(h.p) > 0.999) h.p.copy(rail.at(REST)); } }],
      s, P,
      update(dt) {
        if (s.play && !h.held) { const t = Math.min(1, rail.t(h.p) + dt / 7); h.p.copy(rail.at(t)); if (t >= 1) s.play = false; k.dirty(); }
        s.t = offRail(rail.t(h.p)); s.a = Math.min(1, 2 * s.t); s.b = Math.max(0, 2 * s.t - 1);
        s.pink = P(0.5, 0, p).distanceTo(P(0.5, 1, q)); s.green = P(0, 0.5, p).distanceTo(P(1, 0.5, q));
        if (s.built === s.t) return; s.built = s.t; sheet.set(P);
        for (let i = 0; i <= 64; i++) { pinkA.put(i, P(i / 64, 0, p)); pinkB.put(i, P(i / 64, 1, p)); } for (let i = 0; i <= 24; i++) { greenA.put(i, P(0, i / 24, p)); greenB.put(i, P(1, i / 24, p)); }
        pinkA.flush(); pinkB.flush(); greenA.flush(); greenB.flush();
      },
      draw(x) {
        const stage = s.t < 0.005 ? 'A flat sheet with four edges.' : s.a < 0.995 ? 'Rolling: the two pink edges approach each other.' : s.b < 0.005 ? 'A tube: the pink edges are glued into one seam.' : s.b < 0.995 ? 'Bending: the two green edges approach each other.' : 'A torus: both pairs of edges are glued.';
        x.font = '34px ' + SANS; x.fillStyle = css(C.yellow); x.fillText(stage, 44, 150);
        const row = (label, text, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); };
        row('Gap between pink edges', fmt(s.pink), 240, css(C.pink)); row('Gap between green edges', fmt(s.green), 298, css(C.green)); row('Edges left over', s.a < 0.995 ? '4' : s.b < 0.995 ? '2' : '0', 356, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText('On the torus the pink seam runs round the long way', 44, 440); x.fillText('and the green seam round the short way.', 44, 478);
        x.fillText('Cut along both seams and the torus opens back into', 44, 530); x.fillText('the flat sheet, so the sheet with its gluing rule', 44, 568); x.fillText('already is the torus.', 44, 606);
      },
      reset() { s.play = false; h.p.copy(rail.at(REST)); k.dirty(); },
      test(T) {
        const o = {}, a = new V3(), b = new V3(); T.step(); o.flat = T.near(s.pink, LV) && T.near(s.green, LU, 0.01) && T.near(P(0.25, 0.25, a).z, 0, 1e-3) && T.near(a.x, -1, 0.01);
        T.dragTo(h, rail.at(onRail(0.5))); T.step(); o.tube = T.near(s.a, 1) && T.near(s.b, 0) && s.pink < 1e-6 && T.near(s.green, LU, 0.01) && T.near(P(0.3, 0.5, a).distanceTo(P(0.3, 0, b)), LV / Math.PI, 1e-3);
        T.dragTo(h, rail.at(onRail(1))); T.step(); const Rm = 2.1 * LU / TWO, rm = 2.1 * LV / TWO; P(0.5, 0.5, a); P(0, 0.5, b);
        o.torus = s.pink < 1e-6 && s.green < 1e-6 && T.near(a.y, Rm, 1e-3) && T.near(a.z, -rm, 1e-3) && T.near(b.y, -Rm, 1e-3) && T.near(Math.hypot(P(0.2, 0.3, a).x, a.y) - Rm, rm * Math.sin(TWO * (0.3 - 0.5)), 1e-3) && T.near(a.z, -rm * Math.cos(TWO * (0.3 - 0.5)), 1e-3);
        T.dragTo(h, rail.at(onRail(0.75))); T.step(); o.half_bent = s.pink < 1e-6 && s.green > 0.5 && s.green < LU;
        T.press(0); T.step(40); o.plays = s.t > 0.75; T.dragTo(h, rail.at(0)); T.step(); o.rail_end_is_flat = s.t === 0 && T.near(s.pink, LV);
        return o;
      },
    };
  },
};
