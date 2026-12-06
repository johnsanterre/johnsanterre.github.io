// Damped oscillator: a mass on a spring with friction, x″ + 2ζω x′ + ω² x = 0, pulled aside and let go. The damping
// ratio ζ on the rail decides the motion: below 1 it rings, at 1 it returns fastest without overshoot, above 1 it creeps.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TMAX = 8, N = 96, X0 = 1.5, YM = -1, ZM = 0.45, Z_START = 0.25, WALL = -1.6, tapeY = t => -0.5 + 2.4 * t / TMAX;
export const W = 2;                                    // the natural frequency, in radians a second
// Position and velocity t seconds after release at rest from x0, for damping ratio z: the three textbook cases.
export function motion(z, x0, t, w = W) {
  if (z < 1) { const wd = w * Math.sqrt(1 - z * z), e = x0 * Math.exp(-z * w * t); return [e * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)), -e * w * w / wd * Math.sin(wd * t)]; }
  if (z === 1) { const e = x0 * Math.exp(-w * t); return [e * (1 + w * t), -e * w * w * t]; }
  const q = w * Math.sqrt(z * z - 1), r1 = -z * w + q, r2 = -z * w - q, e1 = Math.exp(r1 * t), e2 = Math.exp(r2 * t); return [x0 * (r1 * e2 - r2 * e1) / (r1 - r2), x0 * r1 * r2 * (e2 - e1) / (r1 - r2)];
}
// How fast the slowest part of the motion dies away (per second). It is largest at z = 1.
export const decay = (z, w = W) => z < 1 ? z * w : w * (z - Math.sqrt(z * z - 1));
export default {
  id: 'damped-oscillator', group: 'Differential equations', title: 'Damped oscillator', blurb: 'Set the friction: it rings, returns or creeps.',
  create(k) {
    k.refGrid(2);
    const s = { z: Z_START, x0: X0, t: 0, x: X0 }, v = new V3();
    const rail = k.rail(new V3(-1.5, -2, 0), new V3(1.5, -2, 0)), onRail = p => { rail.constrain(p); if (Math.abs(p.x) < 0.07) p.x = 0; return p; };
    const hz = k.handle(rail.at(Z_START / 2), C.yellow, { constrain: onRail });
    const mass = k.handle(new V3(X0, YM, ZM), C.pink, { radius: 0.2, solid: true, constrain: p => { p.set(Math.max(-1.1, Math.min(1.6, p.x)), YM, ZM); return p; } });
    k.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.7), new THREE.MeshLambertMaterial({ color: C.grey }))).position.set(WALL, YM, ZM);
    k.add(k.segs([0, YM, 0, 0, YM, 1, 0, -0.5, 0, 0, 1.9, 0, 0, -2.12, 0, 0, -1.88, 0], 0xffffff, 0.6));
    k.label('rest', '#e8eaee', { size: 0.6, upright: true }).position.set(0, YM, 1.15); k.label('critical', '#e8eaee', { size: 0.55, wide: 2, upright: true }).position.set(0, -2, 0.3);
    k.label('no friction', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(-1.5, -2, -0.25); k.label('heavy', '#9aa3b2', { size: 0.55, wide: 2, upright: true }).position.set(1.5, -2, -0.25);
    const spring = k.dyn(121, 0xffffff, 0.9, true), tape = k.dyn(N + 1, C.pink, 1, true), crit = k.dyn(N + 1, C.grey, 0.7, true), now = k.ball(C.pink, 0.07), link = k.dyn(2, C.pink, 0.5);
    for (let i = 0; i <= N; i++) crit.put(i, v.set(0, tapeY(i * TMAX / N), 0.01));
    const ys = new Array(N + 1).fill(0), yc = new Array(N + 1).fill(0); let drawn = '';
    return {
      hint: 'Slide the yellow ball to set the friction. Pull the pink mass aside and let go.',
      buttons: [{ label: () => 'Let go again', act: () => { s.t = 0; } }],
      s, hz, mass,
      chart: () => ({ title: 'Position against time', xlabel: 'Seconds since release', ylabel: 'Distance from rest', ymin: -2, ymax: 2, yn: 4, xmax: N, xticks: [0, 2, 4, 6, 8].map(t => ({ i: t * N / TMAX, label: String(t) })),
        series: [{ name: 'Critical friction', color: css(C.grey), ys: yc, faint: true }, { name: 'This friction', color: css(C.pink), ys, mark: Math.min(N, Math.round(s.t / TMAX * N)) }] }),
      update(dt) {
        const z = 2 * rail.t(hz.p); if (z !== s.z || hz.held) { s.z = z; s.t = 0; }
        if (mass.held) { s.x0 = mass.p.x; s.t = 0; } else s.t += dt;
        s.x = mass.held ? s.x0 : motion(s.z, s.x0, s.t)[0]; if (!mass.held) mass.p.set(s.x, YM, ZM);
        for (let i = 0; i <= 120; i++) { const u = i / 120, a = 24 * Math.PI * u; spring.put(i, v.set(WALL + 0.06 + (s.x - 0.26 - WALL) * u, YM + 0.13 * Math.cos(a), ZM + 0.13 * Math.sin(a))); } spring.flush();
        const key = s.z + ':' + s.x0; if (key !== drawn) { drawn = key;      // the whole future of this release, drawn on the floor behind the mass
          for (let i = 0; i <= N; i++) { const t = i * TMAX / N; ys[i] = motion(s.z, s.x0, t)[0]; yc[i] = motion(1, s.x0, t)[0]; tape.put(i, v.set(ys[i], tapeY(t), 0.02)); crit.arr[i * 3] = yc[i]; } tape.flush(); crit.flush(); }
        now.position.set(s.x, tapeY(Math.min(s.t, TMAX)), 0.02); link.put(0, now.position); link.put(1, v.set(s.x, YM, ZM)); link.flush(); k.dirty();
      },
      draw(x) {
        const z = s.z, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 390, y); };
        x.font = '50px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText(z === 0 ? 'No friction' : z < 1 ? 'Under-damped: it rings' : z === 1 ? 'Critically damped' : 'Over-damped: it creeps', 44, 160);
        row('Damping ratio ζ', fmt(z), 226, css(C.yellow)); row('Decay rate', fmt(decay(z)) + ' a second', 278); row('Time of one ring', z < 1 ? fmt(2 * Math.PI / (W * Math.sqrt(1 - z * z))) + ' s' : 'it does not ring', 330);
        row('Position now', fmt(s.x) + '   at ' + fmt(Math.min(s.t, 99), 1) + ' s', 382, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (z === 0 ? ['With no friction nothing is lost: the mass swings', 'for ever at the natural frequency.']
          : z < 1 ? ['Light friction: the mass overshoots the rest position', 'and rings. Each swing is smaller than the last by', 'the same factor.']
          : z === 1 ? ['Critical damping, ζ = 1, has the largest decay rate', 'there is. The mass comes home as fast as it can', 'without ever crossing the rest position.']
          : ['Heavy friction: the mass never overshoots, but the', 'friction itself holds it back. It creeps home more', 'slowly than at critical damping, the grey curve.']).forEach((l, i) => x.fillText(l, 44, 448 + 38 * i));
      },
      reset() { hz.p.copy(rail.at(Z_START / 2)); s.z = Z_START; s.x0 = X0; s.t = 0; mass.p.set(X0, YM, ZM); k.dirty(); },
      test(T) {
        const o = {};       // an independent answer: Runge-Kutta on x″ = −2zW x′ − W² x from rest at x0
        const rk = (z, x0, t) => { const f = q => [q[1], -2 * z * W * q[1] - W * W * q[0]], n = 4000, h = t / n, ax = (q, a, c) => [q[0] + c * a[0], q[1] + c * a[1]]; let q = [x0, 0];
          for (let i = 0; i < n; i++) { const a = f(q), b = f(ax(q, a, h / 2)), c = f(ax(q, b, h / 2)), d = f(ax(q, c, h)); q = [q[0] + h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), q[1] + h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])]; } return q; };
        const same = (z, t) => { const a = motion(z, 1.2, t), b = rk(z, 1.2, t); return Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-8; }, never = z => { for (let t = 0.05; t < 12; t += 0.05) if (motion(z, 1, t)[0] <= 0) return false; return true; };
        o.formula_matches_runge_kutta = [0, 0.25, 0.7, 1, 1.4, 2].every(z => same(z, 0.8) && same(z, 3.1));
        T.step(30); o.runs_from_release = T.near(s.z, Z_START, 1e-12) && T.near(s.t, 32 / 60, 1e-9) && T.near(mass.p.x, rk(Z_START, X0, 32 / 60)[0], 1e-8);
        const wd = W * Math.sqrt(1 - 0.0625), ring = 2 * Math.PI / wd; o.rings_and_shrinks = motion(0.25, 1, ring / 2)[0] < 0 && T.near(motion(0.25, 1, 1 + ring)[0], motion(0.25, 1, 1)[0] * Math.exp(-0.25 * W * ring), 1e-12);
        T.dragTo(hz, new V3(0.05, 0, 1)); T.step(); o.critical = s.z === 1 && hz.p.y === -2 && hz.p.z === 0 && never(1) && T.near(decay(1), W);
        let best = 0; for (let z = 0; z <= 2.0001; z += 0.01) if (decay(z) > decay(best)) best = z; o.critical_decays_fastest = T.near(best, 1, 1e-9);
        T.dragTo(hz, new V3(1.2, -2, 0)); T.step(); o.over_damped_creeps = T.near(s.z, 1.8) && never(s.z) && motion(s.z, 1, 4)[0] > 3 * motion(1, 1, 4)[0] && T.near(decay(s.z), W * (s.z - Math.sqrt(s.z * s.z - 1)));
        T.dragTo(mass, new V3(-1.3, 0, 2), false); T.step(5); o.mass_held = s.t === 0 && T.near(mass.p.x, -1.1) && mass.p.y === YM && mass.p.z === ZM && s.x0 === mass.p.x;
        T.release(); T.step(60); o.released_mass = T.near(s.t, 1, 1e-9) && T.near(mass.p.x, rk(s.z, -1.1, 1)[0], 1e-8); T.press(0); o.let_go_again = T.near(s.t, 1 / 60, 1e-9) && ys.length === N + 1 && T.near(ys[24], rk(s.z, -1.1, 2)[0], 1e-8);
        return o;
      },
    };
  },
};
