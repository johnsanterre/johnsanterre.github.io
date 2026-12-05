// Euler's number: count corners, edges and faces of a closed surface. V - E + F does not change when the surface
// is bent or when a face is cut into smaller faces; it changes only with the kind of surface.
import { THREE, C, css, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, MAXV = 24, MAXT = 260, MAXE = 140;
function ring() {
  const V = [], F = [], n = 4, R = 1.25, r = 0.6;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = 2 * Math.PI * i / n, b = 2 * Math.PI * j / n + Math.PI / 4; V.push([(R + r * Math.cos(b)) * Math.cos(a), (R + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b)]); }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const i2 = (i + 1) % n, j2 = (j + 1) % n; F.push([i * n + j, i2 * n + j, i2 * n + j2, i * n + j2]); }
  return { V, F };
}
const cubeV = []; for (let i = 0; i < 8; i++) cubeV.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]);
const octF = []; for (const a of [0, 1]) for (const b of [2, 3]) for (const c of [4, 5]) octF.push([a, b, c]);
const SHAPES = [
  { name: 'Tetrahedron', hole: false, V: [[1.1, 1.1, 1.1], [1.1, -1.1, -1.1], [-1.1, 1.1, -1.1], [-1.1, -1.1, 1.1]], F: [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]] },
  { name: 'Cube', hole: false, V: cubeV, F: [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]] },
  { name: 'Octahedron', hole: false, V: [[1.5, 0, 0], [-1.5, 0, 0], [0, 1.5, 0], [0, -1.5, 0], [0, 0, 1.5], [0, 0, -1.5]], F: octF },
  { name: 'Ring', hole: true, ...ring() },
];
export default {
  id: 'euler-characteristic', group: 'Topology', title: 'Euler’s number', blurb: 'Corners minus edges plus faces never changes.',
  create(k) {
    const s = { shape: 0, V: 0, E: 0, F: 0, chi: 0, cuts: 0 }; let faces = [];
    const hs = []; for (let i = 0; i < MAXV; i++) hs.push(k.handle(new V3(0, 0, 1e4), C.yellow, { radius: 0.11, constrain: v => clampBox(v, 2.2) }));
    const tri = new Float32Array(MAXT * 9), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(tri, 3));
    const skin = k.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }))); skin.frustumCulled = false;
    const lines = k.dyn(2 * MAXE, 0xffffff, 0.9);
    function load(n) { s.shape = n; s.cuts = 0; const sh = SHAPES[n]; s.V = sh.V.length; faces = sh.F.map(f => f.slice()); hs.forEach((h, i) => { if (i < s.V) h.p.set(...sh.V[i]); else h.p.set(0, 0, 1e4); }); k.dirty(); }
    const edges = () => { const set = new Map(); for (const f of faces) f.forEach((a, i) => { const b = f[(i + 1) % f.length]; set.set(Math.min(a, b) + '|' + Math.max(a, b), [a, b]); }); return [...set.values()]; };
    const area = f => { let t = 0; const a = hs[f[0]].p, u = new V3(), w = new V3(); for (let i = 1; i + 1 < f.length; i++) t += u.subVectors(hs[f[i]].p, a).cross(w.subVectors(hs[f[i + 1]].p, a)).length() / 2; return t; };
    // Cut the largest face into triangles round a new corner at its middle: one corner, n edges and n - 1 faces more.
    function cut() {
      if (s.V >= MAXV) return; let best = 0; faces.forEach((f, i) => { if (area(f) > area(faces[best]) + 1e-9) best = i; });
      const f = faces[best], c = new V3(); f.forEach(i => c.addScaledVector(hs[i].p, 1 / f.length)); hs[s.V].p.copy(c);
      faces.splice(best, 1, ...f.map((a, i) => [s.V, a, f[(i + 1) % f.length]])); s.V++; s.cuts++; k.dirty();
    }
    load(0);
    return {
      hint: 'Grab any yellow ball and pull the shape out of true. The three counts stay the same, and so does their sum.',
      buttons: [{ label: () => SHAPES[(s.shape + 1) % SHAPES.length].name, act: () => load((s.shape + 1) % SHAPES.length) }, { label: () => s.V >= MAXV ? 'No more cuts' : 'Cut a face', act: cut }],
      s, hs,
      update() {
        let n = 0; for (const f of faces) for (let i = 1; i + 1 < f.length; i++) for (const v of [f[0], f[i], f[i + 1]]) { const p = hs[v].p; tri[n++] = p.x; tri[n++] = p.y; tri[n++] = p.z; }
        g.attributes.position.needsUpdate = true; g.setDrawRange(0, n / 3);
        const E = edges(); E.forEach(([a, b], i) => { lines.put(2 * i, hs[a].p); lines.put(2 * i + 1, hs[b].p); }); lines.flush(2 * E.length);
        hs.forEach((h, i) => { h.mesh.visible = i < s.V; });
        s.E = E.length; s.F = faces.length; s.chi = s.V - s.E + s.F;
      },
      draw(x) {
        const row = (label, text, y, col) => { x.font = '42px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 420, y); };
        x.font = '34px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(SHAPES[s.shape].name + (s.cuts ? ', with ' + s.cuts + (s.cuts === 1 ? ' face cut' : ' faces cut') : ''), 44, 140);
        row('Corners V', String(s.V), 214, css(C.yellow)); row('Edges E', String(s.E), 270, '#e8eaee'); row('Faces F', String(s.F), 326, css(C.blue));
        x.font = '56px ' + SERIF; x.fillStyle = css(C.pink); x.fillText('V − E + F = ' + (s.chi < 0 ? '−' : '') + Math.abs(s.chi), 44, 420);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        x.fillText(SHAPES[s.shape].hole ? 'A surface with one hole through it always gives 0.' : 'A surface with no hole through it always gives 2.', 44, 494);
        x.fillText('Bending moves the corners but adds none, and a cut', 44, 542); x.fillText('adds one corner, n edges and n − 1 faces: no change.', 44, 580);
      },
      reset() { load(0); },
      test(T) {
        const o = {}; T.step(); o.tetrahedron = s.V === 4 && s.E === 6 && s.F === 4 && s.chi === 2;
        T.dragTo(hs[0], new V3(2, 2, 0.3)); T.step(); o.bent = s.chi === 2 && T.near(hs[0].p.x, 2);
        T.press(1); o.cut = s.V === 5 && s.E === 9 && s.F === 6 && s.chi === 2; T.press(1); T.press(1); o.more_cuts = s.V === 7 && s.chi === 2;
        T.press(0); o.cube = s.shape === 1 && s.V === 8 && s.E === 12 && s.F === 6 && s.chi === 2; T.press(1); o.cube_cut = s.V === 9 && s.E === 16 && s.F === 9 && s.chi === 2;
        T.press(0); o.octahedron = s.V === 6 && s.E === 12 && s.F === 8 && s.chi === 2;
        T.press(0); o.ring = s.V === 16 && s.E === 32 && s.F === 16 && s.chi === 0; for (let i = 0; i < 10; i++) T.press(1);
        o.ring_cut_to_the_limit = s.V === MAXV && s.cuts === 8 && s.E === 64 && s.F === 40 && s.chi === 0;
        return o;
      },
    };
  },
};
