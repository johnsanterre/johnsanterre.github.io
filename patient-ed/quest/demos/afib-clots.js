// The heart in atrial fibrillation. A heart cut open from the front, so the four chambers show, that the patient holds
// and turns. The yellow ball on the rail moves it through the flat page's stages: a normal beat, the upper chambers
// quivering, blood pooling in the pouch of the left upper chamber, a clot there, its way out to the brain, and a blood
// thinner. Every sentence comes from patient-ed/afib-clots (its SOURCES.md); the 3D anatomy is listed in notes/afib-clots.md.
import { THREE, C, rng, wrapText, SANS } from '../kit.js';
import { say, cue, heartbeat, tick, stopVoice } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI;
const clip = n => new URL('../audio/afib-clots/s' + n + '.mp3', import.meta.url);
const RED = '#fc6255';
export const STAGES = [
  { rail: 'Normal rhythm', head: 'Normal rhythm: one wave for each beat', color: '#83c167', af: false, pool: 0, clot: 0, route: 0, thin: 0,
    steps: ['Each beat starts with an electrical signal from the natural pacemaker, the SA node, in the right upper chamber.',
      'The signal spreads across both upper chambers in one smooth wave, and they squeeze blood down into the lower chambers.',
      'At the AV node the signal slows down slightly, so the lower chambers can finish filling with blood.',
      'The signal then travels along the walls of the lower chambers, and they squeeze blood out of the heart.'],
    see: 'In the model, the yellow glow is the signal. The beat is shown slowed down.' },
  { rail: 'AFib', head: 'AFib: many chaotic waves', color: RED, af: true, pool: 0, clot: 0, route: 0, thin: 0,
    steps: ['Unusual electrical signals in the upper chambers interrupt the normal beat. They often start where the veins from the lungs join the left upper chamber.',
      'Instead of one smooth wave, the electrical activity is fast and chaotic, and the upper chambers quiver instead of squeezing.',
      'The lower chambers beat irregularly, and the upper and lower chambers do not work together.'],
    see: 'In the model, many small yellow waves run through the upper chambers.' },
  { rail: 'Blood pools', head: 'AFib: blood pools', color: RED, af: true, pool: 1, clot: 0, route: 0, thin: 0,
    steps: ['Not enough blood is pumped out of the upper chambers, so blood pools there.'],
    see: 'In the model, the blood in the left upper chamber and its pouch darkens, and the blood cells in the pouch slow down and gather.' },
  { rail: 'Clot forms', head: 'AFib: a clot in the pouch', color: RED, af: true, pool: 1, clot: 1, route: 0, thin: 0,
    steps: ['Pooled blood can clot. The most common place is the pouch in the wall of the left upper chamber (the left atrial appendage).'],
    see: 'In the model, the dark clump at the tip of the pouch is the clot.' },
  { rail: 'To the brain', head: 'AFib: a clot can travel to the brain', color: RED, af: true, pool: 1, clot: 1, route: 1, thin: 0,
    steps: ['A clot can be pumped out of the heart to the brain. There it blocks the blood supply, and that is a stroke.'],
    see: 'In the model, the dotted line shows the way a clot can travel: through the lower chamber, out the main artery and up an artery to the head.' },
  { rail: 'Blood thinner', head: 'AFib with a blood thinner', color: '#58c4dd', af: true, pool: 1, clot: 1, route: 0.3, thin: 1,
    steps: ['A blood thinner works on clotting, not on the heartbeat: the upper chambers still quiver and blood still pools.',
      'A blood thinner slows the body’s process of making clots, so a clot is less likely to form in the pooled blood.',
      'It can stop a clot from getting bigger, but it does not break up a clot that is already there.',
      'It lowers the risk of a stroke.', 'Bleeding is the most common side effect of blood thinners.'],
    see: 'In the model, the clot is only an outline: less likely, not impossible.' },
];
export const NORMAL_BEAT = 1.0;                                  // seconds between drawn beats; the page gives no rate
// The uneven gaps between beats in AFib, drawn as the flat page draws them. The picture and the sound each make
// their own copy from the same seed, so the thumps fall with the squeezes.
export const afIntervals = (seed = 11) => { const r = rng(seed); return () => 0.42 + r() * 0.9; };
const RA0 = new V3(-1.6, -1.45, -1.72), RA1 = new V3(1.4, -1.45, -1.72), N = STAGES.length;
export const stopAt = n => RA0.clone().lerp(RA1, n / (N - 1));
export const nearestStage = p => Math.max(0, Math.min(N - 1, Math.round((p.x - RA0.x) / (RA1.x - RA0.x) * (N - 1))));
const DIAL = new V3(1.62, -0.55, -1.45), DR = 0.28;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, bump = (p, a, b) => p > a && p < b ? Math.sin(PI * (p - a) / (b - a)) : 0;
const toward = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
const col = h => new THREE.Color().setHex(h);

// A chamber built round a centre line in the cut plane: the back half as a wall with thickness (outer surface, inner
// lining, and the cut faces at y = 0 that face the viewer), plus a faint front half. gap(t) leaves the bottom cut face
// open where a valve is.
function organ(pts, prof, wall, o = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], 0, p[1]))), NU = o.nu || 24, NV = o.nv || 12, y0 = o.y || 0;
  const Cs = [], Ns = [], pos = [], kind = [], idx = [], gpos = [], gidx = [];
  for (let i = 0; i <= NU; i++) { const T = curve.getTangentAt(i / NU); Cs.push(curve.getPointAt(i / NU)); Ns.push(new V3(T.z, 0, -T.x).normalize()); }
  const R = i => prof(i / NU), Ri = i => Math.max(0.004, prof(i / NU) - wall);
  const at = (i, r, phi, P) => { const c = Cs[i], n = Ns[i], cs = Math.cos(phi); P.push(c.x + r * cs * n.x, y0 + r * Math.sin(phi), c.z + r * cs * n.z); };
  const grid = (rf, a, b, kd, P, I) => { const base = P.length / 3; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) { at(i, rf(i), a + (b - a) * j / NV, P); if (kd >= 0) kind.push(kd); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const q = base + i * (NV + 1) + j; I.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2); } };
  const strip = (n, put, skip) => { const base = pos.length / 3; for (let m = 0; m <= n; m++) { put(m); kind.push(2, 2); } for (let m = 0; m < n; m++) { if (skip && skip(m)) continue; const q = base + m * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } };
  grid(R, 0, PI, 0, pos, idx); grid(Ri, 0, PI, 1, pos, idx);
  for (const phi of [0, PI]) strip(NU, i => { at(i, R(i), phi, pos); at(i, Ri(i), phi, pos); }, i => phi === 0 && o.gap && o.gap((i + 0.5) / NU));
  for (const i of [0, NU]) if (R(i) > wall * 1.2) strip(NV, j => { at(i, R(i), PI * j / NV, pos); at(i, Ri(i), PI * j / NV, pos); });
  grid(R, PI, 2 * PI, -1, gpos, gidx);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3)); gg.setIndex(gidx); gg.computeVertexNormals();
  const base = new Float32Array(pos.length), lining = col(o.lining || 0x8e1a24), muscle = col(0xb4544b), cut = col(0xd47c6c);
  kind.forEach((kd, i) => { const c = kd === 0 ? muscle : kd === 1 ? lining : cut; base[i * 3] = c.r; base[i * 3 + 1] = c.g; base[i * 3 + 2] = c.b; });
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }));
  const ghost = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: 0xc0675c, roughness: 0.5, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  const frame = (t, out) => { const T = curve.getTangentAt(t); return out.set(T.z, 0, -T.x).normalize(); };
  return { curve, mesh, ghost, geo, kind: Uint8Array.from(kind), rest: Float32Array.from(pos), base, R: prof, Ri: t => Math.max(0.004, prof(t) - wall), wall, y0, frame, pool: o.pool || 0 };
}
// A point on a chamber's cut face: t along its centre line, side +1 or -1, depth 0 at the outer edge and 1 at the lining.
const onWall = (g, t, side, depth, y, out) => { const c = g.curve.getPointAt(t), n = g.frame(t, new V3()), r = g.R(t) - g.wall * depth; return out.set(c.x + side * r * n.x, y, c.z + side * r * n.z); };
const tube = (pts, r, color, o = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), o.n || 40, r, 14, false),
  new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.55, transparent: !!o.op, opacity: o.op || 1, depthWrite: !o.op, emissive: o.em || 0, emissiveIntensity: 0, side: o.op ? THREE.DoubleSide : THREE.FrontSide }));

export default {
  id: 'afib-clots', group: 'Heart and blood vessels', title: 'The heart in atrial fibrillation', blurb: 'Hold a heart and watch a clot form in AFib.',
  create(k) {
    const heart = k.add(new THREE.Group()), atria = new THREE.Group(), vent = new THREE.Group(); heart.add(atria, vent);
    const s = { stage: 0, T: 0, q: 0, pool: 0, clot: 0, route: 0, thin: 0, started: false, saidStage: -1, beatName: null, tBeat0: 0, nextBeat: 0.1, lastBeat: -9,
      aScale: 1, vScale: 1, jit: 0, glow: 0, waves: 0, spread: 0, drawnHead: '' };
    // ---------- the chambers (math frame: x right, y away from the viewer, z up; the cut plane is y = 0) ----------
    const sinP = (t, p) => Math.pow(Math.max(0, Math.sin(PI * t)), p);
    const RA = organ([[-1.18, 0.56], [-0.7, 0.62], [-0.16, 0.56]], t => 0.44 * sinP(t, 0.55), 0.07, { lining: 0x5e1830, gap: t => t > 0.28 && t < 0.84 });
    const LA = organ([[-0.16, 0.6], [0.4, 0.64], [0.95, 0.58]], t => 0.4 * sinP(t, 0.55), 0.06, { pool: 0.45, y: 0.006, gap: t => t > 0.44 && t < 0.86 });
    const LAA = organ([[0.7, 0.86], [0.96, 1.1], [1.2, 1.22], [1.42, 1.16]], t => 0.17 * Math.sqrt(Math.max(0, 1 - t ** 4)) * (1 + 0.1 * Math.sin(t * 15)), 0.04, { pool: 0.8, y: -0.004 });
    const LV = organ([[0.42, 0.22], [0.5, -0.45], [0.72, -1.15], [0.78, -1.42]], t => 0.5 * sinP(0.5 + 0.5 * t, 0.6), 0.13);
    const RV = organ([[-0.47, 0.18], [-0.27, -0.5], [0.06, -1.1], [0.36, -1.3]], t => 0.42 * sinP(0.5 + 0.5 * t, 0.7), 0.05, { lining: 0x5e1830, y: -0.012 });
    const UPPER = [RA, LA, LAA], LOWER = [LV, RV];
    UPPER.forEach(g => atria.add(g.mesh, g.ghost)); LOWER.forEach(g => vent.add(g.mesh, g.ghost));
    // ---------- vessels ----------
    const aorta = tube([[0.15, 0, 0.12], [-0.1, 0, 0.55], [-0.12, 0, 1.2], [0, 0.05, 1.55], [0.3, 0.2, 1.7], [0.62, 0.35, 1.58], [0.8, 0.5, 1.2], [0.82, 0.55, 0.4], [0.8, 0.55, -0.6]], 0.13, 0xe6b4a4, { op: 0.42, n: 80 });
    const branches = [[[0.02, 0.07, 1.6], [-0.04, 0.06, 1.95]], [[0.25, 0.17, 1.7], [0.24, 0.15, 1.96]], [[0.48, 0.28, 1.68], [0.55, 0.27, 1.95]]].map(b => tube(b, 0.05, 0xe6b4a4, { op: 0.5, n: 8 }));
    const veins = [tube([[-0.62, 0.06, 1.95], [-0.63, 0.06, 1.4], [-0.64, 0.06, 0.95]], 0.13, 0x7f6696, { n: 12 }), tube([[-0.86, 0.48, 0.2], [-0.88, 0.48, -0.6], [-0.9, 0.48, -1.6]], 0.14, 0x7f6696, { n: 12 }),
      tube([[0.85, 0.18, 0.72], [1.25, 0.2, 0.78], [1.5, 0.22, 0.82]], 0.075, 0xc56a6c, { n: 12 }), tube([[0.85, 0.18, 0.45], [1.25, 0.2, 0.4], [1.5, 0.22, 0.36]], 0.075, 0xc56a6c, { n: 12 })];
    heart.add(aorta, ...branches, ...veins);
    // ---------- the wiring: the natural pacemaker, the AV node, and the paths down the walls of the lower chambers ----------
    const nodeMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0xffd84a, emissiveIntensity: 0.2, roughness: 0.4 });
    const SA = onWall(RA, 0.76, -1, 0.5, -0.03, new V3()), AVN = new V3(-0.2, -0.03, 0.2);
    const saMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), nodeMat); saMesh.scale.set(1.5, 0.6, 0.8); saMesh.position.copy(SA); atria.add(saMesh);
    const avMesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 10), nodeMat.clone()); avMesh.scale.set(1.4, 0.7, 1); avMesh.position.copy(AVN); heart.add(avMesh);
    const along = (g, t0, t1, side, n = 8) => { const out = []; for (let i = 0; i <= n; i++) out.push(onWall(g, t0 + (t1 - t0) * i / n, side, 0.5, -0.028, new V3()).toArray()); return out; };
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0xfff0a0, emissiveIntensity: 0, roughness: 0.4 });
    const wires = [[AVN.toArray(), [-0.1, -0.028, -0.02]].concat(along(LV, 0.18, 0.95, 1)).concat(along(LV, 0.97, 0.35, -1, 6)),
      [AVN.toArray(), [-0.1, -0.028, -0.02]].concat(along(RV, 0.15, 0.93, -1)).concat(along(RV, 0.95, 0.4, 1, 6))]
      .map(p => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a => new V3(...a))), 90, 0.016, 6, false), wireMat); vent.add(m); return m; });
    // ---------- the valves between the upper and lower chambers: two flaps each, open (hanging) or shut ----------
    const leafShape = new THREE.Shape(); leafShape.moveTo(-0.075, 0); leafShape.quadraticCurveTo(-0.07, -0.22, 0, -0.27); leafShape.quadraticCurveTo(0.07, -0.22, 0.075, 0); leafShape.lineTo(-0.075, 0);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.012, bevelEnabled: false, curveSegments: 8 }).rotateX(PI / 2), leafMat = new THREE.MeshStandardMaterial({ color: 0xf3e4cf, roughness: 0.5, side: THREE.DoubleSide });
    const leaves = [[0.33, 0.24, 1], [0.8, 0.26, -1], [-0.8, 0.2, 1], [-0.12, 0.2, -1]].map(([x, z, dir]) => { const p = new THREE.Group(); p.position.set(x, 0.1, z); const m = new THREE.Mesh(leafGeo, leafMat); m.position.x = dir * 0.075; p.add(m); p.userData.dir = dir; heart.add(p); return p; });
    // ---------- blood cells in the left upper chamber and its pouch ----------
    const R = rng(7), NC = 64, NLAA = 36, cellMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 10, 6), new THREE.MeshStandardMaterial({ color: 0xc8323c, roughness: 0.45 }), NC);
    cellMesh.frustumCulled = false; heart.add(cellMesh);
    const cells = []; for (let i = 0; i < NC; i++) cells.push({ laa: i < NLAA, t: 0.12 + R() * 0.62, a: 0.35 + R() * 2.4, rho: 0.25 + R() * 0.5, th: R() * 6.3, w: 0.7 + R() * 0.9,
      pt: 0.5 + R() * 0.42, pa: 0.4 + R() * 2.3, pr: R() * 0.75, f: R(), off: new V3((R() - 0.5) * 0.24, 0.05 + R() * 0.14, (R() - 0.5) * 0.22), rx: R() * 3, ry: R() * 3 });
    const flow = new THREE.CatmullRomCurve3([[0.85, 0.12, 0.62], [0.5, 0.1, 0.66], [0.4, 0.08, 0.38], [0.5, 0.1, 0.05], [0.55, 0.12, -0.35]].map(p => new V3(...p)));
    const TIP = LAA.curve.getPointAt(0.85).setY(0.06);
    // ---------- the clot, its outline under a blood thinner, and the way it can travel ----------
    const cg = new THREE.IcosahedronGeometry(0.1, 2), cp = cg.attributes.position, RN = rng(3);
    for (let i = 0; i < cp.count; i++) { const v = new V3().fromBufferAttribute(cp, i), m = 0.82 + 0.3 * Math.abs(Math.sin(v.x * 37 + v.y * 23) * Math.cos(v.z * 29)) + 0.06 * RN(); cp.setXYZ(i, v.x * m * 1.15, v.y * m * 0.8, v.z * m); }
    cg.computeVertexNormals();
    const CLOT_AT = LAA.curve.getPointAt(0.76).setY(0.05);
    const clot = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0x4a0c14, roughness: 0.85 })); clot.position.copy(CLOT_AT); heart.add(clot);
    const strands = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xf2d7c4, wireframe: true, transparent: true, opacity: 0.35 })); strands.scale.setScalar(1.02); clot.add(strands);
    const ghostClot = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: 0xfffdf8, wireframe: true, transparent: true, opacity: 0.8, depthWrite: false })); ghostClot.position.copy(CLOT_AT); heart.add(ghostClot);
    const traveller = new THREE.Mesh(cg, clot.material); traveller.scale.setScalar(0.55); heart.add(traveller);
    const route = new THREE.CatmullRomCurve3([CLOT_AT.clone(), LAA.curve.getPointAt(0.45).setY(0.06), LAA.curve.getPointAt(0.1).setY(0.08), new V3(0.45, 0.12, 0.6), new V3(0.55, 0.1, 0.25),
      new V3(0.6, 0.1, -0.4), new V3(0.38, 0.1, -0.62), new V3(0.2, 0.08, -0.15), new V3(0.12, 0.02, 0.15), new V3(-0.08, 0, 0.6), new V3(-0.1, 0, 1.25), new V3(0.05, 0.06, 1.58), new V3(0.25, 0.17, 1.72), new V3(0.24, 0.15, 1.95)]);
    const ND = 70, dotMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0, depthWrite: false }), dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.017, 8, 6), dotMat, ND);
    dots.frustumCulled = false; heart.add(dots);
    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 16).rotateX(PI / 2), dotMat); arrowHead.position.set(0.24, 0.15, 1.97); heart.add(arrowHead);
    const beatAt = new THREE.Object3D(); beatAt.position.set(0.3, 0, -0.3); heart.add(beatAt);
    // ---------- labels: two lines at most, light text with a dark edge, each with a thin line to what it names ----------
    const labels = [];
    function tag(lines, pos, anchor, show, o = {}) {
      const px = o.px || 40, c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '600 ' + px + 'px ' + SANS;
      const w = Math.ceil(Math.max(...lines.map(t => x.measureText(t).width))) + 24, h = lines.length * px * 1.22 + 16; c.width = w; c.height = h;
      x.font = '600 ' + px + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = px * 0.22; x.strokeStyle = 'rgba(10,12,16,0.95)'; x.fillStyle = o.color || '#f4f1ec';
      lines.forEach((t, i) => { const yy = 8 + px * 0.61 + i * px * 1.22; x.strokeText(t, w / 2, yy); x.fillText(t, w / 2, yy); });
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })), u = 0.0029 * (o.size || 1); sp.scale.set(w * u, h * u, 1); sp.position.copy(pos); sp.renderOrder = 5;
      (o.parent || heart).add(sp); let line = null;
      if (anchor) { const e = pos.clone(); e.x += (anchor.x < pos.x ? -1 : 1) * w * u * 0.5; if (Math.abs(anchor.x - pos.x) < w * u * 0.5) { e.x = pos.x; e.z += (anchor.z < pos.z ? -1 : 1) * h * u * 0.5; }
        line = k.segs([anchor.x, anchor.y, anchor.z, e.x, e.y, e.z], 0xf4f1ec, 0.7); heart.add(line); }
      const L = { sp, line, show: show || (() => 1) }; labels.push(L); return L;
    }
    const v = (x, y, z) => new V3(x, y, z), F = -0.35;
    tag(['natural pacemaker', '(SA node)'], v(-1.2, F, 1.5), SA);
    tag(['right upper chamber', '(right atrium)'], v(-1.55, F, 0.95), v(-0.85, 0.05, 0.62));
    tag(['AV node', '(signal slows here)'], v(-1.5, F, 0.1), AVN);
    tag(['right lower chamber', '(right ventricle)'], v(-1.5, F, -0.75), v(-0.5, 0.05, -0.5));
    tag(['left lower chamber', '(left ventricle)'], v(1.45, F, -0.6), v(0.62, 0.05, -0.55));
    tag(['left upper chamber', '(left atrium)'], v(0.55, F, 1.38), v(0.42, 0.05, 0.75));
    tag(['pouch (left atrial', 'appendage)'], v(1.4, F, 1.62), LAA.curve.getPointAt(0.55));
    tag(['main artery', '(aorta)'], v(-0.95, F, 1.8), v(-0.12, -0.13, 1.3));
    tag(['arteries to the', 'head and brain'], v(0.95, F, 2.08), v(0.5, 0.2, 1.9));
    tag(['veins from', 'the lungs'], v(1.55, F, 0.28), v(1.4, 0.2, 0.4));
    tag(['valve'], v(1.2, F, 0.05), v(0.72, 0.1, 0.08));
    tag(['pooled blood'], v(1.45, F, 1.0), LAA.curve.getPointAt(0.3).setY(0.05), () => s.pool);
    tag(['clot'], v(1.55, F, 0.7), CLOT_AT, () => s.clot * (1 - s.thin));
    tag(['clot less likely'], v(1.4, F, 0.7), CLOT_AT, () => s.thin, { color: '#bfe9f5' });
    tag(['a clot can travel this way'], v(-1.05, F, 2.22), null, () => Math.max(0, s.route - 0.5) * 2);
    // ---------- the stage rail, its stops, and the dial that turns the heart ----------
    const dv = new V3(), dialRing = k.add(new THREE.Mesh(new THREE.TorusGeometry(DR, 0.012, 8, 48), new THREE.MeshBasicMaterial({ color: 0x9aa3b2 }))); dialRing.position.copy(DIAL);
    const dial = k.handle(DIAL.clone().add(new V3(0, -DR, 0)), C.teal, { radius: 0.12, constrain: p => { const d = dv.copy(p).sub(DIAL); d.z = 0; if (d.lengthSq() < 1e-8) d.set(0, -1, 0); return p.copy(DIAL).addScaledVector(d.normalize(), DR); } });
    tag(['turn the heart'], DIAL.clone().add(new V3(0, 0, 0.25)), null, null, { parent: k.math, size: 0.85, color: '#9fdcec' });
    const rail = k.rail(RA0, RA1), stops = STAGES.map((st, n) => { const b = k.ball(0xffffff, 0.04); b.position.copy(stopAt(n)); tag([st.rail], stopAt(n).add(new V3(0, 0, -0.24)), null, null, { parent: k.math, size: 0.85, px: 36 }); return b; });
    const railH = k.handle(stopAt(0), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: h => { const n = nearestStage(h.p); h.p.copy(stopAt(n)); setStage(n); if (n !== s.saidStage) talk(); } });
    // ---------- the colours of the walls, painted every frame: the signal's glow and the darkening of pooled blood ----------
    const YEL = col(0xffe27a), POOL = col(0x3a0a10);
    const distFrom = (g, p, out) => { for (let i = 0; i < g.rest.length / 3; i++) out[i] = Math.hypot(g.rest[i * 3] - p.x, g.rest[i * 3 + 1] - p.y, g.rest[i * 3 + 2] - p.z); return out; };
    UPPER.forEach(g => { g.dSA = distFrom(g, SA, new Float32Array(g.rest.length / 3)); }); LOWER.forEach(g => { g.dAV = distFrom(g, AVN, new Float32Array(g.rest.length / 3)); });
    // places a chaotic wave can start: points of the upper chamber walls, many of them where the veins from the lungs join
    const spots = []; UPPER.forEach(g => { for (let i = 0; i < g.rest.length / 3; i += 3) if (g.kind[i] !== 1) { const x = g.rest[i * 3], z = g.rest[i * 3 + 2]; spots.push([g.rest[i * 3], g.rest[i * 3 + 1], z]); if (g === LA && x > 0.65 && z > 0.35 && z < 0.9) spots.push([x, g.rest[i * 3 + 1], z], [x, g.rest[i * 3 + 1], z]); } });
    const WN = 14, waves = []; for (let i = 0; i < WN; i++) waves.push({ x: 0, y: 0, z: 0, t0: -9, dur: 1, r: 0 });
    let waveR = rng(5), spawnAt = 0, visInt = afIntervals(), beatCue = null;
    function paint(g, glow, poolW) {
      const c = g.geo.attributes.color.array, b = g.base, p = g.rest, n = p.length / 3;
      for (let i = 0; i < n; i++) { const i3 = i * 3; let r = b[i3], gg = b[i3 + 1], bb = b[i3 + 2];
        if (poolW > 0 && g.kind[i] === 1) { r += (POOL.r - r) * poolW; gg += (POOL.g - gg) * poolW; bb += (POOL.b - bb) * poolW; }
        const w = glow(i, p[i3], p[i3 + 1], p[i3 + 2]); if (w > 0.003) { const m = Math.min(1, w) * 0.9; r += (YEL.r - r) * m; gg += (YEL.g - gg) * m; bb += (YEL.b - bb) * m; if (w > s.glow) s.glow = w; }
        c[i3] = r; c[i3 + 1] = gg; c[i3 + 2] = bb; }
      g.geo.attributes.color.needsUpdate = true;
    }
    // ---------- sound: the voice for each stage and a heartbeat at the heart ----------
    function restartBeat() { s.tBeat0 = s.T; s.nextBeat = s.T + 0.1; s.lastBeat = -9; visInt = afIntervals(); spawnAt = s.T; }
    function ensureCue() {
      const af = STAGES[s.stage].af, want = af ? 'heartbeat-irregular' : 'heartbeat-regular'; if (s.beatName === want) return;
      if (beatCue) beatCue.stop(); restartBeat(); s.beatName = want; beatCue = cue(want, heartbeat(af ? afIntervals() : NORMAL_BEAT), { at: beatAt, gain: 0.3 });
    }
    function talk() { s.started = true; say(clip(s.stage + 1)); s.saidStage = s.stage; ensureCue(); }
    function setStage(n) { if (n === s.stage) return; const wasAF = STAGES[s.stage].af; s.stage = n; if (STAGES[n].af !== wasAF) restartBeat(); if (s.beatName) ensureCue(); k.dirty(); }
    const tmp = new V3(), nrm = new V3(), m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), sc = new V3(), eul = new THREE.Euler();
    let routeT = 0;
    return {
      hint: 'Slide the yellow ball to move through the stages. Turn the blue ball to see the heart from behind.',
      buttons: [{ label: () => 'Hear it again', act: () => talk() }, { label: () => 'Next stage', act: () => { setStage((s.stage + 1) % N); railH.p.copy(stopAt(s.stage)); talk(); } }],
      s, heart, atria, vent, clot, ghostClot, traveller, dots, railH, dial, cells,
      update(dt) {
        tick(); s.T += dt; const T = s.T, st = STAGES[s.stage];
        if (!s.started && dial.held) talk();
        if (railH.held) { s.started = true; setStage(nearestStage(railH.p)); }
        heart.rotation.z = Math.atan2(dial.p.y - DIAL.y, dial.p.x - DIAL.x) + PI / 2;
        stops.forEach((b, n) => b.material.color.set(n === s.stage ? st.color : '#ffffff'));
        const d = dt * 1.6; s.q = toward(s.q, st.af ? 1 : 0, 2 * d); s.pool = toward(s.pool, st.pool, d); s.clot = toward(s.clot, st.clot, d); s.route = toward(s.route, st.route, 2 * d); s.thin = toward(s.thin, st.thin, 2 * d);
        // the beat: in normal rhythm one wave from the pacemaker, then one through the lower chambers; in AFib many small
        // waves in the upper chambers and a squeeze of the lower chambers at uneven times
        let cA = 0, cV = 0, his = 0, av = 0, Ra = -9, Rv = -9; s.glow = 0; s.waves = 0;
        if (!st.af) {
          const ph = (((T - s.tBeat0 - 0.1) / NORMAL_BEAT + 0.45) % 1 + 1) % 1;
          if (ph < 0.3) Ra = 0.05 + 2.3 * ph / 0.28; cA = bump(ph, 0.1, 0.4); av = bump(ph, 0.24, 0.48);
          if (ph > 0.42 && ph < 0.64) { his = 1; Rv = 0.05 + 2.4 * (ph - 0.42) / 0.2; } cV = bump(ph, 0.45, 0.9);
        } else {
          if (T >= s.nextBeat) { s.lastBeat = s.nextBeat; s.nextBeat += visInt(); }
          const b = T - s.lastBeat; if (b < 0.22) { his = 1; Rv = 0.05 + 2.4 * b / 0.2; } cV = 0.85 * bump(b, 0, 0.45); av = 0.4 + 0.3 * Math.abs(Math.sin(T * 31));
          while (spawnAt <= T) { const w = waves[Math.floor(waveR() * WN)], p = spots[Math.floor(waveR() * spots.length)]; w.x = p[0]; w.y = p[1]; w.z = p[2]; w.t0 = spawnAt; w.dur = 0.2 + waveR() * 0.22; w.r = 0.14 + waveR() * 0.22; spawnAt += 0.035 + waveR() * 0.04; }
          waves.forEach(w => { if (T - w.t0 >= 0 && T - w.t0 < w.dur) s.waves++; });
        }
        const ring = (dd, Rr, wdt) => { const e = (dd - Rr) / wdt; return Math.exp(-e * e); };
        UPPER.forEach(g => paint(g, st.af
          ? (i, x, y, z) => { let sum = 0; for (const w of waves) { const a = (T - w.t0) / w.dur; if (a < 0 || a >= 1) continue; const dd = Math.hypot(x - w.x, y - w.y, z - w.z); if (dd > w.r + 0.2) continue; sum += Math.pow(1 - a, 0.6) * ring(dd, 0.03 + w.r * a, 0.035); } return sum * s.q * (g.kind[i] === 1 ? 0.75 - 0.45 * s.pool * g.pool / 0.8 : 1); }
          : (i) => Ra < -1 ? 0 : ring(g.dSA[i], Ra, 0.15), g.pool * s.pool));
        LOWER.forEach(g => paint(g, (i) => Rv < -1 ? 0 : ring(g.dAV[i], Rv, 0.13), 0));
        wireMat.emissiveIntensity = 1.6 * his; avMesh.material.emissiveIntensity = 0.2 + 1.4 * av; nodeMat.emissiveIntensity = st.af ? 0.2 : 0.2 + 1.4 * (Ra > -1 && Ra < 0.6 ? 1 : 0);
        // the upper chambers squeeze, or quiver; the lower chambers squeeze
        const jx = 0.014 * s.q * Math.sin(T * 53), jz = 0.014 * s.q * Math.sin(T * 47 + 1), sa = 1 - 0.05 * cA + 0.008 * s.q * Math.sin(T * 61);
        atria.scale.setScalar(sa); atria.position.set(-0.1 * (1 - sa) + jx, 0, 0.6 * (1 - sa) + jz); s.aScale = sa; s.jit = Math.hypot(jx, jz);
        const sv = 1 - 0.06 * cV; vent.scale.setScalar(sv); vent.position.set(0.2 * (1 - sv), 0, -0.4 * (1 - sv)); s.vScale = sv;
        const shut = clamp01(cV * 3); leaves.forEach(p => { p.rotation.y = p.userData.dir * -1.15 * shut; });
        // blood cells: in the pouch they turn on small loops and are pushed out with each squeeze; when blood pools they slow and gather at the tip
        const speed = 1 - 0.9 * s.pool, gather = 0.85 * s.pool; let spread = 0;
        cells.forEach((c, i) => {
          c.th += dt * c.w * 1.6 * speed;
          if (c.laa) {
            const t = Math.max(0.06, c.t + 0.08 * Math.sin(c.th) - 0.1 * cA), a = c.a + 0.5 * Math.cos(c.th * 0.7), r = c.rho * LAA.Ri(t);
            LAA.curve.getPointAt(t, tmp); LAA.frame(t, nrm); const x0 = tmp.x + r * Math.cos(a) * nrm.x, y0 = r * Math.sin(a), z0 = tmp.z + r * Math.cos(a) * nrm.z;
            LAA.curve.getPointAt(c.pt, tmp); LAA.frame(c.pt, nrm); const pr = c.pr * LAA.Ri(c.pt);
            tmp.set(x0 + (tmp.x + pr * Math.cos(c.pa) * nrm.x - x0) * gather, y0 + (pr * Math.sin(c.pa) - y0) * gather, z0 + (tmp.z + pr * Math.cos(c.pa) * nrm.z - z0) * gather);
            spread += tmp.distanceTo(TIP) / NLAA;
          } else { c.f = (c.f + dt * 0.22 * speed * (1 + 2 * cV)) % 1; flow.getPointAt(c.f, tmp).add(c.off); }
          tmp.x += 0.01 * s.q * Math.sin(T * 41 + c.rx); tmp.z += 0.01 * s.q * Math.cos(T * 37 + c.ry);
          eul.set(c.rx + c.th, c.ry, 0); qt.setFromEuler(eul); sc.set(1, 1, 0.45); m4.compose(tmp, qt, sc); cellMesh.setMatrixAt(i, m4);
        });
        cellMesh.instanceMatrix.needsUpdate = true; s.spread = spread;
        // the clot, its outline, and the clot that travels
        clot.scale.setScalar(Math.max(0.001, s.clot)); clot.visible = s.clot > 0.01 && s.thin < 0.5; ghostClot.visible = s.thin > 0.01; ghostClot.material.opacity = 0.8 * s.thin;
        if (s.route > 0.5 && s.thin < 0.5) { routeT = (routeT + dt / 5) % 1; route.getPointAt(routeT, traveller.position); traveller.visible = true; } else { routeT = 0; traveller.visible = false; traveller.position.copy(CLOT_AT); }
        dotMat.opacity = s.route; dots.visible = arrowHead.visible = s.route > 0.01;
        if (dots.visible) { for (let i = 0; i < ND; i++) { route.getPointAt(((i + (s.thin > 0.5 ? 0 : T * 1.2)) / ND) % 1, tmp); m4.makeTranslation(tmp.x, tmp.y, tmp.z); dots.setMatrixAt(i, m4); } dots.instanceMatrix.needsUpdate = true; }
        labels.forEach(L => { const o = Math.max(0, Math.min(1, L.show())); L.sp.material.opacity = o; L.sp.visible = o > 0.01; if (L.line) { L.line.material.opacity = 0.7 * o; L.line.material.transparent = true; L.line.visible = o > 0.01; } });
        k.dirty();
      },
      draw(x, W) {
        const st = STAGES[s.stage];
        x.font = '600 32px ' + SANS; x.fillStyle = st.color; let y = wrapText(x, st.head, 44, 128, W - 88, 40);
        for (let n = 0; n < N; n++) { x.beginPath(); x.arc(54 + n * 34, y - 12, 9, 0, 7); if (n === s.stage) { x.fillStyle = st.color; x.fill(); } else { x.strokeStyle = '#5c6472'; x.lineWidth = 2.5; x.stroke(); } }
        y += 30; x.font = '26px ' + SANS; x.fillStyle = '#e1e4ea';
        for (const t of st.steps) y = wrapText(x, t, 44, y, W - 88, 33) + 7;
        x.font = 'italic 24px ' + SANS; x.fillStyle = '#9aa3b2'; if (y < 560) wrapText(x, st.see, 44, y + 6, W - 88, 31);
        x.font = '21px ' + SANS; x.fillStyle = '#8d95a3'; x.fillText('Educational use only. Not medical advice.', 44, 612);
        s.drawnHead = st.head;
      },
      reset() {
        stopVoice(); s.stage = 0; s.q = s.pool = s.clot = s.route = s.thin = 0; s.saidStage = -1; restartBeat(); if (s.beatName) ensureCue();
        railH.p.copy(stopAt(0)); dial.p.copy(DIAL).add(new V3(0, -DR, 0)); heart.rotation.z = 0; routeT = 0; k.dirty();
      },
      test(T) {
        const o = {}, log = window.__sound.log, lastSay = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return null; };
        const lastCue = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'cue') return log[i].id; return null; }, said = n => lastSay() === 'afib-clots/s' + n + '.mp3';
        const watch = (n, f) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { T.step(); const v = f(); lo = Math.min(lo, v); hi = Math.max(hi, v); } return [lo, hi]; };
        const go = n => { T.dragTo(railH, stopAt(n).add(new V3(0.05, 0.2, 0.1))); T.step(2); };
        T.step(2); o.starts_normal = s.stage === 0 && s.drawnHead === STAGES[0].head && s.pool === 0 && !clot.visible && !traveller.visible;
        // normal rhythm: over one beat the upper chambers squeeze and glow, then the lower chambers squeeze; nothing quivers
        let gl = 0, vMin = 1, jMax = 0; const [aLo] = watch(62, () => { gl = Math.max(gl, s.glow); vMin = Math.min(vMin, s.vScale); jMax = Math.max(jMax, s.jit + s.waves); return s.aScale; });
        o.normal_beat = aLo < 0.965 && vMin < 0.96 && gl > 0.8 && jMax === 0;
        // the rail reaches every stop, and each stop asks for its own clip and shows its own heading
        go(1); const [, j] = watch(40, () => s.jit);
        o.afib_quivers = s.stage === 1 && said(2) && s.drawnHead === STAGES[1].head && j > 0.005 && s.waves > 3 && s.pool === 0 && lastCue() === 'heartbeat-irregular';
        const before = s.spread; go(2); T.step(40);
        o.blood_pools = s.stage === 2 && said(3) && s.drawnHead === STAGES[2].head && T.near(s.pool, 1) && s.spread < before - 0.05 && s.clot === 0 && !clot.visible;
        go(3); T.step(40); o.clot_forms = s.stage === 3 && said(4) && s.drawnHead === STAGES[3].head && clot.visible && T.near(clot.scale.x, 1) && !traveller.visible && !dots.visible;
        go(4); T.step(30); const p0 = traveller.position.clone(); T.step(20);
        o.clot_travels = s.stage === 4 && said(5) && s.drawnHead === STAGES[4].head && traveller.visible && traveller.position.distanceTo(p0) > 0.1 && T.near(dots.material.opacity, 1);
        go(5); T.step(40); o.blood_thinner = s.stage === 5 && said(6) && s.drawnHead === STAGES[5].head && !clot.visible && ghostClot.visible && !traveller.visible && T.near(dots.material.opacity, 0.3) && s.q === 1 && s.pool === 1;
        // a drop between two stops snaps to the nearer one
        T.dragTo(railH, stopAt(2).lerp(stopAt(3), 0.3)); T.step(); o.snaps = s.stage === 2 && railH.p.distanceTo(stopAt(2)) < 1e-6;
        const n0 = log.length; T.press(0); o.hear_again = said(3) && log.length > n0 && log.slice(n0).filter(e => e.kind === 'say').length === 1;
        T.press(1); o.next_stage = s.stage === 3 && said(4) && railH.p.distanceTo(stopAt(3)) < 1e-6;
        // the blue ball turns the heart a quarter turn and stays on its ring
        T.dragTo(dial, DIAL.clone().add(new V3(DR, 0, 0.3))); T.step(); o.dial_turns = T.near(heart.rotation.z, PI / 2, 1e-3) && T.near(dial.p.distanceTo(DIAL), DR) && T.near(dial.p.z, DIAL.z);
        this.reset(); T.step(2); o.reset_first_stage = s.stage === 0 && railH.p.distanceTo(stopAt(0)) < 1e-6 && heart.rotation.z === 0 && s.drawnHead === STAGES[0].head && !clot.visible && lastCue() === 'heartbeat-regular';
        return o;
      },
    };
  },
};
