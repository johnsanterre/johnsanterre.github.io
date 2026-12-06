// Flow of a matrix: the equation x′ = Ax carries every point of a plane along a curve, and after time t the point
// that began at x has reached e^(tA) x. The two arrows are the velocities at (1, 0) and (0, 1), the columns of A.
// The plane stands as a wall, and the pink curve is one path drawn with time coming out of the wall.
import { THREE, C, css, fmt, rng, softSnap, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NP = 150, TMAX = 4, ZT = 0.45, KT = 120, EPS = 1e-9, X0 = [1.5, 0.5], LIM = 2;
const FLOWS = [[-0.3, -1.5, 1.5, -0.3], [0.2, -1.5, 1.5, 0.2], [0.5, 1, 1, -0.5], [0, -1.5, 1.5, 0]];   // each is a11, a12, a21, a22
// e^(tA) for A = [a b; c d], in closed form. A is m I + B with B² = D I, so e^(tB) = cosh(wt) I + (sinh(wt)/w) B, w² = D.
export function expm(A, t, out = []) {
  const [a, b, c, d] = A, m = (a + d) / 2, D = ((a - d) / 2) ** 2 + b * c, w = Math.sqrt(Math.abs(D)), e = Math.exp(m * t);
  const ch = D > 1e-12 ? Math.cosh(w * t) : D < -1e-12 ? Math.cos(w * t) : 1, sh = D > 1e-12 ? Math.sinh(w * t) / w : D < -1e-12 ? Math.sin(w * t) / w : t;
  out[0] = e * (ch + sh * (a - m)); out[1] = e * sh * b; out[2] = e * sh * c; out[3] = e * (ch + sh * (d - m)); return out;
}
// The eigenvalues: re ± im i when they are a complex pair, otherwise the two real numbers l1 >= l2.
export function eigen(A) { const [a, b, c, d] = A, m = (a + d) / 2, D = ((a - d) / 2) ** 2 + b * c, w = Math.sqrt(Math.abs(D)); return D < -EPS ? { re: m, im: w } : { l1: m + w, l2: m - w, im: 0 }; }
export function kind(A) { const e = eigen(A); return e.im ? (e.re < -EPS ? 'spiral in' : e.re > EPS ? 'spiral out' : 'turning') : e.l1 > EPS && e.l2 < -EPS ? 'saddle' : e.l1 < -EPS ? 'sink' : e.l2 > EPS ? 'source' : 'edge'; }
const TITLE = { 'spiral in': 'Spiral in', 'spiral out': 'Spiral out', turning: 'Pure turning', saddle: 'Saddle', sink: 'Falling in', source: 'Pushed out', edge: 'A still line' };
export default {
  id: 'matrix-exponential', group: 'Linear algebra', title: 'Flow of a matrix', blurb: 'x′ = Ax carries every point along a curve.',
  create(k) {
    // The picture is built lying flat with time as its third direction, inside a group that stands it up as a wall facing
    // the viewer: the plane's two coordinates run right and up, and time runs out of the wall. The balls live on the wall.
    const G = k.add(new THREE.Group()), wall = []; G.rotation.x = Math.PI / 2; for (let a = -2; a <= 2; a++) wall.push(-2, a, 0, 2, a, 0, a, -2, 0, a, 2, 0); G.add(k.segs(wall, 0x9aa3b2, 0.22));
    const on = (v, L) => { v.x = Math.max(-L, Math.min(L, v.x)); v.z = Math.max(-L, Math.min(L, v.z)); v.y = 0; return v; }, flat = v => on(softSnap(v), 2.2), loc = (h, out) => out.set(h.p.x, h.p.z, 0);
    const hx = k.handle(new V3(X0[0], 0, X0[1]), C.yellow, { constrain: v => on(v, LIM) });
    const hc = [k.handle(new V3(), C.green, { radius: 0.12, constrain: flat }), k.handle(new V3(), C.red, { radius: 0.12, constrain: flat })];
    const E = [new V3(1, 0, 0), new V3(0, 1, 0)], vel = [k.arrow(C.green, { shaft: 0.03, head: 0.2, headR: 0.08 }), k.arrow(C.red, { shaft: 0.03, head: 0.2, headR: 0.08 })], w = new V3();
    E.forEach((e, i) => { k.ball([C.green, C.red][i], 0.05).position.copy(e); k.label(i ? '(0, 1)' : '(1, 0)', css([C.green, C.red][i]), { size: 0.5, wide: 2, upright: true, px: 64 }).position.copy(e).add(new V3(i ? -0.42 : 0, i ? 0 : -0.3, 0.02)); });
    k.label('time', css(C.pink), { size: 0.6, wide: 2, upright: true, px: 64 }).position.set(0, 0.2, ZT * TMAX + 0.1); k.add(k.segs([0, 0, 0, 0, 0, ZT * TMAX], C.pink, 0.5));
    let r = rng(3); const pts = Array.from({ length: NP }, () => new V3()), life = new Float32Array(NP), born = new Uint32Array(NP), m4 = new THREE.Matrix4(), v = new V3();
    const spawn = i => { pts[i].set(r() * 4 - 2, r() * 4 - 2, 0.012); life[i] = 1.5 + 3 * r(); born[i]++; };
    const dots = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 6), new THREE.MeshBasicMaterial({ color: C.teal }), NP)); dots.frustumCulled = false; const streak = k.dyn(2 * NP, C.teal, 0.55);
    const path = k.dyn(KT + 1, C.yellow, 1, true), lift = k.dyn(KT + 1, C.pink, 1, true), drop = k.dyn(2, 0x9aa3b2, 0.8), rider = k.ball(C.pink, 0.08), shade = k.ball(C.yellow, 0.06);
    const s = { A: FLOWS[0].slice(), t: 0, flow: 0, kind: '', xt: new V3(), dist: new Array(KT + 1).fill(0), n: KT + 1 };
    const load = n => { s.flow = n; const [a, b, c, d] = FLOWS[n]; hc[0].p.set(1 + a, 0, c); hc[1].p.set(b, 0, 1 + d); s.t = 0; };
    const seed = () => { r = rng(3); for (let i = 0; i < NP; i++) spawn(i); }; load(0); seed();
    const balls = new Set([G, hx.mesh, hc[0].mesh, hc[1].mesh]); for (const o of k.math.children.slice()) if (!balls.has(o)) G.add(o);   // everything but the balls goes on the wall
    const E4 = [], at = (t, out) => { const e = expm(s.A, t, E4); return out.set(e[0] * hx.p.x + e[1] * hx.p.z, e[2] * hx.p.x + e[3] * hx.p.z, 0); };
    return {
      hint: 'Move the yellow point to start somewhere else. The green and red balls set the two columns of A.',
      buttons: [{ label: () => 'Next flow', act: () => load((s.flow + 1) % FLOWS.length) }],
      s, hx, hc, pts, born, at,
      chart: () => ({ title: 'Distance from the origin', xlabel: 'Time', ylabel: 'Distance (each line is ten times more)', log: true, ymin: 0.01, ymax: 100, xmax: KT, xticks: [0, 1, 2, 3, 4].map(t => ({ i: t * KT / TMAX, label: String(t) })),
        series: [{ name: 'The yellow path', color: css(C.yellow), ys: s.dist, n: s.n, mark: Math.min(s.n - 1, Math.round(Math.min(s.t, TMAX) * KT / TMAX)) }] }),
      update(dt) {
        s.A = [hc[0].p.x - 1, hc[1].p.x, hc[0].p.z, hc[1].p.z - 1]; s.kind = kind(s.A); hc.forEach((h, i) => vel[i].set(E[i], loc(h, w)));
        if (hx.held || hc.some(h => h.held)) s.t = 0; else { s.t += dt * 0.7; if (s.t > TMAX + 0.7) s.t = 0; }
        // the cloud: every dot is moved by e^(dt A), exactly, and starts again somewhere new when it leaves or grows old
        const e = expm(s.A, dt, E4), [a, b, c, d] = s.A;
        pts.forEach((p, i) => { p.set(e[0] * p.x + e[1] * p.y, e[2] * p.x + e[3] * p.y, p.z); life[i] -= dt; if (life[i] < 0 || Math.abs(p.x) > LIM || Math.abs(p.y) > LIM || Math.hypot(p.x, p.y) < 0.03) spawn(i);
          dots.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)); streak.put(2 * i, p); streak.put(2 * i + 1, v.set(p.x - 0.1 * (a * p.x + b * p.y), p.y - 0.1 * (c * p.x + d * p.y), p.z)); });
        dots.instanceMatrix.needsUpdate = true; streak.flush();
        // the yellow path of the chosen point for four units of time, and the same path drawn with time as its third direction
        s.n = KT + 1; for (let i = 0; i <= KT; i++) { const t = TMAX * i / KT; at(t, v); s.dist[i] = Math.hypot(v.x, v.y); if (i < s.n && (Math.abs(v.x) > 2.2 || Math.abs(v.y) > 2.2)) s.n = i; if (i < s.n) { v.z = 0.02; path.put(i, v); v.z = ZT * t; lift.put(i, v); } }
        path.flush(s.n); lift.flush(s.n); const tt = Math.min(s.t, TMAX); at(tt, s.xt); const inside = Math.abs(s.xt.x) <= 2.2 && Math.abs(s.xt.y) <= 2.2;
        rider.visible = shade.visible = drop.obj.visible = inside; shade.position.set(s.xt.x, s.xt.y, 0.02); rider.position.set(s.xt.x, s.xt.y, ZT * tt); drop.put(0, shade.position); drop.put(1, rider.position); drop.flush(); k.dirty();
      },
      draw(x) {
        const e = eigen(s.A), [a, b, c, d] = s.A;
        x.font = '50px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(TITLE[s.kind], 44, 160);
        x.font = '36px ' + SERIF; x.textAlign = 'right'; [[a, b], [c, d]].forEach((row, i) => row.forEach((t, j) => { x.fillStyle = css(j ? C.red : C.green); x.fillText(fmt(t), 580 + 124 * j, 136 + 46 * i); })); x.textAlign = 'left';
        x.strokeStyle = '#e8eaee'; x.lineWidth = 3; x.beginPath(); x.moveTo(474, 100); x.lineTo(462, 100); x.lineTo(462, 196); x.lineTo(474, 196); x.moveTo(706, 100); x.lineTo(718, 100); x.lineTo(718, 196); x.lineTo(706, 196); x.stroke();
        x.fillStyle = '#e8eaee'; x.font = 'italic 36px ' + SERIF; x.fillText('A =', 386, 160);
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 330, y); };
        row('Eigenvalues', e.im ? fmt(e.re) + ' ± ' + fmt(e.im) + ' i' : fmt(e.l1) + ' and ' + fmt(e.l2), 250, '#e8eaee');
        row('Start, x(0)', '(' + fmt(hx.p.x) + ', ' + fmt(hx.p.z) + ')', 300, css(C.yellow)); row('x(t) at t = ' + fmt(Math.min(s.t, TMAX), 1), '(' + fmt(s.xt.x) + ', ' + fmt(s.xt.y) + ')', 350, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ({ 'spiral in': ['The eigenvalues are a complex pair. The imaginary', 'part turns every path and the negative real part', 'shrinks it, so every path winds into the origin.'],
          'spiral out': ['The eigenvalues are a complex pair. The imaginary', 'part turns every path and the positive real part', 'grows it, so every path winds away from the origin.'],
          turning: ['The eigenvalues are purely imaginary, so nothing', 'grows and nothing shrinks. Every path is a closed', 'loop, traced again and again.'],
          saddle: ['One eigenvalue is positive and one is negative.', 'Points are drawn in along one line through the', 'origin and thrown out along another.'],
          sink: ['Both eigenvalues are real and negative. Every point', 'is drawn into the origin without circling it.'], source: ['Both eigenvalues are real and positive. Every point', 'is pushed away from the origin without circling it.'],
          edge: ['An eigenvalue is zero: the points of one line', 'through the origin do not move at all.'] })[s.kind].concat(['The pink curve is the yellow path pulled out in time.']).forEach((l, i) => x.fillText(l, 44, 420 + 38 * i));
      },
      reset() { load(0); hx.p.set(X0[0], 0, X0[1]); seed(); k.dirty(); },
      test(T) {
        const o = {}, mul = (P, Qm) => [P[0] * Qm[0] + P[1] * Qm[2], P[0] * Qm[1] + P[1] * Qm[3], P[2] * Qm[0] + P[3] * Qm[2], P[2] * Qm[1] + P[3] * Qm[3]], same = (P, Qm, eps = 1e-9) => P.every((p, i) => Math.abs(p - Qm[i]) < eps * (1 + Math.abs(p)));
        // e^(tA) again, from its power series: I + tA + (tA)²/2! + ...
        const series = (A, t) => { let term = [1, 0, 0, 1], sum = [1, 0, 0, 1]; for (let n = 1; n < 80; n++) { term = mul(term, A).map(p => p * t / n); sum = sum.map((p, i) => p + term[i]); } return sum; };
        const all = FLOWS.concat([[1, 1, 0, 1], [0, 1, 0, 0], [-1, 0.5, 0, -2]]);
        o.closed_form_matches_series = all.every(A => [0.3, 1, 2.5, 4].every(t => same(expm(A, t), series(A, t), 1e-8)));
        o.adding_times_multiplies_maps = all.every(A => same(expm(A, 2.1), mul(expm(A, 0.8), expm(A, 1.3))) && same(expm(A, 0), [1, 0, 0, 1])) && all.every(A => { const e = expm(A, 1.7); return T.near(e[0] * e[3] - e[1] * e[2], Math.exp(1.7 * (A[0] + A[3])), 1e-9); });
        T.step(); const h = 1e-5, p = at(1.3, new V3()), q = at(1.3 + h, new V3()).sub(at(1.3 - h, new V3())).divideScalar(2 * h); o.velocity_is_A_times_x = s.kind === 'spiral in' && T.near(q.x, s.A[0] * p.x + s.A[1] * p.y, 1e-6) && T.near(q.y, s.A[2] * p.x + s.A[3] * p.y, 1e-6);
        const d0 = Math.hypot(...X0); o.spiral_shrinks_at_the_real_part = T.near(at(2, new V3()).length(), d0 * Math.exp(-0.3 * 2), 1e-9) && T.near(s.dist[KT], d0 * Math.exp(-0.3 * TMAX), 1e-9);
        const before = pts.map(p => p.clone()), b0 = Array.from(born), e1 = expm(s.A, 1 / 60); T.step(); let moved = 0; o.cloud_follows_the_flow = pts.every((p, i) => { if (born[i] !== b0[i]) return true; moved++; return T.near(p.x, e1[0] * before[i].x + e1[1] * before[i].y, 1e-9) && T.near(p.y, e1[2] * before[i].x + e1[3] * before[i].y, 1e-9); }) && moved > NP / 2;
        T.step(60); o.rider_is_on_the_path = s.t > 0.5 && s.xt.distanceTo(at(s.t, new V3())) < 1e-12 && T.near(rider.position.z, ZT * s.t, 1e-9);
        T.press(0); T.step(); o.spiral_out = s.kind === 'spiral out' && T.near(at(1, new V3()).length(), d0 * Math.exp(0.2), 1e-9);
        T.press(0); T.step(); const lam = Math.sqrt(1.25), ev = new V3(1, lam - 0.5, 0), here = () => loc(hx, new V3()); T.dragTo(hx, new V3(0.8, 0.3, 0.8 * (-lam - 0.5))); T.step();
        o.saddle = s.kind === 'saddle' && T.near(eigen(s.A).l1, lam, 1e-12) && at(1, new V3()).distanceTo(here().multiplyScalar(Math.exp(-lam))) < 1e-9 && hx.p.y === 0 && T.near(expm(s.A, 1)[0] * ev.x + expm(s.A, 1)[1] * ev.y, Math.exp(lam) * ev.x, 1e-9);
        T.press(0); T.dragTo(hx, new V3(1.2, 0, -0.7)); T.step(); o.pure_turning_closes_up = s.kind === 'turning' && at(2 * Math.PI / 1.5, new V3()).distanceTo(here()) < 1e-9 && s.dist.every(v => T.near(v, hx.p.length(), 1e-9)) && s.n === KT + 1;
        T.dragTo(hc[0], new V3(1.4, 0.5, 0.7)); T.dragTo(hc[1], new V3(-0.8, 0, 0.52)); T.step(); o.balls_set_the_columns = T.near(s.A[0], 0.4, 1e-9) && T.near(s.A[2], 0.7, 1e-9) && T.near(s.A[1], -0.8, 1e-9) && T.near(s.A[3], -0.5, 1e-9) && hc[0].p.y === 0 && same(expm(s.A, 1.9), series(s.A, 1.9), 1e-8);
        T.dragTo(hc[0], new V3(1, 0, 0)); T.dragTo(hc[1], new V3(0, 0, 1)); T.step(); o.zero_matrix_moves_nothing = s.kind === 'edge' && at(3, new V3()).distanceTo(here()) < 1e-12;
        return o;
      },
    };
  },
};
