// The logistic map x → r x (1 − x). In front stands the cobweb: one start bounces between the curve and the diagonal.
// Behind it stand the long-run values for every r. Sliding r takes one resting value to cycles of 2, 4 and 8, then to chaos,
// and the values the cobweb settles on are carried back to the slice of the far picture at that r.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R0 = 2.5, R1 = 4, NW = 60, YC = -1.3, YB = 1.2, XE = 1.5, O = -1.6, S = 3.2, RSTART = 2.8, XSTART = 0.2;
export const f = (r, x) => r * x * (1 - x);
export function orbit(r, x0, n) { const o = [x0]; for (let i = 0; i < n; i++) o.push(f(r, o[i])); return o; }
// What one start settles on: after a long run-in, the shortest repeat of up to 32 values (0 when none is found), the values
// themselves, and lam, the average of ln |slope| along the path. lam above zero means neighbouring starts pull apart.
export function longRun(r, x0 = 0.3, burn = 3000) {
  let x = x0, lam = 0; for (let i = 0; i < burn; i++) x = f(r, x); const values = [x]; for (let i = 0; i < 63; i++) values.push(x = f(r, x));
  for (let i = 0; i < 256; i++) { lam += Math.log(Math.max(1e-12, Math.abs(r * (1 - 2 * x)))) / 256; x = f(r, x); }
  let period = 0; for (let p = 1; p <= 32 && !period; p++) { let ok = true; for (let i = 0; i + p < 64 && ok; i++) ok = Math.abs(values[i + p] - values[i]) < 1e-6; if (ok) period = p; }
  return { period, values, lam };
}
const XC = x => O + S * x, Z = x => O + S * x, XR = r => -2 + (XE + 2) * (r - R0) / (R1 - R0);
export default {
  id: 'logistic-map', group: 'Dynamics', title: 'Logistic map', blurb: 'Slide r: one resting value, cycles, then chaos.',
  create(k) {
    const far = []; for (let i = 0; i < 240; i++) { const r = R0 + (R1 - R0) * i / 239; let x = 0.3; for (let j = 0; j < 400; j++) x = f(r, x); for (let j = 0; j < 40; j++) { x = f(r, x); far.push(XR(r), YB, Z(x), XR(r), YB, Z(x) + 0.014); } }
    k.add(k.segs(far, C.teal, 0.9));
    k.add(k.segs([-2, YB, O, XE, YB, O, -2, YB, O, -2, YB, -O, XE, YB, O, XE, YB, -O, O, YC, O, -O, YC, O, -O, YC, O, -O, YC, -O, -O, YC, -O, O, YC, -O, O, YC, -O, O, YC, O], 0xffffff, 0.3));
    k.add(k.segs([O, YC, O, -O, YC, -O], C.grey, 0.9));
    const rr = k.rail(new V3(-2, -1.9, -1.9), new V3(XE, -1.9, -1.9)), rx = k.rail(new V3(XC(0.02), YC, O), new V3(XC(0.98), YC, O));
    const hr = k.handle(rr.at((RSTART - R0) / (R1 - R0)), C.yellow, { constrain: rr.constrain }), hx = k.handle(rx.at((XSTART - 0.02) / 0.96), C.pink, { radius: 0.1, constrain: rx.constrain });
    const curve = k.dyn(65, C.blue, 1, true), cob = k.dyn(2 * NW + 1, C.pink, 0.9, true), slice = k.dyn(4, C.yellow, 0.8), ticks = k.dyn(128, C.green), links = k.dyn(16, C.green, 0.45);
    const lr = k.label('r', css(C.yellow), { size: 0.7 }), v = new V3(), s = { r: 0, x0: 0, period: 0, lam: 0, values: [], cob: [] };
    [['2.5', -2], ['4', XE]].forEach(([t, x]) => { k.label(t, '#9aa3b2', { size: 0.55, upright: true }).position.set(x, YB, O - 0.22); });
    k.label('next x', css(C.blue), { size: 0.5, wide: 2, upright: true }).position.set(O - 0.1, YC, -O + 0.16); k.label('x', css(C.pink), { size: 0.55 }).position.set(-O + 0.2, YC, O);
    return {
      hint: 'Slide the yellow ball to change r. The pink ball moves the start of the pink path.',
      s, hr, hx,
      update() {
        const r = R0 + (R1 - R0) * rr.t(hr.p), x0 = 0.02 + 0.96 * rx.t(hx.p); lr.position.set(hr.p.x, hr.p.y, hr.p.z + 0.32);
        if (r === s.r && x0 === s.x0) return; s.r = r; s.x0 = x0; Object.assign(s, longRun(r, x0));
        for (let i = 0; i <= 64; i++) curve.put(i, v.set(XC(i / 64), YC, Z(f(r, i / 64)))); curve.flush();
        const o = s.cob = orbit(r, x0, NW); cob.put(0, v.set(XC(x0), YC, O));
        for (let i = 0; i < NW; i++) { cob.put(2 * i + 1, v.set(XC(o[i]), YC, Z(o[i + 1]))); cob.put(2 * i + 2, v.set(XC(o[i + 1]), YC, Z(o[i + 1]))); } cob.flush();
        const X = XR(r), n = s.period || 64; slice.put(0, v.set(X, YB, O)); slice.put(1, v.set(X, YB, -O)); slice.put(2, hr.p); slice.put(3, v.set(X, YB, O)); slice.flush();
        for (let i = 0; i < n; i++) { const z = Z(s.values[i]); ticks.put(2 * i, v.set(X - 0.07, YB, z)); ticks.put(2 * i + 1, v.set(X + 0.07, YB, z)); if (n <= 8) { links.put(2 * i, v.set(XC(s.values[i]), YC, z)); links.put(2 * i + 1, v.set(X, YB, z)); } }
        ticks.flush(2 * n); links.flush(n <= 8 ? 2 * n : 0); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 420, y); }, p = s.period, pow2 = p > 0 && (p & (p - 1)) === 0;
        row('r', fmt(s.r, 3), 150, css(C.yellow)); row('Start', fmt(s.x0), 204, css(C.pink));
        row('In the long run', p === 1 ? 'rests at ' + fmt(s.values[0], 3) : p ? 'cycle of ' + p + ' values' : s.lam > 0 ? 'never repeats' : 'still settling', 258, css(C.green));
        row('Slope at the crossing', fmt(2 - s.r), 312, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (p === 1 ? ['The curve crosses the diagonal at x = 1 − 1/r, and its', 'slope there is 2 − r. While that slope is between −1', 'and 1 each bounce lands closer, so the path ends there.', 'The green mark behind is that value on the slice at r.']
          : pow2 ? ['Past r = 3 the slope at the crossing is steeper than', '−1, so the crossing now pushes the path away. The path', 'settles on ' + p + ' values that it visits in turn. Each', 'doubling arrives sooner than the last: 3, 3.449, 3.544.']
          : p ? ['A window of order inside the chaos: here the path', 'settles on a cycle of ' + p + ' values.', 'Slide a little either way and the cycle is gone.']
          : s.lam > 0 ? ['No repeat of up to 32 values was found. Two starts', 'that differ a little soon disagree completely, which', 'is chaos. Move the pink ball slightly and compare.', 'Windows of order sit inside it, such as r = 3.83.']
          : ['Right at a split the path closes in very slowly, and', 'after 3000 bounces it has not yet settled.', 'Slide r a little either way.']).forEach((l, i) => x.fillText(l, 44, 394 + 38 * i));
      },
      reset() { hr.p.copy(rr.at((RSTART - R0) / (R1 - R0))); hx.p.copy(rx.at((XSTART - 0.02) / 0.96)); k.dirty(); },
      test(T) {
        const o = {}, setR = r => { T.dragTo(hr, new V3(XR(r), 0.4, 0.3)); T.step(); }, sorted = () => s.values.slice(0, s.period).sort((a, b) => a - b);
        o.one_resting_value = T.near(s.r, RSTART, 1e-9) && s.period === 1 && T.near(s.values[0], 1 - 1 / RSTART, 1e-9);
        o.cobweb_follows_the_rule = (() => { let x = XSTART, ok = true; for (let i = 0; i < NW; i++) { const nx = s.r * x * (1 - x); ok = ok && T.near(cob.arr[(2 * i + 1) * 3 + 2], O + S * nx, 1e-5) && T.near(cob.arr[(2 * i + 2) * 3], O + S * nx, 1e-5); x = nx; } return ok; })();
        setR(3.2); const d = Math.sqrt((3.2 - 3) * (3.2 + 1)), two = sorted(); o.cycle_of_two = s.period === 2 && T.near(two[0], (3.2 + 1 - d) / 6.4, 1e-6) && T.near(two[1], (3.2 + 1 + d) / 6.4, 1e-6);
        o.on_rail = T.near(hr.p.y, -1.9) && T.near(hr.p.z, -1.9) && T.near(hr.p.x, XR(3.2));
        setR(3.5); o.cycle_of_four = s.period === 4; setR(3.55); o.cycle_of_eight = s.period === 8; setR(3.83); o.window_of_three = s.period === 3;
        setR(3.9); o.chaos = s.period === 0 && s.lam > 0.3;
        setR(9); const th = 0.3, ex = orbit(4, Math.sin(th) ** 2, 5); o.r4_exact = T.near(s.r, 4, 1e-9) && T.near(ex[5], Math.sin(32 * th) ** 2, 1e-9);
        let x = 0.2, sum = 0; for (let i = 0; i < 200000; i++) { sum += Math.log(Math.abs(4 * (1 - 2 * x))); x = f(4, x); } o.r4_stretch_is_ln2 = T.near(sum / 200000, Math.LN2, 0.01);
        setR(2.9); T.dragTo(hx, new V3(1, 0, 0)); T.step(); o.any_start_same_end = s.period === 1 && T.near(s.values[0], 1 - 1 / 2.9, 1e-6) && T.near(s.x0, 0.02 + 0.96 * (1 - XC(0.02)) / (XC(0.98) - XC(0.02)), 1e-9) && T.near(hx.p.z, O);
        return o;
      },
    };
  },
};
