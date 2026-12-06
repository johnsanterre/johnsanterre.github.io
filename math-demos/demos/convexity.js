// Convex functions: a straight chord joins two points of a surface. While the surface is convex the chord never dips
// below it, and there is one valley. Bend the surface and a chord can pass underneath; bend it further and a second
// valley opens, where a ball rolling downhill can stop short of the lowest point.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LIM = 1.95, BMIN = -0.2, BMAX = 0.4, B0 = -0.1, NS = 40, RY = -2.5, A0 = [-1.5, -0.9], C0 = [1.4, 0.8];
// The height: a quartic in x whose middle is pushed up as the bend b grows, and a plain bowl in y.
export const g = (x, b) => 0.035 * x ** 4 - 0.5 * b * x * x + 0.08 * x;
export const dg = (x, b) => 0.14 * x ** 3 - b * x + 0.08;
export const f = (x, y, b) => g(x, b) + 0.1 * y * y - 0.4;
// The chord's height and the surface's height at NS + 1 evenly spaced points from one end to the other.
export function chord(ax, ay, cx, cy, b) { const fa = f(ax, ay, b), fc = f(cx, cy, b), line = [], surf = []; let min = Infinity; for (let i = 0; i <= NS; i++) { const t = i / NS; line.push(fa + (fc - fa) * t); surf.push(f(ax + (cx - ax) * t, ay + (cy - ay) * t, b)); min = Math.min(min, line[i] - surf[i]); } return { line, surf, min }; }
// The valleys, lowest first: the places where the slope in x turns from down to up (the slope in y is zero only at y = 0).
export function valleys(b) { const out = []; for (let i = 0; i < 400; i++) { let lo = -2 + i / 100, hi = lo + 0.01; if (dg(lo, b) < 0 && dg(hi, b) >= 0) { for (let n = 0; n < 50; n++) { const m = (lo + hi) / 2; if (dg(m, b) < 0) lo = m; else hi = m; } out.push(hi); } } return out.sort((p, q) => g(p, b) - g(q, b)); }
export default {
  id: 'convexity', group: 'Optimization', title: 'Convex functions', blurb: 'A chord never dips below a convex surface.',
  create(k) {
    const s = { b: B0, min: 0, convex: true, v: [], line: [], surf: [] }; let drawn = NaN;
    const surf = k.liveSurface({ n: 40, opacity: 0.9 }), grid = k.dyn(2 * 22 * 40, 0xffffff, 0.2), lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0), red = new THREE.Color(0xc0453c);
    const onSurface = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = f(v.x, v.y, s.b); return v; };
    const ha = k.handle(onSurface(new V3(A0[0], A0[1], 0)), C.yellow, { radius: 0.11, solid: true, constrain: onSurface }), hc = k.handle(onSurface(new V3(C0[0], C0[1], 0)), C.yellow, { radius: 0.11, solid: true, constrain: onSurface });
    const rail = k.rail(new V3(-1.8, RY, 0), new V3(1.8, RY, 0)), tOf = b => (b - BMIN) / (BMAX - BMIN), hb = k.handle(rail.at(tOf(B0)), C.white, { radius: 0.12, constrain: rail.constrain });
    const z0 = rail.at(tOf(0)); k.add(k.segs([z0.x, RY, -0.12, z0.x, RY, 0.12], 0xffffff, 0.8));
    k.label('convex', '#e8eaee', { size: 0.6, wide: 2, px: 64, upright: true }).position.set(-1.5, RY, 0.3); k.label('bent', '#e8eaee', { size: 0.6, wide: 2, px: 64, upright: true }).position.set(1.2, RY, 0.3);
    ha.mesh.renderOrder = hc.mesh.renderOrder = 2;                   // drawn after the surface, so the surface cannot wash them out
    // the chord is a thin rod; the stretches of it that lie under the surface are marked by red rods that show through
    const UP = new V3(0, 1, 0), p = new V3(), q = new V3(), rod = (color, r, top) => { const m = k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8), new THREE.MeshBasicMaterial({ color, transparent: !!top, depthTest: !top }))); m.renderOrder = top ? 3 : 0;
      m.put = (a, b) => { q.copy(b).sub(a); const L = q.length(); m.visible = L > 1e-6; if (!m.visible) return; m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, q.divideScalar(L)); m.scale.set(1, L, 1); }; return m; };
    const whole = rod(C.yellow, 0.016), dips = [rod(C.red, 0.024, true), rod(C.red, 0.024, true)], under = k.dyn(NS + 1, C.white, 0.9, true), balls = [k.ball(C.blue, 0.08), k.ball(C.pink, 0.08)], e0 = new V3(), e1 = new V3();
    const bend = () => { const b = BMIN + (BMAX - BMIN) * rail.t(hb.p); return Math.abs(b) < 0.01 ? 0 : b; };   // near zero the rail snaps to the last convex shape
    function reshape() {
      const b = s.b; surf.set((x, y) => f(x, y, b), (x, y, z, c) => { const t = Math.max(0, Math.min(1, (z + 0.9) / 2.2)); if (t < 0.4) c.lerpColors(lo, mid, t / 0.4); else c.lerpColors(mid, hi, (t - 0.4) / 0.6); if (0.42 * x * x - b < 0) c.lerp(red, 0.6); });
      let n = 0; for (let a = 0; a <= 40; a += 4) for (let e = 0; e < 40; e++) { const u = -2 + a / 10, v0 = -2 + e / 10, v1 = v0 + 0.1; grid.put(n++, p.set(u, v0, f(u, v0, b) + 0.006)); grid.put(n++, p.set(u, v1, f(u, v1, b) + 0.006)); grid.put(n++, p.set(v0, u, f(v0, u, b) + 0.006)); grid.put(n++, p.set(v1, u, f(v1, u, b) + 0.006)); } grid.flush(n);
      s.v = valleys(b); s.convex = b <= 0; drawn = b;
    }
    return {
      hint: 'Move the two yellow balls to lay a chord across the surface. Slide the white ball to bend the surface.',
      s, ha, hc, hb, rail,
      chart: () => ({ title: 'Heights along the chord', xlabel: 'From one yellow ball to the other', ylabel: 'Height', ymin: -1, ymax: 1.5, yn: 5, xmax: NS, xticks: [],
        series: [{ name: 'Surface under the chord', color: '#e8eaee', ys: s.surf }, { name: 'Chord', color: css(s.min < -1e-12 ? C.red : C.yellow), ys: s.line }] }),
      update() {
        s.b = bend(); if (s.b !== drawn) reshape(); onSurface(ha.p); onSurface(hc.p);
        const ch = chord(ha.p.x, ha.p.y, hc.p.x, hc.p.y, s.b); s.min = ch.min; s.line = ch.line; s.surf = ch.surf; const runs = []; let a = -1;
        for (let i = 0; i <= NS; i++) {
          under.put(i, p.lerpVectors(ha.p, hc.p, i / NS).setZ(ch.surf[i] + 0.012)); const dip = ch.line[i] - ch.surf[i] < -1e-9;
          if (dip && a < 0) a = i; if (a >= 0 && (!dip || i === NS)) { runs.push([a, dip ? i : i - 1]); a = -1; }
        }
        under.flush(NS + 1); whole.put(ha.p, hc.p); dips.forEach((m, n) => { const r = runs[n]; m.visible = !!r; if (r) m.put(e0.lerpVectors(ha.p, hc.p, r[0] / NS), e1.lerpVectors(ha.p, hc.p, r[1] / NS)); });
        balls.forEach((m, i) => { m.visible = i < s.v.length; if (m.visible) m.position.set(s.v[i], 0, f(s.v[i], 0, s.b) + 0.08); }); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 560, y); }, dips = s.min < -1e-12;
        row('Smallest curvature', fmt(-s.b), 150, css(s.convex ? C.green : C.red)); row('Lowest chord minus surface', fmt(s.min, 3), 204, css(dips ? C.red : C.yellow)); row('Valleys', String(s.v.length), 258, css(s.v.length > 1 ? C.pink : C.blue));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = s.convex ? ['The surface is convex: it curves upward, or not at all,', 'in every direction. So every chord stays on or above', 'it, and it has a single valley (blue). Rolling downhill', 'from anywhere ends at the lowest point.']
          : (dips ? ['The chord passes under the surface (red).'] : ['Lay the chord across the red band to see it dip.']).concat(s.v.length > 1
            ? ['In the red band the surface curves downward. Now', 'there are two valleys. A ball rolling downhill can stop', 'in the pink one, which is not the lowest.']
            : ['In the red band the surface curves downward, so it', 'is no longer convex. There is still one valley here:', 'losing convexity removes the promise of a single', 'valley, though the second need not appear at once.']);
        t.forEach((l, i) => x.fillText(l, 44, 340 + 38 * i));
      },
      reset() { hb.p.copy(rail.at(tOf(B0))); s.b = B0; onSurface(ha.p.set(A0[0], A0[1], 0)); onSurface(hc.p.set(C0[0], C0[1], 0)); k.dirty(); },
      test(T) {
        const o = {}, rnd = rng(3), h = 1e-3; T.step(); o.starts_convex = s.convex && T.near(s.b, B0, 1e-9) && s.min >= -1e-12 && s.v.length === 1;
        // Jensen's inequality at random points and weights, for three convex shapes
        let jensen = true; for (const b of [BMIN, B0, 0]) for (let i = 0; i < 300; i++) { const a = [rnd() * 4 - 2, rnd() * 4 - 2], c = [rnd() * 4 - 2, rnd() * 4 - 2], t = rnd(); if (t * f(a[0], a[1], b) + (1 - t) * f(c[0], c[1], b) < f(t * a[0] + (1 - t) * c[0], t * a[1] + (1 - t) * c[1], b) - 1e-12) jensen = false; }
        o.convex_chords_never_dip = jensen;
        // the smallest second difference over a grid of points and three directions is the curvature on the panel
        const curv = b => { let m = Infinity; for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) for (const [dx, dy] of [[1, 0], [0, 1], [0.6, 0.8]]) { const x = i * 0.19, y = j * 0.19; m = Math.min(m, (f(x + h * dx, y + h * dy, b) - 2 * f(x, y, b) + f(x - h * dx, y - h * dy, b)) / (h * h)); } return m; };
        o.curvature = T.near(curv(B0), -B0, 1e-4) && T.near(curv(0.3), -0.3, 1e-4) && T.near(-s.b, curv(s.b), 1e-4);
        T.dragTo(hb, rail.at(tOf(0.1))); T.dragTo(ha, new V3(-0.4, 0, 0)); T.dragTo(hc, new V3(0.4, 0, 0)); T.step();
        o.bent_chord_dips = !s.convex && T.near(s.b, 0.1, 1e-9) && T.near(s.min, (f(-0.4, 0, 0.1) + f(0.4, 0, 0.1)) / 2 - f(0, 0, 0.1), 1e-12) && s.min < -0.005; o.bent_but_one_valley = s.v.length === 1;
        T.dragTo(hb, rail.at(1)); T.step(); o.two_valleys = T.near(s.b, BMAX, 1e-9) && s.v.length === 2 && s.v.every(v => Math.abs(dg(v, BMAX)) < 1e-9 && 0.42 * v * v - BMAX > 0) && g(s.v[0], BMAX) < g(s.v[1], BMAX) - 0.1;
        let x = 1.9; for (let i = 0; i < 5000; i++) x -= 0.2 * dg(x, BMAX); o.descent_is_trapped = T.near(x, s.v[1], 1e-6) && s.v[1] > 0 && s.v[0] < 0;
        // a cubic has three real roots only past its discriminant: 4 (b / 0.14)^3 = 27 (0.08 / 0.14)^2
        const bc = 0.14 * Math.cbrt(27 * (0.08 / 0.14) ** 2 / 4); o.second_valley_threshold = bc > 0.15 && valleys(bc - 0.004).length === 1 && valleys(bc + 0.004).length === 2;
        T.dragTo(hb, rail.at(tOf(0.006))); T.step(); o.snaps_to_last_convex = s.b === 0 && s.convex && s.min >= -1e-12;
        o.on_surface = T.dragTo(ha, new V3(9, -9, 5)) && T.near(ha.p.x, LIM) && T.near(ha.p.y, -LIM) && T.near(ha.p.z, f(LIM, -LIM, s.b), 1e-9);
        return o;
      },
    };
  },
};
