// Kernel trick: red points inside a ring of blue cannot be split by a straight line on the floor. Lifting every
// point to the height x² + y² puts red low and blue high, and a flat plane then splits them; seen from above, the
// plane meets the bowl in a circle.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NR = 8, NB = 12, LIFT = 0.45, PX = 2.45;
export const height = (x, y, s) => s * LIFT * (x * x + y * y);
function points() {
  const r = rng(177), out = [];
  for (let i = 0; i < NR; i++) { const a = r() * Math.PI * 2, d = 0.25 + r() * 0.55; out.push({ red: true, x: d * Math.cos(a), y: d * Math.sin(a) }); }
  for (let i = 0; i < NB; i++) { const a = (i + r() * 0.6) / NB * Math.PI * 2, d = 1.45 + r() * 0.4; out.push({ red: false, x: d * Math.cos(a), y: d * Math.sin(a) }); }
  return out;
}
export default {
  id: 'kernel-lift', group: 'ML: models', title: 'Kernel trick', blurb: 'Lift the points and a flat plane splits them.',
  create(k) {
    k.refGrid(2);
    const s = { lift: 0, target: 0, h: 0.8, correct: 0 }, P = points();
    const hs = P.map(q => { const h = k.handle(new V3(q.x, q.y, 0), q.red ? C.red : C.blue, { radius: 0.1, solid: true, constrain: v => { v.x = Math.max(-2, Math.min(2, v.x)); v.y = Math.max(-2, Math.min(2, v.y)); v.z = height(v.x, v.y, s.lift); return v; } }); h.red = q.red; return h; });
    const rail = k.rail(new V3(PX, 0, 0), new V3(PX, 0, 2.2)), hp = k.handle(new V3(PX, 0, s.h), C.yellow, { radius: 0.13, constrain: rail.constrain });
    const bowl = k.liveSurface({ n: 30, opacity: 0.22 }), plane = k.quad(C.yellow, 0.18), circle = k.dyn(128, C.yellow, 0.95), stems = k.dyn(2 * (NR + NB), 0xffffff, 0.3);
    const lo = new THREE.Color(0x173a5e), hi = new THREE.Color(0x3aa7c4);
    return {
      hint: 'Press Lift, then slide the yellow ball up its post to raise or lower the plane.',
      buttons: [{ label: () => s.target ? 'Flatten' : 'Lift', act: () => { s.target = s.target ? 0 : 1; } }],
      s, hs, hp,
      update(dt) {
        const was = s.lift; s.lift += Math.sign(s.target - s.lift) * Math.min(Math.abs(s.target - s.lift), dt * 0.8);
        hs.forEach(h => { if (!h.held) h.p.z = height(h.p.x, h.p.y, s.lift); });
        s.h = hp.p.z; bowl.mesh.visible = s.lift > 0.01; if (s.lift !== was || !bowl.drawn) { bowl.set((x, y) => Math.min(2.4, height(x, y, s.lift)), (x, y, z, c) => c.lerpColors(lo, hi, Math.min(1, z / 2.4))); bowl.drawn = true; }
        plane.set(new V3(-2, -2, s.h), new V3(2, -2, s.h), new V3(2, 2, s.h), new V3(-2, 2, s.h));
        const rad = s.lift > 0.01 ? Math.sqrt(s.h / (LIFT * s.lift)) : 0;
        if (rad > 0 && rad < 2.83) { for (let i = 0; i < 64; i++) { const a0 = i / 64 * Math.PI * 2, a1 = (i + 1) / 64 * Math.PI * 2; circle.put(2 * i, new V3(rad * Math.cos(a0), rad * Math.sin(a0), 0.01)); circle.put(2 * i + 1, new V3(rad * Math.cos(a1), rad * Math.sin(a1), 0.01)); } circle.flush(128); } else circle.flush(0);
        s.correct = 0; hs.forEach((h, i) => { stems.put(2 * i, new V3(h.p.x, h.p.y, 0)); stems.put(2 * i + 1, h.p); if ((h.p.z < s.h) === h.red) s.correct++; }); stems.flush(2 * hs.length);
        s.radius = rad; k.dirty();
      },
      draw(x) {
        const all = s.correct === NR + NB;
        x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Lift  z = ' + fmt(s.lift * LIFT) + ' (x² + y²)', 44, 140); x.fillText('Plane height  ' + fmt(s.h), 44, 196);
        x.font = '52px ' + SERIF; x.fillStyle = all ? '#83c167' : '#e8eaee'; x.fillText(s.correct + ' of ' + (NR + NB) + ' separated', 44, 280);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = s.lift < 0.01 ? ['On the flat floor, no straight line can put the red', 'points on one side and the blue on the other.']
          : ['The plane is flat in 3D. On the floor it becomes the', 'yellow circle of radius ' + fmt(s.radius) + ', a curved boundary.', 'A kernel lets a straight-line method draw curves.'];
        t.forEach((l, i) => x.fillText(l, 44, 370 + 40 * i));
      },
      reset() { s.lift = 0; s.target = 0; hp.p.set(PX, 0, 0.8); P.forEach((q, i) => hs[i].p.set(q.x, q.y, 0)); bowl.drawn = false; k.dirty(); },
      test(T) {
        const o = {}; T.step(); o.flat_fails = s.correct === NR;
        T.press(0); T.step(90); o.lifted = s.lift === 1 && T.near(hs[0].p.z, height(hs[0].p.x, hs[0].p.y, 1));
        T.dragTo(hp, new V3(PX, 0.5, 0.7)); T.step(); o.plane_separates = s.correct === NR + NB && T.near(s.radius, Math.sqrt(0.7 / LIFT));
        T.dragTo(hp, new V3(PX, 0, 5)); T.step(); o.too_high = s.correct === NR && T.near(s.h, 2.2);
        return o;
      },
    };
  },
};
