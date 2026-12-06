// The Rössler flow x' = −y − z, y' = x + a y, z' = b + z (x − c). Close to the floor the path circles the middle and
// widens with every turn. Past the pink wall at x = c its height grows fast; it is thrown over the top and set down near
// the middle again. That one fold per turn is enough for chaos, and moving the wall changes how many turns make a loop.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = 0.2, B = 0.2, H = 0.02, SPEED = 7, K = 7, ZF = -1.9, NT = 4000, C0 = 2.2, C1 = 6, RM = 8 / K, ZTOP = ZF + 16 / K, START = [3, -3, 0], CSTART = 5.7;
export const rhs = (p, c, o) => { o[0] = -p[1] - p[2]; o[1] = p[0] + A * p[1]; o[2] = B + p[2] * (p[0] - c); return o; };
const k1 = [0, 0, 0], k2 = [0, 0, 0], k3 = [0, 0, 0], k4 = [0, 0, 0], tmp = [0, 0, 0];
export function rk4(p, c, h = H) {
  rhs(p, c, k1); for (let i = 0; i < 3; i++) tmp[i] = p[i] + h / 2 * k1[i]; rhs(tmp, c, k2); for (let i = 0; i < 3; i++) tmp[i] = p[i] + h / 2 * k2[i]; rhs(tmp, c, k3);
  for (let i = 0; i < 3; i++) tmp[i] = p[i] + h * k3[i]; rhs(tmp, c, k4); for (let i = 0; i < 3; i++) p[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); return p;
}
// The resting point near the middle, where all three rates are zero.
export const rest = c => { const x = (c - Math.sqrt(c * c - 4 * A * B)) / 2; return [x, -x / A, x / A]; };
// How much wider each turn is than the last, close to the resting point: e^(2 pi s / w), where s ± i w are the two
// circling roots of the flow's linear part there. The third root (near x − c) is found by Newton's method and divided out.
export function widening(c) {
  const [x, , z] = rest(c), tr = A + x - c, m = 1 + z + A * (x - c), det = x - c + A * z; let l = x - c;
  for (let i = 0; i < 40; i++) l -= (l * l * l - tr * l * l + m * l - det) / (3 * l * l - 2 * tr * l + m);
  const s = (tr - l) / 2, w = Math.sqrt(det / l - s * s); return Math.exp(2 * Math.PI * s / w);
}
// The peaks of x along a run: one number for each turn. turns() reads the last 16 of them for the shortest repeat:
// 1 to 8 turns, 0 when there is none, and −1 while fewer than 16 turns have been seen.
export function peaksOf(c, start, T, h = H) { const p = start.slice(), out = []; let was = -p[1] - p[2]; for (let i = 0; i < T / h; i++) { rk4(p, c, h); const d = -p[1] - p[2]; if (was > 0 && d <= 0) out.push(p[0]); was = d; } return out; }
export function turns(pk, tol = 0.02) { const n = pk.length; if (n < 16) return -1; for (let q = 1; q <= 8; q++) { let ok = true; for (let i = n - 8; i < n && ok; i++) ok = Math.abs(pk[i] - pk[i - q]) < tol; if (ok) return q; } return 0; }
export default {
  id: 'rossler', group: 'Dynamics', title: 'Rössler attractor', blurb: 'A widening spiral, folded back once per turn.',
  create(k) {
    const g = []; for (let a = -2; a <= 2; a++) g.push(-2, a, ZF, 2, a, ZF, a, -2, ZF, a, 2, ZF); for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, b = a + Math.PI / 24; g.push(RM * Math.cos(a), RM * Math.sin(a), ZF, RM * Math.cos(b), RM * Math.sin(b), ZF); }
    k.add(k.segs(g, 0x9aa3b2, 0.25));
    const P = [0, 0, 0], v = new V3(), toM = (p, o) => o.set(p[0] / K, p[1] / K, ZF + p[2] / K), s = { c: NaN, t: 0, peaks: [], turns: -1, lost: 0, play: true };
    const inside = p => { const r = Math.hypot(p.x, p.y); if (r > RM) { p.x *= RM / r; p.y *= RM / r; } p.z = Math.max(ZF, Math.min(ZTOP, p.z)); return p; };
    const h0 = k.handle(toM(START, new V3()), C.yellow, { constrain: inside, onRelease: () => restart() });
    const rc = k.rail(new V3(-1.3, -1.95, ZF), new V3(1.3, -1.95, ZF)), hc = k.handle(rc.at((CSTART - C0) / (C1 - C0)), C.pink, { radius: 0.12, constrain: rc.constrain });
    const wall = k.quad(C.pink, 0.1), wc = [new V3(), new V3(), new V3(), new V3()], trail = k.dyn(NT, C.blue, 0.9, true), head = k.ball(C.blue, 0.07), lc = k.label('c', css(C.pink), { size: 0.7 }); let n = 0, acc = 0, was = 0;
    const push = () => { if (n === NT) { trail.arr.copyWithin(0, 3); n--; } trail.put(n++, toM(P, v)); };
    function restart() { P[0] = h0.p.x * K; P[1] = h0.p.y * K; P[2] = (h0.p.z - ZF) * K; s.t = 0; s.peaks = []; n = 0; acc = 0; was = -P[1] - P[2]; push(); k.dirty(); }
    restart();
    return {
      hint: 'Grab the yellow ball to choose where the path starts. Slide the pink ball to move the wall at x = c.',
      buttons: [{ label: () => 'Start again', act: () => restart() }, { label: () => s.play ? 'Pause' : 'Play', act: () => { s.play = !s.play; } }],
      s, P, h0, hc, wall,
      update(dt) {
        const c = C0 + (C1 - C0) * rc.t(hc.p); lc.position.set(hc.p.x, hc.p.y, hc.p.z + 0.3);
        if (c !== s.c) { s.c = c; s.peaks = []; wall.set(wc[0].set(c / K, -2, ZF), wc[1].set(c / K, 2, ZF), wc[2].set(c / K, 2, 2), wc[3].set(c / K, -2, 2)); }
        if (h0.held) restart();
        else if (s.play) {
          acc += dt * SPEED; let m = 0;
          while (acc >= H && m++ < 12) { acc -= H; rk4(P, c); s.t += H; const d = -P[1] - P[2]; if (was > 0 && d <= 0) { s.peaks.push(P[0]); if (s.peaks.length > 24) s.peaks.shift(); } was = d; push();
            if (!(Math.abs(P[0]) < 60 && Math.abs(P[1]) < 60 && P[2] < 400)) { s.lost = 6; toM(START, h0.p); restart(); } }   // a path that leaves for good is set down again
          if (acc >= H) acc = 0;
        }
        s.lost = Math.max(0, s.lost - dt); s.turns = turns(s.peaks); trail.flush(n); toM(P, head.position); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); }, q = s.turns;
        row('The wall stands at c', fmt(s.c), 150, css(C.pink)); row('Time', fmt(s.t, 1), 204); row('Each turn is wider by', '× ' + fmt(widening(s.c)), 258, css(C.blue));
        row('Turns before it repeats', q > 0 ? String(q) : q < 0 ? 'counting' : 'none', 312, css(C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Close to the middle the path circles and every turn', 'is wider than the last by the same factor. Past the', 'pink wall, where x is greater than c, its height grows', 'fast: it is thrown over the top and set down inside.'].forEach((l, i) => x.fillText(l, 44, 386 + 38 * i));
        x.fillStyle = s.lost ? css(C.red) : css(C.blue);
        (s.lost ? ['The wall moved inside the path, which flew off', 'for good. It has been set down near the middle.']
          : q === 1 ? ['Here the path closes after one turn: a simple loop.', 'Slide the wall outward and the loop doubles.']
          : q === 2 || q === 4 || q === 8 ? ['Here the path closes only after ' + q + ' turns. Each', 'doubling of the loop is a step on the way to chaos.']
          : q > 0 ? ['A window of order inside the chaos: the path', 'closes after ' + q + ' turns.']
          : q < 0 ? ['Counting turns since the last change: ' + s.peaks.length + ' of 16.', 'The count needs 16 turns before it can call a repeat.']
          : ['No repeat among the last 16 turns: the path is', 'chaotic, or it is still settling after a change.']).forEach((l, i) => x.fillText(l, 44, 548 + 36 * i));
      },
      reset() { s.play = true; s.lost = 0; toM(START, h0.p); hc.p.copy(rc.at((CSTART - C0) / (C1 - C0))); s.c = NaN; restart(); },
      test(T) {
        const o = {}, r = rest(5.7), tail = c => turns(peaksOf(c, START, 500));
        o.resting_point = rhs(r, 5.7, []).every(d => Math.abs(d) < 1e-12) && Math.abs(r[0]) < 0.01;
        const pk = peaksOf(5.7, [r[0] + 1e-5, r[1], r[2]], 45).map(m => m - r[0]), w = widening(5.7); o.widening_per_turn = pk.length >= 6 && [2, 3, 4].every(i => T.near(pk[i + 1] / pk[i], w, 0.01)) && w > 1.5 && w < 2.2;
        o.one_turn = tail(2.5) === 1; o.two_turns = tail(3.5) === 2; o.four_turns = tail(4) === 4; o.window_of_three = tail(5.3) === 3; o.chaos = tail(5.7) === 0;
        const end = h => { const p = START.slice(); for (let i = 0; i < Math.round(4 / h); i++) rk4(p, 5.7, h); return p; }, e1 = end(0.04), e2 = end(0.02), e3 = end(0.01), ratio = Math.hypot(e1[0] - e3[0], e1[1] - e3[1], e1[2] - e3[2]) / Math.hypot(e2[0] - e3[0], e2[1] - e3[1], e2[2] - e3[2]);
        o.fourth_order_steps = ratio > 12 && ratio < 24;
        let caught = true; for (const c of [C0, C1]) for (let i = 0; i < 12; i++) for (const z of [0, 16]) { const p = [8 * Math.cos(i * Math.PI / 6), 8 * Math.sin(i * Math.PI / 6), z]; for (let j = 0; j < 6000; j++) rk4(p, c); caught = caught && Math.abs(p[0]) < 20 && p[2] < 40; } o.every_start_is_caught = caught;
        T.step(148); const ref = START.slice(); for (let i = 0; i < Math.round(s.t / H); i++) rk4(ref, CSTART); o.runs_the_rule = T.near(s.t, 17.5, 0.3) && T.near(P[0], ref[0], 1e-9) && T.near(P[2], ref[2], 1e-9) && s.peaks.length >= 2;
        T.dragTo(hc, new V3(0, 0, 0)); o.wall_follows_c = T.near(s.c, (C0 + C1) / 2, 1e-9) && T.near(wall.mesh.geometry.attributes.position.array[0], s.c / K, 1e-6) && s.peaks.length <= 1 && T.near(hc.p.y, -1.95);
        T.dragTo(h0, new V3(5, 0, 5), false); o.start_kept_in_reach = T.near(h0.p.x, RM, 1e-6) && T.near(h0.p.z, ZTOP, 1e-6) && s.t === 0 && T.near(P[0], 8, 1e-5) && T.near(P[2], 16, 1e-5); T.release();
        T.press(1); const t0 = s.t; T.step(3); o.pauses = !s.play && s.t === t0; T.press(1);
        return o;
      },
    };
  },
};
