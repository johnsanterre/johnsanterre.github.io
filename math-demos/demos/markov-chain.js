// Markov chain: a crowd hops among three states. Each coloured ball sits in the triangle at the mix of states that
// its own corner sends walkers to. Whatever the start, the crowd's shares settle at the one mix a hop leaves unchanged.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, M = 240, MINP = 0.03, HOP = 0.8, HIST = 40, SEED = 6, KC = [C.red, C.green, C.blue], NAME = ['A', 'B', 'C'];
const CORNER = [new V3(-1.8, 0, 0.15), new V3(1.8, 0, 0.15), new V3(0, 0, 1.95)], ROWS = [[0.5, 0.4, 0.1], [0.1, 0.6, 0.3], [0.45, 0.1, 0.45]];
// The stationary shares of a three-state chain: for each state, add up the three ways the other two can lead into it.
export const stationary = P => { const w = [0, 1, 2].map(i => { const j = (i + 1) % 3, l = (i + 2) % 3; return P[j][i] * P[l][i] + P[j][i] * P[l][j] + P[l][i] * P[j][l]; }), t = w[0] + w[1] + w[2]; return w.map(x => x / t); };
// One hop of the shares: each state passes its share on along its row of chances.
export const hop = (mu, P) => [0, 1, 2].map(j => mu[0] * P[0][j] + mu[1] * P[1][j] + mu[2] * P[2][j]);
// A mix of the three states as a point of the triangle, and back; a point is pulled inside until every weight is at least MINP.
const mix = (w, out) => out.set(0, 0, 0).addScaledVector(CORNER[0], w[0]).addScaledVector(CORNER[1], w[1]).addScaledVector(CORNER[2], w[2]);
export const weights = v => { const c = (v.z - 0.15) / 1.8, d = v.x / 1.8, raw = [(1 - c - d) / 2, (1 - c + d) / 2, c].map(x => Math.max(0, x - MINP)), t = raw[0] + raw[1] + raw[2]; return raw.map(x => t > 0 ? MINP + x * (1 - 3 * MINP) / t : 1 / 3); };
export default {
  id: 'markov-chain', group: 'Probability', title: 'Markov chain', blurb: 'A hopping crowd settles into fixed shares.',
  create(k) {
    k.refGrid(2); k.add(k.segs([0, 1, 1, 2, 2, 0].flatMap(i => CORNER[i].toArray()), 0xffffff, 0.6));
    const s = { start: 0, hops: 0, clock: 0, P: ROWS, pi: stationary(ROWS), share: [1, 0, 0] }, v = new V3(), Mx = new THREE.Matrix4();
    const hs = ROWS.map((r, i) => k.handle(mix(r, new V3()), KC[i], { radius: 0.12, constrain: p => mix(weights(p), p) })), last = hs.map(() => new V3(9, 9, 9));
    NAME.forEach((t, i) => k.label(t, css(KC[i]), { size: 0.8, upright: true }).position.set(i === 2 ? 0.3 : CORNER[i].x * 0.97, 0, CORNER[i].z + (i === 2 ? 0.12 : 0.62)));
    // the crowd stands in a cluster behind each corner, and hops in an arc further back
    const SPOT = CORNER.map(c => new V3(c.x * 0.86, 0.4, 0.85 + (c.z - 0.85) * 0.86)), g0 = rng(1), OFF = new Float32Array(2 * M), state = new Int8Array(M), prev = new Int8Array(M);
    for (let i = 0; i < M; i++) { const r = 0.27 * Math.sqrt(g0()), a = 2 * Math.PI * g0(); OFF[2 * i] = r * Math.cos(a); OFF[2 * i + 1] = r * Math.sin(a); }
    const crowd = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), M)); crowd.frustumCulled = false;
    const COL = KC.map(c => new THREE.Color(c)), dot = k.ball(C.white, 0.07), pin = k.ball(C.pink, 0.085), trail = k.dyn(HIST + 1, C.white, 0.6, true), hist = [[], [], []]; let R = rng(SEED);
    const record = () => { if (hist[0].length > HIST) return; hist.forEach((h, j) => h.push(s.share[j])); trail.put(hist[0].length - 1, mix(s.share, v).setY(-0.03)); trail.flush(hist[0].length); };
    const restart = () => { s.hops = 0; hist.forEach(h => { h.length = 0; }); record(); };
    function jump() { prev.set(state); const c = [0, 0, 0]; for (let i = 0; i < M; i++) { const u = R(), r = s.P[state[i]]; state[i] = u < r[0] ? 0 : u < r[0] + r[1] ? 1 : 2; c[state[i]]++; } s.share = c.map(x => x / M); s.hops++; record(); k.dirty(); }
    function begin(i) { s.start = i; state.fill(i); prev.fill(i); s.share = [0, 1, 2].map(j => +(j === i)); s.clock = 0; restart(); k.dirty(); }
    begin(0);
    return {
      hint: 'Move a coloured ball inside the triangle: it sets where walkers at its own corner hop next.',
      buttons: [{ label: () => 'All start at ' + NAME[(s.start + 1) % 3], act: () => begin((s.start + 1) % 3) }],
      s, hs, jump,
      chart: () => ({ title: 'Share of the crowd in each state', xlabel: 'Hops', ylabel: 'Share of the crowd', ymin: 0, ymax: 1, yn: 4, xmax: HIST,
        series: hist.map((h, j) => ({ name: 'In ' + NAME[j], color: css(KC[j]), ys: h })), lines: s.pi.map((y, j) => ({ y, color: css(KC[j]), name: j === 2 ? 'Dashed: where it settles' : '' })) }),
      update(dt) {
        if (hs.some((h, i) => !h.p.equals(last[i]))) { hs.forEach((h, i) => last[i].copy(h.p)); s.P = hs.map(h => weights(h.p)); s.pi = stationary(s.P); restart(); k.dirty(); }
        s.clock += dt; while (s.clock >= HOP) { s.clock -= HOP; jump(); }
        const f = Math.min(1, s.clock / (0.7 * HOP)), e = f * f * (3 - 2 * f);
        for (let i = 0; i < M; i++) { v.lerpVectors(SPOT[prev[i]], SPOT[state[i]], e); crowd.setMatrixAt(i, Mx.makeTranslation(v.x + OFF[2 * i], v.y + (prev[i] !== state[i] ? 0.7 * Math.sin(Math.PI * e) : 0), v.z + OFF[2 * i + 1])); crowd.setColorAt(i, COL[f < 1 ? prev[i] : state[i]]); }
        crowd.instanceMatrix.needsUpdate = true; crowd.instanceColor.needsUpdate = true; mix(s.share, dot.position).y = -0.04; mix(s.pi, pin.position).y = -0.02;
      },
      draw(x) {
        const cols = [370, 500, 630], cells = (r, y) => r.forEach((p, j) => x.fillText(fmt(p), cols[j], y));
        x.font = '26px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('chance of hopping', 44, 134); NAME.forEach((n, j) => x.fillText('to ' + n, cols[j], 134));
        x.font = '36px ' + SERIF; s.P.forEach((r, i) => { x.fillStyle = css(KC[i]); x.fillText('From ' + NAME[i], 44, 180 + 46 * i); cells(r, 180 + 46 * i); });
        x.fillStyle = css(C.pink); x.fillText('Settles at', 44, 334); cells(s.pi, 334); x.fillStyle = '#e8eaee'; x.fillText('Crowd after ' + s.hops + ' hops', 44, 380); cells(s.share, 380);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each coloured ball sits at the mix of states that its', 'own corner sends walkers to: nearer a corner, likelier.', 'Whatever the start, the crowd’s shares (the white ball)', 'settle near the pink ball: the one mix that a hop leaves', 'unchanged. That is sure because no chance here is zero.'].forEach((t, i) => x.fillText(t, 44, 442 + 38 * i));
      },
      reset() { hs.forEach((h, i) => mix(ROWS[i], h.p)); R = rng(SEED); begin(0); },
      test(T) {
        const o = {}, far = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
        T.step(); const pi = stationary(s.P);
        o.stationary_is_unchanged = far(hop(pi, s.P), pi) < 1e-12 && T.near(pi[0] + pi[1] + pi[2], 1, 1e-12) && far(s.P.flat(), ROWS.flat()) < 1e-9 && far(s.pi, pi) < 1e-12;
        // every start settles there: 200 hops of the shares themselves, from each corner
        o.every_start_settles = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].every(mu => { for (let i = 0; i < 200; i++) mu = hop(mu, s.P); return far(mu, pi) < 1e-9; });
        o.even_chain_settles_even = far(stationary([[0.5, 0.3, 0.2], [0.3, 0.5, 0.2], [0.2, 0.2, 0.6]]), [1 / 3, 1 / 3, 1 / 3]) < 1e-12;
        // the crowd's first hop replayed from the seed: all 240 start at A and follow A's row
        const g = rng(SEED), c = [0, 0, 0]; for (let i = 0; i < M; i++) { const u = g(); c[u < s.P[0][0] ? 0 : u < s.P[0][0] + s.P[0][1] ? 1 : 2]++; }
        o.starts_at_a = s.hops === 0 && far(s.share, [1, 0, 0]) === 0; jump(); o.first_hop = far(s.share, c.map(x => x / M)) < 1e-12 && far(s.share, s.P[0]) < 4 * Math.sqrt(0.25 / M) && hist[0].length === 2;
        let avg = [0, 0, 0]; for (let i = 0; i < 80; i++) { jump(); if (i >= 20) avg = avg.map((x, j) => x + s.share[j] / 60); }
        o.crowd_settles = far(avg, pi) < 0.03 && far(s.share, pi) < 0.13 && T.near(s.share[0] + s.share[1] + s.share[2], 1, 1e-12) && hist[0].length === HIST + 1;
        T.step(); o.white_ball_is_the_crowd = dot.position.distanceTo(mix(s.share, new V3())) < 0.05 && pin.position.distanceTo(mix(pi, new V3())) < 0.05;
        T.dragTo(hs[0], new V3(9, 3, 0.15)); T.step(); o.ball_stays_in_triangle = far(s.P[0], [MINP, 1 - 2 * MINP, MINP]) < 1e-9 && T.near(hs[0].p.y, 0) && far(hop(s.pi, s.P), s.pi) < 1e-12 && s.pi[0] < pi[0] && hist[0].length === 1;
        const p = mix([0.2, 0.3, 0.5], new V3()); hs.forEach(h => T.dragTo(h, p)); T.step(); o.equal_rows = far(s.pi, [0.2, 0.3, 0.5]) < 1e-9 && far(hop([1, 0, 0], s.P), [0.2, 0.3, 0.5]) < 1e-9;
        T.press(0); o.start_at_b = s.start === 1 && far(s.share, [0, 1, 0]) === 0 && s.hops === 0;
        return o;
      },
    };
  },
};
