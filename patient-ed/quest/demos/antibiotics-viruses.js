// Why antibiotics do not work on viruses. A patch of tissue with a blood vessel, a bacterium cut open to show its wall,
// one of our own cells (a membrane, no wall) and, in the second case, a virus. The patient carries the antibiotic out of
// the blood to each germ: the bacterium's wall-building proteins are blocked and it dies, the virus has nothing to block
// and its copies go on being made inside our cell, and a changed bacterium pumps the medicine back out.
// The three cases, their order and every sentence come from patient-ed/antibiotics-viruses/ (its steps and SOURCES.md).
import { THREE, SANS, rng, wrapText, rounded } from '../kit.js';
import { say, cue, tick } from '../sound.js';

const V3 = THREE.Vector3, SLUG = 'antibiotics-viruses', Z = new V3(0, 0, 1), YU = new V3(0, 1, 0);
const VY = -1.45, VZ = 0.1, VR = 0.17, vy = x => VY + 0.06 * Math.sin(1.3 * x);      // the blood vessel's centre line
const CX = 0.9, CY = 0.35, CR = 0.9, CH = 1.45, ER = [0.97, 0.97, 1.55];             // our own cell, and the egg shape around it
const BC = new V3(-1.0, 0.1, 0.95), ROT = 0.3, BL = 0.42, RM = 0.24, RW = 0.31;       // the big bacterium: centre, turn, half length, membrane, wall
const PHC = 2.214, CUT = 1.08;                                                         // the open side of its wall faces the viewer
const START = new V3(0.35, vy(0.35), VZ);
const COL = { wall: 0x3f6ea8, mem: 0xb9d3ee, gene: 0x29507f, amber: 0xc98a1c, memA: 0xf3d08a, geneA: 0x86560c, dead: 0x9d998f, pump: 0x1f8a8f,
  abx: 0x1f9d55, builder: 0x8b5bb0, cell: 0xf2b8bf, nuc: 0x7a5a9c, vir: 0xe3784a, rna: 0x8a2d76, vessel: 0xd9787f, rbc: 0xc4323b, floor: 0xe6bfb6 };

// The stages: the flat page's three cases, each told in three stages (its five steps grouped by what the hand does).
export const CASES = [
  { name: 'Bacteria', title: 'Bacteria: the antibiotic blocks the wall', next: 'Next: a virus', stages: [
    ['A bacterium is a living thing made of just one cell. It builds a wall around itself, and it needs that wall to survive. Our own cells have a membrane around them, but no wall.', 'Lift the green medicine out of the blood vessel.'],
    ['An antibiotic such as amoxicillin is carried in the blood and spreads into most body tissues.', 'Now carry it to the big blue bacterium.'],
    ['There it blocks the proteins that build the bacterium’s wall. Without a working wall, the bacteria die. Our cells have no wall, so the medicine finds nothing to block in them.', 'Press “Next: a virus” to see a virus.'] ] },
  { name: 'A virus', title: 'A virus: nothing for the antibiotic to block', next: 'Next: resistance', stages: [
    ['A virus is not a cell. It is genetic material inside a protein coat. It gets into one of our own cells and uses that cell to make copies of itself.', 'Lift the medicine out of the blood vessel again.'],
    ['The antibiotic reaches this tissue in the blood, just as before.', 'Carry it to the cell the virus got into.'],
    ['But the virus has no wall to block, and our own cell is making the copies, so the copying goes on. Antibiotics do not work on viruses, such as the viruses of the common cold.', 'Press “Next: resistance”.'] ] },
  { name: 'Resistance', title: 'Resistance: a few changed bacteria survive', next: 'Back to bacteria', stages: [
    ['Among many bacteria, a few may have changed in their genes.', 'Lift the medicine out of the blood vessel.'],
    ['The antibiotic arrives, and the bacteria without the change lose their walls and die.', 'Now carry it to the big amber bacterium.'],
    ['One such change is a pump in the wall that pushes the antibiotic back out. The changed bacteria survive, multiply and spread. This is antibiotic resistance. It is the bacteria that have changed, not the body.', 'Press “Back to bacteria” to start again.'] ] },
];
export const COPIES = [6, 9, 16];                       // virus copies inside our cell at each stage of the virus case (as the flat page)
const clipId = g => 's' + (g + 1);
const CLIP_URL = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(g => new URL('../audio/' + SLUG + '/' + clipId(g) + '.mp3', import.meta.url));
const LEN = {};                                         // each clip's length in seconds, read from clips.json
fetch(new URL('../audio/' + SLUG + '/clips.json', import.meta.url)).then(r => r.json()).then(j => { for (const id in j) LEN[id] = j[id].seconds; }).catch(() => {});

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
const toward = (v, t, r) => v < t ? Math.min(t, v + r) : Math.max(t, v - r);
// The bacterium's surface: a capsule along its own x axis. a runs 0..1 along the outline, phi round the axis.
function capsule(a, phi, r, p, n) {
  const half = Math.PI * r / 2, s = a * (2 * half + 2 * BL);
  let x, rad, nx;
  if (s < half) { const th = s / r; x = -BL - r * Math.cos(th); rad = r * Math.sin(th); nx = -Math.cos(th); }
  else if (s < half + 2 * BL) { x = -BL + (s - half); rad = r; nx = 0; }
  else { const th = (s - half - 2 * BL) / r; x = BL + r * Math.sin(th); rad = r * Math.cos(th); nx = Math.sin(th); }
  p.set(x, rad * Math.cos(phi), rad * Math.sin(phi)); const k = Math.sqrt(1 - nx * nx); if (n) n.set(nx, k * Math.cos(phi), k * Math.sin(phi));
  return rad;
}
const capPts = (r, n = 10) => { const p = []; for (let i = 0; i <= n; i++) { const th = -Math.PI / 2 + i * Math.PI / 2 / n; p.push(new THREE.Vector2(r * Math.cos(th) + 1e-3, -BL + r * Math.sin(th))); }
  for (let i = 0; i <= n; i++) { const th = i * Math.PI / 2 / n; p.push(new THREE.Vector2(r * Math.cos(th) + 1e-3, BL + r * Math.sin(th))); } return p; };
const bactToMath = v => v.applyAxisAngle(Z, ROT).add(BC);
// How far a point is from the big bacterium's axis, and from our cell's egg shape (1 is its edge).
export function bactDist(p) { const q = p.clone().sub(BC).applyAxisAngle(Z, -ROT); q.x -= clamp(q.x, -BL, BL); return q.length(); }
export const cellDist = p => Math.hypot((p.x - CX) / ER[0], (p.y - CY) / ER[1], p.z / ER[2]);
export const lifted = p => Math.hypot(p.y - vy(p.x), p.z - VZ) > 0.45;

// The antibiotic molecule as the flat page draws it: a four-sided ring joined to a five-sided ring, hugely enlarged.
function molGeo(size) {
  const sq = new THREE.Shape([[-8, -5], [0, -5], [0, 5], [-8, 5]].map(p => new THREE.Vector2(...p)));
  const pe = new THREE.Shape([[0, -5], [7, -8], [12, -2], [8, 5], [0, 5]].map(p => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry([sq, pe], { depth: 3, bevelEnabled: false }); g.center(); g.scale(size, size, size); return g;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0 }, o));
const glass = (color, opacity, o = {}) => std(color, Object.assign({ transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }, o));

export default {
  id: SLUG, group: 'Germs and medicines', title: 'Antibiotics do not work on viruses', blurb: 'Carry an antibiotic to a bacterium, then to a virus.',
  create(k) {
    const s = { c: 0, st: 0, t: 0, clock: 0, started: false, voiceUntil: 0, queue: [], shown: '', spread: 0, block: 0, dead: 0, vin: 0, copies: 0, kids: 0, made: 0, pumpPh: 0, pumpOn: false, flow: null };
    const M = new THREE.Matrix4(), P = new V3(), Q4 = new THREE.Quaternion(), S1 = new V3(1, 1, 1), S0 = new V3(0, 0, 0), T1 = new V3(), T2 = new V3(), col = new THREE.Color();
    const inst = (geo, mat, n, parent) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; (parent ? parent.add(m) : k.add(m)); return m; };
    const put = (m, i, p, q, sc) => { M.compose(p, q || Q4.identity(), sc === undefined ? S1 : sc); m.setMatrixAt(i, M); };

    // ---------- the tissue and the blood vessel ----------
    const fs = new THREE.Shape(); { const x0 = -2.1, x1 = 2.1, y0 = -1.8, y1 = 1.6, r = 0.3; fs.moveTo(x0 + r, y0); fs.lineTo(x1 - r, y0); fs.quadraticCurveTo(x1, y0, x1, y0 + r); fs.lineTo(x1, y1 - r); fs.quadraticCurveTo(x1, y1, x1 - r, y1); fs.lineTo(x0 + r, y1); fs.quadraticCurveTo(x0, y1, x0, y1 - r); fs.lineTo(x0, y0 + r); fs.quadraticCurveTo(x0, y0, x0 + r, y0); }
    const floor = k.add(new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.12, bevelEnabled: false }), std(COL.floor, { roughness: 0.9 }))); floor.position.z = -0.12;
    const fib = []; { const r = rng(3); for (let i = 0; i < 9; i++) { const y = -1.1 + r() * 2.5, x = -1.9 + r() * 2.6, pts = []; for (let j = 0; j < 5; j++) pts.push(new V3(x + j * 0.28, y + (r() - 0.5) * 0.18, 0.005)); fib.push(new THREE.CatmullRomCurve3(pts)); } }
    fib.forEach(c => k.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.012, 4), std(0xd99aa2, { roughness: 1 }))));
    const vpts = []; for (let i = 0; i <= 12; i++) { const x = -2.1 + 4.2 * i / 12; vpts.push(new V3(x, vy(x), VZ)); }
    k.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vpts), 64, VR, 20), glass(COL.vessel, 0.42)));
    const rbcPts = [[0, 0.012], [0.03, 0.017], [0.058, 0.022], [0.07, 0], [0.058, -0.022], [0.03, -0.017], [0, -0.012]].map(p => new THREE.Vector2(p[0] + 1e-3, p[1]));
    const RBC = 16, rbc = inst(new THREE.LatheGeometry(rbcPts, 16), std(COL.rbc, { roughness: 0.5 }), RBC);
    const rbcQ = [...Array(RBC)].map((_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(i * 1.3, i * 0.7, 0)));
    const vesselAt = new THREE.Object3D(); vesselAt.position.set(0, VY, VZ); k.add(vesselAt);

    // ---------- the antibiotic: the ball the patient carries, and many more molecules spreading from the blood ----------
    const abxMat = std(COL.abx, { emissive: COL.abx, emissiveIntensity: 0.25, roughness: 0.45 });
    const ball = k.handle(START, COL.abx, { radius: 0.16, constrain: v => keepOut(v) });
    const molBig = k.add(new THREE.Mesh(molGeo(0.0115), abxMat));
    const molSmall = molGeo(0.0062), FLOW = 14, flowM = inst(molSmall, abxMat, FLOW);
    const SPREAD = 36, spreadM = inst(molSmall, abxMat, SPREAD), sp = [];
    { const r = rng(17); let n = 0; while (sp.length < SPREAD && n++ < 4000) { const p = new V3(-1.95 + r() * 3.8, -1.05 + r() * 2.5, 0.1 + r() * 1.5);
        if (cellDist(p) < 1.1 || bactDist(p) < 0.45 || (p.x > 1.6 && p.y > -0.1)) continue; const x0 = p.x;
        sp.push({ to: p, from: new V3(x0, vy(x0), VZ), d: r() * 0.55, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)), ph: r() * 6 }); } }

    // ---------- the big bacterium, cut open: wall pieces over a membrane, its genetic thread, wall-building proteins ----------
    const bact = new THREE.Group(); bact.position.copy(BC); bact.rotation.z = ROT; k.add(bact);
    const memMat = glass(COL.mem, 0.5), membrane = new THREE.Mesh(new THREE.LatheGeometry(capPts(RM), 28).rotateZ(-Math.PI / 2), memMat); bact.add(membrane);
    const gpts = []; for (let i = 0; i <= 14; i++) gpts.push(new V3(-BL - 0.08 + i * (2 * BL + 0.16) / 14, 0.075 * Math.sin(i * 1.9), 0.075 * Math.cos(i * 1.3)));
    const geneMat = std(COL.gene, { transparent: true }), gene = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gpts), 90, 0.014, 6), geneMat); bact.add(gene);
    const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const tiles = []; { const NR = 13, NC = 16; for (let i = 0; i < NR; i++) for (let j = 0; j < NC; j++) { const a = (i + 0.5) / NR, phi = j * 2 * Math.PI / NC + (i % 2) * Math.PI / NC;
        if (angle(phi, PHC) < CUT) continue; const p = new V3(), n = new V3(), rad = capsule(a, phi, RW, p, n); if (rad < 0.07) continue;
        const e1 = new V3(0, -Math.sin(phi), Math.cos(phi)), e2 = new V3().crossVectors(n, e1), m = new THREE.Matrix4().makeBasis(e1, e2, n).scale(new V3(rad * 2 * Math.PI / NC * 0.9, 0.105, 0.045)).setPosition(p); tiles.push(m); } }
    const order = tiles.map((_, i) => i), ro = rng(23); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(ro() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const tileMat = std(COL.wall, { roughness: 0.55 }), tileM = inst(new THREE.BoxGeometry(1, 1, 1), tileMat, tiles.length, bact); let tilesOn = -1;
    const builderPos = [-0.24, 0, 0.24].map(x => { const p = new V3(x, 0, 0), n = new V3(); capsule((x + BL + Math.PI * RM / 2) / (Math.PI * RM + 2 * BL), PHC - CUT + 0.12, RM, p, n); return { p, n }; });
    const builderM = inst(new THREE.SphereGeometry(0.042, 12, 8).scale(1, 1, 1.3), std(COL.builder, { roughness: 0.5 }), 3, bact);
    builderPos.forEach((b, i) => put(builderM, i, b.p, Q4.setFromUnitVectors(Z, b.n)));
    const strandM = inst(new THREE.BoxGeometry(0.075, 0.03, 0.02), std(0x9cc0e6), 3, bact), blockM = inst(molSmall, abxMat, 3, bact);
    const pumpAt = [[0.7, 1.0], [0.55, 4.4], [0.3, 0.6], [0.42, 5.3], [0.2, 4.9]].map(([a, phi]) => { const p = new V3(), n = new V3(); capsule(a, phi, RW - 0.03, p, n); return { p, n, q: new THREE.Quaternion().setFromUnitVectors(YU, n) }; });
    const pumpM = inst(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10), std(COL.pump, { roughness: 0.4 }), pumpAt.length, bact);
    pumpAt.forEach((pp, i) => put(pumpM, i, pp.p, pp.q)); const pumpOut = inst(molSmall, abxMat, 1, bact);

    // ---------- other bacteria nearby (one of them changed in the resistance case), and the changed ones' offspring ----------
    const capGeo = new THREE.CapsuleGeometry(0.085, 0.26, 4, 10).rotateZ(Math.PI / 2), crowdMat = std(0xffffff, { roughness: 0.55 });
    const CROWD = [[-1.75, -0.6, 0.45, 0.4], [-0.3, -0.55, 0.4, -0.6], [-1.75, 0.7, 1.4, 1.2], [-0.3, 0.85, 1.55, 0.2], [-1.2, 1.25, 0.4, -0.3], [-1.85, 0.0, 1.75, 1.5], [-0.15, 0.3, 0.25, 1.1]], CHANGED = 2;
    const crowd = inst(capGeo, crowdMat, CROWD.length), deadC = new THREE.Color(COL.dead); CROWD.forEach(([x, y, z, a], i) => { put(crowd, i, P.set(x, y, z), Q4.setFromEuler(new THREE.Euler(0.5 * Math.sin(3 * a), 0.3, a))); crowd.setColorAt(i, col.setHex(COL.wall)); });
    const KIDS = [[-1.45, 0.55, 1.75, 0.8], [-1.95, 1.2, 1.0, -0.2], [-1.35, 1.0, 0.85, -0.9], [-1.9, -0.35, 1.15, 1.3], [-0.85, 1.2, 1.15, -0.4], [-1.6, 0.25, 0.3, 0.2]], kidM = inst(capGeo, std(COL.amber, { roughness: 0.55 }), KIDS.length);

    // ---------- one of our own cells: a membrane and no wall, a nucleus, and the copies a virus makes inside it ----------
    const cpts = [new THREE.Vector2(1e-3, 0), new THREE.Vector2(CR * 0.97, 0)]; for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; cpts.push(new THREE.Vector2(CR * Math.pow(Math.cos(a), 0.75) + 1e-3, CH * Math.sin(a))); }
    const cellMat = glass(COL.cell, 0.36, { roughness: 0.7 }), cell = k.add(new THREE.Mesh(new THREE.LatheGeometry(cpts, 40).rotateX(Math.PI / 2), cellMat)); cell.position.set(CX, CY, 0);
    const nucleus = k.add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), std(COL.nuc, { roughness: 0.7 }))); nucleus.scale.set(0.33, 0.33, 0.27); nucleus.position.set(CX + 0.08, CY + 0.08, 0.45);
    const inside = (p, m) => cellDist(p) < m && Math.hypot((p.x - nucleus.position.x) / 0.42, (p.y - nucleus.position.y) / 0.42, (p.z - 0.45) / 0.36) > 1 && p.z > 0.1;
    const gran = inst(new THREE.SphereGeometry(0.022, 8, 6), std(0xc77482, { roughness: 0.8 }), 26); { const r = rng(41); let i = 0; while (i < 26) { const p = new V3(CX - 0.9 + r() * 1.8, CY - 0.9 + r() * 1.8, r() * 1.4); if (inside(p, 0.82)) put(gran, i++, p); } }
    const cellAt = new THREE.Object3D(); cellAt.position.set(CX, CY, 0.5); k.add(cellAt);
    const vgroup = new THREE.Group(); k.add(vgroup);
    const coatMat = glass(COL.vir, 0.5, { flatShading: true }); vgroup.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), coatMat));
    const icoV = []; { const a = new THREE.IcosahedronGeometry(0.2, 0).attributes.position; for (let i = 0; i < a.count; i++) { const v = new V3().fromBufferAttribute(a, i); if (!icoV.some(u => u.distanceTo(v) < 1e-4)) icoV.push(v); } }
    const capso = inst(new THREE.SphereGeometry(0.036, 10, 8), std(COL.vir, { roughness: 0.5 }), icoV.length, vgroup); icoV.forEach((v, i) => put(capso, i, v));
    const vpath = []; for (let i = 0; i <= 30; i++) { const a = i * 0.75, r = 0.025 + 0.075 * i / 30; vpath.push(new V3(r * Math.cos(a), r * Math.sin(a), 0.07 * Math.sin(i * 0.5))); }
    vgroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vpath), 80, 0.011, 6), std(COL.rna)));
    const VS = new V3(-0.1, -0.5, 1.3), VE = new V3(0.55, 0.12, 0.85);
    const copyPos = []; { const r = rng(5); let n = 0; while (copyPos.length < 16 && n++ < 3000) { const p = new V3(CX - 0.85 + r() * 1.7, CY - 0.85 + r() * 1.7, 0.12 + r() * 1.2);
        if (inside(p, 0.8) && p.distanceTo(VE) > 0.19 && copyPos.every(q => q.distanceTo(p) > 0.19)) copyPos.push(p); } }
    const copyM = inst(new THREE.IcosahedronGeometry(0.085, 0), std(COL.vir, { flatShading: true, roughness: 0.5 }), copyPos.length), copyQ = copyPos.map((_, i) => new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, 0)));

    // ---------- names on the model, each with a thin line to what it names ----------
    const labels = [], lines = k.dyn(40, 0xe8eaee, 0.55);
    function tag(text, at, pos, show) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), f = '600 46px ' + SANS; x.font = f; c.width = Math.ceil(x.measureText(text).width) + 28; c.height = 72;
      x.font = f; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = 'rgba(10,12,16,0.88)'; x.strokeText(text, 14, 38); x.fillStyle = '#f2f4f7'; x.fillText(text, 14, 38);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = k.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }))); sp.renderOrder = 20; sp.scale.set(0.21 * c.width / 72, 0.21, 1);
      const L = { text, sp, at, pos, show }; labels.push(L); return L;
    }
    const tilePt = (a, phi, r = RW) => { const p = new V3(); capsule(a, phi, r, p); return bactToMath(p); };
    const ballLift = new V3(), vat = new V3(), vlab = new V3();
    tag('blood vessel', new V3(-1.65, vy(-1.65) - 0.1, VZ + VR), new V3(-1.75, -1.75, 0.38), () => true);
    tag('antibiotic', ball.p, ballLift, () => true);
    tag('a bacterium: one living cell', bactToMath(new V3(0.1, 0, RW)), new V3(-0.75, 0.3, 1.95), () => s.c === 0 && s.dead < 0.5);
    tag('changed bacterium', bactToMath(new V3(0.1, 0, RW)), new V3(-0.75, 0.3, 1.95), () => s.c === 2);
    tag('its wall', tilePt(0.2, 1.0), new V3(-1.85, 0.3, 1.65), () => s.c !== 1 && s.dead < 0.5);
    tag('membrane', tilePt(0.4, PHC + 0.3, RM), new V3(-1.6, -0.75, 1.3), () => s.c !== 1 && s.dead < 0.5);
    tag('wall-building proteins', bactToMath(builderPos[0].p.clone()), new V3(-0.75, -0.95, 0.5), () => s.c === 0 && s.st >= 1 && s.dead < 0.5);
    tag('without a working wall, they die', new V3(CROWD[1][0], CROWD[1][1], CROWD[1][2]), new V3(-0.45, -1.05, 1.05), () => s.c === 0 && s.dead >= 0.5);
    tag('without the change, they die', new V3(CROWD[1][0], CROWD[1][1], CROWD[1][2]), new V3(-0.45, -1.05, 1.05), () => s.c === 2 && s.dead >= 0.5);
    tag('pump', bactToMath(pumpAt[0].p.clone().addScaledVector(pumpAt[0].n, 0.07)), new V3(-0.2, 0.3, 1.7), () => s.c === 2);
    tag('our own cell', new V3(CX, CY, CH), new V3(CX + 0.25, CY + 0.3, CH + 0.42), () => true);
    tag('membrane only, no wall', new V3(CX + 0.35, CY - 0.7, 0.6), new V3(0.75, -1.2, 1.6), () => s.c === 0 && s.st !== 1);
    tag('a virus: not a cell', vat, vlab, () => s.c === 1 && s.vin < 0.25);
    tag('protein coat', vat, new V3(-0.85, -0.6, 1.6), () => s.c === 1 && s.vin < 0.25);
    tag('genetic material', vat, new V3(-0.8, -0.75, 1.0), () => s.c === 1 && s.vin < 0.25);
    tag('copies made inside our cell', copyPos[0], new V3(0.85, -1.35, 0.85), () => s.c === 1 && s.copies >= 1);
    tag('no wall to block', VE, new V3(-0.45, -0.7, 2.0), () => s.c === 1 && s.st === 2);

    // ---------- sound: the voice for each stage, and quiet cues where the picture already shows the thing ----------
    const flowSound = (c, out) => { const r = rng(9), n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = 0.97 * b + 0.03 * (r() * 2 - 1); d[i] = b * 5; }
      const src = c.createBufferSource(); src.buffer = n; src.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; const g = c.createGain(); g.gain.value = 0.7;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.8; lg.gain.value = 0.25; lfo.connect(lg); lg.connect(g.gain); src.connect(f); f.connect(g); g.connect(out); src.start(); lfo.start();
      return { stop() { src.stop(); lfo.stop(); } }; };
    const blip = (freq, noise) => (c, out) => { const t = c.currentTime, g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.8, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); g.connect(out);
      let src; if (noise) { const b = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate), d = b.getChannelData(0), r = rng(2); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; src = c.createBufferSource(); src.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; src.connect(f); f.connect(g); }
      else { src = c.createOscillator(); src.frequency.value = freq; src.connect(g); } src.start(t); src.stop(t + 0.3); return { stop() {} }; };
    const once = (name, maker, at, gain) => { const h = cue(name, maker, { at, gain }); setTimeout(() => h.stop(), 500); };
    const pumpAtM = new THREE.Object3D(); pumpAtM.position.copy(BC); k.add(pumpAtM);
    function speak(g) { say(CLIP_URL[g]); s.voiceUntil = s.clock + (LEN[clipId(g)] || 10) + 0.4; }
    function press(g) { s.queue.length = 0; speak(g); begin(); }
    function begin() { if (!s.started) { s.started = true; } if (!s.flow) s.flow = cue('blood-flow', flowSound, { at: vesselAt, gain: 0.1 }); }
    // a clip asked for while another is still speaking waits its turn, so no stage's words are cut off
    function request(g) { if (!s.started) return; if (s.clock >= s.voiceUntil && !s.queue.length) speak(g); else s.queue.push(g); }

    // ---------- the stages ----------
    const stageNo = () => s.c * 3 + s.st;
    function enter(st) { s.st = st; s.t = 0; request(stageNo()); k.dirty(); }
    function setCase(c) { s.c = c; s.st = 0; s.t = 0; s.spread = s.block = s.dead = s.vin = s.copies = s.kids = 0; s.made = 0; ball.p.copy(START); tilesOn = -1; k.dirty(); }
    function keepOut(v) {
      v.x = clamp(v.x, -1.95, 1.95); v.y = clamp(v.y, -1.75, 1.55); v.z = clamp(v.z, 0.05, 1.9);
      const d = cellDist(v); if (d < 1) { const ex = (v.x - CX) / ER[0], ey = (v.y - CY) / ER[1], ez = Math.max(v.z, 0.05) / ER[2], L = Math.hypot(ex, ey, ez) || 1; v.set(CX + ex / L * ER[0], CY + ey / L * ER[1], ez / L * ER[2]); }
      if (s.c !== 1) pushFromBact(v, s.c === 2 && s.st === 2 ? 0.55 : 0.42);    // the medicine rests against the wall; the changed bacterium's pumps keep it further out
      return v;
    }
    function pushFromBact(v, r) { const q = T1.copy(v).sub(BC).applyAxisAngle(Z, -ROT), ax = clamp(q.x, -BL, BL); T2.set(q.x - ax, q.y, q.z); const d = T2.length(); if (d >= r) return false;
      if (d < 1e-6) T2.set(0, -1, 0.3).normalize(); else T2.divideScalar(d); q.set(ax, 0, 0).addScaledVector(T2, r); v.copy(q.applyAxisAngle(Z, ROT).add(BC)); return true; }
    function targets() { const c = s.c, st = s.st; return { spread: st >= 1 ? 1 : 0, block: c === 0 && st === 2 ? 1 : 0, dead: (c === 0 && st === 2) || (c === 2 && st >= 1) ? 1 : 0, vin: c === 1 ? 1 : 0, copies: c === 1 ? COPIES[st] : 0, kids: c === 2 && st === 2 ? 1 : 0 }; }
    function animate(dt) {
      const g = targets(); s.spread = toward(s.spread, g.spread, dt * 0.55); s.block = toward(s.block, g.block, dt * 1.2);
      s.dead = toward(s.dead, s.c === 0 && s.block < 0.6 ? 0 : g.dead, dt * 0.6); s.kids = toward(s.kids, g.kids, dt * 0.45);
      if (s.c === 1 && (s.t > 1.6 || s.st > 0)) s.vin = toward(s.vin, 1, dt * (s.st > 0 ? 1.2 : 0.45));
      if (s.vin >= 1) s.copies = toward(s.copies, g.copies, dt * 1.6);
    }
    const settle = () => { const g = targets(); Object.assign(s, g); };   // jump every animation to where the stage leads (used by the test)

    function show() {
      const c = s.c, tm = s.clock;
      // blood flowing, with the antibiotic in it once it has been given
      for (let i = 0; i < RBC; i++) { const x = ((i * 0.27 + tm * 0.32) % 4.2) - 2.1; put(rbc, i, P.set(x, vy(x) + 0.07 * Math.sin(i * 2.1), VZ + 0.07 * Math.cos(i * 1.7)), rbcQ[i]); }
      rbc.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < FLOW; i++) { const x = ((i * 0.3 + 0.13 + tm * 0.32) % 4.2) - 2.1; put(flowM, i, P.set(x, vy(x) + 0.08 * Math.cos(i * 1.9), VZ + 0.06 * Math.sin(i * 2.3)), rbcQ[i], s.spread > 0 ? S1 : S0); }
      flowM.instanceMatrix.needsUpdate = true;
      sp.forEach((m, i) => { const p = clamp((s.spread * 1.6 - m.d) * 1.5); if (p <= 0) { put(spreadM, i, m.from, m.q, S0); return; }
        P.lerpVectors(m.from, m.to, ease(p)); P.x += 0.03 * Math.sin(tm * 0.8 + m.ph); P.z += 0.03 * Math.cos(tm * 0.7 + m.ph); put(spreadM, i, P, m.q); });
      spreadM.instanceMatrix.needsUpdate = true;
      molBig.position.copy(ball.p); molBig.rotation.set(0.5, tm * 0.6, 0.3);
      // the big bacterium: blue, or amber when changed; wall pieces go once its builders are blocked, and it turns grey as it dies
      const changed = c === 2, bd = c === 0 ? s.dead : 0;
      bact.visible = c !== 1; crowd.visible = c !== 1; kidM.visible = c === 2;
      const on = Math.round(tiles.length * (1 - 0.3 * clamp(s.block) - 0.55 * clamp(bd)));
      if (on !== tilesOn) { tilesOn = on; order.forEach((ti, r) => { if (r < on) tileM.setMatrixAt(ti, tiles[ti]); else { M.makeScale(0, 0, 0); tileM.setMatrixAt(ti, M); } }); tileM.instanceMatrix.needsUpdate = true; }
      tileMat.color.setHex(changed ? COL.amber : COL.wall).lerp(col.setHex(COL.dead), bd); memMat.color.setHex(changed ? COL.memA : COL.mem).lerp(col.setHex(COL.dead), bd);
      geneMat.color.setHex(changed ? COL.geneA : COL.gene); geneMat.opacity = 1 - 0.7 * bd; bact.scale.setScalar(1 - 0.06 * bd);
      pumpM.visible = changed; builderM.visible = true;
      const blocked = c === 0 && s.block > 0.5;
      builderPos.forEach((b, i) => { const ph = (tm * 0.55 + i / 3) % 1; P.copy(b.p).addScaledVector(b.n, 0.03 + 0.07 * ph); Q4.setFromUnitVectors(Z, b.n); put(strandM, i, P, Q4, blocked || bd > 0.3 ? S0 : T2.setScalar(1 - ph * 0.5));
        P.copy(b.p).addScaledVector(b.n, 0.05); put(blockM, i, P, Q4, blocked ? S1 : S0); });
      strandM.instanceMatrix.needsUpdate = true; blockM.instanceMatrix.needsUpdate = true;
      // the pump pushes antibiotic out through the wall, one molecule at a time
      const pumping = changed && s.st >= 1, ph = (tm * 0.8) % 1, pp = pumpAt[0];
      P.copy(pp.p).addScaledVector(pp.n, -0.08 + 0.4 * ph); put(pumpOut, 0, P, pp.q, pumping ? S1 : S0); pumpOut.instanceMatrix.needsUpdate = true;
      if (pumping && (ph < s.pumpPh || !s.pumpOn)) once('pump', blip(1800, true), pumpAtM, 0.12); s.pumpPh = ph; s.pumpOn = pumping;
      // the other bacteria: blue, grey as they die, or amber when changed (the changed one never dies)
      CROWD.forEach((_, i) => { const ch = changed && i === CHANGED; crowd.setColorAt(i, col.setHex(ch ? COL.amber : COL.wall).lerp(deadC, ch ? 0 : s.dead)); });
      crowd.instanceColor.needsUpdate = true;
      KIDS.forEach(([x, y, z, a], i) => { const g = clamp(s.kids * 1.6 - i * 0.12); put(kidM, i, P.set(x, y, z), Q4.setFromAxisAngle(Z, a), g > 0 ? T2.setScalar(0.55 + 0.45 * g) : S0); });
      kidM.instanceMatrix.needsUpdate = true;
      // the virus: outside, then inside our cell, where the copies are made
      vgroup.visible = c === 1; copyM.visible = c === 1;
      const e = ease(clamp(s.vin)); vgroup.position.lerpVectors(VS, VE, e); vgroup.position.z += 0.25 * Math.sin(Math.PI * e); vgroup.scale.setScalar(1 - 0.5 * e); vgroup.rotation.set(tm * 0.2, tm * 0.3, 0);
      coatMat.opacity = 0.5 - 0.15 * e; vat.copy(vgroup.position); vlab.copy(VS).add(T1.set(0.05, 0.1, 0.55));
      const whole = Math.floor(s.copies + 1e-9), frac = s.copies - whole;
      copyPos.forEach((p, i) => put(copyM, i, p, copyQ[i], i < whole ? S1 : i === whole && frac > 0 ? T2.setScalar(0.3 + 0.7 * frac) : S0));
      copyM.instanceMatrix.needsUpdate = true;
      if (c === 1 && whole > s.made) { s.made = whole; once('copy', blip(660), cellAt, 0.12); }
      if (c !== 1) s.made = 0;
      // the names and their lines
      ballLift.copy(ball.p).add(T1.set(0, 0, 0.42));
      let n = 0; for (const L of labels) { const v = L.show(); L.sp.visible = v; L.sp.position.copy(L.pos); if (!v || L.at === ball.p) continue;
        lines.put(n++, L.at); lines.put(n++, T1.copy(L.pos).add(T2.set(0, 0, -0.09))); }
      lines.flush(n);
    }

    return {
      hint: 'Grab the green medicine in the blood vessel and carry it to each germ. Press Hear it again to listen.',
      buttons: [{ label: () => 'Hear it again', act: () => press(stageNo()) },
                { label: () => CASES[s.c].next, act: () => { setCase((s.c + 1) % 3); press(stageNo()); } }],
      s, settle, labels,
      update(dt) {
        s.clock += dt; s.t += dt;
        if (ball.held && !s.started) { s.started = true; begin(); speak(stageNo()); }
        // one stage a frame: out of the blood vessel, then to the germ (or to the cell the virus is in)
        if (s.st === 0 && lifted(ball.p)) enter(1);
        else if (s.st === 1 && (s.c === 1 ? cellDist(ball.p) < 1.25 : bactDist(ball.p) < 0.6)) enter(2);
        if (s.c === 2 && s.st === 2 && !ball.held && pushFromBact(T1.copy(ball.p), 1.0)) { T1.sub(ball.p); const d = T1.length(); ball.p.addScaledVector(T1, Math.min(1, dt * 1.4 / Math.max(d, 1e-6))); }
        if (s.queue.length && s.clock >= s.voiceUntil) speak(s.queue.shift());
        animate(dt); show(); tick();
      },
      draw(x, W) {
        let tx = 44; x.font = '600 26px ' + SANS; x.textBaseline = 'middle';
        CASES.forEach((cs, i) => { const w = x.measureText(cs.name).width + 36; rounded(x, tx, 112, w, 46, 23); x.fillStyle = i === s.c ? '#23485a' : 'rgba(255,255,255,0.04)'; x.fill(); x.lineWidth = 2; x.strokeStyle = i === s.c ? '#29abca' : '#3a414d'; x.stroke();
          x.fillStyle = i === s.c ? '#e8eaee' : '#8d95a3'; x.fillText(cs.name, tx + 18, 136); tx += w + 12; });
        for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(W - 120 + i * 30, 135, 9, 0, 7); x.fillStyle = i <= s.st ? '#29abca' : '#3a414d'; x.fill(); }
        x.textBaseline = 'alphabetic'; const [text, todo] = CASES[s.c].stages[s.st]; s.shown = text;
        x.fillStyle = '#e8eaee'; x.font = '600 31px ' + SANS; x.fillText(CASES[s.c].title, 44, 208);
        x.fillStyle = '#c3c9d3'; x.font = '29px ' + SANS; let y = wrapText(x, text, 44, 258, W - 88, 39);
        x.fillStyle = '#7fd6ea'; x.font = '600 27px ' + SANS; wrapText(x, todo, 44, Math.max(y + 16, 470), W - 88, 36);
        x.fillStyle = '#8d95a3'; x.font = '21px ' + SANS; x.fillText('Not to scale. Educational use only. Not medical advice.', 44, 606);
      },
      reset() { setCase(0); s.queue.length = 0; s.voiceUntil = 0; if (s.started) speak(0); },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { const l = log.filter(e => e.kind === 'say'); return l.length ? l[l.length - 1].id : ''; }, clip = g => SLUG + '/' + clipId(g) + '.mp3';
        const drain = () => { s.voiceUntil = s.clock; T.step(); }, shownCount = m => { let n = 0; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); if (Math.abs(M.determinant()) > 1e-12) n++; } return n; };
        const same = (c, hex) => { const h = c.getHex(); return [16, 8, 0].every(b => Math.abs(((h >> b) & 255) - ((hex >> b) & 255)) <= 2); };
        const textOk = () => { T.step(2); return s.shown === CASES[s.c].stages[s.st][0]; };
        let texts = true;
        T.step(2); o.starts_with_bacteria = s.c === 0 && s.st === 0 && ball.p.distanceTo(START) < 1e-6 && shownCount(tileM) === tiles.length && !vgroup.visible && textOk();
        // the first grab starts the first clip; lifting the medicine out of the vessel is stage two, whose clip waits for the first to end
        s.started = false; s.flow = null; let n0 = log.length;
        T.dragTo(ball, new T.V3(-0.3, -0.7, 0.9));
        o.grab_plays_first_clip = log.slice(n0).some(e => e.id === clip(0)) && log.slice(n0).some(e => e.id === 'blood-flow');
        o.lift_reaches_stage_two = s.st === 1 && said() === clip(0) && s.queue[0] === 1; drain(); o.stage_two_clip_after_first = said() === clip(1);
        settle(); T.step(); o.antibiotic_spreads = sp.filter((m, i) => { spreadM.getMatrixAt(i, M); P.setFromMatrixPosition(M); return Math.hypot(P.y - vy(P.x), P.z - VZ) > 0.4; }).length === SPREAD && shownCount(flowM) === FLOW;
        texts = texts && textOk();
        T.dragTo(ball, BC.clone().add(new T.V3(0, -0.45, 0.25))); T.step(); drain();
        o.carry_to_bacterium = s.st === 2 && said() === clip(2) && texts && textOk();
        settle(); T.step(); crowd.getColorAt(0, col);
        o.wall_breaks_bacteria_die = shownCount(tileM) < tiles.length * 0.3 && shownCount(blockM) === 3 && shownCount(strandM) === 0 && same(col, COL.dead);
        n0 = log.length; T.press(0); o.hear_it_again = log.length === n0 + 1 && said() === clip(2) && s.st === 2;
        // a virus: it gets into our cell and copies are made; the medicine stays outside the cell and the copying goes on
        T.press(1); settle(); T.step();
        o.virus_case = s.c === 1 && s.st === 0 && said() === clip(3) && ball.p.distanceTo(START) < 1e-6 && !bact.visible && cellDist(vgroup.position) < 1 && shownCount(copyM) === COPIES[0] && textOk();
        T.dragTo(ball, new T.V3(0.2, -0.6, 0.9)); drain(); settle(); T.step(); o.virus_stage_two = s.st === 1 && said() === clip(4) && shownCount(copyM) === COPIES[1] && textOk();
        T.dragTo(ball, new T.V3(CX, CY, 0.5)); T.step(); drain(); settle(); T.step();
        o.virus_stage_three = s.st === 2 && said() === clip(5) && cellDist(ball.p) > 0.999 && shownCount(copyM) === COPIES[2] && textOk() && log.some(e => e.id === 'copy');
        // resistance: the plain bacteria die, the changed ones pump the medicine out and multiply
        T.press(1); settle(); T.step(); crowd.getColorAt(CHANGED, col);
        o.resistance_case = s.c === 2 && s.st === 0 && said() === clip(6) && same(col, COL.amber) && shownCount(kidM) === 0 && pumpM.visible && textOk();
        T.dragTo(ball, new T.V3(-0.3, -0.7, 0.9)); drain(); settle(); T.step(); crowd.getColorAt(0, col); const plainDead = same(col, COL.dead); crowd.getColorAt(CHANGED, col);
        o.resistance_plain_die = s.st === 1 && said() === clip(7) && plainDead && same(col, COL.amber) && shownCount(tileM) === tiles.length && textOk() && log.some(e => e.id === 'pump');
        T.dragTo(ball, BC.clone().add(new T.V3(0, -0.4, 0.3))); T.step(); drain(); settle(); T.step();
        const d0 = bactDist(ball.p); T.step(20);
        o.resistance_pump_and_spread = s.st === 2 && said() === clip(8) && shownCount(kidM) === KIDS.length && bactDist(ball.p) > d0 + 0.1 && textOk();
        // the button names the next case; Reset returns to the first stage of the bacteria and says its clip
        o.next_button_names = CASES.map(cs => cs.next).join('|') === 'Next: a virus|Next: resistance|Back to bacteria' && this.buttons[1].label() === 'Back to bacteria';
        this.reset(); T.step(2); o.reset_to_first = s.c === 0 && s.st === 0 && said() === clip(0) && ball.p.distanceTo(START) < 1e-6 && shownCount(kidM) === 0 && shownCount(tileM) === tiles.length && textOk();
        o.one_stage_a_frame = (() => { setCase(0); s.st = 0; ball.p.copy(BC).add(new V3(0, -0.45, 0.25)); T.step(); const a = s.st; T.step(); return a === 1 && s.st === 2; })();
        this.reset(); T.step();
        return o;
      },
    };
  },
};
