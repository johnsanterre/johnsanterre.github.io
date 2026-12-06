// Radius of convergence. f has two poles, drawn as towers of |f|. Its power series about 0 is summed at the point z:
// inside the green disc the partial sums close in on f(z), outside they run away, and the disc reaches exactly to the
// nearest pole. The radius is also read off the series' own coefficients, with no knowledge of where the poles are.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NT = 40, K = 0.3, CAP = 1.8, PMIN = 0.4, LIM = 1.95, P0 = [[1.2, 0.5], [-0.6, -1.5]], Z0 = [0.5, -0.4], TWO = 2 * Math.PI;
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
// f(z) = the sum over the poles p of 1/(1 - z/p), and its power series: the coefficient of z^n is the sum of p^(-n).
export const f = (z, poles) => poles.reduce((s, p) => { const t = div(p, [p[0] - z[0], p[1] - z[1]]); return [s[0] + t[0], s[1] + t[1]]; }, [0, 0]);
// The partial sums S_0 ... S_n of the series at z, adding one power of z at a time.
export function partials(z, poles, n = NT) { const q = poles.map(p => div(z, p)), t = poles.map(() => [1, 0]), out = []; let s = [0, 0]; for (let i = 0; i <= n; i++) { t.forEach((v, j) => { s = [s[0] + v[0], s[1] + v[1]]; t[j] = mul(v, q[j]); }); out.push(s); } return out; }
// The radius by the root test: 1 over the largest n-th root of |a_n|, taken over the coefficients a_300 ... a_400.
export function rootTest(poles) { const inv = poles.map(p => div([1, 0], p)), t = poles.map(() => [1, 0]); let m = 0; for (let n = 1; n <= 400; n++) { let a = [0, 0]; t.forEach((v, j) => { t[j] = mul(v, inv[j]); a = [a[0] + t[j][0], a[1] + t[j][1]]; }); if (n >= 300) m = Math.max(m, Math.hypot(a[0], a[1]) ** (1 / n)); } return 1 / m; }
const cx = z => Math.hypot(z[0], z[1]) > 1e4 ? 'about 10 to the ' + Math.round(Math.log10(Math.hypot(z[0], z[1]))) : fmt(z[0]) + (z[1] < 0 ? ' − ' : ' + ') + fmt(Math.abs(z[1])) + 'i';
export default {
  id: 'convergence-disk', group: 'Complex numbers', title: 'Radius of convergence', blurb: 'A power series works out to the nearest pole.',
  create(k) {
    const s = { poles: P0.map(p => p.slice()), z: [0, 0], R: 0, est: 0, f: [0, 0], sums: [], errs: [], ratio: 0 }, key = [];
    const hgt = (x, y) => { const w = f([x, y], s.poles), m = K * Math.hypot(w[0], w[1]); return m < CAP ? m : CAP; };   // also CAP at a pole itself, where m is not a number
    const onLand = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); v.z = hgt(v.x, v.y) + 0.1; return v; };
    const onTop = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = Math.max(-LIM, Math.min(LIM, v.y)); const r = Math.hypot(v.x, v.y); if (r < 1e-9) v.set(PMIN, 0, 0); else if (r < PMIN) { v.x *= PMIN / r; v.y *= PMIN / r; } v.z = CAP + 0.06; return v; };
    const hz = k.handle(new V3(Z0[0], Z0[1], 0), C.yellow, { radius: 0.11, solid: true, constrain: onLand }), hp = P0.map(p => k.handle(new V3(p[0], p[1], CAP + 0.06), C.pink, { radius: 0.12, constrain: onTop }));
    const land = k.liveSurface({ n: 48, opacity: 0.82 }), lo = new THREE.Color(0x1d5f8a), hi = new THREE.Color(C.pink), wall = k.param(64, 1, C.green, { opacity: 0.16 }); wall.wire.visible = false;
    const rims = k.dyn(4 * 64, C.green), stems = k.dyn(4, C.pink, 0.9), zero = k.ball(C.white, 0.06), l0 = k.label('0', '#e8eaee', { size: 0.6, upright: true }), lz = k.label('z', css(C.yellow), { size: 0.7 }), v = new V3();
    return {
      hint: 'Grab the yellow ball z and carry it in and out of the green disc. Grab a pink ball to move a pole.',
      buttons: [],
      s, hz, hp,
      chart: () => ({ title: 'How far the partial sums are from f(z)', xlabel: 'Number of terms added', ylabel: 'Distance from f(z)', log: true, ymin: 1e-8, ymax: 1e4, xmax: NT, series: [{ name: 'Distance from the sum to f(z)', color: css(C.yellow), ys: s.errs }] }),
      update() {
        s.poles = hp.map(h => [h.p.x, h.p.y]); const now = [s.poles[0][0], s.poles[0][1], s.poles[1][0], s.poles[1][1]];
        if (now.some((q, i) => q !== key[i])) {           // a pole moved: rebuild the towers, the disc and the radius from the coefficients
          key.splice(0, 4, ...now); s.R = Math.min(...s.poles.map(p => Math.hypot(p[0], p[1]))); s.est = rootTest(s.poles);
          land.set(hgt, (x, y, z, c) => c.lerpColors(lo, hi, Math.min(1, z / CAP) ** 1.6));
          wall.set((a, b, out) => out.set(s.R * Math.cos(TWO * a), s.R * Math.sin(TWO * a), b * CAP));
          for (let i = 0; i < 64; i++) for (let e = 0; e < 2; e++) { const a = TWO * (i + e) / 64; rims.put(2 * i + e, v.set(s.R * Math.cos(a), s.R * Math.sin(a), CAP)); rims.put(128 + 2 * i + e, v.set(s.R * Math.cos(a), s.R * Math.sin(a), hgt(v.x, v.y) + 0.015)); } rims.flush();
          s.poles.forEach((p, j) => { stems.put(2 * j, v.set(p[0], p[1], 0)); stems.put(2 * j + 1, v.set(p[0], p[1], CAP + 0.06)); }); stems.flush(); zero.position.set(0, 0, hgt(0, 0)); l0.position.set(0, 0, hgt(0, 0) + 0.22);
        }
        hz.p.z = hgt(hz.p.x, hz.p.y) + 0.1; lz.position.set(hz.p.x, hz.p.y, hz.p.z + 0.3); s.z = [hz.p.x, hz.p.y]; s.f = f(s.z, s.poles); s.sums = partials(s.z, s.poles); s.ratio = Math.hypot(s.z[0], s.z[1]) / s.R;
        s.errs = s.sums.map(q => { const e = Math.hypot(q[0] - s.f[0], q[1] - s.f[1]); return e < 1e300 ? e : 1e300; }); k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '33px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 540, y); };
        const pole = !(Math.hypot(s.f[0], s.f[1]) < 1e6), edge = Math.abs(s.ratio - 1) < 0.03, inside = s.ratio < 1;
        row('Distance from 0 to z', fmt(s.ratio * s.R), 148, css(C.yellow)); row('Distance to the nearest pole', fmt(s.R), 198, css(C.pink)); row('Radius from the coefficients', fmt(s.est), 248, css(C.green));
        x.fillStyle = '#e8eaee'; x.fillText('f(z)', 44, 298); x.fillText(pole ? 'no value: z is on a pole' : cx(s.f), 300, 298); x.fillText('Sum of ' + (NT + 1) + ' terms', 44, 348); x.fillText(cx(s.sums[NT]), 300, 348);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Each pink tower is a pole of f, where f is infinite. The', 'power series of f about 0 is summed at the yellow ball.', 'The disc on which it works reaches exactly to the nearest', 'pole; the green radius uses only the series’ coefficients.'].forEach((l, i) => x.fillText(l, 44, 408 + 36 * i));
        x.fillStyle = css(C.yellow);
        (edge ? ['On the edge itself the terms never shrink, so the sums', 'cannot settle. This close to it they barely change size.'] : inside ? ['Inside the disc the sums close in on f(z): each new', 'term is about ' + fmt(s.ratio) + ' times the size of the one before.']
          : ['Outside, each new term is about ' + fmt(s.ratio) + ' times the one', 'before, so the sums run away, though f(z) is finite here.']).forEach((l, i) => x.fillText(l, 44, 564 + 36 * i));
      },
      reset() { hz.p.set(Z0[0], Z0[1], 0); hp.forEach((h, j) => h.p.set(P0[j][0], P0[j][1], CAP + 0.06)); k.dirty(); },
      test(T) {
        const o = {}, near2 = (a, b, e) => T.near(a[0], b[0], e) && T.near(a[1], b[1], e), size = z => Math.hypot(z[0], z[1]); T.step();
        // a geometric series summed in closed form, (1 - q^(n+1))/(1 - q) for each pole with q = z/p, against the term-by-term sums
        const closed = n => s.poles.reduce((a, p) => { const q = div(s.z, p); let w = [1, 0]; for (let i = 0; i <= n; i++) w = mul(w, q); const t = div([1 - w[0], -w[1]], [1 - q[0], -q[1]]); return [a[0] + t[0], a[1] + t[1]]; }, [0, 0]);
        const est = () => T.near(s.est / s.R, 1, 0.01) && T.near(s.R, Math.min(Math.hypot(hp[0].p.x, hp[0].p.y), Math.hypot(hp[1].p.x, hp[1].p.y)), 1e-12);
        o.sums_match_closed_form = near2(s.sums[NT], closed(NT), 1e-9) && near2(s.sums[7], closed(7), 1e-9) && near2(s.sums[0], [2, 0], 1e-12) && s.sums.length === NT + 1;
        o.inside_the_sums_settle = s.ratio < 1 && s.errs[NT] < 1e-9 && s.errs[NT] < s.errs[20] && s.errs[20] < s.errs[5] && T.near(s.errs[31] / s.errs[30], s.ratio, 0.01);
        o.radius_is_the_nearest_pole = est() && T.near(s.R, Math.hypot(1.2, 0.5), 1e-12) && T.near(hz.p.z, hgt(Z0[0], Z0[1]) + 0.1, 1e-9);
        T.dragTo(hz, new V3(1.6, 0.8, 0)); T.step(); o.outside_the_sums_run_away = s.ratio > 1 && s.errs[NT] > 1e3 && s.errs[NT] > s.errs[20] && s.errs[20] > s.errs[5] && size(s.f) < 10 && near2(s.sums[NT], closed(NT), 1e-6 * size(s.sums[NT])) && T.near(s.errs[31] / s.errs[30], s.ratio, 0.01);
        T.dragTo(hp[1], new V3(0.3, -0.6, 0)); T.step(); o.a_nearer_pole_shrinks_the_disc = est() && T.near(s.R, Math.hypot(0.3, 0.6), 1e-12) && T.near(hp[1].p.z, CAP + 0.06);
        T.dragTo(hp[1], new V3(-1.2, -0.5, 0)); T.step(); const odd = partials([0.3, 0.1], s.poles, 3); o.opposite_poles_same_radius = est() && T.near(s.R, 1.3, 1e-12) && near2(odd[1], odd[0], 1e-12) && near2(odd[3], odd[2], 1e-12);
        T.dragTo(hp[0], new V3(0.05, 0.02, 0)); T.step(); const inner = T.near(s.R, PMIN, 1e-9) && est(); T.dragTo(hz, new V3(hp[0].p.x, hp[0].p.y, 0)); T.step(); o.on_a_pole_stays_finite = inner && T.near(hz.p.z, CAP + 0.1, 1e-9) && s.errs.every(Number.isFinite);
        T.dragTo(hz, new V3(0, 0, 3)); T.step(); const exact = partials([0, 0], s.poles).every(q => q[0] === 2 && q[1] === 0); o.at_the_centre_exact = exact && s.errs.every(e => e < 1e-12) && near2(s.f, [2, 0], 1e-12);
        return o;
      },
    };
  },
};
