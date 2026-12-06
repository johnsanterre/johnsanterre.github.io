// Brouwer's fixed point theorem: a disc is stirred by a continuous map into itself (a swirl about one point, a
// push, and the rim holding everything in). The height of the sheet is how far each point is moved, and it always
// touches the floor somewhere: a point that stays where it was. The search for such points is numerical.
import { THREE, C, css, fmt, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, TWO = 2 * Math.PI, W = 0.6, RD = 1.7, Z0 = -1, HS = 1.3, CMAX = 0.85, VMAX = 0.6, SW = [180, 90, 0, -90], C0 = [-0.25, 0.1], P0 = [0.24, 0.14], NR = 40, NTH = 96;
// The stir, on the disc of radius 1: turn about (cx, cy) by an angle that fades with distance, add the push, and
// pull anything that left the disc straight back to the rim. st is { cx, cy, vx, vy, A }; the answer goes into out.
export function stir(x, y, st, out) {
  const dx = x - st.cx, dy = y - st.cy, al = st.A * Math.exp(-(dx * dx + dy * dy) / (W * W)), co = Math.cos(al), si = Math.sin(al);
  let X = st.cx + co * dx - si * dy + st.vx, Y = st.cy + si * dx + co * dy + st.vy; const r = Math.hypot(X, Y); if (r > 1) { X /= r; Y /= r; }
  out[0] = X; out[1] = Y; return out;
}
// Every point the stir leaves in place. The arrow "from a point to where it goes" is laid on a grid that reaches just
// past the rim. A cell the arrows turn all the way round holds a fixed point: the cell is quartered until it is
// tiny, and Newton's method finishes the job.
export function fixedPoints(st) {
  const o = [0, 0], RO = 1.04, F = (x, y) => { stir(x, y, st, o); return [o[0] - x, o[1] - y]; }, f = (r, t) => F(r * Math.cos(t), r * Math.sin(t)), found = [];
  const turn = (p, q) => Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]), wind = (a, b, c, d) => Math.round((turn(a, b) + turn(b, c) + turn(c, d) + turn(d, a)) / TWO);
  const polish = (x, y) => {
    for (let it = 0; it < 30; it++) { const e = F(x, y), h = 1e-7, ex = F(x + h, y), ey = F(x, y + h), a = (ex[0] - e[0]) / h, c = (ex[1] - e[1]) / h, b = (ey[0] - e[0]) / h, d = (ey[1] - e[1]) / h, det = a * d - b * c;
      if (Math.hypot(e[0], e[1]) < 1e-13 || Math.abs(det) < 1e-12) break; x -= (d * e[0] - b * e[1]) / det; y -= (a * e[1] - c * e[0]) / det; }
    const e = F(x, y); if (Math.hypot(e[0], e[1]) < 1e-9 && Math.hypot(x, y) < 1 + 1e-9 && !found.some(q => Math.hypot(q[0] - x, q[1] - y) < 1e-5)) found.push([x, y]);
  };
  const g = []; for (let i = 0; i <= NR; i++) for (let j = 0; j < NTH; j++) g.push(f(RO * i / NR, TWO * j / NTH));
  const mid = Math.hypot(g[0][0], g[0][1]) < 1e-12; if (mid) found.push([0, 0]);           // the one grid point every cell of the first ring shares
  for (let i = mid ? 1 : 0; i < NR; i++) for (let j = 0; j < NTH; j++) {
    const at = (a, b) => g[a * NTH + b % NTH]; if (!wind(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))) continue;
    let r0 = RO * i / NR, r1 = RO * (i + 1) / NR, t0 = TWO * j / NTH, t1 = TWO * (j + 1) / NTH;
    for (let lev = 0; lev < 12; lev++) {
      const rm = (r0 + r1) / 2, tm = (t0 + t1) / 2, p = [r0, rm, r1].map(r => [t0, tm, t1].map(t => f(r, t))); let hit = false;
      for (let a = 0; a < 2 && !hit; a++) for (let b = 0; b < 2 && !hit; b++) if (wind(p[a][b], p[a + 1][b], p[a + 1][b + 1], p[a][b + 1])) { hit = true; if (a) r0 = rm; else r1 = rm; if (b) t0 = tm; else t1 = tm; }
      if (!hit) break;
    }
    polish((r0 + r1) / 2 * Math.cos((t0 + t1) / 2), (r0 + r1) / 2 * Math.sin((t0 + t1) / 2));
  }
  // The turning numbers of all the fixed points add up to one. When they do not, one was missed (two can share a
  // cell), so Newton's method is run again from the 400 grid points that move least.
  if (found.reduce((t, p) => t + turning(p, found, st), 0) !== 1) g.map((e, n) => [Math.hypot(e[0], e[1]), n]).sort((a, b) => a[0] - b[0]).slice(0, 400).forEach(([, n]) => { const r = RO * Math.floor(n / NTH) / NR, t = TWO * (n % NTH) / NTH; polish(r * Math.cos(t), r * Math.sin(t)); });
  return found;
}
// How many turns the arrow "from a point to where it goes" makes on a small circle round the fixed point p (kept clear of the others).
export function turning(p, all, st) {
  let rad = 0.004, tot = 0, px = 0, py = 0; const o = [0, 0]; for (const q of all) if (q !== p) rad = Math.min(rad, 0.4 * Math.hypot(q[0] - p[0], q[1] - p[1]));
  for (let i = 0; i <= 64; i++) { const x = p[0] + rad * Math.cos(TWO * i / 64), y = p[1] + rad * Math.sin(TWO * i / 64); stir(x, y, st, o); const fx = o[0] - x, fy = o[1] - y; if (i) tot += Math.atan2(px * fy - py * fx, px * fx + py * fy); px = fx; py = fy; }
  return Math.round(tot / TWO);
}
export default {
  id: 'fixed-point', group: 'Topology', title: 'Fixed point theorem', blurb: 'Stir a disc: some point always stays put.',
  create(k) {
    const s = { sw: 0, st: { cx: 0, cy: 0, vx: 0, vy: 0, A: 0 }, fixed: [], key: '' }, O = new V3(0, 0, Z0), o = [0, 0], v = new V3();
    const floor = k.add(new THREE.Mesh(new THREE.CircleGeometry(RD, 72), new THREE.MeshBasicMaterial({ color: 0x1b2a3a, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }))); floor.position.copy(O);
    const rim = []; for (let i = 0; i < 96; i++) for (const j of [i, i + 1]) rim.push(RD * Math.cos(TWO * j / 96), RD * Math.sin(TWO * j / 96), Z0); k.add(k.segs(rim, 0xffffff, 0.8));
    const on = max => w => { w.z = Z0; const r = Math.hypot(w.x, w.y) / RD; if (r > max) { w.x *= max / r; w.y *= max / r; } return w; };
    const hc = k.handle(new V3(RD * C0[0], RD * C0[1], Z0), C.yellow, { radius: 0.13, solid: true, constrain: on(CMAX) }), hv = k.handle(new V3(RD * P0[0], RD * P0[1], Z0), C.pink, { radius: 0.11, solid: true, constrain: on(VMAX) }), push = k.arrow(C.pink, { shaft: 0.03, head: 0.2, headR: 0.08 });
    const sheet = k.param(64, 16, C.blue, { opacity: 0.32, everyU: 8, everyV: 4, wire: 0.2 }), S = []; for (let i = 0; i <= 7; i++) for (let j = 0; j < Math.max(1, 6 * i); j++) S.push([i / 7.4 * Math.cos(TWO * j / (6 * i || 1) + i), i / 7.4 * Math.sin(TWO * j / (6 * i || 1) + i)]);
    const streak = k.dyn(2 * S.length, 0xffffff, 0.7), marks = [0, 1, 2, 3, 4, 5].map(() => k.ball(C.green, 0.09)), posts = k.dyn(12, C.green, 1);
    return {
      hint: 'Move the yellow ball, the centre of the swirl, and the pink ball, the push. Green balls mark fixed points.',
      buttons: [{ label: () => 'Swirl ' + SW[(s.sw + 1) % SW.length] + '°', act: () => { s.sw = (s.sw + 1) % SW.length; } }],
      s, hc, hv,
      update() {
        const st = s.st; st.cx = hc.p.x / RD; st.cy = hc.p.y / RD; st.vx = hv.p.x / RD; st.vy = hv.p.y / RD; st.A = SW[s.sw] * Math.PI / 180; push.set(O, hv.p);
        const key = [st.cx, st.cy, st.vx, st.vy, st.A].join(); if (key === s.key) return; s.key = key; s.fixed = fixedPoints(st);
        sheet.set((a, b, out) => { const x = b * Math.cos(TWO * a), y = b * Math.sin(TWO * a); stir(x, y, st, o); return out.set(RD * x, RD * y, Z0 + HS * Math.hypot(o[0] - x, o[1] - y)); });
        S.forEach(([x, y], i) => { stir(x, y, st, o); streak.put(2 * i, v.set(RD * x, RD * y, Z0 + 0.01)); streak.put(2 * i + 1, v.set(RD * o[0], RD * o[1], Z0 + 0.01)); }); streak.flush();
        marks.forEach((m, i) => { const p = s.fixed[i]; m.visible = !!p; if (p) { m.position.set(RD * p[0], RD * p[1], Z0); posts.put(2 * i, m.position); posts.put(2 * i + 1, v.set(RD * p[0], RD * p[1], Z0 + 0.6)); } }); posts.flush(2 * Math.min(6, s.fixed.length)); k.dirty();
      },
      draw(x) {
        const st = s.st, n = s.fixed.length, rimOnly = n > 0 && s.fixed.every(p => Math.hypot(p[0], p[1]) > 0.999), row = (label, text, y, col) => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 480, y); };
        row('Swirl at the yellow ball', SW[s.sw] + '°', 150, css(C.yellow)); row('Length of the push', fmt(Math.hypot(st.vx, st.vy)), 204, css(C.pink)); row('Points that stay put', String(n), 258, css(C.green));
        x.font = '30px ' + SERIF; x.fillStyle = css(C.green); x.fillText('at ' + s.fixed.slice(0, 3).map(p => '(' + fmt(p[0]) + ', ' + fmt(p[1]) + ')').join('  '), 44, 306);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The stir carries every point of the disc to a point of', 'the disc: turned about the yellow ball, pushed along', 'the pink arrow, held in by the rim. The blue sheet is', 'how far each point moves, and it always touches the', 'floor: Brouwer’s fixed point theorem.',
          rimOnly ? 'Here the only such point is pressed against the rim.' : 'Such points come and go in pairs, never all at once.'].forEach((l, i) => x.fillText(l, 44, 372 + 38 * i));
      },
      reset() { s.sw = 0; hc.p.set(RD * C0[0], RD * C0[1], Z0); hv.p.set(RD * P0[0], RD * P0[1], Z0); k.dirty(); },
      test(T) {
        const o2 = {}, q = [0, 0], moved = (p, st) => { stir(p[0], p[1], st, q); return Math.hypot(q[0] - p[0], q[1] - p[1]); }, r = rng(11);
        // turns of the arrow "from a point to where it goes" round any circle, counted afresh here
        const turns = (cx, cy, rad, st) => { let tot = 0, px = 0, py = 0; for (let i = 0; i <= 720; i++) { const x = cx + rad * Math.cos(TWO * i / 720), y = cy + rad * Math.sin(TWO * i / 720); stir(x, y, st, q); const fx = q[0] - x, fy = q[1] - y; if (i) tot += Math.atan2(px * fy - py * fx, px * fx + py * fy); px = fx; py = fy; } return Math.round(tot / TWO); };
        T.step(); o2.start_has_three = s.fixed.length === 3 && s.fixed.every(p => moved(p, s.st) < 1e-8 && Math.hypot(p[0], p[1]) <= 1 + 1e-9);
        let inside = true, never = true, triples = 0, sum1 = true, outer = true; for (let n = 0; n < 60; n++) {
          const ca = TWO * r(), cr = CMAX * Math.sqrt(r()), va = TWO * r(), vr = VMAX * r() * (n % 2 ? 0.15 : 1), st = { cx: cr * Math.cos(ca), cy: cr * Math.sin(ca), vx: vr * Math.cos(va), vy: vr * Math.sin(va), A: SW[n % 4] * Math.PI / 180 };
          for (let i = 0; i < 30; i++) { const a = TWO * r(), d = Math.sqrt(r()); stir(d * Math.cos(a), d * Math.sin(a), st, q); if (Math.hypot(q[0], q[1]) > 1 + 1e-12) inside = false; }
          const fp = fixedPoints(st); if (!fp.length || fp.some(p => moved(p, st) > 1e-8)) never = false; if (fp.length === 3) triples++; if (turns(0, 0, 1.5, st) !== 1) outer = false;
          if (fp.reduce((t, p) => t + turns(p[0], p[1], Math.min(0.004, ...fp.filter(e => e !== p).map(e => 0.4 * Math.hypot(e[0] - p[0], e[1] - p[1]))), st), 0) !== 1) sum1 = false;
        }
        o2.maps_the_disc_into_itself = inside; o2.never_without_a_fixed_point = never; o2.one_turn_round_the_whole_disc = outer; o2.turns_at_fixed_points_add_to_one = sum1 && triples >= 5;
        T.dragTo(hv, new V3(0, 0, Z0)); T.step(); o2.pure_swirl_fixes_its_centre = s.fixed.length === 1 && Math.hypot(s.fixed[0][0] - C0[0], s.fixed[0][1] - C0[1]) < 1e-7;
        T.press(0); T.press(0); T.dragTo(hv, new V3(0.6, 0.8, 0)); T.step(); o2.pure_push_fixes_a_rim_point = SW[s.sw] === 0 && s.fixed.length === 1 && Math.hypot(s.fixed[0][0] - 0.6, s.fixed[0][1] - 0.8) < 1e-7 && T.near(Math.hypot(s.st.vx, s.st.vy), 1 / RD);
        T.dragTo(hv, new V3(3, 0, 1)); T.dragTo(hc, new V3(0, -5, 1)); T.step(); o2.balls_kept_in_range = T.near(s.st.vx, VMAX) && T.near(s.st.cy, -CMAX) && hc.p.z === Z0 && s.fixed.length >= 1;
        T.press(0); o2.swirl_button = SW[s.sw] === -90 && s.fixed.length >= 1;
        return o2;
      },
    };
  },
};
