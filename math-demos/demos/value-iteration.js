// Value iteration on a 5 by 5 grid world. Stepping onto the goal pays +1 and onto the pit −1; a step goes the
// chosen way 8 times in 10 and slips to either side otherwise. Each sweep, every cell takes the best it can expect
// from its neighbours, so the values (the columns) spread out from the goal and the arrows of the best policy follow.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, W = 5, NC = W * W, CELL = 0.76, GAMMA = 0.9, SLIP = 0.1, ZS = 1.3, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], GOAL0 = 3 * W + 4, PIT0 = 2 * W + 2, DONE = 1e-3, ZP = 1.2;
const cx = c => (c % W - 2) * CELL, cy = c => (Math.floor(c / W) - 2) * CELL;
export const target = (c, d) => { const i = c % W + DIRS[d][0], j = Math.floor(c / W) + DIRS[d][1]; return i < 0 || i >= W || j < 0 || j >= W ? c : j * W + i; };
// What action a is worth in cell c: the chance of each landing place times (its reward + the discounted value there).
export function q(V, c, a, goal, pit) { let s = 0; for (const [d, p] of [[a, 1 - 2 * SLIP], [(a + 1) % 4, SLIP], [(a + 3) % 4, SLIP]]) { const t = target(c, d); s += p * (t === goal ? 1 : t === pit ? -1 : GAMMA * V[t]); } return s; }
export const sweep = (V, goal, pit) => V.map((_, c) => c === goal || c === pit ? 0 : Math.max(q(V, c, 0, goal, pit), q(V, c, 1, goal, pit), q(V, c, 2, goal, pit), q(V, c, 3, goal, pit)));
export const best = (V, c, goal, pit) => { let b = 0; for (let a = 1; a < 4; a++) if (q(V, c, a, goal, pit) > q(V, c, b, goal, pit) + 1e-12) b = a; return b; };
export const change = (U, V) => U.reduce((m, u, c) => Math.max(m, Math.abs(u - V[c])), 0);
export default {
  id: 'value-iteration', group: 'ML: reinforcement learning', title: 'Value iteration', blurb: 'Values spread from the goal, one sweep at a time.',
  create(k) {
    k.refGrid(2);
    const s = { goal: GOAL0, pit: PIT0, V: new Array(NC).fill(0), sweeps: 0, delta: 0, run: false, clock: 0 }, hist = [], lo = new THREE.Color(0x24506e), hi = new THREE.Color(C.green), a = new V3(), b = new V3();
    const flat = z => v => { v.x = Math.max(-2 * CELL, Math.min(2 * CELL, v.x)); v.y = Math.max(-2 * CELL, Math.min(2 * CELL, v.y)); v.z = z; return v; }, cellAt = p => Math.round(p.y / CELL + 2) * W + Math.round(p.x / CELL + 2);
    const snap = () => { hg.p.set(cx(s.goal), cy(s.goal), ZS + 0.22); hp.p.set(cx(s.pit), cy(s.pit), ZP); }, hg = k.handle(new V3(cx(GOAL0), cy(GOAL0), ZS + 0.22), C.green, { radius: 0.14, constrain: flat(ZS + 0.22), onRelease: snap }), hp = k.handle(new V3(cx(PIT0), cy(PIT0), ZP), C.red, { radius: 0.14, constrain: flat(ZP), onRelease: snap }), stem = k.dyn(2, C.red, 0.8);
    const box = new THREE.BoxGeometry(CELL * 0.86, CELL * 0.86, 1).translate(0, 0, 0.5), cols = s.V.map((_, c) => { const m = k.add(new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: 0x24506e }))); m.position.set(cx(c), cy(c), 0); return m; });
    const arrows = s.V.map(() => k.arrow(C.white, { shaft: 0.03, head: 0.16, headR: 0.08 })), lg = k.label('goal +1', css(C.green), { size: 0.5, wide: 2, upright: true }), lp = k.label('pit −1', css(C.red), { size: 0.5, wide: 2, upright: true });
    const clear = () => { s.V = new Array(NC).fill(0); s.sweeps = 0; s.delta = 0; s.run = false; hist.length = 0; }, settled = () => s.sweeps > 0 && s.delta < DONE;
    function step() { if (settled()) return; const U = sweep(s.V, s.goal, s.pit); s.delta = change(U, s.V); s.V = U; s.sweeps++; hist.push(s.delta); if (settled()) s.run = false; }
    return {
      hint: 'Press Sweep or Run. Carry the green goal or the red pit to another cell to start again.',
      buttons: [{ label: () => 'Sweep', act: step }, { label: () => s.run ? 'Pause' : settled() ? 'Settled' : 'Run', act: () => { s.run = !s.run && !settled(); s.clock = 0; } }],
      s, hg, hp, hist,
      chart: () => { const xmax = Math.max(19, hist.length - 1); return { title: 'Largest change in any value', xlabel: 'Sweep', ylabel: 'Change, on a log scale', log: true, floor: 1e-4, ymaxMin: 1, xmax, xticks: (xmax < 30 ? [1, 5, 10, 15, 20] : [1, 20, 40, 60, 80, 100]).filter(n => n - 1 <= xmax).map(n => ({ i: n - 1, label: String(n) })),
        series: [{ name: 'Shrinking by ' + GAMMA + ' a sweep', color: '#9aa3b2', ys: hist.map((_, i) => hist[0] * GAMMA ** i), faint: true }, { name: 'Largest change', color: css(C.yellow), ys: hist, dots: hist.length < 30 }] }; },
      update(dt) {
        const g = cellAt(hg.p), p = cellAt(hp.p); if ((g !== s.goal || p !== s.pit) && g !== p) { s.goal = g; s.pit = p; clear(); } if (!hg.held && !hp.held) snap();
        if (s.run) { s.clock += dt; while (s.clock > 1 / 6 && s.run) { s.clock -= 1 / 6; step(); } }
        cols.forEach((m, c) => { const v = c === s.goal ? 1 : c === s.pit ? 0 : Math.max(0, s.V[c]); m.scale.z = Math.max(0.015, ZS * v); if (c === s.pit) m.material.color.setHex(C.red); else m.material.color.copy(lo).lerp(hi, Math.min(1, v));
          const ar = arrows[c], d = DIRS[best(s.V, c, s.goal, s.pit)], z = ZS * v + 0.07; ar.visible = c !== s.goal && c !== s.pit && s.V[c] > 1e-9; ar.set(a.set(cx(c) - 0.22 * d[0], cy(c) - 0.22 * d[1], z), b.set(cx(c) + 0.22 * d[0], cy(c) + 0.22 * d[1], z)); });
        lg.position.set(hg.p.x, hg.p.y, hg.p.z + 0.3); lp.position.set(hp.p.x, hp.p.y, hp.p.z + 0.3); stem.put(0, a.set(cx(s.pit), cy(s.pit), 0.02)); stem.put(1, b.set(cx(s.pit), cy(s.pit), ZP)); stem.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, val, y, c = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(val, 560, y); }, known = s.V.filter(v => v > 1e-9).length;
        row('Sweeps', String(s.sweeps), 150); row('Largest change this sweep', s.sweeps ? fmt(s.delta, 4) : '·', 204, css(C.yellow)); row('Cells with news of the goal', known + ' of ' + (NC - 2), 258, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['In a sweep every cell looks at its four neighbours and', 'takes the best it can expect: the reward for the step', 'plus ' + GAMMA + ' of the value where it lands. So news of the', 'goal spreads one cell a sweep and fades with distance.', 'A step slips sideways 2 times in 10, so cells beside', 'the pit are worth less and the arrows steer round it.'].forEach((l, i) => x.fillText(l, 44, 330 + 38 * i));
        x.fillStyle = settled() ? css(C.green) : '#9aa3b2'; x.fillText(settled() ? 'Settled: the arrows now show the best policy.' : 'A sweep changes values at most ' + GAMMA + ' times the last.', 44, 578);
      },
      reset() { s.goal = GOAL0; s.pit = PIT0; snap(); clear(); k.dirty(); },
      test(T) {
        const o = {}, dist = c => Math.abs(c % W - s.goal % W) + Math.abs(Math.floor(c / W) - Math.floor(s.goal / W)); T.step(); o.starts_empty = s.sweeps === 0 && s.V.every(v => v === 0) && arrows.every(ar => !ar.visible);
        T.press(0); o.first_sweep = s.sweeps === 1 && T.near(s.V[s.goal - 1], 1 - 2 * SLIP, 1e-12) && T.near(s.delta, 1 - 2 * SLIP, 1e-12) && s.V.every((v, c) => (v > 0) === (dist(c) === 1)) && best(s.V, s.goal - 1, s.goal, s.pit) === 0;
        let spreads = true, shrinks = true, prev = s.delta, n = 1; while (!settled() && n < 200) { n++; T.press(0); if (n <= 5 && !s.V.every((v, c) => v >= 0 && (v === 0 || dist(c) <= n))) spreads = false; if (s.delta > GAMMA * prev + 1e-12) shrinks = false; prev = s.delta; }
        o.news_spreads_one_cell_a_sweep = spreads && s.V.filter(v => v > 0).length === NC - 2; T.press(0); o.change_shrinks_by_the_discount = shrinks && n > 8 && hist.length === n && s.sweeps === n && hist[n - 1] < DONE && hist[n - 2] >= DONE && hist[n - 1] <= hist[0] * GAMMA ** (n - 1) + 1e-12;
        let V = s.V, free = s.V; for (let n = 0; n < 400; n++) { V = sweep(V, s.goal, s.pit); free = sweep(free, s.goal, -1); }   // free: the same world with no pit
        // the same values from a linear solve: follow the arrows for ever, V = r + γ P V, by elimination
        const M = [], pol = V.map((_, c) => best(V, c, s.goal, s.pit)); for (let c = 0; c < NC; c++) { const r = new Array(NC + 1).fill(0); r[c] = 1; if (c !== s.goal && c !== s.pit) for (const [d, p] of [[pol[c], 1 - 2 * SLIP], [(pol[c] + 1) % 4, SLIP], [(pol[c] + 3) % 4, SLIP]]) { const t = target(c, d); if (t === s.goal) r[NC] += p; else if (t === s.pit) r[NC] -= p; else r[t] -= GAMMA * p; } M.push(r); }
        for (let i = 0; i < NC; i++) { let piv = i; for (let r = i + 1; r < NC; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r; [M[i], M[piv]] = [M[piv], M[i]]; for (let r = 0; r < NC; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c <= NC; c++) M[r][c] -= f * M[i][c]; } }
        o.settles_on_the_exact_values = V.every((v, c) => Math.abs(v - M[c][NC] / M[c][c]) < 1e-9) && change(sweep(V, s.goal, s.pit), V) < 1e-12 && change(s.V, V) < DONE * GAMMA / (1 - GAMMA);   // the usual bound on what is left once a sweep changes less than DONE
        o.arrows_avoid_the_pit = V.every((v, c) => c === s.goal || c === s.pit || (target(c, pol[c]) !== s.pit && v > 0 && v < 1)) && [1, -1, W, -W].every(d => V[s.pit + d] < free[s.pit + d]) && V.every((v, c) => v <= free[c] + 1e-12) && arrows[0].visible && T.near(cols[3].scale.z, ZS * s.V[3], 1e-9);
        T.dragTo(hg, new V3(-1.4, -1.6, 0.3)); o.goal_moves_and_values_restart = s.goal === 0 && s.sweeps === 0 && s.V.every(v => v === 0) && T.near(hg.p.x, cx(0)) && T.near(hg.p.z, ZS + 0.22) && hist.length === 0;
        T.dragTo(hg, new V3(cx(PIT0) + 0.1, cy(PIT0), 0)); o.goal_cannot_sit_on_the_pit = s.goal === 0 && s.pit === PIT0 && T.near(hg.p.x, cx(0));
        T.dragTo(hp, new V3(9, 9, 9)); T.press(1); o.runs = s.pit === NC - 1 && s.run; T.step(13); o.run_sweeps = s.sweeps >= 1 && s.sweeps <= 2 && hist.length === s.sweeps; T.press(1); o.pauses = !s.run;
        return o;
      },
    };
  },
};
