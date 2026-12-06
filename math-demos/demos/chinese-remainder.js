// The Chinese remainder theorem as counting on a torus. Round the ring there are m places and round the tube there
// are n; every count moves one place both ways at once, so the count k sits at (k mod m, k mod n). When m and n
// share no factor the count visits all m × n cells before it returns. Otherwise it returns early and misses cells.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, LO = 2, HI = 9, M0 = 5, N0 = 7, RB = 1.15, RS = 0.5, TWO = 2 * Math.PI, SUB = 6, TILT = 0.95, PALE = 0xdfe4ec;
export const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// The count below lcm(m, n) that leaves a on division by m and b on division by n, or -1 when no count does.
export function crt(a, b, m, n) { if ((a - b) % gcd(m, n)) return -1; let c = a; while (c % n !== b) c += m; return c; }
// The point of the torus a fraction u of the way round the ring and w of the way round the tube.
export const cell = (u, w, out, lift = 0) => { const r = RB + (RS + lift) * Math.cos(TWO * w); return out.set(r * Math.cos(TWO * u), r * Math.sin(TWO * u), (RS + lift) * Math.sin(TWO * w)); };
export default {
  id: 'chinese-remainder', group: 'Number theory', title: 'Chinese remainder theorem', blurb: 'Count round a torus two ways at once.',
  create(k) {
    const s = { m: 0, n: 0, k: -1, g: 1, visited: 0, a: 0, b: 0 }, v = new V3(), mat = new THREE.Matrix4(), col = new THREE.Color();
    const G = k.add(new THREE.Group()); G.position.set(0, 0, 0.45); G.rotation.x = TILT;
    const sheet = k.param(64, 24, 0x2b3646, { opacity: 0.45, wire: 0 }); G.add(sheet.mesh, sheet.wire); sheet.set((u, w, out) => cell(u, w, out));
    const net = k.dyn(2 * HI * (24 + 48), 0xffffff, 0.2), orbit = k.dyn(HI * (HI - 1) * SUB + 1, 0xffffff, 0.5, true), walk = k.dyn(HI * HI * SUB + 1, C.yellow, 1, true), here = k.ball(C.yellow, 0.11);
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshBasicMaterial(), HI * HI); dots.frustumCulled = false; G.add(net.obj, orbit.obj, walk.obj, here, dots);
    const rm = k.rail(new V3(-1.9, -0.6, -1.45), new V3(-0.3, -0.6, -1.45)), rn = k.rail(new V3(0.3, -0.6, -1.45), new V3(1.9, -0.6, -1.45)), rk = k.rail(new V3(-1.9, -0.6, -1.95), new V3(1.9, -0.6, -1.95)), tOf = q => (q - LO) / (HI - LO);
    const hm = k.handle(rm.at(tOf(M0)), C.blue, { radius: 0.13, constrain: rm.constrain, onRelease: h => h.p.copy(rm.at(tOf(s.m))) }), hn = k.handle(rn.at(tOf(N0)), C.green, { radius: 0.13, constrain: rn.constrain, onRelease: h => h.p.copy(rn.at(tOf(s.n))) });
    const hk = k.handle(rk.at(0.5), C.yellow, { radius: 0.13, constrain: rk.constrain, onRelease: h => h.p.copy(rk.at(s.k / (s.m * s.n - 1))) });
    k.label('m', css(C.blue), { size: 0.7 }).position.set(-1.1, -0.6, -1.2); k.label('n', css(C.green), { size: 0.7 }).position.set(1.1, -0.6, -1.2); k.label('k', css(C.yellow), { size: 0.7 }).position.set(-2.15, -0.6, -1.95);
    function layout() {
      const { m, n } = s; let c = 0;
      for (let a = 0; a < m; a++) for (let j = 0; j < 24; j++) { net.put(c++, cell(a / m, j / 24, v)); net.put(c++, cell(a / m, (j + 1) / 24, v)); }
      for (let b = 0; b < n; b++) for (let j = 0; j < 48; j++) { net.put(c++, cell(j / 48, b / n, v)); net.put(c++, cell((j + 1) / 48, b / n, v)); }
      net.flush(c); s.g = gcd(m, n); const seen = new Set(); for (let i = 0; i < m * n; i++) seen.add(i % m + ',' + i % n); s.visited = seen.size;
      for (let i = 0; i <= s.visited * SUB; i++) orbit.put(i, cell(i / SUB / m, i / SUB / n, v, 0.015)); orbit.flush(s.visited * SUB + 1);
      for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) { cell(a / m, b / n, v); dots.setMatrixAt(a * n + b, mat.makeTranslation(v.x, v.y, v.z)); } dots.count = m * n; dots.instanceMatrix.needsUpdate = true;
    }
    function mark() {
      const { m, n, k: c } = s; s.a = c % m; s.b = c % n;
      for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) { const first = crt(a, b, m, n); dots.setColorAt(a * n + b, col.setHex(first < 0 ? C.red : first <= c ? C.yellow : PALE)); } dots.instanceColor.needsUpdate = true;
      for (let i = 0; i <= c * SUB; i++) walk.put(i, cell(i / SUB / m, i / SUB / n, v, 0.03)); walk.flush(c * SUB + 1); cell(s.a / m, s.b / n, here.position, 0.03); k.dirty();
    }
    return {
      hint: 'Slide the yellow ball to count. The blue and green balls set how many places there are each way round.',
      buttons: [],
      s, hm, hn, hk, here, dots,
      update() {
        const m = LO + Math.round(rm.t(hm.p) * (HI - LO)), n = LO + Math.round(rn.t(hn.p) * (HI - LO)), c = Math.round(rk.t(hk.p) * (m * n - 1));
        if (m !== s.m || n !== s.n) { s.m = m; s.n = n; s.k = -1; layout(); } if (c !== s.k) { s.k = c; mark(); }
      },
      draw(x) {
        const row = (label, text, y, c = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(text, 500, y); }, all = s.m * s.n;
        row('Places round the ring, m', String(s.m), 150, css(C.blue)); row('Places round the tube, n', String(s.n), 204, css(C.green)); row('Count, k', String(s.k), 258, css(C.yellow));
        row('Remainder of ' + s.k + ' ÷ ' + s.m, String(s.a), 312, css(C.blue)); row('Remainder of ' + s.k + ' ÷ ' + s.n, String(s.b), 366, css(C.green)); row('Cells the count visits', s.visited + ' of ' + all, 420, s.g > 1 ? css(C.red) : '#e8eaee');
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.g === 1 ? [s.m + ' and ' + s.n + ' share no factor, so the count visits all ' + all, 'cells before it is back at the start. Every pair of', 'remainders belongs to exactly one count below ' + all + '.']
          : [s.m + ' and ' + s.n + ' share the factor ' + s.g + ', so the count is back at', 'the start after ' + s.visited + ' steps and never reaches the ' + (all - s.visited), 'red cells: there the two remainders differ by an', 'amount that ' + s.g + ' does not divide.']).forEach((l, i) => x.fillText(l, 44, 484 + 38 * i));
      },
      reset() { hm.p.copy(rm.at(tOf(M0))); hn.p.copy(rn.at(tOf(N0))); hk.p.copy(rk.at(0.5)); k.dirty(); },
      test(T) {
        const o = {}, big = (a, b) => { let g = 1; for (let d = 1; d <= a; d++) if (a % d === 0 && b % d === 0) g = d; return g; };
        const torus = (a, m, b, n) => { const th = TWO * a / m, ph = TWO * b / n, r = RB + (RS + 0.03) * Math.cos(ph); return new V3(r * Math.cos(th), r * Math.sin(th), (RS + 0.03) * Math.sin(ph)); }, hue = i => { dots.getColorAt(i, col); return col.getHex(); };
        T.step(); o.starts_five_by_seven = s.m === 5 && s.n === 7 && s.k === 17 && s.a === 17 % 5 && s.b === 17 % 7 && s.visited === 35 && here.position.distanceTo(torus(2, 5, 3, 7)) < 1e-9;
        let counts = true, solves = true;
        for (let m = LO; m <= HI; m++) for (let n = LO; n <= HI; n++) {
          const seen = new Set(); for (let c = 0; c < m * n; c++) seen.add(c % m + ',' + c % n); if (seen.size !== m * n / big(m, n)) counts = false;
          for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) { let first = -1; for (let c = 0; c < m * n && first < 0; c++) if (c % m === a && c % n === b) first = c; if (crt(a, b, m, n) !== first) solves = false; }
        }
        o.visits_lcm_cells = counts; o.each_pair_has_one_count = solves;
        T.dragTo(hm, rm.at(tOf(4)).add(new V3(0.02, 0.3, 0.2))); T.dragTo(hn, rn.at(tOf(6))); T.step(); o.shared_factor_misses_half = s.m === 4 && s.n === 6 && s.g === 2 && s.visited === 12 && T.near(hm.p.distanceTo(rm.at(tOf(4))), 0);
        let red = 0, wrong = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 6; b++) { const r = hue(a * 6 + b) === C.red; if (r) red++; if (r !== ((a - b) % 2 !== 0)) wrong++; } o.red_cells_disagree_mod_2 = red === 12 && wrong === 0 && dots.count === 24;
        T.dragTo(hk, rk.at(12 / 23)); T.step(); o.back_at_the_start = s.k === 12 && s.a === 0 && s.b === 0 && here.position.distanceTo(torus(0, 4, 0, 6)) < 1e-9;
        T.dragTo(hk, new V3(9, 9, 9)); T.step(); o.count_kept_on_rail = s.k === 23 && s.a === 3 && s.b === 5 && T.near(hk.p.x, 1.9) && T.near(hk.p.z, -1.95) && T.near(hk.p.y, -0.6);
        T.dragTo(hm, rm.at(1)); T.dragTo(hn, rn.at(tOf(8))); T.step(); o.nine_by_eight_all_72 = s.m === 9 && s.n === 8 && s.visited === 72 && s.k === 71 && s.a === 71 % 9 && s.b === 71 % 8;
        return o;
      },
    };
  },
};
