// Inequality constraints: a bowl whose bottom the viewer moves, and a round region the answer must stay inside.
// While the bottom is inside, the constraint does nothing and its multiplier is zero. Once the bottom leaves, the
// answer rides the rim at the point where downhill points straight out, and the multiplier is the rim's push back.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, A = 0.11, B = 0.28, RAD = 1, LIMC = 1.5, HALF = 1.7, START = [0.4, -0.3], SC = 3.5, NR = 64, TRAIL = 200;
export const f = (x, y, c) => 0.5 * (A * (x - c[0]) ** 2 + B * (y - c[1]) ** 2);
// The lowest point of the bowl inside the disc of radius r, and the multiplier of g = (x² + y² - r²) / 2 <= 0.
// On the rim the slopes balance: A (x - cx) + λ x = 0 and B (y - cy) + λ y = 0, so x = A cx / (A + λ), y = B cy / (B + λ),
// and λ is the one value that puts that point on the rim (the point moves inward as λ grows, so bisection finds it).
export function solve(c, r = RAD) {
  if (Math.hypot(c[0], c[1]) <= r) return { x: c[0], y: c[1], lam: 0, active: false };
  const at = l => [A * c[0] / (A + l), B * c[1] / (B + l)]; let lo = 0, hi = 1; while (Math.hypot(...at(hi)) > r) hi *= 2;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (Math.hypot(...at(m)) > r) lo = m; else hi = m; }
  const [x, y] = at(hi); return { x, y, lam: hi, active: true };
}
export default {
  id: 'active-constraint', group: 'Optimization', title: 'Inequality constraints', blurb: 'A constraint does nothing until the answer hits it.',
  create(k) {
    k.refGrid(2);
    const s = { x: 0, y: 0, lam: 0, active: false, room: 0, h: 0, c: [0, 0] }, trail = []; let key = '', lx = 9, ly = 9;
    const surf = k.liveSurface({ n: 34, half: HALF, opacity: 0.8 }), lo = new THREE.Color(0x1d6a86), hi = new THREE.Color(0xf0e6a0), dim = new THREE.Color(0x20262f);
    const hb = k.handle(new V3(START[0], START[1], 0), C.white, { radius: 0.13, constrain: v => { v.x = Math.max(-LIMC, Math.min(LIMC, v.x)); v.y = Math.max(-LIMC, Math.min(LIMC, v.y)); v.z = 0; return v; } });
    hb.mesh.renderOrder = 2; const floor = []; for (let i = 0; i < NR; i++) { const a = i / NR * 2 * Math.PI, b = (i + 1) / NR * 2 * Math.PI; floor.push(RAD * Math.cos(a), RAD * Math.sin(a), 0, RAD * Math.cos(b), RAD * Math.sin(b), 0); } k.add(k.segs(floor, C.blue, 0.9));
    const rim = k.dyn(NR + 1, C.blue, 1, true), fence = k.dyn(NR, C.blue, 0.45), ring = k.dyn(2 * 72, C.yellow, 1), ans = k.ball(C.yellow, 0.09), p = new V3(), q = new V3();
    const pull = k.arrow(C.pink, { shaft: 0.028, head: 0.18, headR: 0.07 }), push = k.arrow(C.blue, { shaft: 0.028, head: 0.18, headR: 0.07 });
    function rebuild() {
      const c = s.c, r = solve(c); Object.assign(s, r); s.room = RAD - Math.hypot(r.x, r.y); s.h = f(r.x, r.y, c);
      surf.set((x, y) => f(x, y, c), (x, y, z, col) => { col.lerpColors(lo, hi, Math.min(1, z / 1.6)); if (x * x + y * y > RAD * RAD) col.lerp(dim, 0.72); });
      for (let i = 0; i <= NR; i++) { const a = i / NR * 2 * Math.PI, x = RAD * Math.cos(a), y = RAD * Math.sin(a), z = f(x, y, c) + 0.012; rim.put(i, p.set(x, y, z)); if (i < NR && i % 2 === 0) { fence.put(i, p); fence.put(i + 1, q.set(x, y, 0)); } } rim.flush(); fence.flush();
      // the bowl's contour through the answer: an ellipse, drawn where it is over the picture
      let n = 0; const ex = Math.sqrt(2 * s.h / A), ey = Math.sqrt(2 * s.h / B), at = (a, v) => v.set(c[0] + ex * Math.cos(a), c[1] + ey * Math.sin(a), s.h + 0.014), inside = v => Math.abs(v.x) <= HALF && Math.abs(v.y) <= HALF;
      for (let i = 0; i < 72; i++) { at(i / 72 * 2 * Math.PI, p); at((i + 1) / 72 * 2 * Math.PI, q); if (inside(p) && inside(q)) { ring.put(n++, p); ring.put(n++, q); } } ring.flush(n);
      ans.position.set(s.x, s.y, s.h + 0.09); pull.visible = push.visible = s.active && s.lam > 1e-6;
      pull.set(ans.position, p.set(s.x - SC * A * (s.x - c[0]), s.y - SC * B * (s.y - c[1]), s.h + 0.09)); push.set(ans.position, q.set(s.x - SC * s.lam * s.x, s.y - SC * s.lam * s.y, s.h + 0.09));
    }
    return {
      hint: 'Grab the white ball, the bottom of the bowl, and carry it out of the blue circle and back.',
      s, hb, trail,
      chart: () => ({ title: 'The multiplier as the bottom moves', xlabel: 'Distance moved, latest on the right', ylabel: 'Multiplier λ', xticks: [], xmax: Math.max(40, trail.length - 1), ymaxMin: 0.2,
        series: [{ name: 'Multiplier λ', color: css(C.blue), ys: trail }] }),
      update() {
        s.c = [hb.p.x, hb.p.y]; const K = s.c.join(); if (K !== key) { key = K; rebuild(); }
        if (!trail.length || Math.hypot(s.c[0] - lx, s.c[1] - ly) > 0.03) { trail.push(s.lam); lx = s.c[0]; ly = s.c[1]; if (trail.length > TRAIL) trail.shift(); } else trail[trail.length - 1] = s.lam;
        k.dirty();
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 480, y); }, pt = (a, b) => '(' + fmt(a) + ', ' + fmt(b) + ')';
        row('Bottom of the bowl', pt(s.c[0], s.c[1]), 150); row('Answer', pt(s.x, s.y), 204, css(C.yellow)); row('Room left inside the rim', fmt(s.room), 258, css(C.blue)); row('Multiplier λ', fmt(s.lam, 3), 312, css(C.blue)); row('Height given up', fmt(s.h, 3), 366, css(C.yellow));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const t = s.active && s.lam > 1e-6 ? ['The bottom is outside, so the answer rides the rim.', 'It stops where the bowl’s contour (yellow ring) just', 'touches the circle. There downhill (pink) points', 'straight out, and the rim pushes back (blue) just as', 'hard. The size of that push is the multiplier λ.']
          : ['The bottom of the bowl is inside the blue circle, so', 'the answer is the bottom itself. The constraint is', 'doing nothing, and its multiplier is zero. Either the', 'room left is zero or the multiplier is: never neither.'];
        t.forEach((l, i) => x.fillText(l, 44, 436 + 38 * i));
      },
      reset() { hb.p.set(START[0], START[1], 0); trail.length = 0; lx = ly = 9; k.dirty(); },
      test(T) {
        const o = {}, at = (x, y) => { T.dragTo(hb, new V3(x, y, 0)); T.step(); }, slack = []; T.step();
        o.inside_does_nothing = !s.active && s.lam === 0 && T.near(s.x, START[0], 1e-12) && T.near(s.y, START[1], 1e-12) && s.room > 0 && s.h === 0; slack.push(s.lam * s.room);
        at(1.4, 1.0); const c = [1.4, 1.0]; slack.push(s.lam * s.room);
        o.rides_the_rim = s.active && s.lam > 0.01 && T.near(Math.hypot(s.x, s.y), RAD, 1e-9) && T.near(ans.position.z, f(s.x, s.y, c) + 0.09, 1e-9);
        // every point of the rim, and a grid of points inside it, against the answer
        let rimLow = Infinity, inLow = Infinity; for (let i = 0; i < 400000; i++) { const a = i * Math.PI / 200000; rimLow = Math.min(rimLow, f(RAD * Math.cos(a), RAD * Math.sin(a), c)); }
        for (let i = -50; i <= 50; i++) for (let j = -50; j <= 50; j++) if (i * i + j * j <= 2500) inLow = Math.min(inLow, f(i / 50 * RAD, j / 50 * RAD, c));
        o.lowest_allowed_point = T.near(s.h, rimLow, 1e-9) && inLow >= s.h - 1e-12;
        o.slopes_balance = Math.hypot(A * (s.x - c[0]) + s.lam * s.x, B * (s.y - c[1]) + s.lam * s.y) < 1e-9;
        // the multiplier is the price of the rim: the answer's height falls by λ r for each unit the radius grows
        const low = r => { const v = solve(c, r); return f(v.x, v.y, c); }; o.multiplier_is_the_price = T.near((low(RAD + 1e-4) - low(RAD - 1e-4)) / 2e-4, -s.lam * RAD, 1e-6);
        o.not_the_nearest_point = Math.hypot(s.x - RAD * c[0] / Math.hypot(...c), s.y - RAD * c[1] / Math.hypot(...c)) > 0.05;
        at(1.5, 0); slack.push(s.lam * s.room); o.on_an_axis = T.near(s.x, RAD, 1e-9) && T.near(s.y, 0, 1e-9) && T.near(s.lam, A * (1.5 - RAD) / RAD, 1e-9);
        at(0.6 * RAD, 0.8 * RAD); slack.push(s.lam * s.room); o.just_touching = s.lam < 1e-9 && T.near(s.room, 0, 1e-9) && s.h < 1e-12;
        o.one_of_the_two_is_zero = slack.length === 4 && slack.every(v => Math.abs(v) < 1e-9);
        o.trail = trail.length >= 4 && T.near(trail[trail.length - 1], s.lam, 1e-12) && trail[0] === 0;
        o.stays_on_the_floor = T.dragTo(hb, new V3(9, -9, 3)) && hb.p.x === LIMC && hb.p.y === -LIMC && hb.p.z === 0;
        return o;
      },
    };
  },
};
