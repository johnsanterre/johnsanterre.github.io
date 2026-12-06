// Ellipse: two pins (the foci) and a string of fixed length pulled tight by a pencil. The two distances from the
// pencil to the pins always add up to the string, and a ray from one pin bounces off the curve through the other,
// because the two halves of the string meet the tangent at equal angles.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = 1.6, ZC = 0.4, CMAX = 0.95 * A, C0 = 1.1, T0 = 65 * Math.PI / 180, DEG = Math.PI / 180, N = 129, RAYS = 12;
export const semiMinor = c => Math.sqrt(A * A - c * c);
// The point of the ellipse at parameter t, as [x, z] measured from the centre, and the direction of the tangent there.
export const point = (c, t) => [A * Math.cos(t), semiMinor(c) * Math.sin(t)];
export const tangent = (c, t) => { const x = -A * Math.sin(t), z = semiMinor(c) * Math.cos(t), l = Math.hypot(x, z); return [x / l, z / l]; };
export default {
  id: 'ellipse-foci', group: 'Geometry', title: 'Ellipse: pins and string', blurb: 'Two pins, one string, and a ray that finds the other pin.',
  create(k) {
    const s = { c: C0, x1: -C0, t: T0, d1: 0, d2: 0, a1: 0, a2: 0, rays: false }, v = new V3(), w = new V3();
    const put = (t, out) => { const [x, z] = point(s.c, t); return out.set(x, 0, ZC + z); };
    const hp = k.handle(put(T0, new V3()), C.yellow, { constrain: p => { s.t = Math.atan2((p.z - ZC) / semiMinor(s.c), p.x / A); return put(s.t, p); } });
    const pin = p => p.set(Math.max(-CMAX, Math.min(CMAX, p.x)), 0, ZC);
    const f1 = k.handle(new V3(-C0, 0, ZC), C.blue, { radius: 0.11, constrain: pin }), f2 = k.handle(new V3(C0, 0, ZC), C.green, { radius: 0.11, constrain: pin });
    const curve = k.dyn(N, 0xffffff, 1, true), s1 = k.dyn(2, C.blue), s2 = k.dyn(2, C.green), tan = k.dyn(2, C.pink), fan1 = k.dyn(2 * RAYS, C.blue, 0.45), fan2 = k.dyn(2 * RAYS, C.green, 0.45), m1 = k.dyn(13, C.pink, 1, true), m2 = k.dyn(13, C.pink, 1, true);
    const l1 = k.label('F₁', css(C.blue), { size: 0.75 }), l2 = k.label('F₂', css(C.green), { size: 0.75 });
    const mark = (m, F, tx, tz) => { if ((F.x - hp.p.x) * tx + (F.z - hp.p.z) * tz < 0) { tx = -tx; tz = -tz; } const a0 = Math.atan2(tz, tx), a1 = Math.atan2(F.z - hp.p.z, F.x - hp.p.x); let sw = a1 - a0; while (sw > Math.PI) sw -= 2 * Math.PI; while (sw < -Math.PI) sw += 2 * Math.PI; for (let i = 0; i < 13; i++) { const a = a0 + sw * i / 12; m.put(i, v.set(hp.p.x + 0.3 * Math.cos(a), 0, hp.p.z + 0.3 * Math.sin(a))); } m.flush(); };
    return {
      hint: 'Slide the yellow pencil round the curve. Slide a blue or green pin to change the ellipse.',
      buttons: [{ label: () => s.rays ? 'Hide rays' : 'More rays', act: () => { s.rays = !s.rays; } }],
      s, hp, f1, f2, curve, fan1,
      update() {
        // the pin that is held sets where F₁ is, and the other pin mirrors it; within 0.04 of the centre they click together
        let x1 = f1.held ? f1.p.x : f2.held ? -f2.p.x : s.x1; if (Math.abs(x1) < 0.04) x1 = 0; s.x1 = x1; const c = s.c = Math.abs(x1); if (!f1.held) f1.p.set(x1, 0, ZC); if (!f2.held) f2.p.set(-x1, 0, ZC);
        if (!hp.held) put(s.t, hp.p);
        for (let i = 0; i < N; i++) curve.put(i, put(2 * Math.PI * i / (N - 1), v)); curve.flush();
        v.set(x1, 0, ZC); w.set(-x1, 0, ZC); s.d1 = hp.p.distanceTo(v); s.d2 = hp.p.distanceTo(w); s1.put(0, v); s1.put(1, hp.p); s1.flush(); s2.put(0, w); s2.put(1, hp.p); s2.flush();
        // the angle each half of the string makes with the tangent line, measured on its own side
        const [tx, tz] = tangent(c, s.t), acute = F => { const dx = (F.x - hp.p.x), dz = (F.z - hp.p.z); return Math.acos(Math.min(1, Math.abs(dx * tx + dz * tz) / Math.hypot(dx, dz))); };
        s.a1 = acute(v); s.a2 = acute(w); mark(m1, v, tx, tz); mark(m2, w, tx, tz);
        tan.put(0, v.set(hp.p.x - 0.8 * tx, 0, hp.p.z - 0.8 * tz)); tan.put(1, v.set(hp.p.x + 0.8 * tx, 0, hp.p.z + 0.8 * tz)); tan.flush();
        fan1.obj.visible = fan2.obj.visible = s.rays; if (s.rays) { for (let i = 0; i < RAYS; i++) { put(2 * Math.PI * (i + 0.5) / RAYS, w); fan1.put(2 * i, v.set(x1, 0, ZC)); fan1.put(2 * i + 1, w); fan2.put(2 * i, w); fan2.put(2 * i + 1, v.set(-x1, 0, ZC)); } fan1.flush(); fan2.flush(); }
        l1.position.set(x1 - 0.2, 0, ZC - 0.3); l2.position.set(-x1 + 0.2, 0, ZC - 0.3); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        row('Pencil to pin F₁', fmt(s.d1), 150, css(C.blue)); row('Pencil to pin F₂', fmt(s.d2), 202, css(C.green)); row('Sum (the string)', fmt(s.d1 + s.d2), 254, '#e8eaee');
        row('Angles to the tangent', fmt(s.a1 / DEG, 1) + '°, ' + fmt(s.a2 / DEG, 1) + '°', 318, css(C.pink)); x.fillStyle = '#e8eaee'; x.fillText('Eccentricity', 44, 370); x.fillText(fmt(s.c / A), 470, 370);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.c === 0 ? ['The pins are together, so the curve is a circle: both', 'distances are the radius, and every ray from the', 'centre bounces straight back to it.']
          : ['The string is pinned at F₁ and F₂ and the pencil pulls', 'it tight, so the two distances always add up to the', 'string. The ellipse is every place the pencil can reach.'])
          .concat(['The two halves of the string meet the pink tangent at', 'equal angles, so light from one pin reflects to the other.']).forEach((l, i) => x.fillText(l, 44, 434 + 38 * i));
      },
      reset() { s.c = C0; s.x1 = -C0; s.t = T0; s.rays = false; f1.p.set(-C0, 0, ZC); f2.p.set(C0, 0, ZC); put(T0, hp.p); k.dirty(); },
      test(T) {
        const o = {}, sum = () => hp.p.distanceTo(f1.p) + hp.p.distanceTo(f2.p), onCurve = () => T.near(hp.p.x ** 2 / A ** 2 + (hp.p.z - ZC) ** 2 / (A * A - f2.p.x ** 2), 1, 1e-9) && T.near(hp.p.y, 0);
        // Independent: bounce the ray F1 -> P off the curve, using the normal from the gradient of x²/a² + z²/b², and ask
        // whether it leaves along the line to F2.
        const bounce = () => { const b2 = A * A - f2.p.x ** 2, n = new V3(hp.p.x / A ** 2, 0, (hp.p.z - ZC) / b2).normalize(), d = hp.p.clone().sub(f1.p).normalize(), r = d.sub(n.clone().multiplyScalar(2 * d.dot(n))), to = f2.p.clone().sub(hp.p).normalize(); return r.distanceTo(to) < 1e-9; };
        T.step(); o.sum_is_the_string = T.near(sum(), 2 * A, 1e-9) && T.near(s.d1 + s.d2, 2 * A, 1e-9) && onCurve() && T.near(f2.p.x, C0) && T.near(f1.p.x, -C0);
        let all = true; for (const p of [[2, 0, 2], [-1.5, 0.4, 1.9], [-0.3, 0, -2], [1.9, 0, 0.3]]) { T.dragTo(hp, new V3(...p)); T.step(); if (!T.near(sum(), 2 * A, 1e-9) || !onCurve() || !bounce() || !T.near(s.a1, s.a2, 1e-9)) all = false; }
        o.sum_and_reflection_everywhere = all;
        let drawn = true; for (let i = 0; i < N; i++) { const X = curve.arr[3 * i], Z = curve.arr[3 * i + 2]; if (!T.near(Math.hypot(X + s.c, Z - ZC) + Math.hypot(X - s.c, Z - ZC), 2 * A, 1e-5)) drawn = false; } o.drawn_curve_keeps_the_sum = drawn;
        T.dragTo(f1, new V3(-0.6, 0.3, 1)); T.step(); o.pins_mirror = T.near(f1.p.x, -0.6) && T.near(f2.p.x, 0.6) && T.near(f1.p.z, ZC) && T.near(sum(), 2 * A, 1e-9) && onCurve() && bounce();
        T.dragTo(f2, new V3(5, 0, 0)); T.step(); o.pin_limit = T.near(s.c, CMAX, 1e-9) && T.near(sum(), 2 * A, 1e-9) && bounce() && T.near(s.c / A, Math.sqrt(1 - (semiMinor(s.c) / A) ** 2), 1e-9);
        T.dragTo(f2, new V3(0.02, 0, ZC)); T.step(); o.circle = s.c === 0 && T.near(s.d1, A, 1e-9) && T.near(s.d2, A, 1e-9) && T.near(s.a1, Math.PI / 2, 1e-6) && T.near(hp.p.distanceTo(new V3(0, 0, ZC)), A, 1e-9);
        T.dragTo(f2, new V3(1.2, 0, ZC)); T.press(0); T.step(); let fan = s.rays && fan1.obj.visible; for (let i = 0; i < RAYS; i++) { const X = fan1.arr[6 * i + 3], Z = fan1.arr[6 * i + 5]; if (!T.near(Math.hypot(X + 1.2, Z - ZC) + Math.hypot(X - 1.2, Z - ZC), 2 * A, 1e-5)) fan = false; } o.rays_reach_the_other_pin = fan;
        return o;
      },
    };
  },
};
