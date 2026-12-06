// Positional encoding: a position p in a sequence is written as four pairs (sin, cos) of p times a speed. Each
// pair is a clock hand, and its path as p grows is one of the four coils running away from the viewer. Seen from
// the front, the yellow and pink hands of a coil differ by a turn that depends only on how far apart they are.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, K = 4, PMAX = 32, RATIO = 2.5, RAD = 0.4, ZC = 1.0, START = [6, 5], xOf = p => -1.6 + 3.2 * p / PMAX, yOf = p => -1.5 + 3.0 * p / PMAX, DEG = 180 / Math.PI;
export const speed = i => 1 / RATIO ** i;                    // radians per position: each pair turns 2.5 times slower than the one before
export const code = p => { const c = []; for (let i = 0; i < K; i++) c.push(Math.sin(p * speed(i)), Math.cos(p * speed(i))); return c; };
export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const similarity = (p, q) => dot(code(p), code(q)) / K;
// Turning pair i of a code by the fixed angle k × speed(i) gives the code of the position k places further on.
export function shift(c, k) { const o = []; for (let i = 0; i < K; i++) { const a = k * speed(i), s = c[2 * i], co = c[2 * i + 1]; o.push(s * Math.cos(a) + co * Math.sin(a), co * Math.cos(a) - s * Math.sin(a)); } return o; }
const turn360 = a => ((a * DEG) % 360 + 360) % 360;
export default {
  id: 'positional-encoding', group: 'ML: neural networks', title: 'Positional encoding', blurb: 'A position written as clock hands at four speeds.',
  create(k) {
    k.refGrid(2);
    const s = { p: START[0], k: START[1], q: START[0] + START[1], sim: 0 }, railP = k.rail(new V3(xOf(0), -1.95, 0), new V3(xOf(PMAX), -1.95, 0)), railQ = k.rail(new V3(xOf(0), -1.65, 0), new V3(xOf(PMAX), -1.65, 0));
    const snap = () => { hp.p.copy(railP.at(s.p / PMAX)); hq.p.copy(railQ.at(s.q / PMAX)); }, hp = k.handle(railP.at(s.p / PMAX), C.yellow, { radius: 0.12, constrain: railP.constrain, onRelease: snap }), hq = k.handle(railQ.at(s.q / PMAX), C.pink, { radius: 0.12, constrain: railQ.constrain, onRelease: snap });
    const cx = i => -1.5 + i, at = (i, p, r, o) => o.set(cx(i) + r * Math.sin(p * speed(i)), yOf(p), ZC + r * Math.cos(p * speed(i))), a = new V3(), b = new V3();
    for (let i = 0; i < K; i++) { const pts = [], M = 256; for (let j = 0; j < M; j++) { at(i, PMAX * j / M, RAD, a); at(i, PMAX * (j + 1) / M, RAD, b); pts.push(a.x, a.y, a.z, b.x, b.y, b.z); } k.add(k.segs(pts, C.blue, 0.55)); k.add(k.segs([cx(i), yOf(0), ZC, cx(i), yOf(PMAX), ZC], 0xffffff, 0.25));
      k.label('pair ' + (i + 1), '#9aa3b2', { size: 0.45, wide: 2, upright: true }).position.set(cx(i), -1.5, 0.3); }
    const hands = c => Array.from({ length: K }, () => k.arrow(c, { shaft: 0.022, head: 0.13, headR: 0.055 })), handP = hands(C.yellow), handQ = hands(C.pink), sims = Array.from({ length: PMAX + 1 }, (_, j) => similarity(0, j));
    return {
      hint: 'Slide the yellow ball along the sequence: the pink ball keeps its distance. Slide pink to change it.',
      s, hp, hq, railP, railQ,
      chart: () => ({ title: 'How alike two codes are', xlabel: 'Positions apart', ylabel: 'Likeness (1 is the same code)', ymin: -1, ymax: 1, yn: 4, xmax: PMAX, series: [{ name: 'Likeness of two codes this far apart', color: css(C.pink), ys: sims, mark: Math.abs(s.k) }] }),
      update() {
        if (hq.held) { s.q = Math.round(railQ.t(hq.p) * PMAX); s.k = s.q - s.p; }
        else if (hp.held) { const lo = Math.max(0, -s.k), hi = Math.min(PMAX, PMAX - s.k), u = Math.max(lo, Math.min(hi, railP.t(hp.p) * PMAX)); s.p = Math.round(u); s.q = s.p + s.k; hp.p.copy(railP.at(u / PMAX)); hq.p.copy(railQ.at((u + s.k) / PMAX)); }
        else { s.p = Math.round(railP.t(hp.p) * PMAX); s.q = Math.max(0, Math.min(PMAX, s.p + s.k)); s.k = s.q - s.p; snap(); }
        s.sim = similarity(s.p, s.q);
        for (let i = 0; i < K; i++) { handP[i].set(a.set(cx(i), yOf(s.p), ZC), at(i, s.p, RAD, b)); handQ[i].set(a.set(cx(i), yOf(s.q), ZC), at(i, s.q, RAD, b)); } k.dirty();
      },
      draw(x) {
        x.font = '34px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Position ' + s.p, 44, 136); x.fillStyle = css(C.pink); x.fillText('Position ' + s.q, 280, 136); x.fillStyle = '#e8eaee'; x.fillText('Apart ' + fmt(s.q - s.p, 0), 530, 136);
        x.font = '24px ' + SANS; x.fillStyle = '#9aa3b2'; ['pair', 'turn per place', 'yellow hand', 'pink hand', 'turn between'].forEach((t, j) => x.fillText(t, [44, 120, 300, 440, 570][j], 180));
        for (let i = 0; i < K; i++) { const y = 218 + 38 * i; x.font = '30px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(String(i + 1), 52, y); x.fillText(fmt(speed(i) * DEG, 1) + '°', 120, y); x.fillStyle = css(C.yellow); x.fillText(fmt(turn360(s.p * speed(i)), 0) + '°', 300, y); x.fillStyle = css(C.pink); x.fillText(fmt(turn360(s.q * speed(i)), 0) + '°', 440, y); x.fillStyle = css(C.green); x.fillText(fmt(turn360(s.k * speed(i)), 0) + '°', 570, y); }
        x.font = '34px ' + SERIF; x.fillStyle = css(C.pink); x.fillText('Likeness of the two codes', 44, 388); x.fillText(fmt(s.sim), 570, 388);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each pair is a clock hand turning at its own speed,', 'and the four hands together name the position. Slide', 'yellow: every hand turns, yet the green turn between', 'yellow and pink stays. A shift by k places is the same', 'turn of each pair wherever it starts. Close positions', 'differ by small turns, so their codes are alike.'].forEach((l, i) => x.fillText(l, 44, 428 + 36 * i));
      },
      reset() { s.p = START[0]; s.k = START[1]; s.q = s.p + s.k; snap(); k.dirty(); },
      test(T) {
        const o = {}, close = (u, w) => u.every((v, i) => Math.abs(v - w[i]) < 1e-12); T.step();
        o.starts = s.p === 6 && s.q === 11 && s.k === 5 && T.near(s.sim, [0, 1, 2, 3].reduce((a, i) => a + Math.cos(5 / 2.5 ** i), 0) / 4, 1e-12);
        o.every_code_same_length = [0, 7, 19.5, 32].every(p => T.near(dot(code(p), code(p)), K, 1e-12));
        o.shift_is_a_fixed_turn = [[3, 5], [20, 5], [11, -4], [0, 32], [7.5, 0.25]].every(([p, d]) => close(shift(code(p), d), code(p + d)));
        o.likeness_depends_on_shift_only = T.near(similarity(3, 8), similarity(20, 25), 1e-12) && T.near(similarity(20, 25), similarity(25, 20), 1e-12) && similarity(9, 9) === 1;
        o.nearby_codes_alike = similarity(10, 11) > 0.8 && similarity(10, 11) > similarity(10, 13) && similarity(10, 13) > similarity(10, 18) && sims.every((v, j) => j === 0 || v < 0.9);
        T.dragTo(hp, railP.at(20 / PMAX), false); const held = s.p === 20 && s.q === 25 && T.near(hq.p.x, xOf(25)) && T.near(hq.p.y, -1.65); T.release(); T.step();
        o.pink_keeps_its_distance = held && s.k === 5 && T.near(handQ[0].head.position.y, yOf(25), 1e-6) && T.near(s.sim, similarity(6, 11), 1e-12);
        T.dragTo(hp, new V3(9, 0, 0)); T.step(); o.stops_at_the_end = s.q === PMAX && s.p === PMAX - 5 && T.near(hp.p.x, xOf(27));
        T.dragTo(hq, railQ.at(29.4 / PMAX)); T.step(); o.pink_sets_the_distance = s.q === 29 && s.k === 2 && T.near(hq.p.x, xOf(29)) && T.near(s.sim, sims[2], 1e-12);
        T.dragTo(hq, railQ.at(10 / PMAX)); T.step(); o.backward_shift = s.k === -17 && T.near(s.sim, sims[17], 1e-12) && close(shift(code(s.p), s.k), code(s.q));
        return o;
      },
    };
  },
};
