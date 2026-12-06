// Autoencoder: 80 noisy points near a curved sheet are each squeezed to two numbers and rebuilt as three. Two
// numbers can only name places on a sheet, so the rebuilt points lie on one. A network with no bends learns the
// flat plane that principal components give; one with tanh units follows the curve and drops the noise off it.
import { THREE, C, css, fmt, rng, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 80, SD = 0.1, LR = 0.01, PER_FRAME = 4, TOTAL = 2000, TILT = 0.5, ct = Math.cos(TILT), st = Math.sin(TILT), ZC = 0.8;
// The true sheet: height h over (u, v) in its own tilted frame, and the change between that frame and the room's.
export const sheet = (u, v) => 0.4 * u * u - 0.25 * v * v;
export const toWorld = (u, v, h) => [u * ct - h * st, v, ZC + u * st + h * ct];
export const toSheet = p => [p[0] * ct + (p[2] - ZC) * st, p[1], -p[0] * st + (p[2] - ZC) * ct];
export const offSheet = p => { const q = toSheet(p); return q[2] - sheet(q[0], q[1]); };
export function data(seed) { const r = rng(seed), g = () => (r() + r() + r() + r() - 2) * 1.73, out = []; for (let i = 0; i < N; i++) { const u = (r() * 2 - 1) * 1.3, v = (r() * 2 - 1) * 1.3; out.push(toWorld(u, v, sheet(u, v) + SD * g())); } return out; }
export const meanOf = pts => [0, 1, 2].map(i => pts.reduce((a, p) => a + p[i], 0) / pts.length);
// A small fully connected network. sizes lists the layer widths; the layers named in bent end in tanh.
export function make(sizes, bent, seed, mean) {
  const r = rng(seed), L = []; for (let l = 0; l + 1 < sizes.length; l++) { const a = sizes[l], b = sizes[l + 1], z = n => new Float64Array(n); L.push({ a, b, bent: bent.includes(l), w: Float64Array.from({ length: a * b }, () => (r() * 2 - 1) / Math.sqrt(a)), c: z(b), gw: z(a * b), gc: z(b), mw: z(a * b), vw: z(a * b), mc: z(b), vc: z(b) }); }
  return { L, mean, t: 0 };
}
// The values of every layer for a point x of the room; layers from..upto only, when given.
export function forward(n, h, from = 0, upto = n.L.length) { const acts = [h]; for (let l = from; l < upto; l++) { const Y = n.L[l], o = new Array(Y.b); for (let j = 0; j < Y.b; j++) { let z = Y.c[j]; for (let i = 0; i < Y.a; i++) z += Y.w[j * Y.a + i] * h[i]; o[j] = Y.bent ? Math.tanh(z) : z; } acts.push(o); h = o; } return acts; }
const centred = (n, x) => [x[0] - n.mean[0], x[1] - n.mean[1], x[2] - n.mean[2]];
export const encode = (n, x) => { const half = n.L.length / 2; return forward(n, centred(n, x), 0, half)[half]; };
export const rebuild = (n, x) => { const a = forward(n, centred(n, x)); return a[a.length - 1].map((v, i) => v + n.mean[i]); };
export const loss = (n, pts) => pts.reduce((s, p) => { const y = rebuild(n, p); return s + (y[0] - p[0]) ** 2 + (y[1] - p[1]) ** 2 + (y[2] - p[2]) ** 2; }, 0) / pts.length;
// The gradient of the loss for every weight, by backpropagation, left in each layer's gw and gc.
export function grads(n, pts) {
  for (const Y of n.L) { Y.gw.fill(0); Y.gc.fill(0); }
  for (const p of pts) { const x = centred(n, p), acts = forward(n, x); let d = acts[acts.length - 1].map((y, i) => 2 * (y - x[i]) / pts.length);
    for (let l = n.L.length - 1; l >= 0; l--) { const Y = n.L[l], o = acts[l + 1], h = acts[l], nd = new Array(Y.a).fill(0); for (let j = 0; j < Y.b; j++) { const dz = Y.bent ? d[j] * (1 - o[j] * o[j]) : d[j]; Y.gc[j] += dz; for (let i = 0; i < Y.a; i++) { Y.gw[j * Y.a + i] += dz * h[i]; nd[i] += dz * Y.w[j * Y.a + i]; } } d = nd; } }
}
export function train(n, pts, steps) {
  for (let s = 0; s < steps; s++) { grads(n, pts); n.t++; const k1 = 1 - 0.9 ** n.t, k2 = 1 - 0.999 ** n.t, up = (P, g, m, v) => { for (let i = 0; i < P.length; i++) { m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.999 * v[i] + 0.001 * g[i] * g[i]; P[i] -= LR * (m[i] / k1) / (Math.sqrt(v[i] / k2) + 1e-8); } };
    for (const Y of n.L) { up(Y.w, Y.gw, Y.mw, Y.vw); up(Y.c, Y.gc, Y.mc, Y.vc); } }
}
// Principal components: the unit normal of the plane through the mean that the points lie closest to, and their mean squared distance from it.
export function flattest(pts) {
  const m = meanOf(pts), S = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const p of pts) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S[3 * i + j] += (p[i] - m[i]) * (p[j] - m[j]) / pts.length;
  const tr = S[0] + S[4] + S[8], Sv = v => [0, 1, 2].map(i => S[3 * i] * v[0] + S[3 * i + 1] * v[1] + S[3 * i + 2] * v[2]); let n = [0.3, 0.5, 0.8];
  for (let it = 0; it < 400; it++) { const sv = Sv(n), w = n.map((x, i) => tr * x - sv[i]), len = Math.hypot(...w); n = w.map(x => x / len); }
  return { n, val: Sv(n).reduce((a, x, i) => a + x * n[i], 0), mean: m };
}
// The unit normal of the plane a network with no bends rebuilds onto: square to both columns of its last layer.
export const planeOf = n => { const w = n.L[n.L.length - 1].w, a = [w[0], w[2], w[4]], b = [w[1], w[3], w[5]], c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = Math.hypot(...c); return c.map(x => x / len); };
const rms = (pts, f) => Math.sqrt(pts.reduce((a, p) => a + f(p) ** 2, 0) / pts.length);
export default {
  id: 'autoencoder', group: 'ML: neural networks', title: 'Autoencoder', blurb: 'Squeeze points to two numbers and rebuild them.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 1, curved: true, lin: null, non: null, pca: null, pts: data(1) }, histL = [], histN = [], PROBE = [0.5, -0.9, 1.8], v = new V3(), M = new THREE.Matrix4();
    const probe = k.handle(new V3(...PROBE), C.yellow, { radius: 0.12, constrain: w => clampBox(w, 2) }), back = k.ball(C.white, 0.09), link = k.dyn(2, C.yellow, 0.9);
    const cloud = (c, r) => { const m = k.add(new THREE.InstancedMesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: c }), N)); m.frustumCulled = false; return m; }, put = (m, i, p) => m.setMatrixAt(i, M.makeTranslation(p[0], p[1], p[2]));
    const raw = cloud(0xc3c9d3, 0.035), built = cloud(C.pink, 0.035), links = k.dyn(2 * N, 0xffffff, 0.3), sheets = { lin: k.param(10, 10, C.blue, { opacity: 0.3, everyU: 2, everyV: 2 }), non: k.param(10, 10, C.pink, { opacity: 0.3, everyU: 2, everyV: 2 }) };
    s.pts.forEach((p, i) => put(raw, i, p)); s.pca = flattest(s.pts); s.noise = rms(s.pts, offSheet);
    function restart() { s.lin = make([3, 2, 3], [], s.seed + 10, s.pca.mean); s.non = make([3, 8, 2, 8, 3], [0, 2], s.seed + 20, s.pca.mean); histL.length = histN.length = 0; measure(); }
    function measure() { s.lossL = loss(s.lin, s.pts); s.lossN = loss(s.non, s.pts); histL.push(s.lossL); histN.push(s.lossN); const pl = planeOf(s.lin); s.tilt = Math.acos(Math.min(1, Math.abs(pl[0] * s.pca.n[0] + pl[1] * s.pca.n[1] + pl[2] * s.pca.n[2]))) * 180 / Math.PI; s.gapL = rms(s.pts, p => offSheet(rebuild(s.lin, p))); s.gapN = rms(s.pts, p => offSheet(rebuild(s.non, p))); }
    restart(); let drawn = -1;
    return {
      hint: 'Move the yellow ball anywhere. The white ball is what comes back after it is squeezed to two numbers.',
      buttons: [{ label: () => s.curved ? 'Show flat' : 'Show curved', act: () => { s.curved = !s.curved; drawn = -1; } }, { label: () => 'New start', act: () => { s.seed++; restart(); } }],
      s, probe, histL, histN,
      chart: () => ({ title: 'Rebuilding error while training', xlabel: 'Training steps', ylabel: 'Error, on a log scale', log: true, floor: 1e-3, ymaxMin: 1, xmax: TOTAL / PER_FRAME, xstep: PER_FRAME,
        series: [{ name: 'No bends', color: css(C.blue), ys: histL }, { name: 'With tanh bends', color: css(C.pink), ys: histN }], lines: [{ y: s.pca.val, color: css(C.green), name: 'Best flat plane' }] }),
      update() {
        if (s.non.t < TOTAL) { train(s.lin, s.pts, PER_FRAME); train(s.non, s.pts, PER_FRAME); measure(); }
        const net = s.curved ? s.non : s.lin, key = net.t + (s.curved ? 0.5 : 0);
        if (key !== drawn) { drawn = key; s.pts.forEach((p, i) => { const q = rebuild(net, p); put(built, i, q); links.put(2 * i, v.set(p[0], p[1], p[2])); links.put(2 * i + 1, v.set(q[0], q[1], q[2])); }); built.instanceMatrix.needsUpdate = true; raw.instanceMatrix.needsUpdate = true; links.flush(); built.material.color.setHex(s.curved ? C.pink : C.blue);
          for (const id of ['lin', 'non']) sheets[id].mesh.visible = sheets[id].wire.visible = (id === 'non') === s.curved; sheets[s.curved ? 'non' : 'lin'].set((a, b, o) => { const u = (a * 2 - 1) * 1.3, w = (b * 2 - 1) * 1.3, q = rebuild(net, toWorld(u, w, sheet(u, w))); o.set(q[0], q[1], q[2]); }); }
        const q = rebuild(net, probe.p.toArray()); back.position.set(q[0], q[1], q[2]); link.put(0, probe.p); link.put(1, back.position); link.flush(); s.code = encode(net, probe.p.toArray()); s.moved = probe.p.distanceTo(back.position); k.dirty();
      },
      draw(x) {
        const row = (label, a, b, y, c) => { x.font = '32px ' + SERIF; x.fillStyle = c || '#e8eaee'; x.fillText(label, 44, y); if (!c) x.fillStyle = css(C.blue); x.fillText(a, 470, y); x.fillStyle = css(C.pink); x.fillText(b, 610, y); };
        x.font = '28px ' + SANS; x.fillStyle = css(C.blue); x.fillText('No bends', 440, 128); x.fillStyle = css(C.pink); x.fillText('Bends', 610, 128);
        row('Rebuilding error', fmt(s.lossL, 4), fmt(s.lossN, 4), 176); row('Rebuilt points off the sheet', fmt(s.gapL, 3), fmt(s.gapN, 3), 222); row('Noisy points off the sheet', fmt(s.noise, 3), '', 268, '#e8eaee');
        row('Best flat plane’s error', fmt(s.pca.val, 4), '', 314, css(C.green)); row('Blue plane’s tilt from it', fmt(s.tilt, 1) + '°', '', 360, css(C.green));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Every point is squeezed to two numbers and rebuilt.', 'Two numbers can only name places on a sheet. With', 'no bends the sheet is flat, and training finds the', 'plane of the principal components. With tanh bends', 'it follows the curve, and the noise off it is lost.'].forEach((l, i) => x.fillText(l, 44, 420 + 38 * i));
        x.fillStyle = css(C.yellow); x.fillText('Your point: numbers ' + fmt(s.code[0]) + ', ' + fmt(s.code[1]) + '; back ' + fmt(s.moved) + ' away.', 44, 610);
      },
      reset() { s.seed = 1; s.curved = true; probe.p.set(...PROBE); restart(); drawn = -1; k.dirty(); },
      test(T) {
        const o = {}, e = 1e-5, n = make([3, 8, 2, 8, 3], [0, 2], 9, s.pca.mean); train(n, s.pts, 5); grads(n, s.pts);
        o.backprop_matches_nudging = [[0, 5], [1, 3], [2, 9], [3, 20]].every(([l, i]) => { const Y = n.L[l], w0 = Y.w[i], c0 = Y.c[1]; Y.w[i] = w0 + e; const a = loss(n, s.pts); Y.w[i] = w0 - e; const b = loss(n, s.pts); Y.w[i] = w0; Y.c[1] = c0 + e; const a2 = loss(n, s.pts); Y.c[1] = c0 - e; const b2 = loss(n, s.pts); Y.c[1] = c0; return T.near(Y.gw[i], (a - b) / (2 * e), 1e-7) && T.near(Y.gc[1], (a2 - b2) / (2 * e), 1e-7) && Math.abs(Y.gw[i]) > 1e-6; });
        const pc = s.pca, dist2 = nv => s.pts.reduce((a, p) => a + ((p[0] - pc.mean[0]) * nv[0] + (p[1] - pc.mean[1]) * nv[1] + (p[2] - pc.mean[2]) * nv[2]) ** 2, 0) / N; let low = 9;
        for (let a = 0; a < 180; a++) for (let b = 0; b <= 90; b++) { const th = a * Math.PI / 90, ph = b * Math.PI / 180; low = Math.min(low, dist2([Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)])); }
        o.principal_plane_is_the_closest = T.near(pc.val, dist2(pc.n), 1e-12) && pc.val <= low + 1e-12 && low < pc.val * 1.02 && T.near(Math.hypot(...pc.n), 1, 1e-12);
        const lin = make([3, 2, 3], [], 31, pc.mean); train(lin, s.pts, 1500); const pl = planeOf(lin);
        o.no_bends_finds_that_plane = loss(lin, s.pts) >= pc.val - 1e-12 && loss(lin, s.pts) < pc.val * 1.01 && Math.abs(pl[0] * pc.n[0] + pl[1] * pc.n[1] + pl[2] * pc.n[2]) > Math.cos(2 * Math.PI / 180);
        o.sheet_frames_agree = T.near(offSheet(toWorld(0.7, -0.4, sheet(0.7, -0.4) + 0.25)), 0.25, 1e-12) && T.near(s.noise, rms(data(1), offSheet), 1e-12) && s.noise > 0.07 && s.noise < 0.14;
        T.step(); const left = TOTAL - 2 * PER_FRAME - s.non.t; train(s.lin, s.pts, left); train(s.non, s.pts, left); T.step(5);   // the same training, without drawing each frame
        o.stops_at_the_end = s.non.t === TOTAL && s.lin.t === TOTAL && histN.length === 6 && histN[histN.length - 1] === s.lossN && T.near(s.lossN, loss(s.non, s.pts), 1e-15);
        o.flat_net_reaches_the_floor = s.lossL >= pc.val - 1e-12 && s.lossL < pc.val * 1.01 && s.tilt < 2; o.bends_beat_every_plane = s.lossN < pc.val / 3; o.noise_is_lost = s.gapN < s.noise * 0.75 && s.gapL > s.noise;
        T.dragTo(probe, new V3(0.2, 0.3, -1.5)); const q = rebuild(s.non, [0.2, 0.3, -1.5]); o.probe_comes_back_to_the_sheet = T.near(back.position.x, q[0], 1e-6) && T.near(s.moved, Math.hypot(q[0] - 0.2, q[1] - 0.3, q[2] + 1.5), 1e-6) && Math.abs(offSheet(q)) < 0.5 && s.code.length === 2;
        T.press(0); const f = rebuild(s.lin, [0.2, 0.3, -1.5]), cL = s.lin.L[1].c, pn = planeOf(s.lin); o.flat_view_lands_in_the_plane = !s.curved && sheets.lin.mesh.visible && !sheets.non.mesh.visible && T.near(back.position.z, f[2], 1e-6) && Math.abs((f[0] - pc.mean[0] - cL[0]) * pn[0] + (f[1] - pc.mean[1] - cL[1]) * pn[1] + (f[2] - pc.mean[2] - cL[2]) * pn[2]) < 1e-9;
        T.dragTo(probe, new V3(9, 9, 9)); o.kept_in_box = probe.p.x === 2 && probe.p.z === 2; T.press(1); o.new_start = s.seed === 2 && s.non.t <= 2 * PER_FRAME && histN.length <= 3;
        return o;
      },
    };
  },
};
