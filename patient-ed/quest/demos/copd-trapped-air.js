// COPD and trapped air. Small airways branch and end in four clusters of tiny air sacs, drawn greatly enlarged.
// The model breathes. In the healthy lung the sacs spring back inside the dashed lines at the end of each breath
// out; in COPD the damaged sacs and the narrowed airway leave air trapped. A bronchodilator widens the airway only.
// Every sentence comes from the flat page patient-ed/copd-trapped-air/ and its SOURCES.md.
import { THREE, C, css, SANS, rng, wrapText, rounded } from '../kit.js';
import { say, cue, tick, stopVoice } from '../sound.js';

const V3 = THREE.Vector3, P = (x, y, z) => new V3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ease = t => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1));
const CLIP = ['s1', 's2', 's3'].map(id => new URL('../audio/copd-trapped-air/' + id + '.mp3', import.meta.url));

// The three cases of the flat page. kLow and kHigh: how far each cluster is stretched at the end of a breath out and
// when full (1 is the healthy size after breathing out); decay: how quickly the air leaves. Drawing values, not measurements.
export const CASES = [
  { id: 'healthy', name: 'Healthy lung', damaged: false, kLow: 1.0, kHigh: 1.22, decay: 5.5, lumen: 1.0, wall: 0.045, muscle: 0.012, pinch: 0, mucus: false },
  { id: 'copd', name: 'COPD', damaged: true, kLow: 1.15, kHigh: 1.33, decay: 0.7, lumen: 0.6, wall: 0.085, muscle: 0.026, pinch: 0.78, mucus: true },
  { id: 'bd', name: 'COPD with a bronchodilator', damaged: true, kLow: 1.08, kHigh: 1.29, decay: 1.6, lumen: 0.82, wall: 0.085, muscle: 0.011, pinch: 0.32, mucus: true },
];
// The doctor's steps from the flat page; the one that matches the moment of the breath is shown on the panel.
export const STEPS = [
  ['These are the ends of small airways, where each opens into a cluster of tiny air sacs (alveoli). Tiny blood vessels run in the sac walls.',
    'Breathing in: air travels down the airway, and each air sac fills up, like a small balloon.',
    'Breathing out: the breathing muscles relax, and the stretchy air sacs shrink back on their own and push the air out.',
    'The air sac walls attached around the airway help hold it open. The air goes out, and the sacs are back inside the dashed lines.'],
  ['Many walls between the air sacs are damaged. The sacs left are fewer and larger, and have lost much of their spring.',
    'The airway wall is swollen, thick mucus forms inside, and the muscle around it is tight. The airway is narrow.',
    'Breathing out: less spring pushes the air out, and fewer walls hold the airway open. It narrows and can close, so air leaves slowly.',
    'The breath out ends with air still in the sacs, outside the dashed lines. This trapped air keeps the lung over-full, so the next breath is harder, more so in exercise, when there is less time to breathe out.'],
  ['A bronchodilator relaxes the muscle around the airway, so the airway opens wider.',
    'The damaged air sacs still have less spring. The medicine widens the airway; it does not give the sacs back their spring.',
    'Breathing out: the wider airway lets air out more easily.',
    'Less air tends to be trapped than without the medicine, but some still is.'],
];
const STEP_AT = [{ in: 1, full: 0, out: 2, end: 3 }, { in: 1, full: 0, out: 2, end: 3 }, { in: 0, full: 1, out: 2, end: 3 }];
const PHASE_NAME = { in: 'Breathing in', full: 'Lungs full', out: 'Breathing out', end: 'End of the breath out' };

// One breath of BT seconds, as on the flat page: in, a pause when full, then the air leaves at the case's own pace.
export const BT = 6, T_IN = 2, T_FULL = 2.4, T_END = 4.4;
export function stretch(cs, t, top = cs.kHigh) {
  if (t < T_IN) return cs.kLow + (cs.kHigh - cs.kLow) * ease(t / T_IN);
  if (t < T_FULL) return top;
  const u = (t - T_FULL) / (BT - T_FULL), a = cs.decay;
  return cs.kLow + (top - cs.kLow) * (Math.exp(-a * u) - Math.exp(-a)) / (1 - Math.exp(-a));
}
export const closing = t => t < T_IN ? 1 - smooth(t / 0.7) : t < T_FULL ? 0 : smooth((t - T_FULL) / 1.2);   // the weak airway narrows as the breath out starts
export const phaseOf = t => t < T_IN ? 'in' : t < T_FULL ? 'full' : t < T_END ? 'out' : 'end';
const KSPAN = 0.33;                                  // the breath ball's rail runs from size 1 (top) to 1.33 (bottom)

// The airway tree: a trunk, two branches, four end branches, each ending in a cluster of air sacs.
const CL = [P(-1.38, -0.38, -0.62), P(-0.42, 0.42, -0.72), P(0.45, -0.42, -0.7), P(1.38, 0.38, -0.6)];
const B0 = P(0, 0, 1.2), BL = P(-0.82, 0, 0.45), BR = P(0.82, 0, 0.45);
const endNear = (b, c) => c.clone().addScaledVector(b.clone().sub(c).normalize(), 0.08);
const SEG = [
  { pts: [P(-0.3, 0.3, 2.05), P(-0.12, 0.15, 1.6), B0], r: 1.6, parent: -1 },
  { pts: [B0, P(-0.45, 0.02, 0.95), BL], r: 1.3, parent: 0 },
  { pts: [B0, P(0.45, -0.02, 0.95), BR], r: 1.3, parent: 0 },
].concat(CL.map((c, j) => { const b = j < 2 ? BL : BR, e = endNear(b, c), m = b.clone().lerp(e, 0.5); m.z += 0.06; return { pts: [b, m, e], r: 1, parent: j < 2 ? 1 : 2, cluster: j }; }));
const RINGS = 26, SIDES = 14, L0 = 0.075;
const bump = s => Math.exp(-Math.pow((s - 0.45) / 0.15, 2));

export default {
  id: 'copd-trapped-air', group: 'Lungs', title: 'COPD and trapped air',
  blurb: 'Breathe with small airways and air sacs in COPD.',
  create(k) {
    const R = rng(4127), s = { stage: 0, t: 0, k: 1, top: 1.22, playing: true, held: false, started: false, flow: 0, rate: 0, phase: 'in', drawn: '' };
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.62, metalness: 0 }, o));
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; return k.add(m); };
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), q0 = new THREE.Quaternion(), sc = new V3(), pv = new V3(), dv = new V3(), YAX = new V3(0, 1, 0), ZAX = new V3(0, 0, 1);

    // ---------- the airway: a see-through wall around a pale-blue passage of air ----------
    const wallMat = std(0xe3a596, { transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5 });
    const lumenMat = std(0xbfd8ef, { transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3 });
    for (const g of SEG) {
      const curve = new THREE.CatmullRomCurve3(g.pts); g.c = []; g.n1 = []; g.n2 = []; g.tan = []; g.rl = new Float32Array(RINGS); g.ro = new Float32Array(RINGS);
      for (let i = 0; i < RINGS; i++) {
        const u = i / (RINGS - 1), t = curve.getTangentAt(u).normalize(), ref = Math.abs(t.z) < 0.9 ? ZAX : YAX;
        const n1 = ref.clone().addScaledVector(t, -ref.dot(t)).normalize();
        g.c.push(curve.getPointAt(u)); g.tan.push(t); g.n1.push(n1); g.n2.push(new V3().crossVectors(t, n1));
      }
      g.tubes = [wallMat, lumenMat].map(mat => {
        const pos = new Float32Array(RINGS * (SIDES + 1) * 3), nor = new Float32Array(pos.length), idx = [];
        for (let i = 0; i < RINGS; i++) for (let j = 0; j <= SIDES; j++) {
          const a = j / SIDES * 2 * Math.PI, n = (i * (SIDES + 1) + j) * 3;
          dv.copy(g.n1[i]).multiplyScalar(Math.cos(a)).addScaledVector(g.n2[i], Math.sin(a)); nor[n] = dv.x; nor[n + 1] = dv.y; nor[n + 2] = dv.z;
          if (i < RINGS - 1 && j < SIDES) { const p = i * (SIDES + 1) + j, b = p + SIDES + 1; idx.push(p, b, p + 1, b, b + 1, p + 1); }
        }
        const geo = new THREE.BufferGeometry(), attr = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('position', attr); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
        const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; k.add(mesh);
        return { pos, nor, attr, mesh };
      });
    }
    const writeTube = (g, tube, radii) => {
      const { pos, nor } = tube;
      for (let i = 0, n = 0; i < RINGS; i++) { const c = g.c[i], r = radii[i]; for (let j = 0; j <= SIDES; j++, n += 3) { pos[n] = c.x + nor[n] * r; pos[n + 1] = c.y + nor[n + 1] * r; pos[n + 2] = c.z + nor[n + 2] * r; } }
      tube.attr.needsUpdate = true;
    };
    // Rings of muscle around the wall, and blobs of mucus on the lining.
    const rings = []; SEG.forEach((g, gi) => { for (let i = 1; i < RINGS; i += 3) if (!(g.cluster !== undefined && i > RINGS * 0.62)) rings.push({ gi, i, q: new THREE.Quaternion().setFromUnitVectors(ZAX, g.tan[i]) }); });
    const muscle = inst(new THREE.TorusGeometry(1, 0.09, 6, 22), std(0x9b3a34, { roughness: 0.7 }), rings.length);
    const blobs = []; SEG.forEach((g, gi) => { if (gi === 0) return; [0.22, 0.38].forEach((u, n) => blobs.push({ gi, i: Math.round(u * (RINGS - 1)) + (g.cluster === 1 ? 1 : 0), a: 1.1 + n * 2.6 + gi })); });
    blobs.push({ gi: 0, i: 12, a: 4.2 });
    const mucus = inst(new THREE.SphereGeometry(1, 12, 8), std(0xd9cf72, { roughness: 0.35 }), blobs.length);
    blobs.forEach(b => { const g = SEG[b.gi]; b.dir = g.n1[b.i].clone().multiplyScalar(Math.cos(b.a)).addScaledVector(g.n2[b.i], Math.sin(b.a)); b.q = new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), g.tan[b.i]); });

    // ---------- the air sac walls attached around each end branch, with the small sacs they belong to ----------
    const teth = [];
    SEG.forEach((g, gi) => { if (g.cluster === undefined) return; [0.16, 0.28, 0.4, 0.52].forEach(u => { const i = Math.round(u * (RINGS - 1)); for (let a = 0; a < 6; a++) {
      const ang = a / 6 * 2 * Math.PI + u * 3 + gi, dir = g.n1[i].clone().multiplyScalar(Math.cos(ang)).addScaledVector(g.n2[i], Math.sin(ang));
      teth.push({ gi, i, dir, q: new THREE.Quaternion().setFromUnitVectors(YAX, dir), keep: R() < 0.3 && u < 0.45 }); } }); });
    const strands = inst(new THREE.CylinderGeometry(1, 1, 1, 5), std(0xc98a80), teth.length);
    const rowSacs = inst(new THREE.SphereGeometry(1, 12, 8), std(0xeab9b0, { roughness: 0.55 }), teth.length);
    const ROW_R = 0.25, ROW_SAC = 0.06;

    // ---------- the clusters of air sacs: many small ones in health, fewer and larger in COPD ----------
    const cap = document.createElement('canvas'); cap.width = 256; cap.height = 128; { const x = cap.getContext('2d'); x.fillStyle = '#f0c3ba'; x.fillRect(0, 0, 256, 128);
      x.strokeStyle = 'rgba(178,58,54,0.55)'; x.lineWidth = 1.6; for (let n = 0; n < 70; n++) { let px = R() * 256, py = R() * 128; x.beginPath(); x.moveTo(px, py); for (let m = 0; m < 5; m++) { px += (R() - 0.5) * 34; py += (R() - 0.5) * 22; x.lineTo(px, py); } x.stroke(); } }
    const capTex = new THREE.CanvasTexture(cap); capTex.colorSpace = THREE.SRGBColorSpace;
    function sacsOf(minD, rad, jitter) {
      const list = [];
      CL.forEach((c, ci) => { const here = []; for (let n = 0; n < 4000 && here.length < 60; n++) {
        const p = P(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1).multiplyScalar(0.32); if (p.length() > 0.32) continue;
        if (here.some(o => o.p.distanceTo(p) < minD)) continue;
        const r = rad * (1 - jitter / 2 + jitter * R()); here.push({ ci, p, r, sx: 1 + (R() - 0.5) * jitter, sz: 1 + (R() - 0.5) * jitter, q: new THREE.Quaternion().setFromAxisAngle(P(R(), R(), R()).normalize(), R() * 6) }); }
        list.push(...here); });
      return list;
    }
    const healthy = sacsOf(0.118, 0.085, 0.15), damaged = sacsOf(0.215, 0.145, 0.35);
    const reach = list => Math.max(...list.map(o => o.p.length() + o.r * Math.max(1, o.sx, o.sz)));
    const RB = reach(healthy), fitD = RB / reach(damaged); damaged.forEach(o => o.p.multiplyScalar(fitD));   // both reach the same size at rest
    const GHOST = RB + 0.015;
    const sacMat = [std(0xffffff, { map: capTex, roughness: 0.55 }), std(0xf2e2df, { map: capTex, roughness: 0.75 })];
    const sacMesh = [healthy, damaged].map((list, n) => inst(new THREE.SphereGeometry(1, 18, 12), sacMat[n], list.length));
    // The dashed lines: each cluster's healthy size after breathing out, in three rings.
    const DASH = 30, ghost = inst(new THREE.CylinderGeometry(0.007, 0.007, 1, 4), new THREE.MeshBasicMaterial({ color: 0xe8eef6, transparent: true, opacity: 0.8 }), CL.length * 3 * DASH);
    { let n = 0; CL.forEach(c => [[1, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, 1], [0, 1, 0, 0, 0, 1]].forEach(e => { const a = P(e[0], e[1], e[2]), b = P(e[3], e[4], e[5]);
      for (let d = 0; d < DASH; d++) { const th0 = d / DASH * 2 * Math.PI, th1 = th0 + 0.55 * 2 * Math.PI / DASH, p0 = c.clone().addScaledVector(a, GHOST * Math.cos(th0)).addScaledVector(b, GHOST * Math.sin(th0)), p1 = c.clone().addScaledVector(a, GHOST * Math.cos(th1)).addScaledVector(b, GHOST * Math.sin(th1));
        dv.copy(p1).sub(p0); q.setFromUnitVectors(YAX, dv.clone().normalize()); M.compose(pv.copy(p0).add(p1).multiplyScalar(0.5), q, sc.set(1, dv.length(), 1)); ghost.setMatrixAt(n++, M); } })); ghost.instanceMatrix.needsUpdate = true; }

    // ---------- dots of air that travel down the passage and back ----------
    const paths = CL.map((c, j) => { const t = 3 + j, list = []; [0, SEG[t].parent, t].forEach((gi, m) => { for (let i = m ? 1 : 0; i < RINGS; i++) list.push([gi, i]); }); return list; });
    const DOTS = 64, dots = inst(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: C.blue }), DOTS);
    const dotA = Array.from({ length: DOTS }, (_, i) => ({ path: i % 4, ph: (i * 0.6180339) % 1, a: R() * 6.283, r: 0.25 + 0.5 * R() }));
    const lungs = k.add(new THREE.Object3D()); lungs.position.set(0, 0, -0.65);

    // ---------- labels, each with a thin line to the part it names ----------
    const tags = [];
    function tag(lines, at, to, show, o = {}) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), px = 44, f = (o.bold ? '600 ' : '') + px + 'px ' + SANS;
      x.font = f; const w = Math.ceil(Math.max(...lines.map(l => x.measureText(l).width)) + 30), h = Math.round(lines.length * px * 1.22 + 22);
      c.width = w; c.height = h; x.font = f; rounded(x, 2, 2, w - 4, h - 4, 16); x.fillStyle = 'rgba(12,14,18,0.78)'; x.fill();
      x.fillStyle = o.color || '#e8eaee'; x.textBaseline = 'alphabetic'; lines.forEach((l, i) => x.fillText(l, 15, 11 + px * (i + 0.86) * 1.22));
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })); sp.renderOrder = 10;
      const size = o.size || 0.13; sp.scale.set(size * w / (px * 1.22), size * h / (px * 1.22), 1); sp.position.copy(at); k.add(sp);
      const line = to ? k.add(k.segs([at.x, at.y, at.z, to.x, to.y, to.z], 0xe8eaee, 0.7)) : null;
      tags.push({ sp, line, show }); return sp;
    }
    const st = n => () => s.stage === n, copdish = () => s.stage > 0;
    const segPt = (gi, u, off = 0, a = 0) => { const g = SEG[gi], i = Math.round(u * (RINGS - 1)); return g.c[i].clone().addScaledVector(g.n1[i], off * Math.cos(a)).addScaledVector(g.n2[i], off * Math.sin(a)); };
    tag(['small airway'], P(-1.25, 0, 2.2), segPt(0, 0.4), st(0));
    tag(['swollen airway wall'], P(-1.25, 0, 2.2), segPt(0, 0.4, 0.15, 1.6), copdish);
    tag(['muscle around the airway'], P(0.75, 0, 2.2), segPt(2, 0.42, 0.12, 1.4), st(0));
    tag(['tight muscle'], P(0.75, 0, 2.2), segPt(2, 0.42, 0.13, 1.4), st(1));
    tag(['relaxed muscle'], P(0.75, 0, 2.2), segPt(2, 0.42, 0.12, 1.4), st(2));
    tag(['mucus'], P(-1.55, -0.3, 1.05), segPt(1, 0.38, 0.05, 1.1 + 2.6 + 1), copdish);
    tag(['air sacs (alveoli)'], P(-1.5, -0.7, -1.45), CL[0].clone().add(P(0, -0.3, -0.25)), st(0));
    tag(['damaged air sacs:', 'fewer, larger, less spring'], P(-1.35, -0.7, -1.5), CL[0].clone().add(P(0, -0.3, -0.25)), copdish);
    tag(['tiny blood vessels', 'in the sac walls'], P(-0.2, -0.9, 0.05), CL[1].clone().add(P(0.1, -0.3, 0.2)), st(0));
    tag(['air sac walls attached', 'to the airway hold it open'], P(1.0, -1.0, 0.55), segPt(5, 0.28, 0.2, 0), st(0));
    tag(['fewer walls left', 'to hold it open'], P(1.0, -1.0, 0.55), segPt(5, 0.28, 0.2, 0), copdish);
    tag(['airway narrows', 'on the breath out'], P(-0.05, -1.1, -0.05), segPt(5, 0.45), st(1));
    tag(['airway wider'], P(-0.05, -1.1, -0.05), segPt(5, 0.45), st(2));
    tag(['trapped air'], P(0.45, -1.1, -1.4), CL[2].clone().add(P(0, -0.35, -0.25)), () => s.stage === 1 && s.phase === 'end');
    tag(['less trapped air'], P(0.45, -1.1, -1.4), CL[2].clone().add(P(0, -0.35, -0.25)), () => s.stage === 2 && s.phase === 'end');
    tag(['dashed lines: healthy size', 'after breathing out'], P(1.45, -0.9, -1.45), CL[3].clone().add(P(0, 0, -GHOST)), () => true);

    // ---------- the two handles: the stage rail (first, so it can be pushed toward -x) and the breath ball ----------
    const SA = P(-1.8, -1.6, -1.75), SB = P(1.8, -1.6, -1.75), SD = SB.clone().sub(SA);
    const railT = (v, a, d) => clamp(pv.copy(v).sub(a).dot(d) / d.lengthSq(), 0, 1);
    k.add(k.segs([SA.x, SA.y, SA.z, SB.x, SB.y, SB.z], 0xffffff, 0.5));
    CASES.forEach((c, n) => { const x = lerp(SA.x, SB.x, (n + 0.5) / 3); tag(n === 2 ? ['COPD with a', 'bronchodilator'] : [c.name], P(x, SA.y, SA.z - 0.3 - (n === 2 ? 0.06 : 0)), null, () => true, { size: 0.12, color: '#ffe14d' });
      k.add(k.segs([x, SA.y, SA.z - 0.08, x, SA.y, SA.z + 0.08], 0xffffff, 0.6)); });
    const stageAt = n => SA.clone().addScaledVector(SD, (n + 0.5) / 3);
    const hs = k.handle(stageAt(0), C.yellow, { radius: 0.15, solid: true,
      constrain: v => { const u = railT(v, SA, SD); return v.copy(SA).addScaledVector(SD, u); },
      onRelease: h => h.p.copy(SA).addScaledVector(SD, (s.stage + 0.5) / 3) });
    const BA = P(1.75, -1.0, 1.35), BB = P(1.75, -1.0, 0.1), BD = BB.clone().sub(BA);
    k.add(k.segs([BA.x, BA.y, BA.z, BB.x, BB.y, BB.z], 0xffffff, 0.5));
    tag(['pull down', 'to breathe in'], P(1.75, -1.0, 1.72), null, () => true, { size: 0.11, color: css(C.blue) });
    const hb = k.handle(BA.clone(), C.blue, { radius: 0.13, solid: true,
      constrain: v => { const cs = CASES[s.stage], u = clamp(railT(v, BA, BD), (cs.kLow - 1) / KSPAN, (cs.kHigh - 1) / KSPAN); return v.copy(BA).addScaledVector(BD, u); } });

    // ---------- sound: the voice for each stage, and the sound of the air moving, placed at the lungs ----------
    let air = null, flowGain = null;
    const noise = rng(77);
    const airflow = (c, out) => {
      const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = noise() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.7;
      const g = c.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(out); src.start(); flowGain = g;
      return { stop() { src.stop(); if (flowGain === g) flowGain = null; } };
    };
    function sound() { say(CLIP[s.stage]); if (air) air.stop(); air = cue('air:' + CASES[s.stage].id, airflow, { at: lungs, gain: 0.3 }); }
    function setStage(n) { if (n === s.stage) return; s.stage = n; s.top = CASES[n].kHigh; if (s.started) sound(); k.dirty(); }

    // ---------- every frame: read the handles, run the breath, reshape the model ----------
    function shape() {
      const cs = CASES[s.stage], close = s.held ? 0 : cs.pinch * closing(s.t);
      for (const g of SEG) {
        const end = g.cluster !== undefined;
        for (let i = 0; i < RINGS; i++) {
          const u = i / (RINGS - 1); let l = L0 * g.r * cs.lumen;
          if (end) { l *= 1 - close * bump(u); l = lerp(l, 0.085, smooth((u - 0.78) / 0.2)); }
          g.rl[i] = l; g.ro[i] = l + cs.wall * Math.sqrt(g.r) * (end ? 1 - 0.85 * smooth((u - 0.7) / 0.25) : 1);
        }
        writeTube(g, g.tubes[0], g.ro); writeTube(g, g.tubes[1], g.rl);
      }
      wallMat.color.setHex(cs.damaged ? 0xd46c5e : 0xe3a596);
      rings.forEach((r, n) => { const g = SEG[r.gi], rad = lerp(g.rl[r.i], g.ro[r.i], 0.78); M.compose(g.c[r.i], r.q, sc.set(rad, rad, cs.muscle / 0.09)); muscle.setMatrixAt(n, M); });
      muscle.instanceMatrix.needsUpdate = true;
      blobs.forEach((b, n) => { const g = SEG[b.gi], rr = Math.min(0.04, g.rl[b.i] * 0.8) * (cs.mucus ? 1 : 0);
        M.compose(pv.copy(g.c[b.i]).addScaledVector(b.dir, Math.max(0, g.rl[b.i] - rr * 0.5)), b.q, sc.set(rr * 2.2, rr, rr)); mucus.setMatrixAt(n, M); });
      mucus.instanceMatrix.needsUpdate = true;
      teth.forEach((t, n) => { const g = SEG[t.gi], ro = g.ro[t.i], kept = !cs.damaged || t.keep, len = kept ? ROW_R - ro - ROW_SAC * 0.6 : 0.035, mid = ro + len / 2;
        M.compose(pv.copy(g.c[t.i]).addScaledVector(t.dir, mid), t.q, sc.set(0.012, Math.max(0.001, len), 0.012)); strands.setMatrixAt(n, M);
        // a broken wall leaves a stub on the sac side too
        // where a wall is broken its small sac is gone too, and only a stub stays on the airway
        M.compose(pv.copy(g.c[t.i]).addScaledVector(t.dir, ROW_R), q0, sc.setScalar(kept ? ROW_SAC * Math.sqrt(s.k) : 0.0001)); rowSacs.setMatrixAt(n, M); });
      strands.instanceMatrix.needsUpdate = true; rowSacs.instanceMatrix.needsUpdate = true;
      const list = cs.damaged ? damaged : healthy, mesh = sacMesh[cs.damaged ? 1 : 0];
      sacMesh[0].visible = !cs.damaged; sacMesh[1].visible = cs.damaged;
      list.forEach((o, n) => { M.compose(pv.copy(CL[o.ci]).addScaledVector(o.p, s.k), o.q, sc.set(o.r * o.sx * s.k, o.r * s.k, o.r * o.sz * s.k)); mesh.setMatrixAt(n, M); });
      mesh.instanceMatrix.needsUpdate = true;
      const fill = clamp((s.k - 1) / KSPAN, 0, 1);       // the sacs turn blue with the air in them
      for (const m of sacMat) m.emissive.setRGB(0.05 * fill, 0.22 * fill, 0.5 * fill);
      dotA.forEach((d, n) => { const path = paths[d.path], u = ((d.ph + s.flow) % 1 + 1) % 1, f = u * (path.length - 1), i0 = Math.floor(f), i1 = Math.min(i0 + 1, path.length - 1), w = f - i0;
        const ga = path[i0][0], ia = path[i0][1], ib = path[i1][1], A = SEG[ga], B = SEG[path[i1][0]], rl = lerp(A.rl[ia], B.rl[ib], w) * d.r;
        pv.copy(A.c[ia]).lerp(B.c[ib], w).addScaledVector(A.n1[ia], rl * Math.cos(d.a)).addScaledVector(A.n2[ia], rl * Math.sin(d.a));
        M.compose(pv, q0, sc.setScalar(u < 0.03 || u > 0.97 ? 0.001 : 1)); dots.setMatrixAt(n, M); });
      dots.instanceMatrix.needsUpdate = true;
      for (const t of tags) { const on = t.show(); t.sp.visible = on; if (t.line) t.line.visible = on; }
    }
    function update(dt) {
      if (!s.started && (hs.held || hb.held)) { s.started = true; sound(); }
      // the stage rail: thirds of the rail, with a little give at each border so a shaking hand does not flicker
      const u = railT(hs.p, SA, SD) * 3;
      let n = s.stage; while (n > 0 && u < n - 0.06) n--; while (n < 2 && u > n + 1.06) n++; setStage(n);
      const cs = CASES[s.stage], k0 = s.k;
      if (hb.held) { s.held = true; s.k = 1 + KSPAN * railT(hb.p, BA, BD); }
      else {
        if (s.held) { s.held = false; s.t = T_FULL; s.top = s.k; s.playing = true; }      // let go: the air leaves on its own
        if (s.playing) { s.t += dt; if (s.t >= BT) { s.t -= BT; s.top = cs.kHigh; } }
        s.k = stretch(cs, s.t, s.top);
        hb.p.copy(BA).addScaledVector(BD, (s.k - 1) / KSPAN);
      }
      const ph = s.held ? 'in' : phaseOf(s.t); if (ph !== s.phase) { s.phase = ph; k.dirty(); }
      if (Math.abs(s.k - k0) < 0.2) s.flow += (s.k - k0) * 3.2;             // air moves in as the sacs grow and out as they shrink
      s.rate = Math.abs(s.k - k0) / Math.max(dt, 1e-3);
      if (flowGain) flowGain.gain.setTargetAtTime(Math.min(1, s.rate / 0.3), flowGain.context.currentTime, 0.06);   // louder when the air moves faster
      shape(); tick(); k.dirty();
    }
    function reset() {
      stopVoice(); if (air) { air.stop(); air = null; }
      Object.assign(s, { stage: 0, t: 0, top: CASES[0].kHigh, k: CASES[0].kLow, playing: true, held: false, started: false, flow: 0, phase: 'in' });
      hs.p.copy(stageAt(0)); hb.p.copy(BA); shape(); k.dirty();
    }
    // measured from the drawn sacs: the farthest reach of cluster c from its centre
    const reachOf = c => { const cs = CASES[s.stage], list = cs.damaged ? damaged : healthy, mesh = sacMesh[cs.damaged ? 1 : 0], m = new THREE.Matrix4(), p = new V3(), qq = new THREE.Quaternion(), z = new V3();
      let best = 0; list.forEach((o, n) => { if (o.ci !== c) return; mesh.getMatrixAt(n, m); m.decompose(p, qq, z); best = Math.max(best, p.distanceTo(CL[c]) + Math.max(z.x, z.y, z.z)); }); return best; };
    reset();
    return {
      s, hint: 'Slide the yellow ball to change the lung. Pull the blue ball down to breathe in, then let it go.',
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; sound(); } },
        { label: () => s.playing ? 'Pause the breath' : 'Play the breath', act: () => { s.playing = !s.playing; k.dirty(); } }],
      update, reset,
      draw(x) {
        CASES.forEach((c, n) => { const on = n === s.stage, y = 140 + n * 46; x.fillStyle = on ? css(C.yellow) : '#3a414d'; x.fillRect(44, y - 28, 8, 34);
          x.font = (on ? '600 ' : '') + '32px ' + SANS; x.fillStyle = on ? '#e8eaee' : '#7f8896'; x.fillText(c.name, 68, y); });
        x.font = '600 32px ' + SANS; x.fillStyle = css(C.blue); x.fillText(PHASE_NAME[s.phase], 44, 308);
        // the breath as a bar: in, then out, with a mark at the moment shown
        const bx = 44, bw = 680, by = 324, inW = bw * T_IN / BT; x.fillStyle = '#2b5a77'; x.fillRect(bx, by, inW, 10); x.fillStyle = '#6b3a33'; x.fillRect(bx + inW, by, bw - inW, 10);
        x.fillStyle = '#e8eaee'; x.fillRect(bx + bw * (s.held ? T_IN * 0.5 : s.t) / BT - 2, by - 5, 4, 20);
        const step = STEPS[s.stage][STEP_AT[s.stage][s.phase]];
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; wrapText(x, step, 44, 384, 680, 38);
        x.font = '21px ' + SANS; x.fillStyle = '#8d95a3'; x.fillText('Educational use only. Not medical advice.', 44, 608);
        s.drawn = CASES[s.stage].name + '|' + step;
      },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; };
        const cued = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'cue') return log[i].id; return ''; }, n0 = log.length;
        T.step(2);
        o.starts_healthy = s.stage === 0 && sacMesh[0].visible && !sacMesh[1].visible && s.drawn.startsWith('Healthy lung|');
        o.silent_until_touched = !log.slice(n0).some(e => e.kind === 'say');
        // pulling the blue ball fills the sacs past the dashed lines, and the first grab starts the first clip
        T.dragTo(hb, BB.clone(), false); T.step();
        o.first_grab_says_s1 = said() === 'copd-trapped-air/s1.mp3' && cued() === 'air:healthy';
        o.pull_fills = T.near(s.k, 1.22, 1e-3) && reachOf(0) > GHOST * 1.15 && s.phase === 'in';
        T.release(); T.step();
        o.let_go_breathes_out = s.phase === 'out' && s.k < 1.22 && s.playing;
        s.t = 5.9; T.step();
        o.healthy_empties = s.phase === 'end' && reachOf(0) <= GHOST && s.drawn === 'Healthy lung|' + STEPS[0][3];
        const hCount = healthy.filter(c => c.ci === 0).length, hR = healthy.reduce((a, c) => a + c.r, 0) / healthy.length, healthyLumen = SEG[5].rl[Math.round(0.45 * (RINGS - 1))];
        // the rail's middle third is COPD: fewer, larger sacs, a narrow airway that closes further on the way out, air trapped
        T.dragTo(hs, stageAt(1)); T.step(2);
        const dCount = damaged.filter(c => c.ci === 0).length, dR = damaged.reduce((a, c) => a + c.r, 0) / damaged.length;
        o.rail_to_copd = s.stage === 1 && said() === 'copd-trapped-air/s2.mp3' && cued() === 'air:copd' && sacMesh[1].visible && !sacMesh[0].visible && dCount < hCount / 2 && dR > hR * 1.4 && T.near(hs.p.x, 0, 1e-4);
        const pin = Math.round(0.45 * (RINGS - 1));
        s.t = 2.2; T.step(); const open = SEG[5].rl[pin];
        s.t = 4.0; T.step(); const shut = SEG[5].rl[pin];
        o.copd_narrows_on_out = open < healthyLumen * 0.7 && shut < open * 0.5;
        s.t = 5.9; T.step(); const trapC = reachOf(0);
        o.copd_traps_air = trapC > GHOST * 1.12 && s.drawn === 'COPD|' + STEPS[1][3];
        // the last third: the bronchodilator widens the airway, and less air stays trapped, but some does
        T.dragTo(hs, stageAt(2)); T.step(2);
        o.rail_to_bd = s.stage === 2 && said() === 'copd-trapped-air/s3.mp3' && cued() === 'air:bd' && sacMesh[1].visible;
        s.t = 4.0; T.step(); const bdOpen = SEG[5].rl[pin];
        s.t = 5.9; T.step(); const trapB = reachOf(0);
        o.bd_wider_less_trapped = bdOpen > shut * 2 && trapB < trapC && trapB > GHOST * 1.04 && s.drawn === 'COPD with a bronchodilator|' + STEPS[2][3];
        // the blue ball cannot be pushed above the air that stays trapped
        T.dragTo(hb, BA.clone(), false); T.step(); o.ball_stops_at_trapped_air = T.near(s.k, CASES[2].kLow, 1e-3); T.release(); T.step();
        // Hear it again asks for the clip of the stage shown; Pause holds the breath
        const before = log.length; T.press(0); o.hear_again = log.length > before && said() === 'copd-trapped-air/s3.mp3';
        T.press(1); const t0 = s.t; T.step(3); o.pause_holds = !s.playing && s.t === t0; T.press(1); T.step(); o.play_resumes = s.playing && s.t !== t0;
        // Reset returns to the healthy lung at the start of a breath, with the sound stopped until the next touch
        reset(); T.step(2);
        o.reset_first_stage = s.stage === 0 && !s.started && T.near(hs.p.x, stageAt(0).x, 1e-6) && sacMesh[0].visible && s.drawn.startsWith('Healthy lung|');
        return o;
      },
    };
  },
};
