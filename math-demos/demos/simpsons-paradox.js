// Simpson's paradox: two groups, each on its own pane, and inside each pane the trend rises. The grey shadows on the
// middle pane are everyone with the group label thrown away. When the higher group also sits further left, the gap
// between the groups outweighs the trend inside them and the pooled line falls.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 24, YS = [-0.9, 0.9], COL = [C.blue, C.green], NAME = ['Blue', 'Green'], START = [[0.75, 0.75], [-0.75, 1.35]], XL = 1.3, ZL = [0.7, 1.4];
// One group's points as offsets from its centre (their mean is exactly zero), rising at about 0.8.
export function cloud(seed) { const r = rng(seed), g = () => r() + r() + r() - 1.5, out = []; let mx = 0, mz = 0; for (let i = 0; i < N; i++) { const u = 0.42 * g(); out.push([u, 0.8 * u + 0.16 * g()]); mx += u / N; mz += out[i][1] / N; } for (const p of out) { p[0] -= mx; p[1] -= mz; } return out; }
// Least squares line through points [x, z]: slope b, intercept a, and the sums it is made from.
export function line(P) { const n = P.length; let mx = 0, mz = 0, sxx = 0, sxz = 0; for (const p of P) { mx += p[0] / n; mz += p[1] / n; } for (const p of P) { sxx += (p[0] - mx) ** 2; sxz += (p[0] - mx) * (p[1] - mz); } return { b: sxz / sxx, a: mz - sxz / sxx * mx, mx, mz, sxx, sxz, n }; }
export default {
  id: 'simpsons-paradox', group: 'Statistics', title: 'Simpson’s paradox', blurb: 'Both groups rise, yet together they fall.',
  create(k) {
    k.refGrid(2);
    const s = { fits: [null, null], pooled: null, paradox: false, key: '' }, off = [cloud(3), cloud(8)], Mx = new THREE.Matrix4(), col = new THREE.Color(), v = new V3();
    const hs = START.map(([x, z], g) => k.handle(new V3(x, YS[g], z), COL[g], { radius: 0.13, constrain: p => { p.x = Math.max(-XL, Math.min(XL, p.x)); p.y = YS[g]; p.z = Math.max(ZL[0], Math.min(ZL[1], p.z)); return p; } }));
    const frame = y => [-1.9, y, 0, 1.9, y, 0, 1.9, y, 0, 1.9, y, 2.1, 1.9, y, 2.1, -1.9, y, 2.1, -1.9, y, 2.1, -1.9, y, 0]; YS.forEach((y, g) => k.add(k.segs(frame(y), COL[g], 0.45))); k.add(k.segs(frame(0), 0x9aa3b2, 0.45));
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), 4 * N); dots.frustumCulled = false; k.add(dots);
    const lines = COL.map(c => k.dyn(2, c, 1)), all = k.dyn(2, C.pink, 1), ends = (f, x0, x1, y, d, i = 0) => { d.put(i, v.set(x0, y, f.a + f.b * x0)); d.put(i + 1, v.set(x1, y, f.a + f.b * x1)); d.flush(); };
    k.label('everyone', css(C.pink), { size: 0.8, wide: 2.2, px: 64, upright: true }).position.set(-1.4, 0, 2.3);
    function points(g) { return off[g].map(([dx, dz]) => [hs[g].p.x + dx, hs[g].p.z + dz]); }
    return {
      hint: 'Grab the blue or the green ball and move that whole group. The pink line is fitted to everyone at once.',
      buttons: [{ label: () => 'Swap sides', act: () => { const x = hs[0].p.x; hs[0].p.x = hs[1].p.x; hs[1].p.x = x; } }],
      s, hs,
      update() {
        const key = hs.map(h => h.p.x.toFixed(5) + ',' + h.p.z.toFixed(5)).join(); if (key === s.key) return; s.key = key;
        const P = [points(0), points(1)], both = P[0].concat(P[1]); s.fits = P.map(line); s.pooled = line(both); s.paradox = s.pooled.b < 0 && s.fits[0].b > 0 && s.fits[1].b > 0;
        P.forEach((pts, g) => pts.forEach(([x, z], i) => {
          Mx.makeTranslation(x, YS[g], z); dots.setMatrixAt(g * N + i, Mx); dots.setColorAt(g * N + i, col.setHex(COL[g]));
          Mx.makeScale(0.6, 0.6, 0.6).setPosition(x, 0, z); dots.setMatrixAt(2 * N + g * N + i, Mx); dots.setColorAt(2 * N + g * N + i, col.setHex(0x9aa3b2));
        })); dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true;
        s.fits.forEach((f, g) => ends(f, hs[g].p.x - 0.6, hs[g].p.x + 0.6, YS[g], lines[g]));
        const xs = both.map(p => p[0]); ends(s.pooled, Math.min(...xs) - 0.1, Math.max(...xs) + 0.1, 0, all); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 575, y); }, sg = b => (b < 0 ? '−' : '+') + fmt(Math.abs(b));
        if (!s.pooled) return; row('Trend inside the blue group', sg(s.fits[0].b), 140, css(C.blue)); row('Trend inside the green group', sg(s.fits[1].b), 194, css(C.green)); row('Trend of everyone together', sg(s.pooled.b), 248, css(C.pink));
        x.font = '32px ' + SANS; x.fillStyle = s.paradox ? css(C.yellow) : '#c3c9d3'; x.fillText(s.paradox ? 'Paradox: each group rises, together they fall.' : 'No paradox here: all three trends rise.', 44, 318);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each pane holds one group, and moving a group never', 'changes the trend inside it. The grey shadows on the', 'middle pane are everyone, with the group label', 'thrown away. Put the higher group further left and', 'the gap between the groups outweighs the trend', 'inside them. Look from the side to see the panes.'].forEach((l, i) => x.fillText(l, 44, 384 + 38 * i));
      },
      reset() { s.key = ''; START.forEach(([x, z], g) => hs[g].p.set(x, YS[g], z)); k.dirty(); },
      test(T) {
        const o = {}, n = N;
        // the pooled slope rebuilt from the two groups: sums inside each group, plus the gap between their centres
        const split = () => { const [f, g] = s.fits, dx = g.mx - f.mx, dz = g.mz - f.mz; return (f.sxz + g.sxz + n / 2 * dx * dz) / (f.sxx + g.sxx + n / 2 * dx * dx); };
        const direct = () => { const P = points(0).concat(points(1)); let sx = 0, sz = 0, sxx = 0, sxz = 0; for (const [x, z] of P) { sx += x; sz += z; sxx += x * x; sxz += x * z; } return (2 * n * sxz - sx * sz) / (2 * n * sxx - sx * sx); };
        T.step(); const b0 = s.fits.map(f => f.b); o.starts_as_a_paradox = s.paradox && b0[0] > 0.5 && b0[1] > 0.5 && s.pooled.b < 0 && T.near(s.pooled.b, direct(), 1e-9) && T.near(s.pooled.b, split(), 1e-9);
        T.press(0); o.swap_flips_the_pooled_trend = !s.paradox && s.pooled.b > 0 && T.near(hs[0].p.x, START[1][0]) && T.near(s.pooled.b, split(), 1e-9);
        T.press(0); T.dragTo(hs[1], new V3(0.2, 3, 5)); T.step(); o.moving_never_changes_a_group = T.near(s.fits[1].b, b0[1], 1e-9) && T.near(s.fits[0].b, b0[0], 1e-9) && T.near(hs[1].p.y, YS[1]) && T.near(hs[1].p.z, ZL[1]) && T.near(s.pooled.b, direct(), 1e-9);
        T.dragTo(hs[1], new V3(hs[0].p.x, 0, hs[0].p.z)); T.step(); const [f, g] = s.fits; o.same_centre_is_a_weighted_average = T.near(s.pooled.b, (f.sxx * f.b + g.sxx * g.b) / (f.sxx + g.sxx), 1e-9) && s.pooled.b > Math.min(f.b, g.b) && s.pooled.b < Math.max(f.b, g.b);
        // the exact height gap at which the pooled trend is flat, for a green group 1.2 to the left
        T.dragTo(hs[0], new V3(0.6, 0, 0.8)); const flat = (f.sxz + g.sxz) / (n / 2 * 1.2);
        T.dragTo(hs[1], new V3(-0.6, 0, 0.8 + flat)); T.step(); o.flat_at_the_tipping_gap = T.near(s.pooled.b, 0, 1e-6) && flat > 0 && flat < 0.6 && T.near(s.fits[1].mx, -0.6, 1e-9) && T.near(s.fits[1].mz - s.fits[0].mz, flat, 1e-9);
        T.dragTo(hs[1], new V3(-0.6, 0, 0.8 + flat + 0.1)); T.step(); const over = s.paradox; T.dragTo(hs[1], new V3(-0.6, 0, 0.8 + flat - 0.1)); T.step(); o.paradox_begins_past_the_tipping_gap = over && !s.paradox && s.pooled.b > 0;
        return o;
      },
    };
  },
};
