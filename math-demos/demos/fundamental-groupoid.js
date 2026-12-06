// The fundamental groupoid of a ring-shaped region. Its objects are the points of the ring and its arrows are the
// paths between them, counted up to bending. The classes of paths from p to q are numbered by the whole turns the
// path makes round the hole, and going from p to m and then from m to q composes two arrows: the turns add.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R0 = 0.55, R1 = 1.95, EDGE = 0.12, TWO = 2 * Math.PI, PER = 80, DEG = 180 / Math.PI, START = [[1.25, 205], [1.5, 285], [1.3, 365]];
export const wrap = a => a - TWO * Math.round(a / TWO);                    // the same angle, taken between −180° and 180°
// The total turn round the centre of a chain of n points (x, y, z, x, y, z, ...) in the wall plane, added up link by link.
export function turnOf(arr, n) { let t = 0; for (let i = 1; i < n; i++) { const ax = arr[3 * i - 3], az = arr[3 * i - 1], bx = arr[3 * i], bz = arr[3 * i + 2]; t += Math.atan2(ax * bz - az * bx, ax * bx + az * bz); } return t; }
export default {
  id: 'fundamental-groupoid', group: 'Groupoids', title: 'Fundamental groupoid', blurb: 'Paths on a ring, counted up to bending.',
  create(k) {
    const s = { n: 0, turn: 0, short: 0, t1: 0, t2: 0, loop: false }, L = [0, 0, 0], v = new V3();
    k.add(new THREE.Mesh(new THREE.RingGeometry(R0, R1, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }))).position.y = 0.04;
    const rim = []; for (const r of [R0, R1]) for (let i = 0; i < 72; i++) rim.push(r * Math.cos(TWO * i / 72), 0.04, r * Math.sin(TWO * i / 72), r * Math.cos(TWO * (i + 1) / 72), 0.04, r * Math.sin(TWO * (i + 1) / 72)); k.add(k.segs(rim, C.teal, 0.9));
    const inRing = w => { const r = Math.hypot(w.x, w.z); if (r < 1e-6) w.set(R0 + EDGE, 0, 0); else { const c = Math.max(R0 + EDGE, Math.min(R1 - EDGE, r)) / r; w.x *= c; w.z *= c; w.y = 0; } return w; };
    const hp = k.handle(new V3(), C.blue, { radius: 0.12, constrain: inRing }), hm = k.handle(new V3(), C.yellow, { radius: 0.12, constrain: inRing });
    const hq = k.handle(new V3(), C.green, { radius: 0.12, constrain: inRing, onRelease: h => { if (h.p.distanceTo(hp.p) < 0.2) h.p.copy(hp.p); } }), hs = [hp, hm, hq];
    const legs = [k.dyn(PER + 1, C.blue, 1, true), k.dyn(PER + 1, C.green, 1, true)], ghost = k.dyn(41, 0xffffff, 0.45, true), cores = [C.blue, C.yellow, C.green].map(c => k.ball(c, 0.06));
    const names = ['p', 'm', 'q'].map(t => k.label(t, '#e8eaee', { size: 0.7 }));
    const load = () => { START.forEach(([r, a], i) => { L[i] = a / DEG; hs[i].p.set(r * Math.cos(L[i]), 0, r * Math.sin(L[i])); }); k.dirty(); };
    load();
    return {
      hint: 'Grab p, m or q and move it on the ring. Drop q on p to make loops. The buttons wind the path round the hole.',
      buttons: [{ label: () => 'One more turn', act: () => { if (s.n < 3) L[2] += TWO; } }, { label: () => 'One turn fewer', act: () => { if (s.n > -3) L[2] -= TWO; } }],
      s, hs, legs,
      update() {
        // each point's angle is followed without jumps, so it remembers how many times it has been carried round the hole
        const rr = hs.map((h, i) => { L[i] += wrap(Math.atan2(h.p.z, h.p.x) - L[i]); cores[i].position.copy(h.p); names[i].position.set(h.p.x * 1.18, -0.1, h.p.z * 1.18 + 0.12); return Math.hypot(h.p.x, h.p.z); });
        // a leg that winds a long way bulges towards the viewer like a coiled spring, so its turns do not lie on top of each other
        legs.forEach((leg, j) => { const bulge = Math.min(0.8, 0.22 * Math.abs(L[j + 1] - L[j]) / TWO); for (let i = 0; i <= PER; i++) { const t = i / PER, th = L[j] + (L[j + 1] - L[j]) * t, r = rr[j] + (rr[j + 1] - rr[j]) * t; leg.put(i, v.set(r * Math.cos(th), -0.03 - bulge * Math.sin(Math.PI * t), r * Math.sin(th))); } leg.flush(); });
        s.loop = hp.p.distanceTo(hq.p) < 1e-6; names[2].visible = !s.loop; s.t1 = L[1] - L[0]; s.t2 = L[2] - L[1]; s.turn = L[2] - L[0]; s.short = s.loop ? 0 : wrap(Math.atan2(hq.p.z, hq.p.x) - Math.atan2(hp.p.z, hp.p.x)); s.n = Math.round((s.turn - s.short) / TWO);
        for (let i = 0; i <= 40; i++) { const t = i / 40, th = L[0] + s.short * t, r = rr[0] + (rr[2] - rr[0]) * t; ghost.put(i, v.set(r * Math.cos(th), 0, r * Math.sin(th))); } ghost.flush(); k.dirty();
      },
      draw(x) {
        const deg = a => { const d = Math.round(a * DEG); return (d < 0 ? '−' : '') + Math.abs(d) + '°'; }, num = (s.n < 0 ? '−' : '') + Math.abs(s.n);
        x.font = '54px ' + SERIF; x.fillStyle = css(C.pink); x.fillText(s.loop ? 'Winding number  n = ' + num : 'Class  n = ' + num, 44, 168);
        const row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 520, y); };
        row('Turn from p to m', deg(s.t1), 232, css(C.blue)); row('Turn from m to q', deg(s.t2), 280, css(C.green)); row('Total turn, the two added', deg(s.turn), 328, '#e8eaee'); row(s.loop ? 'Short way: q is p' : 'Short way from p to q', deg(s.short), 376, '#9aa3b2');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.loop ? ['q sits on p, so every path here is a loop at p. The', 'classes of loops are counted by the winding number,', 'and they compose by adding it: the loops at p form', 'a group, the whole numbers under addition.']
          : ['Total turn = short way (white path) + n whole turns.', 'Paths with the same n bend into each other. Paths', 'with different n cannot: the hole is in the way.', 'Moving m only bends the path. Carry q once round the', 'hole and back to its place, and n changes by one.']).forEach((l, i) => x.fillText(l, 44, 440 + 38 * i));
      },
      reset: load,
      test(T) {
        const o = {}, pol = (r, a) => new V3(r * Math.cos(a / DEG), 0, r * Math.sin(a / DEG)), drawn = () => turnOf(legs[0].arr, PER + 1) + turnOf(legs[1].arr, PER + 1), round = (h, r, list) => { for (const a of list) T.dragTo(h, pol(r, a)); T.step(); };
        T.step(); o.starts_the_short_way = s.n === 0 && T.near(s.turn, 160 / DEG) && T.near(s.short, s.turn) && T.near(drawn(), s.turn);
        round(hm, 1.2, [330, 60, 150, 240, 285]); o.bending_keeps_the_class = s.n === 0 && T.near(s.t1, 440 / DEG) && T.near(s.t2, -280 / DEG) && T.near(s.t1 + s.t2, 160 / DEG) && T.near(drawn(), 160 / DEG);
        round(hq, 1.3, [95, 185, 275, 5]); o.q_round_the_hole_adds_one = s.n === 1 && T.near(s.turn, 520 / DEG) && T.near(s.short, 160 / DEG) && hq.p.distanceTo(pol(1.3, 5)) < 1e-9 && T.near(drawn(), s.turn);
        round(hq, 1.3, [275, 185, 95, 5, 275, 185, 95, 5]); o.and_back_the_other_way = s.n === -1 && T.near(drawn(), -200 / DEG);
        T.press(0); T.press(0); const up = s.n; T.press(1); o.buttons_wind_and_unwind = up === 1 && s.n === 0 && T.near(drawn(), s.turn);
        T.dragTo(hq, hp.p.clone().add(new V3(0.06, 0, 0.06))); T.step(); const flat = s.loop && s.n === 0 && T.near(s.turn, 0); T.press(0); T.press(0);
        o.loops_have_winding_numbers = flat && s.loop && s.n === 2 && s.short === 0 && T.near(drawn(), 2 * TWO) && T.near(drawn() / TWO, s.n);
        T.dragTo(hp, new V3(0.01, 1, 0.02)); T.step(); o.stays_on_the_ring = T.near(Math.hypot(hp.p.x, hp.p.z), R0 + EDGE) && hp.p.y === 0 && !s.loop;
        return o;
      },
    };
  },
};
