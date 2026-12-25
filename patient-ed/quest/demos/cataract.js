// Cataract: an eye cut open down the middle, held in the hands. Light runs in through the pupil and the lens and meets at
// one spot on the retina. Sliding along the rail clouds the lens: clumps of protein grow, turn the lens yellow-brown, stop
// some of the light and scatter the rest, and the card beside the eye shows the room as that eye would see it. The last
// stage breaks the cloudy lens up, takes it out and leaves a clear artificial lens in the capsule. Stages, names and
// sentences follow patient-ed/cataract/. The eye wall, cornea and cutting helpers are those of glaucoma.js.
import { THREE, C, css, rng, wrapText, SANS } from '../kit.js';
import { say, tick } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI;
const clip = n => new URL('../audio/cataract/s' + (n + 1) + '.mp3', import.meta.url);

export const STAGES = [
  { name: 'A clear lens', short: 'Clear', steps: [
    'Light comes in through the cornea, the clear front window of the eye, and through the pupil.',
    'Just behind the pupil sits the lens. It is clear, and with the cornea it focuses the light on the retina.',
    'The retina turns the light into signals. The optic nerve carries them to the brain, which turns them into the picture you see.'] },
  { name: 'An early cataract', short: 'Early', steps: [
    'From about age 40, proteins in the lens start to break down and clump together.',
    'A clump makes a cloudy area in the lens. That cloudy area is a cataract.',
    'It usually grows slowly. At first, you may not notice any change.',
    'A cataract can form in one eye or both, but it does not spread from one eye to the other.'] },
  { name: 'An advanced cataract', short: 'Advanced', steps: [
    'Over time the clumps grow bigger and thicker, and more of the lens turns cloudy.',
    'Light cannot easily pass through the clumps, so less light reaches the retina, and it is harder to focus.',
    'The lens may turn yellow or brown. Colors look faded, especially blue.',
    'Vision gets blurry and hazy. Lamps and sunlight can seem too bright, with a halo around lights.',
    'Without treatment, a cataract can lead to vision loss.'] },
  { name: 'A new, clear lens', short: 'New lens', steps: [
    'Surgery is the only way to remove a cataract.',
    'The eye is numbed. Through a tiny opening, the cloudy lens is broken up and removed.',
    'The capsule, the thin pocket that held the lens, stays. A clear artificial lens goes inside it.',
    'Most people see better afterward, though vision can be blurry at first while the eye heals. Glasses may still be needed.',
    'The cataract cannot grow back. Months or years later the capsule can turn cloudy, and a laser can open it.'] },
];
export const CENTRE = [1 / 8, 3 / 8, 5 / 8, 7 / 8];
export const stageOf = t => Math.max(0, Math.min(3, Math.floor(t * 4)));
export const CLOUD = [0, 0.38, 1, 0];            // how cloudy the lens is drawn (no source gives a size)
const OPSEC = 5;                                  // seconds the drawn operation takes

// ---- eye geometry, in the eye's own frame: a along the line of sight (front at -a), r out from that line ----
const R = 0.9, RI = 0.83, CX = 0.25, CZ = 0.95;                       // outer and inner radius of the eye wall; centre in the math frame
const CO = { c: -0.416, r: 0.6 }, CI = { c: -0.4247, r: 0.5553 };     // cornea, outer and inner surfaces (spheres on the axis)
const RD = 0.2, RN = 0.25, AEND = 1.5;                               // optic nerve head and nerve radius, end of the nerve
const LIMBUS = [-0.749, 0.5], ANGLE = [-0.66, 0.503], DRAIN = [-0.69, 0.472], DRAIN_R = 0.045;
const sph = (c, r, z) => c - Math.sqrt(Math.max(0, r * r - z * z));   // front surface of a sphere on the axis at height z
const retA = z => Math.sqrt(RI * RI - z * z);
const arc = (rad, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([rad * Math.cos(t), rad * Math.sin(t)]); } return p; };   // [a, z] on a circle about the centre
const NL = 26, NC = 90, NG = 78, FOCUS = [0.829, 0];   // rays, clumps, grains of light; where a clear lens brings light together
const LA = -0.47, LH = 0.36, LT = 0.15;                 // lens centre, half height, half thickness

export default {
  id: 'cataract', group: 'Eyes', title: 'Cataract: a cloudy lens', blurb: 'Watch a clear lens turn cloudy and scatter the light.',
  create(k) {
    const eye = new THREE.Group(); eye.position.set(CX, 0, CZ); k.add(eye);
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0, side: THREE.DoubleSide }, o));
    const glass = (color, opacity) => std(color, { transparent: true, opacity, depthWrite: false, roughness: 0.2 });
    // a profile [[r, a], ...] turned half way round the line of sight, so the open side faces the viewer (y < 0 is cut away)
    const SEGS = 40;
    const fillLathe = (pos, prof) => { for (let j = 0, n = 0; j <= SEGS; j++) { const ph = PI * j / SEGS, sy = Math.sin(ph), cz = Math.cos(ph); for (const [r, a] of prof) { pos[n++] = a; pos[n++] = r * sy; pos[n++] = r * cz; } } };
    function lathe(prof, mat) {
      const n = prof.length, pos = new Float32Array(n * (SEGS + 1) * 3), idx = []; fillLathe(pos, prof);
      for (let j = 0; j < SEGS; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); eye.add(m); return m;
    }
    // the cut face of a part: closed outlines [[a, z], ...] lying in the plane of the cut
    function cut(outlines, mat) {
      const g = new THREE.ShapeGeometry(outlines.map(o => new THREE.Shape(o.map(([a, z]) => new THREE.Vector2(a, z))))).rotateX(PI / 2);
      const m = new THREE.Mesh(g, mat); eye.add(m); return m;
    }
    const both = o => [o, o.map(([a, z]) => [a, -z])];
    const prof = (pts) => pts.map(([a, z]) => [z, a]);                 // [a, z] outline -> lathe [r, a]
    const thN = Math.asin(RN / R), thNi = Math.asin(RN / RI), thL = Math.atan2(LIMBUS[1], LIMBUS[0]), thA = Math.atan2(ANGLE[1], ANGLE[0]);
    // eye wall: white outside, red-orange retina inside, both cut through
    const outer = arc(R, thN, thL, 40), inner = arc(RI, thA, thNi, 40);
    lathe(prof(outer), std(0xf1ede4, { roughness: 0.55 }));
    const ORA = Math.atan2(0.62, -0.44);                                // where the retina ends at the front (drawn)
    lathe(prof(arc(RI - 0.004, thNi, ORA, 36)), std(0xc4553e, { roughness: 0.75 }));
    lathe(prof(arc(RI - 0.004, ORA, thA, 6)), std(0x5a3022));
    cut(both(outer.concat(inner)), std(0xe6dfd0));
    cut(both(arc(RI, thNi, ORA, 30).concat(arc(RI - 0.022, ORA, thNi, 30))), std(0xcf6146));
    // cornea, clear
    const corO = [], corI = []; for (let i = 0; i <= 24; i++) { const z = LIMBUS[1] * i / 24; corO.push([sph(CO.c, CO.r, z), z]); }
    for (let i = 24; i >= 0; i--) { const z = ANGLE[1] * i / 24; corI.push([sph(CI.c, CI.r, z), z]); }
    lathe(prof(corO), glass(0xcfeaf7, 0.22));
    cut(both(corO.concat(corI)), glass(0xa9d6ee, 0.6));
    // iris with a wide pupil, the ciliary body, and the nerve at the back (drawn from general anatomy)
    const iris = [[-0.668, 0.2], [-0.672, 0.3], [-0.668, 0.42], [-0.66, 0.497], [-0.63, 0.505], [-0.632, 0.42], [-0.628, 0.3], [-0.62, 0.2]];
    lathe(prof(iris.concat([iris[0]])), std(0x4f7a8c, { roughness: 0.8 })); cut(both(iris), std(0x3f6474));
    const cil = [[-0.63, 0.53], [-0.585, 0.47], [-0.53, 0.455], [-0.47, 0.5], [-0.44, 0.69], [-0.55, 0.63]];
    lathe(prof(cil.concat([cil[0]])), std(0x6b3a2a)); cut(both(cil), std(0x5d3020));
    lathe([[0, Math.sqrt(RI * RI) - 0.004], [RN, Math.sqrt(RI * RI - RN * RN) - 0.004]], std(0xc4553e, { roughness: 0.75 }));
    { const nerve = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 28, 1, false).rotateZ(-PI / 2), std(0xeadfc8)); nerve.position.set(1.13, 0.2, -0.12); eye.add(nerve); }
    // the lens body, its cut face, and the thin capsule round it
    const outline = (h, t) => { const p = []; for (let i = 0; i <= 20; i++) { const q = PI * i / 20, c = Math.cos(q); p.push([LA - t * Math.sign(c) * Math.pow(Math.abs(c), 0.8), h * Math.sin(q)]); } return p; };
    const lensMat = std(0xdff1f7, { transparent: true, opacity: 0.35, roughness: 0.2, depthWrite: false }), faceMat = std(0xdff1f7, { transparent: true, opacity: 0.3, depthWrite: false });
    const lensParts = [lathe(prof(outline(LH - 0.012, LT - 0.012)), lensMat), cut(both(outline(LH - 0.012, LT - 0.012)), faceMat)];
    const cap = outline(LH, LT); lathe(prof(cap), glass(0xffffff, 0.1));
    { const e = []; for (const s of [1, -1]) for (let i = 0; i < 20; i++) e.push(cap[i][0], -0.004, s * cap[i][1], cap[i + 1][0], -0.004, s * cap[i + 1][1]); eye.add(k.segs(e, 0xffffff, 0.75)); }
    // the artificial lens: a smaller clear disc with two thin arms that rest against the capsule
    const iol = new THREE.Group(); eye.add(iol);
    { const o = []; for (let i = 0; i <= 16; i++) { const q = PI * i / 16; o.push([LA - 0.05 * Math.cos(q), 0.22 * Math.sin(q)]); }
      const a = lathe(prof(o), std(0x9fdcff, { transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false })), b = cut(both(o), std(0x8fd3ff, { transparent: true, opacity: 0.65, depthWrite: false })); iol.add(a, b);
      for (const s of [1, -1]) { const c = new THREE.CatmullRomCurve3([new V3(LA, 0.02, s * 0.21), new V3(LA + 0.03, 0.08, s * 0.28), new V3(LA, 0.16, s * 0.31)]); iol.add(new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.008, 6), std(0x5fb4e6))); } }
    // clumps of protein in the lens: soft lumps that grow with the cloud, then break up and leave in the operation
    const clumpMat = std(0xd9c48a, { transparent: true, opacity: 0.8, roughness: 0.9 });
    const clumps = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), clumpMat, NC); clumps.frustumCulled = false; eye.add(clumps);
    const rnd = rng(23), lump = [];
    for (let i = 0; i < NC; i++) { let a, y, z; do { a = 2 * rnd() - 1; y = rnd(); z = 2 * rnd() - 1; } while (a * a + y * y + z * z > 0.8); lump.push({ p: new V3(LA + a * LT * 0.85, y * LH * 0.9, z * LH * 0.9), r: 0.02 + 0.045 * rnd(), when: 0.75 * Math.hypot(y, z) + 0.2 * rnd() }); }
    // light: each ray enters in parallel, bends at the cornea and the lens, and ends on the retina. Its grains run along it.
    const rays = []; for (let i = 0; i < NL; i++) { const ring = i < 9 ? 0 : 1, n = ring ? 17 : 9, q = PI * ((ring ? i - 9 : i) + 0.5) / n, r = ring ? 0.165 : 0.085; rays.push({ y: r * Math.sin(q), z: r * Math.cos(q), dy: rnd() - 0.2, dz: rnd() * 2 - 1, stop: rnd() }); }
    const pts = rays.map(() => [0, 1, 2, 3].map(() => new V3())), rpos = new Float32Array(NL * 18), rcol = new Float32Array(NL * 18);
    const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute('position', new THREE.BufferAttribute(rpos, 3)); rgeo.setAttribute('color', new THREE.BufferAttribute(rcol, 3));
    const rayLines = new THREE.LineSegments(rgeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 })); rayLines.frustumCulled = false; eye.add(rayLines);
    const grains = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), NG); grains.frustumCulled = false; eye.add(grains);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateY(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff3c0, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })); spot.position.set(0.8, 0.02, 0); eye.add(spot);
    // what this eye sees: a room with a lamp, a window and a blue chair, drawn once for each stage
    const FS = 256, room = document.createElement('canvas'); room.width = room.height = FS;
    { const x = room.getContext('2d'), box = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a * FS, b * FS, w * FS, h * FS); };
      box('#e9dfca', 0, 0, 1, 0.68); box('#a9794c', 0, 0.68, 1, 0.32); box('#ffffff', 0.1, 0.14, 0.32, 0.34); box('#8ec5ee', 0.12, 0.16, 0.135, 0.3); box('#8ec5ee', 0.265, 0.16, 0.135, 0.3); box('#5f9a52', 0.12, 0.36, 0.28, 0.1);
      box('#1f56c4', 0.14, 0.56, 0.3, 0.2); box('#2a66dd', 0.1, 0.68, 0.38, 0.12); box('#4a3020', 0.13, 0.8, 0.03, 0.08); box('#4a3020', 0.42, 0.8, 0.03, 0.08);
      box('#6d4526', 0.6, 0.62, 0.3, 0.04); box('#6d4526', 0.63, 0.66, 0.03, 0.22); box('#6d4526', 0.84, 0.66, 0.03, 0.22); box('#333333', 0.735, 0.44, 0.02, 0.18);
      x.fillStyle = '#ffe9a0'; x.beginPath(); x.moveTo(FS * 0.69, FS * 0.3); x.lineTo(FS * 0.8, FS * 0.3); x.lineTo(FS * 0.86, FS * 0.45); x.lineTo(FS * 0.63, FS * 0.45); x.fill();
      box('#ffffff', 0.56, 0.1, 0.36, 0.13); x.fillStyle = '#111111'; x.font = '700 ' + Math.round(FS * 0.1) + 'px sans-serif'; x.textAlign = 'center'; x.fillText('READ', FS * 0.74, FS * 0.2); }
    const src = room.getContext('2d').getImageData(0, 0, FS, FS).data, fc = document.createElement('canvas'); fc.width = fc.height = FS; const fx = fc.getContext('2d'), ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
    // blur by a running box average (three passes, near a soft focus), then fade and yellow the colours and add glare
    function blurred(rad) { let a = Float32Array.from(src); if (!rad) return a; for (let pass = 0; pass < 2; pass++) for (const [st, ln] of [[4, FS * 4], [FS * 4, 4]]) { const b = new Float32Array(a.length); for (let l = 0; l < FS; l++) for (let c = 0; c < 3; c++) { let sum = 0; const g = i => a[l * ln + Math.max(0, Math.min(FS - 1, i)) * st + c]; for (let i = -rad; i <= rad; i++) sum += g(i); for (let i = 0; i < FS; i++) { b[l * ln + i * st + c] = sum / (2 * rad + 1); sum += g(i + rad + 1) - g(i - rad); } } a = b; } return a; }
    const views = CLOUD.map((c, i) => { const b = blurred(Math.round(i === 1 ? 0 : c * 7)), im = fx.createImageData(FS, FS), d = im.data, w = i === 1 ? 0.06 : c;
      for (let y = 0, n = 0; y < FS; y++) for (let x = 0; x < FS; x++, n += 4) { const m = (b[n] + b[n + 1] + b[n + 2]) / 3, q = Math.hypot(x / FS - 0.745, y / FS - 0.38), glare = w * (150 * Math.exp(-q * q / 0.012) + 70 * Math.exp(-Math.pow((q - 0.2) / 0.025, 2)));
        [225, 198, 150].forEach((haze, ch) => { const f = b[n + ch] + (m - b[n + ch]) * w * (ch === 2 ? 0.75 : 0.45); d[n + ch] = f + (haze - f) * w * 0.42 + glare; }); d[n + 3] = 255; } return im; });
    const FIELD = new V3(-1.72, -0.05, 1.2), FR = 0.45;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(2 * FR, 2 * FR).rotateX(PI / 2), new THREE.MeshBasicMaterial({ map: ftex })); card.position.copy(FIELD); k.add(card);
    const lead = [];
    const at = (a, z, y = -0.02) => new V3(CX + a, y, CZ + z);
    const name = (text, p, to, color = '#e8eaee', wide = 1.6, size = 0.62) => { const l = k.label(text, color, { upright: true, px: 58, wide, size }); l.position.copy(p); if (to) lead.push(p.x, p.y, p.z + (to.z > p.z ? 0.08 : -0.08) * size / 0.62, to.x, to.y, to.z); return l; };
    name('cornea', at(-1.1, 0.62, -0.3), at(-0.93, 0.32), '#e8eaee', 1.3);
    name('iris', at(-0.9, -0.85, -0.3), at(-0.66, -0.38), '#e8eaee', 1.1);
    name('pupil', at(-1.15, -0.5, -0.3), at(-0.68, -0.1), '#e8eaee', 1.1);
    name('retina', at(0.95, 0.8, -0.3), at(0.5, 0.64)); name('optic nerve', at(1.25, -0.55, -0.3), at(1.15, -0.2), '#e8eaee', 2);
    const lensNames = [['lens: clear', '#e8eaee'], ['a small cloudy area', css(C.yellow)], ['clumps block the light', css(C.yellow)], ['artificial lens', '#8fd3ff']].map(([t, c]) => { const l = k.label(t, c, { upright: true, px: 58, wide: 2.6, size: 0.62 }); l.position.copy(at(-0.3, 1.1, -0.3)); return l; });
    { const p = at(-0.3, 1.02, -0.3), q = at(LA, 0.2); lead.push(p.x, p.y, p.z, q.x, q.y, q.z); }
    k.add(k.segs(lead, 0xffffff, 0.85));
    k.label('What this eye sees', '#e8eaee', { upright: true, px: 58, wide: 2.6, size: 0.62 }).position.set(FIELD.x, -0.1, FIELD.z + FR + 0.14);
    const RA = new V3(-1.4, -0.45, -0.35), RB = new V3(1.6, -0.45, -0.35), rail = k.rail(RA, RB);
    const ticks = []; CENTRE.forEach(c => { const p = rail.at(c); ticks.push(p.x, p.y, p.z - 0.07, p.x, p.y, p.z + 0.07); }); k.add(k.segs(ticks, 0xffffff, 0.6));
    const stageLabels = STAGES.map((S, i) => { const l = k.label(S.short, css(C.yellow), { upright: true, px: 60, wide: 1.5, size: 0.6 }); l.position.copy(rail.at(CENTRE[i])).add(new V3(0, 0, -0.24)); return l; });
    const s = { stage: 0, spoken: -1, started: false, since: 0, clock: 0, cloud: 0, op: 1, title: '', lastY: 0, drawn: -1, reach: 0, spread: 0 };
    const h = k.handle(rail.at(CENTRE[0]), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: hh => { hh.p.copy(rail.at(CENTRE[stageOf(rail.t(hh.p))])); } });
    const mtx = new THREE.Matrix4(), pp = new V3(), CLEAR = new THREE.Color(0xdff1f7), BROWN = new THREE.Color(0xb98a45), PALE = new THREE.Color(0xefe6c6);
    const ease = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    // Set the lens, clumps, rays and spot from s.cloud (0 clear to 1 advanced) and s.op (0 to 1, the operation; 1 when none is running).
    function shape() {
      const op = s.stage === 3 ? s.op : -1, c = op >= 0 ? 1 - ease((op - 0.15) / 0.45) : s.cloud, newIn = op >= 0 ? ease((op - 0.65) / 0.3) : 0;
      lensMat.color.copy(CLEAR).lerp(BROWN, c); faceMat.color.copy(lensMat.color); lensMat.opacity = op >= 0 ? 0.6 * c : 0.35 + 0.25 * c; faceMat.opacity = op >= 0 ? 0.55 * c : 0.3 + 0.25 * c;
      lensParts.forEach(m => { m.visible = lensMat.opacity > 0.01; }); clumpMat.color.copy(PALE).lerp(BROWN, 0.55 * c);
      iol.visible = newIn > 0.01; iol.scale.set(1, Math.max(0.05, newIn), Math.max(0.05, newIn));
      lump.forEach((L, i) => { let r = 0; pp.copy(L.p);
        if (op >= 0) { const out = ease((op - 0.15 - 0.3 * i / NC) / 0.2); r = L.r * (1 - 0.6 * out); pp.x += (-1.05 - pp.x) * out; pp.y += (0.12 - pp.y) * out; pp.z += (0.5 - pp.z) * out; if (out >= 1) r = 0; }
        else r = L.r * ease((c * 1.25 - L.when) / 0.3);
        mtx.makeScale(Math.max(r * 0.8, 1e-5), Math.max(r, 1e-5), Math.max(r, 1e-5)); mtx.setPosition(pp); clumps.setMatrixAt(i, mtx); });
      clumps.instanceMatrix.needsUpdate = true;
      const through = op >= 0 ? newIn : 1; let reach = 0, wide = 0;
      rays.forEach((q, i) => { const blocked = q.stop < 0.55 * c || through < 0.5, sc = 0.42 * c * c, P = pts[i], y2 = 0.72 * q.y, z2 = 0.72 * q.z;
        P[0].set(-1.75, 1.25 * q.y, 1.25 * q.z); P[1].set(sph(CO.c, CO.r, 1.25 * Math.hypot(q.y, q.z)), 1.25 * q.y, 1.25 * q.z); P[2].set(LA, y2, z2);
        if (blocked) P[3].copy(P[2]); else { const y3 = Math.abs(q.dy) * sc, z3 = q.dz * sc; P[3].set(Math.sqrt(RI * RI - y3 * y3 - z3 * z3) - 0.02, y3 + 0.005, z3); reach++; wide = Math.max(wide, Math.hypot(y3, z3)); }
        q.end = blocked;
        for (let g = 0; g < 3; g++) { const n = i * 18 + g * 6; P[g].toArray(rpos, n); P[g + 1].toArray(rpos, n + 3); for (let e = 0; e < 6; e += 3) { rcol[n + e] = 1; rcol[n + e + 1] = g === 2 ? 0.87 - 0.2 * c : 0.87; rcol[n + e + 2] = g === 2 ? 0.45 - 0.2 * c : 0.5; } } });
      rgeo.attributes.position.needsUpdate = true; rgeo.attributes.color.needsUpdate = true;
      s.reach = reach / NL; s.spread = wide; const w = 0.035 + wide; spot.scale.set(1, w, w); spot.visible = reach > 0; spot.material.opacity = 0.9 * s.reach / (1 + 5 * wide);
    }
    function flow() { for (let i = 0; i < NG; i++) { const q = i % NL, P = pts[q]; let f = (s.clock * 0.35 + (i / NG) * 3.7 + q * 0.13) % 1; const L = [P[0].distanceTo(P[1]), P[1].distanceTo(P[2]), P[2].distanceTo(P[3])]; f *= L[0] + L[1] + L[2]; let g = 0; while (g < 2 && f > L[g]) f -= L[g++];
        pp.copy(P[g]).lerp(P[g + 1], L[g] > 1e-6 ? Math.min(1, f / L[g]) : 1); mtx.makeTranslation(pp.x, pp.y, pp.z); grains.setMatrixAt(i, mtx); } grains.instanceMatrix.needsUpdate = true; }
    function drawView(i) { fx.putImageData(views[i], 0, 0); ftex.needsUpdate = true; s.drawn = i; }
    const api = {
      hint: 'Grab the yellow ball and slide it along. Pinch empty space to turn the eye and look into the lens.',
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; say(clip(s.stage)); s.spoken = s.stage; if (s.stage === 3) s.op = 0; } },
                { label: () => 'Next stage', act: () => { s.started = true; h.p.copy(rail.at(CENTRE[(s.stage + 1) % 4])); } }],
      s, h, rail,
      update(dt) {
        s.clock += dt; if (h.held && !s.started) s.started = true;
        const st = stageOf(rail.t(h.p));
        if (st !== s.stage) { s.stage = st; s.since = s.clock; if (st === 3) s.op = 0; k.dirty(); }
        if (s.started && s.spoken !== s.stage && (!h.held || s.clock - s.since > 0.6)) { say(clip(s.stage)); s.spoken = s.stage; }
        const to = CLOUD[s.stage]; if (s.stage === 3) { s.op = Math.min(1, s.op + dt / OPSEC); s.cloud = 0; } else s.cloud += Math.sign(to - s.cloud) * Math.min(Math.abs(to - s.cloud), dt * 0.8);
        const v = s.stage === 3 && s.op < 0.95 ? 2 : s.stage; if (v !== s.drawn) drawView(v);
        shape(); flow();
        lensNames.forEach((l, i) => { l.visible = i === s.stage; }); stageLabels.forEach((l, i) => { l.material.opacity = i === s.stage ? 1 : 0.4; }); tick();
      },
      draw(x, W) {
        const S = STAGES[s.stage]; s.title = S.name;
        x.font = '600 34px ' + SANS; x.fillStyle = css(C.yellow); x.fillText(S.name, 44, 132);
        x.font = '24px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#7f8896'; x.fillText('Stage ' + ['one', 'two', 'three', 'four'][s.stage] + ' of four', W - 44, 132); x.textAlign = 'left';
        x.font = '26px ' + SANS; let y = 182;
        S.steps.forEach((t, i) => { x.fillStyle = '#7f8896'; x.fillText((i + 1) + '.', 44, y); x.fillStyle = '#c3c9d3'; y = wrapText(x, t, 78, y, W - 122, 32) + 6; });
        s.lastY = y; x.font = '20px ' + SANS; x.fillStyle = '#8b94a3'; x.fillText('Educational use only. Not medical advice.', 44, 616);
      },
      reset() { h.p.copy(rail.at(CENTRE[0])); s.stage = 0; s.spoken = -1; s.since = s.clock; s.cloud = 0; s.op = 1; shape(); flow(); drawView(0); k.dirty(); },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; };
        const says = id => log.filter(e => e.kind === 'say' && e.id === id).length, settle = n => { for (let i = 0; i < n; i++) api.update(0.1); T.step(2); }, fits = () => s.lastY < 600;
        const size = () => { let a = 0; const m = new THREE.Matrix4(); for (let i = 0; i < NC; i++) { clumps.getMatrixAt(i, m); a += m.elements[5]; } return a; };
        T.step(2); const c0 = size(); o.starts_clear = s.stage === 0 && s.title === STAGES[0].name && fits() && s.reach === 1 && s.spread === 0 && c0 < 0.01;
        T.dragTo(h, rail.at(0.2)); T.step(2); o.grab_says_s1 = said() === 'cataract/s1.mp3' && s.stage === 0;
        T.dragTo(h, rail.at(0.42)); settle(20); const c1 = size(), r1 = s.reach; o.early_small_clump = s.stage === 1 && c1 > 0.05 && said() === 'cataract/s2.mp3' && s.title === STAGES[1].name && fits() && lensNames[1].visible;
        T.dragTo(h, rail.at(0.6)); settle(20); o.advanced_clumps_grow = s.stage === 2 && size() > 3 * c1 && said() === 'cataract/s3.mp3' && fits() && s.title === STAGES[2].name;
        o.less_light_and_spread = s.reach < r1 && s.reach < 0.6 && s.spread > 0.15 && spot.material.opacity < 0.5; o.view_follows = s.drawn === 2;
        T.dragTo(h, rail.at(0.95)); api.update(0.1); o.operation_starts = s.stage === 3 && s.op < 0.5 && !iol.visible && s.drawn === 2;
        settle(60); o.new_lens_clear = s.op === 1 && iol.visible && size() < 0.01 && s.reach === 1 && s.spread === 0 && s.drawn === 3 && !lensParts[0].visible && said() === 'cataract/s4.mp3' && fits() && s.title === STAGES[3].name;
        const n = says('cataract/s4.mp3'); T.press(0); o.hear_again_replays = says('cataract/s4.mp3') === n + 1 && s.op < 0.1;
        T.press(1); T.step(2); o.next_wraps = s.stage === 0 && said() === 'cataract/s1.mp3';
        T.press(1); T.step(2); o.next_early = s.stage === 1; api.reset(); T.step(2); o.reset_clear = s.stage === 0 && s.reach === 1 && size() < 0.01 && s.title === STAGES[0].name && T.near(rail.t(h.p), CENTRE[0]);
        return o;
      },
    };
    api.reset(); return api;
  },
};
