// Derivative as a limit: two points on a curve and the secant line through them. As the second point is brought
// to the first, the secant turns into the tangent line and its slope settles on the derivative.
import { THREE, C, css, fmt, clipLine, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LIM = 1.9, A0 = -0.6, B0 = 0.9, UP = new V3(0, 1, 0);
export const f = x => 0.6 + 0.8 * Math.sin(1.3 * x) + 0.2 * x;
export const df = x => 1.04 * Math.cos(1.3 * x) + 0.2;
export const secant = (a, b) => (f(b) - f(a)) / (b - a);
export default {
  id: 'secant-tangent', group: 'Calculus', title: 'Derivative as a limit', blurb: 'Slide two points together; the secant becomes the tangent.',
  create(k) {
    const grid = []; for (let a = -2; a <= 2; a++) grid.push(-2, 0, a, 2, 0, a, a, 0, -2, a, 0, 2);
    k.add(k.segs(grid, 0x9aa3b2, 0.2)); k.add(k.segs([-2, 0, 0, 2, 0, 0, 0, 0, -2, 0, 0, 2], 0xffffff, 0.7));
    const pts = []; for (let i = 0; i <= 80; i++) { const x = -2 + 4 * i / 80; pts.push(new V3(x, 0, f(x))); }
    k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.022, 6), new THREE.MeshBasicMaterial({ color: C.blue })));
    // a straight rod between two points, thick enough to read in the headset
    const rod = (color, r) => { const m = k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color }))), d = new V3();
      m.set = (a, b) => { d.copy(b).sub(a); const L = d.length(); m.visible = L > 1e-6; if (m.visible) { m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.set(1, L, 1); } }; return m; };
    const on = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = 0; v.z = f(v.x); return v; };
    const ha = k.handle(on(new V3(A0, 0, 0)), C.yellow, { radius: 0.12, constrain: on }), hb = k.handle(on(new V3(B0, 0, 0)), C.pink, { radius: 0.12, constrain: on });
    const sec = rod(C.pink, 0.016), tan = rod(C.green, 0.012), tri = k.dyn(4, 0xffffff, 0.75), ca = k.ball(C.yellow, 0.05), cb = k.ball(C.pink, 0.05);
    const s = { a: A0, h: 0, slope: 0, d: 0, defined: true }, p = new V3(), q = new V3();
    const line = (r, x0, z0, m) => { const c = clipLine(x0, z0, 1, m, 2); if (!c) { r.visible = false; return; } r.set(p.set(c[0][0], -0.004, c[0][1]), q.set(c[1][0], -0.004, c[1][1])); };
    return {
      hint: 'Grab the pink ball and bring it to the yellow one. The yellow ball moves the point where the slope is taken.',
      buttons: [{ label: () => 'Halve h', act: () => { const h = hb.p.x - ha.p.x; if (Math.abs(h) > 1e-5) on(hb.p.setX(ha.p.x + h / 2)); } }, { label: () => 'Other side', act: () => { on(hb.p.setX(2 * ha.p.x - hb.p.x)); } }],
      s, ha, hb,
      update() {
        on(ha.p); on(hb.p); const a = ha.p.x, b = hb.p.x; s.a = a; s.h = b - a; s.defined = Math.abs(s.h) > 1e-7; s.d = df(a); s.slope = s.defined ? secant(a, b) : NaN;
        line(tan, a, f(a), s.d); if (s.defined) line(sec, a, f(a), s.slope); else sec.visible = false;
        tri.put(0, ha.p); tri.put(1, p.set(b, 0, f(a))); tri.put(2, p); tri.put(3, hb.p); tri.flush(s.defined ? 4 : 0); ca.position.copy(ha.p); cb.position.copy(hb.p); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Run  h', fmt(s.h, 4), 150); row('Rise', fmt(f(s.a + s.h) - f(s.a), 4), 204);
        row('Slope of the secant', s.defined ? fmt(s.slope, 4) : 'no value', 258, css(C.pink)); row('Derivative at yellow', fmt(s.d, 4), 312, css(C.green));
        row('Difference', s.defined ? fmt(s.slope - s.d, 4) : 'no value', 366);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const msg = !s.defined ? ['The two points are in the same place, so rise over', 'run is 0 ÷ 0, which has no value. The derivative is', 'the number the slope closes in on as h shrinks,', 'not the slope at h = 0.']
          : Math.abs(s.h) < 0.08 ? ['The pink secant now lies almost on the green', 'tangent line, and its slope is close to the derivative.', 'Halving h again roughly halves the difference.', 'The limit as h goes to 0 is the derivative.']
          : ['The pink line through both points is a secant.', 'Its slope is rise over run: the white steps.', 'The green line is the tangent at the yellow point.', 'Bring the pink ball close and the two lines merge.'];
        msg.forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
      },
      reset() { on(ha.p.set(A0, 0, 0)); on(hb.p.set(B0, 0, 0)); k.dirty(); },
      test(T) {
        const o = {}, g = x => 0.6 + 0.8 * Math.sin(1.3 * x) + 0.2 * x, num = x => (g(x + 1e-5) - g(x - 1e-5)) / 2e-5;
        T.step(); o.start_slope = T.near(s.slope, (g(B0) - g(A0)) / (B0 - A0), 1e-9) && T.near(s.h, B0 - A0, 1e-9); o.derivative = T.near(s.d, num(A0), 1e-7);
        T.dragTo(hb, new V3(1.5, 1, 3)); T.step(); o.on_curve = T.near(hb.p.y, 0) && T.near(hb.p.z, g(1.5), 1e-9) && T.near(s.slope, (g(1.5) - g(A0)) / 2.1, 1e-9);
        const errs = []; for (let i = 0; i < 12; i++) { T.press(0); errs.push(Math.abs(s.slope - s.d)); }
        o.halving_closes_in = errs.every((e, i) => i === 0 || e < errs[i - 1]) && errs[11] < 1e-3 && T.near(s.h, 2.1 / 4096, 1e-9);
        o.error_halves = T.near(errs[10] / errs[11], 2, 0.01);                  // the difference is about f''(a) h / 2
        const before = s.h; T.press(1); o.other_side = T.near(s.h, -before, 1e-9) && Math.abs(s.slope - s.d) < 1e-3;
        T.dragTo(hb, ha.p.clone()); T.step(); o.same_point_has_no_slope = !s.defined && Number.isNaN(s.slope) && !sec.visible && T.near(s.d, num(A0), 1e-7);
        T.dragTo(ha, new V3(-9, 0, 0)); T.dragTo(hb, new V3(9, 0, 0)); T.step(); o.kept_on_wall = T.near(ha.p.x, -LIM) && T.near(hb.p.x, LIM) && T.near(s.slope, (g(LIM) - g(-LIM)) / (2 * LIM), 1e-9);
        return o;
      },
    };
  },
};
