// One point's pull: twenty blue points with a loose upward trend, and one yellow point the viewer carries about the
// wall. The yellow line is fitted to all 21 points, the white line to the twenty. Near the middle of the cloud the
// yellow point changes almost nothing; far out, it alone can lift the correlation toward 1 or drag it below zero.
import { THREE, C, css, fmt, rng, clipLine, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, N = 20, ZC = 1.1, XL = 1.7, ZL = [0, 2.2], GX = -2.0, GH = 0.9, START = [1.3, 0.45];
// Twenty points [x, y] about the origin: y rises with x at about 0.55, with scatter.
export function cloud(seed) { const r = rng(seed), g = () => r() + r() + r() - 1.5, out = []; for (let i = 0; i < N; i++) { const x = 0.6 * g(); out.push([x, 0.55 * x + 0.4 * g()]); } return out; }
const summary = (n, mx, my, sxx, sxy, syy) => ({ n, mx, my, sxx, sxy, syy, b: sxy / sxx, a: my - sxy / sxx * mx, r: sxy / Math.sqrt(sxx * syy) });
// Centre, sums of squares, least squares line y = a + b x and correlation r of points [x, y].
export function fit(P) { const n = P.length; let mx = 0, my = 0, sxx = 0, sxy = 0, syy = 0; for (const p of P) { mx += p[0] / n; my += p[1] / n; } for (const p of P) { sxx += (p[0] - mx) ** 2; sxy += (p[0] - mx) * (p[1] - my); syy += (p[1] - my) ** 2; } return summary(n, mx, my, sxx, sxy, syy); }
// The same after one more point at (x, y): each sum grows by n / (n + 1) times the point's offsets from the old centre.
export function withPoint(f, x, y) { const w = f.n / (f.n + 1), dx = x - f.mx, dy = y - f.my; return summary(f.n + 1, f.mx + dx / (f.n + 1), f.my + dy / (f.n + 1), f.sxx + w * dx * dx, f.sxy + w * dx * dy, f.syy + w * dy * dy); }
export default {
  id: 'outlier-leverage', group: 'Statistics', title: 'One point’s pull', blurb: 'Drag one point and the whole trend follows.',
  create(k) {
    k.refGrid(2);
    const s = { seed: 1, base: null, f: null, built: 0 }, wall = v => { v.x = Math.max(-XL, Math.min(XL, v.x)); v.y = 0; v.z = Math.max(ZL[0], Math.min(ZL[1], v.z)); return v; }; let P = [];
    const hp = k.handle(new V3(START[0], 0, START[1]), C.yellow, { radius: 0.11, solid: true, constrain: wall }), dots = Array.from({ length: N }, () => k.ball(C.blue, 0.06));
    const withIt = k.dyn(2, C.yellow, 1), without = k.dyn(2, 0xffffff, 0.55), tie = k.dyn(2, C.yellow, 0.5), was = k.dyn(2, 0xffffff, 0.9), mark = k.ball(C.pink, 0.08), centre = k.ball(C.white, 0.035), v = new V3(), zOf = r => ZC + GH * r;
    // the gauge on the left: the correlation from −1 at the bottom to +1 at the top
    k.add(k.segs([GX, 0, zOf(-1), GX, 0, zOf(1), GX - 0.07, 0, zOf(-1), GX + 0.07, 0, zOf(-1), GX - 0.07, 0, zOf(0), GX + 0.07, 0, zOf(0), GX - 0.07, 0, zOf(1), GX + 0.07, 0, zOf(1)], 0x9aa3b2, 0.9));
    [['−1', -1], ['0', 0], ['+1', 1]].forEach(([t, r]) => { k.label(t, '#9aa3b2', { size: 0.7, upright: true }).position.set(GX - 0.3, 0, zOf(r) - 0.05); }); k.label('r', css(C.pink), { size: 0.8 }).position.set(GX, 0, zOf(1) + 0.2);
    // a fitted line, cut off at the edges of the wall (the wall is XL wide and ZC high each side of its middle)
    const draw2 = (d, f) => { const c = clipLine(0, f.a / ZC, 1, f.b * XL / ZC, 1); if (c) c.forEach((p, i) => d.put(i, v.set(p[0] * XL, 0, ZC + p[1] * ZC))); d.flush(c ? 2 : 0); };
    function load() { P = cloud(s.seed); s.base = fit(P); s.built = s.seed; P.forEach((p, i) => dots[i].position.set(p[0], 0, ZC + p[1])); centre.position.set(s.base.mx, -0.02, ZC + s.base.my); draw2(without, s.base); was.put(0, v.set(GX - 0.13, 0, zOf(s.base.r))); was.put(1, v.set(GX + 0.13, 0, zOf(s.base.r))); was.flush(); }
    load();
    return {
      hint: 'Carry the yellow point anywhere on the wall. The pink ball on the gauge is the correlation of all 21 points.',
      buttons: [{ label: () => 'To the centre', act: () => { hp.p.set(s.base.mx, 0, ZC + s.base.my); } }, { label: () => 'New cloud', act: () => { s.seed++; } }],
      s, hp, get P() { return P; },
      update() {
        if (s.built !== s.seed) load(); s.f = withPoint(s.base, hp.p.x, hp.p.z - ZC); draw2(withIt, s.f);
        mark.position.set(GX, 0, zOf(s.f.r)); tie.put(0, hp.p); tie.put(1, v.set(hp.p.x, 0, Math.max(ZL[0], Math.min(ZL[1], ZC + s.f.a + s.f.b * hp.p.x)))); tie.flush(); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 610, y); }, f = s.f; if (!f) return;
        const far = Math.hypot(hp.p.x - s.base.mx, hp.p.z - ZC - s.base.my), sg = u => (u < 0 ? '−' : '+') + fmt(Math.abs(u));
        row('Correlation with the yellow point', sg(f.r), 136, css(C.pink)); row('Correlation without it', sg(s.base.r), 186); row('Slope of the line with it', sg(f.b), 236, css(C.yellow)); row('Slope without it', sg(s.base.b), 286);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (far < 0.08 ? ['At the centre of the cloud (the small white dot) the', 'point has no pull at all: the line and the', 'correlation are exactly what they were without it.', 'A point pulls by its distance from the centre.']
          : f.r < 0 ? ['One point in ' + (N + 1) + ' has reversed the trend. Twenty', 'points rise together, yet the correlation of the', 'whole set is now below zero and the yellow line', 'slopes down. The white line is the fit without it.']
          : ['The yellow line is fitted to all ' + (N + 1) + ' points, the white', 'line to the twenty blue ones. Near the middle the', 'yellow point changes little. Far out along the trend', 'it lifts the correlation toward 1; far out across the', 'trend it drags the correlation down, and the line', 'swings after it. Always look before you trust r.']).forEach((l, i) => x.fillText(l, 44, 356 + 38 * i));
      },
      reset() { s.seed = 1; load(); hp.p.set(START[0], 0, START[1]); k.dirty(); },
      test(T) {
        // slope and correlation straight from the 21 points, by the raw-sums formulas
        const o = {}, raw = () => { const Q = P.concat([[hp.p.x, hp.p.z - ZC]]), n = Q.length; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0; for (const [x, y] of Q) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; } return { b: (n * sxy - sx * sy) / (n * sxx - sx * sx), r: (n * sxy - sx * sy) / Math.sqrt((n * sxx - sx * sx) * (n * syy - sy * sy)) }; };
        T.step(); let d = raw(); const r0 = s.base.r, b0 = s.base.b; o.matches_all_21_points = T.near(s.f.r, d.r, 1e-9) && T.near(s.f.b, d.b, 1e-9) && r0 > 0.3 && b0 > 0 && s.f.r < r0 && T.near(mark.position.z, zOf(d.r), 1e-9);
        T.press(0); d = raw(); o.no_pull_at_the_centre = T.near(s.f.r, r0, 1e-12) && T.near(s.f.b, b0, 1e-12) && T.near(d.r, r0, 1e-9) && T.near(d.b, b0, 1e-9);
        T.dragTo(hp, new V3(9, 3, 9)); T.step(); d = raw(); const along = s.f.r; o.far_along_the_trend_lifts_it = T.near(hp.p.x, XL) && T.near(hp.p.z, ZL[1]) && T.near(hp.p.y, 0) && along > r0 && T.near(along, d.r, 1e-9);
        T.dragTo(hp, new V3(9, 0, -9)); T.step(); d = raw(); o.far_across_the_trend_reverses_it = T.near(hp.p.z, ZL[0]) && s.f.r < 0 && s.f.b < 0 && T.near(s.f.r, d.r, 1e-9) && T.near(s.f.b, d.b, 1e-9);
        o.far_enough_decides_everything = T.near(withPoint(s.base, 1e6, 1e6).r, 1, 1e-6) && T.near(withPoint(s.base, 1e6, -1e6).r, -1, 1e-6) && T.near(withPoint(s.base, s.base.mx + 1e6, s.base.my).r, 0, 1e-5);
        T.press(1); T.step(); d = raw(); o.new_cloud = s.seed === 2 && s.base.r !== r0 && T.near(s.f.r, d.r, 1e-9) && T.near(fit(cloud(2)).r, s.base.r, 1e-12);
        return o;
      },
    };
  },
};
