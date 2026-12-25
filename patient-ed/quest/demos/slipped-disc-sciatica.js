// Slipped disc and sciatica: two bones of the lower spine with the disc between them, held in the hands and seen from
// behind. The upper bone and the bony arches are cut away on the body's right, so the disc's ring, its jelly-like center and
// the nerve root beside it lie open from the side, from behind and from above. Sliding along the rail bulges the ring, then
// pushes the center out through a tear until it squeezes the root, then shrinks it. A small lower body beside the spine
// shows where the pressure is felt. Stages, names and sentences follow patient-ed/slipped-disc-sciatica/.
import { THREE, C, css, rng, wrapText, SANS } from '../kit.js';
import { say, tick } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI;
const clip = n => new URL('../audio/slipped-disc-sciatica/s' + (n + 1) + '.mp3', import.meta.url);

export const STAGES = [
  { name: 'A healthy disc', short: 'Healthy', steps: [
    'These are two bones of the lower spine (vertebrae). Between each pair of bones sits a disc, a soft cushion that acts like a shock absorber.',
    'Each disc has a tough outer ring and a soft, jelly-like center.',
    'Behind the discs, a canal holds the nerves. Nerve roots branch out through openings between the bones.',
    'The sciatic nerve runs from the lower back down the back of each leg to the foot.'] },
  { name: 'The disc bulges', short: 'Bulging', steps: [
    'With age, discs lose water and become less flexible.',
    'The jelly-like center presses on the tough outer ring and can make it bulge. This pressure may cause lower back pain.',
    'Here the bulge does not reach a nerve root. Not every slipped disc causes symptoms.'] },
  { name: 'The disc presses on a nerve root', short: 'Pressing', steps: [
    'The jelly-like center pushes all the way through a tear in the outer ring. This is a herniated, or slipped, disc. It can happen slowly with wear, or suddenly after an injury.',
    'It squeezes a nearby nerve root, and the disc material releases chemicals that irritate the nerve.',
    'This can cause pain, numbness or weakness in the leg, called sciatica: often a sharp, shooting pain from the buttock down the back of one leg, sometimes to the foot.',
    'The back may hurt too, but usually not as much as the leg.'] },
  { name: 'Over time', short: 'Over time', steps: [
    'Over time, the pushed-out part of a disc often shrinks, and the body can absorb it.',
    'In this picture it has shrunk and no longer touches the nerve root.'] },
];
export const CENTRE = [1 / 8, 3 / 8, 5 / 8, 7 / 8];
export const stageOf = t => Math.max(0, Math.min(3, Math.floor(t * 4)));
// What each stage draws: how far the ring bulges, how far the center reaches past the ring's healthy edge, how worn the disc
// looks, how irritated the nerve is, and whether the tear is there. Drawn sizes, not measurements.
const KEYS = ['bulge', 'reach', 'age', 'pain', 'tear'];
export const LOOK = [{ bulge: 0, reach: -0.36, age: 0, pain: 0, tear: 0 }, { bulge: 0.19, reach: 0.08, age: 0.6, pain: 0, tear: 0 },
  { bulge: 0.05, reach: 0.48, age: 0.7, pain: 1, tear: 1 }, { bulge: 0.03, reach: 0.12, age: 1, pain: 0, tear: 1 }];

// ---- the spine's own frame: x to the body's right, y to its front, z up; the disc is centred on the origin ----
const HD = 0.17, HB = 0.8, SC = 1.28, PHI = -PI / 3, D = new V3(Math.cos(PHI), Math.sin(PHI), 0), E = new V3(-Math.sin(PHI), Math.cos(PHI), 0), Z = new V3(0, 0, 1);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// outline of a bone and of the healthy disc, seen from above: broad, with a slightly hollow back
export const edge = th => Math.pow(Math.pow(Math.abs(Math.cos(th)) / 0.78, 2.4) + Math.pow(Math.abs(Math.sin(th)) / 0.54, 2.4), -1 / 2.4) - 0.07 * Math.exp(-((angd(th, -PI / 2) / 0.42) ** 2));
const P0 = edge(PHI), ROOT = P0 + 0.37, RR = 0.062;           // the ring's edge toward the root, the healthy root's distance, its radius

export default {
  id: 'slipped-disc-sciatica', group: 'Bones and joints', title: 'Slipped disc and sciatica', blurb: 'See how a disc in the back is felt in the leg.',
  create(k) {
    const spine = new THREE.Group(); spine.position.set(-0.45, 0, 0.45); spine.rotation.set(0.32, 0, -0.95, 'XYZ'); spine.scale.setScalar(SC); k.add(spine);
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.65, metalness: 0, side: THREE.DoubleSide }, o));
    // A sheet from a rule over a grid; build() moves its points.
    function grid(nu, nv, rule, mat, parent = spine) {
      const pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = [], idx = [], v = new V3();
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) uv.push(i / nu, j / nv);
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; parent.add(m); m.pos = pos;
      m.build = () => { for (let j = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, q += 3) { rule(i / nu, j / nv, v, i, j); pos[q] = v.x; pos[q + 1] = v.y; pos[q + 2] = v.z; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
      m.build(); return m;
    }
    // A rounded solid along a smooth path. pts: [x, y, z, half width along ref, half width across it]. a0 to a1 is the part of the
    // way round that is drawn, so half a solid can be left out; the ends close.
    const tan = new V3(), e1 = new V3(), e2 = new V3();
    function solid(pts, ref, mat, o = {}) {
      const crv = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2]))), n = pts.length - 1, nv = o.nv || 9 * n, a0 = o.a0 ?? 0, a1 = o.a1 ?? 2 * PI;
      return grid(o.nu || 18, nv, (u, v, out, i, j) => {
        const cap = o.open ? 1 : Math.sqrt(1 - Math.max(0, 1 - Math.min(v, 1 - v) * nv / 2.5) ** 2), f = v * n, a = Math.min(n - 1, f | 0), t = f - a, al = a0 + (a1 - a0) * u;
        const ra = pts[a][3] + (pts[a + 1][3] - pts[a][3]) * t, rb = pts[a][4] + (pts[a + 1][4] - pts[a][4]) * t;
        crv.getTangent(v, tan); e1.copy(ref).addScaledVector(tan, -ref.dot(tan)).normalize(); e2.crossVectors(tan, e1);
        crv.getPoint(v, out).addScaledVector(e1, ra * cap * Math.cos(al)).addScaledVector(e2, rb * cap * Math.sin(al));
      }, mat, o.parent || spine);
    }
    // ---------- textures: spongy bone for cut faces, layers for the disc's ring ----------
    const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const sponge = canvas(128, 128, g => { const r = rng(5); g.fillStyle = '#e6c795'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(176,112,66,0.5)'; for (let i = 0; i < 90; i++) { const x = r() * 128, y = r() * 128, a = 1.5 + r() * 3, b = a * (1.2 + r()); for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, b, 0, 0, 7); g.fill(); } } });
    const rings = canvas(8, 256, g => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, 8, 256); g.fillStyle = '#93a0a6'; for (let i = 0; i < 9; i++) g.fillRect(0, 100 + i * 17, 8, 5); });
    const boneM = std(0xecdcb8, { roughness: 0.8 }), rimM = std(0xf6ecd4), coreM = std(0xffffff, { map: sponge, roughness: 0.95 });
    // ---------- the two bones ----------
    const bodyR = (th, q) => edge(th) * (1 - 0.13 * (1 - (2 * q - 1) ** 2)) * (1 - 0.05 * ss(0.94, 1, Math.abs(2 * q - 1)));
    function body(z0, half) {
      const a0 = half ? PI / 2 : 0, a1 = half ? 1.5 * PI : 2 * PI;
      grid(half ? 40 : 72, 18, (u, v, o) => { const th = a0 + (a1 - a0) * u, r = bodyR(th, v); o.set(r * Math.cos(th), r * Math.sin(th), z0 + HB * v); }, boneM);
      for (const q of [0, 1]) grid(half ? 40 : 72, 1, (u, v, o) => { const th = a0 + (a1 - a0) * u, r = bodyR(th, q) * v; o.set(r * Math.cos(th), r * Math.sin(th), z0 + HB * q); }, half || q ? boneM : coreM);
      if (half) { const f = m => { const p = []; for (let i = 0; i <= 18; i++) p.push([-bodyR(-PI / 2, i / 18) + m, i]); for (let i = 18; i >= 0; i--) p.push([bodyR(PI / 2, i / 18) - m, i]); return p.map(([y, i]) => [y, z0 + m + (HB - 2 * m) * i / 18]); };
        cutFace(f(0), rimM, 0.001); cutFace(f(0.035), coreM, 0.004); }
    }
    // a flat face lying in the cut down the middle, from its outline [[y, z], ...]
    function cutFace(outline, mat, x) { const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([y, z]) => new THREE.Vector2(y, z)))), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, x, P.getX(i), P.getY(i)); g.computeVertexNormals(); spine.add(new THREE.Mesh(g, mat)); }
    const X = new V3(1, 0, 0);
    for (const [z0, up] of [[HD, 1], [-HD - HB, 0]]) {
      body(z0, !!up); const zp = z0 + HB * 0.66;                                                  // the pedicles sit on the upper half of the body
      solid([[-0.5, -0.3, zp, 0.11, 0.17], [-0.55, -0.6, zp, 0.1, 0.15], [-0.55, -0.92, zp - 0.02, 0.13, 0.17]], X, boneM);
      solid([[-0.55, -0.85, zp - 0.02, 0.12, 0.15], [-0.36, -1.06, zp - 0.12, 0.07, 0.24], [-0.12, -1.17, zp - 0.2, 0.06, 0.26], [0, -1.19, zp - 0.22, 0.07, 0.24]], new V3(0.5, 1, 0), boneM);
      solid([[-0.5, -0.86, zp - 0.02, 0.1, 0.11], [-0.85, -0.93, zp + 0.02, 0.075, 0.1], [-1.16, -1.02, zp + 0.05, 0.06, 0.1]], new V3(0, 1, 0), boneM);
      solid([[-0.56, -0.9, zp - 0.05, 0.13, 0.1], [-0.58, -0.92, zp + 0.18, 0.13, 0.09], [-0.56, -0.93, zp + 0.36, 0.1, 0.06]], X, boneM);
      if (up) solid([[-0.4, -1.04, zp - 0.12, 0.12, 0.1], [-0.42, -1.08, zp - 0.4, 0.13, 0.09], [-0.44, -1.07, zp - 0.64, 0.1, 0.06]], X, boneM);
      const sp = solid([[0, -1.06, zp - 0.2, 0.06, 0.16], [0, -1.35, zp - 0.26, 0.055, 0.19], [0, -1.62, zp - 0.3, 0.075, 0.2], [0, -1.74, zp - 0.31, 0.06, 0.17]], X, boneM, { a0: PI / 2, a1: 1.5 * PI, nu: 12, nv: 20 });
      { const top = [], bot = []; for (let j = 0; j <= 20; j++) { const q = j * 39; top.push([sp.pos[q + 1], sp.pos[q + 2]]); bot.unshift([sp.pos[q + 37], sp.pos[q + 38]]); } cutFace(top.concat(bot), coreM, 0.003); }
    }
    { const zp = -HD - HB * 0.34; solid([[0.54, -0.3, zp, 0.1, 0.16], [0.57, -0.5, zp, 0.09, 0.14], [0.57, -0.64, zp, 0.09, 0.14]], X, boneM, { open: true });   // the lower bone's right side, cut through
      const g = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(PI / 2).scale(0.09, 1, 0.14), coreM); g.position.set(0.57, -0.641, zp); spine.add(g); }
    // ---------- the disc: ring, jelly-like center, the part that pushes out, the tear ----------
    const s = { stage: 0, spoken: -1, started: false, since: 0, clock: 0, title: '', lastY: 0, built: '', shift: 0, squeeze: 0 };
    const p = Object.assign({}, LOOK[0]);
    const ringR = (th, f) => edge(th) * 1.01 + p.bulge * Math.exp(-((angd(th, PHI) / 0.42) ** 2)) * f;
    const sideM = std(0xffffff, { vertexColors: true, roughness: 0.55 }), topM = std(0xffffff, { map: rings, roughness: 0.6 });
    const side = grid(96, 10, (u, v, o) => { const th = PI + 2 * PI * u, w = Math.sin(PI * v), r = ringR(th, 0.6 + 0.4 * w) + 0.02 * w; o.set(r * Math.cos(th), r * Math.sin(th), (HD + 0.004) * (2 * v - 1)); }, sideM);
    const scol = new Float32Array(97 * 11 * 3); side.geometry.setAttribute('color', new THREE.BufferAttribute(scol, 3));
    const top = grid(96, 10, (u, v, o) => { const th = PI + 2 * PI * u, r = ringR(th, 0.6) * v; o.set(r * Math.cos(th), r * Math.sin(th), HD - 0.01 - 0.025 * (1 - ss(0.75, 1, v))); }, topM);
    const gelM = std(0x5fc4dc, { roughness: 0.18 }), GEL = new THREE.Color(0x5fc4dc), DULL = new THREE.Color(0x9fb3a8);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 20), gelM); spine.add(core);
    // the finger of jelly along D: from inside the center to its tip; it narrows in the tear and swells outside the ring
    const NQ = 30, tongue = grid(22, NQ, (u, v, o) => {
      const L = P0 + p.reach, q = L * (1 - (1 - v) * (1 - v * 0.35)), out = Math.max(0, p.reach), al = 2 * PI * u, cap = Math.min(0.15, L * 0.5);
      const w = (0.15 - 0.065 * ss(P0 - 0.3, P0 - 0.02, q)) + out * 0.3 * ss(P0 + 0.02, P0 + 0.16, q), e = Math.sqrt(Math.max(0, 1 - (Math.max(0, q - L + cap) / cap) ** 2));
      o.copy(D).multiplyScalar(q).addScaledVector(E, w * e * Math.cos(al) * (1 + 0.12 * Math.sin(9 * q + 2 * al) * ss(P0, P0 + 0.1, q))); o.z = (u < 0.5 ? Math.max(0.19, w * 1.1) : Math.max(0.15, w * 1.1)) * e * Math.sin(al);
    }, gelM);
    // the tear, a dark red split in the ring: across its top and down its outer wall
    const tearM = std(0x8d2a22, { roughness: 0.9 }), tearTop = grid(12, 2, (u, v, o) => { const q = 0.3 + (P0 + 0.08 - 0.3) * u, w = (0.1 + 0.035 * Math.sin(17 * u)) * p.tear * ss(0, 0.3, u); o.copy(D).multiplyScalar(q).addScaledVector(E, w * (2 * v - 1)); o.z = HD - 0.006; }, tearM);
    const tearSide = grid(20, 1, (u, v, o) => { const a = 2 * PI * u, w = 0.145 * p.tear * (1 + 0.12 * Math.sin(5 * a)); const y = w * Math.cos(a) * v; o.copy(D).multiplyScalar(P0 + 0.085 * p.tear * (1 - v * 0.25) - 0.03).addScaledVector(E, y); o.z = 1.02 * w * Math.sin(a) * v; }, tearM);
    // ---------- the nerves: the sac in the canal with its strands, the roots on each side ----------
    const nerveM = std(0xf5c93f, { roughness: 0.45 }), hotM = nerveM.clone(), YEL = new THREE.Color(0xf5c93f), RED = new THREE.Color(0xff3b22);
    solid([[0, -0.83, 1.0, 0.25, 0.16], [0, -0.82, 0.4, 0.24, 0.16], [0, -0.82, -0.3, 0.22, 0.15], [0, -0.83, -1.0, 0.2, 0.14]], X, std(0xbfd3ea, { transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.3 }), { open: true, nu: 26, nv: 12 });
    { const r = rng(11), m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.024, 0.024, 2.06, 8).rotateX(PI / 2), nerveM, 13), M = new THREE.Matrix4(); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.4) / 13) * 0.8; m.setMatrixAt(i, M.makeTranslation(0.21 * q * Math.cos(a), -0.825 + 0.13 * q * Math.sin(a), 0)); } spine.add(m); }
    const ROOTPTS = [[0.08, -0.8, 0.74], [0.29, -0.87, 0.36], null, [0.45, -0.87, -0.36], [0.52, -0.82, -0.62], [0.7, -0.78, -0.84], [0.92, -0.74, -1.0]];
    const mirror = ROOTPTS.map(q => q ? [-q[0], q[1], q[2], RR, RR] : [-D.x * ROOT, D.y * ROOT, 0, RR, RR]); solid(mirror, X, nerveM, { nu: 12, nv: 36 });
    solid([[-0.14, -0.8, 1.0, RR, RR], [-0.32, -0.76, 0.62, RR, RR], [-0.52, -0.7, 0.22, RR, RR], [-0.85, -0.62, -0.02, RR, RR], [-1.15, -0.55, -0.2, RR, RR]], X, nerveM, { nu: 12, nv: 30 });
    // the root beside the disc: pushed aside and flattened by exactly as much as the jelly reaches into its place
    const rp = ROOTPTS.map(q => q ? new V3(...q) : new V3()), rc = new THREE.CatmullRomCurve3(rp);
    const root = grid(14, 48, (u, v, o) => {
      rc.getTangent(v, tan); e1.copy(D).addScaledVector(tan, -D.dot(tan)).normalize(); e2.crossVectors(tan, e1); rc.getPoint(v, o);
      const near = Math.exp(-((o.z / 0.17) ** 2)), al = 2 * PI * u, ra = RR * (1 - 0.5 * s.squeeze * near), rb = RR * (1 + 0.55 * s.squeeze * near), sw = 1 + 0.35 * p.pain * ss(-0.1, -0.35, o.z);
      o.addScaledVector(e1, ra * sw * Math.cos(al)).addScaledVector(e2, rb * sw * Math.sin(al)); }, hotM);
    const rnd = rng(31), NCH = 46, specks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.02, 1), new THREE.MeshBasicMaterial({ color: 0xff4630 }), NCH); specks.frustumCulled = false; spine.add(specks);
    const sp0 = []; for (let i = 0; i < NCH; i++) sp0.push({ d: new V3().addScaledVector(D, 0.1 + 0.5 * rnd()).addScaledVector(E, 1.5 * (rnd() - 0.5)).addScaledVector(Z, 1.5 * (rnd() - 0.5)).normalize(), f: rnd() });
    // ---------- the lower body from behind, with a sciatic nerve down each leg ----------
    const FX = 1.42, fig = new THREE.Group(); fig.position.set(FX, 0.9, -0.76); fig.rotation.z = -0.12; fig.scale.setScalar(0.86); k.add(fig);
    const LEG = [[2.42, 0.16, 0, 0.21, 0.17], [2.2, 0.15, 0, 0.2, 0.17], [1.98, 0.17, -0.02, 0.22, 0.2], [1.76, 0.19, -0.04, 0.22, 0.23], [1.55, 0.2, -0.01, 0.2, 0.2], [1.2, 0.195, 0.01, 0.155, 0.165], [0.9, 0.19, 0.01, 0.115, 0.125], [0.76, 0.19, 0, 0.105, 0.115], [0.55, 0.19, -0.03, 0.12, 0.13], [0.3, 0.19, 0, 0.08, 0.09], [0.1, 0.19, 0.01, 0.06, 0.07], [0.02, 0.19, 0.01, 0.065, 0.08]];
    const skinM = std(0xffffff, { vertexColors: true, roughness: 0.8 }), SKIN = new THREE.Color(0xc98f6e), CLOTH = new THREE.Color(0x4d5866);
    for (const sg of [-1, 1]) {
      const m = solid(LEG.map(([z, x, y, a, b]) => [sg * x, y, z, a, b]), X, skinM, { parent: fig, nu: 24, nv: 66 }), P = m.pos, col = new Float32Array(P.length);
      for (let i = 0; i < P.length; i += 3) { const j = (i / 75 | 0) * 75, z = (P[j + 2] + P[j + 38]) / 2; (z < 2.04 && z > 1.4 ? CLOTH : SKIN).toArray(col, i); } m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const f = solid([[sg * 0.19, -0.08, 0.05, 0.05, 0.05], [sg * 0.2, 0.08, 0.05, 0.065, 0.055], [sg * 0.22, 0.27, 0.025, 0.075, 0.03]], X, skinM, { parent: fig }); { const c = new Float32Array(f.pos.length); for (let i = 0; i < c.length; i += 3) SKIN.toArray(c, i); f.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    }
    const NP = [[2.2, 0.05, -0.185], [2.05, 0.12, -0.215], [1.8, 0.2, -0.285], [1.55, 0.2, -0.225], [1.2, 0.195, -0.17], [0.9, 0.19, -0.13], [0.76, 0.19, -0.13], [0.55, 0.19, -0.175], [0.3, 0.19, -0.105], [0.1, 0.19, -0.085], [0.04, 0.19, -0.1]];
    const nerve = (sg, r, mat) => solid(NP.map(([z, x, y]) => [sg * x, y, z, r, r]), X, mat, { parent: fig, nu: 10, nv: 60 });
    nerve(-1, 0.022, nerveM); const legCold = nerve(1, 0.022, nerveM), legHot = nerve(1, 0.036, hotM), glowM = std(0xff3b22, { transparent: true, opacity: 0.35, depthWrite: false, emissive: 0xff2a10, emissiveIntensity: 0.6 }), glow = nerve(1, 0.085, glowM);
    const legCurve = new THREE.CatmullRomCurve3(NP.map(([z, x, y]) => new V3(x, y - 0.02, z)));
    const NPU = 12, pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0b8 }), NPU); pulses.frustumCulled = false; k.add(pulses);
    fig.add(k.segs([[-0.11, 2.12], [0.11, 2.12], [0.11, 2.3], [-0.11, 2.3]].flatMap(([x, z], i, a) => { const q = a[(i + 1) % 4]; return [x, -0.205, z, q[0], -0.205, q[1]]; }), 0x58c4dd));
    // ---------- names, each with a line to its part, shown in the stages listed ----------
    spine.updateMatrix(); fig.updateMatrix(); spine.updateMatrixWorld(); const names = [];
    const inS = (x, y, z) => new V3(x, y, z).applyMatrix4(spine.matrix), inF = (x, y, z) => new V3(x, y, z).applyMatrix4(fig.matrix), rad = (q, z = 0, e = 0) => { const v = D.clone().multiplyScalar(q).addScaledVector(E, e); return inS(v.x, v.y, z); };
    const mx = document.createElement('canvas').getContext('2d'); mx.font = '58px Georgia, "Noto Serif", "Times New Roman", serif';
    // side: 1 when the name's left end is at (x, z), -1 when its right end is
    const name = (text, x, z, side, to, stages, color = '#e8eaee', y = -0.75, size = 0.68) => { const px = mx.measureText(text).width, half = px * 0.84 * size / 512, l = k.label(text, color, { upright: true, px: 58, wide: Math.ceil(px / 25.6 + 1) / 10, size }); l.position.set(x + side * half, y, z);
      const ln = to ? k.add(k.segs([x - side * 0.04, y, z - 0.03, to.x, to.y, to.z], new THREE.Color(color), 0.85)) : null; names.push({ text, l, ln, stages, half, side }); };
    const Y1 = css(C.yellow), R1 = '#ff8a78', ALL = [0, 1, 2, 3];
    name('bone of the spine', -1.0, 2.1, -1, inS(-0.4, -0.2, 0.98), ALL);
    name('nerves inside the spine', -1.25, 1.85, -1, inS(-0.08, -0.88, 0.98), ALL);
    name('soft, jelly-like center', -0.05, 2.4, 1, inS(0.14, 0.06, 0.19), ALL);
    name('tough outer ring', 0.45, 1.78, 1, inS(0.62, 0.12, 0.16), [0, 1, 3]);
    name('ring bulging backward', 0.12, 2.18, 1, rad(P0 + 0.12, 0.13), [1], Y1);
    name('tear in the outer ring', 0.12, 2.18, 1, rad(P0 - 0.1, 0.17, 0.07), [2], Y1);
    name('pushed-out center', 0.28, 1.96, 1, rad(P0 + 0.24, 0.2, 0.08), [2], Y1);
    name('pushed-out part, smaller', 0.12, 2.18, 1, rad(P0 + 0.05, 0.16), [3], Y1);
    name('of the spine', -1.85, -1.36, -1, null, ALL); name('bone at the back', -1.85, -1.18, -1, inS(-0.03, -1.6, -0.5), ALL);
    name('nerve root', 0.35, -1.1, 1, inS(0.62, -0.8, -0.8), [0, 1, 3]);
    name('squeezed nerve root', 0.42, -1.02, 1, inS(0.5, -0.84, -0.5), [2], R1);
    name('chemicals irritate the nerve', 0.25, -1.24, 1, rad(P0 + 0.36, -0.34, -0.1), [2], R1);
    name('sciatic nerve', FX - 0.2, -1.1, 1, inF(-0.19, -0.13, 0.3), [0, 1, 3]);
    name('the disc is here', FX - 0.48, 1.6, 1, inF(-0.11, -0.2, 2.3), [0, 1, 3], '#58c4dd', -0.3);
    name('pain down the', FX - 0.42, 1.8, 1, null, [2], R1, -0.3); name('back of one leg', FX - 0.42, 1.62, 1, inF(0.17, -0.27, 1.85), [2], R1, -0.3);
    // ---------- the rail ----------
    const rail = k.rail(new V3(-1.5, -0.75, -1.5), new V3(1.5, -0.75, -1.5)), ticks = [];
    CENTRE.forEach(c => { const q = rail.at(c); ticks.push(q.x, q.y, q.z - 0.07, q.x, q.y, q.z + 0.07); }); k.add(k.segs(ticks, 0xffffff, 0.6));
    const stageLabels = STAGES.map((S, i) => { const l = k.label(S.short, Y1, { upright: true, px: 60, wide: 1.5, size: 0.72 }); l.position.copy(rail.at(CENTRE[i])).add(new V3(0, 0, -0.26)); return l; });
    const h = k.handle(rail.at(CENTRE[0]), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: hh => { hh.p.copy(rail.at(CENTRE[stageOf(rail.t(hh.p))])); } });
    // ---------- drawing the state ----------
    const M4 = new THREE.Matrix4(), v3 = new V3(), RINGC = new THREE.Color(0xe6e8e4), WORN = new THREE.Color(0xd2c9ae), HOTR = new THREE.Color(0xf28a4e), cc = new THREE.Color();
    function shape() {
      const key = KEYS.map(q => p[q].toFixed(4)).join(); if (key === s.built) return; s.built = key;
      s.shift = Math.max(0, P0 + p.reach + 0.6 * RR - ROOT); s.squeeze = Math.min(1, s.shift / 0.14);             // the root moves only when the jelly gets to it
      rp[2].copy(D).multiplyScalar(ROOT + s.shift); rp[1].set(0.29, -0.87, 0.36).addScaledVector(D, 0.3 * s.shift); rp[3].set(0.45, -0.87, -0.36).addScaledVector(D, 0.3 * s.shift);
      side.build(); top.build(); tongue.build(); tearTop.build(); tearSide.build(); root.build(); tearTop.visible = tearSide.visible = p.tear > 0.02;
      for (let j = 0, q = 0; j <= 10; j++) for (let i = 0; i <= 96; i++, q += 3) { const g = Math.exp(-((angd(PI + 2 * PI * i / 96, PHI) / 0.4) ** 2)) * Math.min(1, p.bulge / 0.19); cc.copy(RINGC).lerp(WORN, p.age).lerp(HOTR, 0.75 * g).toArray(scol, q); } side.geometry.attributes.color.needsUpdate = true;
      topM.color.setRGB(1, 1, 1).lerp(WORN, p.age * 0.7); gelM.color.copy(GEL).lerp(DULL, p.age * p.age * 0.75);
      const fwd = ss(-0.36, 0.06, p.reach), lost = Math.max(0, p.reach); core.position.copy(D).multiplyScalar(0.06 + 0.1 * fwd); core.position.x *= 0.7; core.position.z = 0.04; core.scale.set(0.36 - 0.12 * lost, 0.27 - 0.1 * lost, 0.16);
      hotM.color.copy(YEL).lerp(RED, p.pain); hotM.emissive.setRGB(0.5 * p.pain, 0.05 * p.pain, 0); legHot.visible = glow.visible = pulses.visible = specks.visible = p.pain > 0.02; legCold.visible = !legHot.visible; glowM.opacity = 0.38 * p.pain;
    }
    function moving() {
      if (p.pain <= 0.02) return;
      for (let i = 0; i < NCH; i++) { const q = sp0[i], f = (s.clock * 0.22 + q.f) % 1, z = p.pain * Math.sin(PI * f) * 1.2; v3.copy(D).multiplyScalar(P0 + 0.24).addScaledVector(q.d, 0.12 + 0.3 * f); M4.makeScale(z, z, z).setPosition(v3); specks.setMatrixAt(i, M4); } specks.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NPU; i++) { const f = (s.clock * 0.3 + (i % 4) / 4) % 1, leg = i >= 4; let u = f; if (leg) { u = (s.clock * 0.16 + (i - 4) / 8) % 1; legCurve.getPoint(u, v3); v3.y -= 0.02; v3.applyMatrix4(fig.matrix); } else { rc.getPoint(0.36 + 0.64 * u, v3); v3.applyMatrix4(spine.matrix); }
        const z = p.pain * (leg ? 1 : 1.6) * Math.min(1, 8 * u, 8 * (1 - u)); M4.makeScale(z, z, z).setPosition(v3); pulses.setMatrixAt(i, M4); } pulses.instanceMatrix.needsUpdate = true;
    }
    const show = () => { names.forEach(n => { n.l.visible = n.stages.includes(s.stage); if (n.ln) n.ln.visible = n.l.visible; }); stageLabels.forEach((l, i) => { l.material.opacity = i === s.stage ? 1 : 0.45; }); };
    const api = {
      hint: 'Grab the yellow ball and slide it along. Pinch empty space to turn the spine and look from the side.',
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; say(clip(s.stage)); s.spoken = s.stage; } },
                { label: () => 'Next stage', act: () => { s.started = true; h.p.copy(rail.at(CENTRE[(s.stage + 1) % 4])); } }],
      s, p, h, rail, names,
      update(dt) {
        s.clock += dt; if (h.held && !s.started) s.started = true;
        const st = stageOf(rail.t(h.p)); if (st !== s.stage) { s.stage = st; s.since = s.clock; k.dirty(); }
        if (s.started && s.spoken !== s.stage && (!h.held || s.clock - s.since > 0.6)) { say(clip(s.stage)); s.spoken = s.stage; }
        const to = LOOK[s.stage]; for (const q of KEYS) { const d = to[q] - p[q], rate = q === 'reach' ? 0.3 : q === 'bulge' ? 0.15 : 0.8; p[q] += Math.sign(d) * Math.min(Math.abs(d), dt * rate); }
        if (s.stage === 2 && s.squeeze < 0.5) p.pain = 0;                                        // no pain until the root is squeezed
        shape(); moving(); show(); tick();
      },
      draw(x, W) {
        const S = STAGES[s.stage]; s.title = S.name;
        x.font = '600 32px ' + SANS; x.fillStyle = Y1; x.fillText(S.name, 44, 128);
        x.font = '22px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#7f8896'; x.fillText('Stage ' + ['one', 'two', 'three', 'four'][s.stage] + ' of four', W - 44, 616); x.textAlign = 'left';
        const big = s.stage !== 2; x.font = (big ? 26 : 25) + 'px ' + SANS; let y = 174;
        S.steps.forEach((t, i) => { x.fillStyle = '#7f8896'; x.fillText((i + 1) + '.', 44, y); x.fillStyle = '#c3c9d3'; y = wrapText(x, t, 78, y, W - 122, big ? 32 : 31) + 6; });
        s.lastY = y; x.font = '20px ' + SANS; x.fillStyle = '#8b94a3'; x.fillText('Educational use only. Not medical advice.', 44, 616);
      },
      reset() { h.p.copy(rail.at(CENTRE[0])); s.stage = 0; s.spoken = -1; s.started = false; s.since = s.clock; Object.assign(p, LOOK[0]); shape(); show(); k.dirty(); },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; };
        const says = id => log.filter(e => e.kind === 'say' && e.id === id).length, settle = n => { for (let i = 0; i < n; i++) api.update(0.1); T.step(2); }, fits = () => s.lastY < 602;
        // measured on the drawn meshes, not read from the state
        const reachOf = m => { let a = -9; for (let i = 0; i < m.pos.length; i += 3) if (Math.abs(m.pos[i] * E.x + m.pos[i + 1] * E.y) < 0.08) a = Math.max(a, m.pos[i] * D.x + m.pos[i + 1] * D.y); return a; };
        // the space left, along D at the disc's mid height, between the root's near side and the ring or the jelly
        const gap = () => { let a = 9; for (let i = 0; i < root.pos.length; i += 3) if (Math.abs(root.pos[i + 2]) < 0.06) a = Math.min(a, root.pos[i] * D.x + root.pos[i + 1] * D.y); return a - Math.max(reachOf(tongue), reachOf(side)); };
        const thick = () => { let a = 9, b = -9; for (let i = 0; i < 15; i++) { const q = (16 * 15 + i) * 3, d = root.pos[q] * D.x + root.pos[q + 1] * D.y; a = Math.min(a, d); b = Math.max(b, d); } return b - a; };
        const seen = t => names.some(n => n.text === t && n.l.visible), at = (n, clipId) => s.stage === n && said() === 'slipped-disc-sciatica/' + clipId + '.mp3' && s.title === STAGES[n].name && fits();
        T.step(2); const g0 = gap(), w0 = thick(), r0 = reachOf(side); o.starts_healthy = s.stage === 0 && s.title === STAGES[0].name && fits() && g0 > 0.12 && reachOf(tongue) < r0 - 0.2 && !glow.visible && said() !== 'slipped-disc-sciatica/s2.mp3';
        T.dragTo(h, rail.at(0.2)); T.step(2); o.grab_says_s1 = at(0, 's1');
        T.dragTo(h, rail.at(0.42)); settle(25); const g1 = gap(); o.bulge_says_s2 = at(1, 's2') && seen('ring bulging backward');
        o.bulge_shows = reachOf(side) - r0 > 0.12; o.bulge_misses_root = g1 > 0.05 && g1 < g0 && T.near(thick(), w0, 0.002) && !specks.visible; o.center_stays_inside = reachOf(tongue) < reachOf(side);
        T.dragTo(h, rail.at(0.6)); settle(30); const r2 = reachOf(tongue), g2 = gap(), w2 = thick(); o.press_says_s3 = at(2, 's3') && seen('tear in the outer ring') && !seen('ring bulging backward');
        o.center_through_ring = r2 > reachOf(side) + 0.2 && tearTop.visible; o.root_squeezed = g2 < 0.015 && w2 < 0.7 * w0; o.leg_nerve_glows = glow.visible && legHot.visible && !legCold.visible && specks.visible && p.pain === 1;
        T.dragTo(h, rail.at(0.95)); settle(30); o.later_says_s4 = at(3, 's4') && seen('pushed-out part, smaller'); o.later_shrinks = reachOf(tongue) < r2 - 0.2 && reachOf(tongue) > reachOf(side); o.later_root_free = gap() > 0.05 && T.near(thick(), w0, 0.002) && !glow.visible;
        const n = says('slipped-disc-sciatica/s4.mp3'); T.press(0); o.hear_again_replays = says('slipped-disc-sciatica/s4.mp3') === n + 1;
        T.press(1); T.step(2); o.next_wraps = s.stage === 0 && said() === 'slipped-disc-sciatica/s1.mp3'; T.press(1); T.step(2); o.next_bulges = s.stage === 1;
        api.reset(); T.step(2); o.reset_healthy = s.stage === 0 && s.title === STAGES[0].name && T.near(gap(), g0, 1e-3) && T.near(rail.t(h.p), CENTRE[0]) && !s.started;
        return o;
      },
    };
    api.reset(); return api;
  },
};
