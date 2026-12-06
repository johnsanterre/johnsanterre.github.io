// Handles: a closed surface meshed by squares, a block with up to four handles joined on. Corners, edges and faces
// are counted from the mesh itself, and V - E + F comes out as 2 - 2g for g handles, however fine or round the mesh.
import { THREE, C, css, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, GMAX = 4, G0 = 2, OUT = [[0, 1], [1, 0], [0, -1], [-1, 0]], SCALE = 0.5, MAXF = 9 * (54 + 18 * GMAX);
// The solid behind the surface: a block of 3 x 3 x 3 unit cubes, and for each handle an arch of five cubes on one of its faces.
export function cubes(g) {
  const set = new Set(), add = (x, y, z) => set.add(x + ',' + y + ',' + z);
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) add(x, y, z);
  for (let i = 0; i < g; i++) { const [ox, oz] = OUT[i]; for (const t of [-1, 0, 1]) { add(1 + 3 * ox + t * oz, 1, 1 + 3 * oz + t * ox); if (t) add(1 + 2 * ox + t * oz, 1, 1 + 2 * oz + t * ox); } }
  return set;
}
// The skin of the solid: every cube face with nothing behind it, cut into n by n squares. V holds the corners,
// F the squares (four corners each) and E the edges (two corners each, each edge listed once).
export function mesh(g, n) {
  const solid = cubes(g), id = new Map(), V = [], F = [], E = new Map();
  const vert = p => { const key = p.join(','); if (!id.has(key)) { id.set(key, V.length); V.push(new V3(p[0] / n - 1.5, p[1] / n - 1.5, p[2] / n - 1.5).multiplyScalar(SCALE)); } return id.get(key); };
  for (const c of solid) { const xyz = c.split(',').map(Number);
    for (let ax = 0; ax < 3; ax++) for (const sd of [0, 1]) {
      const nb = xyz.slice(); nb[ax] += sd ? 1 : -1; if (solid.has(nb.join(','))) continue;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([di, dj]) => { const p = xyz.map(v => v * n); p[ax] += sd * n; p[(ax + 1) % 3] += i + di; p[(ax + 2) % 3] += j + dj; return vert(p); });
        F.push(q); q.forEach((a, m) => { const b = q[(m + 1) % 4]; E.set(Math.min(a, b) + '|' + Math.max(a, b), [a, b]); });
      }
    } }
  return { V, F, E: [...E.values()] };
}
// Corners minus edges plus squares minus cubes of the solid itself, counted cell by cell. For a solid in space
// the skin's number is twice this one, which the test uses as a second opinion.
export function solidEuler(solid) {
  const cells = new Map(); for (const c of solid) { const [x, y, z] = c.split(',').map(Number); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let d = 0; d < 3; d++) cells.set([2 * x + a, 2 * y + b, 2 * z + d].join(','), (a === 1) + (b === 1) + (d === 1)); }
  let chi = 0; for (const dim of cells.values()) chi += dim % 2 ? -1 : 1; return chi;
}
// Rounding: each corner moves half way to the middle of its neighbours, several times. No corner, edge or face is made or lost.
function rounded(m, times) {
  const nb = m.V.map(() => []), P = m.V.map(p => p.clone()), Q = m.V.map(() => new V3()); for (const [a, b] of m.E) { nb[a].push(b); nb[b].push(a); }
  for (let t = 0; t < times; t++) { P.forEach((p, i) => { Q[i].set(0, 0, 0); for (const j of nb[i]) Q[i].add(P[j]); Q[i].multiplyScalar(0.5 / nb[i].length).addScaledVector(p, 0.5); }); P.forEach((p, i) => p.copy(Q[i])); }
  return P;
}
export default {
  id: 'genus', group: 'Topology', title: 'Handles on a sphere', blurb: 'Each handle lowers V − E + F by two.',
  create(k) {
    const s = { g: G0, n: 1, round: false, V: 0, E: 0, F: 0, chi: 0, built: '' }; let pos = [];
    const rail = k.rail(new V3(-1.2, -1.3, -1.95), new V3(1.2, -1.3, -1.95)), hr = k.handle(rail.at(G0 / GMAX), C.pink, { constrain: rail.constrain, onRelease: h => h.p.copy(rail.at(s.g / GMAX)) });
    const lab = k.label('handles', css(C.pink), { size: 0.7, wide: 2, px: 60, upright: true });
    const tri = new Float32Array(MAXF * 18), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(tri, 3));
    const skin = k.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: C.blue, flatShading: true, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }))); skin.frustumCulled = false;
    const lines = k.dyn(4 * MAXF, 0xffffff, 0.85), dots = new Float32Array((MAXF + 2) * 3), dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dots, 3));
    const corners = k.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: C.yellow, size: 0.016 }))); corners.frustumCulled = false;
    function build() {
      const m = mesh(s.g, s.n); pos = s.round ? rounded(m, 4 * s.n) : m.V; s.V = m.V.length; s.E = m.E.length; s.F = m.F.length; s.chi = s.V - s.E + s.F; let t = 0;
      for (const q of m.F) for (const i of [0, 1, 2, 0, 2, 3]) { const p = pos[q[i]]; tri[t++] = p.x; tri[t++] = p.y; tri[t++] = p.z; }
      geo.attributes.position.needsUpdate = true; geo.setDrawRange(0, t / 3);
      m.E.forEach(([a, b], i) => { lines.put(2 * i, pos[a]); lines.put(2 * i + 1, pos[b]); }); lines.flush(2 * s.E);
      pos.forEach((p, i) => { dots[3 * i] = p.x; dots[3 * i + 1] = p.y; dots[3 * i + 2] = p.z; }); dgeo.attributes.position.needsUpdate = true; dgeo.setDrawRange(0, s.V); k.dirty();
    }
    return {
      hint: 'Slide the pink ball to join handles on or take them off. Yellow dots are corners and white lines are edges.',
      buttons: [{ label: () => 'Mesh ' + (s.n % 3 + 1) + ' × ' + (s.n % 3 + 1), act: () => { s.n = s.n % 3 + 1; } }, { label: () => s.round ? 'Square it' : 'Round it', act: () => { s.round = !s.round; } }],
      s, hr, rail, get pos() { return pos; },
      update() {
        s.g = Math.round(rail.t(hr.p) * GMAX); lab.position.set(hr.p.x, hr.p.y, hr.p.z - 0.3);
        const key = s.g + '|' + s.n + '|' + s.round; if (key !== s.built) { s.built = key; build(); }
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '40px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 420, y); }, sign = v => (v < 0 ? '−' : '') + Math.abs(v);
        row('Handles g', String(s.g), 150, css(C.pink)); row('Corners V', String(s.V), 206, css(C.yellow)); row('Edges E', String(s.E), 262, '#e8eaee'); row('Faces F', String(s.F), 318, css(C.blue));
        x.font = '50px ' + SERIF; x.fillStyle = css(C.pink); x.fillText('V − E + F = ' + sign(s.chi), 44, 400); x.fillStyle = '#e8eaee'; x.fillText('2 − 2g = ' + sign(2 - 2 * s.g), 440, 400);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['A handle is a tube joined on where two faces were', 'taken out. The tube brings as many edges as corners', 'and faces together, so each handle lowers the sum by', 'exactly two. A finer or rounder mesh changes the', 'three counts and leaves the sum alone.'].forEach((l, i) => x.fillText(l, 44, 456 + 36 * i));
      },
      reset() { s.n = 1; s.round = false; hr.p.copy(rail.at(G0 / GMAX)); k.dirty(); },
      test(T) {
        const o = {}, set = g => { T.dragTo(hr, rail.at(g / GMAX)); T.step(); }; T.step(); o.start = s.g === G0 && s.V === 88 && s.E === 180 && s.F === 90 && s.chi === -2;
        let law = true, closed = true, counts = true;
        for (let g = 0; g <= GMAX; g++) for (let n = 1; n <= 3; n++) {
          const m = mesh(g, n), deg = new Map(), chi = m.V.length - m.E.length + m.F.length; for (const q of m.F) q.forEach((a, i) => { const b = q[(i + 1) % 4], key = Math.min(a, b) + '|' + Math.max(a, b); deg.set(key, (deg.get(key) || 0) + 1); });
          if (chi !== 2 - 2 * g || chi !== 2 * solidEuler(cubes(g))) law = false; if (deg.size !== m.E.length || [...deg.values()].some(d => d !== 2)) closed = false;
          if (m.F.length !== n * n * (54 + 18 * g) || m.E.length !== 2 * m.F.length || cubes(g).size !== 27 + 5 * g) counts = false;
        }
        o.two_minus_2g_for_every_mesh = law; o.every_edge_joins_two_faces = closed; o.eighteen_faces_a_handle = counts;
        let steps = true, prev = null; for (let g = 0; g <= GMAX; g++) { set(g); if (s.g !== g || s.chi !== 2 - 2 * g || (prev !== null && s.chi !== prev - 2)) steps = false; prev = s.chi; } o.each_handle_costs_two = steps && T.near(hr.p.x, 1.2);
        const coarse = s.V; T.press(0); o.finer_mesh_same_sum = s.n === 2 && s.V > coarse && s.chi === 2 - 2 * GMAX && s.F === 4 * (54 + 18 * GMAX);
        const sharp = pos.map(p => p.clone()), counted = [s.V, s.E, s.F].join(); T.press(1); o.rounding_keeps_the_counts = s.round && [s.V, s.E, s.F].join() === counted && pos.length === sharp.length && Math.max(...pos.map((p, i) => p.distanceTo(sharp[i]))) > 0.05;
        T.dragTo(hr, new V3(-9, 0, 2)); T.step(); o.sphere_at_the_rail_end = s.g === 0 && s.chi === 2 && T.near(hr.p.x, -1.2) && T.near(hr.p.z, -1.95);
        return o;
      },
    };
  },
};
