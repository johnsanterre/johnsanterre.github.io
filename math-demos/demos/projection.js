// Least squares as a projection: with three observations, the data y is one arrow in 3D. The predictions a line
// can make, b·1 + w·x, fill a plane through the arrows 1 and x. The fitted values are the foot of the
// perpendicular from y to that plane, and the residual is the perpendicular itself.
import { THREE, C, css, fmt, vecText, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ONE = new V3(1, 1, 1);
export function fit(x, y) { const xm = (x.x + x.y + x.z) / 3, ym = (y.x + y.y + y.z) / 3, xc = x.clone().addScalar(-xm), yc = y.clone().addScalar(-ym), sxx = xc.lengthSq(); const w = sxx > 1e-12 ? xc.dot(yc) / sxx : 0; return { w, b: ym - w * xm }; }
export default {
  id: 'projection', group: 'ML: training', title: 'Least squares as projection', blurb: 'The fit is the shadow of the data on a plane.',
  create(k) {
    k.refGrid(2);
    const s = { w: 0, b: 0, yhat: new V3(), r: new V3() };
    const hy = k.handle(new V3(1, 1.6, 0.4), C.yellow, { constrain: v => clampBox(v, 2) }), hx = k.handle(new V3(-1, 0, 1), C.blue, { constrain: v => clampBox(v, 2) });
    const ay = k.arrow(C.yellow), ax = k.arrow(C.blue), a1 = k.arrow(C.grey), ah = k.arrow(C.green), ar = k.arrow(C.pink, { shaft: 0.025, head: 0.18, headR: 0.07 });
    const ly = k.label('y', css(C.yellow)), lx = k.label('x', css(C.blue)), l1 = k.label('1', css(C.grey)), lh = k.label('ŷ', css(C.green));
    const sheet = k.quad(C.green, 0.13), O = new V3(), u = new V3(), v = new V3(), q = [new V3(), new V3(), new V3(), new V3()];
    return {
      hint: 'Move the yellow ball (the data y) or the blue ball (x). The pink residual meets the plane square on.',
      buttons: [{ label: () => 'Put y on the plane', act: () => { hy.p.copy(s.yhat); } }],
      s, hy, hx,
      update() {
        const f = fit(hx.p, hy.p); s.w = f.w; s.b = f.b; s.yhat.copy(ONE).multiplyScalar(f.b).addScaledVector(hx.p, f.w); s.r.copy(hy.p).sub(s.yhat);
        ay.set(O, hy.p); ax.set(O, hx.p); a1.set(O, ONE); ah.set(O, s.yhat); ar.set(s.yhat, hy.p);
        ly.position.copy(hy.p).multiplyScalar(1.12); lx.position.copy(hx.p).multiplyScalar(1.12); l1.position.copy(ONE).multiplyScalar(1.15); lh.position.copy(s.yhat).multiplyScalar(1.12).add(new V3(0, 0, -0.15));
        u.copy(ONE).normalize(); v.copy(hx.p).addScaledVector(u, -hx.p.dot(u)); if (v.lengthSq() < 1e-6) v.set(1, -1, 0); v.normalize();
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => q[i].copy(u).multiplyScalar(a * 1.9).addScaledVector(v, b * 1.6)); sheet.set(q[0], q[1], q[2], q[3]); k.dirty();
      },
      draw(x) {
        x.font = '34px ' + SERIF; const line = (t, y, c) => { x.fillStyle = c; x.fillText(t, 44, y); };
        line('y  = ' + vecText(hy.p), 136, css(C.yellow)); line('x  = ' + vecText(hx.p), 184, css(C.blue));
        line('Fitted line  y = ' + fmt(s.b) + ' + ' + fmt(s.w) + ' x', 248, '#e8eaee'); line('ŷ  = ' + vecText(s.yhat), 300, css(C.green));
        line('Residual length  ' + fmt(s.r.length(), 3), 352, css(C.pink)); line('Residual · x = ' + fmt(s.r.dot(hx.p), 4) + '    · 1 = ' + fmt(s.r.dot(ONE), 4), 404, '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each axis is one observation. The residual is at a right', 'angle to both 1 and x, which is exactly the pair of', 'normal equations. The shortest miss is perpendicular.'].forEach((l, i) => x.fillText(l, 44, 476 + 38 * i));
      },
      reset() { hy.p.set(1, 1.6, 0.4); hx.p.set(-1, 0, 1); k.dirty(); },
      test(T) {
        const o = {}; T.dragTo(hx, new V3(-1, 0, 1)); T.dragTo(hy, new V3(1, 2, 4 / 2)); T.step();
        const f = fit(new V3(-1, 0, 1), new V3(1, 2, 4)); o.closed_form = T.near(f.w, 1.5) && T.near(f.b, 7 / 3);
        o.perpendicular = T.near(s.r.dot(hx.p), 0, 1e-9) && T.near(s.r.dot(ONE), 0, 1e-9);
        T.press(0); T.step(); o.on_plane_no_residual = T.near(s.r.length(), 0, 1e-9);
        return o;
      },
    };
  },
};
