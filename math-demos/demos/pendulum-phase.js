// A pendulum, θ″ = −sin θ, beside its phase plane: angle across, angular speed in depth. Below energy 1 the state
// circles the rest point and the pendulum swings; above it the state runs across and the pendulum turns over the top.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, PI = Math.PI, SXC = 1.7 / PI, SYC = 0.63, EMAX = 3.2, LEN = 0.8, PIV = new V3(0, 2, 1.15), SPEED = 1.5, START = [1, 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const energy = (th, w) => w * w / 2 - Math.cos(th);            // −1 hanging at rest; exactly 1 is needed to reach the top
export function step(th, w, h) {                                      // one Runge-Kutta step of θ′ = ω, ω′ = −sin θ
  const a1 = w, b1 = -Math.sin(th), a2 = w + h * b1 / 2, b2 = -Math.sin(th + h * a1 / 2), a3 = w + h * b2 / 2, b3 = -Math.sin(th + h * a2 / 2), a4 = w + h * b3, b4 = -Math.sin(th + h * a3);
  return [th + h * (a1 + 2 * a2 + 2 * a3 + a4) / 6, w + h * (b1 + 2 * b2 + 2 * b3 + b4) / 6];
}
const agm = (a, b) => { for (let i = 0; i < 40; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return a; };
// The time of one swing there and back (E < 1) or of one full turn (E > 1): elliptic integrals, by the arithmetic-geometric mean.
export function period(E) { if (E < 1) return 2 * PI / agm(1, Math.sqrt((1 - E) / 2)); const k2 = 2 / (E + 1); return Math.sqrt(k2) * PI / agm(1, Math.sqrt(1 - k2)); }
// The path with energy exactly 1 that leaves the bottom at time 0: it climbs toward the top for ever.
export const climb = t => [4 * Math.atan(Math.exp(t)) - PI, 2 / Math.cosh(t)];
// Points of the level curve of energy E on one side (sign) of the plane, as [θ, ω] pairs.
function level(E, sign, n = 80) { const m = E < 1 ? Math.acos(-E) : PI, out = []; for (let i = 0; i <= n; i++) { const th = E < 1 ? m * Math.sin(-PI / 2 + PI * i / n) : -PI + 2 * PI * i / n; out.push([th, sign * Math.sqrt(Math.max(0, 2 * (E + Math.cos(th))))]); } return out; }
export default {
  id: 'pendulum-phase', group: 'Differential equations', title: 'Pendulum phase space', blurb: 'Swing or turn: the separatrix divides them.',
  create(k) {
    k.refGrid(2);
    const s = { th: START[0], w: START[1], E: 0, kind: 'swing', sep: false, tau: 0, key: '' }, v = new V3();
    const flat = E => { const p = []; for (const sg of [1, -1]) { const q = level(E, sg); for (let i = 0; i < q.length - 1; i++) p.push(q[i][0] * SXC, q[i][1] * SYC, 0.01, q[i + 1][0] * SXC, q[i + 1][1] * SYC, 0.01); } return p; };
    k.add(k.segs([-0.5, 0.2, 2, EMAX].flatMap(flat), 0x9aa3b2, 0.55)); k.add(k.segs(flat(1), C.pink, 1));
    const ring = []; for (let i = 0; i < 48; i++) { const a = 2 * PI * i / 48, b = 2 * PI * (i + 1) / 48; ring.push(LEN * Math.sin(a), PIV.y, PIV.z - LEN * Math.cos(a), LEN * Math.sin(b), PIV.y, PIV.z - LEN * Math.cos(b)); }
    k.add(k.segs(ring, 0x9aa3b2, 0.35)); k.ball(C.grey, 0.05).position.copy(PIV); k.ball(C.white, 0.045).position.set(0, 0, 0.02); [-1.7, 1.7].forEach(x => { k.ball(C.pink, 0.05).position.set(x, 0, 0.02); k.label('top', css(C.pink), { size: 0.55, upright: true }).position.set(x, 0, 0.3); });
    k.label('angle', '#9aa3b2', { size: 0.6, upright: true }).position.set(1.5, -2.05, 0.2); k.label('speed', '#9aa3b2', { size: 0.6, upright: true }).position.set(-2.15, 1.3, 0.25);
    // the state stays on the plane, and below the largest energy whose path fits on it
    const onPlane = p => { const th = clamp(p.x / SXC, -PI, PI), m = Math.sqrt(2 * (EMAX + Math.cos(th))); return p.set(th * SXC, clamp(p.y / SYC, -m, m) * SYC, 0.02); };
    const ball = k.handle(new V3(START[0] * SXC, START[1] * SYC, 0.02), C.yellow, { radius: 0.11, solid: true, constrain: onPlane });
    const path = [k.dyn(81, C.yellow, 1, true), k.dyn(81, C.yellow, 1, true)], rod = k.dyn(2, 0xffffff, 0.9), bob = k.ball(C.yellow, 0.12);
    return {
      hint: 'Grab the yellow ball: across sets the angle, depth sets the push. Let go and it follows its path.',
      buttons: [{ label: () => 'Just to the top', act: () => { s.sep = true; s.tau = 0; } }],
      s, ball, bob,
      update(dt) {
        if (ball.held) { s.th = ball.p.x / SXC; s.w = ball.p.y / SYC; s.sep = false; }
        else if (s.sep) { s.tau += dt * SPEED;[s.th, s.w] = climb(s.tau); }
        else { for (let i = 0; i < 4; i++) [s.th, s.w] = step(s.th, s.w, dt * SPEED / 4); if (s.th > PI) s.th -= 2 * PI; else if (s.th < -PI) s.th += 2 * PI; }
        if (!ball.held) ball.p.set(s.th * SXC, s.w * SYC, 0.02);
        s.E = s.sep ? 1 : energy(s.th, s.w); s.kind = s.sep ? 'top' : s.E < -1 + 1e-9 ? 'rest' : s.E < 1 ? 'swing' : 'turn';
        const key = s.E.toFixed(7) + (s.E >= 1 ? Math.sign(s.w) : ''); if (key !== s.key) { s.key = key;        // the level curve of this energy
          [1, -1].forEach((sg, j) => { const on = s.E < 1 || sg === (s.w < 0 ? -1 : 1), q = on ? level(s.E, sg) : []; q.forEach((c, i) => path[j].put(i, v.set(c[0] * SXC, c[1] * SYC, 0.025))); path[j].flush(q.length); }); }
        bob.position.set(PIV.x + LEN * Math.sin(s.th), PIV.y, PIV.z - LEN * Math.cos(s.th)); rod.put(0, PIV); rod.put(1, bob.position); rod.flush(); k.dirty();
      },
      draw(x) {
        const P = period(s.E), row = (label, text, y, note) => { x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(label, 44, y); x.fillText(text, 420, y); if (note) { x.font = '26px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText(note, 548, y - 2); } };
        x.font = '48px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText({ swing: 'It swings to and fro', turn: 'It turns over the top', top: 'It only just reaches the top', rest: 'It hangs at rest' }[s.kind], 44, 160);
        row('Angle from hanging', Math.round(s.th * 180 / PI) + '°', 226); row('Angular speed', fmt(s.w), 278); row('Energy', fmt(s.E), 330, 'top needs 1.00');
        row(s.kind === 'turn' ? 'One turn takes' : 'One swing takes', s.kind === 'top' ? 'for ever' : fmt(P), 382, s.kind === 'swing' ? 'tiny swings ' + fmt(2 * PI) : '');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ({ swing: ['Below energy 1 the path in the phase plane is a loop', 'round the rest point: the pendulum swings between', 'two turning angles. Wider swings take longer.'],
          turn: ['Above energy 1 the speed never reaches zero. The', 'path runs right across the plane, off one edge and', 'back on at the other: the pendulum turns one way.'],
          top: ['With energy exactly 1 the pendulum climbs toward the', 'top, slowing all the way, and never arrives. Its path,', 'the pink separatrix, divides swinging from turning.'],
          rest: ['Hanging still at the bottom: the rest point at the', 'centre of the phase plane. Give it a push.'] })[s.kind].forEach((l, i) => x.fillText(l, 44, 450 + 38 * i));
      },
      reset() { s.th = START[0]; s.w = START[1]; s.sep = false; s.tau = 0; ball.p.set(s.th * SXC, s.w * SYC, 0.02); k.dirty(); },
      test(T) {
        const o = {}, run = (th, w, t) => { const n = Math.ceil(t / 0.001), h = t / n; for (let i = 0; i < n; i++) [th, w] = step(th, w, h); return [th, w]; }, E0 = energy(...START);
        T.step(100); o.energy_kept = T.near(s.E, E0, 1e-7) && s.kind === 'swing' && Math.abs(s.th) <= 1 + 1e-6;
        o.bob_follows_the_angle = T.near(bob.position.x, LEN * Math.sin(s.th), 1e-9) && T.near(bob.position.z, PIV.z - LEN * Math.cos(s.th), 1e-9) && T.near(ball.p.x, s.th * SXC, 1e-9) && T.near(ball.p.y, s.w * SYC, 1e-9);
        o.tiny_swing_takes_two_pi = T.near(period(energy(0.001, 0)), 2 * PI, 1e-5);
        let P = period(energy(2.5, 0)), q = run(2.5, 0, P); o.wide_swing_returns_on_time = P > 9 && Math.hypot(q[0] - 2.5, q[1]) < 1e-6;
        P = period(energy(0, 2.5)); q = run(0, 2.5, P); o.one_turn_on_time = T.near(q[0], 2 * PI, 1e-6) && T.near(q[1], 2.5, 1e-6);
        T.dragTo(ball, new V3(0, 1.95 * SYC, 1)); T.step(); o.just_below_swings = s.kind === 'swing' && ball.p.z === 0.02;
        T.dragTo(ball, new V3(0, 2.05 * SYC, 0)); T.step(); o.just_above_turns = s.kind === 'turn';
        T.dragTo(ball, new V3(2.8 * SXC, 0.6 * SYC, 0)); const E1 = energy(2.8, 0.6); let slow = 9; for (let i = 0; i < 60; i++) { T.step(); slow = Math.min(slow, s.w); }
        o.turning_never_stops = E1 > 1 && T.near(slow, Math.sqrt(2 * (E1 - 1)), 2e-3) && T.near(s.E, E1, 1e-6) && s.th < 0 && s.kind === 'turn';
        T.press(0); q = run(0, 2, 1.5); const c = climb(1.5); o.separatrix = s.sep && s.E === 1 && s.kind === 'top' && T.near(energy(...climb(0.7)), 1, 1e-12) && T.near(energy(...climb(-2)), 1, 1e-12) && Math.hypot(q[0] - c[0], q[1] - c[1]) < 1e-8;
        T.step(200); o.never_reaches_the_top = s.th < PI && s.th > 3.05 && s.w > 0 && bob.position.z > PIV.z + LEN - 1e-3;
        T.dragTo(ball, new V3(9, 9, 5)); o.kept_on_the_plane = T.near(ball.p.x, 1.7, 1e-9) && ball.p.z === 0.02 && T.near(energy(s.th, s.w), EMAX, 1e-9) && !s.sep;
        return o;
      },
    };
  },
};
