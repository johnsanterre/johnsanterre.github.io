// Insulin opens the cell. A muscle cell, cut open, lies under a small blood vessel, drawn at the scale of molecules.
// The patient carries an insulin key from the blood into a receptor (the lock); the receptor signals, and sugar doors
// rise from small bubbles inside the cell to its surface and let sugar in. The four stages are the flat page's:
// healthy, type 1, type 2 early and type 2 later. Schematic and not to scale; every sentence is from insulin-key/.
import { THREE, C, SANS, wrapText, clampBox, rng, rounded } from '../kit.js';
import { say, cue, tick } from '../sound.js';

const V3 = THREE.Vector3;
const clip = id => new URL('../audio/insulin-key/' + id + '.mp3', import.meta.url);
export const STAGES = [
  { name: 'Healthy', clip: 's1', col: '#58c4dd', title: 'Healthy: the key brings the doors up', locks: 3, nDoors: 6, sig: 1, blood: 4, islet: 3, pre: 0.62, post: 0.3,
    beta: 'beta cells make insulin', energy: 'sugar used for energy', steps: [
      'After a meal, food is broken down into sugar (glucose), which travels in the blood.',
      'The rise in blood sugar makes the pancreas release insulin. Insulin is made by beta cells, in clusters called islets.',
      'Insulin works like a key in a lock. It attaches to receptors on the surface of cells, mainly muscle and fat cells.',
      'The receptor sends a signal inside the cell. Sugar doors (glucose transporters) move up to the surface and carry sugar in.',
      'The cell uses the sugar for energy, and the blood sugar returns to a normal level.'] },
  { name: 'Type 1', clip: 's2', col: '#fc6255', title: 'Type 1: the key is missing', locks: 0, nDoors: 0, sig: 0, blood: 0, islet: 0, pre: 0.86, post: 0.86,
    beta: 'beta cells destroyed', energy: 'cell short of energy', steps: [
      'In type 1 diabetes, the immune system destroys the beta cells in the pancreas that make insulin.',
      'The body makes little or no insulin.',
      'Without insulin, sugar in the blood can’t get into the cells.',
      'The cells lack energy, and the blood sugar goes up.'] },
  { name: 'Type 2, early', clip: 's3', col: '#eb6834', title: 'Type 2, early: the cells respond poorly', locks: 3, nDoors: 2, sig: 0.35, blood: 10, islet: 7, pre: 0.64, post: 0.52,
    beta: 'beta cells make extra insulin', energy: 'less sugar for energy', steps: [
      'In type 2 diabetes, cells in muscle, fat and the liver don’t respond well to insulin. This is called insulin resistance.',
      'Less sugar gets into the cells, so more stays in the blood.',
      'The pancreas pumps out extra insulin to get more sugar into the cells.',
      'While blood sugar stays high, the pancreas keeps releasing more insulin.'] },
  { name: 'Type 2, later', clip: 's4', col: '#eb6834', title: 'Type 2, later: not enough keys', locks: 2, nDoors: 1, sig: 0.35, blood: 4, islet: 2, pre: 0.72, post: 0.8,
    beta: 'beta cells can’t keep up', energy: 'little sugar for energy', steps: [
      'Over time, the pancreas can’t keep up. It can’t make enough insulin for cells that respond poorly.',
      'Too much sugar stays in the blood, and not enough reaches the cells.',
      'The blood sugar keeps rising.'] },
];
// The muscle cell is a long cylinder along x; the small vessel runs along it above. Angle th is measured from the top, toward the viewer.
const FIB = { y: 0.15, z: -0.95, r: 1.05 }, CAP = { y: 0.25, z: 1.25, r: 0.42 };
export const RX = [-1.2, 0, 1.2], RTH = [-0.08, 0.04, -0.04];
export const DX = [-1.56, -0.84, -0.36, 0.36, 0.84, 1.56];
const DTH = DX.map((x, j) => RTH[j >> 1] + (j % 2 ? 0.03 : -0.03));
export const HOME_R = 0.74, UP_R = 1.04;
export const onFib = (x, th, r, out = new V3()) => out.set(x, FIB.y - r * Math.sin(th), FIB.z + r * Math.cos(th));
export const KEY_START = new V3(0.55, 0.2, 1.3);
const KS = 0.009, BOWUP = 17 * KS;
export const BOW = RX.map((x, i) => onFib(x, RTH[i], FIB.r + 0.35 + BOWUP));   // where the key's bow sits when it is in lock i
const DOCKPOS = RX.map((x, i) => onFib(x, RTH[i], FIB.r + 0.35));
// Which locks hold a key, which doors come up and where the blood sugar settles, for a stage and the lock the patient filled.
export function response(si, docked) {
  const S = STAGES[si], lock = [0, 0, 0], door = [0, 0, 0, 0, 0, 0];
  if (docked < 0 || !S.locks) return { lock, door, gauge: S.pre };
  const order = [docked].concat([0, 1, 2].filter(i => i !== docked)).slice(0, S.locks);
  order.forEach(i => { lock[i] = 1; });
  if (S.nDoors >= 6) order.forEach(i => { door[2 * i] = door[2 * i + 1] = 1; });
  else order.slice(0, S.nDoors).forEach(i => { door[2 * i] = 1; });
  return { lock, door, gauge: S.post };
}
const approach = (v, goal, dt, rate) => v < goal ? Math.min(goal, v + dt * rate) : Math.max(goal, v - dt * rate);
const frac = x => x - Math.floor(x), wrap = x => frac((x + 2) / 4) * 4 - 2, smooth = p => p * p * (3 - 2 * p);
// a thick part-cylinder along x: outer and inner skins, the two cut edges and the two ends
function shellGeo(x0, x1, yc, zc, r0, r1, a0, a1, nu = 40, nx = 6) {
  const pos = [], idx = [], P = (x, r, t) => [x, yc - r * Math.sin(t), zc + r * Math.cos(t)], T = u => a0 + (a1 - a0) * u, X = v => x0 + (x1 - x0) * v;
  const grid = (nu, nv, f) => { const b = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } };
  grid(nu, nx, (u, v) => P(X(v), r1, T(u))); grid(nu, nx, (u, v) => P(X(v), r0, T(u)));
  grid(1, nx, (u, v) => P(X(v), r0 + (r1 - r0) * u, a0)); grid(1, nx, (u, v) => P(X(v), r0 + (r1 - r0) * u, a1));
  grid(nu, 1, (u, v) => P(x0, r0 + (r1 - r0) * v, T(u))); grid(nu, 1, (u, v) => P(x1, r0 + (r1 - r0) * v, T(u)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// insulin as a key (the flat page's key outline), upright along z, flat to the viewer; origin at the middle of the shaft
function keyGeo() {
  const bow = new THREE.Shape(); bow.absarc(0, 17, 10, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 17, 4, 0, Math.PI * 2, true); bow.holes.push(hole);
  const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
  const g = new THREE.ExtrudeGeometry([bow, rect(-3.5, 9, 3.5, -25.5), rect(3, -13, 10, -17.2), rect(3, -19.5, 8.5, -23.5)], { depth: 4, bevelEnabled: true, bevelThickness: 1, bevelSize: 0.8, bevelSegments: 2, curveSegments: 18 });
  return g.translate(0, 0, -2).scale(KS, KS, KS).rotateX(Math.PI / 2);
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0.05 }, o));
const glowMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
// sound cues: a small click as the key goes into the lock, a soft rising note as a door reaches the surface
const click = (c, out) => { const t = c.currentTime + 0.02; [[1800, 0.5, 0], [950, 0.35, 0.05]].forEach(([f, v, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f;
  g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.07); o.connect(g); g.connect(out); o.start(t + d); o.stop(t + d + 0.1); }); return { stop() {} }; };
const pop = (c, out) => { const t = c.currentTime + 0.02, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(660, t + 0.14);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.6, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35); return { stop() {} }; };
const once = (name, maker, at, gain) => { const h = cue(name, maker, { at, gain }); setTimeout(() => h.stop(), 800); };

export default {
  id: 'insulin-key', group: 'Blood sugar', title: 'Insulin opens the cell', blurb: 'Carry insulin to a cell and watch the doors open.',
  create(k) {
    const R = rng(7), s = { stage: 0, docked: -1, started: false, t: 1.4, lockT: [0, 0, 0], lockV: [0, 0, 0], doorT: [0, 0, 0, 0, 0, 0], doorP: [0, 0, 0, 0, 0, 0], gauge: 0.62, gaugeT: 0.62, drawn: '', shown: { keys: 0, sugar: 0, cross: 0 } };
    const add = (geo, mat, p) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.copy(p); return k.add(m); };
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; return k.add(m); };
    const dm = new THREE.Object3D(), col = new THREE.Color(), tv = new V3(), tw = new V3();
    const put = (m, i, p, sc, rx = 0, ry = 0, rz = 0) => { dm.position.copy(p); dm.rotation.set(rx, ry, rz); dm.scale.setScalar(sc); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); };

    // ---------- the muscle cell: membrane, cytoplasm, striated fibrils, nuclei under the membrane ----------
    const A0 = 150 * Math.PI / 180, A1 = 375 * Math.PI / 180;          // the cell is cut open toward the viewer between 15 and 150 degrees
    add(shellGeo(-2, 2, FIB.y, FIB.z, FIB.r - 0.06, FIB.r, A0, A1, 64), std(0xe9caae, { side: THREE.DoubleSide, roughness: 0.75 }));
    add(shellGeo(-2, 2, FIB.y, FIB.z, 0.02, FIB.r - 0.06, A0, A1, 48, 2), std(0xc6706b, { side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthWrite: false }));
    const sc = document.createElement('canvas'); sc.width = 8; sc.height = 32; const sx = sc.getContext('2d');
    sx.fillStyle = '#d98c84'; sx.fillRect(0, 0, 8, 32); sx.fillStyle = '#8e2f39'; sx.fillRect(0, 0, 8, 15); sx.fillStyle = '#6e2029'; sx.fillRect(0, 24, 8, 2);
    const stex = new THREE.CanvasTexture(sc); stex.wrapS = stex.wrapT = THREE.RepeatWrapping; stex.repeat.set(1, 34); stex.colorSpace = THREE.SRGBColorSpace;
    const fibPts = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const dy = (a + (b % 2) * 0.5) * 0.2, dz = b * 0.175, r = Math.hypot(dy, dz), th = Math.atan2(-dy, dz) * 180 / Math.PI;
      if (r <= 0.37 && (r < 0.12 || th < 8 || th > 158)) fibPts.push([dy, dz]); }
    const fibrils = inst(new THREE.CylinderGeometry(0.085, 0.085, 3.96, 10, 1, true).rotateZ(-Math.PI / 2), std(0xffffff, { map: stex, roughness: 0.8, side: THREE.DoubleSide }), fibPts.length);
    fibPts.forEach(([dy, dz], i) => put(fibrils, i, tv.set(0, FIB.y + dy, FIB.z + dz), 1));
    const NUC = [[-1.5, -60], [0.7, -80], [1.55, 200], [-0.6, 190]], nucl = inst(new THREE.SphereGeometry(1, 18, 12), std(0x8b5577, { roughness: 0.5 }), NUC.length);
    NUC.forEach(([x, a], i) => { const th = a * Math.PI / 180; dm.position.copy(onFib(x, th, FIB.r - 0.17)); dm.rotation.set(th, 0, 0); dm.scale.set(0.42, 0.13, 0.08); dm.updateMatrix(); nucl.setMatrixAt(i, dm.matrix); });

    // ---------- the small blood vessel, its wall made of lining cells with narrow gaps between them ----------
    const B0 = 140 * Math.PI / 180, B1 = 370 * Math.PI / 180, wallMat = std(0xd99886, { side: THREE.DoubleSide, roughness: 0.7 });
    [[-2, -1.23], [-1.17, -0.03], [0.03, 1.17], [1.23, 2]].forEach(([a, b]) => add(shellGeo(a, b, CAP.y, CAP.z, CAP.r - 0.05, CAP.r, B0, B1, 40, 3), wallMat));
    const lin = inst(new THREE.SphereGeometry(1, 16, 10), std(0x8b5577), 4);
    [-1.6, -0.6, 0.6, 1.6].forEach((x, i) => { dm.position.set(x, CAP.y + 0.3, CAP.z - 0.2); dm.rotation.set(-0.6, 0, 0); dm.scale.set(0.24, 0.05, 0.07); dm.updateMatrix(); lin.setMatrixAt(i, dm.matrix); });
    const fl = []; for (let i = 0; i < 6; i++) for (let x = -2; x < 2; x += 0.2) { const z = (q) => 0.32 + i * 0.08 + 0.04 * Math.sin(q * 2.3 + i); fl.push(x, -0.2 + i * 0.12, z(x), x + 0.2, -0.2 + i * 0.12, z(x + 0.2)); }
    k.add(k.segs(fl, 0xe7d3bd, 0.18));

    // ---------- things in the blood: red cells, sugar, insulin keys ----------
    const rbcGeo = new THREE.LatheGeometry([[0, -0.03], [0.08, -0.045], [0.15, -0.05], [0.18, 0], [0.15, 0.05], [0.08, 0.045], [0, 0.03]].map(p => new THREE.Vector2(p[0], p[1])), 20);
    const rbc = inst(rbcGeo, std(0xc0303a, { roughness: 0.45 }), 8), RBC = [];
    for (let i = 0; i < 8; i++) RBC.push({ x0: i * 0.5 + R() * 0.2, a: R() * 6.3, r: 0.1 + R() * 0.12, rx: R() * 3, rz: R() * 3 });
    const sugarGeo = new THREE.TorusGeometry(0.05, 0.02, 6, 6), sugar = inst(sugarGeo, std(0xf07a45, { emissive: 0x401000, roughness: 0.4 }), 58);
    const BS = [], FS = []; for (let i = 0; i < 30; i++) BS.push({ x0: R() * 4, a: R() * 6.3, r: R() * 0.26, ph: R() * 6 });
    for (let i = 0; i < 10; i++) FS.push({ p: new V3(-1.8 + i * 0.4 + R() * 0.15, -0.25 + R() * 0.75, 0.3 + R() * 0.38), ph: R() * 6 });
    const KG = keyGeo(), keyMat = std(0x2f7fdc, { roughness: 0.4, metalness: 0.2 });
    const keys = inst(KG, keyMat, 17), BK = []; for (let i = 0; i < 10; i++) BK.push({ x0: (i * 0.41 + 0.2) % 4, a: i * 2.1, r: 0.08 + (i * 0.07) % 0.18, ph: i * 1.3 });

    // ---------- receptors (the locks), keys in them, the doors and their bubbles, signals ----------
    const recMat = std(0x7d6cc0, { roughness: 0.5 }), recGroups = [], recGlow = [], dockKeys = [];
    RX.forEach((x, i) => {
      const g = new THREE.Group(); g.position.copy(onFib(x, RTH[i], FIB.r)); g.rotation.x = RTH[i]; k.add(g); recGroups.push(g);
      for (const sd of [-1, 1]) {
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10).rotateX(Math.PI / 2).translate(sd * 0.06, 0, -0.06), recMat));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(sd * 0.06, 0, 0.08), new V3(sd * 0.19, 0, 0.24), new V3(sd * 0.17, 0, 0.4), new V3(sd * 0.11, 0, 0.45)]), 16, 0.045, 8), recMat));
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), recMat); lobe.position.set(sd * 0.09, 0, -0.27); g.add(lobe);
      }
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), glowMat()); gl.material.color.set(0xffb347); gl.material.opacity = 0; gl.position.set(0, 0, -0.27); g.add(gl); recGlow.push(gl);
      const dk = add(KG, keyMat); dk.rotation.x = RTH[i]; dk.visible = false; dockKeys.push(dk);
    });
    const doorGeo = new THREE.LatheGeometry([[0.04, -0.17], [0.09, -0.17], [0.115, -0.08], [0.115, 0.08], [0.09, 0.17], [0.04, 0.17], [0.055, 0], [0.04, -0.17]].map(p => new THREE.Vector2(p[0], p[1])), 18).rotateX(Math.PI / 2);
    const doorMat = std(0x22a77a, { roughness: 0.45 }), vesGeo = new THREE.SphereGeometry(0.17, 18, 12);
    const DOORS = DX.map((x, j) => { const d = add(doorGeo, doorMat); d.rotation.x = DTH[j]; const v = add(vesGeo, std(0xf6e2cf, { transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.3 })); return { d, v }; });
    const SPX = [[-0.6, -0.1], [0.6, 0.08], [-1.85, -0.05]];
    SPX.forEach(([x, th]) => { const p = onFib(x, th, 0.55); add(vesGeo, std(0xf6e2cf, { transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.3 }), p).scale.setScalar(0.8); const d = add(doorGeo, doorMat, p); d.rotation.x = th; d.scale.setScalar(0.62); });
    const SIG = DX.map((x, j) => { const i = j >> 1, a = onFib(RX[i] + (j % 2 ? 0.09 : -0.09), RTH[i], FIB.r - 0.27), b = onFib(x, DTH[j], HOME_R + 0.1), m = onFib((RX[i] + x) / 2, RTH[i], HOME_R - 0.12);
      const curve = new THREE.QuadraticBezierCurve3(a, m, b), mesh = add(new THREE.TubeGeometry(curve, 16, 0.012, 6), new THREE.MeshBasicMaterial({ color: 0xe9a531, transparent: true, opacity: 0 })); return { curve, mesh }; });
    const dots = inst(new THREE.SphereGeometry(0.035, 10, 8), glowMat(), 12), glows = inst(new THREE.SphereGeometry(0.075, 12, 8), glowMat(), 18);
    for (let i = 0; i < 18; i++) glows.setColorAt(i, col.setRGB(0, 0, 0)); for (let i = 0; i < 12; i++) dots.setColorAt(i, col.setRGB(0, 0, 0));
    // sugar crossing: from the blood, through a gap in the vessel wall, across the fluid, through an open door, then used inside
    const CROSS = []; DX.forEach((x, j) => { const gx = RX[j >> 1]; for (let q = 0; q < 3; q++) CROSS.push({ j, q, P: [new V3(gx - 0.3 + q * 0.2 + (j % 2) * 0.1, CAP.y - 0.05, CAP.z + 0.02 * q), new V3(gx, CAP.y + 0.05, CAP.z - CAP.r + 0.02),
      onFib(x, DTH[j], FIB.r + 0.3), onFib(x, DTH[j], FIB.r - 0.2), onFib(x + (q - 1) * 0.12, DTH[j], FIB.r - 0.55)] }); });
    const W8 = [0.3, 0.22, 0.16, 0.32];

    // ---------- the islet, magnified, where beta cells make the keys ----------
    const ISL = new V3(-1.3, 1.35, 1.95);
    add(new THREE.SphereGeometry(0.34, 24, 16), std(0xf1cfbc, { transparent: true, opacity: 0.28, depthWrite: false }), ISL);
    add(new THREE.TorusGeometry(0.42, 0.025, 10, 48).rotateX(Math.PI / 2), std(0x3d3431, { roughness: 0.4, metalness: 0.4 }), ISL);
    const BETA = []; for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, th = Math.acos(1 - 2 * u), ph = i * 2.4; BETA.push(new V3(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)).multiplyScalar(0.2).add(ISL)); }
    const betaMat = std(0xefc6b1, { transparent: true, roughness: 0.6 }), granMat = std(0x2f78d0, { transparent: true }), beta = inst(new THREE.SphereGeometry(0.085, 14, 10), betaMat, 12), gran = inst(new THREE.SphereGeometry(0.02, 6, 4), granMat, 48);
    const GR = []; BETA.forEach((b, i) => { for (let q = 0; q < 4; q++) GR.push(new V3(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(0.07).add(b)); });
    GR.forEach((p, i) => put(gran, i, p, 1));
    const imm = inst(new THREE.SphereGeometry(0.075, 14, 10), std(0x9583c7, { roughness: 0.5 }), 8), IMMP = [];
    for (let i = 0; i < 8; i++) IMMP.push(BETA[i].clone().lerp(BETA[(i + 5) % 12], 0.5).sub(ISL).multiplyScalar(1.6).add(ISL));
    const ISLOUT = ISL.clone().add(new V3(0.45, -0.6, -0.42));

    // ---------- the sugar gauge, with no numbers ----------
    const GP = new V3(1.85, -1.1, 0.75), GH = 1.2;
    add(new THREE.CylinderGeometry(0.1, 0.1, GH + 0.06, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, GH / 2), std(0xffffff, { transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), GP);
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 20).rotateX(Math.PI / 2), std(0x5a606b), GP);
    const fill = add(new THREE.CylinderGeometry(0.075, 0.075, 1, 20).rotateX(Math.PI / 2).translate(0, 0, 0.5), std(0xeb6834, { emissive: 0x401000 }), GP);
    add(new THREE.TorusGeometry(0.13, 0.012, 6, 32), new THREE.MeshBasicMaterial({ color: 0xe8eaee }), tv.copy(GP).setZ(GP.z + 0.3 * GH));

    // ---------- labels: text on a dark tag, hidden when the model stands in front of it ----------
    const tag = (text, color, p, anchor = 0.5, h = 0.15) => {
      const c = document.createElement('canvas'), x = c.getContext('2d'), F = '500 40px ' + SANS; x.font = F; const w = Math.ceil(x.measureText(text).width) + 36; c.width = w; c.height = 64;
      x.font = F; rounded(x, 2, 2, w - 4, 60, 14); x.fillStyle = 'rgba(12,14,18,0.74)'; x.fill(); x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 18, 34);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.renderOrder = 10; sp.center.set(anchor, 0.5);
      sp.scale.set(h * w / 64, h, 1); sp.userData.base = sp.scale.clone(); sp.position.copy(p); return k.add(sp);
    };
    const W = '#e8eaee', G = '#b9bfc9', WARN = '#ff8a7a', lead = [];
    const leader = (a, b) => lead.push(a.x, a.y, a.z, b.x, b.y, b.z);
    tag('an islet in the pancreas, magnified', W, new V3(-0.78, 1.35, 2.28), 0);
    const betaL = STAGES.map((S, n) => tag(S.beta, n === 1 || n === 3 ? WARN : W, new V3(-0.78, 1.35, 2.07), 0));
    const immL = tag('immune cells attack them', WARN, new V3(-0.78, 1.35, 1.86), 0);
    tag('small blood vessel', W, new V3(-1.98, -1.0, 0.62), 0); leader(new V3(-1.98, -1.0, 0.62), new V3(-1.75, CAP.y - CAP.r * Math.sin(140 * Math.PI / 180), CAP.z + CAP.r * Math.cos(140 * Math.PI / 180)));
    tag('receptor: the lock', W, new V3(-0.8, -1.0, 0.72), 0); leader(new V3(-0.8, -1.0, 0.72), onFib(RX[0] + 0.12, RTH[0], FIB.r + 0.32));
    const doorL = [tag('sugar door (glucose transporter)', W, new V3(0.1, -1.2, -0.3), 0), tag('sugar doors stay inside the cell', WARN, new V3(0.1, -1.2, -0.3), 0)];
    const doorLead = k.dyn(2, 0xe8eaee, 0.7);
    tag('spare doors wait in small bubbles', W, new V3(-1.7, -1.2, -0.72), 0); leader(new V3(-1.7, -1.2, -0.72), onFib(SPX[2][0], SPX[2][1], 0.55));
    tag('nucleus', W, new V3(0.95, -1.2, -1.42), 0); leader(new V3(0.95, -1.2, -1.42), onFib(1.55, 200 * Math.PI / 180, FIB.r - 0.2));
    tag('muscle cell', W, new V3(-1.95, -1.2, -1.42), 0, 0.18);
    const energyL = STAGES.map((S, n) => tag(S.energy, n ? WARN : W, new V3(-0.25, -1.2, -1.02), 0));
    tag('sugar in the blood', W, new V3(2.0, -1.1, GP.z + GH + 0.2), 1); tag('normal', G, new V3(1.68, -1.1, GP.z + 0.3 * GH), 1, 0.13);
    k.add(k.segs(lead, 0xe8eaee, 0.6));

    // ---------- the two handles: the key the patient carries, and the stage rail ----------
    const keyH = k.handle(KEY_START, C.yellow, { radius: 0.13, constrain: v => clampBox(v), onRelease: h => {
      let best = -1, bd = 0.42; BOW.forEach((b, i) => { const d = h.p.distanceTo(b); if (d < bd) { bd = d; best = i; } }); if (best >= 0) dock(best); } });
    const carried = add(KG, keyMat);
    const rail = k.rail(new V3(-1.5, -1.75, -1.95), new V3(1.5, -1.75, -1.95));
    const railH = k.handle(rail.at(0), C.teal, { radius: 0.13, constrain: rail.constrain, onRelease: h => h.p.copy(rail.at(s.stage / 3)) });
    const stops = inst(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9aa3b2 }), 4); for (let i = 0; i < 4; i++) put(stops, i, rail.at(i / 3), 1);
    const stageL = STAGES.map((S, n) => tag(S.name, W, rail.at(n / 3).add(new V3(0, 0, -0.27))));

    function retarget() { const r = response(s.stage, s.docked); s.lockT = r.lock; s.doorT = r.door; s.gaugeT = r.gauge; k.dirty(); }
    function dock(i) { s.docked = i; keyH.p.copy(BOW[i]); s.lockV[i] = 1; retarget(); once('key-click', click, recGroups[i], 0.3); }
    function setStage(n, moveRail) {
      s.stage = n; s.docked = -1; s.started = true; const S = STAGES[n];
      if (moveRail) railH.p.copy(rail.at(n / 3));
      if (S.locks) { keyH.p.copy(KEY_START); keyH.mesh.visible = true; } else { keyH.p.set(0, 0, 1e4); keyH.mesh.visible = false; }
      retarget(); say(clip(S.clip));
    }
    function settle() { s.lockV = s.lockT.slice(); s.doorP = s.doorT.slice(); if (s.docked >= 0) s.lockV[s.docked] = 1; s.gauge = s.gaugeT; }

    function pose() {
      const t = s.t, S = STAGES[s.stage];
      // blood: red cells, sugar and keys drift along the vessel
      RBC.forEach((c, i) => put(rbc, i, tv.set(wrap(c.x0 + 0.22 * t), CAP.y + c.r * Math.cos(c.a + 0.3 * t), CAP.z + c.r * Math.sin(c.a + 0.3 * t)), 1, c.rx + 0.4 * t, 0, c.rz));
      const nB = Math.round(s.gauge * 30), nF = Math.round(s.gauge * 10); let nS = 0;
      BS.forEach((b, i) => { put(sugar, i, tv.set(wrap(b.x0 + 0.3 * t), CAP.y + b.r * Math.cos(b.a + t), CAP.z + b.r * Math.sin(b.a + t)), i < nB ? 1 : 0, b.ph + t, b.ph, 0); if (i < nB) nS++; });
      FS.forEach((f, i) => put(sugar, 30 + i, tv.set(f.p.x + 0.06 * Math.sin(0.5 * t + f.ph), f.p.y, f.p.z + 0.04 * Math.cos(0.6 * t + f.ph)), i < nF ? 1 : 0, f.ph + 0.4 * t, f.ph, 0));
      let nK = 0; BK.forEach((b, i) => { const on = i < S.blood; put(keys, i, tv.set(wrap(b.x0 + 0.2 * t), CAP.y + b.r * Math.cos(b.a + 0.5 * t), CAP.z + b.r * Math.sin(b.a + 0.5 * t)), on ? 0.55 : 0, Math.sin(t + b.ph) * 0.4, 0, b.ph + 0.3 * t); if (on) nK++; });
      // keys leaving the islet
      for (let i = 0; i < 7; i++) { const u = frac(t / 4.2 + i / 7), on = i < S.islet; tv.copy(BETA[(i * 5) % 12]).lerp(ISLOUT, u); put(keys, 10 + i, tv, on ? 0.4 * Math.min(1, u / 0.1, (1 - u) / 0.15) : 0, 0, 0, -0.9 + u * 0.4); }
      keys.instanceMatrix.needsUpdate = true;
      // beta cells and the immune cells that attack them in type 1
      betaMat.opacity = granMat.opacity = s.stage === 1 ? 0.16 : 1;
      BETA.forEach((b, i) => put(beta, i, b, s.stage === 2 ? 1 + 0.08 * Math.sin(6 * t + i) : 1));
      IMMP.forEach((p, i) => put(imm, i, p, s.stage === 1 ? 1 : 0));
      // keys in the locks, the receptor's glow and the signal to its doors
      dockKeys.forEach((dk, i) => { const v = s.lockV[i]; dk.visible = i !== s.docked && v > 0.01; dk.position.copy(DOCKPOS[i]).lerp(tw.copy(DOCKPOS[i]).sub(onFib(RX[i], RTH[i], FIB.r, tv)).multiplyScalar(2.6).add(DOCKPOS[i]), 1 - v); });
      if (s.docked >= 0) { carried.position.copy(DOCKPOS[s.docked]); carried.rotation.x = RTH[s.docked]; } else { carried.position.copy(keyH.p).z -= BOWUP; carried.rotation.x = 0; }
      carried.visible = keyH.mesh.visible;
      const on = i => (s.lockV[i] > 0.95 ? S.sig : 0);
      recGlow.forEach((g, i) => { g.material.opacity = on(i) * (0.55 + 0.35 * Math.sin(3 * t + i)); });
      SIG.forEach((sg, j) => { const o = on(j >> 1); sg.mesh.material.opacity = 0.9 * o; for (let q = 0; q < 2; q++) { const ph = frac(0.45 * t + q * 0.5 + j * 0.17); sg.curve.getPoint(ph, tv); put(dots, 2 * j + q, tv, 1); const a = o * Math.sin(ph * Math.PI); dots.setColorAt(2 * j + q, col.setRGB(a, 0.75 * a, 0.3 * a)); } });
      // doors: 0 waits inside in its bubble, 1 sits in the membrane; the bubble merges into the membrane as the door arrives
      DOORS.forEach((D, j) => { const e = smooth(s.doorP[j]), r = HOME_R + (UP_R - HOME_R) * e; onFib(DX[j], DTH[j], r, D.d.position); D.d.scale.setScalar(0.75 + 0.25 * e);
        onFib(DX[j], DTH[j], r, D.v.position); D.v.scale.setScalar(1 - 0.5 * e); D.v.material.opacity = 0.4 * Math.max(0, 1 - 1.4 * e); });
      // sugar through the open doors, then a glow where it is used for energy
      let nC = 0; CROSS.forEach((c, i) => { const open = s.doorP[c.j] > 0.98 ? 1 : 0, u = frac(t / 3.6 + c.q / 3 + c.j * 0.13); let acc = 0, g = 0; while (g < 3 && u > acc + W8[g]) { acc += W8[g]; g++; }
        const v = Math.min(1, (u - acc) / W8[g]); tv.copy(c.P[g]).lerp(c.P[g + 1], v); const sc = open * (u < 0.05 ? u / 0.05 : 1) * (g === 3 ? 1 - 0.7 * v : 1);
        put(sugar, 40 + i, tv, sc, u * 6, u * 3, 0); put(glows, i, tv, 1); const a = open * (g === 3 ? Math.sin(v * Math.PI) * 0.6 : 0); glows.setColorAt(i, col.setRGB(a, 0.7 * a, 0.3 * a)); nC += open; });
      sugar.instanceMatrix.needsUpdate = true; for (const m of [rbc, beta, imm, dots, glows]) m.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = glows.instanceColor.needsUpdate = true;
      s.shown.keys = nK; s.shown.sugar = nS; s.shown.cross = nC;
      fill.scale.z = Math.max(1e-3, s.gauge * GH);
      // labels for this stage
      betaL.forEach((l, n) => { l.visible = n === s.stage; }); immL.visible = s.stage === 1;
      energyL.forEach((l, n) => { l.visible = n === s.stage && (s.docked >= 0 || !S.locks); });
      doorL[0].visible = !!S.locks; doorL[1].visible = !S.locks;
      doorLead.put(0, tv.set(0.1, -1.2, -0.3)); doorLead.put(1, DOORS[3].d.position); doorLead.flush();
      stageL.forEach((l, n) => l.scale.copy(l.userData.base).multiplyScalar(n === s.stage ? 1.3 : 1));
    }

    const api = {
      get hint() { const S = STAGES[s.stage]; if (!S.locks) return 'Type 1: little or no insulin to carry. Slide the teal ball, or press Next stage.';
        return s.docked < 0 ? 'Take the yellow ball and carry its blue key down into a purple lock on the cell.' : 'Watch the green doors. Pull the key out, or slide the teal ball to the next stage.'; },
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; say(clip(STAGES[s.stage].clip)); } },
                { label: () => 'Next stage', act: () => setStage((s.stage + 1) % 4, true) }],
      s, settle,
      update(dt) {
        tick(); s.t += dt;
        const st = Math.round(rail.t(railH.p) * 3); if (st !== s.stage) setStage(st, false);
        if (!s.started && (keyH.held || railH.held)) { s.started = true; say(clip(STAGES[s.stage].clip)); }
        if (keyH.held && s.docked >= 0) { s.docked = -1; retarget(); }
        for (let i = 0; i < 3; i++) s.lockV[i] = i === s.docked ? 1 : approach(s.lockV[i], s.lockT[i], dt, 1.0);
        for (let j = 0; j < 6; j++) { const b = s.doorP[j]; s.doorP[j] = approach(b, s.doorT[j], dt, 0.7); if (b < 0.98 && s.doorP[j] >= 0.98) once('door-open', pop, DOORS[j].d, 0.18); }
        s.gauge = approach(s.gauge, s.gaugeT, dt, 0.15);
        pose();
      },
      draw(x, W) {
        const S = STAGES[s.stage]; x.textAlign = 'left';
        x.font = '600 30px ' + SANS; x.fillStyle = S.col; let y = wrapText(x, S.title, 44, 136, W - 88, 38) + 8;
        x.font = '23px ' + SANS; x.fillStyle = '#c3c9d3';
        S.steps.forEach((t, i) => { x.fillText((i + 1) + '.', 44, y); y = wrapText(x, t, 78, y, W - 122, 30) + 8; });
        // the key to the three things that move, which no leader line can follow
        const ly = 556; x.font = '23px ' + SANS;
        x.fillStyle = '#f07a45'; x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; x.lineTo(58 + 13 * Math.cos(a), ly - 8 + 13 * Math.sin(a)); } x.fill();
        x.fillStyle = '#c3c9d3'; x.fillText('sugar (glucose)', 80, ly);
        x.fillStyle = '#2f7fdc'; x.beginPath(); x.arc(276, ly - 14, 8, 0, 7); x.fill(); x.fillRect(272, ly - 8, 8, 20); x.fillRect(280, ly + 2, 7, 4);
        x.fillStyle = '#c3c9d3'; x.fillText('insulin, the key', 298, ly);
        x.fillStyle = '#c0303a'; x.beginPath(); x.ellipse(506, ly - 8, 15, 10, 0, 0, 7); x.fill();
        x.fillStyle = '#c3c9d3'; x.fillText('red blood cell', 530, ly);
        x.font = '20px ' + SANS; x.fillStyle = '#8d95a3'; x.fillText('Educational use only. Not medical advice.', 44, 606);
        s.drawn = S.title;
      },
      reset() { s.stage = 0; s.docked = -1; s.started = false; s.t = 1.4; keyH.p.copy(KEY_START); keyH.mesh.visible = true; railH.p.copy(rail.at(0)); retarget(); settle(); pose(); },
      test(T) {
        const o = {}, log = window.__sound.log, says = from => log.slice(from).filter(e => e.kind === 'say').map(e => e.id), cues = from => log.slice(from).filter(e => e.kind === 'cue').map(e => e.id);
        const rad = p => Math.hypot(p.y - FIB.y, p.z - FIB.z), up = () => DOORS.map(D => T.near(rad(D.d.position), UP_R)), home = () => DOORS.every(D => T.near(rad(D.d.position), HOME_R));
        const filled = () => [0, 1, 2].filter(i => i === s.docked ? carried.position.distanceTo(DOCKPOS[i]) < 1e-6 : dockKeys[i].visible && dockKeys[i].position.distanceTo(DOCKPOS[i]) < 1e-6).length;
        T.step(2);
        o.starts_healthy = s.stage === 0 && s.docked < 0 && home() && keyH.p.distanceTo(KEY_START) < 1e-6 && s.shown.keys === 4 && s.drawn === STAGES[0].title;
        let n = log.length; o.drag_free = T.dragTo(keyH, new V3(-0.8, -0.3, 0.9)) && s.docked < 0 && T.near(keyH.p.x, -0.8) && says(n).join() === 'insulin-key/s1.mp3';
        n = log.length; T.dragTo(keyH, BOW[1].clone().add(new V3(0.15, -0.1, 0.12))); T.step();
        o.key_docks = s.docked === 1 && keyH.p.distanceTo(BOW[1]) < 1e-6 && carried.position.distanceTo(DOCKPOS[1]) < 1e-6 && cues(n).includes('key-click');
        const g0 = s.gauge; T.step(30); const r30 = DOORS.map(D => rad(D.d.position));
        o.doors_rising = r30.every(r => r > HOME_R + 0.04 && r < UP_R - 0.04) && s.gauge < g0 - 0.05;
        settle(); T.step(2);
        o.healthy_six_doors = up().every(Boolean) && filled() === 3 && T.near(fill.scale.z, 0.3 * GH) && s.shown.cross > 0;
        n = log.length; o.rail_type1 = T.dragTo(railH, rail.at(1 / 3).add(new V3(0.05, 0, 0))) && s.stage === 1 && T.near(railH.p.x, rail.at(1 / 3).x) && says(n).includes('insulin-key/s2.mp3');
        settle(); T.step(2);
        o.type1_no_key = keyH.p.z > 1e3 && !carried.visible && s.shown.keys === 0 && home() && filled() === 0 && T.near(fill.scale.z, 0.86 * GH) && s.shown.cross === 0 && s.drawn === STAGES[1].title && immL.visible;
        n = log.length; T.dragTo(railH, rail.at(2 / 3)); const k2 = s.stage === 2 && says(n).includes('insulin-key/s3.mp3') && keyH.p.distanceTo(KEY_START) < 1e-6 && keyH.mesh.visible;
        T.step(); T.dragTo(keyH, BOW[0]); settle(); T.step(2);
        o.type2_early = k2 && s.docked === 0 && s.shown.keys === 10 && up().filter(Boolean).length === 2 && filled() === 3 && T.near(fill.scale.z, 0.52 * GH) && s.drawn === STAGES[2].title;
        n = log.length; T.dragTo(railH, rail.at(1)); const k3 = s.stage === 3 && says(n).includes('insulin-key/s4.mp3');
        T.dragTo(keyH, BOW[2]); settle(); T.step(2); const u3 = up();
        o.type2_later = k3 && s.docked === 2 && u3.filter(Boolean).length === 1 && u3[4] && filled() === 2 && s.shown.keys === 4 && fill.scale.z > 0.52 * GH + 0.1 && s.drawn === STAGES[3].title;
        n = log.length; T.press(0); o.hear_again = says(n).join() === 'insulin-key/s4.mp3' && s.stage === 3;
        T.dragTo(keyH, new V3(0.5, -0.5, 1.2)); settle(); T.step(2); o.pull_out = s.docked < 0 && home() && filled() === 0;
        n = log.length; T.press(1); T.step(2); o.next_wraps = s.stage === 0 && says(n).join() === 'insulin-key/s1.mp3' && railH.p.distanceTo(rail.at(0)) < 1e-6 && s.drawn === STAGES[0].title;
        T.press(1); api.reset(); T.step(2); o.reset_first = s.stage === 0 && s.docked < 0 && !s.started && keyH.p.distanceTo(KEY_START) < 1e-6 && railH.p.distanceTo(rail.at(0)) < 1e-6 && home() && s.shown.keys === 4;
        return o;
      },
    };
    retarget(); settle(); pose();
    return api;
  },
};
