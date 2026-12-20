// Oxygen into the blood: one air sac grown large enough to stand beside, cut open at the front and wrapped in its
// net of tiny blood vessels. Red cells flow through the net, oxygen crosses the thin wall into them and carbon
// dioxide crosses out. A stage rail walks the flat page's steps, from a healthy air sac to one filled by pneumonia.
import { THREE, C, rng, wrapText, SANS } from '../kit.js';
import { say, cue, tick, breath, stopVoice } from '../sound.js';

const V3 = THREE.Vector3, SLUG = 'oxygen-into-blood';
const CS = new V3(-0.15, 0.25, 1.0), R = 0.95, RI = R - 0.05, TH0 = 0.8;      // the sac's centre, outer and inner radius, half-angle of the window cut in its front
const NP = 8, NS = 160, CP = 7, CAPR = 0.07, CELLR = 0.058, SPEED = 0.1, TSPEED = 0.22;
const PATH_TH = [-125, -90, -55, -20, 15, 50, 85, 120].map(d => d * Math.PI / 180), MP = 7;   // the marked cell's vessel runs over the top, toward the viewer
const LIN = 8 / 12, LEVEL = 0.42;                                                 // arriving hemoglobin drawn 8 of 12 places filled (the flat page's drawing choice); fluid top, as a share of RI
const RAIL_A = new V3(-1.5, -1.7, 0.02), RAIL_B = new V3(1.5, -1.7, 0.02), MAG = new V3(1.3, -1.05, 1.55);
// How full a cell's hemoglobin is at the share u of its way along the wall: healthy fills to 12 of 12, pneumonia to 10 of 12 (drawing choices, as on the flat page).
export const loadAt = (pn, u) => { const d = Math.max(0, u - 0.05); return pn ? LIN + (10 / 12 - LIN) * (1 - Math.exp(-d / 0.25)) : LIN + (1 - LIN) * (1 - Math.exp(-d / 0.12)); };
export const filledAt = (pn, u) => Math.round(loadAt(pn, u) * 12);
// The stages, in the flat page's order and words (its steps, with the source marks left out).
export const STAGES = [
  { pn: false, name: 'Air reaches the air sacs', steps: ['Air you breathe in travels down the airways into tiny air sacs. Your lungs have about 150 million of them.'] },
  { pn: false, name: 'The wall and its vessels', steps: ['The air sac wall is made of flat cells, with tiny blood vessels (capillaries) inside it. Blood arrives from the heart low in oxygen and carrying carbon dioxide, a waste gas.'] },
  { pn: false, name: 'Oxygen in, carbon dioxide out', steps: ['Oxygen passes quickly through the wall, from the air, where there is more, into the blood, where there is less. Carbon dioxide moves the other way, into the air.'] },
  { pn: false, name: 'Hemoglobin picks it up', steps: ['Hemoglobin, a protein in each red blood cell, picks up the oxygen: up to four molecules on each one. Oxygen on hemoglobin makes the blood bright red.'] },
  { pn: false, name: 'On to the heart and body', steps: ['The moving blood keeps the difference going: blood low in oxygen keeps arriving as the filled blood moves on.', 'The blood goes back to the heart, which pumps it through the aorta to the whole body.'] },
  { pn: true, name: 'Fluid and pus in the air sacs', steps: ['Pneumonia is an infection that affects one or both lungs.', 'The air sacs fill up with fluid or pus. Pus is a mixture of white blood cells, germs and dead tissue.'] },
  { pn: true, name: 'Less oxygen gets in', steps: ['Oxygen gets into the blood where an air sac holds air. With fluid in the sacs, pneumonia can keep the lungs from getting enough oxygen into the blood.', 'The blood leaves with less oxygen on its hemoglobin, so less oxygen goes on to the rest of the body.', 'A small sensor on a finger or ear, a pulse oximeter, measures how much oxygen is in the blood.'] },
];
const NST = STAGES.length, CLIPS = STAGES.map((_, i) => new URL('../audio/' + SLUG + '/s' + (i + 1) + '.mp3', import.meta.url));

// Several geometries joined into one, so a net of vessels is one mesh.
function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of list) {
    const c = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); nor.set(g.attributes.normal.array, ov * 3);
    if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i++) idx[oi++] = a[i] + ov; } else for (let i = 0; i < c; i++) idx[oi++] = ov + i;
    ov += c; g.dispose();
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0 }, o));
const glass = (color, opacity, o = {}) => mat(color, Object.assign({ transparent: true, opacity, depthWrite: false }, o));

export default {
  id: SLUG, group: 'Lungs', title: 'Oxygen into the blood', blurb: 'Stand beside an air sac as oxygen enters the blood.',
  create(k) {
    const r = rng(11), add = o => { o.frustumCulled = false; return k.add(o); };
    const s = { stage: 0, t: 0, cellU: 0.5, fill: 0, fillDrawn: -1, armed: false, filled: 0, spawned: 0, accO: 0, accC: 0, crossShown: 0, co2Shown: 0, streamShown: 0, drawn: '' };
    let breathCue = null;

    // ---------- the vessels: eight capillaries round the sac from the arriving vessel (left) to the leaving one (right) ----------
    const PP = [], curves = [];
    const store = (pts) => { const c = new THREE.CatmullRomCurve3(pts), sp = c.getSpacedPoints(NS - 1), a = new Float32Array(NS * 3); sp.forEach((p, n) => p.toArray(a, n * 3)); PP.push(a); curves.push(c); return c; };
    for (let i = 0; i < NP; i++) {
      const pts = []; for (let q = 0; q <= 24; q++) { const a = Math.PI * q / 24, th = PATH_TH[i] + 0.08 * Math.sin(5 * a + i * 1.7), rr = R + 0.03 + 0.015 * Math.sin(7 * a + i);
        pts.push(new V3(-Math.cos(a), Math.sin(a) * Math.cos(th), Math.sin(a) * Math.sin(th)).multiplyScalar(rr).add(CS)); }
      store(pts);
    }
    const LP = CS.clone().add(new V3(-(R + 0.03), 0, 0)), RP = CS.clone().add(new V3(R + 0.03, 0, 0));
    const ART = NP, VEN = NP + 1;
    store([new V3(-2.0, -0.75, 0.3), new V3(-1.8, -0.35, 0.68), new V3(-1.45, 0.1, 0.95), LP]);
    store([RP, new V3(1.15, 0.05, 0.9), new V3(1.45, -0.35, 0.6), new V3(1.65, -0.8, 0.35)]);
    const pathPt = (i, u, out) => { const P = PP[i], f = Math.min(Math.max(u, 0), 1) * (NS - 1), n = Math.min(NS - 2, Math.floor(f)), w = f - n, b = n * 3;
      return out.set(P[b] + (P[b + 3] - P[b]) * w, P[b + 1] + (P[b + 4] - P[b + 1]) * w, P[b + 2] + (P[b + 5] - P[b + 2]) * w); };
    const pathTan = (i, u, out) => { const P = PP[i], n = Math.min(NS - 2, Math.floor(Math.min(Math.max(u, 0), 1) * (NS - 1))) * 3; return out.set(P[n + 3] - P[n], P[n + 4] - P[n + 1], P[n + 5] - P[n + 2]).normalize(); };
    // the net: the eight capillaries and short links between neighbours, as one mesh
    const tubes = curves.slice(0, NP).map(c => new THREE.TubeGeometry(c, 90, CAPR, 8));
    for (let i = 0; i < NP - 1; i++) for (const a of (i % 2 ? [0.3, 0.62] : [0.45, 0.8])) {
      const p = new V3(), q = new V3(); pathPt(i, a, p); pathPt(i + 1, a + 0.03, q);
      const m = p.clone().add(q).multiplyScalar(0.5).sub(CS).setLength(R + 0.03).add(CS);
      tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p, m, q]), 12, 0.045, 6));
    }
    const capMat = glass(0xd98a86, 0.5, { roughness: 0.5 }), net = add(new THREE.Mesh(merge(tubes), capMat));
    const artMat = glass(0x9a4a55, 0.5), venMat = glass(0xd9767a, 0.5);
    add(new THREE.Mesh(new THREE.TubeGeometry(curves[ART], 40, 0.11, 10), artMat)); add(new THREE.Mesh(new THREE.TubeGeometry(curves[VEN], 40, 0.11, 10), venMat));

    // ---------- the air sac: a thin shell with a window cut in the front, its rim, the flat lining cells, the airway ----------
    const shellGeo = r0 => new THREE.SphereGeometry(r0, 56, 36, 0, Math.PI * 2, TH0, Math.PI - TH0).rotateX(Math.PI);   // the cut cap faces the viewer (−y)
    const sac = add(new THREE.Mesh(shellGeo(R), glass(0xf2c4bc, 0.26, { roughness: 0.8 }))); sac.position.copy(CS);
    const inner = add(new THREE.Mesh(shellGeo(RI), glass(0xe8a7a0, 0.32, { side: THREE.BackSide, roughness: 0.8 }))); inner.position.copy(CS);
    const rim = add(new THREE.Mesh(new THREE.TorusGeometry(R * Math.sin(TH0) - 0.02, 0.028, 10, 72).rotateX(Math.PI / 2), mat(0xe39a95)));
    rim.position.set(CS.x, CS.y - (R - 0.025) * Math.cos(TH0), CS.z);
    const tq = new THREE.Quaternion(), tm = new THREE.Matrix4(), ts = new V3(), tv = new V3(), tv2 = new V3(), tv3 = new V3(), YAX = new V3(0, 1, 0), tcol = new THREE.Color();
    const nucl = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), mat(0xa8607a, { roughness: 0.5 }), 26));
    for (let n = 0; n < 26;) { tv.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); if (tv.lengthSq() > 1 || tv.lengthSq() < 0.05) continue; tv.normalize(); if (-tv.y > Math.cos(TH0) - 0.08) continue;
      tq.setFromUnitVectors(YAX, tv); tm.compose(tv2.copy(tv).multiplyScalar(RI - 0.004).add(CS), tq, ts.set(0.075, 0.016, 0.05)); nucl.setMatrixAt(n++, tm); }
    const dA = new V3(-0.25, 0.45, 0.86).normalize();
    const airway = new THREE.CatmullRomCurve3([dA.clone().multiplyScalar(RI - 0.3).add(CS), dA.clone().multiplyScalar(R + 0.15).add(CS), dA.clone().multiplyScalar(R + 0.55).add(CS).add(new V3(0.05, 0.12, 0.05))]);
    add(new THREE.Mesh(new THREE.TubeGeometry(airway, 30, 0.19, 16), glass(0xf0d2cb, 0.42, { side: THREE.DoubleSide })));

    // ---------- red cells: biconcave discs, one instanced mesh for all ----------
    const prof = [], half = q => 0.5 * Math.sqrt(Math.max(0, 1 - q * q)) * (0.207 + 2.0 * q * q - 1.12 * q ** 4);
    for (let i = 0; i <= 12; i++) { const q = Math.max(0.002, Math.sin(i / 12 * Math.PI / 2)); prof.push(new THREE.Vector2(q, -half(q))); }
    for (let i = 11; i >= 0; i--) { const q = Math.max(0.002, Math.sin(i / 12 * Math.PI / 2)); prof.push(new THREE.Vector2(q, half(q))); }
    const NCAP = NP * CP, MARK = NCAP, TA = NCAP + 1, TV = TA + 5, NC = TV + 5;
    const cells = add(new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 20).scale(CELLR, CELLR, CELLR), mat(0xffffff, { roughness: 0.45 }), NC));
    const DARK = new THREE.Color(0x5e1420), BRIGHT = new THREE.Color(0xe0303a);
    const colourOf = (L, out) => out.copy(DARK).lerp(BRIGHT, Math.max(0, Math.min(1, (L - LIN) / (1 - LIN))));
    for (let i = 0; i < NC; i++) cells.setColorAt(i, DARK);
    const placeCell = (idx, path, u, L, sc = 1) => { pathPt(path, u, tv); pathTan(path, u, tv2); tq.setFromUnitVectors(YAX, tv2); tm.compose(tv, tq, ts.setScalar(sc)); cells.setMatrixAt(idx, tm); cells.setColorAt(idx, colourOf(L, tcol)); };
    const capU = (i, j) => ((j + 0.37 * i) / CP + s.t * SPEED) % 1;

    // ---------- gas: oxygen as blue pairs, carbon dioxide as grey triples ----------
    const pairGeo = () => merge([new THREE.SphereGeometry(1, 10, 8).translate(-0.8, 0, 0), new THREE.SphereGeometry(1, 10, 8).translate(0.8, 0, 0)]);
    const NA = 36, NAW = 10, NX = 40, O2B = NA, XB = NA + NAW, NO2 = XB + NX, NCO = 34, GS = 0.03;
    const o2 = add(new THREE.InstancedMesh(pairGeo(), mat(0x3b82e0, { roughness: 0.35, emissive: 0x0c2a5c }), NO2));
    const co2 = add(new THREE.InstancedMesh(merge([new THREE.SphereGeometry(1, 10, 8), new THREE.SphereGeometry(0.85, 10, 8).translate(-1.55, 0, 0), new THREE.SphereGeometry(0.85, 10, 8).translate(1.55, 0, 0)]), mat(0x8a909b, { roughness: 0.4 }), NCO));
    const hide = (mesh, i) => { tm.makeScale(1e-5, 1e-5, 1e-5); mesh.setMatrixAt(i, tm); };
    const putGas = (mesh, i, p, sc, spin) => { tq.setFromAxisAngle(tv3.set(Math.sin(spin), Math.cos(spin), 0.4).normalize(), spin * 3); tm.compose(p, tq, ts.setScalar(sc)); mesh.setMatrixAt(i, tm); };
    const air = new Float32Array(NA * 6), aw = new Float32Array(NAW * 3);
    const seedAir = () => { for (let i = 0; i < NA; i++) { do { tv.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); } while (tv.length() > 1); tv.multiplyScalar(RI - 0.15).add(CS).toArray(air, i * 6); air[i * 6 + 3] = (r() - 0.5) * 0.2; air[i * 6 + 4] = (r() - 0.5) * 0.2; air[i * 6 + 5] = (r() - 0.5) * 0.2; }
      for (let i = 0; i < NAW; i++) { aw[i * 3] = i / NAW; aw[i * 3 + 1] = (r() - 0.5) * 0.18; aw[i * 3 + 2] = (r() - 0.5) * 0.18; } };
    // crossings: [path, slot, start x, y, z, age, length]; carbon dioxide: [start x, y, z, end x, y, z, age]
    const X = new Float32Array(NX * 7).fill(-1), CO = new Float32Array(NCO * 7).fill(-1);

    // ---------- pneumonia: fluid that rises in the sac, with white blood cells, germs and bits of dead tissue ----------
    const FM = 16, FSEG = 40, fpos = new Float32Array((FSEG + 1) * (FM + 1) * 3), fidx = [];
    for (let i = 0; i < FSEG; i++) for (let j = 0; j < FM; j++) { const a = i * (FM + 1) + j, b = a + FM + 1; fidx.push(a, b, a + 1, b, b + 1, a + 1); }
    const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); fgeo.setIndex(fidx);
    const fluid = add(new THREE.Mesh(fgeo, glass(0xe6c46e, 0.55, { side: THREE.DoubleSide, roughness: 0.3 })));
    const levelNow = () => -RI + (LEVEL * RI + RI) * s.fill;
    function setFluid() {
      const L = levelNow(); for (let i = 0; i <= FSEG; i++) { const ph = i / FSEG * Math.PI * 2, c = Math.cos(ph), sn = Math.sin(ph);
        for (let j = 0; j <= FM; j++) { const z = j < FM ? -RI + (L + RI) * j / (FM - 1) : L, rr = j < FM ? Math.sqrt(Math.max(0, RI * RI - z * z)) * 0.99 : 0, o = (i * (FM + 1) + j) * 3;
          fpos[o] = CS.x + rr * c; fpos[o + 1] = CS.y + rr * sn; fpos[o + 2] = CS.z + z; } }
      fgeo.attributes.position.needsUpdate = true; fgeo.computeVertexNormals(); fluid.visible = s.fill > 0.01;
      for (const it of pus) { const show = s.fill > 0.01 && it.z < L - 0.04; tm.compose(show ? it.p : tv.set(0, 0, -50), it.q, show ? it.sc : ts.setScalar(1e-5)); it.mesh.setMatrixAt(it.i, tm); it.mesh.instanceMatrix.needsUpdate = true; }
      s.fillDrawn = s.fill;
    }
    const wbc = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), glass(0xf1e8f2, 0.85, { depthWrite: true, roughness: 0.7 }), 6));
    const lobes = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat(0x6c3f8a), 18));
    const germs = add(new THREE.InstancedMesh(pairGeo(), mat(0x5b2a70, { roughness: 0.5 }), 12));
    const debris = add(new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), mat(0xc7a1a0, { roughness: 0.9 }), 7));
    const pus = [], inFluid = (out, pad) => { do { out.set(r() * 2 - 1, r() * 1.4 - 1, r() * 2 - 1); } while (out.length() > 1 || out.z * (RI - pad) > LEVEL * RI - 0.12); return out.multiplyScalar(RI - pad).add(CS); };
    const item = (mesh, i, p, sc) => pus.push({ mesh, i, p: p.clone(), z: p.z - CS.z, q: new THREE.Quaternion().setFromAxisAngle(new V3(r(), r(), r()).normalize(), r() * 6), sc: sc.clone() });
    for (let i = 0; i < 6; i++) { const p = inFluid(new V3(), 0.2), sc = 0.1 + r() * 0.025; item(wbc, i, p, new V3(sc, sc * 0.9, sc * 0.95));
      for (let j = 0; j < 3; j++) { const a = j * 2.1 + r(); item(lobes, i * 3 + j, p.clone().add(new V3(Math.cos(a) * 0.04, Math.sin(a) * 0.04, (r() - 0.5) * 0.03)), new V3(0.035, 0.028, 0.03)); } }
    for (let i = 0; i < 12; i++) item(germs, i, inFluid(new V3(), 0.12), new V3(0.026, 0.02, 0.02));
    for (let i = 0; i < 7; i++) { const sc = 0.03 + r() * 0.02; item(debris, i, inFluid(new V3(), 0.12), new V3(sc, sc * 0.6, sc * 0.8)); }
    const WBC0 = pus[0].p;

    // ---------- the close-up: three hemoglobin proteins inside the marked cell, twelve oxygen places ----------
    const bubbleMat = glass(0x8a1f2c, 0.3, { side: THREE.DoubleSide, roughness: 0.4 });
    const bubble = add(new THREE.Mesh(new THREE.SphereGeometry(0.44, 32, 20), bubbleMat)); bubble.position.copy(MAG);
    const subs = add(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat(0xffffff, { roughness: 0.5 }), 12));
    const hemes = add(new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.35, 12), mat(0x7a2a2a, { emissive: 0x3a0a0a }), 12));
    const hbO2 = add(new THREE.InstancedMesh(pairGeo(), mat(0x3b82e0, { roughness: 0.35, emissive: 0x0c2a5c }), 12));
    const HBC = [new V3(-0.16, 0, 0.09), new V3(0.16, 0, 0.09), new V3(0, -0.02, -0.17)], TET = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(a => new V3(...a).normalize());
    const SITE = [];
    HBC.forEach((c, h) => TET.forEach((d, j) => { const n = h * 4 + j, p = d.clone().multiplyScalar(0.06).add(c).add(MAG);
      tm.compose(p, tq.identity(), ts.setScalar(0.062)); subs.setMatrixAt(n, tm); subs.setColorAt(n, tcol.set(j === 0 || j === 3 ? 0xe58b8f : 0xcf727a));
      tq.setFromUnitVectors(YAX, d); tm.compose(d.clone().multiplyScalar(0.118).add(c).add(MAG), tq, ts.set(0.024, 0.024, 0.024)); hemes.setMatrixAt(n, tm);
      SITE.push({ p: d.clone().multiplyScalar(0.165).add(c).add(MAG), q: new THREE.Quaternion().setFromUnitVectors(new V3(1, 0, 0), new V3(-d.z, d.x, d.y).normalize()) }); }));
    const setFilled = f => { s.filled = f; SITE.forEach((st, n) => { tm.compose(st.p, st.q, ts.setScalar(n < f ? 0.028 : 1e-5)); hbO2.setMatrixAt(n, tm); }); hbO2.instanceMatrix.needsUpdate = true; };
    const leader = k.dyn(2, 0xffe14d, 0.7);

    // ---------- arrows for the flow, the rail and the labels ----------
    const arrA = k.arrow(0x8a2030, { shaft: 0.025, head: 0.13, headR: 0.055 }), arrV = k.arrow(0xe0404a, { shaft: 0.025, head: 0.13, headR: 0.055 });
    pathPt(ART, 0.1, tv).z += 0.24; pathPt(ART, 0.6, tv2).z += 0.24; arrA.set(tv, tv2); pathPt(VEN, 0.35, tv).z += 0.24; pathPt(VEN, 0.9, tv2).z += 0.24; arrV.set(tv, tv2);
    const arrows = [arrA.shaft, arrA.head, arrV.shaft, arrV.head];
    const rail = k.rail(RAIL_A, RAIL_B), notch = u => rail.at(u);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, RAIL_B.x - RAIL_A.x, 8).rotateZ(Math.PI / 2).translate((RAIL_A.x + RAIL_B.x) / 2, RAIL_A.y, RAIL_A.z), mat(0x596273)));
    const dots = add(new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 12, 8), mat(0xffffff, { roughness: 0.4 }), NST));
    for (let n = 0; n < NST; n++) { tm.makeTranslation(notch(n / (NST - 1))); dots.setMatrixAt(n, tm); dots.setColorAt(n, tcol.set(STAGES[n].pn ? 0xd8aa45 : 0x5b9cf0)); }
    const lab = (text, color, p) => { const w = Math.max(1, Math.ceil((text.length * 23 + 30) / 256)), l = k.label(text, color, { upright: true, px: 44, wide: w, size: 0.75 }); l.position.copy(p); l.material.depthTest = false; l.renderOrder = 20; return l; };   // labels stay readable through the fluid and the sac
    const LT = '#e8eaee', L = {
      sac: lab('air sac (alveolus)', LT, new V3(-1.55, -0.6, 1.45)), airway: lab('airway', LT, dA.clone().multiplyScalar(R + 0.62).add(CS).add(new V3(-0.38, 0, 0.1))),
      wall: lab('wall: a layer of flat cells', LT, new V3(0.55, -0.75, 0.32)), cap: lab('tiny blood vessels (capillaries)', LT, new V3(-1.05, 0.2, 2.2)),
      inn: lab('from the heart, low in oxygen', '#e0a0a8', new V3(-1.55, -0.85, 0.05)), out: lab('back to the heart, then the body', '#ff8a8a', new V3(1.3, -1.0, 0.08)),
      rbc: lab('the marked red cell', '#ffe14d', new V3()), o2: lab('oxygen', '#7fb0f5', new V3(-0.55, -0.3, 0.75)), co2: lab('carbon dioxide', '#c3c9d3', new V3(0.3, -0.3, 1.3)),
      hb: lab('hemoglobin in the marked cell', LT, MAG.clone().add(new V3(-0.3, 0, 0.6))),
      fluid: lab('fluid and pus', '#e8c870', new V3(-0.35, -0.85, 0.42)), wbc: lab('white blood cell', LT, WBC0.clone().add(new V3(0, -0.15, 0.2))), germ: lab('germs', LT, new V3(0.35, -0.6, 0.85)),
      pocket: lab('only a little air left', '#9ec3ee', CS.clone().add(new V3(0.75, -0.75, 0.95))),
    };
    lab('Healthy air sac', '#5b9cf0', new V3(-0.5, -1.75, -0.24)); lab('Pneumonia', '#d8aa45', new V3(1.25, -1.75, -0.24));
    const SHOW = { sac: [0, 1, 2, 3, 4], airway: [0], wall: [1], cap: [1, 2], inn: [1, 4], out: [4, 6], rbc: [1, 2, 3, 4, 6], o2: [2], co2: [2], hb: [3, 4, 6], fluid: [5, 6], wbc: [5], germ: [5], pocket: [5, 6] };

    // ---------- the two handles: the marked red cell (first, so it moves toward −x), then the stage ball on the rail ----------
    const onPath = v => { const P = PP[MP]; let best = 1e9, bi = 0; for (let n = 0; n < NS; n++) { const dx = v.x - P[n * 3], dy = v.y - P[n * 3 + 1], dz = v.z - P[n * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < best) { best = d; bi = n; } }
      s.cellU = bi / (NS - 1); return v.set(P[bi * 3], P[bi * 3 + 1], P[bi * 3 + 2]); };
    const cellH = k.handle(pathPt(MP, s.cellU, new V3()), C.yellow, { radius: 0.12, constrain: onPath });
    const stageOf = p => Math.round(rail.t(p) * (NST - 1));
    const railH = k.handle(notch(0), C.white, { radius: 0.14, constrain: rail.constrain, onRelease: h => h.p.copy(notch(stageOf(h.p) / (NST - 1))) });

    // ---------- stages and sound ----------
    function arm() { if (s.armed) return; s.armed = true; breathCue = cue('breath', breath(4, 0.55), { at: sac, gain: STAGES[s.stage].pn ? 0.1 : 0.18 }); }
    function apply() {
      const st = s.stage, pn = STAGES[st].pn;
      cells.visible = st >= 1; capMat.opacity = st === 0 ? 0.2 : 0.5; artMat.opacity = venMat.opacity = st === 0 ? 0.2 : 0.5;
      bubble.visible = subs.visible = hemes.visible = hbO2.visible = st === 3 || st === 4 || st === 6; leader.obj.visible = bubble.visible;
      for (const a of arrows) a.visible = st === 4;
      for (const key in SHOW) L[key].visible = SHOW[key].includes(st);
      for (let n = 0; n < NST; n++) { tm.makeTranslation(notch(n / (NST - 1))); if (n === st) tm.scale(ts.setScalar(1.6)); dots.setMatrixAt(n, tm); } dots.instanceMatrix.needsUpdate = true;
      if (breathCue) breathCue.gain = pn ? 0.1 : 0.18;
      k.dirty();
    }
    function setStage(n, speak) { n = Math.max(0, Math.min(NST - 1, n)); if (n === s.stage) return; s.stage = n; apply(); if (speak) say(CLIPS[n]); }

    function spawnCross(pn) {
      for (let tries = 0; tries < 6; tries++) {
        const i = Math.floor(r() * NP), j = Math.floor(r() * CP), u = capU(i, j); if (u < 0.04 || u > 0.6) continue;
        pathPt(i, u, tv).sub(CS).setLength(RI - 0.18).add(CS); if (pn && tv.z - CS.z < levelNow() + 0.04) continue;
        let slot = -1; for (let q = 0; q < NX; q++) if (X[q * 7] < 0) { slot = q * 7; break; } if (slot < 0) return;
        X[slot] = i; X[slot + 1] = j; X[slot + 2] = tv.x; X[slot + 3] = tv.y; X[slot + 4] = tv.z; X[slot + 5] = 0; X[slot + 6] = pn ? 2.6 : 1.1; s.spawned++; return;
      }
    }
    function spawnCO2() {
      let slot = -1; for (let q = 0; q < NCO; q++) if (CO[q * 7 + 6] < 0) { slot = q * 7; break; } if (slot < 0) return;
      for (let tries = 0; tries < 6; tries++) {
        const i = Math.floor(r() * NP), j = Math.floor(r() * CP), u = capU(i, j); if (u < 0.05 || u > 0.6) continue;
        pathPt(i, u, tv2); tv.copy(tv2).sub(CS).setLength(RI - 0.3 - r() * 0.2).add(CS); tv.x += (r() - 0.5) * 0.2;
        if (STAGES[s.stage].pn && tv.z - CS.z < levelNow() + 0.04) continue;
        tv2.toArray(CO, slot); tv.toArray(CO, slot + 3); CO[slot + 6] = 0; return;
      }
    }

    seedAir(); setFluid(); setFilled(8); apply();
    return {
      hint: 'Slide the white ball along the rail to change stage. Hold the yellow ball to move the marked red cell.',
      buttons: [{ label: () => 'Hear it again', act: () => { arm(); say(CLIPS[s.stage]); } },
        { label: () => s.stage < NST - 1 ? 'Next stage' : 'First stage', act: () => { arm(); const n = (s.stage + 1) % NST; railH.p.copy(notch(n / (NST - 1))); setStage(n, true); } }],
      s, setStage, cellH, railH,
      update(dt) {
        s.t += dt; const st = s.stage, pn = STAGES[st].pn;
        if (!s.armed && (cellH.held || railH.held)) { arm(); say(CLIPS[s.stage]); }
        if (railH.held) setStage(stageOf(railH.p), true);
        // fluid rises in pneumonia and drains when the patient goes back
        const goal = pn ? 1 : 0; if (s.fill !== goal) { s.fill = goal > s.fill ? Math.min(goal, s.fill + dt * 1.2) : Math.max(goal, s.fill - dt * 1.5); }
        if (s.fill !== s.fillDrawn) setFluid();
        const lvl = levelNow();
        // the cells, coloured by how full their hemoglobin is
        if (!cellH.held) { s.cellU += dt * SPEED; if (s.cellU > 1) s.cellU -= 1; pathPt(MP, s.cellU, cellH.p); }
        for (let i = 0; i < NP; i++) for (let j = 0; j < CP; j++) { const u = capU(i, j); placeCell(i * CP + j, i, u, loadAt(pn, u)); }
        placeCell(MARK, MP, s.cellU, loadAt(pn, s.cellU), 1.15);
        for (let j = 0; j < 5; j++) { const u = (j / 5 + s.t * TSPEED) % 1; placeCell(TA + j, ART, u, LIN, 1.3); placeCell(TV + j, VEN, u, loadAt(pn, 1), 1.3); }
        cells.instanceMatrix.needsUpdate = true; cells.instanceColor.needsUpdate = true;
        L.rbc.position.copy(cellH.p).z += 0.24;
        // oxygen drifting in the air; in pneumonia only in the pocket above the fluid
        const nAir = pn ? 12 : NA;
        for (let i = 0; i < NA; i++) {
          const o = i * 6; if (i >= nAir) { hide(o2, i); continue; }
          for (let c = 3; c < 6; c++) air[o + c] = Math.max(-0.16, Math.min(0.16, air[o + c] + (r() - 0.5) * 0.5 * dt));
          tv.fromArray(air, o).addScaledVector(tv2.fromArray(air, o + 3), dt); tv2.copy(tv).sub(CS);
          if (tv2.length() > RI - 0.12 || (pn && tv2.z < lvl + 0.06)) { for (let c = 3; c < 6; c++) air[o + c] *= -1; if (pn && tv2.z < lvl + 0.06) { tv2.z = lvl + 0.08; const hmax = Math.sqrt(Math.max(0.01, (RI - 0.14) ** 2 - tv2.z * tv2.z)), hh = Math.hypot(tv2.x, tv2.y); if (hh > hmax) { tv2.x *= hmax / hh; tv2.y *= hmax / hh; } air[o] = CS.x + tv2.x; air[o + 1] = CS.y + tv2.y; air[o + 2] = CS.z + tv2.z; } }
          else tv.toArray(air, o);
          putGas(o2, i, tv.fromArray(air, o), GS, i * 0.7 + s.t * 0.3);
        }
        // the breath in the airway: in for the first share of each four seconds, out for the rest
        const inhale = (s.t % 4) / 4 < 0.45; s.streamShown = 0;
        for (let i = 0; i < NAW; i++) { let v = aw[i * 3] + (inhale ? 0.42 : -0.36) * dt; v = ((v % 1) + 1) % 1; aw[i * 3] = v;
          if (pn && i % 3) { hide(o2, O2B + i); continue; }
          airway.getPointAt(1 - v, tv); tv.x += aw[i * 3 + 1]; tv.y += aw[i * 3 + 2]; putGas(o2, O2B + i, tv, GS, i + s.t); s.streamShown++; }
        // oxygen crossing the wall into the cells, from stage three on
        const crossing = st >= 2 && st !== 5 || st === 5 && s.fill > 0.9;
        if (crossing) { s.accO += (pn ? 1.5 : 10) * dt; while (s.accO >= 1) { s.accO -= 1; spawnCross(pn); } }
        s.crossShown = 0;
        for (let q = 0; q < NX; q++) {
          const b = q * 7; if (X[b] < 0 || !crossing) { X[b] = -1; hide(o2, XB + q); continue; }
          X[b + 5] += dt; const w = X[b + 5] / X[b + 6]; if (w >= 1) { X[b] = -1; hide(o2, XB + q); continue; }
          pathPt(X[b], capU(X[b], X[b + 1]), tv2); const e = w * w * (3 - 2 * w); tv.set(X[b + 2], X[b + 3], X[b + 4]).lerp(tv2, e);
          putGas(o2, XB + q, tv, GS * (w > 0.8 ? (1 - w) * 5 : 1), q); s.crossShown++;
        }
        o2.instanceMatrix.needsUpdate = true;
        // carbon dioxide: riding with the arriving blood in stage two, crossing out into the air from stage three on
        s.co2Shown = 0;
        if (st === 1) { let n = 0; for (let i = 0; i < NP && n < NCO; i++) for (let j = 0; j < CP && n < NCO; j++) { const u = capU(i, j) - 0.5 / CP; if (u < 0.02 || u > 0.5) continue; putGas(co2, n++, pathPt(i, u, tv), GS * 0.9, n); }
          s.co2Shown = n; for (let q = n; q < NCO; q++) hide(co2, q); CO.fill(-1); }
        else if (st >= 2) {
          s.accC += 4 * dt; while (s.accC >= 1) { s.accC -= 1; spawnCO2(); }
          for (let q = 0; q < NCO; q++) { const b = q * 7; if (CO[b + 6] < 0) { hide(co2, q); continue; } CO[b + 6] += dt; const w = CO[b + 6] / 1.8;
            if (w >= 1) { CO[b + 6] = -1; hide(co2, q); continue; } const e = 1 - (1 - w) * (1 - w);
            tv.set(CO[b], CO[b + 1], CO[b + 2]).lerp(tv2.set(CO[b + 3], CO[b + 4], CO[b + 5]), e); putGas(co2, q, tv, GS * 0.9 * (w > 0.75 ? (1 - w) * 4 : 1), q + w); s.co2Shown++; }
        } else for (let q = 0; q < NCO; q++) hide(co2, q);
        co2.instanceMatrix.needsUpdate = true;
        // the close-up follows the marked cell: its colour and how many oxygen places are filled
        if (bubble.visible) {
          const Lm = loadAt(pn, s.cellU), f = Math.round(Lm * 12); if (f !== s.filled) setFilled(f); bubbleMat.color.copy(colourOf(Lm, tcol));
          tv.copy(MAG).sub(cellH.p).setLength(0.13).add(cellH.p); leader.put(0, tv); tv.copy(cellH.p).sub(MAG).setLength(0.45).add(MAG); leader.put(1, tv); leader.flush(2);
        }
        k.dirty(); tick();
      },
      draw(x, W) {
        const st = STAGES[s.stage];
        x.font = '600 30px ' + SANS; x.fillStyle = st.pn ? '#d8aa45' : '#5b9cf0'; x.fillText(st.pn ? 'Pneumonia' : 'Healthy air sac', 44, 124);
        for (let n = 0; n < NST; n++) { x.beginPath(); x.arc(W - 60 - (NST - 1 - n) * 36 - (n < 5 ? 14 : 0), 114, n === s.stage ? 12 : 8, 0, 7); x.fillStyle = n === s.stage ? '#ffe14d' : STAGES[n].pn ? '#8a7440' : '#3d5f8c'; x.fill(); }
        x.font = '600 38px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(st.name, 44, 178);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3'; let y = 232; for (const p of st.steps) y = wrapText(x, p, 44, y, W - 88, 38) + 10;
        x.font = '21px ' + SANS; x.fillStyle = '#8d95a3'; x.fillText('Educational use only. Not medical advice.', 44, 604);
        s.drawn = st.name;
      },
      reset() {
        stopVoice(); if (breathCue) { breathCue.stop(); breathCue = null; } s.armed = false;
        s.t = 0; s.cellU = 0.5; s.fill = 0; s.accO = s.accC = 0; s.spawned = 0; X.fill(-1); CO.fill(-1); seedAir(); setFluid(); setFilled(8);
        pathPt(MP, 0.5, cellH.p); railH.p.copy(notch(0)); s.stage = 0; apply();
      },
      test(T) {
        const o = {}, log = window.__sound.log, clip = n => SLUG + '/s' + (n + 1) + '.mp3';
        const says = from => log.slice(from).filter(e => e.kind === 'say').map(e => e.id), lastSay = () => { const a = says(0); return a[a.length - 1]; };
        const atU = u => pathPt(MP, u, new V3()), redOf = () => { const c = new THREE.Color(); cells.getColorAt(MARK, c); return c.r; };
        T.step(2);
        o.starts_at_stage_one = s.stage === 0 && !cells.visible && !fluid.visible && !bubble.visible && s.drawn === STAGES[0].name && s.streamShown === NAW && T.near(capMat.opacity, 0.2);
        let n0 = log.length; const off = atU(0.3); T.dragTo(cellH, off.clone().add(off.clone().sub(CS).setLength(0.25)));
        o.first_grab_speaks_stage_one = says(n0).join() === clip(0) && log.slice(n0).some(e => e.kind === 'cue' && e.id === 'breath');
        o.cell_kept_in_its_vessel = T.near(cellH.p.distanceTo(atU(s.cellU)), 0, 1e-6) && Math.abs(s.cellU - 0.3) < 0.03;
        // the rail reaches every stage; each asks for its own clip and shows its own text
        let every = true, rate = [0, 0];
        for (let n = 0; n < NST; n++) {
          n0 = log.length; T.dragTo(railH, notch(n / (NST - 1)).add(new V3(0, 0.3, 0.2))); T.step(2);
          const spoke = n === 0 ? lastSay() === clip(0) : says(n0).join() === clip(n);
          every = every && s.stage === n && spoke && s.drawn === STAGES[n].name && T.near(railH.p.x, notch(n / (NST - 1)).x, 1e-6);
          if (n === 1) o.stage2_blood_and_carbon_dioxide = cells.visible && T.near(capMat.opacity, 0.5) && s.co2Shown > 5 && s.crossShown === 0;
          if (n === 2) { const a = s.spawned; T.step(30); rate[0] = s.spawned - a; o.stage3_gas_crosses = s.crossShown > 2 && s.co2Shown > 0 && L.o2.visible; }
          if (n === 3) { T.dragTo(cellH, atU(0.01)); T.step(); const f0 = s.filled, r0 = redOf(); T.dragTo(cellH, atU(0.95)); T.step(); o.stage4_hemoglobin_fills = bubble.visible && arrows.every(a => !a.visible) && f0 === 8 && s.filled === 12 && redOf() > r0 + 0.1; }
          if (n === 4) o.stage5_flow_on = arrows.every(a => a.visible) && L.out.visible && L.inn.visible && bubble.visible;
          if (n === 5) { T.step(50); o.stage6_fluid_fills = fluid.visible && s.fill > 0.9 && !bubble.visible && L.wbc.visible && pus.filter(p => p.z < levelNow() - 0.04).length === pus.length && s.streamShown < NAW; }
          if (n === 6) { const a = s.spawned; T.step(30); rate[1] = s.spawned - a; T.dragTo(cellH, atU(0.95)); T.step(); o.stage7_less_oxygen = bubble.visible && s.filled === 10 && rate[0] >= 3 && rate[1] < rate[0] / 2; }
        }
        o.rail_reaches_every_stage = every;
        n0 = log.length; T.press(0); o.hear_it_again = says(n0).join() === clip(6) && s.stage === 6;
        n0 = log.length; T.press(1); T.press(1); o.next_stage_wraps_and_speaks = s.stage === 1 && says(n0).join() === clip(0) + ',' + clip(1) && T.near(railH.p.x, notch(1 / 6).x, 1e-6);
        this.reset(); T.step(2); o.reset_first_stage = s.stage === 0 && s.fill === 0 && !fluid.visible && !bubble.visible && T.near(railH.p.x, RAIL_A.x, 1e-6) && !s.armed && s.drawn === STAGES[0].name;
        return o;
      },
    };
  },
};
