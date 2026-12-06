// Feature scaling: the same forty points, with feature x counted in units up to 100 times larger than feature y.
// The picture never changes, but distance does: the five nearest neighbours come from a tall band that ignores y,
// and gradient descent crawls. Dividing each feature by its own spread cures both, whatever the units.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 40, KN = 5, GD = 60, CAP = 5000, R0 = 0.5, Q0 = [0.4, 0.5];
export const PTS = (() => { const r = rng(23), out = []; for (let i = 0; i < N; i++) { const x = (r() * 2 - 1) * 1.7, y = (r() * 2 - 1) * 1.7; out.push({ x, y, red: y + 0.25 * x + (r() - 0.5) * 0.5 > 0 }); } return out; })();
const mean = v => v.reduce((a, b) => a + b, 0) / v.length, spread = v => { const m = mean(v); return Math.sqrt(mean(v.map(w => (w - m) ** 2))); };
export const SDX = spread(PTS.map(p => p.x)), SDY = spread(PTS.map(p => p.y));
// Squared distance when a step of 1 along x counts sx and a step of 1 along y counts sy.
export const dist2 = (p, q, sx, sy) => (sx * (p.x - q.x)) ** 2 + (sy * (p.y - q.y)) ** 2;
export const nearest = (pts, q, kn, sx, sy, skip = -1) => pts.map((p, i) => ({ i, d: dist2(p, q, sx, sy) })).filter(n => n.i !== skip).sort((a, b) => a.d - b.d).slice(0, kn);
export const votesRed = (pts, nb) => nb.filter(n => pts[n.i].red).length;
// How many points get their own colour from their five nearest neighbours, each point left out of its own vote.
export const leftOutRight = (pts, kn, sx, sy) => pts.filter((p, i) => (2 * votesRed(pts, nearest(pts, p, kn, sx, sy, i)) > kn) === p.red).length;
// Gradient descent on the squared error of a line through the two features, from zero, with the largest safe fixed step
// (1 over the steepest curvature). left[k] is the share of the avoidable loss still there after k steps.
export function descend(pts, sx, sy) {
  const n = pts.length, mx = mean(pts.map(p => p.x)), my = mean(pts.map(p => p.y)), mt = mean(pts.map(p => p.red ? 1 : -1)); let hxx = 0, hxy = 0, hyy = 0, bx = 0, by = 0;
  for (const p of pts) { const a = sx * (p.x - mx), c = sy * (p.y - my), t = (p.red ? 1 : -1) - mt; hxx += a * a / n; hxy += a * c / n; hyy += c * c / n; bx += a * t / n; by += c * t / n; }
  const tr = hxx + hyy, det = hxx * hyy - hxy * hxy, disc = Math.sqrt(tr * tr / 4 - det), eta = 1 / (tr / 2 + disc); let dx = -(hyy * bx - hxy * by) / det, dy = -(hxx * by - hxy * bx) / det;
  const loss = () => 0.5 * (hxx * dx * dx + 2 * hxy * dx * dy + hyy * dy * dy), e0 = loss(), left = [1]; let steps = CAP + 1;
  for (let i = 1; i <= CAP; i++) { const gx = hxx * dx + hxy * dy, gy = hxy * dx + hyy * dy; dx -= eta * gx; dy -= eta * gy; const e = loss() / e0; if (i <= GD) left.push(e); if (e <= 0.01 && steps > CAP) steps = i; if (steps <= CAP && i >= GD) break; }
  return { left, steps, cond: (tr / 2 + disc) / (tr / 2 - disc) };   // steps: how many it took to cut the avoidable loss 100-fold (CAP + 1 if it never did)
}
export default {
  id: 'feature-scaling', group: 'ML: evaluation', title: 'Feature scaling', blurb: 'Big units on one feature bend every distance.',
  create(k) {
    k.refGrid(2);
    const s = { scale: 10, std: false, sx: 10, sy: 1, nb: [], red: 0, right: 0, raw: null, same: descend(PTS, 1 / SDX, 1 / SDY), ax: 0, ay: 0, built: '' };
    const q = k.handle(new V3(Q0[0], Q0[1], 0), C.yellow, { radius: 0.12, constrain: v => { v.x = Math.max(-1.95, Math.min(1.95, v.x)); v.y = Math.max(-1.95, Math.min(1.95, v.y)); v.z = 0; return v; } });
    const rail = k.rail(new V3(-1.6, -2.4, 0), new V3(1.6, -2.4, 0)), hr = k.handle(rail.at(R0), C.pink, { radius: 0.12, constrain: rail.constrain });
    k.label('units of x: 1 to 100 times those of y', css(C.pink), { size: 0.6, wide: 5, px: 52, upright: true }).position.set(0, -2.4, -0.32);
    k.label('x', '#9aa3b2', { size: 0.7 }).position.set(2.2, 0, 0.1); k.label('y', '#9aa3b2', { size: 0.7 }).position.set(0, 2.2, 0.1);
    PTS.forEach(p => { k.ball(p.red ? C.red : C.blue, 0.06).position.set(p.x, p.y, 0.03); });
    const links = k.dyn(2 * KN, 0xffffff, 0.9), oval = k.dyn(65, 0xffffff, 0.9, true), a = new V3(), b = new V3();
    return {
      hint: 'Slide the pink ball to count x in larger units. Move the yellow ball to ask about a point.',
      buttons: [{ label: () => s.std ? 'Raw units' : 'Same scale', act: () => { s.std = !s.std; } }],
      s, q, hr, rail,
      chart: () => ({ title: 'Gradient descent: loss left to remove', xlabel: 'Step', ylabel: 'Share of the avoidable loss left', log: true, ymin: 1e-4, ymax: 1, xmax: GD,
        series: [{ name: 'Raw units', color: css(C.pink), ys: s.raw ? s.raw.left : [1], faint: s.std }, { name: 'Same scale', color: css(C.green), ys: s.same.left, faint: !s.std }] }),
      update() {
        s.scale = 10 ** (2 * rail.t(hr.p)); s.sx = s.std ? 1 / SDX : s.scale; s.sy = s.std ? 1 / SDY : 1;
        const key = s.scale + ':' + s.std; if (key !== s.built) { s.built = key; s.raw = descend(PTS, s.scale, 1); s.right = leftOutRight(PTS, KN, s.sx, s.sy); }
        s.nb = nearest(PTS, q.p, KN, s.sx, s.sy); s.red = votesRed(PTS, s.nb); const r = Math.sqrt(s.nb[KN - 1].d); s.ax = r / s.sx; s.ay = r / s.sy;
        s.nb.forEach((n, j) => { links.put(2 * j, a.set(q.p.x, q.p.y, 0.03)); links.put(2 * j + 1, b.set(PTS[n.i].x, PTS[n.i].y, 0.03)); }); links.flush(2 * KN);
        // every spot on the white oval is as far from the yellow ball as its fifth neighbour, in the units in use
        for (let i = 0; i < 65; i++) { const th = i * Math.PI / 32; oval.put(i, a.set(Math.max(-2, Math.min(2, q.p.x + s.ax * Math.cos(th))), Math.max(-2, Math.min(2, q.p.y + s.ay * Math.sin(th))), 0.02)); } oval.flush(65); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee', X = 470) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, X, y); }, g = s.std ? s.same : s.raw, red = 2 * s.red > KN; if (!g) return;
        row('Spread of x over spread of y', fmt(s.scale * SDX / SDY, 1), 138, css(C.pink), 560); row('Distances measured in', s.std ? 'spreads (same scale)' : 'raw units', 190, s.std ? css(C.green) : css(C.pink), 420);
        row('Five nearest vote', s.red + ' red, ' + (KN - s.red) + ' blue', 250, css(red ? C.red : C.blue), 400); row('Right, each point left out', s.right + ' of ' + N, 302, '#e8eaee', 500);
        row('Gradient descent steps needed', g.steps > CAP ? 'over ' + CAP : String(g.steps), 354, '#e8eaee', 560);
        x.font = '24px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('(steps to remove 99% of the loss that can be removed)', 44, 390);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.std ? ['Each feature is divided by its own spread, so both', 'count the same whatever their units. The white oval', '(everything as near as the fifth neighbour) is round', 'again, and gradient descent needs only a few steps.', 'Slide the pink ball: nothing here changes any more.']
          : s.scale < 1.5 ? ['The two features have about the same spread, so', 'plain distance treats them fairly and gradient', 'descent is quick. Now slide the pink ball.']
          : ['Distance adds squared differences, so the feature', 'with the big numbers decides. The white oval is so', 'tall that it ignores y, and the neighbours vote badly.', 'Gradient descent must keep its step small for the', 'steep x direction, so it crawls along y.']).forEach((l, i) => x.fillText(l, 44, 436 + 38 * i));
      },
      reset() { s.std = false; q.p.set(Q0[0], Q0[1], 0); hr.p.copy(rail.at(R0)); s.built = ''; k.dirty(); },
      test(T) {
        const o = {}, order = (f) => PTS.map((p, i) => [f(p), i]).sort((u, v) => u[0] - v[0]).slice(0, KN).map(u => u[1]), ids = () => s.nb.map(n => n.i).join();
        const loo = (f) => PTS.filter((p, i) => { const nb = PTS.map((w, j) => [f(p, w), j]).filter(u => u[1] !== i).sort((u, v) => u[0] - v[0]).slice(0, KN); return (nb.filter(u => PTS[u[1]].red).length >= 3) === p.red; }).length;
        o.starts_raw_times_10 = T.near(s.scale, 10, 1e-9) && !s.std && ids() === order(p => Math.hypot(10 * (p.x - q.p.x), p.y - q.p.y)).join() && s.right === loo((p, w) => Math.hypot(10 * (p.x - w.x), p.y - w.y));
        const far = PTS[s.nb[KN - 1].i]; o.fifth_neighbour_on_the_oval = T.near(((far.x - q.p.x) / s.ax) ** 2 + ((far.y - q.p.y) / s.ay) ** 2, 1, 1e-9) && T.near(s.ay / s.ax, 10, 1e-9);
        // gradient descent against its closed form: after the first step only the shallow direction is left, shrinking by (1 - 1/condition) squared each step
        const ax = PTS.map(p => 10 * (p.x - mean(PTS.map(w => w.x)))), ay = PTS.map(p => p.y - mean(PTS.map(w => w.y))), tt = PTS.map(p => (p.red ? 1 : -1) - mean(PTS.map(w => w.red ? 1 : -1)));
        const hxx = mean(ax.map(v => v * v)), hxy = mean(ax.map((v, i) => v * ay[i])), hyy = mean(ay.map(v => v * v)), bx = mean(ax.map((v, i) => v * tt[i])), by = mean(ay.map((v, i) => v * tt[i])), det = hxx * hyy - hxy * hxy, l1 = (hxx + hyy) / 2 + Math.sqrt(((hxx - hyy) / 2) ** 2 + hxy * hxy), l2 = det / l1;
        const wx = (hyy * bx - hxy * by) / det, wy = (hxx * by - hxy * bx) / det, nrm = Math.hypot(hxy, l1 - hxx), c1 = (wx * hxy + wy * (l1 - hxx)) / nrm, c2 = (-wx * (l1 - hxx) + wy * hxy) / nrm, slow = l2 * c2 * c2 / (l1 * c1 * c1 + l2 * c2 * c2);
        o.descent_matches_closed_form = T.near(s.raw.cond, l1 / l2, 1e-6 * l1 / l2) && [1, 10, 60].every(n => T.near(s.raw.left[n], slow * (1 - l2 / l1) ** (2 * n), 1e-9)) && s.raw.left.length === GD + 1;
        o.raw_units_crawl = s.raw.steps > 10 * s.same.steps && s.raw.left.every((v, i) => i === 0 || v <= s.raw.left[i - 1]);
        T.dragTo(hr, rail.at(0)); T.step(); const plain = s.right; o.equal_units_plain_distance = s.scale === 1 && ids() === order(p => Math.hypot(p.x - q.p.x, p.y - q.p.y)).join() && plain === loo((p, w) => Math.hypot(p.x - w.x, p.y - w.y));
        T.dragTo(hr, new V3(9, -2.4, 0)); T.dragTo(q, new V3(-0.6, 0.9, 1)); T.step(); const big = s.right; o.big_units_hurt = T.near(s.scale, 100, 1e-9) && q.p.z === 0 && big === loo((p, w) => Math.hypot(100 * (p.x - w.x), p.y - w.y)) && big < plain - 5 && s.raw.steps > CAP;
        T.press(0); T.step(); const fixed = s.right, at100 = ids(); T.dragTo(hr, rail.at(0.2)); T.step(); o.same_scale_ignores_units = s.std && s.right === fixed && ids() === at100 && fixed === loo((p, w) => Math.hypot((p.x - w.x) / SDX, (p.y - w.y) / SDY)) && fixed > big + 5 && s.same.steps < 20;
        return o;
      },
    };
  },
};
