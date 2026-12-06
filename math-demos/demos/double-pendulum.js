// Two double pendulums let go from rest under the same rule, the pink one with its lower arm 0.001 radian further round.
// They swing as one for a while and then part for good. The lines running back are the paths of the two lower bobs through
// time, so the place where they split can be seen. A low start is regular and the two never part.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, G = 9.81, LD = 0.95, H = 1 / 480, GAP = 1e-3, Y0 = -1.2, NT = 720, DY = 3 / NT, START = [2.0, 2.5];
// The state is [a, b, a', b']: the two arms' angles from straight down and their rates. Equal bobs, arms 1 metre long.
const deriv = (p, o) => { const a = p[0], b = p[1], wa = p[2], wb = p[3], d = a - b, den = 3 - Math.cos(2 * d);
  o[0] = wa; o[1] = wb; o[2] = (-3 * G * Math.sin(a) - G * Math.sin(a - 2 * b) - 2 * Math.sin(d) * (wb * wb + wa * wa * Math.cos(d))) / den;
  o[3] = 2 * Math.sin(d) * (2 * wa * wa + 2 * G * Math.cos(a) + wb * wb * Math.cos(d)) / den; };
const k1 = [0, 0, 0, 0], k2 = [0, 0, 0, 0], k3 = [0, 0, 0, 0], k4 = [0, 0, 0, 0], tmp = [0, 0, 0, 0];
export function rk4(p, h = H) {
  deriv(p, k1); for (let i = 0; i < 4; i++) tmp[i] = p[i] + h / 2 * k1[i]; deriv(tmp, k2); for (let i = 0; i < 4; i++) tmp[i] = p[i] + h / 2 * k2[i]; deriv(tmp, k3);
  for (let i = 0; i < 4; i++) tmp[i] = p[i] + h * k3[i]; deriv(tmp, k4); for (let i = 0; i < 4; i++) p[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); return p;
}
// The distance between the lower bobs of two pendulums, in arm lengths.
export const apart = (p, q) => Math.hypot(Math.sin(p[0]) + Math.sin(p[1]) - Math.sin(q[0]) - Math.sin(q[1]), Math.cos(p[0]) + Math.cos(p[1]) - Math.cos(q[0]) - Math.cos(q[1]));
export default {
  id: 'double-pendulum', group: 'Dynamics', title: 'Double pendulum', blurb: 'Two pendulums start a hair apart, then part.',
  create(k) {
    const P = new V3(0, Y0, 0), A = [0, 0, 0, 0], B = [0, 0, 0, 0], s = { t: 0, sep: 0, max: 0, play: true, start: START.slice(), hist: [] };
    const ring = c => v => { v.sub(c()); v.y = 0; if (v.lengthSq() < 1e-9) v.set(0, 0, -1); return v.setLength(LD).add(c()); };
    const h1 = k.handle(new V3(), C.blue, { radius: 0.13, solid: true, constrain: ring(() => P) }), h2 = k.handle(new V3(), C.blue, { radius: 0.13, solid: true, constrain: ring(() => h1.p) });
    const armA = k.dyn(3, C.blue, 1, true), armB = k.dyn(3, C.pink, 1, true), ta = k.dyn(NT, C.blue, 0.75, true), tb = k.dyn(NT, C.pink, 0.75, true);
    const b1 = k.ball(C.pink, 0.09), b2 = k.ball(C.pink, 0.09), a1 = new V3(), a2 = new V3(), v = new V3(), buf = new Float32Array(NT * 4); k.ball(C.white, 0.05).position.copy(P);
    k.add(k.segs([-2, Y0, -2, 2, Y0, -2, -2, 1.8, -2, 2, 1.8, -2, -2, Y0, -2, -2, 1.8, -2, 2, Y0, -2, 2, 1.8, -2], 0x9aa3b2, 0.25));
    let acc = 0, sub = 0, head = 0, n = 0;
    const tip = (p, c1, c2) => { c1.set(LD * Math.sin(p[0]), Y0, -LD * Math.cos(p[0])); c2.set(c1.x + LD * Math.sin(p[1]), Y0, c1.z - LD * Math.cos(p[1])); };
    const record = () => { head = (head + 1) % NT; n = Math.min(NT, n + 1); buf.set([LD * (Math.sin(A[0]) + Math.sin(A[1])), -LD * (Math.cos(A[0]) + Math.cos(A[1])), LD * (Math.sin(B[0]) + Math.sin(B[1])), -LD * (Math.cos(B[0]) + Math.cos(B[1]))], head * 4); };
    function restart(a, b) { A[0] = B[0] = a; A[1] = b; B[1] = b + GAP; A[2] = A[3] = B[2] = B[3] = 0; s.start = [a, b]; s.t = 0; s.max = 0; s.hist = [apart(A, B)]; acc = 0; sub = 0; n = 0; record(); k.dirty(); }
    restart(...START);
    return {
      hint: 'Grab either blue ball, set the arms and let go. Both pendulums start again from there.',
      buttons: [{ label: () => 'Start again', act: () => restart(...s.start) }, { label: () => s.play ? 'Pause' : 'Play', act: () => { s.play = !s.play; } }],
      s, A, B, h1, h2,
      chart: () => ({ title: 'Distance between the lower bobs', xlabel: 'Seconds', ylabel: 'Distance in arm lengths', log: true, ymin: 1e-4, ymax: 10, xstep: 0.1, xmax: Math.max(200, s.hist.length - 1),
        series: [{ name: 'Blue bob to pink bob', color: css(C.pink), ys: s.hist }], lines: [{ y: 4, color: '#9aa3b2', name: 'Farthest two bobs can be' }] }),
      update(dt) {
        if (h1.held || h2.held) { let a = A[0], b = A[1]; if (h1.held) a = Math.atan2(h1.p.x, -h1.p.z); if (h2.held) b = Math.atan2(h2.p.x - h1.p.x, h1.p.z - h2.p.z); restart(a, b); }
        else if (s.play) { acc += dt; let m = 0; while (acc >= H && m++ < 40) { acc -= H; rk4(A); rk4(B); s.t += H; if (++sub % 4 === 0) record(); } if (acc >= H) acc = 0; }
        tip(A, a1, a2); if (!h1.held) h1.p.copy(a1); if (!h2.held) h2.p.copy(a2); armA.put(0, P); armA.put(1, a1); armA.put(2, a2); armA.flush();
        tip(B, b1.position, b2.position); armB.put(0, P); armB.put(1, b1.position); armB.put(2, b2.position); armB.flush();
        s.sep = apart(A, B); s.max = Math.max(s.max, s.sep); while (s.hist.length < 600 && s.t >= s.hist.length * 0.1 - 1e-9) s.hist.push(s.sep);
        for (let i = 0; i < n; i++) { const j = ((head - i + NT) % NT) * 4; ta.put(i, v.set(buf[j], Y0 + i * DY, buf[j + 1])); tb.put(i, v.set(buf[j + 2], Y0 + i * DY, buf[j + 3])); }
        ta.flush(n); tb.flush(n); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 490, y); }, deg = a => Math.round(a * 180 / Math.PI) + '°';
        row('Time', fmt(s.t, 1) + ' s', 150); row('Upper arm at the start', deg(s.start[0]), 204, css(C.blue)); row('Lower arm at the start', deg(s.start[1]), 258, css(C.blue));
        row('Pink lower arm starts', fmt(GAP * 180 / Math.PI) + '° further', 312, css(C.pink)); row('Lower bobs apart now', fmt(s.sep, 3), 366, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (h1.held || h2.held ? ['Angles are measured from straight down. Let go, and', 'both pendulums fall from rest under the same rule.', 'The pink one hides behind the blue one at first.']
          : s.max >= 0.05 ? ['The tiny difference grew until the two parted. From', 'here on the blue pendulum says nothing about where', 'the pink one is: the motion is chaotic. Distances are', 'in arm lengths, and the lines running back are time.']
          : s.t > 20 ? ['From this low start the swing is regular, and the', 'gap stays small however long it runs. Chaos needs', 'more energy: lift the arms higher and let go again.']
          : ['Both follow the same rule from almost the same start,', 'and so far they move as one. The lines running back', 'are the paths of the two lower bobs through time.']).forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
      },
      reset() { s.play = true; restart(...START); },
      test(T) {
        const o = {}, run = (p, secs) => { for (let i = 0; i < Math.round(secs / H); i++) rk4(p); return p; };
        // the energy from the bobs' positions and speeds, which the rule of motion never mentions
        const E = p => { const [a, b, wa, wb] = p, vx1 = wa * Math.cos(a), vz1 = wa * Math.sin(a), vx2 = vx1 + wb * Math.cos(b), vz2 = vz1 + wb * Math.sin(b); return 0.5 * (vx1 * vx1 + vz1 * vz1 + vx2 * vx2 + vz2 * vz2) + G * (-2 * Math.cos(a) - Math.cos(b)); };
        o.starts_a_hair_apart = s.t > 0 && s.t < 0.05 && s.sep < 2 * GAP && T.near(apart([2, 2.5, 0, 0], [2, 2.5 + GAP, 0, 0]), 2 * Math.sin(GAP / 2), 1e-9);
        const e0 = E([...START, 0, 0]), far = run([...START, 0, 0], 20); o.energy_kept = Math.abs(E(far) - e0) < 1e-4 && Math.abs(far[2]) + Math.abs(far[3]) > 0.1;
        const w1 = Math.sqrt((2 - Math.SQRT2) * G), w2 = Math.sqrt((2 + Math.SQRT2) * G), m1 = run([1e-3, 1e-3 * Math.SQRT2, 0, 0], 1), m2 = run([1e-3, -1e-3 * Math.SQRT2, 0, 0], 1);
        o.slow_small_swing = T.near(m1[0], 1e-3 * Math.cos(w1), 1e-7) && T.near(m1[1], 1e-3 * Math.SQRT2 * Math.cos(w1), 1e-7); o.fast_small_swing = T.near(m2[0], 1e-3 * Math.cos(w2), 1e-7) && T.near(m2[1], -1e-3 * Math.SQRT2 * Math.cos(w2), 1e-7);
        o.high_start_parts = apart(far, run([START[0], START[1] + GAP, 0, 0], 20)) > 0.3; o.low_start_stays_together = apart(run([0.3, 0.3, 0, 0], 20), run([0.3, 0.3 + GAP, 0, 0], 20)) < 0.01;
        T.step(115); const ref = run([...START, 0, 0], s.t); o.runs_the_rule = T.near(s.t, 1.95, 0.02) && T.near(A[0], ref[0], 1e-9) && T.near(A[1], ref[1], 1e-9) && s.hist.length === 20 && T.near(s.hist[0], 2 * Math.sin(GAP / 2), 1e-9);
        T.press(1); const t0 = s.t; T.step(5); o.pauses = !s.play && s.t === t0; T.press(1);
        T.dragTo(h1, new V3(5, 3, 0), false); o.held_on_circle = T.near(h1.p.distanceTo(P), LD, 1e-6) && T.near(h1.p.y, Y0) && T.near(A[0], Math.PI / 2, 1e-6) && s.t === 0 && A[2] === 0 && T.near(h2.p.distanceTo(h1.p), LD, 1e-6); T.release();
        T.dragTo(h2, new V3(h1.p.x, Y0, 9), false); o.lower_arm_set = T.near(A[1], Math.PI, 1e-6) && T.near(B[1] - A[1], GAP, 1e-12) && T.near(s.sep, 2 * Math.sin(GAP / 2), 1e-9); T.release();
        T.press(0); T.step(3); o.start_again = s.t > 0 && s.t < 0.1 && T.near(s.start[0], Math.PI / 2, 1e-6);
        return o;
      },
    };
  },
};
