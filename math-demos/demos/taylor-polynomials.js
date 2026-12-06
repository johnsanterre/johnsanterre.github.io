// Taylor polynomials: a polynomial built from a curve's height, slope and higher derivatives at one centre.
// More terms hug the curve over a wider stretch, and the error at a probe point never passes the remainder bound.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, W = 1.5, NMAX = 9, LIM = 1.9, TOL = 0.05, A0 = 0.4, P0 = -1.1, N0 = 3, M = 200, UP = new V3(0, 1, 0);
export const f = x => Math.sin(W * x);
// the k-th derivative of sin(Wx) at a is W^k sin(Wa + k pi/2)
export const deriv = (k, a) => W ** k * Math.sin(W * a + k * Math.PI / 2);
export function taylor(a, n, x) { let s = 0, term = 1; for (let k = 0; k <= n; k++) { s += deriv(k, a) * term; term *= (x - a) / (k + 1); } return s; }
// Lagrange's remainder: no derivative of sin(Wx) is larger than W^(n+1), so the error is at most (W|x - a|)^(n+1) / (n+1)!
export function bound(a, n, x) { let b = 1; for (let k = 1; k <= n + 1; k++) b *= W * Math.abs(x - a) / k; return b; }
// the stretch round the centre where the polynomial stays within tol of the curve, walked outward in small steps
export function stretch(a, n, tol = TOL, step = 0.005) {
  let lo = a, hi = a; while (hi < 2 && Math.abs(f(hi + step) - taylor(a, n, hi + step)) < tol) hi += step; while (lo > -2 && Math.abs(f(lo - step) - taylor(a, n, lo - step)) < tol) lo -= step;
  return [Math.max(-2, lo), Math.min(2, hi)];
}
export default {
  id: 'taylor-polynomials', group: 'Calculus', title: 'Taylor polynomials', blurb: 'Add terms and a polynomial hugs the curve further out.',
  create(k) {
    const grid = []; for (let a = -2; a <= 2; a++) grid.push(-2, 0, a, 2, 0, a, a, 0, -2, a, 0, 2);
    k.add(k.segs(grid, 0x9aa3b2, 0.2)); k.add(k.segs([-2, 0, 0, 2, 0, 0, 0, 0, -2, 0, 0, 2], 0xffffff, 0.7));
    const pts = []; for (let i = 0; i <= 80; i++) { const x = -2 + 4 * i / 80; pts.push(new V3(x, 0, f(x))); }
    k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.022, 6), new THREE.MeshBasicMaterial({ color: C.blue })));
    const rod = (color, r) => { const m = k.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color }))), d = new V3();
      m.set = (a, b) => { d.copy(b).sub(a); const L = d.length(); m.visible = L > 1e-6; if (m.visible) { m.position.copy(a); m.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); m.scale.set(1, L, 1); } }; return m; };
    const on = v => { v.x = Math.max(-LIM, Math.min(LIM, v.x)); v.y = 0; v.z = f(v.x); return v; };
    const hc = k.handle(on(new V3(A0, 0, 0)), C.yellow, { radius: 0.12, constrain: on }), hp = k.handle(on(new V3(P0, 0, 0)), C.green, { radius: 0.11, constrain: on });
    const rail = k.rail(new V3(-1.35, -0.6, -1.7), new V3(1.35, -0.6, -1.7)), hn = k.handle(rail.at(N0 / NMAX), C.white, { radius: 0.12, constrain: rail.constrain }), ln = k.label('n', '#ffffff', { size: 0.8 });
    // the polynomial is a thin ribbon in the wall; where it leaves the wall it is pinched to nothing along the edge
    const poly = k.param(M, 1, C.pink, { opacity: 1, wire: 0 }); poly.mesh.material.emissive.setHex(C.pink); poly.mesh.material.emissiveIntensity = 0.7;
    const bar = rod(C.green, 0.014), fit = rod(C.yellow, 0.028), cc = k.ball(C.yellow, 0.05), cp = k.ball(C.green, 0.05), drop = k.dyn(2, C.yellow, 0.6);
    const s = { a: A0, x: P0, n: N0, fx: 0, tx: 0, err: 0, bound: 0, lo: 0, hi: 0, width: 0, errs: [], bounds: [] }, p = new V3(), q = new V3(); let drawn = '';
    return {
      hint: 'Slide the white ball to add terms. The yellow ball moves the centre and the green ball moves the probe.',
      buttons: [],
      s, hc, hp, hn, rail,
      chart: () => ({ title: 'Error at the probe, by degree', xlabel: 'Degree of the polynomial', ylabel: 'Error (log scale)', log: true, ymin: 1e-8, ymax: 100, xmax: NMAX,
        series: [{ name: 'Bound', color: '#9aa3b2', ys: s.bounds, faint: true }, { name: 'Error at the probe', color: css(C.green), ys: s.errs, dots: true, mark: s.n }] }),
      update() {
        on(hc.p); on(hp.p); const a = s.a = hc.p.x, xp = s.x = hp.p.x, n = s.n = Math.round(rail.t(hn.p) * NMAX);
        s.fx = f(xp); s.tx = taylor(a, n, xp); s.err = Math.abs(s.fx - s.tx); s.bound = bound(a, n, xp);
        for (let d = 0; d <= NMAX; d++) { s.errs[d] = Math.abs(s.fx - taylor(a, d, xp)); s.bounds[d] = bound(a, d, xp); }
        const key = a + '|' + n; if (key !== drawn) { drawn = key; [s.lo, s.hi] = stretch(a, n); s.width = s.hi - s.lo;
          poly.set((u, v, out) => { const x = -2 + 4 * u, z = taylor(a, n, x); if (Math.abs(z) > 2) return out.set(x, -0.012, Math.sign(z) * 2);
            const m = (taylor(a, n, x + 1e-4) - taylor(a, n, x - 1e-4)) / 2e-4, w = (v - 0.5) * 0.04 / Math.hypot(1, m); return out.set(x - w * m, -0.012, z + w); }); }
        bar.set(p.set(xp, -0.02, s.fx), q.set(xp, -0.02, Math.max(-2, Math.min(2, s.tx)))); fit.set(p.set(s.lo, 0, 0), q.set(s.hi, 0, 0));
        cc.position.copy(hc.p); cp.position.copy(hp.p); drop.put(0, hc.p); drop.put(1, p.set(a, 0, 0)); drop.flush(); ln.position.set(hn.p.x, hn.p.y, hn.p.z + 0.36); k.dirty();
      },
      draw(x) {
        x.font = '32px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('Curve sin(1.5x), with the centre at a = ' + fmt(s.a), 44, 134);
        const row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Degree n', String(s.n), 190, css(C.pink)); row('Curve at the probe', fmt(s.fx, 4), 238, css(C.blue)); row('Polynomial at the probe', fmt(s.tx, 4), 286, css(C.pink));
        row('Error at the probe', fmt(s.err, 4), 334, css(C.green)); row('Most the error could be', fmt(s.bound, 4), 382); row('Close fit, within ' + TOL, fmt(s.width) + ' wide', 430, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const first = s.n === 0 ? ['Degree 0 keeps only the height at the yellow centre,', 'so the polynomial is a level line.'] : s.n === 1 ? ['Degree 1 matches the height and the slope at the', 'yellow centre: it is the tangent line.']
          : ['The pink polynomial has the same height, slope and', 'next ' + (s.n - 1) + (s.n === 2 ? ' derivative' : ' derivatives') + ' as the curve at the yellow centre.'];
        first.concat(s.width > 3.99 ? ['The close fit now covers the whole wall.'] : ['Each added term widens the yellow bar of close fit,', 'and far from the centre the polynomial still runs off.']).forEach((l, i) => x.fillText(l, 44, 486 + 38 * i));
      },
      reset() { on(hc.p.set(A0, 0, 0)); on(hp.p.set(P0, 0, 0)); hn.p.copy(rail.at(N0 / NMAX)); k.dirty(); },
      test(T) {
        const o = {}, e = 1e-4, sin9 = (u, d) => { let t = u, sum = u; for (let j = 1; 2 * j + 1 <= d; j++) { t *= -u * u / ((2 * j) * (2 * j + 1)); sum += t; } return sum; };   // sin's own series about 0
        T.step(); o.start = s.n === N0 && T.near(s.a, A0, 1e-9) && T.near(s.err, Math.abs(Math.sin(W * P0) - s.tx), 1e-12) && T.near(taylor(A0, 5, A0), Math.sin(W * A0), 1e-12);
        o.matches_slope_and_bend = T.near((taylor(A0, 3, A0 + e) - taylor(A0, 3, A0 - e)) / (2 * e), W * Math.cos(W * A0), 1e-6) && T.near((taylor(A0, 3, A0 + e) - 2 * taylor(A0, 3, A0) + taylor(A0, 3, A0 - e)) / (e * e), -W * W * Math.sin(W * A0), 1e-5);
        T.dragTo(hc, new V3(0, 0.5, 1)); T.dragTo(hp, new V3(0.7, 0, 0)); T.step(); o.cubic_about_zero = T.near(s.tx, 1.05 - 1.05 ** 3 / 6, 1e-9) && T.near(hc.p.z, 0, 1e-9) && T.near(hp.p.z, Math.sin(1.05), 1e-9);
        let ok = true; for (const a of [-1.3, 0, 0.8]) for (let n = 0; n <= NMAX; n++) for (const x of [-2, -0.7, 0.4, 1.9]) if (Math.abs(Math.sin(W * x) - taylor(a, n, x)) > bound(a, n, x) + 1e-12) ok = false; o.error_within_bound = ok;
        T.dragTo(hn, rail.at(1)); T.dragTo(hp, new V3(1.9, 0, 0)); T.step(); o.degree_nine = s.n === 9 && T.near(s.tx, sin9(W * 1.9, 9), 1e-9) && s.err < 0.01 && s.err <= s.bound && s.errs[9] === s.err;
        const w9 = s.width; T.dragTo(hn, rail.at(1 / NMAX)); T.step();
        let lo = 0, hi = 1.5; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m - Math.sin(m) < TOL) lo = m; else hi = m; }   // where the tangent line at 0 is 0.05 off
        o.close_fit_width = s.n === 1 && T.near(s.width, 2 * lo / W, 0.012) && T.near(w9, 4, 1e-9);
        T.dragTo(hn, new V3(-9, -1, 1)); T.dragTo(hc, new V3(1, 0, 0)); T.step(); o.degree_zero_is_level = s.n === 0 && T.near(hn.p.z, -1.7) && [-2, 0.3, 1.7].every(x => T.near(taylor(s.a, 0, x), Math.sin(W), 1e-9)) && T.near(s.tx, Math.sin(W), 1e-9);
        return o;
      },
    };
  },
};
