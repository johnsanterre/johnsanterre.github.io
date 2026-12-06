// A Poincaré section. A driven oscillator, x'' + 0.3 x' − x + x³ = g cos(1.2 t), has three things to keep track of:
// position, velocity and the beat of the drive. The beat is an angle, so the path winds round a ring. A plane cuts the
// ring, and every pass through it leaves a dot. The flow carries each dot to the next, which turns the flow into a map of
// the plane to itself; a path that closes after n turns shows as n dots.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, DEL = 0.3, OM = 1.2, SPP = 128, TP = 2 * Math.PI / OM, H = TP / SPP, G0 = 0.14, G1 = 0.52, CASES = [0.2, 0.28, 0.29, 0.37, 0.5];
const R0 = 1.15, SR = 0.42, SZ = 0.9, ZC = 0, RP = 2, HP = 1.3, PH0 = SPP / 2, NT = 5 * SPP, ND = 400, RATE = 96;
const COS = Array.from({ length: 2 * SPP }, (_, j) => Math.cos(Math.PI * j / SPP)), force = (x, v, c, g, d) => -d * v + x - x * x * x + g * c;
// One step of 1/128 of a beat, from beat position ph (0 to 127). p is [x, v]; g is the strength of the drive and d the drag.
export function step(p, g, ph, d = DEL) {
  const c0 = COS[2 * ph], c1 = COS[2 * ph + 1], c2 = COS[(2 * ph + 2) % (2 * SPP)], x = p[0], v = p[1];
  const a1 = force(x, v, c0, g, d), x2 = x + H / 2 * v, v2 = v + H / 2 * a1, a2 = force(x2, v2, c1, g, d), x3 = x + H / 2 * v2, v3 = v + H / 2 * a2, a3 = force(x3, v3, c1, g, d), x4 = x + H * v3, v4 = v + H * a3, a4 = force(x4, v4, c2, g, d);
  p[0] = x + H / 6 * (v + 2 * v2 + 2 * v3 + v4); p[1] = v + H / 6 * (a1 + 2 * a2 + 2 * a3 + a4); return p;
}
// The map of the plane to itself: carry a point of the plane at beat position ph0 once round the ring and back to the plane.
export function once(p, g, ph0 = 0, d = DEL) { for (let i = 0; i < SPP; i++) step(p, g, (ph0 + i) % SPP, d); return p; }
export function dotsOf(g, ph0, skip, n, start = [1, 0]) { const p = start.slice(), out = []; for (let i = 0; i < skip; i++) once(p, g, ph0); for (let i = 0; i < n; i++) out.push(once(p, g, ph0).slice()); return out; }
export function distinct(dots, tol = 0.01) { const c = []; for (const p of dots) if (!c.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < tol)) c.push(p); return c.length; }
export default {
  id: 'poincare-section', group: 'Dynamics', title: 'Poincaré section', blurb: 'A plane cuts a flow; each crossing leaves a dot.',
  create(k) {
    const ring = []; for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32, b = a + Math.PI / 32; ring.push(R0 * Math.cos(a), R0 * Math.sin(a), ZC, R0 * Math.cos(b), R0 * Math.sin(b), ZC); } ring.push(0, 0, ZC - HP, 0, 0, ZC + HP); k.add(k.segs(ring, 0x9aa3b2, 0.3));
    const st = [1, 0], s = { g: NaN, ph: PH0, ph0: PH0, total: 0, count: 0 }, dots = new Float64Array(ND * 2), tr = new Float32Array(NT * 3), v = new V3(), wc = [new V3(), new V3(), new V3(), new V3()]; let nd = 0, hd = 0, th = 0, nt = 0, acc = 0, stale = true;
    const rg = k.rail(new V3(-1.8, -1.95, -1.75), new V3(1.8, -1.95, -1.75)), tOf = g => (g - G0) / (G1 - G0), phOf = p => Math.round(Math.atan2(p.y, p.x) / (2 * Math.PI) * SPP + SPP) % SPP;
    const hg = k.handle(rg.at(tOf(CASES[0])), C.yellow, { constrain: rg.constrain, onRelease: () => settle(200) });
    const hp = k.handle(new V3(-RP, 0, ZC - HP), C.teal, { radius: 0.12, constrain: p => { const a = 2 * Math.PI * phOf(p) / SPP; return p.set(RP * Math.cos(a), RP * Math.sin(a), ZC - HP); }, onRelease: () => settle(200) });
    const plane = k.quad(C.teal, 0.14), trail = k.dyn(NT, C.blue, 0.9, true), jumps = k.dyn(6, C.pink, 0.8, true), head = k.ball(C.blue, 0.06), newest = k.ball(C.white, 0.045);
    const dpos = new Float32Array(ND * 3), dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    const cloud = k.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: C.pink, size: 4, sizeAttenuation: false }))); cloud.frustumCulled = false;
    const toM = (x, w, ph, o) => { const a = 2 * Math.PI * ph / SPP, r = R0 + SR * x; return o.set(r * Math.cos(a), r * Math.sin(a), ZC + SZ * w); }, dot = i => ((hd - i + ND) % ND) * 2;
    function adv(n, mark) { for (let i = 0; i < n; i++) { step(st, s.g, s.ph); s.ph = (s.ph + 1) % SPP; th = (th + 1) % NT; nt = Math.min(NT, nt + 1); tr[th * 3] = st[0]; tr[th * 3 + 1] = st[1]; tr[th * 3 + 2] = s.ph;
      if (mark && s.ph === s.ph0) { hd = (hd + 1) % ND; nd = Math.min(ND, nd + 1); dots[hd * 2] = st[0]; dots[hd * 2 + 1] = st[1]; s.total++; stale = true; } } }
    // after a change: let the path settle unseen for some beats, then mark the next 60 crossings at once
    function settle(skip) { if (!(s.g > 0)) return; adv(skip * SPP, false); nd = 0; s.total = 0; adv(60 * SPP, true); }
    function refresh() { stale = false; const last = [];
      for (let i = 0; i < nd; i++) { const j = dot(i); toM(dots[j], dots[j + 1], s.ph0, v); dpos[i * 3] = v.x; dpos[i * 3 + 1] = v.y; dpos[i * 3 + 2] = v.z; if (i < 6) jumps.put(i, v); if (i === 0) newest.position.copy(v); if (i < 40) last.push([dots[j], dots[j + 1]]); }
      dgeo.attributes.position.needsUpdate = true; dgeo.setDrawRange(0, nd); jumps.flush(Math.min(6, nd)); s.count = distinct(last); k.dirty(); }
    return {
      hint: 'Slide the yellow ball to change the drive. The teal ball turns the plane round the ring.',
      buttons: [{ label: () => 'Drive ' + (CASES.find(c => c > s.g + 1e-6) || CASES[0]).toFixed(2), act: () => { hg.p.copy(rg.at(tOf(CASES.find(c => c > s.g + 1e-6) || CASES[0]))); } }, { label: () => 'Add 200 dots', act: () => adv(200 * SPP, true) }],
      s, st, hg, hp, dots: n => { const out = []; for (let i = Math.min(n, nd) - 1; i >= 0; i--) out.push([dots[dot(i)], dots[dot(i) + 1]]); return out; },
      update(dt) {
        const g = G0 + (G1 - G0) * rg.t(hg.p), ph0 = phOf(hp.p);
        if (g !== s.g || ph0 !== s.ph0) { s.g = g; s.ph0 = ph0; const a = 2 * Math.PI * ph0 / SPP, cx = Math.cos(a), sy = Math.sin(a);
          plane.set(wc[0].set(0.3 * cx, 0.3 * sy, ZC - HP), wc[1].set(RP * cx, RP * sy, ZC - HP), wc[2].set(RP * cx, RP * sy, ZC + HP), wc[3].set(0.3 * cx, 0.3 * sy, ZC + HP)); settle(hg.held || hp.held ? 30 : 200); }
        else { acc += dt * RATE; const n = Math.min(8, Math.floor(acc)); acc -= n; adv(n, true); }
        if (stale) refresh();
        for (let i = 0; i < nt; i++) { const j = ((th - i + NT) % NT) * 3; trail.put(i, toM(tr[j], tr[j + 1], tr[j + 2], v)); } trail.flush(nt); toM(st[0], st[1], s.ph, head.position);
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); }, n = s.count;
        row('Strength of the drive', fmt(s.g, 3), 150, css(C.yellow)); row('Crossings marked', String(s.total), 204, css(C.pink)); row('Different dots in the last 40', n <= 8 ? String(n) : 'no repeat', 258, css(C.pink));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The blue path circles the ring once per beat of the', 'drive, and leaves a pink dot each time it passes the', 'teal plane. The flow carries every point of the plane', 'to its next crossing: a map of the plane to itself.'].forEach((l, i) => x.fillText(l, 44, 336 + 38 * i));
        (n === 1 ? ['The path closes after one turn, so the map sends its', 'one dot to itself. Turn the plane: still one dot.']
          : n <= 8 ? ['The path closes only after ' + n + ' turns, and the map', 'visits its ' + n + ' dots in turn. The pink line is its last jumps.']
          : ['The dots never repeat. They gather on a folded shape,', 'the cut through a strange attractor. Add more dots.']).forEach((l, i) => x.fillText(l, 44, 510 + 38 * i));
      },
      reset() { st[0] = 1; st[1] = 0; s.ph = PH0; nt = 0; acc = 0; hg.p.copy(rg.at(tOf(CASES[0]))); hp.p.set(-RP, 0, ZC - HP); s.g = NaN; k.dirty(); },
      test(T) {
        const o = {}, me = this, E = p => p[1] * p[1] / 2 - p[0] * p[0] / 2 + p[0] ** 4 / 4, free = once([0.5, 0.3], 0, 0, 0), near1 = once([1 + 1e-4, 0], 0, 0, 0);
        o.no_drive_no_drag_keeps_energy = T.near(E(free), E([0.5, 0.3]), 1e-6) && Math.abs(free[0] - 0.5) > 0.01 && E(once([0.5, 0.3], 0, 0)) < E([0.5, 0.3]) - 0.01; o.small_swing_in_a_well = T.near(near1[0] - 1, 1e-4 * Math.cos(Math.SQRT2 * TP), 1e-7);
        const area = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])), tri = [[0.5, 0.2], [0.5001, 0.2], [0.5, 0.2001]];
        o.map_shrinks_area = T.near(area(...tri.map(p => once(p.slice(), 0.3))) / area(...tri), Math.exp(-DEL * TP), 2e-4);
        const live = me.dots(60), pure = dotsOf(CASES[0], PH0, 200, 60); o.one_dot = s.count === 1 && s.total === 60 && s.ph0 === PH0 && T.near(s.g, CASES[0], 1e-9) && T.near(live[59][0], pure[59][0], 1e-9) && T.near(once(pure[59].slice(), CASES[0], PH0)[0], pure[59][0], 1e-6);
        T.step(90); const two = me.dots(2); o.flow_carries_dot_to_dot = s.total === 61 && T.near(two[1][0], once(two[0].slice(), s.g, PH0)[0], 1e-9) && T.near(two[1][1], once(two[0].slice(), s.g, PH0)[1], 1e-9);
        const seen = []; for (let i = 0; i < 4; i++) { T.press(0); T.step(); seen.push(s.count); } o.two_four_five_dots = seen[0] === 2 && seen[1] === 4 && seen[2] === 5; o.chaos = T.near(s.g, 0.5, 1e-9) && seen[3] > 20 && distinct(dotsOf(0.5, 0, 300, 40)) > 20;
        const d2 = dotsOf(0.28, 0, 600, 2); o.two_cycle_swaps = Math.hypot(d2[0][0] - d2[1][0], d2[0][1] - d2[1][1]) > 0.05 && T.near(once(once(d2[1].slice(), 0.28), 0.28)[0], d2[1][0], 1e-4);
        o.pure_counts = [0.2, 0.28, 0.29, 0.37].map(g => distinct(dotsOf(g, 0, 400, 40))).join() === '1,2,4,5' && distinct(dotsOf(0.28, 40, 400, 40)) === 2;
        const before = s.total; T.press(1); o.adds_200 = s.total === before + 200;
        T.press(0); T.step(); T.press(0); T.step(); T.dragTo(hp, new V3(0.1, 3, 1)); T.step(); o.plane_turns_same_count = s.ph0 === 32 - Math.round(Math.atan2(0.1, 3) / (2 * Math.PI) * SPP) && T.near(Math.hypot(hp.p.x, hp.p.y), RP) && T.near(hp.p.z, ZC - HP) && T.near(s.g, 0.28, 1e-9) && s.count === 2;
        T.dragTo(hg, new V3(9, 0, 0)); o.rail_ends = T.near(s.g, G1, 1e-9) && T.near(hg.p.y, -1.95) && T.near(hg.p.z, -1.75);
        return o;
      },
    };
  },
};
