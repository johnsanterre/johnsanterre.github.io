// Backtracking line search: how far to go along the downhill line. The slope promises a certain fall for each unit
// of step (the grey line). A trial step is accepted when the surface there has fallen by at least a chosen share
// of that promise (it is on or below the pink line). If not, the step is halved and tried again.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DROP = 0.5, R = 0.1, LIM = 1.95, A = 0.66, B = 0.3, TMIN = 0.5, TMAX = 4, CMIN = 0.05, CMAX = 0.9, RY = -2.5, NC = 60, MAXT = 12, LOW = -0.3, FLAT = 1e-18, START = [-1.3, 1.6];
export const f = (x, y) => 0.5 * (A * x * x + B * y * y), grad = (x, y) => [A * x, B * y];
// Try the step t0 along minus the slope; while the height has not fallen by c t |slope|², halve the step.
export function backtrack(x, y, t0, c, F = f, G = grad) {
  let [gx, gy] = G(x, y); if (gx * gx + gy * gy < FLAT) gx = gy = 0;   // a slope that is zero to rounding is treated as zero
  const g2 = gx * gx + gy * gy, f0 = F(x, y), tries = []; let t = t0;
  for (let i = 0; i < MAXT; i++) { const h = F(x - t * gx, y - t * gy), ok = h <= f0 - c * t * g2; tries.push({ t, h, ok }); if (ok) return { tries, g2, f0, t, h }; t /= 2; }
  return { tries, g2, f0, t: 0, h: f0 };
}
// On this bowl the height along the line is a parabola, lowest at this step.
export const bestStep = (x, y) => { const [gx, gy] = grad(x, y), q = A * gx * gx + B * gy * gy; return gx * gx + gy * gy >= FLAT ? (gx * gx + gy * gy) / q : 0; };
export default {
  id: 'line-search', group: 'Optimization', title: 'Backtracking line search', blurb: 'Halve the step until the height falls enough.',
  create(k) {
    k.surface((x, y) => f(x, y) - DROP, { n: 44, opacity: 0.6 });   // everything is drawn DROP lower, so the viewer looks down into the bowl
    const s = { t0: 0, c: 0, r: null, best: 0, phi: [], need: [], nneed: 0 }, onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y) - DROP + R; return v; };
    const start = k.handle(onSurface(new V3(START[0], START[1], 0)), C.yellow, { radius: 0.12, constrain: onSurface });
    const rt = k.rail(new V3(-2, RY, 0), new V3(-0.3, RY, 0)), rc = k.rail(new V3(0.3, RY, 0), new V3(2, RY, 0)), ht = k.handle(rt.at(0.5), C.white, { radius: 0.12, constrain: rt.constrain }), hc = k.handle(rc.at(0.5), C.pink, { radius: 0.12, constrain: rc.constrain });
    k.label('first step', '#e8eaee', { size: 0.6, wide: 3, px: 64, upright: true }).position.set(-1.15, RY, 0.3); k.label('share required', css(C.pink), { size: 0.6, wide: 3, px: 64, upright: true }).position.set(1.15, RY, 0.3);
    start.mesh.renderOrder = 2; const curve = k.dyn(NC + 1, C.white, 1, true), tan = k.dyn(2, C.grey, 1), need = k.dyn(2, C.pink, 1), postR = k.dyn(2 * MAXT, C.red, 1), postG = k.dyn(2, C.green, 1);
    const reds = Array.from({ length: MAXT }, () => k.ball(C.red, 0.06)), green = k.ball(C.green, 0.09), p = new V3(), q = new V3();
    return {
      hint: 'Carry the yellow ball anywhere. The white ball sets the first step, the pink ball the share required.',
      s, start, ht, hc, rt, rc,
      chart: () => ({ title: 'Height along the downhill line', xlabel: 'Length of the step', ylabel: 'Height', ymin: 0, ymaxMin: 0.5, xmax: NC, xticks: [0, 0.5, 1].map(u => ({ i: u * NC, label: fmt(u * s.t0) })),
        series: [{ name: 'Surface', color: '#e8eaee', ys: s.phi, mark: Math.round(NC * s.r.t / s.t0) }, { name: 'Height required', color: css(C.pink), ys: s.need, n: s.nneed }] }),
      update() {
        s.t0 = TMIN + (TMAX - TMIN) * rt.t(ht.p); s.c = CMIN + (CMAX - CMIN) * rc.t(hc.p); onSurface(start.p);
        const x = start.p.x, y = start.p.y, [gx, gy] = grad(x, y), r = s.r = backtrack(x, y, s.t0, s.c), at = (t, z, v) => v.set(x - t * gx, y - t * gy, z - DROP); s.best = bestStep(x, y);
        // the line is drawn as far as the first step, or to the edge of the picture if that comes sooner
        const exit = (v, g) => g > 0 ? (v + 2) / g : g < 0 ? (v - 2) / g : Infinity, te = Math.min(s.t0, exit(x, gx), exit(y, gy)), drop = (c, t) => Math.min(t, c * r.g2 > 0 ? (r.f0 - LOW) / (c * r.g2) : t);
        for (let i = 0; i <= NC; i++) { const t = te * i / NC; curve.put(i, at(t, f(x - t * gx, y - t * gy) + 0.012, p)); const u = s.t0 * i / NC; s.phi[i] = f(x - u * gx, y - u * gy); s.need[i] = r.f0 - s.c * u * r.g2; } curve.flush();
        s.nneed = s.need.findIndex(v => v < 0); if (s.nneed < 0) s.nneed = NC + 1;
        tan.put(0, at(0, r.f0, p)); tan.put(1, at(drop(1, te), r.f0 - drop(1, te) * r.g2, p)); tan.flush(); need.put(0, at(0, r.f0, p)); need.put(1, at(drop(s.c, te), r.f0 - s.c * drop(s.c, te) * r.g2, p)); need.flush();
        // a post at every trial, from the surface to the pink line: red where the surface is above the line, green where it has passed
        let n = 0; green.visible = false; postG.flush(0); reds.forEach(b => { b.visible = false; });
        r.tries.forEach((tr, i) => { if (tr.t > te + 1e-9) return; at(tr.t, tr.h, p); at(tr.t, Math.max(LOW, r.f0 - s.c * tr.t * r.g2), q);
          if (tr.ok) { green.visible = true; green.position.copy(p); postG.put(0, p); postG.put(1, q); postG.flush(2); } else { reds[i].visible = true; reds[i].position.copy(p); postR.put(n++, p); postR.put(n++, q); } });
        postR.flush(n); k.dirty();
      },
      draw(x) {
        const r = s.r, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 420, y); };
        row('First step', fmt(s.t0), 150); row('Share required', fmt(s.c), 204, css(C.pink)); row('Times halved', String(r.tries.length - 1), 258, css(C.red)); row('Accepted step', r.g2 === 0 ? 'none' : fmt(r.t, 3), 312, css(C.green)); row('Height', fmt(r.f0, 3) + ' to ' + fmt(r.h, 3), 366, css(C.green)); row('Best possible step', r.g2 === 0 ? 'none' : fmt(s.best, 3), 420, '#9aa3b2');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = r.g2 === 0 ? ['The ball is at the bottom of the bowl. The slope is', 'zero there, so there is no downhill line to search.']
          : ['The grey line is the fall the slope promises. The', 'pink line asks for only a share of it. A trial step', 'fails (red) if the surface there is above the pink', 'line, and the step is halved. Green is the first to pass.'];
        t.forEach((l, i) => x.fillText(l, 44, 486 + 38 * i));
      },
      reset() { onSurface(start.p.set(START[0], START[1], 0)); ht.p.copy(rt.at(0.5)); hc.p.copy(rc.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, rnd = rng(9); T.step();
        // on a bowl the height along the line is a parabola, so the rule can be worked out by hand: a step t passes exactly when t <= 2 (1 - c) t*, where t* is the best step
        let rule = true, first = true, lower = true;
        for (let i = 0; i < 400; i++) { const x = rnd() * 3.8 - 1.9, y = rnd() * 3.8 - 1.9, t0 = TMIN + rnd() * (TMAX - TMIN), c = CMIN + rnd() * (CMAX - CMIN), r = backtrack(x, y, t0, c), [gx, gy] = grad(x, y); let t = t0; while (t > 2 * (1 - c) * bestStep(x, y)) t /= 2;
          if (Math.abs(r.t - t) > 1e-12) rule = false; if (!(r.h < r.f0)) lower = false;
          if (r.tries.some((tr, j) => (f(x - tr.t * gx, y - tr.t * gy) <= r.f0 - c * tr.t * r.g2) !== (j === r.tries.length - 1)) || r.tries.some((tr, j) => !T.near(tr.t, t0 / 2 ** j, 1e-12))) first = false; }
        o.matches_the_parabola_rule = rule; o.first_trial_to_pass = first; o.accepted_step_goes_down = lower;
        // the best step, found again by trying 60 000 step lengths
        const [gx, gy] = grad(START[0], START[1]); let bt = 0, bh = Infinity; for (let i = 0; i <= 60000; i++) { const h = f(START[0] - i * 1e-4 * gx, START[1] - i * 1e-4 * gy); if (h < bh) { bh = h; bt = i * 1e-4; } } o.best_step = T.near(s.best, bt, 2e-4) && T.near(bestStep(1.3, 0), 1 / A, 1e-12) && T.near(bestStep(0, -0.7), 1 / B, 1e-12);
        o.start = T.near(s.t0, (TMIN + TMAX) / 2, 1e-9) && T.near(s.c, (CMIN + CMAX) / 2, 1e-9) && s.r.tries.length === 2 && T.near(s.r.t, s.t0 / 2, 1e-12) && T.near(green.position.z, s.r.h - DROP, 1e-9) && s.r.h < s.r.f0;
        T.dragTo(hc, rc.at(1)); T.step(); const strict = s.r.tries.length; o.stricter_share_halves_more = T.near(s.c, CMAX, 1e-9) && strict > 2 && s.r.t <= 2 * (1 - CMAX) * s.best && 2 * s.r.t > 2 * (1 - CMAX) * s.best;
        T.dragTo(hc, rc.at(0)); T.dragTo(ht, rt.at(0)); T.step(); o.small_first_step_passes_at_once = T.near(s.t0, TMIN, 1e-9) && T.near(s.c, CMIN, 1e-9) && s.r.tries.length === 1 && s.r.t === s.t0;
        // a trial that lands outside the picture never passes, so the accepted point is always in view
        let hidden = false; for (let i = -19; i <= 19; i++) for (let j = -19; j <= 19; j++) for (const t0 of [1, 2, 3, 4]) { const x = i / 10, y = j / 10, r = backtrack(x, y, t0, CMIN), g = grad(x, y); if (Math.max(Math.abs(x - r.t * g[0]), Math.abs(y - r.t * g[1])) > 2) hidden = true; } o.accepted_point_in_view = !hidden;
        T.dragTo(start, new V3(0, 0, 1)); T.step(); o.at_the_bottom = Math.hypot(start.p.x, start.p.y) < 1e-9 && s.r.g2 === 0 && s.r.tries.length === 1 && s.r.h === s.r.f0 && s.r.f0 < 1e-18 && s.best === 0 && backtrack(1e-12, -1e-12, 2, 0.5).g2 === 0 && backtrack(1e-6, 0, 2, 0.5).g2 > 0;
        o.on_surface = T.dragTo(start, new V3(9, 9, 0)) && T.near(start.p.x, LIM) && T.near(start.p.z, f(LIM, LIM) - DROP + R, 1e-9);
        return o;
      },
    };
  },
};
