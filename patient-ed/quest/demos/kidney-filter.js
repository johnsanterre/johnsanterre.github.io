// How the kidney filters blood. The patient holds a kidney that opens along its length, then slides the yellow ball
// along the rail to move into one of its filtering units: blood enters a cluster of tiny vessels in a cup, water and
// small wastes cross into the tubule, a vessel beside the tubule takes most of it back, and the rest becomes urine.
// The later stops damage the filter (protein leaks through) and then lose it (nothing passes), and the last one
// returns to the kidney. Stages, wording and facts follow patient-ed/kidney-filter/ (its steps and SOURCES.md).
import { THREE, SANS, rng, wrapText } from '../kit.js';
import { say, cue, tick, stopAll } from '../sound.js';

const V3 = THREE.Vector3;
const CLIP = i => new URL('../audio/kidney-filter/s' + (i + 1) + '.mp3', import.meta.url);
const HEALTHY = 'Healthy filter', DAMAGED = 'Damaged filter', LOST = 'Filters lost';
// view: k = the kidney, n = one nephron. rules: the filter the particles meet. cross: filtering is shown.
// reveal: how many of the nephron's labels are up. arrows: "taken back" arrows. duct, prot: highlights.
const st0 = { view: 'n', rules: 'healthy', cross: true, reveal: 4, arrows: true, duct: false, prot: false };
export const STAGES = [
  { ...st0, kase: HEALTHY, name: 'The kidney, cut open', view: 'k', reveal: 0, arrows: false,
    text: 'Each kidney has about a million filtering units called nephrons. Each dot in the outer layer stands for many filters; all of them are working.' },
  { ...st0, kase: HEALTHY, name: 'Blood flows into the filter', cross: false, reveal: 1, arrows: false,
    text: 'This is one of them, greatly enlarged. Blood flows in and enters the filter, the glomerulus: a cluster of tiny blood vessels inside a cup.' },
  { ...st0, kase: HEALTHY, name: 'What passes the filter', reveal: 2, arrows: false,
    text: 'Its thin walls let water, wastes and other small molecules pass into the tubule. Blood cells and proteins stay in the blood.' },
  { ...st0, kase: HEALTHY, name: 'Taken back into the blood', reveal: 3,
    text: 'A blood vessel runs beside the tubule. It takes back almost all of the water, with the minerals and nutrients the body needs.' },
  { ...st0, kase: HEALTHY, name: 'What is left becomes urine', duct: true,
    text: 'The fluid and wastes left in the tubule become urine. Each day the kidneys filter about 150 quarts of blood. Only 1 to 2 quarts become urine.' },
  { ...st0, kase: DAMAGED, name: 'What damages the filters', rules: 'damaged',
    text: 'The most common causes of kidney disease in adults are diabetes and high blood pressure. High blood sugar can damage the kidneys’ filters. High blood pressure can damage the blood vessels and other parts of the filtering system.' },
  { ...st0, kase: DAMAGED, name: 'Protein leaks through', rules: 'damaged', prot: true,
    text: 'A healthy kidney does not let albumin, a protein the body needs, pass into the urine. When the filters are damaged, some albumin can leak through. Kidney disease often develops slowly. Most people in its early stages have no symptoms.' },
  { ...st0, kase: LOST, name: 'A filter that no longer filters', rules: 'lost', arrows: false,
    text: 'Most kidney diseases attack the nephrons, and the damaged ones lose their power to filter. Drawn here: a nephron that no longer filters. Nothing passes into its tubule, so the blood leaves with its waste.' },
  { ...st0, kase: LOST, name: 'Waste builds up', view: 'k', rules: 'lost', reveal: 0, arrows: false,
    text: 'When the kidneys cannot filter blood the way they should, waste and extra fluid can build up in the body. Advanced, long-lasting kidney disease usually cannot be reversed. In some people it leads to kidney failure, when the kidneys no longer do a good job filtering waste and extra fluid from the blood.' },
];
const NS = STAGES.length;
// The five kinds of particle, and what each filter does with them: [share that passes the filter, share of those taken back].
const TYPES = ['blood cells', 'protein (albumin)', 'water', 'minerals and nutrients', 'waste'];
const TCOL = [0xc73a35, 0x7a6cf0, 0x7cc4ee, 0x3f9e5c, 0xe0a040], WEIGHT = [4, 2, 4, 2, 2];
export const RULES = {
  healthy: [[0, 0], [0, 0], [0.6, 0.92], [0.6, 0.85], [0.85, 0]],
  damaged: [[0, 0], [0.35, 0], [0.6, 0.92], [0.6, 0.85], [0.8, 0]],
  lost: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],
};
const KEY = {
  healthy: ['stay in the blood', 'stays in the blood', 'passes; almost all taken back', 'pass; most taken back', 'passes; leaves in the urine'],
  damaged: ['stay in the blood', 'some leaks into the urine', 'passes; almost all taken back', 'pass; most taken back', 'passes; leaves in the urine'],
  lost: ['stay in the blood', 'stays in the blood', 'does not pass this filter', 'do not pass this filter', 'stays in the blood'],
};
const DUCT_MIX = { healthy: [4, 4, 2], damaged: [4, 2, 1, 4], lost: [4, 2] };   // urine arriving from other nephrons
const CASECOL = { [HEALTHY]: '#f08a7e', [DAMAGED]: '#aaa0f4', [LOST]: '#b9aca6' };
const css6 = n => '#' + n.toString(16).padStart(6, '0');

// A bean: the unit sphere pressed into a kidney's shape, with the notch (hilum) on the +x side.
function bean(v) {
  const x = v.x, y = v.y, z = v.z, notch = 0.36 * Math.max(0, x) ** 2 * Math.exp(-z * z / 0.16);
  return v.set(0.78 * x + 0.1 * z * z - notch, 0.42 * y * (1 - 0.2 * z * z), 1.2 * z);
}
// Several indexed geometries joined into one, so a bundle of tubes is one mesh.
function merge(geos) {
  let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni); let vo = 0, io = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); const gi = g.index.array; for (let i = 0; i < gi.length; i++) idx[io + i] = gi[i] + vo; vo += g.attributes.position.count; io += gi.length; g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setIndex(new THREE.BufferAttribute(idx, 1)); return m;
}
const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new V3(...p)), false, 'centripetal');
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// The sound of filtered fluid trickling, heard at the filter while fluid passes it: soft filtered noise that swells slowly.
function trickle() {
  return (c, out) => {
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0), r = rng(5); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = n; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2.2;
    const g = c.createGain(); g.gain.value = 0.5; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.55; lg.gain.value = 0.3;
    lfo.connect(lg); lg.connect(g.gain); src.connect(f); f.connect(g); g.connect(out); src.start(); lfo.start();
    return { stop() { src.stop(); lfo.stop(); g.disconnect(); } };
  };
}

export default {
  id: 'kidney-filter', group: 'Kidneys', title: 'How the kidney filters blood',
  blurb: 'Hold a kidney, then follow blood through one filter.',
  create(k) {
    const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.6, metalness: 0, transparent: o.op !== undefined, opacity: o.op ?? 1, depthWrite: o.op === undefined, side: o.side || THREE.FrontSide, emissive: o.em || 0x000000, emissiveIntensity: o.em ? 0.5 : 0 });
    const mesh = (geo, m, parent) => { const x = new THREE.Mesh(geo, m); parent.add(x); return x; };
    const tube = (pts, r, m, parent, seg = 64) => mesh(new THREE.TubeGeometry(pts.getPointAt ? pts : curve(pts), seg, r, 10), m, parent);
    const label = (text, color, parent, x, y, z, size = 0.85) => {
      const px = 46, wide = Math.max(1, (text.length * px * 0.5 + 40) / 256), s = k.label(text, color, { upright: true, px, wide, size });
      s.position.set(x, y, z); parent.add(s); return s;
    };
    const LIGHT = '#f2ede6', WARN = '#ff9a86';

    // ---------- the kidney: back half with its cut face, and a front half that swings open ----------
    const KPOS = new V3(0.15, 0.1, 0.12), kidney = k.add(new THREE.Group()); kidney.position.copy(KPOS);
    const half = front => { const g = new THREE.SphereGeometry(1, 64, 22, 0, Math.PI * 2, front ? Math.PI / 2 : 0, Math.PI / 2), p = g.attributes.position, v = new V3();
      for (let i = 0; i < p.count; i++) { bean(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
    const skin = mat(0x9b4a3c, { rough: 0.42, side: THREE.DoubleSide });
    mesh(half(false), skin, kidney);
    const OUT = []; for (let i = 0; i < 720; i++) { const a = 2 * Math.PI * i / 720, v = bean(new V3(Math.cos(a), 0, Math.sin(a))); OUT.push(new THREE.Vector2(v.x, v.z)); }
    const KC = OUT.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(OUT.length), O = new THREE.Vector2(0.2, 0);
    const ring = s => OUT.map(p => p.clone().sub(KC).multiplyScalar(s).add(KC)), INNER = ring(0.8);
    const dir = a => new THREE.Vector2(Math.cos(a), Math.sin(a));
    const hit = a => { const d = dir(a); let best = null, bd = -2; for (const p of INNER) { const q = p.clone().sub(O), L = q.length(); if (L < 0.2) continue; const c = q.dot(d) / L; if (c > bd) { bd = c; best = p; } } return best; };
    const flat = (shapes, y, m, parent, depth) => { const g = depth ? new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false }) : new THREE.ShapeGeometry(shapes); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return mesh(g, m, parent); };
    const face = new THREE.Group(); kidney.add(face);
    const side2 = THREE.DoubleSide;
    flat(new THREE.Shape(OUT), -0.004, mat(0xb2574a, { side: side2, rough: 0.7 }), face);                       // the outer layer (cortex)
    const sinus = []; for (let i = 0; i < 24; i++) { const a = 2 * Math.PI * i / 24, r = Math.cos(a) > 0.6 ? 0.2 : 0.27; sinus.push(O.clone().add(dir(a).multiplyScalar(r))); }
    flat(new THREE.Shape(sinus), -0.007, mat(0xe9cf8e, { side: side2, rough: 0.8 }), face);                     // fat around the funnel
    const DEG = Math.PI / 180, CENT = [78, 107, 136, 165, 195, 224, 253, 282].map(a => a * DEG), pyr = [], tips = [];
    for (const c of CENT) {
      const base = []; for (let a = c - 12.5 * DEG; a <= c + 12.5 * DEG + 1e-6; a += 2.5 * DEG) base.push(hit(a));
      const tip = O.clone().add(dir(c).multiplyScalar(0.34)), far = O.clone().add(dir(c).multiplyScalar(0.56)), b0 = base[0], b1 = base[base.length - 1];
      const sh = new THREE.Shape(); sh.moveTo(b0.x, b0.y); base.slice(1).forEach(p => sh.lineTo(p.x, p.y));
      const m1 = b1.clone().add(tip).multiplyScalar(0.4).add(far.clone().multiplyScalar(0.2)), m0 = b0.clone().add(tip).multiplyScalar(0.4).add(far.clone().multiplyScalar(0.2));
      sh.quadraticCurveTo(m1.x, m1.y, tip.x, tip.y); sh.quadraticCurveTo(m0.x, m0.y, b0.x, b0.y); pyr.push(sh); tips.push(tip);
    }
    flat(pyr, -0.008, mat(0x6e2629, { side: side2, rough: 0.75 }), face, 0.03);                                 // the inner layer's pyramids (medulla)
    const pelvis = new THREE.Shape([[0.06, 0.1], [0.24, 0.13], [0.47, 0.03], [0.47, -0.12], [0.24, -0.16], [0.06, -0.1], [0.02, 0]].map(p => new THREE.Vector2(...p)));
    flat(pelvis, -0.01, mat(0xf0e2cc, { side: side2, rough: 0.8 }), face, 0.035);                               // the funnel (pelvis)
    mesh(merge(tips.map(t => new THREE.TubeGeometry(curve([[t.x, -0.03, t.y], [(t.x + O.x) / 2, -0.035, (t.y + O.y) / 2], [O.x + 0.05, -0.035, O.y]]), 12, 0.042, 8))), mat(0xe6d2b8, { rough: 0.8 }), face);   // cups at the pyramid tips
    const front = new THREE.Group(); front.position.set(-0.8, 0, 0); kidney.add(front);
    const fm = mesh(half(true), skin, front); fm.position.x = 0.8;
    const face2 = face.clone(); face2.scale.y = -1; face2.position.x = 0.8; front.add(face2);                   // the front half shows the same cut face
    tube([[0.3, 0.05, 0.1], [0.58, 0.08, 0.17], [0.98, 0.1, 0.27], [1.5, 0.12, 0.38]], 0.065, mat(0xb23a33, { rough: 0.45 }), kidney, 24);    // artery: blood in
    tube([[0.3, 0.1, -0.02], [0.58, 0.12, -0.02], [0.98, 0.14, 0.0], [1.5, 0.16, 0.04]], 0.085, mat(0x5d4c86, { rough: 0.45 }), kidney, 24);  // vein: blood out
    tube([[0.42, 0.04, -0.1], [0.6, 0.05, -0.38], [0.64, 0.05, -0.9], [0.72, 0.05, -1.45], [0.78, 0.05, -1.95]], 0.06, mat(0xd9be8f, { rough: 0.6 }), kidney, 40);   // ureter, to the bladder
    // the filters: dots in the outer layer, each standing for many
    const DOTP = [], R0 = rng(9);
    for (const [s, n] of [[0.91, 48], [0.85, 42]]) {
      const pts = ring(s), L = [0]; for (let i = 1; i <= pts.length; i++) L.push(L[i - 1] + pts[i % pts.length].distanceTo(pts[i - 1]));
      for (let j = 0; j < n; j++) { const want = L[L.length - 1] * (j + (s < 0.9 ? 0.5 : 0)) / n; let i = 0; while (L[i + 1] < want) i++; const p = pts[i];
        if (p.x > KC.x + 0.22 && Math.abs(p.y) < 0.42) continue; DOTP.push({ p: new V3(p.x, -0.02, p.y), r: R0() }); }
    }
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 10, 8), mat(0xffffff, { rough: 0.5 }), DOTP.length); face.add(dots);
    const M4 = new THREE.Matrix4(), col = new THREE.Color();
    DOTP.forEach((d, i) => dots.setMatrixAt(i, M4.makeTranslation(d.p.x, d.p.y, d.p.z)));
    let greyDots = 0;
    const paintDots = rules => { greyDots = 0; DOTP.forEach((d, i) => { let c = 0xe0473e;
      if (rules === 'damaged' && d.r < 0.4) c = 0x7a6cf0; if (rules === 'lost' && d.r < 0.55) { c = 0xb3a6a0; greyDots++; } else if (rules === 'lost' && d.r < 0.7) c = 0x7a6cf0;
      dots.setColorAt(i, col.setHex(c)); }); dots.instanceColor.needsUpdate = true; };
    const PIV = DOTP.reduce((b, d) => d.p.distanceTo(new V3(-0.35, 0, 0.95)) < b.distanceTo(new V3(-0.35, 0, 0.95)) ? d.p : b, DOTP[0].p);
    const klabs = [label('outer layer (cortex)', LIGHT, kidney, -0.1, -0.35, 1.42), label('inner layer (medulla)', LIGHT, kidney, -0.1, -0.35, -1.38),
      label('blood in', LIGHT, kidney, 1.45, -0.1, 0.6), label('blood out', LIGHT, kidney, 1.45, -0.1, -0.22)];
    const kLost = label('grey dots: filters lost', WARN, kidney, -0.1, -0.35, -1.6);

    // ---------- one nephron, greatly enlarged ----------
    const neph = k.add(new THREE.Group());
    const G = new V3(-1.0, -0.1, 0.92), RC = 0.62, NP = new V3(-0.55, 0, 0.835).normalize(), P0 = G.clone().addScaledVector(NP, RC);
    const AFF = curve([[-1.95, -0.35, 2.05], [-1.78, -0.2, 1.82], [-1.55, -0.08, 1.58], P0]);
    // the cluster of tiny vessels: hairpin loops from the pole, in a healthy (and damaged) and a lost version
    const e1 = NP.clone().negate(), e2 = new V3(0, 1, 0), e3 = e1.clone().cross(e2), R1 = rng(17), LOOPS = { healthy: [], lost: [] }, APEX = [];
    for (let j = 0; j < 8; j++) {
      const al = 0.35 + 0.95 * R1(), be = j * Math.PI / 4 + (R1() - 0.5) * 0.5;
      const d = e1.clone().multiplyScalar(Math.cos(al)).addScaledVector(e2, Math.cos(be) * Math.sin(al)).addScaledVector(e3, Math.sin(be) * Math.sin(al));
      const A = G.clone().addScaledVector(d, 0.6 * RC), ax = A.clone().sub(P0), w = ax.clone().cross(new V3(R1() - 0.5, R1() - 0.5, R1() - 0.5)).normalize(), bend = new V3(R1() - 0.5, R1() - 0.5, R1() - 0.5).multiplyScalar(0.12);
      const at = (t, s) => P0.clone().addScaledVector(ax, t).addScaledVector(w, s).add(bend.clone().multiplyScalar(Math.sin(Math.PI * t)));
      const pts = [P0.clone(), at(0.35, 0.09), at(0.72, 0.11), A.clone().addScaledVector(d, 0.14 * RC), at(0.72, -0.11), at(0.35, -0.07), P0.clone().add(new V3(0.001, 0, 0))];
      LOOPS.healthy.push(curve(pts)); LOOPS.lost.push(curve(pts.map(p => p.clone().sub(P0).multiplyScalar(0.62).add(P0)))); APEX.push(d);
    }
    const tuftMesh = (loops, r, color, bed, bedR) => { const g = new THREE.Group(); neph.add(g); mesh(merge(loops.map(c => new THREE.TubeGeometry(c, 48, r, 8))), mat(color, { rough: 0.45 }), g);
      const b = mesh(new THREE.SphereGeometry(bedR, 20, 14), mat(bed, { rough: 0.8 }), g); b.position.copy(G).lerp(P0, 0.3); return g; };
    const TUFT = { healthy: tuftMesh(LOOPS.healthy, 0.05, 0xc4544f, 0xe0a49a, 0.2), damaged: tuftMesh(LOOPS.healthy, 0.074, 0x7e3552, 0xb98aa0, 0.24), lost: tuftMesh(LOOPS.lost, 0.04, 0xcdbab4, 0xe2d2ca, 0.14) };
    const cupMat = mat(0xe6b49d, { op: 0.42, side: THREE.DoubleSide, rough: 0.7 });
    const cup = mesh(new THREE.SphereGeometry(RC, 36, 22, 0, Math.PI * 2, 0, 2.25), cupMat, neph); cup.position.copy(G);   // the cup, open toward the viewer
    // the tubule, from the cup's far side through its winding part, down the loop into the inner layer and back, to the duct
    const DU = new V3(0.8, 0, -0.6).normalize(), U = G.clone().addScaledVector(DU, RC);
    const TP = [U, [-0.32, -0.12, 0.5], [-0.28, -0.3, 0.7], [-0.1, -0.26, 0.95], [0.02, 0.05, 1.06], [-0.14, 0.26, 0.86], [-0.04, 0.3, 0.6], [0.16, 0.14, 0.48], [0.3, -0.16, 0.62],
      [0.42, -0.3, 0.86], [0.56, -0.05, 0.98], [0.52, 0.16, 0.62], [0.34, 0.05, 0.3], [0.3, 0, -0.1], [0.3, 0, -0.7], [0.33, 0, -1.25], [0.42, 0, -1.56], [0.55, 0, -1.66], [0.68, 0, -1.52],
      [0.72, 0, -1.0], [0.72, 0, -0.3], [0.73, 0, 0.22], [0.82, -0.2, 0.46], [0.96, -0.26, 0.72], [1.08, 0, 0.86], [0.98, 0.2, 0.62], [1.12, 0.14, 0.44], [1.3, 0, 0.5], [1.46, 0, 0.56]].map(p => p.isVector3 ? p.clone() : new V3(...p));
    // the vessel runs beside the tubule, on the side seen from the front: offset across the tubule's direction
    const TUB = curve(TP), BESIDE = []; for (let i = 0; i <= 140; i++) { const u = 0.05 + 0.935 * i / 140, t = TUB.getTangentAt(u); BESIDE.push(TUB.getPointAt(u).add(t.cross(new V3(0, 1, 0)).normalize().multiplyScalar(0.19)).add(new V3(0, 0.05, 0))); }
    const VES = curve([P0, [-1.18, 0.12, 1.62], [-0.8, 0.22, 1.5], [-0.3, 0.25, 1.15]].map(p => p.isVector3 ? p : new V3(...p)).concat(BESIDE, [new V3(1.32, 0.28, 1.2), new V3(1.15, 0.3, 1.95)]));
    const DUCT = curve([[1.52, 0, 1.95], [1.52, 0, 0.56], [1.54, 0, -1.0], [1.56, 0, -1.95]]);
    const nearestU = (c, p, n = 400) => { let bu = 0, bd = 1e9; const q = new V3(); for (let i = 0; i <= n; i++) { const d = c.getPointAt(i / n, q).distanceToSquared(p); if (d < bd) { bd = d; bu = i / n; } } return bu; };
    const JOIN = nearestU(DUCT, TP[TP.length - 1]), PROX = nearestU(TUB, new V3(0.3, 0, -0.1));
    const TS = []; for (let i = 0; i < 100; i++) { const u = 0.02 + 0.93 * i / 99; TS.push({ u, v: nearestU(VES, TUB.getPointAt(u), 300) }); }
    // the routes through the cup's fluid space, from each loop's tip to the start of the tubule
    const FIL = APEX.map(d => { const pts = [G.clone().addScaledVector(d, 0.74 * RC)]; for (let s = 0; s <= 6; s++) { const t = s / 6, q = d.clone().lerp(DU, t).normalize(); pts.push(G.clone().addScaledVector(q, 0.88 * RC)); } pts.push(U.clone().addScaledVector(DU, 0.04)); return curve(pts); });
    const vesMat = mat(0xb8403a, { op: 0.55, rough: 0.45 }), tubMat = mat(0xf0c9b0, { op: 0.38, rough: 0.5 }), ductMat = mat(0xe8c9a8, { op: 0.4, rough: 0.5, em: 0x000000 });
    tube(AFF, 0.075, vesMat, neph, 40); tube(VES, 0.055, vesMat, neph, 260); tube(TUB, 0.07, tubMat, neph, 300); tube(DUCT, 0.11, ductMat, neph, 60);
    // the two layers of the kidney behind the nephron
    const band = (z0, z1, c) => { const g = new THREE.PlaneGeometry(3.9, z1 - z0).rotateX(Math.PI / 2); const m = mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), neph); m.position.set(0, 0.85, (z0 + z1) / 2); };
    band(0.12, 2.0, 0xf1d2c4); band(-1.98, 0.12, 0xb98274);
    // arrows: water and useful things taken back from the tubule into the vessel beside it
    const arrows = mesh(merge([0.06, 0.13, 0.22, 0.44, 0.62].map(u => { const p = TUB.getPointAt(u), v = VES.getPointAt(nearestU(VES, p, 300)), a = p.clone().lerp(v, 0.2).add(new V3(0, -0.07, 0)), b = p.clone().lerp(v, 1.0).add(new V3(0, -0.07, 0)), dv = b.clone().sub(a), L = dv.length(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), dv.normalize());
      const sh = new THREE.CylinderGeometry(0.016, 0.016, L * 0.55, 8).translate(0, L * 0.275, 0), hd = new THREE.ConeGeometry(0.042, L * 0.45, 12).translate(0, L * 0.775, 0), g = merge([sh, hd]);
      g.applyQuaternion(q); g.translate(a.x, a.y, a.z); return g; })), mat(0x5fc27e, { rough: 0.5, em: 0x2f7a46 }), neph);
    const nl = { in: label('blood in', LIGHT, neph, -1.75, -0.45, 2.22), filt: label('filter (glomerulus)', LIGHT, neph, -1.0, -0.85, 0.3), cup: label('cup (glomerular capsule)', LIGHT, neph, -0.85, -0.7, 1.72),
      out: label('blood out', LIGHT, neph, 1.1, 0.2, 2.18), tub: label('tubule', LIGHT, neph, -0.1, -0.55, 1.25), ves: label('blood vessel beside the tubule', LIGHT, neph, 0.75, -0.4, 1.62),
      back: label('taken back', '#8fe0a8', neph, 0.35, -0.6, -0.2), duct: label('collecting duct', LIGHT, neph, 1.5, -0.45, -1.25), urine: label('urine, toward the bladder', LIGHT, neph, 1.4, -0.45, -1.48),
      cortex: label('outer layer (cortex)', '#d9c2b8', neph, 0.45, 0.8, 1.9, 0.7), medulla: label('inner layer (medulla)', '#d9c2b8', neph, -1.05, 0.8, -0.9, 0.7),
      leak: label('protein leaks through', WARN, neph, -0.25, -0.65, 0.3), dead: label('no longer filtering', WARN, neph, -1.0, -0.85, 0.3), stays: label('blood out, with its waste', WARN, neph, 0.95, -0.3, 2.18) };

    // ---------- particles: blood cells, protein, water, minerals and nutrients, waste ----------
    const PGEO = [new THREE.SphereGeometry(0.042, 12, 8).scale(1, 1, 0.42), new THREE.SphereGeometry(0.03, 10, 8), new THREE.SphereGeometry(0.024, 8, 6), new THREE.OctahedronGeometry(0.032), new THREE.SphereGeometry(0.027, 10, 8)];
    const CAP = 150, IM = PGEO.map((g, t) => { const m = new THREE.InstancedMesh(g, mat(TCOL[t], { rough: 0.4, em: t === 1 ? 0x3a2a90 : 0 }), CAP); m.frustumCulled = false; m.count = 0; neph.add(m); return m; });
    const pool = [], RP = rng(101); for (let i = 0; i < 320; i++) pool.push({ on: false, t: 0, ph: 0, u: 0, end: 1, j: 0, back: false, vu: 0, a: new V3(), b: new V3(), len: 1, off: new V3(), q: new THREE.Quaternion() });
    const SPEED = { blood: 0.8, filt: 0.45, hop: 0.5 }, LEN = new Map();
    const len = c => { let L = LEN.get(c); if (L === undefined) { L = c.getLength(); LEN.set(c, L); } return L; };
    const S = { st: 0, started: false, said: -1, open: 0, openClock: 0, zoom: 0, acc: 0, accD: 0, cnt: null, cueH: null, drawn: null };
    const zero = () => ({ past: [0, 0, 0, 0, 0], crossed: [0, 0, 0, 0, 0], back: [0, 0, 0, 0, 0], urine: [0, 0, 0, 0, 0], out: [0, 0, 0, 0, 0] });
    S.cnt = zero();
    const loopsNow = () => STAGES[S.st].rules === 'lost' ? LOOPS.lost : LOOPS.healthy;
    function spawn(t, ph) { const p = pool.find(q => !q.on); if (!p) return; p.on = true; p.t = t; p.ph = ph; p.u = 0; p.end = 1; p.j = Math.floor(RP() * 8); p.loops = loopsNow();
      p.off.set(RP() - 0.5, RP() - 0.5, RP() - 0.5).multiplyScalar(ph === 8 ? 0.11 : 0.06); p.q.setFromAxisAngle(p.a.set(RP() - 0.5, RP() - 0.5, RP() - 0.5).normalize(), RP() * 6.3); }
    const pick = w => { let s = 0; for (const x of w) s += x; let r = RP() * s; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; } return w.length - 1; };
    // the curve a particle is on, its speed, and what happens when it reaches the end of that part of its route
    const onCurve = p => [AFF, p.loops[p.j], p.loops[p.j], VES, FIL[p.j], TUB, null, DUCT, DUCT][p.ph];
    const speedOf = p => p.ph === 6 ? SPEED.hop : (p.ph >= 4 ? SPEED.filt : SPEED.blood);
    function next(p) {
      const R = RULES[STAGES[S.st].rules][p.t], c = S.cnt;
      switch (p.ph) {
        case 0: p.ph = 1; p.u = 0; p.end = 0.5; break;
        case 1: if (STAGES[S.st].cross && RP() < R[0]) { p.ph = 4; p.u = 0; p.end = 1; c.crossed[p.t]++; } else { p.ph = 2; p.end = 1; } break;
        case 2: p.ph = 3; p.u = 0; p.end = 1; c.past[p.t]++; break;
        case 3: case 8: p.on = false; if (p.ph === 3) c.out[p.t]++; break;
        case 4: p.ph = 5; p.u = 0; p.back = RP() < RULES[STAGES[S.st].rules][p.t][1];
          if (p.back) { const s = RP() < 0.72 ? TS[Math.floor(RP() * TS.length * PROX * 0.95)] : TS[Math.floor(TS.length * (PROX + (1 - PROX) * RP() * 0.95))] || TS[TS.length - 1]; p.end = s.u; p.vu = s.v; } else p.end = 1; break;
        case 5: if (p.back) { p.ph = 6; TUB.getPointAt(p.end, p.a); VES.getPointAt(p.vu, p.b); p.len = Math.max(0.05, p.a.distanceTo(p.b)); p.u = 0; p.end = 1; c.back[p.t]++; } else { p.ph = 7; p.u = JOIN; p.end = 1; } break;
        case 6: p.ph = 3; p.u = p.vu; p.end = 1; break;
        case 7: p.on = false; c.urine[p.t]++; break;
      }
    }
    function sim(dt) {
      S.acc += dt * 11; while (S.acc >= 1) { S.acc -= 1; spawn(pick(WEIGHT), 0); }
      const rules = STAGES[S.st].rules; S.accD += dt * (rules === 'lost' ? 1.2 : 2.4); while (S.accD >= 1) { S.accD -= 1; const m = DUCT_MIX[rules]; spawn(m[Math.floor(RP() * m.length)], 8); }
      for (const p of pool) { if (!p.on) continue; let n = 0; p.u += dt * speedOf(p) / (p.ph === 6 ? p.len : len(onCurve(p))); while (p.on && p.u >= p.end && n++ < 4) next(p); }
    }
    const tmp = new V3(), one = new V3(1, 1, 1), big = new V3(1.6, 1.6, 1.6), cnt = [0, 0, 0, 0, 0];
    function drawParticles() {
      cnt.fill(0); const hi = STAGES[S.st].prot;
      for (const p of pool) { if (!p.on || cnt[p.t] >= CAP) continue;
        if (p.ph === 6) tmp.lerpVectors(p.a, p.b, Math.min(1, p.u)); else onCurve(p).getPointAt(Math.min(1, p.u), tmp);
        tmp.add(p.off); M4.compose(tmp, p.q, hi && p.t === 1 ? big : one); IM[p.t].setMatrixAt(cnt[p.t]++, M4); }
      IM.forEach((m, t) => { m.count = cnt[t]; m.instanceMatrix.needsUpdate = true; });
    }
    // a new filter starts from its steady flow, as the flat page does: no fluid left over from the filter before
    function settleFlow() { for (const p of pool) p.on = false; S.acc = S.accD = 0; for (let i = 0; i < 280; i++) sim(1 / 20); }

    // ---------- the rail of stops ----------
    const RX0 = -1.45, RX1 = 1.45, RY = -1.55, RZ = -1.88, stopAt = i => new V3(RX0 + (RX1 - RX0) * i / (NS - 1), RY, RZ);
    const rail = k.rail(new V3(-1.78, RY, RZ), new V3(1.72, RY, RZ));
    STAGES.forEach((s, i) => { const b = k.ball({ [HEALTHY]: 0xe0473e, [DAMAGED]: 0x7a6cf0, [LOST]: 0xb3a6a0 }[s.kase], 0.045); b.position.copy(stopAt(i)); });
    label(HEALTHY, CASECOL[HEALTHY], k.math, (stopAt(0).x + stopAt(4).x) / 2, RY, RZ + 0.24, 0.55); label('Damaged', CASECOL[DAMAGED], k.math, (stopAt(5).x + stopAt(6).x) / 2, RY, RZ + 0.24, 0.55); label('Lost', CASECOL[LOST], k.math, (stopAt(7).x + stopAt(8).x) / 2, RY, RZ + 0.24, 0.55);
    const nearest = x => Math.max(0, Math.min(NS - 1, Math.round((x - RX0) / ((RX1 - RX0) / (NS - 1)))));
    const h = k.handle(stopAt(0), 0xffe14d, { radius: 0.13, constrain: rail.constrain, onRelease: () => { h.p.copy(stopAt(S.st)); if (!S.started || S.said !== S.st) speak(); } });

    // ---------- stages, voice and the sound at the filter ----------
    function syncCue() {
      const want = S.started && STAGES[S.st].view === 'n' && STAGES[S.st].cross && STAGES[S.st].rules !== 'lost';
      if (want && !S.cueH) S.cueH = cue('filter-trickle', trickle(), { at: cup, gain: 0.12 });
      if (!want && S.cueH) { S.cueH.stop(); S.cueH = null; }
    }
    function speak() { S.started = true; S.said = S.st; say(CLIP(S.st)); syncCue(); }
    function show() {
      const s = STAGES[S.st], kind = s.rules === 'lost' ? 'lost' : s.rules;
      for (const key in TUFT) TUFT[key].visible = key === kind;
      cupMat.color.setHex(kind === 'lost' ? 0xd8cdc4 : 0xe6b49d); tubMat.color.setHex(kind === 'lost' ? 0xd9cfc8 : 0xf0c9b0); tubMat.opacity = kind === 'lost' ? 0.28 : 0.38;
      arrows.visible = s.arrows; ductMat.emissive.setHex(s.duct ? 0xf0c040 : 0x000000); ductMat.emissiveIntensity = s.duct ? 0.6 : 0;
      const r = s.reveal, lost = kind === 'lost';
      nl.out.visible = r >= 1 && !lost; nl.in.visible = nl.cup.visible = nl.cortex.visible = nl.medulla.visible = r >= 1; nl.filt.visible = r >= 1 && !lost; nl.dead.visible = nl.stays.visible = lost;
      nl.tub.visible = r >= 2; nl.ves.visible = r >= 3; nl.back.visible = s.arrows; nl.duct.visible = nl.urine.visible = r >= 4; nl.leak.visible = s.prot;
      klabs.forEach(l => { l.visible = true; }); kLost.visible = s.rules === 'lost';
      paintDots(s.rules); S.cnt = zero(); if (s.rules !== S.rules) { S.rules = s.rules; settleFlow(); S.cnt = zero(); } syncCue(); k.dirty();
    }
    function setStage(i) { i = Math.max(0, Math.min(NS - 1, i)); if (i !== S.st) { S.st = i; show(); } }
    function applyZoom() {
      const z = S.zoom, a = smooth(z / 0.55), e = smooth((z - 0.45) / 0.55), ks = 1 + 1.4 * a;
      kidney.visible = z < 0.55; kidney.scale.setScalar(ks); kidney.position.copy(KPOS).addScaledVector(PIV, 1 - ks);
      neph.visible = z > 0.45; const ns = 0.08 + 0.92 * e; neph.scale.setScalar(ns);
      neph.position.copy(KPOS).add(PIV).addScaledVector(G, -ns).multiplyScalar(1 - e);
      front.rotation.z = -2.2 * smooth(S.open);
    }
    show(); applyZoom();

    return {
      hint: 'Slide the yellow ball along the rail, or press Next step. Hear it again replays the voice.',
      buttons: [
        { label: () => S.st < NS - 1 ? 'Next step' : 'Back to start', act: () => { setStage(S.st < NS - 1 ? S.st + 1 : 0); h.p.copy(stopAt(S.st)); speak(); } },
        { label: () => 'Hear it again', act: () => speak() },
      ],
      update(dt) {
        if (h.held) { if (!S.started) speak(); setStage(nearest(h.p.x)); }
        if (STAGES[S.st].view === 'k') { S.openClock += dt; if (S.openClock > 0.4) S.open = Math.min(1, S.open + dt); }
        const target = STAGES[S.st].view === 'n' ? 1 : 0; S.zoom += Math.sign(target - S.zoom) * Math.min(Math.abs(target - S.zoom), dt * 1.3);
        applyZoom(); sim(Math.min(dt, 0.05)); if (neph.visible) drawParticles();
        tick();
        if (STAGES[S.st].duct) ductMat.emissiveIntensity = 0.45 + 0.25 * Math.sin(performance.now() / 300);
      },
      draw(x, W) {
        const s = STAGES[S.st]; x.textAlign = 'left';
        x.font = '600 34px ' + SANS; x.fillStyle = CASECOL[s.kase]; x.fillText(s.kase, 44, 128);
        x.textAlign = 'right'; x.font = '24px ' + SANS; x.fillStyle = '#9aa3b2'; x.fillText('stop ' + (S.st + 1) + ' of ' + NS, W - 44, 128); x.textAlign = 'left';
        x.font = '600 28px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(s.name, 44, 170);
        x.font = '26px ' + SANS; x.fillStyle = '#c3c9d3'; let y = wrapText(x, s.text, 44, 212, W - 88, 34) + 4;
        const rows = [];
        const row = (c, name, fate, warn) => { const cx = 60, cy = y - 8; x.fillStyle = css6(c); x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill();
          x.font = '600 22px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(name, 80, y); if (fate) { x.font = '22px ' + SANS; x.fillStyle = warn ? WARN : '#c3c9d3'; x.fillText(fate, 340, y); } rows.push(name + ': ' + fate); y += 31; };
        x.font = '21px ' + SANS; x.fillStyle = '#8d95a3';
        if (s.view === 'n') { x.fillText('At the filter, and after it', 44, y); y += 32; const f = KEY[s.rules];
          TYPES.forEach((n, t) => row(TCOL[t], n, f[t], f[t] !== KEY.healthy[t])); }
        else { x.fillText('Each dot stands for many filters', 44, y); y += 32; row(0xe0473e, 'working', '');
          if (s.rules === 'lost') { row(0x7a6cf0, 'leaking protein', ''); row(0xb3a6a0, 'lost, no longer filtering', ''); } }
        x.font = '21px ' + SANS; x.fillStyle = '#8d95a3'; x.fillText('Greatly enlarged, not to scale.', 44, 584); x.fillText('Educational use only. Not medical advice.', 44, 612);
        S.drawn = { kase: s.kase, name: s.name, text: s.text, rows, bottom: y };
      },
      reset() {
        stopAll(); S.cueH = null; S.started = false; S.said = -1; S.open = 0; S.openClock = 0; S.zoom = 0; S.st = 0; show(); h.p.copy(stopAt(0)); applyZoom();
      },
      test(T) {
        const o = {}, log = window.__sound.log, clip = i => 'kidney-filter/s' + (i + 1) + '.mp3', asked = (from, i) => log.slice(from).some(e => e.kind === 'say' && e.id === clip(i));
        const lastSay = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; };
        const run = sec => { const c = S.cnt = zero(); for (let i = 0; i < sec * 20; i++) sim(1 / 20); S.cnt = zero(); return c; };
        const sum = a => a.reduce((p, q) => p + q, 0);
        o.starts_closed_on_kidney = S.st === 0 && S.zoom === 0 && kidney.visible && !neph.visible && S.open === 0 && !S.started;
        let n = log.length; T.dragTo(h, stopAt(0).add(new V3(0.05, 0, 0))); o.first_grab_asks_s1 = S.st === 0 && asked(n, 0) && T.near(h.p.x, stopAt(0).x, 1e-6);
        T.step(40); o.kidney_opens = S.open > 0.15 && front.rotation.z < -0.05;
        const sig = [], dr = [], cv = document.createElement('canvas'); cv.width = 768; cv.height = 720; const cx = cv.getContext('2d');
        let railOK = true, panelOK = true;
        for (let i = 0; i < NS; i++) {
          n = log.length; T.dragTo(h, stopAt(i)); S.zoom = STAGES[i].view === 'n' ? 1 : 0; applyZoom();
          railOK = railOK && S.st === i && (i === 0 || asked(n, i)) && lastSay() === clip(i) && T.near(h.p.x, stopAt(i).x, 1e-4);
          this.draw(cx, 768, 720); panelOK = panelOK && S.drawn.kase === STAGES[i].kase && S.drawn.text === STAGES[i].text && S.drawn.bottom < 575;
          const c = run(8);
          sig.push([kidney.visible, neph.visible, TUFT.healthy.visible, TUFT.damaged.visible, TUFT.lost.visible, arrows.visible, ductMat.emissiveIntensity > 0, nl.leak.visible, nl.tub.visible, nl.ves.visible, nl.duct.visible, greyDots, sum(c.crossed) > 0, c.crossed[1] > 0].join());
          dr.push(c);
        }
        o.rail_reaches_every_stop_with_its_clip = railOK; o.panel_matches_each_stop = panelOK;
        o.each_stop_changes_the_model = new Set(sig).size === NS;
        o.stop2_blood_flows_nothing_crosses = sum(dr[1].crossed) === 0 && dr[1].out[0] > 10;
        o.stop3_small_things_pass_cells_and_protein_stay = dr[2].crossed[2] > 5 && dr[2].crossed[4] > 5 && dr[2].crossed[0] === 0 && dr[2].crossed[1] === 0;
        o.stop4_water_taken_back = dr[3].back[2] > 5 && sig[3].split(',')[5] === 'true' && sig[2].split(',')[5] === 'false';
        o.stop5_waste_reaches_urine = dr[4].urine[4] > 3 && dr[4].urine[0] === 0 && dr[4].urine[1] === 0;
        o.stop7_protein_leaks = dr[6].crossed[1] > 0 && dr[4].crossed[1] === 0;
        o.stop8_nothing_passes = sum(dr[7].crossed) === 0 && dr[7].past[4] > 5 && dr[2].crossed[4] > dr[2].past[4] && sig[7].split(',')[4] === 'true' && sig[6].split(',')[4] === 'false';
        o.stop9_kidney_with_grey_dots = S.st === NS - 1 && kidney.visible && !neph.visible && greyDots > 20 && kLost.visible;
        n = log.length; T.press(1); o.hear_again_asks_current_clip = log.length === n + 1 && lastSay() === clip(NS - 1);
        n = log.length; T.press(0); o.last_stop_button_returns_to_start = S.st === 0 && lastSay() === clip(0) && T.near(h.p.x, stopAt(0).x, 1e-6);
        n = log.length; T.press(0); o.next_step_moves_one_stop = S.st === 1 && lastSay() === clip(1) && T.near(h.p.x, stopAt(1).x, 1e-6);
        T.dragTo(h, stopAt(4)); this.reset(); T.step(1);
        this.draw(cx, 768, 720);
        o.reset_returns_to_first_stop = S.st === 0 && S.zoom === 0 && !S.started && T.near(h.p.x, stopAt(0).x, 1e-6) && greyDots === 0 && S.drawn.kase === HEALTHY && TUFT.healthy.visible;
        return o;
      },
    };
  },
};
