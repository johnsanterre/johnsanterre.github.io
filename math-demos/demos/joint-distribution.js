// Joint and marginal: the density of a pair (x, y) as a surface. Added up along one direction it casts a marginal on
// a wall. Cut along a line of fixed x and divided by the cut's area, it gives the conditional density of y given x.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, HS = 1.4, NP = 81, RT = Math.sqrt(2 * Math.PI), YS = i => -2 + 4 * i / (NP - 1);
const PARTS = [{ w: 0.6, mx: -0.5, my: -0.4, sx: 0.42, sy: 0.38, rho: 0.6 }, { w: 0.4, mx: 0.7, my: 0.6, sx: 0.36, sy: 0.4, rho: -0.4 }];
const bell = (t, m, sd) => Math.exp(-((t - m) ** 2) / (2 * sd * sd)) / (sd * RT);
// The density of the pair: two tilted bells, mixed 60 to 40.
export const joint = (x, y) => PARTS.reduce((a, p) => { const u = (x - p.mx) / p.sx, v = (y - p.my) / p.sy, q = 1 - p.rho * p.rho; return a + p.w * Math.exp(-(u * u - 2 * p.rho * u * v + v * v) / (2 * q)) / (2 * Math.PI * p.sx * p.sy * Math.sqrt(q)); }, 0);
// Its two marginals in closed form: the density of x alone, and of y alone.
export const margX = x => PARTS.reduce((a, p) => a + p.w * bell(x, p.mx, p.sx), 0), margY = y => PARTS.reduce((a, p) => a + p.w * bell(y, p.my, p.sy), 0);
// The density with the same two marginals in which x and y are independent: their product.
export const product = (x, y) => margX(x) * margY(y);
export default {
  id: 'joint-distribution', group: 'Probability', title: 'Joint and marginal', blurb: 'A density surface, its shadows and its slices.',
  create(k) {
    k.refGrid(2);
    const MY = PARTS.reduce((a, p) => a + p.w * p.my, 0), SDY = Math.sqrt(PARTS.reduce((a, p) => a + p.w * (p.sy ** 2 + p.my ** 2), 0) - MY * MY);
    const s = { x0: 0, ind: false, area: 0, marg: 0, mean: 0, sd: 0, my: MY, sdy: SDY }, v = new V3();
    const surf = [joint, product].map(f => k.surface((x, y) => HS * f(x, y), { n: 44, opacity: 0.82 }));
    const rail = k.rail(new V3(-1.8, -2, 0), new V3(1.8, -2, 0)), h = k.handle(new V3(0.4, -2, 0), C.yellow, { constrain: rail.constrain });
    // the two marginals, each on its wall with a faint curtain under it: blue for x on the back wall, green for y on the side wall
    const wall = (col, at) => { const c = k.dyn(NP, col, 1, true), hatch = []; for (let i = 0; i < NP; i++) { c.put(i, at(YS(i), v)); if (i % 2 === 0) hatch.push(v.x, v.y, 0, v.x, v.y, v.z); } c.flush(); k.add(k.segs(hatch, col, 0.3)); };
    wall(C.blue, (t, out) => out.set(t, 2, HS * margX(t))); wall(C.green, (t, out) => out.set(-2, t, HS * margY(t)));
    const sheet = k.quad(C.yellow, 0.1), cut = k.dyn(NP, C.yellow, 1, true), pink = k.dyn(NP, C.pink, 1, true), ghost = k.dyn(NP, C.green, 0.6, true), drop = k.dyn(2, C.yellow), mark = k.ball(C.yellow, 0.07);
    k.label('x', '#9aa3b2', { size: 0.7 }).position.set(2.2, -2, 0.1); k.label('y', '#9aa3b2', { size: 0.7 }).position.set(-2.15, 2.15, 0.1);
    return {
      hint: 'Slide the yellow ball to move the slice. The pink curve is the slice divided by its own area.',
      buttons: [{ label: () => s.ind ? 'Dependent' : 'Independent', act: () => { s.ind = !s.ind; } }],
      s, h,
      update() {
        const x0 = s.x0 = h.p.x, f = s.ind ? product : joint, m = s.marg = margX(x0), dy = 4 / (NP - 1); let a = 0, m1 = 0, m2 = 0;
        surf.forEach((u, i) => { u.visible = u.wire.visible = i === +s.ind; });
        for (let i = 0; i < NP; i++) { const y = YS(i), z = f(x0, y), wt = (i === 0 || i === NP - 1 ? 0.5 : 1) * dy * z; a += wt; m1 += wt * y; m2 += wt * y * y; cut.put(i, v.set(x0, y, HS * z + 0.012)); pink.put(i, v.set(x0, y, HS * z / m)); ghost.put(i, v.set(x0, y, HS * margY(y))); }
        cut.flush(); pink.flush(); ghost.flush(); s.area = a; s.mean = m1 / a; s.sd = Math.sqrt(Math.max(0, m2 / a - s.mean ** 2));
        sheet.set(v.set(x0, -2, 0), new V3(x0, 2, 0), new V3(x0, 2, 2), new V3(x0, -2, 2)); mark.position.set(x0, 2, HS * m); drop.put(0, v.set(x0, 2, 0)); drop.put(1, mark.position); drop.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, a, y, col = '#e8eaee', b) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(a, 480, y); if (b) { x.fillStyle = css(C.green); x.fillText(b, 630, y); } };
        row('Slice at x =', fmt(s.x0), 140, css(C.yellow)); row('Area of the yellow slice', fmt(s.area, 3), 192, css(C.yellow)); row('Blue marginal at that x', fmt(s.marg, 3), 244, css(C.blue));
        x.font = '26px ' + SANS; x.fillStyle = css(C.pink); x.fillText('given x', 480, 292); x.fillStyle = css(C.green); x.fillText('overall', 630, 292);
        row('Average of y', fmt(s.mean), 336, css(C.pink), fmt(s.my)); row('Spread of y', fmt(s.sd), 384, css(C.pink), fmt(s.sdy));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Adding the surface up along y casts the blue curve on', 'the back wall; along x, the green curve on the side.', 'The yellow slice divided by its area is the pink curve:', 'the density of y once x is known.'].forEach((t, i) => x.fillText(t, 44, 444 + 38 * i));
        x.fillStyle = s.ind ? css(C.green) : '#c3c9d3'; x.fillText(s.ind ? 'Here it matches the green curve at every x: independent.' : 'It differs from the green one, so x carries news of y.', 44, 596);
      },
      reset() { s.ind = false; h.p.set(0.4, -2, 0); k.dirty(); },
      test(T) {
        const o = {}, simpson = (f, a, b, n = 400) => { let t = f(a) + f(b); for (let i = 1; i < n; i++) t += f(a + (b - a) * i / n) * (i % 2 ? 4 : 2); return t * (b - a) / n / 3; };
        o.total_is_one = [joint, product].every(f => T.near(simpson(x => simpson(y => f(x, y), -2, 2, 200), -2, 2, 200), 1, 3e-3));
        // each marginal against the surface added up, by Simpson's rule, along the other direction
        o.marginals_add_up = [-1.2, -0.5, 0.3, 0.9].every(a => T.near(simpson(y => joint(a, y), -3.5, 3.5), margX(a), 1e-6) && T.near(simpson(x => joint(x, a), -3.5, 3.5), margY(a), 1e-6));
        // the average of y given x, from the known rule for a mix of two tilted bells
        const cond = x => { const ws = PARTS.map(p => p.w * bell(x, p.mx, p.sx)); return PARTS.reduce((a, p, i) => a + ws[i] / (ws[0] + ws[1]) * (p.my + p.rho * p.sy / p.sx * (x - p.mx)), 0); };
        const pinkArea = () => { let t = 0; for (let i = 0; i < NP - 1; i++) t += (pink.arr[3 * i + 2] + pink.arr[3 * i + 5]) / 2 * (pink.arr[3 * i + 4] - pink.arr[3 * i + 1]); return t / HS; };
        T.step(); o.slice = T.near(s.x0, 0.4, 1e-9) && T.near(s.area, margX(0.4), 1e-3) && T.near(s.mean, cond(0.4), 2e-3) && T.near(pinkArea(), 1, 3e-3) && T.near(pink.arr[122] / HS * s.marg, joint(0.4, 0), 1e-6);
        T.dragTo(h, new V3(-0.9, 0, 1)); T.step(); o.slides = T.near(s.x0, -0.9, 1e-9) && T.near(h.p.y, -2) && T.near(h.p.z, 0) && T.near(s.mean, cond(-0.9), 2e-3) && T.near(pinkArea(), 1, 3e-3) && s.mean < s.my - 0.3;
        o.averages_of_averages = T.near(simpson(x => cond(x) * margX(x), -3.5, 3.5), s.my, 1e-6) && T.near(s.my, 0.6 * -0.4 + 0.4 * 0.6, 1e-12) && cond(0.9) - cond(-0.9) > 0.5;
        T.dragTo(h, new V3(9, 0, 0)); T.step(); o.rail_end = T.near(s.x0, 1.8, 1e-9) && T.near(pinkArea(), 1, 3e-3) && T.near(s.mean, cond(1.8), 2e-3);
        const same = () => { for (let i = 0; i < NP; i++) if (Math.abs(pink.arr[3 * i + 2] - HS * margY(YS(i))) > 1e-5) return false; return T.near(s.mean, s.my, 2e-3) && T.near(s.sd, s.sdy, 3e-3); };
        T.press(0); T.step(); const far = same(); T.dragTo(h, new V3(-0.5, 0, 0)); T.step(); o.independent_slices_match = s.ind && far && same() && surf[1].visible && !surf[0].visible;
        T.press(0); T.step(); o.dependent_again = !s.ind && !same() && surf[0].visible;
        return o;
      },
    };
  },
};
