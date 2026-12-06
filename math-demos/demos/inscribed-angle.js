// Inscribed angle: an angle with its tip P on a circle, standing on the arc from A to B, is half the angle at the
// centre on the same arc, wherever P is moved along the rest of the circle. On a diameter it is a right angle.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.6, ZC = 0.3, DEG = Math.PI / 180, TWO = 2 * Math.PI, START = [100, 215, 325], mod = a => ((a % TWO) + TWO) % TWO;
// Both angles from the three places on the circle, each given as an angle round the centre. The centre's angle is
// the size of the arc from A to B that does not hold P; the tip's angle is measured between the two chords.
export function angles(tp, ta, tb) {
  const span = mod(tb - ta), central = mod(tp - ta) < span ? TWO - span : span, pt = t => [Math.cos(t), Math.sin(t)], [px, py] = pt(tp), [ax, ay] = pt(ta), [bx, by] = pt(tb);
  const ux = ax - px, uy = ay - py, vx = bx - px, vy = by - py;
  return { central, inscribed: Math.atan2(Math.abs(ux * vy - uy * vx), ux * vx + uy * vy), defined: Math.hypot(ux, uy) > 0.03 && Math.hypot(vx, vy) > 0.03 };
}
export default {
  id: 'inscribed-angle', group: 'Geometry', title: 'Inscribed angle', blurb: 'The angle at the rim is half the angle at the centre.',
  create(k) {
    const at = (t, out, r = R) => out.set(r * Math.cos(t), 0, ZC + r * Math.sin(t)), ang = p => Math.atan2(p.z - ZC, p.x), O = new V3(0, 0, ZC), v = new V3(), ring = [];
    for (let i = 0; i < 96; i++) for (const j of [i, i + 1]) ring.push(...at(j * TWO / 96, v).toArray()); k.add(k.segs(ring, 0xffffff, 0.6)); k.ball(C.pink, 0.05).position.copy(O);
    const s = { central: 0, inscribed: 0, defined: true, thales: false };
    let hs;
    // A and B click to opposite ends of a diameter when they come within 2.5° of it
    const end = other => w => { let t = ang(w); if (hs) { const opp = ang(hs[other].p) + Math.PI; if (Math.abs(mod(t - opp + Math.PI) - Math.PI) < 2.5 * DEG) t = opp; } return at(t, w); };
    hs = [k.handle(at(START[0] * DEG, new V3()), C.yellow, { constrain: w => at(ang(w), w) }), k.handle(at(START[1] * DEG, new V3()), C.blue, { radius: 0.12, constrain: end(2) }), k.handle(at(START[2] * DEG, new V3()), C.blue, { radius: 0.12, constrain: end(1) })];
    const [hp, ha, hb] = hs, chords = k.dyn(4, C.yellow), radii = k.dyn(4, C.pink), spoke = k.dyn(2, 0xffffff, 0.3), arc = k.dyn(97, C.pink, 1, true), mp = k.dyn(25, C.yellow, 1, true), mo = k.dyn(49, C.pink, 1, true);
    const labs = ['P', 'A', 'B'].map((t, i) => k.label(t, css(i ? C.blue : C.yellow), { size: 0.8 })); const lo = k.label('O', css(C.pink), { size: 0.7 });
    return {
      hint: 'Slide the yellow tip P round the circle. The blue balls A and B set the arc the angles stand on.',
      buttons: [{ label: () => 'Diameter', act: () => at(ang(ha.p) + Math.PI, hb.p) }],
      s, hs,
      update() {
        const tp = ang(hp.p), ta = ang(ha.p), tb = ang(hb.p); Object.assign(s, angles(tp, ta, tb)); s.thales = Math.abs(s.central - Math.PI) < 1e-9;
        chords.put(0, hp.p); chords.put(1, ha.p); chords.put(2, hp.p); chords.put(3, hb.p); chords.flush(); radii.put(0, O); radii.put(1, ha.p); radii.put(2, O); radii.put(3, hb.p); radii.flush(); spoke.put(0, O); spoke.put(1, hp.p); spoke.flush();
        // the arc both angles stand on runs from t0 through an angle of s.central, on the side away from P
        const t0 = mod(tp - ta) < mod(tb - ta) ? tb : ta;
        for (let i = 0; i < 97; i++) arc.put(i, at(t0 + s.central * i / 96, v, R + 0.05)); arc.flush(); for (let i = 0; i < 49; i++) mo.put(i, at(t0 + s.central * i / 48, v, 0.3)); mo.flush();
        const da = Math.atan2(ha.p.z - hp.p.z, ha.p.x - hp.p.x), db = Math.atan2(hb.p.z - hp.p.z, hb.p.x - hp.p.x), sw = mod(db - da) > Math.PI ? mod(db - da) - TWO : mod(db - da);
        for (let i = 0; i < 25; i++) { const t = da + sw * i / 24; mp.put(i, v.set(hp.p.x + 0.36 * Math.cos(t), 0, hp.p.z + 0.36 * Math.sin(t))); } mp.flush(); mp.obj.visible = s.defined;
        labs.forEach((l, i) => at(ang(hs[i].p), l.position, R + 0.32)); at(t0 + s.central / 2 + Math.PI, lo.position, 0.3); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Angle at the tip P', s.defined ? fmt(s.inscribed / DEG, 1) + '°' : 'none', 160, css(C.yellow)); row('Angle at the centre O', fmt(s.central / DEG, 1) + '°', 222, css(C.pink)); row('Centre ÷ tip', s.defined ? fmt(s.central / s.inscribed, 3) : 'none', 284, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (!s.defined ? ['P is on top of A or B, so there is no angle at P to', 'measure. Slide P off it.']
          : s.thales ? ['A and B are at the two ends of a diameter. The angle', 'at the centre is a straight 180°, so the angle at P is', 'a right angle wherever P is (the theorem of Thales).']
          : ['Both angles stand on the pink arc from A to B. Slide P', 'anywhere along the rest of the circle: its angle does', 'not change, and it is half the angle at the centre.'])
          .concat(['', 'Why: OP, OA and OB are all radii, so the faint line', 'OP cuts the picture into two triangles with equal sides.']).forEach((l, i) => x.fillText(l, 44, 366 + 38 * i));
      },
      reset() { hs.forEach((h, i) => at(START[i] * DEG, h.p)); k.dirty(); },
      test(T) {
        const o = {}, d = (a, b) => a.p.distanceTo(b.p);
        // Independent: the tip's angle by the law of cosines on the three chord lengths, and the centre's angle from
        // the chord AB alone (2 asin(AB / 2R) is the smaller arc; the larger arc is the full turn less that).
        const tip = () => Math.acos((d(hp, ha) ** 2 + d(hp, hb) ** 2 - d(ha, hb) ** 2) / (2 * d(hp, ha) * d(hp, hb))), small = () => 2 * Math.asin(d(ha, hb) / (2 * R));
        T.step(); o.half_at_start = T.near(s.central, 110 * DEG, 1e-9) && T.near(s.inscribed, 55 * DEG, 1e-9) && T.near(tip(), s.inscribed, 1e-9) && T.near(small(), s.central, 1e-9);
        let same = true; for (const t of [20, 60, 140, 190, 350]) { T.dragTo(hp, at(t * DEG, new V3(), 2.4).add(new V3(0, 0.5, 0))); T.step(); if (!T.near(s.inscribed, 55 * DEG, 1e-9) || !T.near(tip(), 55 * DEG, 1e-9)) same = false; }
        o.tip_angle_does_not_change = same; o.tip_stays_on_circle = T.near(hp.p.distanceTo(O), R, 1e-9) && T.near(hp.p.y, 0);
        T.dragTo(hp, at(270 * DEG, new V3())); T.step(); o.other_arc = T.near(s.central, 250 * DEG, 1e-9) && T.near(s.inscribed, 125 * DEG, 1e-9) && T.near(tip(), 125 * DEG, 1e-9) && T.near(TWO - small(), s.central, 1e-9);
        T.dragTo(hp, at(100 * DEG, new V3())); T.dragTo(hb, at(275 * DEG, new V3())); T.step(); o.sixty_gives_thirty = T.near(s.central, 60 * DEG, 1e-9) && T.near(s.inscribed, 30 * DEG, 1e-9);
        T.press(0); T.step(); o.thales = s.thales && T.near(s.inscribed, Math.PI / 2, 1e-9) && T.near(tip(), Math.PI / 2, 1e-9) && T.near(d(ha, hb), 2 * R, 1e-9);
        T.dragTo(hb, at(120 * DEG, new V3())); T.dragTo(hb, at(36.5 * DEG, new V3())); T.step(); o.clicks_to_diameter = s.thales && T.near(mod(ang(hb.p) - ang(ha.p)), Math.PI, 1e-9);
        T.dragTo(hp, ha.p.clone()); T.step(); o.tip_on_a_is_flagged = !s.defined;
        return o;
      },
    };
  },
};
