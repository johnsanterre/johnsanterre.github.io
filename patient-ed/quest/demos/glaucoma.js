// Glaucoma: a right eye cut open down the middle, held in the hands. Fluid is made behind the iris, flows through
// the pupil into the front chamber and leaves by the drain where the iris meets the cornea. Sliding the years from
// Healthy to Early to Late narrows the drain: fluid crowds the front chamber, the pressure arrows grow on the optic
// nerve head at the back, its pale centre (the cup) widens as the ring of nerve fibres thins, and the card beside
// the eye shades the side vision that is lost. Stages, names and sentences follow patient-ed/glaucoma/ (2026-12-20).
import { THREE, C, css, rng, wrapText, SANS } from '../kit.js';
import { say, cue, tick } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI;
const clip = n => new URL('../audio/glaucoma/s' + (n + 1) + '.mp3', import.meta.url);

// ---- the stages, in the flat page's order and words (index.html STATES; SOURCES.md gives each sentence's source) ----
export const STAGES = [
  { name: 'Healthy eye', short: 'Healthy', steps: [
    'The round spot at the back is the optic nerve head, where the optic nerve begins. The nerve carries signals from the retina to the brain.',
    'Nerve fibres from all over the retina gather here and leave the eye as the optic nerve.',
    'Fluid at the front of the eye flows out where the iris meets the cornea.',
    'The doctor sees the optic nerve head through a lens, after drops widen the pupil.',
    'This eye sees the whole scene, out to the sides.'] },
  { name: 'Early glaucoma', short: 'Early', steps: [
    'Fluid passes too slowly through the drain, builds up and raises the pressure inside the eye.',
    'The pressure pushes on the optic nerve where it leaves the eye, and over time it damages the nerve.',
    'The layer of nerve fibres thins. In the model, the ring gets thinner and the pale centre larger.',
    'Side vision starts to go, often in an arc on the nose side. It is painless, and many people do not notice it at first.',
    'By the time side vision is lost, the optic nerve is already damaged.'] },
  { name: 'Late glaucoma', short: 'Late', steps: [
    'The damage goes on, and only a thin ring of nerve fibres is left.',
    'Most of the side vision is gone, leaving a small central tunnel.',
    'Without treatment, that tunnel can also be lost, and glaucoma can cause blindness.',
    'Vision that is lost does not come back. Treatment that lowers the pressure helps protect the optic nerve and can stop the loss getting worse.',
    'Some people get this damage with normal eye pressure, and some with high pressure never do.'] },
];
// The rail reads 0 to 1; each stage owns a third and the ball settles at the middle of it.
export const CENTRE = [1 / 6, 1 / 2, 5 / 6];
export const stageOf = t => t < 1 / 3 ? 0 : t < 2 / 3 ? 1 : 2;
export const damageOf = t => Math.max(0, Math.min(1, (t - 1 / 6) / (2 / 3)));        // 0 healthy, 0.5 early, 1 late
export const openOf = d => 1 - 0.65 * Math.min(1, d * 2) - 0.05 * Math.max(0, d * 2 - 1);  // drain: 1, 0.35, 0.30 (drawn, no source gives a size)
export const cupOf = d => d < 0.5 ? 0.33 + 0.54 * d : 0.60 + 0.6 * (d - 0.5);              // cup's share of the disc: a third, three fifths, nine tenths (the flat page's drawing)
export const fibresOf = d => 1 - 0.9 * d;                                                  // nerve-fibre sheen fades
export const DRIP = [0.45, 1.3, 1.5];                                                      // seconds between drips at the drain
// What the card beside the eye shows, for a right eye: u runs from the nose side (-1) to the outer side (+1), v up.
export function seenAt(u, v, st) {
  if (st === 0) return true;
  if (st === 2) return Math.hypot(u - 0.06, v) < 0.26;
  const r = Math.hypot(u, v), a = Math.atan2(v, u) * 180 / PI;       // early: an arc above the centre, running down to the nose side
  return !(r > 0.36 && r < 0.74 && (a > 62 || a < -168));
}
export function seenShare(st, n = 60) { let a = 0, b = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = -1 + 2 * (i + 0.5) / n, v = -1 + 2 * (j + 0.5) / n; if (u * u + v * v > 1) continue; b++; if (seenAt(u, v, st)) a++; } return a / b; }

// ---- eye geometry, in the eye's own frame: a along the line of sight (front at -a), r out from that line ----
const R = 0.9, RI = 0.83, CX = 0.25, CZ = 0.95;                       // outer and inner radius of the eye wall; centre in the math frame
const CO = { c: -0.416, r: 0.6 }, CI = { c: -0.4247, r: 0.5553 };     // cornea, outer and inner surfaces (spheres on the axis)
const RD = 0.2, RN = 0.25, AEND = 1.5;                               // optic nerve head and nerve radius, end of the nerve
const LIMBUS = [-0.749, 0.5], ANGLE = [-0.66, 0.503], DRAIN = [-0.69, 0.472], DRAIN_R = 0.045;
const sph = (c, r, z) => c - Math.sqrt(Math.max(0, r * r - z * z));   // front surface of a sphere on the axis at height z
const retA = z => Math.sqrt(RI * RI - z * z);
const arc = (rad, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; p.push([rad * Math.cos(t), rad * Math.sin(t)]); } return p; };   // [a, z] on a circle about the centre
// The path each drop of fluid takes, as [a, r]: from behind the iris, through the pupil, round the front chamber to the drain.
const PATH = [[-0.55, 0.46], [-0.59, 0.31], [-0.615, 0.145], [-0.70, 0.11], [-0.86, 0.15], [-0.86, 0.27], [-0.81, 0.37], [-0.74, 0.445], DRAIN];
const SEG = []; let PLEN = 0; for (let i = 1; i < PATH.length; i++) { const l = Math.hypot(PATH[i][0] - PATH[i - 1][0], PATH[i][1] - PATH[i - 1][1]); SEG.push(l); PLEN += l; }
const CHAMBER = PLEN - SEG[0] - SEG[1] - SEG[2];                       // length of the path in front of the iris
export const N = 110, SPEED = 0.16, TRANSIT = PLEN / SPEED, EXIT = 1.7 * N / TRANSIT;   // drops; the drain lets EXIT drops a second through when fully open

export default {
  id: 'glaucoma', group: 'Eyes', title: 'Glaucoma: pressure in the eye', blurb: 'Watch fluid build up and press on the optic nerve.',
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
    // iris, ciliary body (where the fluid is made, drawn from general anatomy) and lens
    const iris = [[-0.668, 0.13], [-0.672, 0.3], [-0.668, 0.42], [-0.66, 0.497], [-0.63, 0.505], [-0.632, 0.42], [-0.628, 0.28], [-0.62, 0.13]];
    lathe(prof(iris.concat([iris[0]])), std(0x7a4a2a, { roughness: 0.8 })); cut(both(iris), std(0x6a3e22));
    const cil = [[-0.63, 0.53], [-0.585, 0.47], [-0.53, 0.455], [-0.47, 0.5], [-0.44, 0.69], [-0.55, 0.63]];
    lathe(prof(cil.concat([cil[0]])), std(0x6b3a2a)); cut(both(cil), std(0x5d3020));
    const lens = []; for (let i = 0; i <= 20; i++) { const t = PI * i / 20, z = 0.36 * Math.sin(t), c = Math.cos(t); lens.push([-0.47 - 0.15 * Math.sign(c) * Math.pow(Math.abs(c), 0.8), z]); }
    lathe(prof(lens), std(0xf2e2ae, { transparent: true, opacity: 0.72, roughness: 0.3 })); cut(both(lens), std(0xf0e2b4, { transparent: true, opacity: 0.6, depthWrite: false }));
    // optic nerve: its sheath, and the nerve head whose cup and ring change with the stage
    lathe([[RN, Math.sqrt(R * R - RN * RN)], [RN, AEND], [0, AEND]], std(0xeadfc8));
    const NZ = 24, discProf = [], discCol = [], hf = new Float32Array(NZ + 1);
    for (let i = 0; i <= NZ; i++) discProf.push([RN * i / NZ, 0]);
    const disc = lathe(discProf, std(0xffffff, { vertexColors: true, roughness: 0.6 }));
    const dpos = disc.geometry.attributes.position.array, dcol = new Float32Array(dpos.length); disc.geometry.setAttribute('color', new THREE.BufferAttribute(dcol, 3));
    const CUP = new THREE.Color(0xf4e9cc), RIM = new THREE.Color(0xef9f78), RET = new THREE.Color(0xc4553e), tc = new THREE.Color();
    // the nerve's cut face: a strip from the front surface (the nerve head) back to the end of the nerve
    const M2 = 2 * NZ, npos = new Float32Array((M2 + 1) * 2 * 3), nidx = [];
    for (let i = 0; i < M2; i++) { const a = 2 * i; nidx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const ngeo = new THREE.BufferGeometry(); ngeo.setAttribute('position', new THREE.BufferAttribute(npos, 3)); ngeo.setIndex(nidx);
    eye.add(new THREE.Mesh(ngeo, std(0xcdb48e)));
    const edge = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((M2 + 1) * 3), 3)), new THREE.LineBasicMaterial({ color: 0x5a2a1a }));
    edge.position.y = -0.003; eye.add(edge);
    // the drain: a spongy band in the angle between iris and cornea, drawn half way round; it narrows with the years
    const DU = 28, DV = 10, drpos = new Float32Array((DU + 1) * (DV + 1) * 3), dridx = [];
    for (let i = 0; i < DU; i++) for (let j = 0; j < DV; j++) { const a = i * (DV + 1) + j, b = a + DV + 1; dridx.push(a, b, a + 1, a + 1, b, b + 1); }
    const drgeo = new THREE.BufferGeometry(); drgeo.setAttribute('position', new THREE.BufferAttribute(drpos, 3)); drgeo.setIndex(dridx);
    const drainMat = std(0x56b8a6, { roughness: 0.9 }), drain = new THREE.Mesh(drgeo, drainMat); eye.add(drain);
    const OPEN_C = new THREE.Color(0x56b8a6), SHUT_C = new THREE.Color(0x8f7d5c);
    const drainSpot = new THREE.Object3D(); drainSpot.position.set(DRAIN[0], 0.02, DRAIN[1]); eye.add(drainSpot);
    // nerve fibres across the retina, running to the nerve head
    const fib = []; for (let m = 0; m < 15; m++) { const ph = PI * (m + 0.5) / 15; for (let i = 0; i < 12; i++) for (const q of [i, i + 1]) { const th = thNi + (ORA - thNi) * 0.92 * Math.pow(q / 12, 1.1), rr = RI - 0.012; fib.push(rr * Math.cos(th), rr * Math.sin(th) * Math.sin(ph), rr * Math.sin(th) * Math.cos(ph)); } }
    const fibres = k.segs(fib, 0xffd9a0, 0.45); fibres.material.transparent = true; eye.add(fibres);
    // the fluid: one small drop per instance, carried along PATH on its own half-plane round the line of sight
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.013, 8, 6), new THREE.MeshStandardMaterial({ color: 0x8fd8ff, emissive: 0x2a6f99, emissiveIntensity: 0.6, roughness: 0.3 }), N);
    drops.frustumCulled = false; eye.add(drops);
    const rnd = rng(11), phi = new Float32Array(N), jit = new Float32Array(N), u = new Float32Array(N), waitIdx = new Int16Array(N + 1), state = new Uint8Array(N);
    for (let i = 0; i < N; i++) { phi[i] = 0.12 + (PI - 0.24) * rnd(); jit[i] = rnd() - 0.5; }
    // pressure on the optic nerve head: three red arrows from inside the eye
    const arrows = [-1, 0, 1].map(() => k.arrow(C.red, { shaft: 0.013, head: 0.075, headR: 0.034 }));
    const ARROW_TO = [-1, 0, 1].map(s => new V3(CX + 0.72, 0.03, CZ + s * 0.1)), ARROW_DIR = [-1, 0, 1].map(s => new V3(1, 0, -0.55 * s).normalize());
    // what this eye sees: a card beside the eye, an everyday path with the lost sight shaded
    const FS = 160, fc = document.createElement('canvas'); fc.width = fc.height = FS; const fx = fc.getContext('2d');
    { const g = fx.createLinearGradient(0, 0, 0, FS); g.addColorStop(0, '#9cc3e6'); g.addColorStop(0.48, '#e4eef3'); g.addColorStop(0.5, '#9dbb6c'); g.addColorStop(1, '#6f9a46'); fx.fillStyle = g; fx.fillRect(0, 0, FS, FS);
      fx.fillStyle = '#cdbf9f'; fx.beginPath(); fx.moveTo(FS * 0.47, FS * 0.5); fx.lineTo(FS * 0.53, FS * 0.5); fx.lineTo(FS * 0.78, FS); fx.lineTo(FS * 0.22, FS); fx.fill();
      for (const [x0, h] of [[0.14, 0.3], [0.86, 0.26], [0.3, 0.14]]) { fx.fillStyle = '#5b4632'; fx.fillRect(FS * x0 - 2, FS * (0.5 - h * 0.35), 4, FS * h * 0.4); fx.fillStyle = '#3f7a3a'; fx.beginPath(); fx.arc(FS * x0, FS * (0.5 - h * 0.45), FS * h * 0.28, 0, 7); fx.fill(); }
      fx.fillStyle = '#7a5a3a'; fx.fillRect(FS * 0.64, FS * 0.6, FS * 0.12, FS * 0.03); fx.fillStyle = '#d9473b'; fx.beginPath(); fx.arc(FS * 0.36, FS * 0.68, FS * 0.025, 0, 7); fx.fill(); }
    const base = fx.getImageData(0, 0, FS, FS), shown = fx.createImageData(FS, FS);
    const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
    const FIELD = new V3(-1.62, -0.05, 1.25), FR = 0.36;
    const card = new THREE.Mesh(new THREE.CircleGeometry(FR, 48).rotateX(PI / 2), new THREE.MeshBasicMaterial({ map: ftex }));
    card.position.copy(FIELD); k.add(card);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(FR, 0.012, 6, 48).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a414d })); ring.position.copy(FIELD); k.add(ring);
    function drawField(st) {
      const d = shown.data, b = base.data;
      for (let y = 0, n = 0; y < FS; y++) for (let x = 0; x < FS; x++, n += 4) {
        const uu = (x + 0.5) / FS * 2 - 1, vv = 1 - (y + 0.5) / FS * 2, lost = !seenAt(uu, vv, st);
        d[n] = lost ? 0.25 * b[n] + 105 : b[n]; d[n + 1] = lost ? 0.25 * b[n + 1] + 103 : b[n + 1]; d[n + 2] = lost ? 0.25 * b[n + 2] + 99 : b[n + 2]; d[n + 3] = 255;
      }
      fx.putImageData(shown, 0, 0); ftex.needsUpdate = true;
    }
    // names on the model (math frame), with thin leader lines
    const at = (a, z, y = -0.02) => new V3(CX + a, y, CZ + z);
    const name = (text, p, to, color = '#e8eaee', wide = 1.6, size = 0.62) => { const l = k.label(text, color, { upright: true, px: 58, wide, size }); l.position.copy(p); if (to) lead.push(p.x, p.y, p.z + (to.z > p.z ? 0.08 : -0.08) * size / 0.62, to.x, to.y, to.z); return l; };
    const lead = [];
    name('cornea', at(-1.1, 0.55, -0.3), at(-0.95, 0.3), '#e8eaee', 1.3);
    name('iris', at(-0.9, -0.85, -0.3), at(-0.66, -0.36), '#e8eaee', 1.1);
    name('lens', at(-0.3, -0.7, -0.3), at(-0.45, -0.3), '#e8eaee', 1.1);
    const drainOK = name('fluid drains out here', at(-0.35, 1.08, -0.3), at(DRAIN[0], DRAIN[1]), css(C.teal), 2.6);
    const drainSlow = name('fluid drains too slowly', at(-0.35, 1.08, -0.3), null, css(C.teal), 2.6);
    name('fluid', at(-1.0, -0.55, -0.3), at(-0.84, -0.2), '#e8eaee', 1.1);
    name('retina', at(0.95, 0.8, -0.3), at(0.5, 0.64));
    name('optic nerve', at(1.3, 0.58, -0.3), at(1.25, 0.15), '#e8eaee', 2);
    name('optic nerve head', at(0.45, -0.6, -0.3), at(0.8, -0.1), '#e8eaee', 2.4);
    const press = name('pressure on the optic nerve head', at(0.9, -0.88, -0.3), at(0.6, -0.14), css(C.red), 3.6, 0.5);
    k.label('What this eye sees', '#e8eaee', { upright: true, px: 58, wide: 2.6, size: 0.62 }).position.set(FIELD.x, -0.1, FIELD.z + FR + 0.16);
    k.label('nose side', '#9aa3b2', { upright: true, px: 50, wide: 1.6, size: 0.55 }).position.set(FIELD.x - 0.3, -0.1, FIELD.z - FR - 0.12);
    k.label('outer side', '#9aa3b2', { upright: true, px: 50, wide: 1.6, size: 0.55 }).position.set(FIELD.x + 0.3, -0.1, FIELD.z - FR - 0.12);
    const pl = lead.splice(lead.length - 6, 6); k.add(k.segs(lead, 0xffffff, 0.85)); const pressLead = k.add(k.segs(pl, C.red, 0.9));
    // the years: a rail under the eye, and the ball that moves along it
    const RA = new V3(-1.3, -0.45, -0.35), RB = new V3(1.5, -0.45, -0.35), rail = k.rail(RA, RB);
    const ticks = []; CENTRE.forEach(c => { const p = rail.at(c); ticks.push(p.x, p.y, p.z - 0.07, p.x, p.y, p.z + 0.07); }); k.add(k.segs(ticks, 0xffffff, 0.6));
    const stageLabels = STAGES.map((S, i) => { const l = k.label(S.short, css(C.yellow), { upright: true, px: 60, wide: 1.3, size: 0.6 }); l.position.copy(rail.at(CENTRE[i])).add(new V3(0, 0, -0.24)); return l; });
    k.label('the years', '#9aa3b2', { upright: true, px: 52, wide: 1.5, size: 0.55 }).position.set(RA.x - 0.05, RA.y, RA.z + 0.2);
    const s = { stage: 0, spoken: -1, started: false, since: 0, clock: 0, d: 0, open: 1, cup: 0.33, waiting: 0, budget: 0, pressure: 0, title: '', lastY: 0, drawn: -1, cupDepth: 0, drainR: 0 };
    let dripCue = null;
    const h = k.handle(rail.at(CENTRE[0]), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: hh => { hh.p.copy(rail.at(CENTRE[stageOf(rail.t(hh.p))])); } });
    const self = { };
    function drip(interval) {                // a soft drop sound at the drain; slower when the drain is narrow
      return (c, out) => { let alive = true, next = c.currentTime + 0.2; const r = rng(5);
        const plip = t => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(650, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.06);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.15); };
        const timer = setInterval(() => { if (!alive) return; if (window.__lib && window.__lib.demo !== self.api) { alive = false; clearInterval(timer); return; }
          while (next < c.currentTime + 0.3) { plip(next); next += interval * (0.75 + 0.5 * r()); } }, 50);
        return { stop() { alive = false; clearInterval(timer); } }; };
    }
    function startDrip() { if (dripCue) dripCue.stop(); dripCue = cue('drain-drip', drip(DRIP[s.stage]), { at: drainSpot, gain: 0.22 }); }
    // ---- the fluid, stepped on its own clock so the test can run it forward ----
    function spawn(i, uu) { u[i] = uu; state[i] = 0; }
    let qh = 0, qt = 0;                       // queue of drops waiting at the drain (ring buffer)
    function sim(dt) {
      s.budget += dt * EXIT * s.open;
      for (let i = 0; i < N; i++) if (state[i] === 0) { u[i] += SPEED * dt; if (u[i] >= PLEN) { u[i] = PLEN; state[i] = 1; waitIdx[qt] = i; qt = (qt + 1) % (N + 1); } }
      while (s.budget >= 1 && qh !== qt) { s.budget -= 1; spawn(waitIdx[qh], 0); qh = (qh + 1) % (N + 1); }
      if (qh === qt) s.budget = Math.min(s.budget, 1);
      s.waiting = (qt - qh + N + 1) % (N + 1);
      s.pressure = Math.min(1, s.waiting / (0.35 * N));                 // pressure here is the crowding of the front chamber, drawn not measured
    }
    s.advance = sec => { for (let t = 0; t < sec; t += 1 / 30) sim(1 / 30); };
    const mtx = new THREE.Matrix4(), pp = new V3();
    function placeDrops() {
      for (let q = 0, i = qh; i !== qt; i = (i + 1) % (N + 1), q++) u[waitIdx[i]] = PLEN - Math.min(CHAMBER * 0.98, q * CHAMBER / (0.62 * N)) - 0.004 * Math.abs(jit[waitIdx[i]]);
      for (let i = 0; i < N; i++) {
        let L = u[i], j = 0; while (j < SEG.length - 1 && L > SEG[j]) { L -= SEG[j]; j++; }
        const f = Math.min(1, L / SEG[j]), a = PATH[j][0] + (PATH[j + 1][0] - PATH[j][0]) * f, r = PATH[j][1] + (PATH[j + 1][1] - PATH[j][1]) * f + (state[i] ? jit[i] * 0.03 : jit[i] * 0.012);
        pp.set(a + (state[i] ? jit[i] * 0.025 : 0), r * Math.sin(phi[i]), r * Math.cos(phi[i])); mtx.makeTranslation(pp.x, pp.y, pp.z); drops.setMatrixAt(i, mtx);
      }
      drops.instanceMatrix.needsUpdate = true;
    }
    // ---- shapes that follow the years ----
    function shape(d) {
      s.d = d; s.open = openOf(d); s.cup = cupOf(d);
      const rc = RD * s.cup, depth = 0.03 + 0.12 * d, rimH = 0.022 * (1 - 0.75 * d);
      for (let i = 0; i <= NZ; i++) { const z = RN * i / NZ; let a = retA(z);
        if (z < rc) a += depth * (0.5 + 0.5 * Math.cos(PI * z / rc)); else if (z < RD) a -= rimH * Math.sin(PI * (z - rc) / (RD - rc));
        hf[i] = a; discProf[i][1] = a;
        if (z < rc) tc.copy(CUP); else if (z < RD) tc.copy(RIM).lerp(CUP, 0.55 * d); else tc.copy(RET);
        for (let j = 0; j <= SEGS; j++) { const n = (j * (NZ + 1) + i) * 3; dcol[n] = tc.r; dcol[n + 1] = tc.g; dcol[n + 2] = tc.b; } }
      fillLathe(dpos, discProf); disc.geometry.attributes.position.needsUpdate = true; disc.geometry.attributes.color.needsUpdate = true; disc.geometry.computeVertexNormals();
      const ep = edge.geometry.attributes.position.array;
      for (let i = 0; i <= M2; i++) { const zz = -RN + 2 * RN * i / M2, a = hf[Math.round(Math.abs(zz) / RN * NZ)], n = i * 6;
        npos[n] = a; npos[n + 1] = 0; npos[n + 2] = zz; npos[n + 3] = AEND; npos[n + 4] = 0; npos[n + 5] = zz; ep[i * 3] = a; ep[i * 3 + 1] = 0; ep[i * 3 + 2] = zz; }
      ngeo.attributes.position.needsUpdate = true; ngeo.computeVertexNormals(); edge.geometry.attributes.position.needsUpdate = true;
      s.cupDepth = dpos[0] - retA(0);                                        // measured from the drawn surface, at the centre of the cup
      const tr = DRAIN_R * (0.45 + 0.55 * s.open), rho = DRAIN[1];
      for (let i = 0, n = 0; i <= DU; i++) { const ph = PI * i / DU, sy = Math.sin(ph), cz = Math.cos(ph);
        for (let j = 0; j <= DV; j++, n += 3) { const v = 2 * PI * j / DV, rr = rho + tr * Math.cos(v); drpos[n] = DRAIN[0] + tr * 1.3 * Math.sin(v); drpos[n + 1] = rr * sy; drpos[n + 2] = rr * cz; } }
      drgeo.attributes.position.needsUpdate = true; drgeo.computeVertexNormals(); s.drainR = Math.hypot(drpos[1], drpos[2]) - rho;
      drainMat.color.copy(OPEN_C).lerp(SHUT_C, 1 - s.open);
      fibres.material.opacity = 0.45 * fibresOf(d);
    }
    let lastT = -1;
    const api = {
      hint: 'Grab the yellow ball and slide it through the years. Pinch empty space to turn the eye and look inside.',
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; say(clip(s.stage)); s.spoken = s.stage; if (!dripCue) startDrip(); } },
                { label: () => 'Next stage', act: () => { s.started = true; h.p.copy(rail.at(CENTRE[(s.stage + 1) % 3])); } }],
      s, h, rail, arrows,
      update(dt) {
        s.clock += dt;
        if (h.held && !s.started) s.started = true;
        const t = rail.t(h.p), st = stageOf(t);
        if (t !== lastT) { lastT = t; shape(damageOf(t)); }
        if (st !== s.stage) { s.stage = st; s.since = s.clock; k.dirty(); if (s.started) startDrip(); }
        if (s.started && s.spoken !== s.stage && (!h.held || s.clock - s.since > 0.6)) { say(clip(s.stage)); s.spoken = s.stage; if (!dripCue) startDrip(); }
        if (s.drawn !== s.stage) { drawField(s.stage); s.drawn = s.stage; }
        sim(Math.min(dt, 0.1)); placeDrops();
        const L = s.pressure * 0.3;
        arrows.forEach((a, i) => { a.visible = L > 0.02; pp.copy(ARROW_TO[i]).addScaledVector(ARROW_DIR[i], -(0.06 + L)); a.set(pp, ARROW_TO[i]); });
        press.visible = pressLead.visible = s.pressure > 0.15; drainOK.visible = s.open > 0.7; drainSlow.visible = !drainOK.visible;
        stageLabels.forEach((l, i) => { l.material.opacity = i === s.stage ? 1 : 0.4; });
        tick();
      },
      draw(x, W) {
        const S = STAGES[s.stage]; s.title = S.name;
        x.font = '600 34px ' + SANS; x.fillStyle = css(C.yellow); x.fillText(S.name, 44, 132);
        x.font = '24px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#7f8896'; x.fillText('Stage ' + ['one', 'two', 'three'][s.stage] + ' of three', W - 44, 132); x.textAlign = 'left';
        x.font = '26px ' + SANS; let y = 182;
        S.steps.forEach((t, i) => { x.fillStyle = '#7f8896'; x.fillText((i + 1) + '.', 44, y); x.fillStyle = '#c3c9d3'; y = wrapText(x, t, 78, y, W - 122, 32) + 6; });
        s.lastY = y;
        x.font = '20px ' + SANS; x.fillStyle = '#8b94a3'; x.fillText('Educational use only. Not medical advice.', 44, 616);
      },
      reset() {
        h.p.copy(rail.at(CENTRE[0])); s.stage = 0; s.spoken = -1; s.since = s.clock; s.budget = 0; qh = qt = 0; s.waiting = 0; s.pressure = 0; lastT = -1;
        for (let i = 0; i < N; i++) spawn(i, PLEN * i / N);
        shape(0); drawField(0); s.drawn = 0; if (s.started) startDrip(); k.dirty();
      },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; };
        const says = id => log.filter(e => e.kind === 'say' && e.id === id).length, cues = () => log.filter(e => e.kind === 'cue' && e.id === 'drain-drip').length;
        const fits = () => s.lastY < 600, len = a => a.shaft.scale.y + (a.head.visible ? a.head.scale.x * 0.075 : 0);
        T.step(2); o.starts_healthy = s.stage === 0 && T.near(rail.t(h.p), CENTRE[0]) && s.title === 'Healthy eye' && fits() && drainOK.visible;
        s.advance(12); const qH = s.waiting, cupH = s.cupDepth, drH = s.drainR, fibH = fibres.material.opacity;
        T.dragTo(h, rail.at(0.25)); T.step(); o.grab_says_s1 = said() === 'glaucoma/s1.mp3' && s.stage === 0 && T.near(rail.t(h.p), CENTRE[0]);
        const c0 = cues();
        T.dragTo(h, rail.at(0.55)); T.step(3);
        o.early_stage = s.stage === 1 && T.near(rail.t(h.p), CENTRE[1]) && said() === 'glaucoma/s2.mp3' && s.title === 'Early glaucoma' && fits() && cues() === c0 + 1;
        o.drain_narrows = s.drainR < 0.7 * drH && T.near(s.open, 0.35, 1e-6);
        s.advance(12); T.step(); const qE = s.waiting;
        o.fluid_builds = qH <= 2 && qE > 30 && drainSlow.visible;
        o.pressure_on_nerve = arrows.every(a => a.visible) && len(arrows[1]) > 0.25 && press.visible;
        o.cup_widens = s.cupDepth > cupH + 0.05 && s.cup > 0.55 && fibres.material.opacity < fibH;
        T.dragTo(h, rail.at(0.97)); T.step(3);
        o.late_stage = s.stage === 2 && T.near(rail.t(h.p), CENTRE[2]) && said() === 'glaucoma/s3.mp3' && s.title === 'Late glaucoma' && fits() && s.cup > 0.85 && fibres.material.opacity < 0.1;
        const n3 = says('glaucoma/s3.mp3'); T.press(0); o.hear_again = said() === 'glaucoma/s3.mp3' && says('glaucoma/s3.mp3') === n3 + 1;
        const sH = seenShare(0), sE = seenShare(1), sL = seenShare(2);
        o.side_vision = sH === 1 && sE > 0.6 && sE < 0.9 && sL < 0.1 && s.drawn === 2;
        T.press(1); T.step(2); o.next_stage_wraps = s.stage === 0 && said() === 'glaucoma/s1.mp3' && T.near(rail.t(h.p), CENTRE[0]);
        T.press(1); T.step(2); o.next_stage_early = s.stage === 1 && said() === 'glaucoma/s2.mp3';
        api.reset(); T.step(2); o.reset_healthy = s.stage === 0 && T.near(rail.t(h.p), CENTRE[0]) && s.waiting === 0 && s.title === 'Healthy eye' && T.near(s.cupDepth, cupH, 1e-6) && !arrows[0].visible;
        return o;
      },
    };
    self.api = api;
    api.reset();
    return api;
  },
};
