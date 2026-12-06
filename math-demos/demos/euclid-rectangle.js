// Euclid's algorithm as a picture: cut the largest squares that fit off a rectangle, then off the strip that is left,
// again and again. The side of the last square measures both sides of the rectangle exactly, and it is the largest
// length that does: the greatest common divisor.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, AMAX = 30, BMAX = 28, U = 3.8 / AMAX, O = new V3(-1.9, 0, -1.8), POOL = 64;
const LEVEL = [C.blue, C.green, C.red, C.grey, C.teal, C.white], LAST = C.pink, EX = [[21, 15], [21, 13], [30, 12], [16, 16]];
// The rounds of the algorithm: each is big = q × small + r, and the next round works on small and r.
export function rounds(a, b) { const out = []; let x = Math.max(a, b), y = Math.min(a, b); while (y) { out.push({ x, y, q: Math.floor(x / y), r: x % y }); [x, y] = [y, x % y]; } return out; }
// The same thing as geometry: the squares cut from an a by b rectangle, each with its corner, its side and its round.
export function squares(a, b) {
  const out = []; let x = 0, y = 0, w = a, h = b, level = 0;
  while (w > 0 && h > 0) {
    if (w >= h) { const q = Math.floor(w / h); for (let i = 0; i < q; i++) out.push({ x: x + i * h, y, side: h, level }); x += q * h; w -= q * h; }
    else { const q = Math.floor(h / w); for (let i = 0; i < q; i++) out.push({ x, y: y + i * w, side: w, level }); y += q * w; h -= q * w; }
    level++;
  }
  return out;
}
export default {
  id: 'euclid-rectangle', group: 'Number theory', title: 'Euclid’s algorithm', blurb: 'Cut squares off a rectangle to find the gcd.',
  create(k) {
    const s = { a: 0, b: 0, gcd: 0, rounds: [], n: 0, ex: 0 };
    const at = (a, b) => new V3(O.x + a * U, 0, O.z + b * U), keep = v => { v.x = Math.max(O.x + U, Math.min(O.x + AMAX * U, v.x)); v.z = Math.max(O.z + U, Math.min(O.z + BMAX * U, v.z)); v.y = 0; return v; };
    const h = k.handle(at(...EX[0]), C.yellow, { radius: 0.13, constrain: keep, onRelease: hh => hh.p.copy(at(s.a, s.b)) });
    const tiles = k.add(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), POOL)); tiles.frustumCulled = false;
    const edges = k.dyn(POOL * 8, 0xffffff, 0.85), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2), col = new THREE.Color(), v = new V3(), sc = new V3();
    const la = k.label('a', '#e8eaee', { size: 0.7 }), lb = k.label('b', '#e8eaee', { size: 0.7 }), colour = (level, n) => (level === n - 1 ? LAST : LEVEL[level % LEVEL.length]);
    function build() {
      const sq = squares(s.a, s.b); s.rounds = rounds(s.a, s.b); s.n = sq.length; s.gcd = sq[sq.length - 1].side; tiles.count = sq.length;
      sq.forEach((t, i) => {
        const x0 = O.x + t.x * U, z0 = O.z + t.y * U, d = t.side * U;
        m.compose(v.set(x0 + d / 2, 0, z0 + d / 2), q, sc.set(d, d, 1)); tiles.setMatrixAt(i, m); tiles.setColorAt(i, col.setHex(colour(t.level, s.rounds.length)));
        [[0, 0], [1, 0], [1, 0], [1, 1], [1, 1], [0, 1], [0, 1], [0, 0]].forEach(([e, f], j) => edges.put(i * 8 + j, v.set(x0 + e * d, -0.004, z0 + f * d)));
      });
      tiles.instanceMatrix.needsUpdate = true; tiles.instanceColor.needsUpdate = true; edges.flush(sq.length * 8);
      la.position.set(O.x + s.a * U / 2, 0, O.z - 0.2); lb.position.set(O.x - 0.2, 0, O.z + s.b * U / 2); k.dirty();
    }
    return {
      hint: 'Grab the yellow ball at the corner and stretch the rectangle. Its sides a and b are whole numbers.',
      buttons: [{ label: () => { const e = EX[(s.ex + 1) % EX.length]; return 'Try ' + e[0] + ' by ' + e[1]; }, act: () => { s.ex = (s.ex + 1) % EX.length; h.p.copy(at(...EX[s.ex])); } }],
      s, h, tiles,
      update() { const a = Math.round((h.p.x - O.x) / U), b = Math.round((h.p.z - O.z) / U); if (a !== s.a || b !== s.b) { s.a = a; s.b = b; build(); } },
      draw(x) {
        const row = (label, text, y, c = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = c; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Rectangle a by b', s.a + ' by ' + s.b, 150); row('Greatest common divisor', String(s.gcd), 204, css(LAST));
        x.font = '32px ' + SERIF; s.rounds.forEach((r, i) => { x.fillStyle = css(colour(i, s.rounds.length)); x.fillText(r.x + ' = ' + r.q + ' × ' + r.y + ' + ' + r.r, 44, 262 + 38 * i); x.font = '26px ' + SANS; x.fillText(r.q + (r.q === 1 ? ' square' : ' squares') + ' of side ' + r.y, 370, 260 + 38 * i); x.font = '32px ' + SERIF; });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        (s.gcd === 1 ? ['The last squares have side 1: no longer length', 'measures both sides, so ' + s.a + ' and ' + s.b + ' share no factor.']
          : s.a === s.b ? ['A square is its own largest square, and the', 'algorithm ends in one round.']
          : ['The pink squares fit every square cut before them,', 'so their side ' + s.gcd + ' measures both ' + s.a + ' and ' + s.b + '.', 'No longer length does.']).forEach((l, i) => x.fillText(l, 44, 516 + 38 * i));
      },
      reset() { s.ex = 0; h.p.copy(at(...EX[0])); k.dirty(); },
      test(T) {
        const o = {}, big = (a, b) => { let g = 1; for (let d = 1; d <= Math.min(a, b); d++) if (a % d === 0 && b % d === 0) g = d; return g; };
        T.step(); o.starts_21_by_15 = s.a === 21 && s.b === 15 && s.gcd === big(21, 15) && s.rounds.map(r => r.q).join() === '1,2,2' && tiles.count === 5;
        let tiling = true, last = true, count = true, pool = 0;
        for (let a = 1; a <= AMAX; a++) for (let b = 1; b <= BMAX; b++) {
          const sq = squares(a, b), cover = new Uint8Array(a * b); for (const t of sq) for (let i = 0; i < t.side; i++) for (let j = 0; j < t.side; j++) { if (t.x + i >= a || t.y + j >= b) tiling = false; else cover[(t.y + j) * a + t.x + i]++; }
          if (!cover.every(c => c === 1)) tiling = false; if (sq[sq.length - 1].side !== big(a, b)) last = false;
          if (sq.length !== rounds(a, b).reduce((n, r) => n + r.q, 0)) count = false; pool = Math.max(pool, sq.length);
        }
        o.squares_tile_every_rectangle = tiling; o.last_side_is_the_gcd = last; o.one_square_per_quotient = count && pool <= POOL;
        T.dragTo(h, at(12, 8).add(new V3(0.04, 0.6, -0.03))); T.step(); o.snaps_to_whole_numbers = s.a === 12 && s.b === 8 && s.gcd === 4 && h.p.distanceTo(at(12, 8)) < 1e-9 && tiles.count === 3;
        T.dragTo(h, at(9, 20)); T.step(); o.tall_rectangle = s.a === 9 && s.b === 20 && s.gcd === 1 && s.rounds[0].x === 20 && s.rounds[s.rounds.length - 1].y === 1;
        T.dragTo(h, new V3(9, 9, 9)); T.step(); o.kept_in_range = s.a === AMAX && s.b === BMAX && T.near(h.p.y, 0) && s.gcd === big(AMAX, BMAX);
        T.press(0); T.step(); o.fibonacci_is_slowest = s.a === 21 && s.b === 13 && s.gcd === 1 && s.rounds.length === 6 && s.rounds.every((r, i) => r.q === (i === 5 ? 2 : 1));
        T.press(0); T.press(0); T.step(); o.a_square = s.a === 16 && s.b === 16 && s.gcd === 16 && tiles.count === 1;
        return o;
      },
    };
  },
};
