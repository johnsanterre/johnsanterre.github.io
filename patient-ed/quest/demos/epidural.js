// Epidural: the lower back cut down the middle, with the bones, the bands between them, and the fluid sac standing whole in
// the canal. Sliding along the rail brings a needle in between two bones until its tip stops in the epidural space, the gap
// outside the lining; then leaves a thin tube there; then lets medicine spread round the lining and the nerve roots, where
// the pain signals stop. Stages, names and sentences follow patient-ed/epidural/. The needle and tube never enter the sac:
// inSac() and inCanal() say where a point is, and the test asks them about every point of the needle and the tube.
import { THREE, C, css, rng, wrapText, SANS } from '../kit.js';
import { say, tick } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI, D2R = PI / 180;
const clip = n => new URL('../audio/epidural/s' + (n + 1) + '.mp3', import.meta.url);

export const STAGES = [
  { name: 'The layers', short: 'Layers', steps: [
    'This is the lower back, cut down the middle and seen from the side. The back of the body is on the left.',
    'The bones of the spine are stacked, with a disc between each pair as a cushion. The bones protect the nerves inside.',
    'Ligaments, short bands of tough tissue, hold the bones in place.',
    'Inside the bones, a lining holds the spinal fluid, which bathes the spinal cord and the nerves.',
    'In the lower back the spinal cord has already ended, higher up. Here, nerves float in the fluid.',
    'Just outside the lining is a narrow gap: the epidural space.'] },
  { name: 'The needle reaches the space', short: 'Needle', steps: [
    'The person sits and leans forward, or lies on their side with the knees drawn up.',
    'The needle goes in through the skin of the lower back, between two bones of the spine.',
    'Its tip stops in the epidural space, outside the lining.',
    'A spinal injection is different: it puts medicine into the fluid inside the lining.'] },
  { name: 'A thin tube is left in place', short: 'Tube', steps: [
    'A thin, soft plastic tube, called a catheter, is passed through the needle into the epidural space.',
    'The needle is then taken out, leaving only the tube in the back.',
    'The tube is taped in place, and the person can move.',
    'While the tube stays in, more medicine can be given through it.'] },
  { name: 'Medicine spreads', short: 'Medicine', steps: [
    'Medicine goes down the tube into the epidural space.',
    'It spreads in the space around the nerves.',
    'These nerves carry pain signals from the lower body to the brain. The medicine numbs them.',
    'Some nerves here also work the leg muscles, so the legs can feel heavy or numb.',
    'It takes about 20 to 30 minutes to work fully.'] },
];
export const CENTRE = [1 / 8, 3 / 8, 5 / 8, 7 / 8];
export const stageOf = t => Math.max(0, Math.min(3, Math.floor(t * 4)));
const ease = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
const lerp = (a, b, t) => a + (b - a) * t;
export const SECONDS = [0, 4, 8, 10];           // how long each stage's movement is drawn for
// What is where, q seconds into a stage: d needle in (0 to 1), c tube up the space, o tube taped outside, m medicine spread.
export function pose(stage, q, out = {}) {
  out.d = stage === 1 ? ease(q / 4) : stage === 2 ? 1 - ease((q - 3) / 3.5) : 0;
  out.c = stage === 2 ? ease((q - 0.5) / 2.3) : stage === 3 ? 1 : 0;
  out.o = stage === 2 ? ease((q - 6.5) / 1.5) : stage === 3 ? 1 : 0;
  out.m = stage === 3 ? ease((q - 4) / 6) : 0; return out;
}

// ---- the model's own frame: a from the front of the body (minus) to the skin of the back (plus), y to the side, z up ----
const S = 0.85, OX = 0, OZ = 0.08, ZB = -0.15, ZT = 2.2;               // scale and place in the math frame; bottom and top of the block
const SAC = { a: -0.5, ha: 0.34, hb: 0.42 }, CANAL = { a: -0.435, ha: 0.495, hb: 0.55 };   // the lining and the bony canal, seen from above
const ell = (E, a, y) => ((a - E.a) / E.ha) ** 2 + (y / E.hb) ** 2;
export const inSac = (a, y) => ell(SAC, a, y) <= 1;                   // inside the lining: fluid and nerves
export const inCanal = (a, y) => ell(CANAL, a, y) <= 1;
export const inEpidural = (a, y) => inCanal(a, y) && !inSac(a, y);
const MID = [0.21, 1.06, 1.91], HB = 0.31, XF = -1.72, XB = -0.95;     // bodies: middle heights, half height, front, back
const skin = y => 1.4 + 0.05 * ease(y / 0.35) - 0.34 * (y / 0.95) ** 2; // the skin of the lower back, with its shallow middle groove
const TIP = new V3(-0.05, -0.012, 1.3), AX = new V3(0.05, -0.012, 1.255), ENTRY = new V3(1.4, -0.012, 1.13), TUBETOP = 1.84;
const DIR = ENTRY.clone().sub(AX).normalize(), TRAVEL = 1.68;          // the needle slides along this line and no other
const NS = 48, ND = 80, MED = 0x2fbf95;

export default {
  id: 'epidural', group: 'Bones and joints', title: 'Epidural: needle and tube', blurb: 'See where the needle stops, outside the lining.',
  create(k) {
    const body = new THREE.Group(); body.position.set(OX, 0, OZ); body.scale.set(-S, S, S); k.add(body);   // the back of the body is on the viewer's left
    const at = (a, z, y = 0) => new V3(OX - S * a, S * y, OZ + S * z);
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0, side: THREE.DoubleSide }, o));
    // a clear skin that is thin face-on and denser where it curves away, so its edge reads from every side
    const film = (color, lo, hi) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(color) }, lo: { value: lo }, hi: { value: hi }, on: { value: 1 } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 c; uniform float lo; uniform float hi; uniform float on; varying vec3 vN; varying vec3 vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(c * (0.8 + 0.2 * (1.0 - f)), on * mix(lo, hi, f * f)); \n#include <colorspace_fragment>\n}' });
    const put = (g, mat) => { const m = new THREE.Mesh(g, mat); body.add(m); return m; };
    // rings of points joined into a skin; every ring has the same number of points
    function loft(rings, mat, closed = false) {
      const n = rings[0].length, pos = [], idx = []; for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
      for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < (closed ? n : n - 1); i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return put(g, mat);
    }
    const flat = (outline, mat, y) => { const m = put(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([a, z]) => new THREE.Vector2(a, z)))).rotateX(PI / 2), mat); m.position.y = y; return m; };
    const prism = (outline, mat) => { const m = put(new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([a, y]) => new THREE.Vector2(a, y))), { depth: ZT - ZB, bevelEnabled: false, curveSegments: 4 }), mat); m.position.z = ZB; return m; };
    const inset = (o, d) => { let area = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]; area += p[0] * q[1] - q[0] * p[1]; }); const s = Math.sign(area);
      return o.map((p, i) => { const a = o[(i + o.length - 1) % o.length], b = o[(i + 1) % o.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [p[0] - s * dz / L * d, p[1] + s * dx / L * d]; }); };
    const tube = (pts, r, mat, n = 40, sides = 8) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, sides), mat);
    // painted grain for the cut faces: spongy bone, fibres in the ligaments, soft lobes in the fat
    const grain = (base, paint, rep) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 128, 128); paint(x, rng(5)); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const spots = (n, r0, r1) => (x, r) => { for (let i = 0; i < n; i++) { const u = r() * 128, v = r() * 128, a = r0 + r() * r1; for (const dx of [-128, 0, 128]) for (const dz of [-128, 0, 128]) { x.beginPath(); x.ellipse(u + dx, v + dz, a, a * 1.3, 0, 0, 7); x.fill(); x.stroke(); } } };
    const sponge = grain('#ecd6ab', (x, r) => { x.fillStyle = 'rgba(196,146,92,0.38)'; x.strokeStyle = 'rgba(0,0,0,0)'; spots(80, 1.5, 3)(x, r); }, 1.7);
    const lobes = grain('#f3dc9c', (x, r) => { x.fillStyle = '#f8e6b4'; x.strokeStyle = '#d9b767'; spots(26, 9, 5)(x, r); }, 2.2);
    const fibre = (base, line) => grain(base, x => { x.strokeStyle = line; x.lineWidth = 2; for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(0, i * 16); x.lineTo(128, i * 16 + 32); x.stroke(); } }, 1.6);
    const boneM = std(0xeadcc2), rimM = std(0xc9a86a), coreM = std(0xffffff, { map: sponge });

    // ---------- the bones and discs (the far half; the near half is cut away) ----------
    const half = (sc, z) => { const r = []; for (let i = 0; i <= 20; i++) { const q = PI * i / 20, c = Math.cos(q); r.push([(XF + XB) / 2 - sc * (XB - XF) / 2 * Math.sign(c) * Math.abs(c) ** 0.75, sc * 0.64 * Math.sin(q) ** 0.85, z]); } return r; };
    const block = (z0, z1, sc, mat) => { const lv = sc.map((s, i) => half(s, lerp(z0, z1, i / (sc.length - 1)))); loft([half(0.001, z0), ...lv, half(0.001, z1)], mat); return lv.map(r => [r[0][0], r[0][2]]).concat(lv.map(r => [r[20][0], r[20][2]]).reverse()); };
    const cutBone = o => { flat(o, rimM, -0.003); flat(inset(o, 0.022), coreM, -0.006); };
    const discM = std(0xe9e3d6), ringM = std(0xd2c8b4), gelM = std(0x9cc3da, { roughness: 0.4 });
    MID.forEach((m, i) => {
      cutBone(block(m - HB, m + HB, [0.95, 1, 0.97, 0.94, 0.93, 0.94, 0.97, 1, 0.95], boneM));
      if (i < 2) { const o = block(m + HB, MID[i + 1] - HB, [0.97, 1.03, 1.05, 1.03, 0.97], discM); flat(o, ringM, -0.003); flat(inset(o, 0.022), discM, -0.005); flat(inset(o, 0.045), ringM, -0.007); flat(inset(o, 0.06), discM, -0.009);
        const g = []; for (let j = 0; j < 24; j++) g.push([-1.3 + 0.2 * Math.cos(j * PI / 12), (m + MID[i + 1]) / 2 + 0.05 * Math.sin(j * PI / 12)]); flat(g, gelM, -0.011); }
      // the arch: from the middle of the back round the canal to the side of the body, then the spine and the side process
      const zc = m - 0.2, rings = [];
      for (let j = 0; j <= 22; j++) { const u = j / 22, ph = Math.min(1, u / 0.75) * PI / 2, f = Math.max(0, (u - 0.75) / 0.25), ca = Math.cos(ph), sa = Math.sin(ph), nx = ca / CANAL.ha, ny = sa / CANAL.hb, L = Math.hypot(nx, ny);
        const a = CANAL.a + CANAL.ha * ca - 0.62 * f, y = CANAL.hb * sa, th = lerp(0.2, 0.17, u) + 0.05 * f, h = lerp(0.235, 0.15, ease(u / 0.8)), z = lerp(zc, m + 0.12, ease(u / 0.85)), r = [];
        for (let i = 0; i < 16; i++) { const q = 2 * PI * i / 16, c = Math.cos(q), s = Math.sin(q), e = th / 2 * (1 + Math.sign(c) * Math.abs(c) ** 0.6); r.push([a + nx / L * e, j ? y + ny / L * e : 0, z + h * Math.sign(s) * Math.abs(s) ** 0.6]); } rings.push(r); }
      loft(rings, boneM, true);
      const TOP = [[0, 70], [26, 66], [64, 40], [150, 33], [222, 33], [256, 20], [274, 0]], BOT = [[0, 72], [26, 70], [64, 43], [150, 35], [222, 36], [256, 22], [274, 0]];
      const read = (L, x) => { let i = 1; while (i < L.length - 1 && x > L[i][0]) i++; const A = L[i - 1], B = L[i], t = (x - A[0]) / (B[0] - A[0]); return lerp(A[1], B[1], i > 1 && i < 6 ? ease(t) : i === 6 ? 1 - Math.sqrt(1 - t) * 1 : t); };
      const up = [], lo = [], sp = [];
      for (let j = 0; j <= 40; j++) { const dx = 274 * j / 40, a = CANAL.a + CANAL.ha + dx * 0.0032, z = zc - dx * 0.0005, t = z + 0.0033 * read(TOP, dx), b = z - 0.0033 * read(BOT, dx), w = 0.09 * Math.sqrt(Math.max(0.01, 1 - (dx / 274) ** 8)), r = [];
        up.push([a, t]); lo.push([a, b]); for (let i = 0; i <= 10; i++) { const q = PI * i / 10; r.push([a, w * Math.sin(q), (t + b) / 2 + (t - b) / 2 * Math.cos(q)]); } sp.push(r); }
      loft(sp, boneM); cutBone(up.concat(lo.slice(0, 40).reverse()));
      loft([0, 0.3, 0.6, 0.85, 1].map((u, j) => { const r = [], w = [0.13, 0.09, 0.08, 0.08, 0.01][j]; for (let i = 0; i < 12; i++) { const q = PI * i / 6; r.push([-0.42 + 0.16 * u + w * Math.cos(q), 0.62 + 0.5 * u, m + 0.1 + 0.02 * u + w * 0.8 * Math.sin(q)]); } return r; }), boneM, true);
    });
    // ---------- the bands behind the bones, then muscle, fat and skin ----------
    const arc = (d, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const q = (a0 + (a1 - a0) * i / n) * D2R; p.push([CANAL.a + (CANAL.ha + d) * Math.cos(q), (CANAL.hb + d) * Math.sin(q)]); } return p; };
    prism([...arc(0.012, 0, 62, 12), ...arc(0.14, 62, 0, 12)], std(0xffffff, { map: fibre('#e2b93f', '#b98d22') }));          // the yellow band between the arches
    prism([[0.195, 0], [0.95, 0], [0.95, 0.05], [0.195, 0.05]], std(0xffffff, { map: fibre('#e6d5a6', '#bfa25e') }));        // between the spines
    prism([[0.93, 0], [1.03, 0], [1.03, 0.11], [0.93, 0.11]], std(0xffffff, { map: fibre('#dcc06a', '#b0913c') }));          // over their tips
    prism([[XB, 0], [XB + 0.03, 0], [XB + 0.03, 0.3], [XB, 0.3]], std(0xd9bf72));                                              // behind the bodies
    const ys = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.36, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95], line = d => ys.map(y => [skin(y) - d, y]), back = p => p.slice().reverse();
    prism([...arc(0.25, 12, 66, 8), ...back(line(0.37).slice(3, 12)), [1.02, 0.12], [0.3, 0.12]], std(0xa9655a, { roughness: 0.85 }));
    prism([...line(0.1), ...back(line(0.37))], std(0xffffff, { map: lobes }));
    prism([...line(0), ...back(line(0.1))], std(0xd09a7c, { roughness: 0.6 }));
    // ---------- the epidural space: an open gap, with a pale wall behind it and a bright edge on each side ----------
    const ring = (E, d, a0, a1, n, z) => { const r = []; for (let i = 0; i <= n; i++) { const q = (a0 + (a1 - a0) * i / n) * D2R; r.push([E.a + (E.ha + d) * Math.cos(q), (E.hb + d) * Math.sin(q), z]); } return r; };
    loft([ring(CANAL, -0.006, 1, 64, 14, ZB), ring(CANAL, -0.006, 1, 64, 14, ZT)], std(0xfff3d8, { emissive: 0x6b5a38 }));
    const edgeM = new THREE.MeshBasicMaterial({ color: 0xff6a3d, transparent: true });
    const edges = [SAC.a + SAC.ha + 0.012, CANAL.a + CANAL.ha - 0.008].map(a => tube([new V3(a, -0.01, ZB), new V3(a, -0.01, ZT)], 0.009, edgeM, 1, 6));
    // ---------- the lining, the fluid and the nerves: a whole sac standing in the canal ----------
    const Z0 = ZB - 0.06, Z1 = ZT + 0.1, sleeve = (E, d, z0, z1, mat, order) => { const m = loft([ring(E, d, 0, 360, 48, z0), ring(E, d, 0, 360, 48, z1)], mat); m.renderOrder = order; return m; };
    const nerveM = std(0xf2c94c, { roughness: 0.5 }), sleeveM = std(0xb9a3cc);
    sleeve(SAC, -0.02, Z0, Z1, film(0x7cc4f0, 0.3, 0.6), 1); sleeve(SAC, 0, Z0, Z1, film(0xb79ad6, 0.12, 0.95), 2);
    for (const z of [Z0, Z1]) loft([ring(SAC, 0.004, 0, 360, 48, z), ring(SAC, -0.026, 0, 360, 48, z)], std(0xb79ad6));
    const R = rng(31), strands = [];
    for (let i = 0; i < 13; i++) { const q = i * 2.4, r = 0.72 * Math.sqrt((i + 0.6) / 13), a = SAC.a + SAC.ha * r * Math.cos(q), y = SAC.hb * r * Math.sin(q), pts = [], ph = R() * 6; for (let j = 0; j <= 6; j++) pts.push(new V3(a + 0.022 * Math.sin(j * 1.1 + ph), y + 0.022 * Math.cos(j * 1.3 + ph), lerp(Z0, Z1, j / 6))); strands.push(tube(pts, 0.018, nerveM, 30, 6)); }
    // three pairs of roots leave the sac to the side; the near ones come out toward the viewer
    const roots = [];
    MID.forEach((m, i) => [-1, 1].forEach(sd => { const z0 = m + 0.05;
      const c = new THREE.CatmullRomCurve3([[-0.72, 0.92, z0 - 0.5], [-0.62, 0.62, z0 - 0.25], [-0.52, 0.38, z0 + 0.02], [-0.5 + 0.03 * i, 0.31, Math.min(Z1 - 0.05, z0 + 0.3)], [-0.48 + 0.05 * i, 0.27, Z1]].map(([a, y, z]) => new V3(a, sd * y, z)));
      put(new THREE.TubeGeometry(c, 50, 0.032, 8), nerveM);
      let u1 = 0; while (inSac(c.getPointAt(u1).x, c.getPointAt(u1).y) === false) u1 += 0.004;          // where the root meets the lining
      const seg = (a, b) => { const p = []; for (let j = 0; j <= 8; j++) p.push(c.getPointAt(lerp(a, b, j / 8))); return p; };
      tube(seg(u1 * 0.42, u1), 0.05, sleeveM, 16, 10);
      const wrap = tube(seg(u1 * 0.3, u1 * 0.98), 0.095, film(MED, 0.5, 0.95), 18, 12); wrap.renderOrder = 4;
      roots.push({ c, z0, u1, sd, wrap, stop: u1 * 0.3 }); }));
    // ---------- the needle, the tube and the tape ----------
    const steelM = std(0xc9d1d8, { metalness: 0.55, roughness: 0.3, transparent: true }), hubM = std(0x9cc7e6, { roughness: 0.35, transparent: true }), needle = new THREE.Group(); body.add(needle);
    const along = d => ENTRY.clone().addScaledVector(DIR, d), hq = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), DIR);
    const shaft = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([TIP, new V3(-0.012, TIP.y, 1.272), AX, AX.clone().lerp(ENTRY, 0.1), AX.clone().lerp(ENTRY, 0.5), ENTRY, along(0.16)]), 60, 0.026, 12), steelM), point = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), steelM); point.position.copy(TIP);
    needle.add(shaft, point);
    for (const [r, L, d] of [[0.045, 0.1, 0.17], [0.11, 0.03, 0.22], [0.065, 0.22, 0.34]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, L, 20), hubM); m.quaternion.copy(hq); m.position.copy(along(d)); needle.add(m); }
    const tubeM = std(0x3fa9f5, { roughness: 0.35, emissive: 0x0b3a5c }), Y = TIP.y;
    const inner = tube([TIP, new V3(-0.054, Y, 1.38), new V3(-0.052, Y, 1.6), new V3(-0.05, Y, TUBETOP)], 0.017, tubeM, 40, 8);
    const track = tube([TIP, new V3(-0.012, Y, 1.272), AX, AX.clone().lerp(ENTRY, 0.1), AX.clone().lerp(ENTRY, 0.5), ENTRY], 0.017, tubeM, 50, 8);
    const outer = tube([ENTRY, along(0.05), new V3(1.5, 0.02, 1.22), new V3(1.47, 0.05, 1.45), new V3(1.47, 0.07, 1.9), new V3(1.52, 0.07, 2.35)], 0.017, tubeM, 60, 8);
    const tapeM = std(0xf4f8fb, { transparent: true, opacity: 0.85, depthWrite: false, emissive: 0x30363c }), tapes = [1.22, 1.72].map(z => { const w = [-0.08, 0, 0.08, 0.16, 0.24, 0.32]; const m = loft([-1, 1].map(e => w.map(y => [skin(Math.max(0, y)) + 0.05 - 0.03 * Math.min(1, Math.abs(y - 0.05) / 0.1), y, z + e * (z > 1.5 ? 0.09 : 0.17)])), tapeM); m.renderOrder = 3; return m; });
    const grow = (m, f) => { const n = m.geometry.index.count; m.geometry.setDrawRange(0, Math.floor(n * f / 48) * 48); m.visible = f > 0.01; };
    // ---------- medicine and pain signals ----------
    const medM = film(MED, 0.27, 1), med = loft([ring(CANAL, -0.015, 0, 360, 48, 0), ring(CANAL, -0.015, 0, 360, 48, 1)], medM); med.renderOrder = 5;
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 8, 6), new THREE.MeshBasicMaterial({ color: 0x7df0cb }), ND); drops.frustumCulled = false; body.add(drops);
    const dl = []; for (let i = 0; i < ND; i++) { const q = 2 * PI * R(); dl.push({ a: -0.4675 + 0.4175 * Math.cos(q), y: 0.485 * Math.sin(q), z: lerp(ZB, ZT, R()), ph: 6 * R() }); }
    const sig = new THREE.InstancedMesh(new THREE.SphereGeometry(0.046, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3b2f }), NS); sig.frustumCulled = false; body.add(sig);

    // ---------- the small whole spine: where the cord ends, and where this model sits ----------
    const small = new THREE.Group(); small.position.set(-2.05, 0.25, 0.25); k.add(small);
    const sc = new THREE.CatmullRomCurve3([[0.36, 1.55], [0.2, 1.3], [0.05, 0.98], [0, 0.65], [0.05, 0.3], [0.16, 0]].map(([x, z]) => new V3(x, 0, z)));
    { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 0, 1), b = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14).rotateX(PI / 2), boneM, 24), p = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.09, 8).rotateZ(PI / 2), boneM, 24);
      for (let i = 0; i < 24; i++) { const u = 1 - (i + 0.5) / 24, w = 0.7 + 0.5 * i / 23, P = sc.getPointAt(1 - u), t = sc.getTangentAt(1 - u).negate(); q.setFromUnitVectors(up, t); const n = new V3(-t.z, 0, t.x); M.compose(P.clone().addScaledVector(n, -0.045), q, new V3(w, w, 1)); b.setMatrixAt(i, M); M.compose(P.clone().addScaledVector(n, 0.085), q, new V3(1, 1, 1)); p.setMatrixAt(i, M); } small.add(b, p);
      const off = (u, d) => { const P = sc.getPointAt(u), t = sc.getTangentAt(u).negate(); return P.add(new V3(-t.z, 0, t.x).multiplyScalar(d)); }, run = (u0, u1, d, r) => { const a = []; for (let i = 0; i <= 12; i++) a.push(off(lerp(u0, u1, i / 12), d)); small.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a), 30, r, 8), nerveM)); };
      run(0, 0.74, 0.03, 0.018); [0.018, 0.03, 0.042].forEach(d => run(0.74, 0.99, d, 0.004));
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshBasicMaterial({ color: 0xff6a3d })); e.position.copy(off(0.74, 0.03)); small.add(e); small.end = e.position.clone().add(small.position);
      const c = off(0.88, 0.02), bx = [[-0.16, -0.13], [0.16, -0.13], [0.16, 0.13], [-0.16, 0.13]], s = []; bx.forEach((v, i) => { const w = bx[(i + 1) % 4]; s.push(c.x + v[0], -0.1, c.z + v[1], c.x + w[0], -0.1, c.z + w[1]); }); small.add(k.segs(s, 0xffffff, 0.9)); }

    // ---------- names ----------
    const lead = [], HOT = '#ff9a70';
    // a name on a dark plate, one or two lines, for places where the tissue behind is pale; it may have a line to the part
    const tag = (lines, color, p, to, dark) => { const c = document.createElement('canvas'), x = c.getContext('2d'), F = '600 44px ' + SANS; x.font = F; const w = Math.ceil(Math.max(...lines.map(t => x.measureText(t).width))) + 40, H = lines.length * 52 + 20; c.width = w; c.height = H;
      x.fillStyle = 'rgba(14,16,21,0.86)'; x.beginPath(); x.roundRect(0, 0, w, H, 16); x.fill(); x.font = F; x.fillStyle = color; x.textAlign = 'center'; lines.forEach((t, i) => x.fillText(t, w / 2, 48 + i * 52));
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); l.scale.set(w * 0.0021, H * 0.0021, 1); l.position.copy(p); l.renderOrder = 9; k.add(l);
      if (to) { const dx = to.x - p.x, dz = to.z - p.z, e = Math.min(w * 0.00105 / Math.abs(dx || 1e-6), H * 0.00105 / Math.abs(dz || 1e-6), 0.9), g = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new V3(p.x + e * dx, p.y + e * (to.y - p.y), p.z + e * dz), to), 1, 0.008, 6), new THREE.MeshBasicMaterial({ color: dark ? 0x14161b : color })); k.add(g); l.line = g; } return l; };
    const name = (text, p, to, color = '#e8eaee', wide = 2, size = 0.62) => { const l = k.label(text, color, { upright: true, px: 58, wide, size }); l.position.copy(p); l.renderOrder = 9; if (to) lead.push(p.x, p.y, p.z + (to.z > p.z ? 0.08 : -0.08) * size / 0.62, to.x, to.y, to.z); return l; };
    const top = OZ + S * ZT;
    name('skin', new V3(-1.3, -0.1, top + 0.24), at(1.35, 2.1, -0.02), '#e8eaee', 1);
    name('epidural space', new V3(-0.35, -0.1, top + 0.24), at(-0.05, 2.1, -0.02), HOT, 2.2);
    name('lining', new V3(0.32, -0.1, top + 0.42), at(-0.36, 2.1, -0.4), '#d3bdea', 1.2);
    name('nerves in the fluid', new V3(1.15, -0.1, top + 0.24), at(-0.62, 2.0, -0.36), '#ffe08a', 2.6);
    MID.forEach((m, i) => tag(['bone'], '#f4e3bd', at(-1.4, i ? m + 0.05 : m - 0.06, -0.2))); tag(['disc'], '#bfe0f2', at(-1.55, 1.485, -0.2));
    name('the spinal cord', new V3(-2.3, 0.2, 2.18), null, HOT, 2.2, 0.55); name('ends here', new V3(-2.3, 0.2, 2.04), small.end, HOT, 2.2, 0.55); name('this model', new V3(-2.02, 0.2, 0.1), null, '#e8eaee', 2.2, 0.55);
    k.add(k.segs(lead, 0xffffff, 0.85));
    // one plate changes with the stage and points at what matters in it; another names the root and what happens there
    const SP = at(0.66, 0.74, -0.45), slot = [[['ligaments hold', 'the bones'], '#ffe08a', at(0.5, 1.33, -0.02)], [['the tip stops here,', 'outside the lining'], HOT, at(-0.03, 1.28, -0.05)], [['a thin soft tube', '(catheter)'], '#8fd0ff', at(-0.052, 1.62, -0.05)], [['medicine spreads', 'around the nerves'], '#7df0cb', at(-0.02, 1.0, -0.1)]].map(q => tag(q[0], q[1], SP, q[2], true)), tapeName = tag(['taped in place'], '#e8eaee', at(1.62, 0.86, -0.3), at(1.42, 1.12, -0.04));
    const RP = at(-1.36, 0.62, -1.02), RT = at(-0.74, 0.62, -0.9), rootName = tag(['nerve root'], '#ffe08a', RP, RT), sigName = tag(['pain signals'], '#ff9d94', RP, RT), stopName = tag(['signals stop here'], '#7df0cb', RP, at(-0.67, 0.72, -0.8));
    const show = (l, v) => { l.visible = v; l.line.visible = v; };

    // ---------- the rail ----------
    const RA = new V3(-1.5, -0.6, -0.4), RB = new V3(1.5, -0.6, -0.4), rail = k.rail(RA, RB);
    const ticks = []; CENTRE.forEach(c => { const p = rail.at(c); ticks.push(p.x, p.y, p.z - 0.07, p.x, p.y, p.z + 0.07); }); k.add(k.segs(ticks, 0xffffff, 0.6));
    const stageLabels = STAGES.map((T, i) => { const l = k.label(T.short, css(C.yellow), { upright: true, px: 60, wide: 1.6, size: 0.6 }); l.position.copy(rail.at(CENTRE[i])).add(new V3(0, 0, -0.24)); return l; });
    const s = { stage: 0, spoken: -1, started: false, since: 0, clock: 0, q: 0, title: '', lastY: 0, d: 0, c: 0, o: 0, m: 0, zlo: 0, zhi: 0, passed: 0, blocked: false };
    const h = k.handle(rail.at(CENTRE[0]), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: hh => { hh.p.copy(rail.at(CENTRE[stageOf(rail.t(hh.p))])); } });
    const mtx = new THREE.Matrix4(), pp = new V3();
    function shape() {
      pose(s.stage, s.q, s); needle.position.copy(DIR).multiplyScalar(TRAVEL * (1 - s.d));
      steelM.opacity = hubM.opacity = ease(s.d / 0.12); needle.visible = s.d > 0.002;
      grow(inner, s.c); track.visible = s.c > 0.5; grow(outer, s.o); tapeM.opacity = 0.85 * ease((s.o - 0.6) / 0.4); tapes.forEach(t => { t.visible = s.o > 0.6; });
      edges.forEach(e => { e.visible = s.stage < 3; }); edgeM.opacity = 0.75 + 0.25 * Math.sin(s.clock * 2);
      s.zhi = lerp(TUBETOP, ZT, ease(s.m / 0.4)); s.zlo = lerp(TUBETOP, ZB, s.m); med.visible = s.m > 0.005; med.position.z = s.zlo; med.scale.z = Math.max(1e-3, s.zhi - s.zlo);
      for (let i = 0; i < ND; i++) { const D = dl[i], z = D.z + 0.04 * Math.sin(s.clock * 0.8 + D.ph), on = s.m > 0.005 && z > s.zlo + 0.03 && z < s.zhi - 0.03 ? 1 : 1e-5; mtx.makeScale(on, on, on); mtx.setPosition(D.a, D.y, z); drops.setMatrixAt(i, mtx); } drops.instanceMatrix.needsUpdate = true;
      let passed = 0, all = true;
      roots.forEach((r, n) => { const f = s.stage === 3 ? ease((r.z0 - 0.1 - s.zlo) / 0.2) : 0; r.bath = f; r.wrap.visible = f > 0.01; r.wrap.material.uniforms.on.value = f; if (f < 0.99) all = false;
        for (let j = 0; j < NS / 6; j++) { const u = (s.clock * 0.16 + j / (NS / 6) + n * 0.05) % 1; let g = s.stage === 3 ? ease(u / 0.03) * ease((1 - u) / 0.03) : 0;
          if (f > 0) g *= u < r.stop ? 1 : 1 - f;              // a bathed root lets nothing past the place where the medicine begins
          if (g > 0.05 && u > r.stop + 0.02) passed++;
          r.c.getPoint(u, pp); mtx.makeScale(Math.max(g, 1e-5), Math.max(g, 1e-5), Math.max(g, 1e-5)); mtx.setPosition(pp); sig.setMatrixAt(n * NS / 6 + j, mtx); } });
      sig.instanceMatrix.needsUpdate = true; s.passed = passed; s.blocked = all && s.stage === 3;
      slot.forEach((l, i) => show(l, i === s.stage && (i < 3 || s.m > 0.02))); show(rootName, s.stage < 3); show(tapeName, s.stage === 2 && s.o > 0.6); show(stopName, s.blocked); show(sigName, s.stage === 3 && !s.blocked);
    }
    const api = {
      hint: 'Grab the yellow ball and slide it along. Pinch empty space to turn the model and look into the gap.',
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; say(clip(s.stage)); s.spoken = s.stage; s.q = 0; } },
                { label: () => 'Next stage', act: () => { s.started = true; h.p.copy(rail.at(CENTRE[(s.stage + 1) % 4])); } }],
      s, h, rail, body,
      update(dt) {
        s.clock += dt; if (h.held && !s.started) s.started = true;
        const st = stageOf(rail.t(h.p)), was = s.blocked;
        if (st !== s.stage) { s.stage = st; s.since = s.clock; s.q = 0; k.dirty(); } else s.q = Math.min(SECONDS[st], s.q + dt);
        if (s.started && s.spoken !== s.stage && (!h.held || s.clock - s.since > 0.6)) { say(clip(s.stage)); s.spoken = s.stage; }
        shape(); if (was !== s.blocked) k.dirty();
        stageLabels.forEach((l, i) => { l.material.opacity = i === s.stage ? 1 : 0.4; }); tick();
      },
      draw(x, W) {
        const T = STAGES[s.stage], F = s.stage ? 26 : 24, lh = s.stage ? 32 : 29; s.title = T.name;
        x.font = '600 32px ' + SANS; x.fillStyle = css(C.yellow); x.fillText(T.name, 44, 128);
        x.font = '22px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#7f8896'; x.fillText('Stage ' + ['one', 'two', 'three', 'four'][s.stage] + ' of four', W - 44, 128); x.textAlign = 'left';
        x.font = F + 'px ' + SANS; let y = 174;
        T.steps.forEach((t, i) => { x.fillStyle = '#7f8896'; x.fillText((i + 1) + '.', 44, y); x.fillStyle = '#c3c9d3'; y = wrapText(x, t, 78, y, W - 122, lh) + 6; });
        if (s.blocked) { x.fillStyle = '#7df0cb'; y = wrapText(x, 'With medicine around the nerve root, the signals stop there.', 78, y + 6, W - 122, lh); }
        s.lastY = y; x.font = '20px ' + SANS; x.fillStyle = '#8b94a3'; x.fillText('Educational use only. Not medical advice.', 44, 616);
      },
      reset() { h.p.copy(rail.at(CENTRE[0])); s.stage = 0; s.spoken = -1; s.since = s.clock; s.q = 0; shape(); k.dirty(); },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; };
        const says = id => log.filter(e => e.kind === 'say' && e.id === id).length, settle = n => { for (let i = 0; i < n; i++) api.update(0.1); T.step(2); }, fits = () => s.lastY > 200 && s.lastY < 602;
        const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new V3();
        // every drawn point of a mesh, read back from the scene into the model's own frame
        const points = m => { body.updateMatrixWorld(true); inv.copy(body.matrixWorld).invert(); M.multiplyMatrices(inv, m.matrixWorld); const P = m.geometry.attributes.position, out = []; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); out.push([v.x, v.y, v.z]); } return out; };
        const clear = m => points(m).every(p => !inSac(p[0], p[1])), tip = () => { points(point); v.set(0, 0, 0).applyMatrix4(M); return [v.x, v.y, v.z]; };
        const bright = i => { sig.getMatrixAt(i, M); return M.elements[0]; };
        T.step(2); o.starts_with_layers = s.stage === 0 && s.title === STAGES[0].name && fits() && !needle.visible && !inner.visible && !med.visible;
        // the places are told apart: the middle of the sac, the gap behind it, and the bone behind that
        o.places = inSac(-0.5, 0) && !inEpidural(-0.5, 0) && inEpidural(-0.05, 0) && !inCanal(0.2, 0) && nerveInside();
        function nerveInside() { return strands.every(m => points(m).every(p => inSac(p[0], p[1]))); }
        T.dragTo(h, rail.at(0.2)); T.step(2); o.grab_says_s1 = said() === 'epidural/s1.mp3' && s.stage === 0;
        T.dragTo(h, rail.at(0.42)); T.step(1); const t0 = tip(); let safe = true, far = t0[0]; for (let i = 0; i < 42; i++) { api.update(0.1); if (!clear(shaft) || !clear(point)) safe = false; far = Math.min(far, tip()[0]); } T.step(2); const t1 = tip();
        o.needle_starts_outside_skin = t0[0] > skin(0); o.needle_never_in_sac = safe; o.tip_in_epidural = s.d === 1 && inEpidural(t1[0], t1[1]) && points(point).every(p => inEpidural(p[0], p[1])) && far >= t1[0] - 1e-6;
        o.needle_between_bones = t1[2] < MID[2] - 0.2 - 0.235 && t1[2] > MID[1] - 0.2 + 0.235; o.stage_two = s.stage === 1 && said() === 'epidural/s2.mp3' && s.title === STAGES[1].name && fits() && slot[1].visible && !slot[0].visible;
        T.dragTo(h, rail.at(0.6)); settle(28); o.tube_through_needle = s.c === 1 && s.d === 1 && inner.visible; let out = true; for (let i = 0; i < 60; i++) { api.update(0.1); if (!clear(shaft) || !clear(point)) out = false; } T.step(2); o.needle_leaves_clear = out;
        o.tube_stays_needle_gone = s.d === 0 && !needle.visible && inner.visible && track.visible && outer.visible && tapes[0].visible; o.tube_in_epidural = points(inner).every(p => inEpidural(p[0], p[1])) && clear(track) && clear(outer);
        o.stage_three = s.stage === 2 && said() === 'epidural/s3.mp3' && s.title === STAGES[2].name && fits();
        T.dragTo(h, rail.at(0.95)); settle(30); o.signals_pass_first = s.passed > 20 && !s.blocked && s.m === 0;
        settle(20); const h1 = s.zhi - s.zlo; settle(60); let leak = 0; for (let i = 0; i < 20; i++) { api.update(0.1); leak += s.passed; }
        o.medicine_spreads = h1 > 0 && s.zhi - s.zlo > 2 && s.zhi - s.zlo > 3 * h1 && med.visible; o.medicine_outside_lining = clear(med) && dl.every(D => inEpidural(D.a, D.y));
        o.signals_stop = s.blocked && leak === 0; let shown = 0; for (let i = 0; i < NS; i++) if (bright(i) > 0.5) shown++; o.signals_still_arrive = shown > 0;
        o.stage_four = s.stage === 3 && said() === 'epidural/s4.mp3' && s.title === STAGES[3].name && fits();
        const n = says('epidural/s4.mp3'); T.press(0); o.hear_again_replays = says('epidural/s4.mp3') === n + 1 && s.q < 0.1;
        T.press(1); T.step(2); o.next_wraps = s.stage === 0 && said() === 'epidural/s1.mp3'; T.press(1); T.step(2); o.next_needle = s.stage === 1;
        api.reset(); T.step(2); o.reset_layers = s.stage === 0 && !needle.visible && !inner.visible && !med.visible && s.title === STAGES[0].name && T.near(rail.t(h.p), CENTRE[0]);
        return o;
      },
    };
    api.reset(); return api;
  },
};
