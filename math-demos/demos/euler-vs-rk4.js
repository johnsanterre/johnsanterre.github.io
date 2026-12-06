// Step methods on an orbit: a planet round a star, r″ = −r/|r|³, started on the unit circle. Euler's steps run along
// the tangent, gain energy every time and spiral outward; fourth-order Runge-Kutta steps of the same size hold the circle.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TURNS = 3, TT = TURNS * 2 * Math.PI, SC = 0.75, HS = 3.5, RLIM = 2.4, RATE = 1.6, NMAX = 950, U0 = 0.5, hOf = u => 0.02 * 10 ** u;
// A state is [x, y, vx, vy]. The true path from [1, 0, 0, 1] is (cos t, sin t), with energy −1/2.
export const energy = s => (s[2] * s[2] + s[3] * s[3]) / 2 - 1 / Math.hypot(s[0], s[1]);
const F = s => { const r3 = Math.hypot(s[0], s[1]) ** 3; return [s[2], s[3], -s[0] / r3, -s[1] / r3]; }, add = (s, d, h) => s.map((v, i) => v + h * d[i]);
export const eulerStep = (s, h) => add(s, F(s), h);
export function rk4Step(s, h) { const a = F(s), b = F(add(s, a, h / 2)), c = F(add(s, b, h / 2)), d = F(add(s, c, h)); return s.map((v, i) => v + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6); }
// Both methods run side by side for the same steps: the states, and the energy error after every step.
export function simulate(h, time = TT) {
  const n = Math.floor(time / h + 1e-9), o = { n, eu: [[1, 0, 0, 1]], rk: [[1, 0, 0, 1]], errE: [0], errR: [0], gone: n + 1 };
  for (let i = 1; i <= n; i++) { const e = eulerStep(o.eu[i - 1], h), r = rk4Step(o.rk[i - 1], h); o.eu.push(e); o.rk.push(r); o.errE.push(energy(e) + 0.5); o.errR.push(Math.abs(energy(r) + 0.5)); if (o.gone > n && Math.hypot(e[0], e[1]) > RLIM) o.gone = i; }
  return o;
}
const SUP = '⁻⁰¹²³⁴⁵⁶⁷⁸⁹', sci = v => { if (v >= 0.001 || v === 0) return fmt(v, 3); const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(1) + ' × 10' + String(e).replace(/[-0-9]/g, c => SUP['-0123456789'.indexOf(c)]); };
export default {
  id: 'euler-vs-rk4', group: 'Differential equations', title: 'Step methods', blurb: 'Euler drifts off an orbit; Runge-Kutta holds it.',
  create(k) {
    k.refGrid(2);
    const s = { h: 0, t: 0, k: 0, run: null }, v = new V3(), ring = [];
    for (let i = 0; i < 72; i++) { const a = 2 * Math.PI * i / 72, b = 2 * Math.PI * (i + 1) / 72; ring.push(SC * Math.cos(a), SC * Math.sin(a), 0.004, SC * Math.cos(b), SC * Math.sin(b), 0.004); }
    k.add(k.segs(ring, 0xffffff, 0.8)); k.ball(C.white, 0.11);
    const rail = k.rail(new V3(-1.5, -2, 0), new V3(1.5, -2, 0)), hd = k.handle(rail.at(U0), C.yellow, { constrain: rail.constrain });
    k.label('small steps', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(-1.5, -2, -0.25); k.label('big steps', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(1.5, -2, -0.25);
    const eul = k.dyn(NMAX, C.red, 1, true), track = k.dyn(NMAX, C.red, 0.35, true), rk = k.dyn(NMAX, C.green, 1, true), stem = k.dyn(2, C.red, 0.6), pe = k.ball(C.red, 0.08), pr = k.ball(C.green, 0.08), pt = k.ball(C.white, 0.045);
    function redraw() {                                 // both whole paths; Euler's is lifted by the energy it has gained
      const r = s.run = simulate(s.h); for (let i = 0; i <= r.n; i++) { const e = r.eu[i], q = r.rk[i]; eul.put(i, v.set(SC * e[0], SC * e[1], Math.min(1.9, HS * r.errE[i]))); track.put(i, v.set(SC * e[0], SC * e[1], 0.004)); rk.put(i, v.set(SC * q[0], SC * q[1], 0.02)); }
    }
    s.h = hOf(U0); redraw();
    return {
      hint: 'Slide the yellow ball to change the step size. Red is Euler, green is Runge-Kutta, white is the true orbit.',
      buttons: [{ label: () => 'Run again', act: () => { s.t = 0; } }],
      s, hd,
      chart: () => ({ title: 'Energy error after each step', xlabel: 'Step', ylabel: 'Energy error', log: true, ymin: 1e-10, ymax: 1, xmax: s.run.n,
        series: [{ name: 'Euler', color: css(C.red), ys: s.run.errE, n: s.k + 1 }, { name: 'Runge-Kutta', color: css(C.green), ys: s.run.errR, n: s.k + 1 }] }),
      update(dt) {
        const h = hOf(rail.t(hd.p)); if (h !== s.h) { s.h = h; redraw(); }
        const r = s.run; s.t = hd.held || s.t > TT + 3 ? 0 : s.t + dt * RATE; s.k = hd.held ? r.n : Math.min(r.n, Math.floor(s.t / s.h + 1e-9));
        const ke = Math.min(s.k, r.gone - 1), e = r.eu[ke], q = r.rk[s.k]; eul.flush(ke + 1); track.flush(ke + 1); rk.flush(s.k + 1);
        pe.position.set(SC * e[0], SC * e[1], Math.min(1.9, HS * r.errE[ke])); pr.position.set(SC * q[0], SC * q[1], 0.02); pt.position.set(SC * Math.cos(s.k * s.h), SC * Math.sin(s.k * s.h), 0.004);
        stem.put(0, pe.position); stem.put(1, v.set(pe.position.x, pe.position.y, 0)); stem.flush(); k.dirty();
      },
      draw(x) {
        const r = s.run, e = r.eu[s.k], q = r.rk[s.k], row = (label, a, b, y) => { x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillStyle = css(C.red); x.fillText(a, 330, y); x.fillStyle = css(C.green); x.fillText(b, 510, y); };
        x.font = '38px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Step size', 44, 150); x.fillText(fmt(s.h, 3) + '   (' + Math.round(2 * Math.PI / s.h) + ' steps a turn)', 330, 150);
        x.fillStyle = '#e8eaee'; x.fillText('Steps taken', 44, 202); x.fillText(s.k + ' of ' + r.n, 330, 202);
        row('', 'Euler', 'Runge-Kutta', 266); row('Distance', fmt(Math.hypot(e[0], e[1]), 3), fmt(Math.hypot(q[0], q[1]), 5), 318); row('Energy error', sci(r.errE[s.k]), sci(r.errR[s.k]), 370);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Both planets should stay on the white circle, at', 'distance 1. Each Euler step runs along the tangent,', 'lands outside the curve and gains energy: the height', 'of the red path is the energy gained. Runge-Kutta', s.k >= r.gone ? 'tests the slope four times a step. Euler has left.' : 'tests the slope four times in every step.'].forEach((l, i) => x.fillText(l, 44, 436 + 38 * i));
      },
      reset() { hd.p.copy(rail.at(U0)); s.t = 0; k.dirty(); },
      test(T) {
        const o = {}, h = s.h, r = s.run, off = (st, t) => Math.hypot(st[0] - Math.cos(t), st[1] - Math.sin(t)), at = (stepper, hh, t) => { let st = [1, 0, 0, 1]; for (let i = 0; i < Math.round(t / hh); i++) st = stepper(st, hh); return off(st, t); };
        o.first_euler_step = T.near(h, hOf(U0), 1e-12) && T.near(r.errE[1], (1 + h * h) / 2 - 1 / Math.sqrt(1 + h * h) + 0.5, 1e-12) && T.near(r.eu[1][0] * r.eu[1][3] - r.eu[1][1] * r.eu[1][2], 1 + h * h, 1e-12);
        o.euler_gains_energy_every_step = [0.02, h, 0.2].every(hh => simulate(hh).errE.every((e, i, a) => i === 0 || e > a[i - 1]));
        o.runge_kutta_holds_the_circle = off(r.rk[r.n], r.n * h) < 1e-4 && Math.max(...r.errR) < 1e-6 && off(r.eu[r.n], r.n * h) > 1 && Math.hypot(r.eu[r.n][0], r.eu[r.n][1]) > 1.5;
        const e1 = at(eulerStep, 0.01, 2) / at(eulerStep, 0.005, 2), e4 = at(rk4Step, 0.1, 2) / at(rk4Step, 0.05, 2); o.half_the_step = e1 > 1.8 && e1 < 2.2 && e4 > 13 && e4 < 19;
        T.step(60); o.steps_follow_the_clock = T.near(s.t, 62 / 60 * RATE, 1e-9) && s.k === Math.floor(s.t / h + 1e-9) && T.near(Math.hypot(pt.position.x, pt.position.y), SC, 1e-9) && T.near(pr.position.x, SC * r.rk[s.k][0], 1e-9) && T.near(pe.position.z, HS * r.errE[s.k], 1e-9);
        T.dragTo(hd, new V3(-9, 0, 1), false); o.small_steps = T.near(s.h, 0.02, 1e-12) && hd.p.y === -2 && hd.p.z === 0 && s.k === s.run.n && s.run.n === 942 && s.run.gone > 942; const small = s.run.errE[314];
        T.release(); T.dragTo(hd, new V3(9, 0, 0), false); o.big_steps_leave = T.near(s.h, 0.2, 1e-12) && s.run.gone < 40 && s.run.errE[31] > 3 * small && s.run.errR[31] < 1e-4; T.release();
        T.step(30); T.press(0); o.run_again = T.near(s.t, RATE / 60, 1e-9) && s.k === 0;
        return o;
      },
    };
  },
};
