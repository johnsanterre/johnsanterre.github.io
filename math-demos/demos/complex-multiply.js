// Multiplying complex numbers: the lengths multiply and the angles add. The triangle 0, 1, z and the triangle
// 0, w, zw have the same shape, because multiplying by w turns the plane by the angle of w and stretches it by |w|.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RMAX = Math.SQRT2, Z0 = [1.1, 0.5], W0 = [0.3, 1.2], DEG = 180 / Math.PI, NA = 32;
export const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const cx = (a, b) => fmt(a) + (b < 0 ? ' − ' : ' + ') + fmt(Math.abs(b)) + 'i', sgn = n => (n < 0 ? '−' : '') + Math.abs(n) + '°';
export default {
  id: 'complex-multiply', group: 'Complex numbers', title: 'Multiplying complex numbers', blurb: 'Lengths multiply and angles add.',
  create(k) {
    k.refGrid(2);
    const ring = []; for (let i = 0; i < 64; i++) { const a = 2 * Math.PI * i / 64, b = 2 * Math.PI * (i + 1) / 64; ring.push(Math.cos(a), Math.sin(a), 0, Math.cos(b), Math.sin(b), 0); }
    k.add(k.segs(ring, 0xffffff, 0.3));
    // Both factors stay within length root 2, so the product stays within the grid.
    const disc = v => { v.z = 0; const r = Math.hypot(v.x, v.y); if (r > RMAX) { v.x *= RMAX / r; v.y *= RMAX / r; } return v; };
    const hz = k.handle(new V3(Z0[0], Z0[1], 0), C.yellow, { radius: 0.13, constrain: disc }), hw = k.handle(new V3(W0[0], W0[1], 0), C.blue, { radius: 0.13, constrain: disc });
    const az = k.arrow(C.yellow, { shaft: 0.025, head: 0.18, headR: 0.07 }), aw = k.arrow(C.blue, { shaft: 0.025, head: 0.18, headR: 0.07 }), ap = k.arrow(C.pink, { shaft: 0.03, head: 0.2, headR: 0.08 });
    const tz = k.quad(C.yellow, 0.16), tp = k.quad(C.pink, 0.16), prod = k.ball(C.pink, 0.08), one = k.ball(C.white, 0.05); one.position.set(1, 0, 0);
    const arcZ = k.dyn(NA + 1, C.yellow, 1, true), arcW = k.dyn(NA + 1, C.blue, 1, true), sumW = k.dyn(NA + 1, C.blue, 1, true), sumZ = k.dyn(NA + 1, C.yellow, 1, true);
    const lz = k.label('z', css(C.yellow), { size: 0.75 }), lw = k.label('w', css(C.blue), { size: 0.75 }), lp = k.label('zw', css(C.pink), { size: 0.75 }), l1 = k.label('1', '#e8eaee', { size: 0.6, upright: true }); l1.position.set(1, -0.22, 0);
    const s = { z: [0, 0], w: [0, 0], p: [0, 0], rz: 0, rw: 0, rp: 0, tz: 0, tw: 0, tp: 0 }, O = new V3(), U = new V3(1, 0, 0), v = new V3(), P = new V3();
    const arc = (line, a0, a1, r) => { for (let i = 0; i <= NA; i++) { const a = a0 + (a1 - a0) * i / NA; line.put(i, v.set(r * Math.cos(a), r * Math.sin(a), 0.01)); } line.flush(); };
    const tag = (l, p, d) => { const r = Math.hypot(p.x, p.y) || 1; l.position.set(p.x + d * p.x / r, p.y + d * p.y / r, 0.2); };
    return {
      hint: 'Grab the yellow ball z or the blue ball w and move it on the floor. The pink arrow is their product.',
      buttons: [{ label: () => 'Make |w| = 1', act: () => { const r = Math.hypot(hw.p.x, hw.p.y); if (r > 1e-6) hw.p.multiplyScalar(1 / r); else hw.p.set(1, 0, 0); } }],
      s, hz, hw,
      update() {
        s.z = [hz.p.x, hz.p.y]; s.w = [hw.p.x, hw.p.y]; s.p = mul(s.z, s.w); P.set(s.p[0], s.p[1], 0); prod.position.copy(P);
        s.rz = Math.hypot(...s.z); s.rw = Math.hypot(...s.w); s.rp = Math.hypot(...s.p); s.tz = Math.atan2(s.z[1], s.z[0]); s.tw = Math.atan2(s.w[1], s.w[0]); s.tp = Math.atan2(s.p[1], s.p[0]);
        az.set(O, hz.p); aw.set(O, hw.p); ap.set(O, P); tz.set(O, U, hz.p, hz.p); tp.set(O, hw.p, P, P);
        arc(arcZ, 0, s.tz, 0.34); arc(arcW, 0, s.tw, 0.46); arc(sumW, 0, s.tw, 0.6); arc(sumZ, s.tw, s.tw + s.tz, 0.6);   // the outer arc is w's angle, then z's angle
        tag(lz, hz.p, 0.26); tag(lw, hw.p, 0.26); tag(lp, P, 0.3); k.dirty();
      },
      draw(x) {
        x.font = '26px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('length', 420, 132); x.fillText('angle', 590, 132);
        const row = (name, c, r, t, y, col) => { x.font = 'italic 38px ' + SERIF; x.fillStyle = col; x.fillText(name, 44, y); x.font = '32px ' + SERIF; x.fillText('= ' + cx(c[0], c[1]), 112, y); x.font = '38px ' + SERIF; x.fillText(fmt(r), 420, y); x.fillText(sgn(t), 590, y); };
        // whole degrees, added as whole degrees, so the sum on the panel is exact arithmetic
        const a = Math.round(s.tz * DEG), b = Math.round(s.tw * DEG), sum = a + b, turn = Math.abs(sum) > 180, same = turn ? sum - 360 * Math.sign(sum) : sum;
        row('z', s.z, s.rz, a, 184, css(C.yellow)); row('w', s.w, s.rw, b, 240, css(C.blue)); row('zw', s.p, s.rp, same, 296, css(C.pink));
        x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Lengths:  ' + fmt(s.rz) + ' × ' + fmt(s.rw) + ' = ' + fmt(s.rz * s.rw), 44, 366);
        x.fillText('Angles:  ' + sgn(a) + (b < 0 ? ' − ' : ' + ') + Math.abs(b) + '° = ' + sgn(sum), 44, 414);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const unit = Math.abs(s.rw - 1) < 0.005;
        ['Multiplying by w turns the whole plane by the angle', 'of w and stretches it by the length of w. That carries', 'the yellow triangle 0, 1, z onto the pink triangle', '0, w, zw, so the two triangles have the same shape.',
          turn ? 'An angle of ' + sgn(sum) + ' points the same way as ' + sgn(same) + '.' : unit ? 'Here |w| = 1, so the product is a pure turn of z.' : ''].forEach((l, i) => x.fillText(l, 44, 474 + 36 * i));
      },
      reset() { hz.p.set(Z0[0], Z0[1], 0); hw.p.set(W0[0], W0[1], 0); k.dirty(); },
      test(T) {
        const o = {}, wrap = a => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); T.step();
        // the product worked out from lengths and angles alone, against the demo's x and y arithmetic
        const polar = () => { const r = Math.hypot(hz.p.x, hz.p.y) * Math.hypot(hw.p.x, hw.p.y), a = Math.atan2(hz.p.y, hz.p.x) + Math.atan2(hw.p.y, hw.p.x); return T.near(prod.position.x, r * Math.cos(a), 1e-9) && T.near(prod.position.y, r * Math.sin(a), 1e-9) && T.near(s.rp, s.rz * s.rw, 1e-9) && T.near(wrap(s.tp - s.tz - s.tw), 0, 1e-9); };
        o.lengths_multiply_angles_add = polar() && T.near(s.p[0], Z0[0] * W0[0] - Z0[1] * W0[1], 1e-9);
        o.same_shape = T.near(Math.hypot(s.p[0] - s.w[0], s.p[1] - s.w[1]) / Math.hypot(s.z[0] - 1, s.z[1]), s.rw, 1e-9);
        T.dragTo(hz, new V3(0, 1, 0)); T.dragTo(hw, new V3(0, 1, 0.7)); T.step(); o.i_squared_is_minus_one = T.near(s.p[0], -1, 1e-9) && T.near(s.p[1], 0, 1e-9) && T.near(hw.p.z, 0);
        T.dragTo(hz, new V3(-0.7, 0.9, 0)); T.dragTo(hw, new V3(1, 0, 0)); T.step(); o.times_one = T.near(s.p[0], -0.7, 1e-9) && T.near(s.p[1], 0.9, 1e-9);
        T.dragTo(hw, new V3(-0.7, -0.9, 0)); T.step(); o.times_conjugate_is_length_squared = T.near(s.p[0], 0.49 + 0.81, 1e-9) && T.near(s.p[1], 0, 1e-9) && polar();
        T.dragTo(hz, new V3(5, 5, 1)); T.dragTo(hw, new V3(-9, 2, 0)); T.step(); o.kept_in_the_disc = T.near(s.rz, RMAX, 1e-9) && T.near(s.rw, RMAX, 1e-9) && T.near(s.rp, 2, 1e-9) && polar();
        T.press(0); o.unit_w_is_a_turn = T.near(s.rw, 1, 1e-9) && T.near(s.rp, s.rz, 1e-9) && polar();
        return o;
      },
    };
  },
};
