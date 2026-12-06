// Counting holes: a small complex of 6 points, up to 12 edges and up to 8 triangles (the skin of an octahedron).
// The viewer switches edges and triangles on and off, and the number of pieces, of loops and of enclosed hollows is
// worked out from the complex. Pieces - loops + hollows always equals V - E + F.
import { THREE, C, css, rng, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, RAD = 1.5, VERT = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => new V3(...v).multiplyScalar(RAD)), OPEN = 2;
export const EDGES = [], FACES = []; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) if (a >> 1 !== b >> 1) EDGES.push([a, b]);
for (const a of [0, 1]) for (const b of [2, 3]) for (const c of [4, 5]) FACES.push([a, b, c]);
const edge = (a, b) => EDGES.findIndex(e => e[0] === a && e[1] === b);
export const FE = FACES.map(f => [edge(f[0], f[1]), edge(f[1], f[2]), edge(f[0], f[2])]);      // the three edges of each triangle
// The number of independent rows, each row a set of marks kept as the bits of a whole number, adding rows mod 2.
export function rank2(rows) { const basis = []; for (let r of rows) { for (const b of basis) r = Math.min(r, r ^ b); if (r) { basis.push(r); basis.sort((p, q) => q - p); } } return basis.length; }
// Pieces, loops and hollows of the complex with the given edges and triangles switched on (all six points are always on).
// Each edge is the pair of its ends and each triangle the triple of its edges; the ranks of those two tables do the counting.
export function betti(eOn, fOn) {
  const r1 = rank2(EDGES.filter((e, i) => eOn[i]).map(e => 1 << e[0] | 1 << e[1])), r2 = rank2(FE.filter((f, i) => fOn[i]).map(f => 1 << f[0] | 1 << f[1] | 1 << f[2]));
  return [6 - r1, eOn.filter(Boolean).length - r1 - r2, fOn.filter(Boolean).length - r2];
}
export default {
  id: 'betti-numbers', group: 'Topology', title: 'Counting holes', blurb: 'Switch edges and triangles; count pieces, loops, hollows.',
  create(k) {
    const s = { eOn: [], fOn: [], b: [1, 0, 0], E: 0, F: 0, chi: 0, key: '' }, mid = (ids, f) => { const p = new V3(); ids.forEach(i => p.addScaledVector(VERT[i], f / ids.length)); return p; };
    const start = () => { s.eOn = EDGES.map(() => true); s.fOn = FACES.map((f, i) => i !== OPEN); k.dirty(); };
    // An edge switched off takes its triangles with it; a triangle switched on brings its three edges.
    const flipE = i => { s.eOn[i] = !s.eOn[i]; if (!s.eOn[i]) FE.forEach((f, j) => { if (f.includes(i)) s.fOn[j] = false; }); k.dirty(); }, flipF = j => { s.fOn[j] = !s.fOn[j]; if (s.fOn[j]) FE[j].forEach(i => { s.eOn[i] = true; }); k.dirty(); };
    const eHome = EDGES.map(e => mid(e, 1)), fHome = FACES.map(f => mid(f, 1.3));
    const he = EDGES.map((e, i) => k.handle(eHome[i], C.white, { radius: 0.085, solid: true, onRelease: () => flipE(i) })), hf = FACES.map((f, j) => k.handle(fHome[j], C.blue, { radius: 0.085, solid: true, onRelease: () => flipF(j) }));
    VERT.forEach(v => k.ball(C.yellow, 0.07).position.copy(v));
    const on = k.dyn(24, 0xffffff, 1), off = k.dyn(24, 0x9aa3b2, 0.25), tri = new Float32Array(72), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(tri, 3));
    const skin = k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }))); skin.frustumCulled = false; start();
    return {
      hint: 'Take hold of a ball and let go to switch its edge (white balls) or its triangle (blue balls) on or off.',
      buttons: [{ label: () => 'Fill everything', act: () => { s.eOn.fill(true); s.fOn.fill(true); } }, { label: () => 'Edges only', act: () => { s.eOn.fill(true); s.fOn.fill(false); } }],
      s, he, hf, flipE, flipF,
      update() {
        he.forEach((h, i) => { if (!h.held) h.p.copy(eHome[i]); h.mat.color.setHex(s.eOn[i] ? C.white : 0x4a5160); }); hf.forEach((h, j) => { if (!h.held) h.p.copy(fHome[j]); h.mat.color.setHex(s.fOn[j] ? C.blue : 0x4a5160); });
        const key = s.eOn.join() + s.fOn.join(); if (key === s.key) return; s.key = key; let n = 0, m = 0, t = 0;
        EDGES.forEach((e, i) => { const l = s.eOn[i] ? on : off, at = s.eOn[i] ? n : m; l.put(at, VERT[e[0]]); l.put(at + 1, VERT[e[1]]); if (s.eOn[i]) n += 2; else m += 2; }); on.flush(n); off.flush(m);
        FACES.forEach((f, j) => { if (s.fOn[j]) for (const v of f) { tri[t++] = VERT[v].x; tri[t++] = VERT[v].y; tri[t++] = VERT[v].z; } }); geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, t / 3);
        s.b = betti(s.eOn, s.fOn); s.E = n / 2; s.F = t / 9; s.chi = 6 - s.E + s.F; k.dirty();
      },
      draw(x) {
        const row = (label, v, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(String(v), 420, y); }, sign = v => (v < 0 ? '−' : '') + Math.abs(v);
        row('Pieces', s.b[0], 150, css(C.yellow)); row('Loops', s.b[1], 204, css(C.pink)); row('Enclosed hollows', s.b[2], 258, css(C.blue));
        x.font = '38px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText('V − E + F = 6 − ' + s.E + ' + ' + s.F + ' = ' + sign(s.chi), 44, 336); x.fillText('pieces − loops + hollows = ' + sign(s.b[0] - s.b[1] + s.b[2]), 44, 388);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Loops are counted up to sliding over triangles: a', 'loop that triangles fill in counts for nothing. A', 'hollow is a space closed in by triangles all round.', 'Switch what you like: the two sums always agree, so', 'counting corners, edges and faces counts holes.'].forEach((l, i) => x.fillText(l, 44, 448 + 38 * i));
      },
      reset: start,
      test(T) {
        const o = {}, tap = h => { T.dragTo(h, h.p.clone().add(new V3(0.1, -0.2, 0.1))); T.step(); }, closed = () => FE.every((f, j) => !s.fOn[j] || f.every(i => s.eOn[i])), groups = (n, links) => { const p = [...Array(n).keys()], find = a => (p[a] === a ? a : p[a] = find(p[a])); for (const [a, b] of links) p[find(a)] = find(b); return new Set(p.map((v, i) => find(i))).size; };
        T.step(); o.start_is_a_bowl = s.b.join() === '1,0,0' && s.E === 12 && s.F === 7 && s.chi === 1;
        tap(hf[OPEN]); o.last_triangle_encloses_a_hollow = s.b.join() === '1,0,1' && s.chi === 2 && hf[OPEN].p.distanceTo(fHome[OPEN]) < 1e-9;
        tap(he[0]); o.edge_takes_its_two_triangles = !s.eOn[0] && s.F === 6 && s.E === 11 && s.b.join() === '1,0,0' && closed(); tap(hf[0]); o.triangle_brings_its_edges = s.fOn[0] && s.eOn[0] && closed();
        T.press(1); o.edges_only_seven_loops = s.F === 0 && s.b.join() === '1,7,0' && s.chi === -6; tap(he[3]); o.cutting_an_edge_opens_a_loop = s.b.join() === '1,6,0';
        // second opinions on 80 random complexes: pieces by joining up ends of edges; loops as one fewer than the regions
        // the complex cuts the sphere into (Alexander duality); a hollow only when all eight triangles are on
        const r = rng(8); let agree = true, sums = true; for (let n = 0; n < 80; n++) {
          const eOn = EDGES.map(() => r() < 0.3 + 0.6 * (n % 4) / 3), fOn = FE.map(f => f.every(i => eOn[i]) && r() < 0.7), b = betti(eOn, fOn), E = eOn.filter(Boolean).length, F = fOn.filter(Boolean).length;
          const pieces = groups(6, EDGES.filter((e, i) => eOn[i])), gaps = [...fOn.map((v, j) => (v ? -1 : j)), ...eOn.map((v, i) => (v ? -1 : 8 + i))].filter(v => v >= 0), links = []; FE.forEach((f, j) => f.forEach(i => { if (!eOn[i]) links.push([gaps.indexOf(j), gaps.indexOf(8 + i)]); }));
          const regions = gaps.length ? groups(gaps.length, links) : 0; if (b[0] !== pieces || b[1] !== Math.max(0, regions - 1) || b[2] !== (F === 8 ? 1 : 0)) agree = false; if (b[0] - b[1] + b[2] !== 6 - E + F) sums = false;
        }
        o.agrees_with_second_opinions = agree; o.two_sums_agree = sums && rank2([3, 5, 6]) === 2 && rank2([1, 2, 4]) === 3;
        he.forEach((h, i) => { if (s.eOn[i]) tap(h); }); o.six_loose_points = s.E === 0 && s.b.join() === '6,0,0' && s.chi === 6; T.press(0); o.fill_everything = s.b.join() === '1,0,1' && s.F === 8;
        return o;
      },
    };
  },
};
