// Explore or exploit: three slot machines, each paying 1 with a chance the players do not know (the yellow balls).
// The white player always takes the best average so far and can lock onto the wrong machine after an unlucky
// start. The pink player picks at random a small share of the time, which costs a little and finds the best.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, PULLS = 500, RUNS = 200, MU0 = [0.35, 0.5, 0.7], EMAX = 0.3, ZS = 1.6, X = [-1.2, 0, 1.2], SEED0 = 7;
// One player: each machine once, then with chance eps a machine at random, otherwise the best average so far
// (a tie goes to the lower number). Regret adds, pull by pull, the best machine's chance minus the chosen one's.
export function play(mu, eps, seed, pulls = PULLS) {
  const r = rng(seed), n = [0, 0, 0], sum = [0, 0, 0], arms = [], pays = [], regret = [0], top = Math.max(...mu); let R = 0;
  for (let t = 0; t < pulls; t++) {
    let a = 0; if (t < 3) a = t; else if (r() < eps) a = Math.floor(r() * 3); else for (let j = 1; j < 3; j++) if (sum[j] / n[j] > sum[a] / n[a]) a = j;
    const pay = r() < mu[a] ? 1 : 0; n[a]++; sum[a] += pay; arms.push(a); pays.push(pay); R += top - mu[a]; regret.push(R);
  }
  return { n, sum, arms, pays, regret };
}
// The machine a player ended on: the one it pulled most in its last 50 pulls.
export const endedOn = run => { const c = [0, 0, 0]; run.arms.slice(-50).forEach(a => c[a]++); return c.indexOf(Math.max(...c)); };
// Many runs: the average regret at every pull, and how many runs ended on a machine that is not the best.
export function many(mu, eps, seed0, runs = RUNS) { const avg = new Array(PULLS + 1).fill(0), top = Math.max(...mu); let wrong = 0; for (let i = 0; i < runs; i++) { const p = play(mu, eps, seed0 + i); p.regret.forEach((v, t) => { avg[t] += v / runs; }); if (mu[endedOn(p)] < top - 1e-9) wrong++; } return { avg, wrong }; }
export default {
  id: 'bandit', group: 'ML: reinforcement learning', title: 'Explore or exploit', blurb: 'Always taking the best so far can lock onto the wrong one.',
  create(k) {
    k.refGrid(2);
    const s = { eps: 0.1, seed: SEED0, t: 0, step: 0, mu: MU0.slice(), G: null, E: null, mG: null, mE: null }, rail = k.rail(new V3(-1.2, -1.6, 0), new V3(1.2, -1.6, 0)), a = new V3(), b = new V3();
    const eh = k.handle(rail.at(s.eps / EMAX), C.pink, { constrain: rail.constrain, onRelease: () => go() }), el = k.label('explore', css(C.pink), { size: 0.5, wide: 2, upright: true });
    const hs = X.map((x, j) => { k.add(k.segs([x, 0, 0, x, 0, ZS], 0xffffff, 0.5)); k.label(String(j + 1), '#e8eaee', { size: 0.6, upright: true }).position.set(x, -0.45, 0.12);
      return k.handle(new V3(x, 0, MU0[j] * ZS), C.yellow, { radius: 0.12, constrain: v => { v.x = x; v.y = 0; v.z = Math.max(0.05 * ZS, Math.min(0.95 * ZS, v.z)); return v; }, onRelease: () => go() }); });
    const box = new THREE.BoxGeometry(0.16, 0.16, 1).translate(0, 0, 0.5), col = (c, x) => { const m = k.add(new THREE.Mesh(box, new THREE.MeshLambertMaterial({ color: c }))); m.position.set(x, 0, 0); return m; };
    const colG = X.map(x => col(C.white, x - 0.27)), colE = X.map(x => col(C.pink, x + 0.27)), ticks = k.dyn(6, C.yellow, 0.9), dotG = k.ball(C.white, 0.07), dotE = k.ball(C.pink, 0.07);
    const sofar = (run, n) => { const c = [0, 0, 0], w = [0, 0, 0]; for (let t = 0; t < n; t++) { c[run.arms[t]]++; w[run.arms[t]] += run.pays[t]; } return { c, w }; };
    function go() { s.mu = hs.map(h => Math.round(h.p.z / ZS * 100) / 100); s.eps = Math.round(rail.t(eh.p) * EMAX * 100) / 100; s.G = play(s.mu, 0, 2 * s.seed); s.E = play(s.mu, s.eps, 2 * s.seed + 1); s.mG = many(s.mu, 0, 1000); s.mE = many(s.mu, s.eps, 5000); s.t = 0; s.step = 0; k.dirty(); }
    go();
    return {
      hint: 'Lift or lower a yellow ball to change a machine’s pay. Slide the pink ball to set how often pink explores.',
      buttons: [{ label: () => 'New run', act: () => { s.seed++; go(); } }, { label: () => s.step < PULLS ? 'Skip to the end' : 'Play again', act: () => { s.t = s.step < PULLS ? PULLS : 0; } }],
      s, eh, hs, rail,
      chart: () => ({ title: 'Regret: pay missed so far', xlabel: 'Pulls', ylabel: 'Regret', xmax: PULLS, ymaxMin: Math.max(s.G.regret[PULLS], s.E.regret[PULLS], s.mG.avg[PULLS], s.mE.avg[PULLS], 1),
        series: [{ name: 'White, average of ' + RUNS + ' runs', color: '#e8eaee', ys: s.mG.avg, faint: true }, { name: 'Pink, average of ' + RUNS, color: css(C.pink), ys: s.mE.avg, faint: true }, { name: 'White, this run', color: '#e8eaee', ys: s.G.regret, n: s.step + 1 }, { name: 'Pink, this run', color: css(C.pink), ys: s.E.regret, n: s.step + 1 }] }),
      update(dt) {
        const held = eh.held || hs.some(h => h.held); if (held) { s.t = 0; s.mu = hs.map(h => Math.round(h.p.z / ZS * 100) / 100); s.eps = Math.round(rail.t(eh.p) * EMAX * 100) / 100; } else s.t = Math.min(PULLS, s.t + dt * 50);
        const n = s.step = Math.floor(s.t), g = sofar(s.G, n), e = sofar(s.E, n); el.position.set(eh.p.x, eh.p.y, 0.4);
        X.forEach((x, j) => { colG[j].scale.z = Math.max(0.01, ZS * (g.c[j] ? g.w[j] / g.c[j] : 0)); colE[j].scale.z = Math.max(0.01, ZS * (e.c[j] ? e.w[j] / e.c[j] : 0)); ticks.put(2 * j, a.set(x - 0.4, 0, hs[j].p.z)); ticks.put(2 * j + 1, b.set(x + 0.4, 0, hs[j].p.z)); }); ticks.flush();
        dotG.visible = dotE.visible = n > 0 && !held; if (n > 0) { dotG.position.set(X[s.G.arms[n - 1]] - 0.27, 0, ZS + 0.25); dotE.position.set(X[s.E.arms[n - 1]] + 0.27, 0, ZS + 0.25); } s.g = g; s.e = e; k.dirty();
      },
      draw(x) {
        const n = s.step, cx = [360, 490, 620], row = (label, vals, y, c) => { x.font = '30px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); vals.forEach((v, j) => x.fillText(v, cx[j], y)); }, av = (q, j) => q.c[j] ? fmt(q.w[j] / q.c[j]) : '·', top = Math.max(...s.mu);
        x.font = '26px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('Pull ' + n + ' of ' + PULLS, 44, 126); ['Machine 1', '2', '3'].forEach((t, j) => x.fillText(t, j ? cx[j] : cx[0] - 100, 126));
        row('Chance of paying', s.mu.map(v => fmt(v)), 166, css(C.yellow)); row('White’s average', [0, 1, 2].map(j => av(s.g, j)), 202, '#e8eaee'); row('White’s pulls', s.g.c.map(String), 238, '#e8eaee'); row('Pink’s average', [0, 1, 2].map(j => av(s.e, j)), 274, css(C.pink)); row('Pink’s pulls', s.e.c.map(String), 310, css(C.pink));
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Regret   white ' + fmt(s.G.regret[n], 1), 44, 358); x.fillStyle = css(C.pink); x.fillText('pink ' + fmt(s.E.regret[n], 1), 380, 358);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['White always plays the best average so far. After an', 'unlucky start on the best machine it never goes back.', 'Pink picks at random ' + Math.round(s.eps * 100) + '% of the time: a small steady', 'cost that lets it find the best machine.'].forEach((l, i) => x.fillText(l, 44, 402 + 37 * i));
        const eg = endedOn(s.G), bad = s.mu[eg] < top - 1e-9; x.fillStyle = n < PULLS ? '#9aa3b2' : bad ? css(C.red) : css(C.green);
        x.fillText(top - Math.min(...s.mu) < 1e-9 ? 'All three pay the same: there is nothing to find.' : n < PULLS ? 'Playing…' : 'This run: white ended on machine ' + (eg + 1) + (bad ? ', not the best.' : ', the best.'), 44, 562);
        x.fillStyle = '#c3c9d3'; x.fillText('Of ' + RUNS + ' runs, ended wrong: white ' + s.mG.wrong + ', pink ' + s.mE.wrong, 44, 600);
      },
      reset() { s.seed = SEED0; eh.p.copy(rail.at(0.1 / EMAX)); hs.forEach((h, j) => h.p.set(X[j], 0, MU0[j] * ZS)); go(); },
      test(T) {
        const o = {}, top = m => Math.max(...m), fromCounts = (run, mu) => run.n.reduce((acc, c, j) => acc + c * (top(mu) - mu[j]), 0); T.step();
        o.starts = s.eps === 0.1 && s.mu.join() === MU0.join() && s.G.arms.length === PULLS && s.step <= 2;
        o.regret_from_the_counts = [s.G, s.E, play([0.2, 0.9, 0.4], 0.25, 77)].every((run, i) => T.near(run.regret[PULLS], fromCounts(run, i < 2 ? s.mu : [0.2, 0.9, 0.4]), 1e-9) && run.n[0] + run.n[1] + run.n[2] === PULLS && run.regret.every((v, t) => t === 0 || v >= run.regret[t - 1] - 1e-12));
        const replay = (run, check) => { const c = [0, 0, 0], w = [0, 0, 0]; let ok = true; run.arms.forEach((arm, t) => { if (t >= 3 && !check(arm, c, w)) ok = false; c[arm]++; w[arm] += run.pays[t]; }); return ok && c.every((v, j) => v === run.n[j] && w[j] === run.sum[j]); };
        o.white_never_explores = replay(s.G, (arm, c, w) => [0, 1, 2].every(j => w[j] / c[j] <= w[arm] / c[arm])) && s.G.arms.slice(0, 3).join() === '0,1,2';
        o.pink_sometimes_explores = !replay(s.E, (arm, c, w) => [0, 1, 2].every(j => w[j] / c[j] <= w[arm] / c[arm])) && replay(s.E, () => true);
        let hits = 0, tries = 0; for (let seed = 1; seed <= 60; seed++) { const p = play([0.2, 0.5, 0.8], 0.3, seed); tries += p.n[2]; hits += p.sum[2]; } o.machines_pay_at_their_chance = T.near(hits / tries, 0.8, 0.02) && tries > 5000;
        o.exploring_wins_on_average = s.mE.avg[PULLS] < 0.6 * s.mG.avg[PULLS] && s.mG.wrong > 3 * s.mE.wrong && s.mG.wrong > RUNS / 5 && T.near(s.mG.avg[PULLS], Array.from({ length: RUNS }, (_, i) => play(MU0, 0, 1000 + i).regret[PULLS]).reduce((p, q) => p + q, 0) / RUNS, 1e-9);
        o.white_locked_on_this_run = s.mu[endedOn(s.G)] < 0.7 && s.G.regret[PULLS] > 3 * s.E.regret[PULLS];
        T.step(8); const n = s.step, cnt = [0, 1, 2].map(j => s.G.arms.slice(0, n).filter(q => q === j).length); o.plays_out = n >= 8 && n <= 10 && s.g.c.join() === cnt.join() && T.near(colG[0].scale.z, Math.max(0.01, ZS * s.G.arms.slice(0, n).reduce((acc, q, t) => acc + (q === 0 ? s.G.pays[t] : 0), 0) / cnt[0]), 1e-9);
        T.press(1); o.skips_to_the_end = s.step === PULLS && s.g.c.join() === s.G.n.join() && s.e.w.join() === s.E.sum.join();
        hs.forEach(h => T.dragTo(h, new V3(0, 1, 0.5 * ZS))); T.step(); o.equal_machines_no_regret = s.mu.every(v => v === 0.5) && T.near(hs[2].p.x, X[2]) && hs[2].p.y === 0 && s.G.regret[PULLS] === 0 && s.mE.avg[PULLS] === 0 && s.mG.wrong === 0;
        T.dragTo(hs[0], new V3(0, 0, 9)); T.dragTo(eh, new V3(-9, 0, 0)); T.step(); o.no_exploring_is_white = s.mu[0] === 0.95 && s.eps === 0 && T.near(eh.p.y, -1.6) && play(s.mu, 0, 2 * s.seed + 1).arms.join() === s.E.arms.join() && s.mE.wrong === many(s.mu, 0, 5000).wrong;
        T.dragTo(eh, rail.at(1)); const before = s.G.arms.join(); T.press(0); o.new_run = s.eps === EMAX && s.seed === SEED0 + 1 && s.G.arms.join() !== before && s.step <= 2;
        return o;
      },
    };
  },
};
