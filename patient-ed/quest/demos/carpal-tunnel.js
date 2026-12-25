// Carpal tunnel: a right hand, palm up, cut across at the base of the palm so the viewer looks into the tunnel from the
// forearm side: wrist bones as floor and sides, the ligament as roof, nine tendons and the median nerve. The rail moves
// through the flat page's four cases (wrist straight or bent, lining normal or swollen), and the ball on the arm bends
// the wrist by hand. Stages, names, sentences and the slice's outlines follow patient-ed/carpal-tunnel/.
import { THREE, C, css, rng, wrapText, SANS } from '../kit.js';
import { say, tick } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); }, mix = (a, b, t) => a + (b - a) * t;
const clip = n => new URL('../audio/carpal-tunnel/s' + (n + 1) + '.mp3', import.meta.url);

export const STAGES = [
  { name: 'Healthy wrist, held straight', short: ['Healthy,', 'straight'], steps: [
    'This is a slice across the wrist at the base of the palm, seen from the forearm. The palm side is at the top.',
    'The carpal tunnel is a narrow passage about an inch wide. Small wrist bones form its floor and sides, and a tough ligament is its roof.',
    'The median nerve runs through it with nine tendons that bend the fingers and thumb.',
    'The walls are stiff, so the tunnel has little room to stretch.',
    'This nerve gives feeling to the thumb, index and middle fingers and half the ring finger, but not the little finger.'] },
  { name: 'Healthy wrist, held bent', short: ['Healthy,', 'bent'], steps: [
    'Here the wrist is held bent, and the lining around the tendons is normal.',
    'Holding the wrist bent far forward or far back for a long time can raise the pressure on the nerve.',
    'With the wrist straight, the pressure on the nerve is lower.'] },
  { name: 'Swollen lining, wrist straight', short: ['Swollen,', 'straight'], steps: [
    'In carpal tunnel syndrome, the lining around the tendons (the synovium) can swell.',
    'The tunnel can hardly stretch, so the swelling presses on the nerve.',
    'The pressure reduces the nerve’s blood supply.',
    'The squeezed nerve brings numbness, tingling and pain, mainly in the thumb, index, middle and ring fingers.',
    'A tunnel that is narrower to begin with can also press on the nerve.'] },
  { name: 'Swollen lining, wrist bent', short: ['Swollen,', 'bent'], steps: [
    'Now the lining is swollen and the wrist is held bent. Each of these raises the pressure on the nerve.',
    'Symptoms often come when something is held for a long time with the wrist bent, as when using a phone, driving or reading a book.',
    'Many people sleep with their wrists bent, so symptoms often wake them at night.'] },
];
export const CENTRE = [1 / 8, 3 / 8, 5 / 8, 7 / 8];
export const stageOf = t => clamp(Math.floor(t * 4), 0, 3);
export const pressure = (bend, swell) => 0.12 + 0.38 * bend + 0.38 * swell;   // the flat page's bar: an idea, not a measurement
export const numbness = (bend, swell) => swell * (0.55 + 0.45 * bend);        // as on the flat page

// ---- the slice, in the flat page's units: x to the thumb side, y down (the palm side is up) ----
const S = 0.0026;
const SKIN = [[0, -140], [70, -147], [140, -166], [205, -178], [262, -160], [304, -112], [320, -45], [310, 25], [276, 85], [212, 130], [120, 160], [10, 172], [-100, 163], [-198, 136], [-262, 92], [-298, 28], [-310, -40], [-292, -104], [-245, -150], [-180, -166], [-110, -156], [-50, -142]];
const THENAR = [[150, -118], [195, -152], [250, -146], [290, -104], [300, -48], [282, 4], [250, 2], [232, -32], [196, -62], [172, -82], [160, -100]];
const HYPOTHENAR = [[-208, -96], [-240, -136], [-280, -100], [-292, -40], [-276, 8], [-232, 4], [-214, -30], [-204, -62]];
const BONES = [[[-212, 52], [-206, 14], [-192, -30], [-184, -62], [-178, -84], [-160, -90], [-148, -66], [-140, -28], [-110, -8], [-94, 32], [-98, 78], [-142, 100], [-192, 88]],
  [[-86, 42], [-56, 42], [-18, 46], [22, 46], [52, 52], [60, 90], [44, 128], [-8, 140], [-60, 130], [-88, 96]],
  [[62, 50], [92, 38], [120, 42], [134, 64], [128, 100], [98, 114], [68, 104], [60, 78]],
  [[124, 26], [130, -6], [138, -46], [146, -80], [164, -86], [178, -58], [206, -34], [242, -6], [254, 34], [232, 76], [188, 88], [142, 74], [130, 50]]];
const LIGAMENT = [[-186, -80], [-140, -100], [-60, -112], [20, -114], [100, -106], [150, -94], [180, -80], [166, -68], [120, -82], [40, -90], [-40, -90], [-120, -84], [-170, -70]];
const LUMEN = [[-150, -78], [-60, -94], [40, -94], [140, -80], [134, -20], [130, 40], [70, 56], [0, 52], [-80, 46], [-128, 0]];
// the nine tendons: x, y, radius, finger (0 thumb, 1 index ... 4 little), 1 if it is the deep one
const TENDONS = [[-8, -60, 20, 2, 0], [-55, -58, 20, 3, 0], [28, -22, 20, 1, 0], [-98, -26, 19, 4, 0], [62, 16, 20, 1, 1], [18, 22, 20, 2, 1], [-28, 20, 20, 3, 1], [-70, 10, 19, 4, 1], [104, -14, 20, 0, 1]];
const EXTENSORS = [[-170, 128, 15, 9], [-118, 146, 13, 8], [-60, 154, 14, 8], [-14, 158, 13, 8], [40, 154, 14, 8], [92, 142, 13, 8], [150, 120, 15, 9]];

// ---- the hand, in its own frame: x to the thumb side, y toward the fingertips, z to the palm side; the slice is at y = 0 ----
// each digit: its joints and their radii, thumb first
const ray = (x, y, deg, L, r) => { const a = deg * PI / 180, p = [[x, y, 0]]; let q = 0; [0.45, 0.29, 0.26].forEach((f, i) => { q += [0.05, 0.13, 0.13][i]; const o = p[i], d = L * f; p.push([o[0] + d * Math.sin(a) * Math.cos(q), o[1] + d * Math.cos(a) * Math.cos(q), o[2] + d * Math.sin(q)]); }); return { p: p.map(v => new V3(...v)), r: [r, r * 0.95, r * 0.88, r * 0.76] }; };
export const DIGITS = [{ p: [new V3(0.5, 0.35, 0.08), new V3(1.0, 0.98, 0.2), new V3(1.27, 1.43, 0.27), new V3(1.4, 1.82, 0.27)], r: [0.26, 0.2, 0.185, 0.15] },
  ray(0.57, 1.72, 8, 1.5, 0.19), ray(0.18, 1.8, 1, 1.66, 0.195), ray(-0.21, 1.73, -6, 1.52, 0.185), ray(-0.57, 1.55, -15, 1.2, 0.165)];
const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return mix(b, a, h) - k * h * (1 - h); };
function cone(x, y, z, a, b, ra, rb, flat = 1) { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, t = clamp(((x - a.x) * bx + (y - a.y) * by + (z - a.z) * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(x - a.x - bx * t, y - a.y - by * t, (z - a.z - bz * t) * flat) - mix(ra, rb, t); }
const ball = (x, y, z, c, r) => (Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]) - 1) * Math.min(...r);
const digit = (D, x, y, z) => Math.min(cone(x, y, z, D.p[0], D.p[1], D.r[0], D.r[1]), cone(x, y, z, D.p[1], D.p[2], D.r[1], D.r[2]), cone(x, y, z, D.p[2], D.p[3], D.r[2], D.r[3]));

const smoothLoop = (pts, n) => new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0] * S, -p[1] * S, 0)), true, 'catmullrom', 0.5).getPoints(n).slice(0, n).map(v => new THREE.Vector2(v.x, v.y));
const RIM = smoothLoop(SKIN, 66), RAD = new Float32Array(181);           // the wrist's outline, and its radius by angle
{ for (let i = 0; i <= 180; i++) { const a = -PI + 2 * PI * i / 180, dx = Math.cos(a), dy = Math.sin(a); for (let j = 0; j < RIM.length; j++) { const p = RIM[j], q = RIM[(j + 1) % RIM.length], ex = q.x - p.x, ey = q.y - p.y, D = dx * ey - dy * ex, t = (p.x * ey - p.y * ex) / D, u = (p.x * dy - p.y * dx) / D; if (t > 0 && u >= 0 && u <= 1.0001) RAD[i] = Math.max(RAD[i], t); } } }
const PALM = DIGITS.slice(1).map(D => [new V3(D.p[0].x * 0.72, 0.1, 0), D.p[0]]);
function skinField(x, y, z) {
  const f = (Math.atan2(z, x) + PI) / (2 * PI) * 180, i = Math.min(179, Math.floor(f)), wrist = (Math.hypot(x, z) - mix(RAD[i], RAD[i + 1], f - i)) * 0.8;
  if (y <= 0) return wrist;
  let palm = 9; for (const [a, b] of PALM) palm = smin(palm, cone(x, y, z, a, b, 0.31, 0.235, 1.05), 0.1);
  palm = smin(palm, ball(x, y, z, [0.52, 0.72, 0.14], [0.3, 0.62, 0.24]), 0.12); palm = smin(palm, ball(x, y, z, [-0.52, 0.72, 0.1], [0.27, 0.68, 0.22]), 0.12);
  let fing = 9; for (let n = 1; n < 5; n++) fing = smin(fing, digit(DIGITS[n], x, y, z), 0.025);
  let d = smin(palm, fing, 0.1); d = smin(d, digit(DIGITS[0], x, y, z), 0.13);
  const t = smooth((y - 0.2) / 0.6); return t >= 1 ? d : mix(wrist, d, t);
}
// the surface where a field is zero (surface nets on a grid of step h), as an indexed geometry
function netSurface(f, lo, hi, h) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const V = new Int32Array(F.length).fill(-1), pos = [], idx = [], E = []; for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0, x = 0, y = 0, z = 0;
    for (const [a, b] of E) { const fa = F[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], fb = F[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if ((fa < 0) !== (fb < 0)) { const t = fa / (fa - fb); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); m++; } }
    if (m) { V[id(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h); } }
  const st = [1, nx, nx * ny]; for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), s = F[o] < 0;
    for (let a = 0; a < 3; a++) if (s !== (F[o + st[a]] < 0)) { const u = st[(a + 1) % 3], v = st[(a + 2) % 3], q = [V[o], V[o - u], V[o - u - v], V[o - v]]; if (!s) q.reverse(); idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

const TILT = 28 * PI / 180, WRIST = new V3(0, -0.85, 0.05), BMAX = 55 * PI / 180, GAP = 0.95, ARM = 0.78;   // hand tilt, slice centre, bend, missing piece, forearm
const NERVE = { x: 62 * S, z: 66 * S, rx: 32 * S, rz: 17 * S }, NSW = { z: 74 * S, rx: 46 * S, rz: 7 * S };  // the nerve, normal and pressed
const DEEP = 0.62;                                                       // how far the open tunnel runs into the hand

export default {
  id: 'carpal-tunnel', group: 'Bones and joints', title: 'The nerve in the carpal tunnel', blurb: 'Look into the wrist and see what presses on the nerve.',
  create(k) {
    const hand = new THREE.Group(); hand.rotation.x = TILT; hand.position.copy(WRIST); k.add(hand);
    const M = (x, y, z) => new V3(x, y, z).applyAxisAngle(new V3(1, 0, 0), TILT).add(WRIST);
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0 }, o)), DS = { side: THREE.DoubleSide };
    const add = (g, m, to = hand) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; to.add(o); return o; };
    const rnd = rng(7);
    // a small repeating speckle for the cut faces of bone, fat and muscle
    function speckle(bg, dot, n, r0, r1, line) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 128, 128); x.fillStyle = x.strokeStyle = dot; x.lineWidth = 2.5;
      for (let i = 0; i < n; i++) { const a = rnd() * 128, b = rnd() * 128, r = mix(r0, r1, rnd()), w = r * (0.6 + 0.5 * rnd()); for (const u of [-128, 0, 128]) for (const v of [-128, 0, 128]) { x.beginPath(); x.ellipse(a + u, b + v, r, w, 0, 0, 7); line ? x.stroke() : x.fill(); } }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace; return t; }
    // the slice faces down and away from the kit's lamp, so its materials carry a little light of their own
    const lit = (map, o = {}) => std(0xffffff, Object.assign({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.5 }, o));
    // a drawn outline given depth: its cut face at y = front, running into the hand to y = back
    const slab = (loop, front, back, mat, holes = [], bevel = 0) => { const s = new THREE.Shape(loop); holes.forEach(h => s.holes.push(new THREE.Path(h)));
      return add(new THREE.ExtrudeGeometry(s, { depth: back - front - bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelOffset: -bevel * 0.6, bevelSegments: 2, curveSegments: 4 }).rotateX(PI / 2).translate(0, back, 0), mat); };
    const lumen = smoothLoop(LUMEN, 48), inner = RIM.map(v => new THREE.Vector2(v.x * 0.95, v.y * 0.94));
    slab(RIM, -0.012, 0.03, std(0xd99e80, { side: THREE.DoubleSide, emissive: 0x50301f }), [inner]);
    slab(inner, 0, 0.03, lit(speckle('#f6dfa4', '#dcb566', 16, 11, 19, true), DS), [lumen]);
    const muscle = lit(speckle('#b4534d', '#8f3b38', 40, 4, 7)), bone = lit(speckle('#f5ead0', '#cdb27c', 46, 2, 6));
    [THENAR, HYPOTHENAR].forEach(p => slab(smoothLoop(p, 40), -0.02, 0.03, muscle, [], 0.008));
    const bones = BONES.map((p, i) => slab(smoothLoop(p, 48), -0.04, i === 1 ? 0.24 : 0.5, bone, [], 0.022));
    const roof = slab(smoothLoop(LIGAMENT, 60), -0.06, 0.5, std(0xc9d6dc, { roughness: 0.35, emissive: 0x3c4447 }), [], 0.012);
    { const e = []; for (let i = 1; i < 5; i++) for (let j = 0; j < 14; j++) for (const q of [j, j + 1]) { const x = mix(-150, 150, q / 14); e.push(x * S, -0.063, (mix(113, 88, i / 5) - 20 * (x / 165) ** 2) * S); } hand.add(k.segs(e, 0x7f929b, 0.8)); }
    // the open tunnel: its wall runs into the hand and closes in the dark
    { const pos = [], idx = [], n = lumen.length; for (const y of [0, DEEP]) lumen.forEach(v => pos.push(v.x, y, v.y)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, i + n, j, j + n, i + n); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, std(0xc98f7c, { side: THREE.DoubleSide, emissive: 0x2c1712 }));
      add(new THREE.ShapeGeometry(new THREE.Shape(lumen)).rotateX(PI / 2).translate(0, DEEP, 0), std(0x5a2c26, DS)); }
    const tendonMat = std(0xf4efe2, { roughness: 0.3, emissive: 0x34322c });
    { const g = new THREE.SphereGeometry(1, 16, 8), m = new THREE.InstancedMesh(g, tendonMat, EXTENSORS.length), q = new THREE.Matrix4(); EXTENSORS.forEach((e, i) => { q.makeScale(e[2] * S, 0.014, e[3] * S); q.setPosition(e[0] * S, 0, -e[1] * S); m.setMatrixAt(i, q); }); m.frustumCulled = false; hand.add(m); }
    // a tube along points, closed at its cut end
    const tube = (pts, r, mat, seg = 40) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), seg, r, 10), mat);
    const front = new THREE.CircleGeometry(1, 24).rotateX(PI / 2);
    const inDigit = (n, i, side, lift) => { const D = DIGITS[n], a = D.p[Math.max(0, i - 1)], b = D.p[Math.min(3, i + 1)], d = b.clone().sub(a).normalize(), across = new V3(d.y, -d.x, 0).normalize(), up = across.clone().cross(d); return D.p[i].clone().addScaledVector(across, side * D.r[i]).addScaledVector(up, lift * D.r[i]); };
    const TF = -0.075;                                                     // the cut ends of the tendons and the nerve stand proud of the slice
    const linings = [], liningMat = std(0xf2d6cc, { roughness: 0.55, emissive: 0x401510 }), endMat = new THREE.MeshBasicMaterial({ color: 0xf1e9d6 });
    const sleeve = new THREE.LatheGeometry([[0.5, 0], [0.86, 0.01], [0.97, 0.045], [1, 0.11], [1, DEEP]].map(q => new THREE.Vector2(...q)), 24);   // rounded at the mouth of the tunnel
    TENDONS.forEach(([x, y, r, n, deep]) => { const X = x * S, Z = -y * S, R = r * S, pts = [new V3(X, TF, Z), new V3(X, 0.2, Z), new V3(X, 0.62, Z)], last = deep ? 3 : 2;
      if (n) pts.push(inDigit(n, 0, 0, deep ? 0.12 : 0.5)); else pts.push(new V3(0.6, 0.86, 0.12)); for (let i = 1; i <= last; i++) pts.push(inDigit(n, i, 0, deep ? 0.2 : 0.6));
      tube(pts, R, tendonMat, 48); const c = add(front, endMat); c.position.set(X, TF - 0.001, Z); c.scale.set(R, 1, R);
      const l = add(sleeve, liningMat); l.position.set(X, 0, Z); l.userData.r = R; linings.push(l); });
    // the median nerve: its part in the tunnel can be pressed flat; beyond it, branches run to the thumb side of the ring finger and on to the thumb
    const nerveMat = std(0xffc928, { roughness: 0.4, emissive: 0xff3010, emissiveIntensity: 0 }), branchMat = std(0xffc21a, { roughness: 0.4, emissive: 0x6b4a00 });
    const nerve = new THREE.Group(); hand.add(nerve); add(new THREE.CylinderGeometry(1, 1, DEEP - TF, 24, 1, true).translate(0, (DEEP + TF) / 2, 0), nerveMat, nerve);
    const faceC = document.createElement('canvas'); faceC.width = faceC.height = 128;
    { const x = faceC.getContext('2d'), g = x.createRadialGradient(54, 50, 5, 64, 64, 64); g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#eac04a'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.fillStyle = '#e39f1c'; x.strokeStyle = '#9c6a10'; x.lineWidth = 3;
      for (const [a, b, r] of [[-0.62, -0.1, 0.2], [-0.3, -0.42, 0.2], [-0.28, 0.3, 0.22], [0.04, -0.05, 0.22], [0.36, -0.42, 0.19], [0.38, 0.32, 0.21], [0.66, -0.02, 0.18], [0.02, 0.62, 0.16], [-0.02, -0.66, 0.15]]) { x.beginPath(); x.arc(64 + 54 * a, 64 + 54 * b, 54 * r, 0, 7); x.fill(); x.stroke(); } }
    const faceTex = new THREE.CanvasTexture(faceC); faceTex.colorSpace = THREE.SRGBColorSpace;
    add(front, new THREE.MeshBasicMaterial({ map: faceTex }), nerve).position.y = TF - 0.002; const faceMat = nerve.children[1].material;
    // the small blood vessels on the nerve, which pale when it is pressed
    const vesselMat = std(0xd01f1a, { transparent: true }); for (const a of [0.5, 2.3, 3.9, 5.6]) { const p = []; for (let i = 0; i <= 8; i++) p.push(new V3(1.04 * Math.cos(a + 0.35 * Math.sin(i)), mix(TF + 0.05, 0.4, i / 8), 1.04 * Math.sin(a + 0.35 * Math.sin(i)))); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 24, 0.09, 6), vesselMat, nerve); }
    const fork = new V3(0.17, 1.0, 0.2), stem = [new V3(NERVE.x, DEEP - 0.05, NERVE.z)], paths = [];
    const branch = (n, side) => { const pts = [stem[0], fork.clone().add(new V3(0, side * 0.02, 0))]; if (n) pts.push(inDigit(n, 0, side, 0.7)); else pts.push(new V3(0.62, 1.0, 0.27)); for (let i = 1; i < 4; i++) pts.push(inDigit(n, i, side, 0.55)); tube(pts, 0.034, branchMat, 44); paths.push(new THREE.CatmullRomCurve3([new V3(NERVE.x, 0.02, NERVE.z)].concat(pts), false, 'centripetal').getSpacedPoints(60).reverse()); };
    branch(0, 0.25); branch(1, 0.38); branch(1, -0.38); branch(2, 0.38); branch(2, -0.38); branch(3, 0.42);
    // feeling, drawn as grains of light that run from the fingers along the nerve; they dim when it is squeezed
    const NG = 30, grainMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), grains = new THREE.InstancedMesh(new THREE.SphereGeometry(0.056, 8, 6), grainMat, NG); grains.frustumCulled = false; hand.add(grains);
    // the skin: see-through over an opaque far side, coloured where the nerve gives feeling
    const skinG = netSurface(skinField, [-1.3, -0.1, -0.65], [1.75, 3.8, 0.75], 0.05), P = skinG.attributes.position, NV = P.count, base = new Float32Array(NV * 3), area = new Float32Array(NV), col = new THREE.BufferAttribute(new Float32Array(NV * 4), 4);
    { const c = new THREE.Color(), pale = new THREE.Color(0xf3c3a6), tan = new THREE.Color(0xdda27f), dark = new THREE.Color(0xb06a50);
      const creases = [[[0.62, 1.42], [0.3, 1.2], [0.1, 0.8], [0.12, 0.3]], [[0.66, 1.5], [0.2, 1.3], [-0.3, 1.02]], [[-0.78, 1.38], [-0.3, 1.45], [0.1, 1.68], [0.2, 1.9]]].map(p => new THREE.CatmullRomCurve3(p.map(q => new V3(q[0], q[1], 0))).getPoints(24));
      for (let i = 0; i < NV; i++) { if (P.getY(i) < 0) P.setY(i, 0); const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let near = 9, who = 0, ax = 0, az = 0, joint = 9;
        DIGITS.forEach((D, n) => { const d = digit(D, x, y, z); if (d < near) { near = d; who = n; let best = 9; for (let j = 0; j < 3; j++) { const a = D.p[j], b = D.p[j + 1], t = clamp((y - a.y) / (b.y - a.y)), cx = mix(a.x, b.x, t), cz = mix(a.z, b.z, t), e = Math.hypot(x - cx, z - cz); if (e < best) { best = e; ax = cx; az = cz; } } joint = Math.min(Math.abs(y - D.p[1].y), Math.abs(y - D.p[2].y)); } });
        let cr = 9; if (z > 0) for (const L of creases) for (const q of L) cr = Math.min(cr, Math.hypot(x - q.x, y - q.y)); const onDigit = near < 0.05 && y > (who ? DIGITS[who].p[0].y + 0.1 : 0.9); if (onDigit && z > az) cr = Math.min(cr, joint * 1.4);
        c.copy(tan).lerp(pale, clamp(0.5 + 2.2 * (z - 0.02))).lerp(dark, 0.55 * clamp(1 - cr / 0.055)); c.toArray(base, i * 3);
        area[i] = !onDigit || who === 4 ? 0 : clamp((z - az + 0.1) / 0.1) * smooth((y - (who ? DIGITS[who].p[0].y + 0.1 : 0.9)) / 0.2) * (who === 3 ? clamp((x - ax + 0.02) / 0.04) : 1); }
      skinG.setAttribute('color', col); skinG.computeVertexNormals(); const N = skinG.attributes.normal; for (let i = 0; i < NV; i++) col.setW(i, mix(0.97, 0.64, smooth((N.getZ(i) + 0.05) / 0.55))); }   // see-through on the palm side only
    const far = add(skinG, std(0xffffff, { vertexColors: true, side: THREE.BackSide })), skin = add(skinG, std(0xffffff, { vertexColors: true, transparent: true, roughness: 0.55, emissive: 0x3a2217 })); far.renderOrder = -1; skin.renderOrder = 3;
    { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), std(0xf7d9cb, { roughness: 0.25 }), 5), o = new THREE.Object3D(), X = new V3(), Y = new V3(), Z = new V3(), B = new THREE.Matrix4();
      DIGITS.forEach((D, n) => { Y.copy(D.p[3]).sub(D.p[2]).normalize(); Z.set(n ? 0 : 0.55, 0, -1); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); o.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z)); o.position.copy(D.p[3]).addScaledVector(Y, 0.02).addScaledVector(Z, D.r[3] * 0.9); o.scale.set(D.r[3] * 0.68, 0.14, 0.035); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }); m.frustumCulled = false; hand.add(m); }
    // tingling: short violet strokes round the four fingertips
    const tingles = [], TN = 6, tingle = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.017, 0.017, 1, 6), new THREE.MeshBasicMaterial({ color: 0xb48cff }), 4 * TN); tingle.frustumCulled = false; hand.add(tingle);
    for (let n = 0; n < 4; n++) { const D = DIGITS[n], d = D.p[3].clone().sub(D.p[2]).normalize(), a = new V3(d.y, -d.x, 0).normalize(); for (let i = 0; i < TN; i++) { const q = -1.25 + 2.5 * i / (TN - 1), v = d.clone().multiplyScalar(Math.cos(q)).addScaledVector(a, Math.sin(q)); tingles.push({ v, from: D.p[3].clone().addScaledVector(v, D.r[3] + 0.06), q: new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), v), ph: rnd() * 6 }); } }
    // pressure: a warm glow round the nerve and three arrows
    const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64; { const x = glowC.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,60,30,1)'); g.addColorStop(0.5, 'rgba(255,60,30,0.55)'); g.addColorStop(1, 'rgba(255,60,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
    const glow = add(new THREE.PlaneGeometry(2, 2).rotateX(PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowC), transparent: true, depthWrite: false, side: THREE.DoubleSide })); glow.renderOrder = 4;
    const arrowG = new THREE.LatheGeometry([[0, 0], [0.048, -0.085], [0.02, -0.085], [0.02, -0.2], [0, -0.2]].map(q => new THREE.Vector2(...q)), 16), arrowMat = new THREE.MeshBasicMaterial({ color: 0xff2a1a }), arrows = [0, 1, 2].map(() => { const a = add(arrowG, arrowMat); a.renderOrder = 5; return a; }), QX = new V3(0, 1, 0);
    arrows[0].quaternion.setFromUnitVectors(QX, new V3(0, 0, 1)); arrows[1].quaternion.setFromUnitVectors(QX, new V3(1, 0, 0.15).normalize()); arrows[2].quaternion.setFromUnitVectors(QX, new V3(-1, 0, 0.15).normalize());
    // the forearm: a see-through piece where the slice was opened, then the arm and its sleeve
    const NR = 14, NO = RIM.length, gpos = new Float32Array((NR + 1) * NO * 3), gidx = []; for (let j = 0; j < NR; j++) for (let i = 0; i < NO; i++) { const a = j * NO + i, b = j * NO + (i + 1) % NO; gidx.push(a, a + NO, b, b, a + NO, b + NO); }
    const ghostG = new THREE.BufferGeometry(); ghostG.setAttribute('position', new THREE.BufferAttribute(gpos, 3)); ghostG.setIndex(gidx);
    const ghost = add(ghostG, std(0xf0b795, { transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide })); ghost.renderOrder = 6;
    const arm = new THREE.Group(); hand.add(arm);
    const loft = (rows, mat) => { const pos = [], idx = []; rows.forEach(([y, sx, sz]) => RIM.forEach(v => pos.push(v.x * sx, y, v.y * sz))); const c = pos.length / 3; pos.push(0, rows[0][0], 0, 0, rows[rows.length - 1][0], 0);
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < NO; i++) { const a = j * NO + i, b = j * NO + (i + 1) % NO; idx.push(a, a + NO, b, b, a + NO, b + NO); } for (let i = 0; i < NO; i++) { const b = (i + 1) % NO, q = (rows.length - 1) * NO; idx.push(c, i, b, c + 1, q + b, q + i); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(g, mat, arm); };
    loft([[0, 0.985, 0.985], [-0.01, 1, 1], [-0.3, 1.01, 1.04], [-0.62, 1.05, 1.1]], std(0xe2ab8b, DS)); loft([[-0.55, 1.1, 1.16], [-0.57, 1.14, 1.2], [-0.74, 1.14, 1.21], [-0.76, 1.12, 1.18], [-ARM + 0.03, 1.15, 1.22], [-ARM, 1.1, 1.16]], std(0x3f6ea8, { side: THREE.DoubleSide, roughness: 0.9 }));
    // the arm's own cut end: fat, muscle and the two forearm bones, facing the gap
    { const face = (loop, y, mat) => add(new THREE.ShapeGeometry(new THREE.Shape(loop)).rotateX(PI / 2).translate(0, y, 0), Object.assign(mat, DS, { emissiveIntensity: 0.08, color: new THREE.Color(0xdcd2c4) }), arm), round = (x, z, r) => { const p = []; for (let i = 0; i < 24; i++) p.push(new THREE.Vector2(x + r * Math.cos(i * PI / 12), z + 0.85 * r * Math.sin(i * PI / 12))); return p; };
      face(RIM.map(v => v.clone().multiplyScalar(0.93)), 0.004, lit(speckle('#f6dfa4', '#dcb566', 16, 11, 19, true))); face(RIM.map(v => v.clone().multiplyScalar(0.82)), 0.008, lit(muscle.map)); face(round(0.36, -0.08, 0.17), 0.012, lit(bone.map)); face(round(-0.4, -0.1, 0.13), 0.012, lit(bone.map)); }
    const mid = new V3(), dir = new V3(), upv = new V3();
    const along = (s, B) => { mid.set(0, 0, 0); const n = 24; for (let i = 0; i < n; i++) { const f = B * smooth((i + 0.5) / n * s / 0.6); mid.y -= Math.cos(f) * s / n; mid.z -= Math.sin(f) * s / n; } const f = B * smooth(s / 0.6); dir.set(0, -Math.cos(f), -Math.sin(f)); upv.set(0, -Math.sin(f), Math.cos(f)); return mid; };
    const endAt = (B, out) => { along(GAP, B); return out.copy(mid).addScaledVector(dir, ARM + 0.16).applyAxisAngle(AX, TILT).add(WRIST); }, AX = new V3(1, 0, 0);
    const bendOf = v => { const q = v.clone().sub(WRIST).applyAxisAngle(AX, -TILT); return clamp(Math.atan2(-q.z, -(q.y + 0.3)), 0, BMAX) / BMAX; };
    // the pressure column on the left, as the flat page's bar
    const GX = -2.0, GY = 0.9, G0 = 0.55, GH = 1.15; { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, GH, 20).rotateX(PI / 2), std(0xffffff, { transparent: true, opacity: 0.18, depthWrite: false })); m.position.set(GX, GY, G0 + GH / 2); k.add(m); }
    const fillMat = new THREE.MeshBasicMaterial({ color: 0xf2b632 }), fill = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 20).rotateX(PI / 2).translate(0, 0, 0.5), fillMat); fill.position.set(GX, GY, G0); k.add(fill);
    const lead = [], name = (text, p, to, color = '#e8eaee', wide = 2, size = 0.62) => { const l = k.label(text, color, { upright: true, px: 58, wide, size }); l.position.copy(p); l.renderOrder = 9; if (to) lead.push(p.x + Math.sign(to.x - p.x) * text.length * 0.036, p.y, p.z, to.x, to.y, to.z); return l; };
    name('higher', new V3(GX, GY, G0 + GH + 0.13), null, '#c3c9d3', 1.2, 0.5); name('lower', new V3(GX, GY, G0 - 0.17), null, '#c3c9d3', 1.2, 0.5); name('Pressure on the nerve', new V3(GX, GY, G0 + GH + 0.38), null, '#e8eaee', 2.6, 0.56);
    name('ligament: the roof', new V3(-1.45, -1.35, 0.62), M(-0.3, -0.07, 0.26)); name('nine tendons', new V3(-1.35, -1.35, 0.23), M(-98 * S, TF, 26 * S)); name('wrist bones', new V3(-1.35, -1.35, -0.2), M(-0.42, -0.06, -0.12));
    name('median nerve', new V3(1.6, -1.35, 0.55), M(NERVE.x + 0.03, TF, NERVE.z), css(C.yellow)); const swollen = name('swollen lining', new V3(1.6, -1.35, 0.15), null, '#ff9d92'), leadSw = k.add(k.segs([1.1, -1.35, 0.15, ...M(104 * S, -0.02, -0.02).toArray()], 0xff9d92, 0.9)); name('wrist bones', new V3(1.6, -1.35, -0.25), M(0.5, -0.06, -0.08));
    name('not the little finger', M(-1.3, 3.0, 0.25), null, '#e8eaee', 2.4); const feel = name('feeling from this nerve', M(0.4, 4.0, 0.5), null, css(C.yellow), 2.8), numb = name('numbness and tingling', M(0.4, 4.0, 0.5), null, '#c9aaff', 2.8);
    k.add(k.segs(lead, 0xffffff, 0.8));
    const RA = new V3(-1.5, -1.75, -1.95), RB = new V3(1.5, -1.75, -1.95), rail = k.rail(RA, RB), ticks = []; CENTRE.forEach(c => { const p = rail.at(c); ticks.push(p.x, p.y, p.z - 0.07, p.x, p.y, p.z + 0.07); }); k.add(k.segs(ticks, 0xffffff, 0.6));
    const stageLabels = STAGES.map((T, i) => T.short.map((w, j) => { const l = k.label(w, css(C.yellow), { upright: true, px: 60, wide: 1.4, size: 0.56 }); l.position.copy(rail.at(CENTRE[i])).add(new V3(0, 0, -0.24 - 0.17 * j)); return l; }));
    const s = { stage: 0, spoken: -1, started: false, since: 0, clock: 0, bend: 0, swell: 0, title: '', lastY: 0, painted: -1 };
    const h = k.handle(rail.at(CENTRE[0]), C.yellow, { radius: 0.14, constrain: rail.constrain, onRelease: q => { q.p.copy(rail.at(CENTRE[stageOf(rail.t(q.p))])); } });
    const grip = k.handle(endAt(0, new V3()), C.yellow, { radius: 0.15, constrain: v => endAt(bendOf(v) * BMAX, v) });
    const mtx = new THREE.Matrix4(), sc = new V3(), pp = new V3(), PINK = new THREE.Color(0xf2d6cc), RED = new THREE.Color(0xd8574c), GOLD = new THREE.Color(0xf2b632), HOT = new THREE.Color(0xe0301e), YEL = new THREE.Color(0xffc21a), VIO = new THREE.Color(0x6f3fd6), WHITE = new THREE.Color(0xffffff), HOTF = new THREE.Color(0xff8a60), GREY = new THREE.Color(0x8c6b52), NY = new THREE.Color(0xffc928), NP = new THREE.Color(0xe8d9a8), VR = new THREE.Color(0xd01f1a), VP = new THREE.Color(0xe6c9bd);
    // set everything that changes from s.bend and s.swell, both 0 to 1
    function shape() {
      const b = s.bend, w = smooth(s.swell), p = pressure(b, w), n = numbness(b, w), hot = (p - 0.12) / 0.76, B = b * BMAX;
      linings.forEach(l => { const r = l.userData.r + (3 + 16 * w) * S; l.scale.set(r, 1 + 0.12 * w, r); l.position.y = -0.065 * w + 0.015; }); liningMat.color.copy(PINK).lerp(RED, w);
      nerve.scale.set(mix(NERVE.rx, NSW.rx, w), 1, mix(NERVE.rz, NSW.rz, w)); nerve.position.set(NERVE.x, 0, mix(NERVE.z, NSW.z, w)); nerveMat.color.copy(NY).lerp(NP, w); nerveMat.emissiveIntensity = 0.45 * hot; faceMat.color.copy(WHITE).lerp(HOTF, 0.6 * hot); vesselMat.color.copy(VR).lerp(VP, w); vesselMat.opacity = 1 - 0.8 * w;
      glow.position.set(NERVE.x, TF - 0.012, nerve.position.z); glow.scale.set(0.2 + 0.18 * hot, 1, 0.13 + 0.13 * hot); glow.material.opacity = 0.75 * hot; glow.visible = hot > 0.02;
      const a = smooth(hot * 2.4), len = 0.6 + 0.25 * hot, gap = 0.012; arrows.forEach(o => { o.visible = a > 0.02; o.scale.setScalar(Math.max(0.01, a * len)); });
      arrows[0].position.set(NERVE.x, TF - 0.03, nerve.position.z - nerve.scale.z - gap); arrows[1].position.set(NERVE.x - nerve.scale.x - gap, TF - 0.03, nerve.position.z); arrows[2].position.set(NERVE.x + nerve.scale.x + gap, TF - 0.03, nerve.position.z);
      fill.scale.set(1, 1, GH * p); fillMat.color.copy(GOLD).lerp(HOT, clamp(hot * 1.3)); grainMat.color.copy(WHITE).lerp(GREY, n);
      for (let j = 0, q = 0; j <= NR; j++) { along(GAP * j / NR, B); for (let i = 0; i < NO; i++) { const v = RIM[i]; gpos[q++] = v.x; gpos[q++] = mid.y + upv.y * v.y; gpos[q++] = mid.z + upv.z * v.y; } } ghostG.attributes.position.needsUpdate = true; ghostG.computeVertexNormals();
      along(GAP, B); arm.position.copy(mid); arm.rotation.x = B;
      if (Math.abs(n - s.painted) > 0.004) { s.painted = n; const A = col.array, t = smooth(n * 1.9), f0 = mix(0.5, 0.45 + 0.4 * n, t); for (let i = 0; i < NV; i++) { const q = i * 4, b3 = i * 3, f = area[i] * f0; A[q] = mix(base[b3], mix(YEL.r, VIO.r, t), f); A[q + 1] = mix(base[b3 + 1], mix(YEL.g, VIO.g, t), f); A[q + 2] = mix(base[b3 + 2], mix(YEL.b, VIO.b, t), f); } col.needsUpdate = true; }
      s.p = p; s.numb = n; tingle.visible = n > 0.02; feel.visible = n < 0.3; numb.visible = n >= 0.3; swollen.visible = leadSw.visible = w > 0.3;
    }
    function flow() {
      for (let i = 0; i < NG; i++) { const path = paths[i % paths.length], f = ((s.clock * 0.16 + i / NG * 5 + (i % paths.length) * 0.17) % 1) * 59, j = Math.floor(f); pp.copy(path[j]).lerp(path[j + 1], f - j); const e = Math.max(0.001, 1 - 1.3 * s.numb); mtx.makeScale(e, e, e); mtx.setPosition(pp); grains.setMatrixAt(i, mtx); } grains.instanceMatrix.needsUpdate = true;
      if (tingle.visible) { tingles.forEach((t, i) => { const L = s.numb * (0.13 + 0.07 * Math.sin(s.clock * 9 + t.ph)); pp.copy(t.from).addScaledVector(t.v, L / 2 + 0.02 * Math.sin(s.clock * 13 + t.ph)); mtx.compose(pp, t.q, sc.set(1, L, 1)); tingle.setMatrixAt(i, mtx); }); tingle.instanceMatrix.needsUpdate = true; }
    }
    const toward = (v, to, d) => v + Math.sign(to - v) * Math.min(Math.abs(to - v), d);
    const api = {
      hint: 'Slide the lower yellow ball through the four cases, or pull the ball on the arm down to bend the wrist.',
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; say(clip(s.stage)); s.spoken = s.stage; } },
                { label: () => 'Next stage', act: () => { s.started = true; h.p.copy(rail.at(CENTRE[(s.stage + 1) % 4])); } }],
      s, h, grip, rail, hand,
      update(dt) {
        s.clock += dt; const busy = h.held || grip.held; if (busy) s.started = true;
        if (grip.held) { s.bend = bendOf(grip.p); const want = (s.stage >> 1) * 2 + (s.bend > 0.5 ? 1 : 0); if (want !== s.stage) h.p.copy(rail.at(CENTRE[want])); }
        const st = stageOf(rail.t(h.p)); if (st !== s.stage) { s.stage = st; s.since = s.clock; k.dirty(); }
        if (s.started && s.spoken !== s.stage && (!busy || s.clock - s.since > 0.6)) { say(clip(s.stage)); s.spoken = s.stage; }
        if (!grip.held) { s.bend = toward(s.bend, s.stage & 1, dt * 1.1); endAt(s.bend * BMAX, grip.p); }
        s.swell = toward(s.swell, s.stage >> 1, dt * 0.9);
        shape(); flow(); stageLabels.forEach((L, i) => L.forEach(l => { l.material.opacity = i === s.stage ? 1 : 0.4; })); tick();
      },
      draw(x, W) {
        const T = STAGES[s.stage]; s.title = T.name;
        x.font = '600 32px ' + SANS; x.fillStyle = css(C.yellow); x.fillText(T.name, 44, 130);
        x.font = '24px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#7f8896'; x.fillText('Stage ' + ['one', 'two', 'three', 'four'][s.stage] + ' of four', W - 44, 130); x.textAlign = 'left';
        x.font = '26px ' + SANS; let y = 180;
        T.steps.forEach((t, i) => { x.fillStyle = '#7f8896'; x.fillText((i + 1) + '.', 44, y); x.fillStyle = '#c3c9d3'; y = wrapText(x, t, 78, y, W - 122, 32) + 6; });
        s.lastY = y; x.font = '20px ' + SANS; x.fillStyle = '#8b94a3'; x.fillText('Educational use only. Not medical advice.', 44, 616);
      },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; }, says = id => log.filter(e => e.kind === 'say' && e.id === id).length;
        const settle = n => { for (let i = 0; i < n; i++) api.update(0.1); T.step(2); }, right = n => s.stage === n && s.title === STAGES[n].name && s.lastY < 592 && said() === 'carpal-tunnel/s' + (n + 1) + '.mp3';
        const flat = () => nerve.scale.z / nerve.scale.x, thick = () => linings.reduce((a, l) => a + l.scale.x, 0), barTop = () => fill.scale.z, armDrop = () => -grip.p.z;
        // the mean violet (blue less green) of a digit's shaded skin, read from the colours on the model
        const violet = n => { let a = 0, m = 0; for (let i = 0; i < NV; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y > DIGITS[n].p[1].y && z > DIGITS[n].p[2].z && digit(DIGITS[n], x, y, z) < 0.03) { a += col.getZ(i) - col.getY(i); m++; } } return a / m; };
        T.step(2); const f0 = flat(), t0 = thick(), b0 = barTop(), a0 = armDrop(), v0 = [0, 1, 2, 3, 4].map(violet), quiet = log.length;
        o.starts_healthy_straight = s.stage === 0 && s.title === STAGES[0].name && s.lastY < 592 && !arrows[0].visible && !tingle.visible && TENDONS.length === 9 && linings.length === 9;
        o.right_hand = DIGITS.length === 5 && DIGITS[0].p[3].x > DIGITS[1].p[3].x && DIGITS[1].p[3].x > DIGITS[2].p[3].x && DIGITS[2].p[3].x > DIGITS[3].p[3].x && DIGITS[3].p[3].x > DIGITS[4].p[3].x;
        T.dragTo(h, rail.at(0.2)); T.step(2); o.grab_says_s1 = log.length > quiet && right(0);
        T.dragTo(h, rail.at(0.4)); settle(15); const b1 = barTop(); o.bent_arm_swings = right(1) && armDrop() > a0 + 0.5 && T.near(thick(), t0) && T.near(flat(), f0); o.bent_pressure_up = b1 > 2 * b0 && arrows[0].visible && !tingle.visible;
        T.dragTo(h, rail.at(0.6)); settle(20); const b2 = barTop(); o.swollen_lining = right(2) && thick() > 1.4 * t0 && T.near(armDrop(), a0); o.nerve_pressed_flat = flat() < 0.5 * f0 && vesselMat.opacity < 0.3; o.equal_middle_pressure = T.near(b1, b2);
        o.numb_not_little_finger = [0, 1, 2, 3].every(n => violet(n) > v0[n] + 0.05) && T.near(violet(4), v0[4], 0.01) && tingle.visible; const v2 = violet(1);
        T.dragTo(h, rail.at(0.9)); settle(20); o.both_highest = right(3) && barTop() > b2 + 0.3 && armDrop() > a0 + 0.5 && violet(1) > v2;
        const n = says('carpal-tunnel/s4.mp3'); T.press(0); o.hear_again_replays = says('carpal-tunnel/s4.mp3') === n + 1;
        T.dragTo(grip, endAt(0, new V3())); settle(20); o.arm_straightens_to_stage_3 = right(2) && T.near(s.bend, 0) && T.near(rail.t(h.p), CENTRE[2]);
        T.press(1); T.press(1); settle(25); o.next_wraps = right(0) && T.near(thick(), t0) && T.near(flat(), f0);
        T.dragTo(grip, endAt(BMAX, new V3())); settle(20); o.arm_bends_to_stage_2 = right(1) && T.near(s.bend, 1) && T.near(rail.t(h.p), CENTRE[1]);
        api.reset(); T.step(2); o.reset_first = s.stage === 0 && s.title === STAGES[0].name && T.near(barTop(), b0) && T.near(armDrop(), a0) && T.near(violet(1), v0[1]);
        return o;
      },
      reset() { h.p.copy(rail.at(CENTRE[0])); s.stage = 0; s.spoken = -1; s.started = false; s.since = s.clock; s.bend = s.swell = 0; endAt(0, grip.p); shape(); flow(); k.dirty(); },
    };
    api.reset(); return api;
  },
};
