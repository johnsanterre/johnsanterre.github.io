// The Klein bottle: a square whose green edges are glued straight and whose pink edges are glued with a flip.
// In space it has to pass through itself. An arrow standing on it, carried once round the flipped way, comes
// back pointing through the other face, so the surface has one side. Glued without the flip it is a torus.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.2, A = 0.58, TWO = 2 * Math.PI, U0 = 0.9, V0 = 1.2, t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3();
// The figure-eight immersion: the cross-section is the curve (sin v, sin 2v), turned through n half turns in one
// trip round u. For odd n the point (u + 2 pi, v) is the point (u, -v): that is the flip in the gluing.
export function P(u, v, n, out) {
  const c = Math.cos(n * u / 2), s = Math.sin(n * u / 2), a = A * Math.sin(v), b = A * Math.sin(2 * v), rho = R + c * a - s * b;
  return out.set(rho * Math.cos(u), rho * Math.sin(u), s * a + c * b);
}
// The unit arrow standing on the surface at (u, v): the cross product of the two directions along the sheet.
export function normal(u, v, n, out) {
  const e = 1e-5; P(u + e, v, n, t1).sub(P(u - e, v, n, t2)); P(u, v + e, n, t3).sub(P(u, v - e, n, t4));
  return out.crossVectors(t3, t1).normalize();
}
export default {
  id: 'klein-bottle', group: 'Topology', title: 'Klein bottle', blurb: 'Carry an arrow round a surface with one side.',
  create(k) {
    const s = { n: 1, u: U0, v: V0, laps: 0, same: 1, built: -1, key: '' };
    const sheet = k.param(96, 32, C.blue, { opacity: 0.55, everyU: 8, everyV: 8, wire: 0.14 }), seam = k.dyn(97, C.pink, 1, true), cross = k.dyn(97, C.green, 1, true);
    // Keep the ball on the sheet: u is the angle round the ring, and v is the nearest point of the cross-section
    // within reach of the last v, so the ball stays on its own sheet where two sheets pass through each other.
    const on = w => {
      let u = Math.atan2(w.y, w.x); u += TWO * Math.round((s.u - u) / TWO);
      const c = Math.cos(s.n * u / 2), sn = Math.sin(s.n * u / 2), rho = Math.hypot(w.x, w.y) - R, a = c * rho + sn * w.z, b = -sn * rho + c * w.z;
      const d = v => (a - A * Math.sin(v)) ** 2 + (b - A * Math.sin(2 * v)) ** 2; let best = s.v;
      for (const step of [0.03, 0.001]) { const v0 = best; for (let i = -24; i <= 24; i++) if (d(v0 + i * step) < d(best)) best = v0 + i * step; }
      s.u = u; s.v = best; return P(u, best, s.n, w);
    };
    const h = k.handle(P(U0, V0, 1, new V3()), C.yellow, { radius: 0.12, constrain: on });
    const now = k.arrow(C.yellow, { shaft: 0.035, head: 0.22, headR: 0.09 }), first = k.arrow(C.white, { shaft: 0.018, head: 0.16, headR: 0.06 }), a = new V3(), b = new V3(), c = new V3();
    return {
      hint: 'Grab the yellow ball and carry it round the ring. The white arrow marks the face the yellow arrow began on.',
      buttons: [{ label: () => s.n ? 'Glue straight' : 'Glue with a flip', act: () => { s.n = 1 - s.n; s.u = U0; s.v = V0; } }],
      s, h,
      update() {
        if (s.built !== s.n) {
          s.built = s.n; sheet.set((p, q, out) => P(p * TWO, q * TWO, s.n, out));
          for (let i = 0; i <= 96; i++) { seam.put(i, P(0, i / 96 * TWO, s.n, a)); cross.put(i, P(i / 96 * TWO, 0, s.n, a)); } seam.flush(); cross.flush();
        }
        if (!h.held) P(s.u, s.v, s.n, h.p); const key = s.u + '|' + s.v; if (key !== s.key) { s.key = key; k.dirty(); }
        // The white arrow is the one the surface carried at this same point of space during the first trip.
        s.laps = Math.floor((s.u - U0) / TWO + 1e-9); const flipped = s.n === 1 && Math.abs(s.laps) % 2 === 1;
        P(s.u, s.v, s.n, a); normal(s.u, s.v, s.n, b); normal(s.u - TWO * s.laps, flipped ? -s.v : s.v, s.n, c); s.same = Math.round(b.dot(c));
        now.set(a, b.multiplyScalar(0.62).add(a)); first.set(a, c.multiplyScalar(0.42).add(a));
      },
      draw(x) {
        const flip = s.n === 1, row = (label, text, y, col = '#e8eaee') => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 350, y); };
        row('Long way round', fmt((s.u - U0) / TWO), 150, css(C.yellow)); row('Short way round', fmt((s.v - V0) / TWO), 204); row('Sides', flip ? '1' : '2', 258, css(C.blue));
        // The square the surface is glued from, with the ball's place on it.
        const X0 = 530, Y0 = 112, S = 176, line = (x0, y0, x1, y1, col, dash) => { x.strokeStyle = col; x.setLineDash(dash || []); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.setLineDash([]); };
        const head = (cx, cy, dx, dy, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(cx + 13 * dx, cy + 13 * dy); x.lineTo(cx - 9 * dx - 9 * dy, cy - 9 * dy + 9 * dx); x.lineTo(cx - 9 * dx + 9 * dy, cy - 9 * dy - 9 * dx); x.fill(); };
        x.lineWidth = 5; const green = css(C.green), pink = css(C.pink);
        line(X0, Y0, X0 + S, Y0, green); line(X0, Y0 + S, X0 + S, Y0 + S, green); line(X0, Y0 + S / 2, X0 + S, Y0 + S / 2, green, [7, 7]); line(X0, Y0, X0, Y0 + S, pink); line(X0 + S, Y0, X0 + S, Y0 + S, pink);
        head(X0 + S / 2, Y0, 1, 0, green); head(X0 + S / 2, Y0 + S, 1, 0, green); head(X0, Y0 + S / 2, 0, -1, pink); head(X0 + S, Y0 + S / 2, 0, flip ? 1 : -1, pink);
        const lap = Math.floor(s.u / TWO), uu = s.u / TWO - lap, vv = (((flip && Math.abs(lap) % 2 ? -s.v : s.v) / TWO) % 1 + 1) % 1;
        x.fillStyle = css(C.yellow); x.beginPath(); x.arc(X0 + S * uu, Y0 + S * (1 - vv), 10, 0, 7); x.fill();
        x.font = '32px ' + SANS; x.fillStyle = s.same < 0 ? pink : '#e8eaee';
        x.fillText(s.same < 0 ? 'The yellow arrow points against the white one.' : s.laps ? 'The two arrows agree again.' : 'The two arrows agree: no trip round yet.', 44, 338);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (flip ? ['The square is the whole surface. Its green edges are', 'glued straight and its pink edges with a flip, so one', 'trip the long way brings the arrow back reversed:', 'there is only one side. In space such a surface must', 'pass through itself, here along the green circle, where',
          'the edge and the middle line of the square both land.']
          : ['Now both pairs of edges are glued straight, which', 'makes a torus. It still passes through itself along the', 'green circle, but the arrow always comes back as it', 'left: two sides. One side comes from the flip in the', 'gluing, not from the surface passing through itself.']).forEach((l, i) => x.fillText(l, 44, 396 + 38 * i));
      },
      reset() { s.n = 1; s.u = U0; s.v = V0; P(U0, V0, 1, h.p); k.dirty(); },
      test(T) {
        const o = {}, p = new V3(), q = new V3(), go = (u, v) => { T.dragTo(h, P(u, v, s.n, new V3())); T.step(); }, n0 = normal(U0, V0, 1, new V3());
        T.step(); o.start = s.laps === 0 && s.same === 1 && h.p.distanceTo(P(U0, V0, 1, p)) < 1e-9;
        for (let i = 1; i <= 8; i++) go(U0 + i * TWO / 8, V0); o.once_round = s.laps === 1 && s.same === -1 && T.near(s.u, U0 + TWO, 0.01) && T.near(s.v, V0, 0.01);
        for (let i = 1; i <= 8; i++) go(U0 + TWO, V0 - i * 0.3); normal(s.u, s.v, 1, q);
        o.back_at_the_start_reversed = h.p.distanceTo(P(U0, V0, 1, p)) < 0.01 && q.dot(n0) < -0.999 && s.same === -1;
        // the same trip in 800 small steps: the arrow never jumps, and it ends against the arrow it began as
        let smooth = true; const m = new V3().copy(n0); for (let i = 1; i <= 800; i++) { const f = i / 400; normal(U0 + TWO * Math.min(1, f), V0 - 2 * V0 * Math.max(0, f - 1), 1, q); if (q.dot(m) < 0.99) smooth = false; m.copy(q); }
        o.carried_without_a_jump = smooth && m.dot(n0) < -0.999999;
        for (let i = 1; i <= 8; i++) go(U0 + TWO + i * TWO / 8, -V0); o.twice_round_restored = s.laps === 2 && s.same === 1;
        let glue = 0, self = 0; for (const [u, v] of [[0.3, 0.7], [2.1, 4.4], [5, 2.9]]) { glue = Math.max(glue, P(u + TWO, v, 1, p).distanceTo(P(u, -v, 1, q)), P(u, v + TWO, 1, p).distanceTo(P(u, v, 1, q))); self = Math.max(self, P(u, 0, 1, p).distanceTo(P(u, Math.PI, 1, q)), Math.abs(p.length() - R)); }
        o.gluing_rule = glue < 1e-9; o.passes_through_itself = self < 1e-9 && Math.abs(normal(1, 0, 1, p).dot(normal(1, Math.PI, 1, q))) < 0.9;
        T.dragTo(h, new V3(0.4, -2.6, 1.5)); T.step(); { const u = Math.atan2(h.p.y, h.p.x), rho = Math.hypot(h.p.x, h.p.y) - R, sa = Math.cos(u / 2) * rho + Math.sin(u / 2) * h.p.z, sb = -Math.sin(u / 2) * rho + Math.cos(u / 2) * h.p.z;
          o.kept_on_the_sheet = Math.abs(sb * sb - 4 * sa * sa * (1 - sa * sa / (A * A))) < 1e-9; }   // the cross-section is the curve b^2 = 4 a^2 (1 - a^2 / A^2)
        T.press(0); o.torus_button = s.n === 0 && T.near(s.u, U0); for (let i = 1; i <= 8; i++) go(U0 + i * TWO / 8, V0);
        o.torus_keeps_two_sides = s.laps === 1 && s.same === 1 && h.p.distanceTo(P(U0, V0, 0, p)) < 0.01;
        for (let i = 1; i <= 16; i++) go(U0 + TWO, V0 + i * TWO / 16); o.short_way_no_flip = s.same === 1 && T.near(s.v, V0 + TWO, 0.01);
        return o;
      },
    };
  },
};
