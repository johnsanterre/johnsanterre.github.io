// A plucked string, u_tt = c² u_xx with both ends fixed. Let go, and the pluck splits into two copies of half the
// height that travel in opposite directions. The string is their sum, and each copy comes back upside down from an end.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 160, YB = 0.9, A0 = 1, H0 = 1.2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const L = 4, SPEED = 2;                          // the string's length, and the wave speed in units a second
// The pluck: straight lines from the ends up to height h at the place a.
export const pluck = (a, h, x) => x <= 0 || x >= L ? 0 : x < a ? h * x / a : h * (L - x) / (L - a);
// The same shape carried on past the ends, turned upside down at each end, so that it repeats every 2L.
export const carried = (a, h, x) => { x = ((x % (2 * L)) + 2 * L) % (2 * L); return x <= L ? pluck(a, h, x) : -pluck(a, h, 2 * L - x); };
// d'Alembert: after the waves have gone a distance d, the string is half the shape moved right plus half moved left.
export const string = (a, h, x, d) => (carried(a, h, x - d) + carried(a, h, x + d)) / 2;
export default {
  id: 'wave-string', group: 'Differential equations', title: 'Wave on a string', blurb: 'A pluck splits into two travelling halves.',
  create(k) {
    k.refGrid(2);
    const s = { a: A0, h: H0, d: 0, paused: false }, v = new V3();
    const onString = p => p.set(clamp(p.x, -1.6, 1.6), 0, clamp(p.z, -1.4, 1.4));
    const grip = k.handle(new V3(A0 - 2, 0, H0), C.yellow, { radius: 0.13, constrain: onString });
    const mid = k.dyn(M + 1, C.yellow, 1, true), right = k.dyn(M + 1, C.blue, 1, true), left = k.dyn(M + 1, C.pink, 1, true);
    k.add(k.segs([-2, -YB, 0, -2, YB, 0, 2, -YB, 0, 2, YB, 0, -2, YB, 0, 2, YB, 0, -2, -YB, 0, 2, -YB, 0], 0xffffff, 0.45)); [-2, 2].forEach(x => k.ball(C.grey, 0.07).position.set(x, 0, 0));
    const ar = k.arrow(C.blue, { shaft: 0.025, head: 0.18, headR: 0.07 }), al = k.arrow(C.pink, { shaft: 0.025, head: 0.18, headR: 0.07 });
    ar.set(new V3(-0.35, YB, 1.0), new V3(0.35, YB, 1.0)); al.set(new V3(0.35, -YB, 1.0), new V3(-0.35, -YB, 1.0));
    return {
      hint: 'Grab the yellow ball, pull the string to a point and let go. Blue goes right, pink goes left.',
      buttons: [{ label: () => s.paused ? 'Go' : 'Pause', act: () => { s.paused = !s.paused; } }, { label: () => 'Pluck again', act: () => { s.d = 0; } }],
      s, grip, mid, right, left,
      update(dt) {
        if (grip.held) { s.a = grip.p.x + 2; s.h = grip.p.z; s.d = 0; } else { if (!s.paused) s.d += SPEED * dt; grip.p.set(s.a - 2, 0, string(s.a, s.h, s.a, s.d)); }
        for (let i = 0; i <= M; i++) { const x = L * i / M, r = carried(s.a, s.h, x - s.d) / 2, l = carried(s.a, s.h, x + s.d) / 2; mid.put(i, v.set(x - 2, 0, r + l)); right.put(i, v.set(x - 2, YB, r)); left.put(i, v.set(x - 2, -YB, l)); }
        mid.flush(); right.flush(); left.flush(); k.dirty();
      },
      draw(x) {
        const trip = 2 * L / SPEED, t = s.d / SPEED, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 400, y); };
        row('Plucked at', Math.round(100 * s.a / L) + '% of the length', 150, css(C.yellow)); row('Pluck height', fmt(s.h), 202, css(C.yellow)); row('Height of each half', fmt(s.h / 2), 254);
        row('Time since release', fmt(t) + ' s', 306); row('A round trip takes', fmt(trip) + ' s', 358);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (grip.held ? ['Let go, and the pluck splits into two copies of half', 'the height: blue at the back, pink at the front.']
          : ['The blue half travels right and the pink half left,', 'both at ' + fmt(SPEED) + ' units a second, keeping their shape. The', 'yellow string is their sum at every moment. A half', 'that reaches a fixed end comes back upside down, and', 'after one round trip the pluck is whole again.']).forEach((l, i) => x.fillText(l, 44, 426 + 38 * i));
      },
      reset() { s.a = A0; s.h = H0; s.d = 0; s.paused = false; grip.p.set(A0 - 2, 0, H0); k.dirty(); },
      test(T) {
        const o = {}, z = (line, i) => line.arr[i * 3 + 2];
        // an independent answer: the standing-wave (Fourier) sum for a plucked string
        const sum = (a, h, x, d) => { let u = 0; for (let n = 1; n <= 4000; n++) u += 2 * h * L * L / (Math.PI ** 2 * n * n * a * (L - a)) * Math.sin(n * Math.PI * a / L) * Math.sin(n * Math.PI * x / L) * Math.cos(n * Math.PI * d / L); return u; };
        o.matches_the_standing_wave_sum = [[1, 1.2, 0.7, 0], [1, 1.2, 2.9, 1.3], [2.6, -0.8, 1.1, 3.7], [0.5, 1, 3.3, 6.2], [1, 1.2, 2, 11]].every(([a, h, x, d]) => Math.abs(string(a, h, x, d) - sum(a, h, x, d)) < 1e-3);
        T.step(28); o.half_second_in = T.near(s.d, 1, 1e-9) && T.near(z(right, 80), H0 / 2, 1e-6) && T.near(z(left, 0), H0 / 2, 1e-6) && T.near(z(right, 0), -H0 / 2, 1e-6) && T.near(z(mid, 40), H0 / 3, 1e-6);
        let ok = true; for (let i = 0; i <= M; i++) if (Math.abs(z(right, i) + z(left, i) - z(mid, i)) > 1e-6) ok = false; o.string_is_the_sum_of_the_halves = ok && T.near(z(mid, 0), 0, 1e-9) && T.near(z(mid, M), 0, 1e-9);
        T.step(90); ok = T.near(s.d, L, 1e-9); for (let i = 0; i <= M; i++) if (Math.abs(z(mid, i) + pluck(A0, H0, L - L * i / M)) > 1e-6) ok = false; o.half_trip_is_upside_down = ok;
        ok = true; for (let x = 0; x <= L; x += 0.1) if (Math.abs(string(A0, H0, x, 2 * L) - pluck(A0, H0, x)) > 1e-12 || Math.abs(string(2.7, -0.6, x, 6 * L) - pluck(2.7, -0.6, x)) > 1e-12) ok = false; o.round_trip_restores_the_pluck = ok;
        o.ends_stay_fixed = [0.3, 1.7, 5.1].every(d => T.near(string(A0, H0, 0, d), 0, 1e-12) && T.near(string(A0, H0, L, d), 0, 1e-12));
        T.press(0); const d0 = s.d; T.step(20); o.pause = s.paused && s.d === d0; T.press(0); T.step(3); o.go = !s.paused && s.d > d0; T.press(1); o.pluck_again = T.near(s.d, SPEED / 60, 1e-9);
        T.dragTo(grip, new V3(0.5, 1, -0.9), false); T.step(3); o.held_is_a_triangle = s.d === 0 && grip.p.y === 0 && T.near(s.a, 2.5) && T.near(s.h, -0.9) && T.near(z(mid, 100), -0.9, 1e-6) && T.near(z(mid, 50), -0.45, 1e-6) && T.near(z(right, 100), -0.45, 1e-6);
        T.release(); T.dragTo(grip, new V3(9, 0, 9)); o.kept_in_reach = grip.p.x === 1.6 && grip.p.z === 1.4;
        return o;
      },
    };
  },
};
