// PCSK9 and the LDL receptor: the edge of one liver cell, greatly enlarged and cut open, with the blood above it.
// LDL receptors make a round trip: they catch LDL at the surface, carry it in, let it go and come back. PCSK9 sends a
// receptor to be broken down instead, and the two medicines on the flat page keep more receptors coming back.
// The patient carries an LDL particle to a receptor by hand and slides a ball along the front rail through the stages.
import { THREE, C, css, SANS, rng, wrapText } from '../kit.js';
import { say, cue, tick, stopAll } from '../sound.js';
const V3 = THREE.Vector3;
export const T_LOOP = 18, N = 12, ZS = 0.35, PIT = 1.2;
// The outer face of the cell membrane: a gentle ripple and the small pit where receptors are pulled in.
export const zSurf = (x, y) => ZS + 0.015 * Math.sin(3 * x + 1) * Math.cos(2.5 * y) - 0.3 * Math.exp(-((x - PIT) ** 2 + y * y) / 0.022);
// Where a receptor is on its round trip, as a share of one trip: along the surface to A, pulled in to B, docked to C,
// then back to the surface (or, carrying PCSK9, to the breakdown sac by E, gone at BREAK). New receptors emerge at EMERGE.
export const U = { A: 0.42, B: 0.56, C: 0.60, E: 0.70, BREAK: 0.72, EMERGE: 0.15, CATCH0: 0.20, CATCH1: 0.28, ATTACH0: 0.30, ATTACH1: 0.36, DROP: 0.58, GONE: 0.66 };
// true when a phase going from a to b (it may wrap past 1) passes c
export const crossed = (a, b, c) => a <= b ? a < c && b >= c : a < c || b >= c;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const LANES = [-0.55, 0.15, -0.25, 0.5, -0.45, 0.3, 0.0, -0.12, 0.6, -0.35, 0.42, 0.06];
// The flat page's three cases in its order; its first case is shown in two parts (the round trip, then PCSK9).
// Counts are the flat page's drawing choices: the receptors that carry PCSK9, PCSK9 free or held in the blood,
// PCSK9 leaving the cell, and LDL particles left in the blood.
export const STAGES = [
  { name: 'No PCSK9 medicine: the round trip', short: 'Round trip', color: '#7fb4f0', tags: [], freePc: 0, heldPc: 0, made: 0, ldl: 14, cut: false,
    steps: ['LDL receptors on the liver cell catch LDL from the blood.', 'Each receptor carries its LDL into the cell, where the LDL is broken down to release cholesterol.', 'The receptor then goes back to the surface to catch more.'] },
  { name: 'No PCSK9 medicine: PCSK9 attaches', short: 'PCSK9 attaches', color: '#ff8a7a', tags: [0, 2, 3, 5, 7, 8, 10], freePc: 6, heldPc: 0, made: 3, ldl: 14, cut: false,
    steps: ['The liver also makes a protein called PCSK9. PCSK9 attaches to receptors on the surface, and the cell breaks those receptors down instead.', 'Fewer receptors come back, so more LDL stays in the blood.'] },
  { name: 'With the antibody medicine', short: 'Antibody', color: '#7fe0b4', tags: [], freePc: 0, heldPc: 6, made: 3, ldl: 6, cut: false,
    steps: ['The antibody medicine (evolocumab, alirocumab) is a protein that latches onto PCSK9 in the blood.', 'PCSK9 held this way cannot attach to the receptors.', 'Fewer receptors are broken down, so more of them come back to the surface.', 'More receptors clear more LDL from the blood, so less LDL is left in the blood.'] },
  { name: 'With inclisiran', short: 'Inclisiran', color: '#b9a6f5', tags: [], freePc: 1, heldPc: 0, made: 1, ldl: 6, cut: true,
    steps: ["Inclisiran works inside the liver cell. It breaks down the cell's instructions for making PCSK9 (the mRNA).", 'With the instructions broken down, less PCSK9 reaches the blood.', "More receptors are recycled back to the cell's surface.", 'More receptors take up more LDL, so less LDL is left in the blood.'] },
];
const clipUrl = n => new URL('../audio/pcsk9/s' + (n + 1) + '.mp3', import.meta.url);
// Several geometries joined into one, so a receptor or an antibody is a single instanced shape.
function merge(list) {
  const pos = [], nor = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// A Y: a stem through the membrane and two arms that cradle an LDL particle at height 0.31.
function yGeo(s = 1) {
  const arm = a => new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8).rotateX(Math.PI / 2).translate(0, 0, 0.07).rotateY(a).translate(0, 0, 0.2);
  return merge([new THREE.CylinderGeometry(0.022, 0.026, 0.2, 10).rotateX(Math.PI / 2).translate(0, 0, 0.1), arm(0.55), arm(-0.55), new THREE.SphereGeometry(0.03, 10, 8).translate(0, 0, 0.2)]).scale(s, s, s);
}
export default {
  id: 'pcsk9', group: 'Heart and blood vessels', title: 'PCSK9 and the LDL receptor', blurb: 'Hand LDL to a liver cell and see PCSK9 at work.',
  create(k) {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0 }, o));
    const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return k.add(m); };
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return k.add(m); };
    const hide = new THREE.MeshBasicMaterial({ visible: false });
    // ---- the cell, cut open: inner walls seen from any side (the near walls drop away), and the membrane on top
    const CZ0 = -1.6, CZ1 = ZS - 0.07, wall = std(0xf0d2c6, { roughness: 0.95, side: THREE.BackSide });
    add(new THREE.BoxGeometry(3.8, 2, CZ1 - CZ0), [wall, wall, wall, wall, hide, wall], 0, 0, (CZ0 + CZ1) / 2);
    const bloodWall = std(0x9b3a40, { side: THREE.BackSide, transparent: true, opacity: 0.32, depthWrite: false });
    add(new THREE.BoxGeometry(3.8, 2, 1.2), [bloodWall, bloodWall, bloodWall, bloodWall, hide, hide], 0, 0, ZS + 0.6);
    const sheet = (dz, color) => { const g = new THREE.PlaneGeometry(3.8, 2, 76, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, zSurf(p.getX(i), p.getY(i)) + dz); g.computeVertexNormals(); return add(g, std(color, { roughness: 0.6, side: THREE.DoubleSide })); };
    sheet(0, 0xe7a49a); sheet(-0.06, 0xc98783);
    { const ring = [], e = []; for (let i = 0; i <= 38; i++) ring.push([-1.9 + i * 0.1, -1]); for (let i = 1; i <= 20; i++) ring.push([1.9, -1 + i * 0.1]); for (let i = 1; i <= 38; i++) ring.push([1.9 - i * 0.1, 1]); for (let i = 1; i <= 20; i++) ring.push([-1.9, 1 - i * 0.1]);
      for (let i = 0; i + 1 < ring.length; i++) { const [a, b] = [ring[i], ring[i + 1]], za = zSurf(a[0], a[1]), zb = zSurf(b[0], b[1]); e.push(a[0], a[1], za, b[0], b[1], zb, b[0], b[1], zb - 0.06, a[0], a[1], za, b[0], b[1], zb - 0.06, a[0], a[1], za - 0.06); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(e, 3)); g.computeVertexNormals(); add(g, std(0xa95f63, { side: THREE.DoubleSide })); }
    const R = rng(7), dummy = new THREE.Object3D();
    const putI = (m, j, p, sc, rx = 0, ry = 0, rz = 0) => { dummy.position.copy(p); dummy.rotation.set(rx, ry, rz); dummy.scale.setScalar(Math.max(sc, 1e-4)); dummy.updateMatrix(); m.setMatrixAt(j, dummy.matrix); };
    const tmp = new V3();
    { // finger-like projections at the near and far edges of the surface, and grain in the cytoplasm
      const mv = inst(new THREE.CapsuleGeometry(0.028, 0.12, 4, 8).rotateX(Math.PI / 2), std(0xe7a49a, { roughness: 0.6 }), 28);
      for (let j = 0; j < 28; j++) { const x = -1.8 + 3.6 * R(), y = (j % 2 ? 1 : -1) * (0.74 + 0.22 * R()); putI(mv, j, tmp.set(x, y, zSurf(x, y) + 0.06), 1); }
      const gr = inst(new THREE.IcosahedronGeometry(0.014, 0), std(0xc4958b), 220);
      for (let j = 0; j < 220; j++) putI(gr, j, tmp.set(-1.85 + 3.7 * R(), -0.95 + 1.9 * R(), CZ0 + 0.05 + (CZ1 - CZ0 - 0.1) * R()), 0.7 + 0.8 * R());
      const mi = inst(new THREE.CapsuleGeometry(0.07, 0.22, 4, 10), std(0xd98c5f, { roughness: 0.55 }), 5);
      [[0.25, -0.6, -1.3, 0.4], [-0.75, -0.65, -1.35, -0.3], [1.55, -0.45, -0.35, 1.2], [0.35, 0.7, -0.45, 0.2], [-0.85, 0.75, -0.35, -0.5]].forEach(([x, y, z, r], j) => putI(mi, j, tmp.set(x, y, z), 1, 0, 0, Math.PI / 2 + r));
    }
    // the nucleus, a dome on the floor at the back left, and its nucleolus
    add(new THREE.SphereGeometry(0.45, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), std(0xa77aa8, { roughness: 0.5, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), -1.45, 0.55, CZ0);
    add(new THREE.SphereGeometry(0.13, 16, 12), std(0x5e3a66), -1.42, 0.5, CZ0 + 0.17);
    // the folded inner membranes where PCSK9 is made, studded with dots, and the instructions (mRNA) on top
    const fold = std(0xc77f95, { roughness: 0.5 }), ribo = inst(new THREE.SphereGeometry(0.016, 8, 6), std(0x6d3c55), 45);
    [-0.52, -0.67, -0.82].forEach((z, f) => {
      const pts = []; for (let i = 0; i <= 8; i++) pts.push(new V3(-1.0 + 0.15 * i, -0.35 + 0.07 * Math.sin(i * 1.3 + f), z));
      const curve = new THREE.CatmullRomCurve3(pts); add(new THREE.TubeGeometry(curve, 40, 0.05, 8), fold);
      for (let j = 0; j < 15; j++) { curve.getPointAt((j + 0.5) / 15, tmp); tmp.z += (j % 2 ? 0.045 : -0.045); putI(ribo, f * 15 + j, tmp, 1); }
    });
    const RNA_Y = -0.35, RNA_Z = -0.42, rnaMat = std(0x8a5a3c, { roughness: 0.5, transparent: true }), pieces = [];
    for (let p = 0; p < 5; p++) { const pts = []; for (let i = 0; i <= 6; i++) { const x = -0.95 + 0.2 * p + 0.03 * i; pts.push(new V3(x - (-0.85 + 0.2 * p), 0.02 * Math.sin(x * 22), 0.025 * Math.cos(x * 17))); }
      const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.018, 6), rnaMat, -0.85 + 0.2 * p, RNA_Y, RNA_Z); m.userData.home = m.position.clone(); pieces.push(m); }
    const bars = inst(merge([new THREE.CylinderGeometry(0.016, 0.016, 0.1, 8).rotateZ(Math.PI / 2).translate(0, 0, 0.018), new THREE.CylinderGeometry(0.016, 0.016, 0.1, 8).rotateZ(Math.PI / 2).translate(0, 0, -0.018)]), std(0x6a4fd0, { emissive: 0x2a1a70, roughness: 0.4 }), 4);
    // the bubble where a receptor lets go of its LDL, and the darker sac where things are broken down
    const ENDO = new V3(0.85, 0, -0.62), SAC = new V3(1.4, 0.3, -1.2), DOCK = new V3(0.9, 0, -0.4);
    add(new THREE.SphereGeometry(0.2, 24, 16), std(0xf5e6d0, { roughness: 0.3, transparent: true, opacity: 0.45, depthWrite: false }), ENDO.x, ENDO.y, ENDO.z);
    add(new THREE.SphereGeometry(0.3, 28, 20), std(0x7a3a4a, { roughness: 0.9, transparent: true, opacity: 0.6, depthWrite: false }), SAC.x, SAC.y, SAC.z);
    const frags = inst(new THREE.BoxGeometry(0.06, 0.022, 0.022), std(0x2a78d6), 6), chol = inst(new THREE.SphereGeometry(0.03, 10, 8), std(0xfff1b0, { emissive: 0x403a10 }), 6);
    // the receptors' routes: in through the pit, back along the floor of the cell, or off to the sac
    const cv = pts => new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new V3(...p)));
    const CB = cv([[1.0, 0, zSurf(1, 0) - 0.07], [1.18, 0, ZS - 0.25], [1.12, 0, -0.12], DOCK]), CE = cv([DOCK, [1.2, 0.15, -0.75], [1.38, 0.3, -1.05]]);
    const CD = LANES.map(l => cv([DOCK, [0.55, 0.25, -0.95], [-0.3, 0.3, -1.25], [-1.15, 0.25, -1.1], [-1.6, l * 0.5, -0.45], [-1.55, l, zSurf(-1.55, l) - 0.07]]));
    const OUT = cv([[-0.15, -0.4, -0.42], [-0.1, -0.45, -0.1], [-0.05, -0.5, ZS], [0.15, -0.5, 0.8], [0.5, -0.5, 1.25]]);
    // ---- the moving parts
    const recs = inst(yGeo(), std(0x2a78d6, { roughness: 0.45 }), N), bub = inst(new THREE.SphereGeometry(0.2, 16, 12), std(0xf6eadf, { roughness: 0.3, transparent: true, opacity: 0.28, depthWrite: false }), N);
    const ldlGeo = new THREE.SphereGeometry(0.075, 18, 14), ldlMat = std(0xfab219, { roughness: 0.55 });
    const carried = inst(ldlGeo, ldlMat, N), blood = inst(ldlGeo, ldlMat, 14), pc = inst(new THREE.OctahedronGeometry(0.075), std(0xc0392b, { roughness: 0.5 }), 21), anti = inst(yGeo(0.8), std(0x1baf7a, { roughness: 0.45 }), 6);
    const B_LDL = [], B_PC = []; for (let j = 0; j < 14; j++) B_LDL.push([-1.8 + 3.6 * R(), -0.85 + 1.7 * R(), ZS + 0.32 + (1.4 - ZS - 0.32) * R(), 6 * R()]);
    for (let j = 0; j < 6; j++) B_PC.push([-1.8 + 3.6 * R(), -0.8 + 1.6 * R(), ZS + 0.4 + (1.35 - ZS - 0.4) * R(), 6 * R()]);
    const wrapX = x => ((x + 1.8) % 3.6 + 3.6) % 3.6 - 1.8;
    // ---- the patient's LDL particle, and the stage rail at the front
    const HOME = new V3(-0.7, -0.45, 1.05), inBlood = v => { v.x = Math.max(-1.8, Math.min(1.8, v.x)); v.y = Math.max(-0.9, Math.min(0.9, v.y)); v.z = Math.max(ZS + 0.2, Math.min(1.45, v.z)); return v; };
    const hand = k.handle(HOME, C.yellow, { radius: 0.14, constrain: inBlood, onRelease: () => tryCatch() });
    const handLdl = add(ldlGeo, ldlMat);
    const RA = new V3(-1.2, -1.45, -1.85), RB = new V3(1.2, -1.45, -1.85), line = k.rail(RA, RB);
    add(new THREE.CylinderGeometry(0.018, 0.018, 2.4, 8).rotateZ(Math.PI / 2), std(0xc3c9d3), 0, RA.y, RA.z);
    const stops = inst(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16).rotateX(Math.PI / 2), std(0xe8eaee), 4);
    STAGES.forEach((st, n) => putI(stops, n, line.at(n / 3), 1));
    const rail = k.handle(line.at(0), C.white, { radius: 0.13, constrain: line.constrain, onRelease: h => { const n = Math.round(line.t(h.p) * 3); h.p.copy(line.at(n / 3)); if (n !== s.stage) setStage(n); } });
    // ---- labels
    const lab = (text, color, x, y, z, size = 0.6) => { const l = k.label(text, color, { upright: true, px: 60, wide: Math.max(1, text.length * 0.125 + 0.25), size }); l.position.set(x, y, z); return l; };
    lab('blood in the liver, flowing', '#f0b8b0', -0.9, 0.95, 1.62);
    lab('liver cell, cut open', '#f2d6cb', -1.15, -1.05, -0.95);
    lab('LDL receptor', '#8fbef5', -1.2, -0.85, 0.82);
    lab('pulled in', '#e8eaee', 1.5, -0.6, 0.1, 0.5);
    lab('lets go of its LDL', '#f5e6d0', 0.45, -0.95, -0.42, 0.5);
    lab('back to the surface', '#8fbef5', -0.45, -0.95, -1.47);
    lab('broken down here', '#e8a0b0', 1.3, -0.8, -1.4, 0.5);
    lab('cholesterol', '#fff1b0', 1.45, -0.6, -0.82, 0.5);
    const lInstr = lab('instructions for PCSK9 (mRNA)', '#d9b38f', -0.5, -0.95, -0.25, 0.5), lInc = lab('inclisiran breaks down the instructions', '#c3b3f7', -0.45, -0.95, -0.25, 0.45);
    const lMade = lab('PCSK9 made in the liver cell', '#ff9a8c', -0.3, -0.95, 0.04, 0.5), lPc = lab('PCSK9 in the blood', '#ff9a8c', 0.95, -0.9, 1.42), lAb = lab('antibody medicine holding PCSK9', '#7fe0b4', 0.75, -0.9, 1.42);
    const lHand = lab('LDL particle', '#ffd75e', 0, 0, 0, 0.5), lMine = lab('your LDL', '#ffd75e', 0, 0, 0, 0.5);
    STAGES.forEach((st, n) => { const p = line.at(n / 3); lab(st.short, st.color, p.x, p.y, -2.12, 0.48); });
    // ---- state
    const s = { stage: 0, time: 0, speed: 1, u: new Array(N).fill(0), tag: new Array(N).fill(false), gone: new Array(N).fill(false), fresh: new Array(N).fill(false), hand: new Array(N).fill(false),
      mine: null, mineDone: false, missed: false, ldlShown: 14, ldlAcc: 0, frag: 0, cutK: 0, broken: 0, audio: false, cue: null, drawn: '' };
    const phase = i => ((s.time / T_LOOP + i / N) % 1 + 1) % 1;
    const sync = () => { for (let i = 0; i < N; i++) s.u[i] = phase(i); };
    // A receptor's base for phase u (written into out); returns how much of it is shown, from 0 to 1.
    function place(i, u, out) {
      if (u < U.A) { const a = u / U.A, x = -1.55 + 2.55 * a, y = LANES[i] * (1 - smooth(0.65, 1, a)); out.set(x, y, zSurf(x, y) - 0.07); }
      else if (u < U.B) CB.getPointAt((u - U.A) / (U.B - U.A), out);
      else if (u < U.C) out.copy(DOCK);
      else if (s.tag[i]) CE.getPointAt(Math.min(1, (u - U.C) / (U.E - U.C)), out);
      else CD[i].getPointAt((u - U.C) / (1 - U.C), out);
      let sc = s.gone[i] ? 0 : s.fresh[i] ? smooth(U.EMERGE, U.EMERGE + 0.05, u) : 1;
      if (s.tag[i] && u > U.E) sc *= 1 - smooth(U.E, U.BREAK, u);
      return sc;
    }
    // A sound cue at the membrane: a soft tick when a receptor catches LDL, a low knock when one is broken down.
    const anchor = k.add(new THREE.Object3D()); anchor.position.set(0, 0, ZS);
    let ping = null;
    const catchCue = (c, out) => { ping = kind => { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), low = kind === 'break';
      o.type = 'sine'; o.frequency.setValueAtTime(low ? 140 : 720, t); o.frequency.exponentialRampToValueAtTime(low ? 90 : 480, t + 0.14);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(low ? 0.9 : 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + (low ? 0.4 : 0.22)); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.45); };
      return { stop() { ping = null; } }; };
    function play() { say(clipUrl(s.stage)); if (s.cue) s.cue.stop(); s.cue = cue('receptor-ticks-' + (s.stage + 1), catchCue, { at: anchor, gain: 0.16 }); }
    function setStage(n, speak = true) { s.stage = n; rail.p.copy(line.at(n / 3)); if (speak) { s.audio = true; play(); } k.dirty(); }
    const top = new V3(), rp = new V3();
    function tryCatch() {
      let best = -1, bd = 0.42;
      for (let i = 0; i < N; i++) { const u = s.u[i]; if (u >= U.CATCH1 || s.hand[i] || place(i, u, rp) < 0.5) continue; const d = top.copy(rp).setZ(rp.z + 0.31).distanceTo(hand.p); if (d < bd) { bd = d; best = i; } }
      if (best >= 0) { s.hand[best] = true; s.mine = best; s.mineDone = false; s.missed = false; hand.p.copy(HOME); if (ping) ping('catch'); } else s.missed = true;
      k.dirty();
    }
    function reset() {
      stopAll(); s.cue = null; ping = null; s.audio = false; s.stage = 0; s.time = 0; s.speed = 1; sync();
      for (const a of [s.tag, s.gone, s.fresh, s.hand]) a.fill(false);
      s.mine = null; s.mineDone = false; s.missed = false; s.ldlShown = 14; s.ldlAcc = 0; s.frag = 0; s.cutK = 0; s.broken = 0;
      hand.p.copy(HOME); rail.p.copy(line.at(0)); k.dirty();
    }
    reset();
    const lp = new V3(), from = new V3(), ride = new V3(), cnt = { m: new THREE.Matrix4(), p: new V3(), q: new THREE.Quaternion(), s: new V3() };
    const shown = (m, j) => { m.getMatrixAt(j, cnt.m); cnt.m.decompose(cnt.p, cnt.q, cnt.s); return cnt.s.x > 0.01; };
    const countShown = (m, a = 0, b = m.count) => { let c = 0; for (let j = a; j < b; j++) if (shown(m, j)) c++; return c; };
    const returning = () => { let c = 0; for (let j = 0; j < N; j++) if (shown(recs, j) && cnt.p.z < -0.6 && cnt.p.x < 0.8) c++; return c; };
    function update(dt) {
      const st = STAGES[s.stage], sdt = dt * s.speed;
      if (!s.audio && (hand.held || rail.held)) { s.audio = true; play(); }
      s.time += sdt;
      for (let i = 0; i < N; i++) {
        const a = s.u[i], b = phase(i); s.u[i] = b;
        if (crossed(a, b, U.EMERGE) && s.gone[i]) { s.gone[i] = false; s.fresh[i] = true; }
        if (crossed(a, b, U.CATCH0)) s.fresh[i] = false;
        if (crossed(a, b, U.CATCH1) && !s.gone[i] && ping) ping('catch');
        if (crossed(a, b, U.ATTACH0) && !s.gone[i] && st.tags.includes(i)) { s.tag[i] = true; if (s.mine === i) k.dirty(); }
        if (crossed(a, b, U.GONE)) { s.hand[i] = false; if (s.mine === i) { s.mine = null; s.mineDone = true; k.dirty(); } }
        if (crossed(a, b, U.BREAK) && s.tag[i]) { s.tag[i] = false; s.gone[i] = true; s.broken++; s.frag = 1; if (ping) ping('break'); }
      }
      s.ldlAcc += sdt; if (s.ldlAcc > 0.25) { s.ldlAcc = 0; s.ldlShown += Math.sign(st.ldl - s.ldlShown); }
      s.frag = Math.max(0, s.frag - sdt * 0.12); s.cutK = Math.max(0, Math.min(1, s.cutK + (st.cut ? 1 : -1) * sdt * 1.5));
      const t = s.time;
      for (let i = 0; i < N; i++) {
        const u = s.u[i], sc = place(i, u, rp);
        putI(recs, i, rp, sc);
        const inB = (u > U.A + 0.04 && u < U.C) || (u >= U.C && (s.tag[i] ? u < U.E : u < 0.96));
        putI(bub, i, lp.copy(rp).setZ(rp.z + 0.15), inB ? sc * (s.tag[i] || u < U.C ? 1 : 1 - smooth(0.92, 0.96, u)) : 0);
        // the LDL this receptor carries: caught from the blood, carried in, let go at the bubble, broken down in the sac
        let ls = 0; top.copy(rp).setZ(rp.z + 0.31);
        if (!s.gone[i] && ((s.hand[i] && u < U.DROP) || (u >= U.CATCH1 && u < U.DROP))) { lp.copy(top); ls = sc; }
        else if (!s.gone[i] && u >= U.CATCH0 && u < U.CATCH1) { const f = smooth(U.CATCH0, U.CATCH1, u); from.set(top.x + 0.35, top.y, 1.15); lp.lerpVectors(from, top, f); ls = sc; }
        else if (u >= U.DROP && u < U.GONE && !s.gone[i]) { const f = (u - U.DROP) / (U.GONE - U.DROP); if (f < 0.35) lp.lerpVectors(from.copy(DOCK).setZ(DOCK.z + 0.31), ENDO, f / 0.35); else lp.lerpVectors(ENDO, SAC, (f - 0.35) / 0.65); ls = 1 - smooth(0.75, 1, f); }
        putI(carried, i, lp, ls);
        if (s.mine === i) { lMine.visible = ls > 0.3; lMine.position.copy(lp).setZ(lp.z + 0.2); }
        // PCSK9 riding a receptor: it comes from the blood, attaches at the surface and goes where the receptor goes
        let ps = 0;
        if (s.tag[i]) { ride.set(rp.x + 0.075, rp.y - 0.03, rp.z + 0.2); if (u < U.ATTACH1) { from.set(rp.x - 0.3, rp.y - 0.1, 1.2); lp.lerpVectors(from, ride, smooth(U.ATTACH0, U.ATTACH1, u)); } else lp.copy(ride); ps = sc; }
        putI(pc, i, lp, ps, t * 1.3, t * 0.7, 0);
      }
      if (s.mine === null) lMine.visible = false;
      for (let j = 0; j < 14; j++) { const [x, y, z, ph] = B_LDL[j]; putI(blood, j, lp.set(wrapX(x + 0.1 * t), y, z + 0.04 * Math.sin(t * 0.8 + ph)), j < s.ldlShown ? 1 : 0); }
      for (let j = 0; j < 6; j++) { const [x, y, z, ph] = B_PC[j], free = j < st.freePc, held = j < st.heldPc; lp.set(wrapX(x + 0.08 * t), y, z + 0.05 * Math.sin(t * 0.9 + ph));
        putI(pc, N + j, lp, free || held ? 1 : 0, t + ph, t * 0.6, 0); putI(anti, j, tmp.copy(lp).setZ(lp.z - 0.25), held ? 1 : 0, 0, 0, 0.3 * Math.sin(t + ph)); }
      for (let j = 0; j < 3; j++) { const live = j < st.made, f = ((t / 6 + j / Math.max(1, st.made)) % 1 + 1) % 1; OUT.getPointAt(f, lp); putI(pc, N + 6 + j, lp, live ? Math.max(0.3, smooth(0, 0.08, f) * (1 - smooth(0.9, 1, f))) : 0, t, t, 0); }
      for (let j = 0; j < 6; j++) { const f = ((t / 3 + j / 6) % 1 + 1) % 1, a = j * 1.05; putI(chol, j, lp.set(SAC.x + Math.cos(a) * (0.12 + 0.4 * f) * 0.6, SAC.y - Math.abs(Math.sin(a)) * (0.12 + 0.4 * f), SAC.z + 0.15 + 0.3 * f), 1 - smooth(0.7, 1, f)); }
      for (let j = 0; j < 6; j++) putI(frags, j, lp.set(SAC.x + 0.13 * Math.cos(j * 2.4 + t * 0.3), SAC.y + 0.1 * Math.sin(j * 1.7), SAC.z + 0.12 * Math.sin(j * 2.4 + t * 0.3)), s.frag > 0.05 ? 1 : 0, j, t * 0.4, j * 0.7);
      const ck = smooth(0, 1, s.cutK);
      pieces.forEach((m, p) => { m.position.copy(m.userData.home); m.position.x += (p - 2) * 0.07 * ck; m.position.z += (p % 2 ? 0.05 : -0.03) * ck; m.rotation.z = (p % 2 ? 0.35 : -0.3) * ck; });
      rnaMat.opacity = 1 - 0.4 * ck;
      for (let j = 0; j < 4; j++) putI(bars, j, lp.set(-0.75 + 0.2 * j + 0.035 * (j - 1.5) * ck, RNA_Y, RNA_Z + 0.08), ck, 0, 0, 0.3 * Math.sin(t + j));
      for (const m of [recs, bub, carried, blood, pc, anti, chol, frags, bars]) m.instanceMatrix.needsUpdate = true;
      handLdl.position.copy(hand.p); lHand.position.copy(hand.p).setZ(hand.p.z + 0.27);
      lInstr.visible = s.stage > 0 && s.stage < 3; lInc.visible = s.stage === 3; lMade.visible = st.made > 0; lPc.visible = st.freePc > 0; lAb.visible = st.heldPc > 0;
      tick();
    }
    const handText = () => s.mine !== null ? (s.tag[s.mine] ? 'A receptor caught your LDL. PCSK9 is on this receptor, so the cell will break it down.' : 'A receptor caught your LDL and is carrying it into the cell.')
      : s.mineDone ? 'Your LDL was broken down to release cholesterol. Carry another one in.'
      : s.missed ? 'Bring it closer to an empty blue receptor on the surface.' : 'Carry the yellow LDL particle to an empty blue receptor.';
    return {
      s, hand, rail, STAGES,
      hint: 'Carry the yellow LDL to an empty receptor. Slide the white ball on the front rail to change stage.',
      buttons: [{ label: () => 'Next stage', act: () => setStage((s.stage + 1) % STAGES.length) }, { label: () => 'Hear it again', act: () => { s.audio = true; play(); } }],
      update, reset,
      draw(x, W) {
        const st = STAGES[s.stage];
        STAGES.forEach((t, n) => { x.beginPath(); x.arc(58 + n * 34, 110, 10, 0, 7); x.fillStyle = n === s.stage ? t.color : '#3a414d'; x.fill(); });
        x.font = '600 31px ' + SANS; x.fillStyle = st.color; x.fillText(st.name, 44, 162);
        x.font = '25px ' + SANS; x.fillStyle = '#c3c9d3'; let y = 206; for (const line of st.steps) y = wrapText(x, line, 44, y, W - 88, 32) + 8;
        x.font = '25px ' + SANS; x.fillStyle = css(C.yellow); wrapText(x, handText(), 44, Math.max(y + 10, 528), W - 88, 32);
        x.font = '20px ' + SANS; x.fillStyle = '#8d95a3'; x.fillText('Educational use only. Not medical advice.', 44, 612);
        s.drawn = st.name;
      },
      test(T) {
        const o = {}, log = window.__sound.log, says = () => log.filter(e => e.kind === 'say'), last = () => { const a = says(); return a.length ? a[a.length - 1].id : null; }, clip = n => 'pcsk9/s' + (n + 1) + '.mp3';
        T.step(2);
        o.starts_round_trip = s.stage === 0 && s.drawn === STAGES[0].name && countShown(pc) === 0 && countShown(blood) === 14 && countShown(anti) === 0;
        // the rail reaches every stage; each stage asks for its own clip, redraws the panel and changes the model
        const want = { 1: [6, 0, 14], 2: [6, 6, 6], 3: [1, 0, 6], 0: [0, 0, 14] }, spread = {};
        let railOk = true, clipOk = true, panelOk = true, modelOk = true;
        for (const n of [1, 2, 3, 0]) {
          railOk = T.dragTo(rail, line.at(n / 3).add(new V3(0.05, 0.3, 0.2))) && railOk; T.step(1);
          railOk = railOk && s.stage === n && rail.p.distanceTo(line.at(n / 3)) < 1e-3; clipOk = clipOk && last() === clip(n); panelOk = panelOk && s.drawn === STAGES[n].name;
          s.speed = 40; T.step(12); s.speed = 1;
          modelOk = modelOk && countShown(pc, N, N + 6) === want[n][0] && countShown(anti) === want[n][1] && countShown(blood) === want[n][2] && countShown(pc, N + 6, N + 9) === STAGES[n].made;
          spread[n] = pieces[4].position.x - pieces[0].position.x;
        }
        o.rail_reaches_every_stage = railOk; o.each_stage_asks_for_its_clip = clipOk; o.panel_matches_stage = panelOk; o.stage_changes_counts = modelOk;
        o.inclisiran_cuts_instructions = spread[3] > spread[0] + 0.2 && T.near(spread[1], spread[0], 1e-6);
        // between stops the rail snaps to the nearest stage
        T.dragTo(rail, line.at(0.42)); o.rail_snaps = s.stage === 1 && rail.p.distanceTo(line.at(1 / 3)) < 1e-3;
        // with PCSK9, receptors are broken down and fewer come back; with the antibody none are broken down
        const run = n => { let ret = 0; const b0 = s.broken; s.speed = 60; for (let f = 0; f < 18; f++) { T.step(1); ret += returning(); } s.speed = 1; return { ret, broke: s.broken - b0 }; };
        run(1); const withPc = run(1); setStage(2, false); run(2); const withAb = run(2);
        o.pcsk9_breaks_receptors = withPc.broke >= 5 && withAb.broke === 0 && withPc.ret < withAb.ret;
        // the patient's LDL: carried to an empty receptor, caught, taken in and broken down
        reset(); T.step(1); s.time = T_LOOP * ((0.06 - 4 / N + 1) % 1); sync(); T.step(1); place(4, s.u[4], rp);
        const ok = T.dragTo(hand, tmp.copy(rp).add(new V3(0.02, 0.02, 0.36)));
        o.hand_catch = ok && s.mine === 4 && s.hand[4] && hand.p.distanceTo(HOME) < 1e-6;
        s.speed = 60; T.step(8); carried.getMatrixAt(4, cnt.m); cnt.p.setFromMatrixPosition(cnt.m);
        o.your_ldl_goes_in = s.mine === 4 && cnt.p.z < ZS - 0.1 && lMine.visible; T.step(5); s.speed = 1;
        o.your_ldl_broken_down = s.mine === null && s.mineDone && !lMine.visible;
        T.dragTo(hand, new V3(1.7, 0.85, -1.5), false); o.ldl_stays_in_blood = T.near(hand.p.z, ZS + 0.2, 1e-4) && T.near(hand.p.y, 0.85, 1e-4); T.release();
        T.dragTo(hand, new V3(-1.7, 0.8, 1.4)); o.miss_says_so = s.missed && s.mine === null && hand.p.distanceTo(HOME) > 0.5;
        // the buttons: Next stage moves on and wraps; Hear it again asks for the current clip once more
        reset(); T.step(1); const n0 = says().length; T.press(0); o.next_stage = s.stage === 1 && last() === clip(1);
        T.press(1); o.hear_it_again = s.stage === 1 && says().length === n0 + 2 && last() === clip(1);
        T.press(0); T.press(0); T.press(0); o.next_wraps = s.stage === 0 && last() === clip(0);
        // Reset returns to the first stage, with the rail and the LDL particle home
        setStage(2); T.step(3); reset(); T.step(2); o.reset_first_stage = s.stage === 0 && s.drawn === STAGES[0].name && rail.p.distanceTo(line.at(0)) < 1e-6 && hand.p.distanceTo(HOME) < 1e-6 && countShown(anti) === 0;
        return o;
      },
    };
  },
};
