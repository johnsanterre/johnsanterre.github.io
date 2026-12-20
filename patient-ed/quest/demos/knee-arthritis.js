// Arthritis in the knee. An enlarged knee joint, cut open through its inner side, that the patient bends by taking
// hold of the shin. A rail moves through the flat page's four stages: the cartilage turns rough, wears thin while bone
// spurs grow and the lining swells, then wears away so bone rubs on bone. A second view shows the same knee as an x-ray.
import { THREE, C, css, SANS, rng, wrapText } from '../kit.js';
import { say, cue, tick } from '../sound.js';

const V3 = THREE.Vector3, PI = Math.PI, D2R = PI / 180;
const clip = id => new URL('../audio/knee-arthritis/' + id + '.mp3', import.meta.url);
const K = new V3(0.15, 0, 1.15);            // the bending axis of the knee, in the math frame (the femur's frame origin)
const RC = 0.36, YC = 0.38, KC = 1.3, W = 0.64, T0 = 0.085, CUT = -YC, PHI0 = 25 * D2R, PHIMAX = 110 * D2R;
const HAND = new V3(0.06, 0, -1.9);         // the yellow ball, in the shinbone's frame
export const STAGES = [
  { name: 'Healthy knee', steps: [
    'Smooth, slippery cartilage covers the ends of the thighbone and the shinbone. It pads the bones and helps them glide.',
    'The meniscus, a tough, rubbery wedge of cartilage, is a shock absorber between the two bones.',
    'A thin lining around the joint makes a fluid that lubricates the cartilage.'] },
  { name: 'The cartilage turns rough', steps: [
    'Joints take a little damage in everyday life, and the body usually repairs it.',
    'In osteoarthritis the cartilage breaks down and becomes rough.',
    'This usually happens slowly, over years, though it can go faster in some people.',
    'Early damage like this does not usually show on an x-ray.'] },
  { name: 'The cartilage wears thin', steps: [
    'The cartilage frays and wears thin, so the space between the bones gets smaller.',
    'Small bone growths, called bone spurs, can grow on the edges of the joint.',
    'The meniscus and the joint lining can be damaged too, and the knee can become stiff and swollen.',
    'An x-ray shows the joint space narrowing.'] },
  { name: 'Bone on bone', steps: [
    'In places all the cartilage wears away, and bone rubs on bone.',
    'The ends of the bones can change shape.',
    'Bits of bone or cartilage can break off and float inside the joint.',
    'An x-ray shows the joint space lost, changes in the bone, and bone spurs.'] },
];
const XRAY_LINE = 'An x-ray pictures dense parts, such as bone. The space between the bones shows where the cartilage is.';
const WALK_LINE = ['With each step the knee carries the body’s weight, and the cartilage and meniscus cushion it. Extra weight puts more stress on the joint.',
  'With each step the knee carries the body’s weight; where the cartilage is gone, bone presses on bone, and the knee can grind. Extra weight puts more stress on the joint.'];
const CART = ['Smooth cartilage', 'Rough cartilage', 'Thin, frayed cartilage', 'Cartilage worn away'];
const SPACE = ['Joint space: where\nthe cartilage is', 'Joint space looks normal: early\ndamage does not usually show', 'Joint space narrower', 'Joint space lost'];

const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
// Stage s runs from 0 to 3. The cartilage left where the bones bear weight, as a share of its healthy thickness,
// at a distance d from the middle of the contact; and the depth of the pits in its surface.
const G = [1, 1, 0.5, 0], PIT = [0, 0.4, 0.5, 0.3];
const at4 = (arr, s) => { const a = Math.min(2, Math.floor(s)), t = s - a; return lerp(arr[a], arr[a + 1], t); };
export const wear = (s, d) => { const a = Math.min(2, Math.floor(s)), t = s - a, g3 = 0.15 * ss(0.1, 0.2, d); return lerp(G[a], a === 2 ? g3 : G[a + 1], t); };
// The thighbone's end in side view: a radius for each angle around the bending axis (0 is the front, -90 the underside).
// The back and underside is one circle, so the shin can turn about the axis and the surfaces stay together.
const RK = [[-180, .36], [-90, .36], [-60, .37], [-30, .42], [0, .47], [35, .5], [70, .54], [110, .52], [140, .42], [165, .365], [180, .36]];
function Rth(th) {
  const d = ((th / D2R + 180) % 360 + 360) % 360 - 180;
  for (let i = 1; i < RK.length; i++) if (d <= RK[i][0]) { const a = RK[i - 1], b = RK[i]; return lerp(a[1], b[1], ss(0, 1, (d - a[0]) / (b[0] - a[0]))); }
  return RK[0][1];
}
// Bone surface of the thighbone at angle th and side position y (fl flattens the knuckle where it bears weight, stage 4).
export function rhoF(th, y, fl) {
  const c = Math.cos(th), s = Math.sin(th), dy = Math.abs(y), dc = dy - YC;
  const w = ss(0.1, 0.6, -0.7 * c - 0.7 * s), n = 1 - ss(0.07, 0.16, dy), cor = KC * Math.min(dc * dc, 0.05);
  let r = Rth(th) - w * (cor + 0.22 * n) - (1 - w) * (0.07 * (1 - ss(0, 0.3, dy)) + 0.12 * ss(0.45, W, dy));
  if (fl > 0 && s < -0.3) { const h = 0.36 - cor - 0.22 * n - fl * 0.035 * (1 - ss(0.08, 0.18, Math.abs(dc))); r = Math.min(r, h / -s); }
  const e = dy - (W - 0.14); if (e > 0) r *= Math.sqrt(Math.max(0, 1 - (e / 0.14) ** 2));
  return r;
}
const uOf = th => ((((th / D2R - 150) % 360) + 360) % 360) / 250;   // place on the thighbone's cartilage sheet, 0 to 1
function tF(u, y, s, nz) {                                             // thighbone cartilage thickness
  if (u > 1) return 0;
  const dy = Math.abs(y), th = (150 + 250 * u) * D2R, c = Math.cos(th), sn = Math.sin(th);
  const cover = ss(0, 0.06, u) * ss(1, 0.94, u) * (1 - ss(0.55, 0.62, dy)) * (1 - (1 - ss(0.1, 0.17, dy)) * ss(0.1, 0.5, -0.7 * c - 0.7 * sn));
  const wt = 1 - ss(0.66, 0.78, u), f = 1 - wt * (1 - wear(s, Math.abs(dy - YC)));
  return T0 * cover * f * (1 - wt * at4(PIT, s) * nz);
}
const plateau = (x, y) => { const dc = Math.abs(y) - YC; return 0.35 * Math.min(dc * dc, 0.05) + 0.1 * (1 - ss(0.04, 0.16, Math.abs(y))) * (1 - ss(0.12, 0.3, Math.abs(x))); };
function tT(x, y, s, nz) {                                             // shinbone cartilage thickness
  const q = (x / 0.33) ** 2 + ((Math.abs(y) - YC) / 0.21) ** 2; if (q >= 1) return 0;
  return T0 * (1 - q * q) * wear(s, Math.sqrt((Math.abs(y) - YC) ** 2 + 0.25 * x * x)) * (1 - at4(PIT, s) * nz);
}
// The shinbone's outline at each height: [z, half depth, half width, centre, squareness].
const TK = [[-1.75, .16, .18, .05, 2], [-1.1, .18, .2, .06, 2], [-0.62, .24, .3, .05, 2.2], [-0.34, .36, .54, 0, 2.6], [-0.13, .42, .64, -.02, 3], [-0.02, .43, .65, -.02, 3]];
const TL = 16, tz = j => -1.75 + 1.73 * (1 - (1 - j / TL) ** 1.7);
function tlev(z, out) { let i = 1; while (i < TK.length - 1 && z > TK[i][0]) i++; const a = TK[i - 1], b = TK[i], t = ss(0, 1, (z - a[0]) / (b[0] - a[0])); for (let m = 1; m < 5; m++) out[m] = lerp(a[m], b[m], t); return out; }
const sgp = (c, p) => Math.sign(c) * Math.abs(c) ** (2 / p);

export default {
  id: 'knee-arthritis', group: 'Bones and joints', title: 'Arthritis in the knee',
  blurb: 'Bend a knee as its cartilage wears away.',
  create(k) {
    const st = { stage: 0, s: 0, built: -1, fl: -1, phi: PHI0, posed: -1, posedS: -1, Pb: 0.53, gap: 0, xray: false, started: false, spoken: -1, stable: 0, speed: 0, held: false, bottom: 0 };
    const cutU = { value: CUT };
    const cutting = m => { m.onBeforeCompile = sh => { sh.uniforms.uCut = cutU;
      sh.vertexShader = 'varying float vCutY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutY = transformed.y;');
      sh.fragmentShader = 'uniform float uCut;\nvarying float vCutY;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vCutY < uCut) discard;'); }; return m; };
    const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }, o));
    const boneM = cutting(std(0xeadcc2, { roughness: 0.75 })), cartM = cutting(std(0xbfe0ee, { roughness: 0.3 })), menM = cutting(std(0xf1ece0, { roughness: 0.45 }));
    const capM = cutting(std(0xe59a9a, { transparent: true, opacity: 0.14, depthWrite: false })), tendM = std(0xe6dac4, { roughness: 0.5 }), spurM = std(0xe3d3b4, { roughness: 0.8 });
    // the cut bone: pale spongy bone with marrow spaces running mostly up and down, inside a thin dense rim
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const g = sc.getContext('2d'), r = rng(5); g.fillStyle = '#ead2ae'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(200,140,100,0.4)';
      for (let i = 0; i < 90; i++) { const x = r() * 128, y = r() * 128, a = 1.5 + r() * 3; for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, a * (1.6 + r()), 0, 0, 7); g.fill(); } } }
    const stex = new THREE.CanvasTexture(sc); stex.wrapS = stex.wrapT = THREE.RepeatWrapping; stex.colorSpace = THREE.SRGBColorSpace;
    const coreM = std(0xffffff, { map: stex, roughness: 0.9 }), rimM = std(0xf3ead6, { roughness: 0.8 }), cartSecM = std(0xa9cfe0, { roughness: 0.5 }), menSecM = std(0xe6dfcf, { roughness: 0.6 });
    // the x-ray look: bone pale grey, brighter at its edges where the beam crosses more of the dense outer shell
    const xrM = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main() { vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\nvec4 mv = modelViewMatrix * p; vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float b = 0.42 + 0.5 * f * f; gl_FragColor = vec4(b * 0.93, b * 0.97, b, 1.0); }' });
    const knee = k.add(new THREE.Group()); knee.position.copy(K);
    const tib = new THREE.Group(); knee.add(tib);

    // A sheet from a rule over a grid; build() moves its points without making new objects.
    function grid(nu, nv, rule, mat, parent) {
      const pos = new Float32Array((nu + 1) * (nv + 1) * 3), idx = [], v = new V3();
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + nu + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; parent.add(m);
      m.at = (i, j) => (j * (nu + 1) + i) * 3; m.pos = pos;
      m.build = () => { for (let j = 0, q = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, q += 3) { rule(i / nu, j / nv, v, i, j); pos[q] = v.x; pos[q + 1] = v.y; pos[q + 2] = v.z; } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
      return m;
    }
    // A flat face on the cut, as rows of two points.
    function face(rows, mat, parent) {
      const pos = new Float32Array(rows * 6), uv = new Float32Array(rows * 4), idx = [];
      for (let r = 0; r < rows - 1; r++) idx.push(2 * r, 2 * r + 1, 2 * r + 2, 2 * r + 1, 2 * r + 3, 2 * r + 2);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; parent.add(m);
      m.put = (r, p, x, z) => { const q = (2 * r + p) * 3; pos[q] = x; pos[q + 1] = CUT + 0.001; pos[q + 2] = z; uv[(2 * r + p) * 2] = x * 1.7; uv[(2 * r + p) * 2 + 1] = z * 1.7; };
      m.done = () => { g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.computeVertexNormals(); };
      return m;
    }

    // ---------- the thighbone: its end (a sheet around the bending axis), the shaft, the cartilage, and its cut face ----------
    const fem = grid(72, 64, (u, v, o) => { const th = -PI + 2 * PI * u, y = -W + 2 * W * v, r = rhoF(th, y, st.fl); o.set(r * Math.cos(th), y, r * Math.sin(th)); }, boneM, knee);
    const shaft = new THREE.Mesh(new THREE.LatheGeometry([[.44, .3], [.4, .45], [.3, .65], [.25, .85], [.245, 1.05], [0, 1.06]].map(p => new THREE.Vector2(p[0], p[1])), 20).rotateX(PI / 2).scale(1, 1.12, 1).translate(0.08, 0, 0), boneM); knee.add(shaft);
    const fcart = grid(50, 62, (u, v, o, i, j) => { const th = (150 + 250 * u) * D2R, y = -0.62 + 1.24 * v, rb = rhoF(th, y, st.fl), t = tF(u, y, st.s, hash(i, j)), r = rb + t - 0.006 * (1 - ss(0, 0.012, t)); o.set(r * Math.cos(th), y, r * Math.sin(th)); }, cartM, knee);
    const fsec = face(73, coreM, knee), frim = face(73, rimM, knee), fcsec = face(51, cartSecM, knee);
    // ---------- the shinbone: sides and top in one sheet, two cartilage pads, the fibula ----------
    const L5 = [0, 0, 0, 0, 0];
    const tibia = grid(48, TL + 8, (u, v, o, i, j) => {
      const a = 2 * PI * u, ca = Math.cos(a), sa = Math.sin(a), z = tz(Math.min(j, TL)), L = tlev(z, L5), p = L[4];
      let x = L[3] + L[1] * sgp(ca, p) + (ca > 0 ? 0.07 * Math.exp(-(((z + 0.45) / 0.14) ** 2)) * ca ** 4 : 0), y = L[2] * sgp(sa, p);
      if (j < TL) return o.set(x, y, z);
      const f = 1 - (j - TL) / 8; x = L[3] + (x - L[3]) * f * (j > TL ? 0.97 : 1); y *= f * (j > TL ? 0.97 : 1);
      o.set(x, y, plateau(x, y) - (j === TL ? 0.016 : 0));
    }, boneM, tib);
    const tpads = [-1, 1].map(sg => grid(40, 10, (u, v, o, i, j) => { const a = 2 * PI * u, x = 0.33 * v * Math.cos(a), y = sg * YC + 0.21 * v * Math.sin(a), t = tT(x, y, st.s, j ? hash(i % 40, j + 50) : 0); o.set(x, y, plateau(x, y) + t - 0.006 * (1 - ss(0, 0.012, t))); }, cartM, tib));
    const tsec = face(TL + 1, coreM, tib), trim = face(2 * TL + 7, rimM, tib), tcsec = face(21, cartSecM, tib);
    tibia.build();
    { const R = 0.03, xl = [], xr = [], zs = [];                 // the shinbone's cut: spongy core inside a rim, a flat top under the cartilage
      for (let j = 0; j <= TL; j++) { const z = tz(j), L = tlev(z, L5), w = L[2] > YC ? L[1] * (1 - (YC / L[2]) ** L[4]) ** (1 / L[4]) : 0; xl.push(w > 0.04 ? L[3] - w : L[3]); xr.push(w > 0.04 ? L[3] + w : L[3]); zs.push(j === TL ? 0 : z); }
      for (let j = 0; j <= TL; j++) { const wide = xr[j] - xl[j] > 2 * R, a = wide ? xl[j] + R : xl[j], b = wide ? xr[j] - R : xr[j], z = j === TL ? -R : zs[j]; tsec.put(j, 0, a, z); tsec.put(j, 1, b, z); trim.put(j, 0, xl[j], zs[j]); trim.put(j, 1, a, z);
        trim.put(2 * TL + 6 - j, 0, xr[j], zs[j]); trim.put(2 * TL + 6 - j, 1, b, z); }
      for (let q = 1; q <= 5; q++) { const x = lerp(xl[TL], xr[TL], q / 6); trim.put(TL + q, 0, x, 0); trim.put(TL + q, 1, lerp(xl[TL] + R, xr[TL] - R, q / 6), -R); }
      tsec.done(); trim.done(); }
    const fib = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.4, 10).rotateX(PI / 2).translate(-0.15, 0.47, -1.08), boneM); tib.add(fib);
    const fibHead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10).scale(1, 1, 1.25).translate(-0.22, 0.55, -0.36), boneM); tib.add(fibHead);
    // ---------- the two menisci: C-shaped wedges that fill the gap at the rim of each pad ----------
    const RI = 0.6, MA = [[130, 410], [-50, 230]];
    function menPt(sg, a, m, i, o) {                       // point m (0 to 10) round the wedge's cross-section at angle a
      const e = ss(0, 0.12, (a - MA[sg < 0 ? 0 : 1][0] * D2R) / (280 * D2R)) * ss(1, 0.88, (a - MA[sg < 0 ? 0 : 1][0] * D2R) / (280 * D2R));
      const fray = ss(1.4, 2, st.s) * 0.08 * hash(i, 7 * sg), ri = RI + fray;
      const r = m <= 4 ? ri + (1 - ri) * m / 4 : 1 - (1 - ri) * (m - 5) / 5, x = 0.34 * r * Math.cos(a), y = sg * YC + 0.22 * r * Math.sin(a);
      const bot = plateau(x, y) + Math.max(0, tT(x, y, st.s, 0)) + 0.002;
      if (m <= 4) return o.set(x, y, bot);
      const dc = Math.abs(y) - YC, rf = 0.36 - KC * Math.min(dc * dc, 0.05) + Math.max(0, tF(0.48, y, st.s, 0)), zf = st.Pb - Math.sqrt(Math.max(0, rf * rf - x * x));
      return o.set(x, y, bot + Math.max(0, Math.min(0.15 * e * (1 - 0.25 * fray / 0.08) * (r - ri) / (1 - ri), zf - bot - 0.008)));
    }
    const mens = [-1, 1].map(sg => grid(56, 10, (u, v, o, i, j) => menPt(sg, lerp(MA[sg < 0 ? 0 : 1][0], MA[sg < 0 ? 0 : 1][1], u) * D2R, j, i, o), menM, tib));
    const msec = [10, 46].map(() => face(11, menSecM, tib));
    // ---------- kneecap, tendons, the joint lining ----------
    const patG = new THREE.SphereGeometry(1, 20, 14).scale(0.13, 0.3, 0.36), pc = [], cc = new THREE.Color(0xbfe0ee), bc = new THREE.Color(0xeadcc2);
    for (let i = 0, P = patG.attributes.position; i < P.count; i++) { const t = ss(0.01, -0.04, P.getX(i)); pc.push(lerp(bc.r, cc.r, t), lerp(bc.g, cc.g, t), lerp(bc.b, cc.b, t)); }
    patG.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3));
    const patM = std(0xffffff, { vertexColors: true, roughness: 0.7 }), pat = new THREE.Mesh(patG, patM); knee.add(pat);
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).translate(0, 0.5, 0), tendons = [0.06, 0.075].map(r => { const m = new THREE.Mesh(cyl, tendM); m.r = r; knee.add(m); return m; });
    const cap = grid(32, 8, (u, v, o) => {
      const a = 2 * PI * u, ca = Math.cos(a), sa = Math.sin(a), b = (0.05 + 0.11 * st.sw) * Math.sin(PI * v);
      tpt(-0.02 + 0.52 * ca, 0.76 * sa, -0.24, o); o.x = lerp(0.06 + 0.64 * ca, o.x, v); o.y = lerp(0.76 * sa, o.y, v); o.z = lerp(0.4, o.z, v);
      const rr = Math.hypot(o.x, o.z); if (Math.abs(sa) < 0.75 && rr < 0.66) { o.x *= 0.66 / rr; o.z *= 0.66 / rr; }
      o.x += b * ca; o.y += b * sa * 1.1;
    }, capM, knee);
    // ---------- bone spurs, loose bits, the rub mark, the denser bone on the x-ray, the dark film behind ----------
    const spurG = new THREE.ConeGeometry(0.045, 0.13, 7).translate(0, 0.065, 0), M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), S4 = new V3(), P4 = new V3(), UPY = new V3(0, 1, 0);
    const spurAt = (list, parent) => { const m = new THREE.InstancedMesh(spurG, spurM, list.length); parent.add(m); m.list = list.map(([x, y, z, dx, dz]) => ({ p: new V3(x, y, z), q: new THREE.Quaternion().setFromUnitVectors(UPY, new V3(dx, 0, dz).normalize()) })); return m; };
    const fsp = [[-32, -0.3], [172, -0.3], [-32, 0.6], [172, 0.6]].map(([d, y]) => { const th = d * D2R, r = rhoF(th, y, 0) - 0.01, c = Math.cos(th), s = Math.sin(th); return [r * c, y, r * s, c + 0.2, s - 0.5]; });
    const spursF = spurAt(fsp, knee), spursT = spurAt([[0.41, -0.3, -0.03, 1, 0.5], [-0.43, -0.3, -0.03, -1, 0.5], [0.36, 0.5, -0.03, 1, 0.45], [-0.38, 0.52, -0.03, -1, 0.45]], tib);
    const LB = [[0.5, -0.2, -0.33], [0.46, 0.3, -0.36], [0.0, 0.0, -0.3]], loose = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), spurM, 3); knee.add(loose);
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24).rotateX(PI / 2).translate(0, CUT + 0.003, 0.0), new THREE.MeshBasicMaterial({ color: 0xff4d3d, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); tib.add(mark);
    const bandM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthTest: false, depthWrite: false });
    const bands = [knee, tib].map((par, n) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 8).scale(0.2, 0.13, 0.045), bandM, 2); m.renderOrder = 5; par.add(m); [-1, 1].forEach((sg, i) => { m.setMatrixAt(i, M4.makeTranslation(0, sg * YC, n ? -0.05 : -0.3)); }); return m; });
    const film = k.add(new THREE.Mesh(new THREE.PlaneGeometry(3.8, 4.2).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.92, side: THREE.DoubleSide }))); film.position.set(-0.25, 1.25, 0.55);
    const BONES = [fem, shaft, tibia, fib, fibHead, pat, spursF, spursT], NORM = BONES.map(m => m.material);
    const SOFT = [fcart, fsec, frim, fcsec, tsec, trim, tcsec, cap, ...tpads, ...mens, ...msec, ...tendons, mark, loose];

    // ---------- where things are, in the math frame ----------
    function tpt(x, y, z, o) { const c = Math.cos(st.phi), s = Math.sin(st.phi), zz = z - st.Pb; return o.set(x * c + zz * s, y, -x * s + zz * c); }   // shinbone frame to the femur's
    const toM = o => o.add(K);
    function legPoint(phi, o) { const c = Math.cos(phi), s = Math.sin(phi), zz = HAND.z - st.Pb; return o.set(K.x + HAND.x * c + zz * s, 0, K.z - HAND.x * s + zz * c); }
    // How far the shinbone sits from the axis so its cartilage just meets the thighbone's (and its bone meets the bone).
    function support(phi) {
      const sx = Math.sin(phi), cz = Math.cos(phi), th0 = Math.atan2(-cz, -sx); let bc = -9, bb = -9;
      for (let a = -14; a <= 14; a++) { const th = th0 + a * 0.03, c = Math.cos(th), s = Math.sin(th), along = -(c * sx + s * cz), xt = c * cz - s * sx;
        for (let b = -3; b <= 3; b++) { const y = -YC + b * 0.05, rb = rhoF(th, y, st.fl), rc = rb + Math.max(0, tF(uOf(th), y, st.s, 0));
          bb = Math.max(bb, rb * along + plateau(rb * xt, y)); bc = Math.max(bc, rc * along + plateau(rc * xt, y) + Math.max(0, tT(rc * xt, y, st.s, 0))); } }
      st.Pb = bc; st.gap = bc - bb;
    }
    function shape() {                                     // the stage changed: rebuild what the stage changes
      const s = st.s, fl = ss(2, 3, s); st.sw = ss(1, 2, s);
      if (fl !== st.fl) { st.fl = fl; fem.build(); for (let i = 0; i <= 72; i++) { const th = -PI + 2 * PI * i / 72, r = rhoF(th, CUT, fl), c = Math.cos(th), sn = Math.sin(th); fsec.put(i, 0, 0, 0); fsec.put(i, 1, (r - 0.03) * c, (r - 0.03) * sn); frim.put(i, 0, (r - 0.03) * c, (r - 0.03) * sn); frim.put(i, 1, r * c, r * sn); } fsec.done(); frim.done(); }
      fcart.build(); tpads.forEach(m => m.build());
      for (let i = 0; i <= 50; i++) { const p = fcart.pos, q = fcart.at(i, 12), th = (150 + 5 * i) * D2R, rb = rhoF(th, CUT, fl), r = Math.max(rb, Math.hypot(p[q], p[q + 2])); fcsec.put(i, 0, rb * Math.cos(th), rb * Math.sin(th)); fcsec.put(i, 1, r * Math.cos(th), r * Math.sin(th)); }
      fcsec.done();
      for (let i = 0; i <= 20; i++) { const p = tpads[0].pos, q = i <= 10 ? tpads[0].at(20, 10 - i) : tpads[0].at(0, i - 10), x = p[q]; tcsec.put(i, 0, x, plateau(x, CUT)); tcsec.put(i, 1, x, Math.max(plateau(x, CUT), p[q + 2])); }
      tcsec.done();
      const sp = ss(1.5, 2, s) * 0.6 + ss(2.5, 3, s) * 0.45;
      [spursF, spursT].forEach(m => { m.list.forEach((e, i) => m.setMatrixAt(i, M4.compose(e.p, e.q, S4.setScalar(Math.max(sp, 1e-4) * (i % 2 ? 0.8 : 1))))); m.instanceMatrix.needsUpdate = true; m.visible = sp > 0.01; m.size = sp; });
      cartM.color.setHex(0xbfe0ee).lerp(bc.setHex(0xb7cfd2), ss(0.3, 1, s)).lerp(cc.setHex(0x9fb8b0), ss(1.2, 2.2, s)); cartSecM.color.copy(cartM.color).multiplyScalar(0.88);
      menM.color.setHex(0xf1ece0).lerp(bc.setHex(0xd6c7a0), ss(1.4, 2, s)); menSecM.color.copy(menM.color).multiplyScalar(0.94);
      capM.color.setHex(0xe59a9a).lerp(bc.setHex(0xd8483f), st.sw); capM.opacity = 0.14 + 0.12 * st.sw;
      st.built = s; st.posed = -1;
    }
    function pose() {                                      // the knee bent or the stage changed: move the shin and what hangs on it
      support(st.phi); tib.rotation.y = st.phi; tpt(0, 0, 0, tib.position);
      mens.forEach(m => m.build());
      [10, 46].forEach((i, n) => { const a = (130 + 5 * i) * D2R; let cx = 0, cz = 0; for (let m = 0; m <= 10; m++) { menPt(-1, a, m, i, P4); MW[2 * m] = P4.x; MW[2 * m + 1] = P4.z; if (m < 10) { cx += P4.x / 10; cz += P4.z / 10; } }
        for (let m = 0; m <= 10; m++) { msec[n].put(m, 0, cx, cz); msec[n].put(m, 1, MW[2 * m], MW[2 * m + 1]); } msec[n].done(); });
      const thp = (25 - 0.55 * st.phi / D2R) * D2R, rp = Rth(thp) - 0.07 + T0 + 0.11;
      pat.position.set(rp * Math.cos(thp), 0, rp * Math.sin(thp)); pat.rotation.y = -thp;
      const up = S4.set(-Math.sin(thp), 0, Math.cos(thp));
      span(tendons[0], P4.copy(pat.position).addScaledVector(up, -0.3), tpt(0.44, 0, -0.42, M4v)); span(tendons[1], P4.copy(pat.position).addScaledVector(up, 0.3), M4v.set(0.3, 0, 0.95));
      cap.build(); st.posed = st.phi; st.posedS = st.s;
    }
    const M4v = new V3(), D4 = new V3(), MW = new Float32Array(22);
    function span(m, a, b) { D4.copy(b).sub(a); const L = D4.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(UPY, D4.divideScalar(L)); m.scale.set(m.r, L, m.r * 0.7); }

    // ---------- labels with leader lines ----------
    const lines = k.dyn(40, 0xdfe6ee, 0.75);
    function tag(side, x, y, z, text, hot, ...pts) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = k.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false })));
      sp.center.set(side > 0 ? 0 : 1, 0.5); sp.renderOrder = 30; sp.position.set(x, y, z); sp.scale.set(1.12, 0.21, 1);
      return { sp, text, hot, pts, now: null, shown: false, side, draw(t, h) { const key = t + h; if (key === this.now) return; this.now = key; this.shown = !!t; g.clearRect(0, 0, 1024, 192); tex.needsUpdate = true; if (!t) return;
        g.font = '600 58px ' + SANS; g.textAlign = side > 0 ? 'left' : 'right'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = 'rgba(8,10,14,0.9)'; g.fillStyle = h ? '#ffbe6e' : '#f2f4f7';
        const ls = t.split('\n'), X = side > 0 ? 12 : 1012; ls.forEach((l, i) => { const Y = 96 + (i - (ls.length - 1) / 2) * 66 + 20; g.strokeText(l, X, Y); g.fillText(l, X, Y); }); tex.needsUpdate = true; } };
    }
    const s4 = () => st.stage === 3;
    const TAGS = [
      tag(1, 0.9, -0.8, 2.05, () => st.xray ? 'Thighbone' : 'Thighbone (femur)', () => false, o => toM(o.set(0.32, -0.2, 0.8))),
      tag(1, 0.98, -0.8, 1.72, () => 'Kneecap (patella)', () => false, o => toM(o.copy(pat.position).add(S4.set(0.1, -0.22, 0.05)))),
      tag(1, 0.98, -0.8, 1.4, () => st.xray ? '' : st.sw > 0.5 ? 'Swollen, inflamed joint lining' : 'Joint lining', () => st.sw > 0.5, o => { const q = cap.at(30, 4); return toM(o.set(cap.pos[q], cap.pos[q + 1], cap.pos[q + 2])); }),
      tag(1, 0.98, -0.8, 1.08, () => st.xray ? SPACE[st.stage] : CART[st.stage], () => st.stage > 0,
        o => { if (st.xray) { const rb = rhoF(-PI / 2, CUT, st.fl); return toM(tpt(0.16, CUT, (st.Pb - Math.sqrt(rb * rb - 0.0256) - 0.006) / 2, o)); } if (s4()) return toM(tpt(0, CUT, 0, o));
          const th = -62 * D2R, rb = rhoF(th, CUT, st.fl), r = rb + 0.5 * tF(uOf(th), CUT, st.s, 0); return toM(o.set(r * Math.cos(th), CUT, r * Math.sin(th))); },
        o => st.xray || s4() ? null : toM(tpt(0.2, CUT, plateau(0.2, CUT) + 0.5 * tT(0.2, CUT, st.s, 0), o))),
      tag(1, 0.98, -0.8, 0.76, () => st.xray ? '' : st.s > 1.5 ? 'Damaged meniscus' : 'Meniscus (cushion)', () => st.s > 1.5, o => toM(tpt(0.27, CUT, plateau(0.27, CUT) + 0.035, o))),
      tag(1, 0.98, -0.8, 0.44, () => st.s > 1.5 ? 'Bone spurs' : '', () => true, o => toM(tpt(0.46, -0.3, 0.0, o)), o => toM(o.set(fsp[0][0] + 0.06, -0.3, fsp[0][2] - 0.03))),
      tag(1, 0.98, -0.8, 0.12, () => s4() && !st.xray ? 'Bone rubs on bone' : '', () => true, o => toM(tpt(-0.02, CUT, 0, o))),
      tag(1, 0.9, -0.8, -0.4, () => st.xray ? 'Shinbone' : 'Shinbone (tibia)', () => false, o => toM(tpt(0.22, -0.15, -0.95, o))),
      tag(-1, -0.75, -0.8, 1.98, () => !s4() ? '' : st.xray ? 'Changes in the bone' : 'Bone end changes shape', () => true,
        o => toM(o.set(-0.04, CUT, -rhoF(-PI / 2, CUT, st.fl) + (st.xray ? 0.04 : 0.01))), o => st.xray ? toM(tpt(-0.06, CUT, -0.04, o)) : null),
      tag(1, 0.98, -0.8, -0.14, () => s4() && !st.xray ? 'Loose bit' : '', () => true, o => toM(o.set(LB[0][0], LB[0][1] - 0.03, LB[0][2]))),
    ];
    const stageTag = tag(1, -1.3, -0.9, -1.78, () => 'Stage ' + (st.stage + 1) + ': ' + STAGES[st.stage].name, () => false);
    // ---------- the stage rail and the shin handle ----------
    const hs = k.handle(legPoint(PHI0, new V3()), C.yellow, { radius: 0.17, constrain: v => { let f = Math.atan2(-(v.x - K.x), -(v.z - K.z)); f = f < -125 * D2R ? PHIMAX : Math.min(PHIMAX, Math.max(0, f)); st.phi = f; return legPoint(f, v); } });
    const rail = k.rail(new V3(-1.3, -0.9, -1.45), new V3(1.3, -0.9, -1.45)), stops = [0, 1, 2, 3].map(n => rail.at(n / 3));
    stops.forEach((p, n) => { k.ball(0x9aa3b2, 0.045).position.copy(p); k.label(String(n + 1), '#e8eaee', { upright: true, size: 0.5, px: 70 }).position.set(p.x, p.y, p.z + 0.22); });
    const hr = k.handle(stops[0], C.blue, { radius: 0.14, constrain: rail.constrain, onRelease: h => h.p.copy(stops[Math.round(rail.t(h.p) * 3)]) });

    let grind = null;
    const grindMaker = (c, out) => {                       // a soft gritty rasp: sparse crackles over a low noise, played while the knee moves
      const r = rng(11), buf = c.createBuffer(1, c.sampleRate, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (r() < 0.006 ? r() * 2 - 1 : 0) + (r() * 2 - 1) * 0.07;
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = 0.7;
      src.connect(f); f.connect(out); src.start(); return { stop() { src.stop(); } };
    };
    function setView(x) { st.xray = x; cutU.value = x ? -99 : CUT; BONES.forEach((m, i) => { m.material = x ? xrM : NORM[i]; }); SOFT.forEach(m => { m.visible = !x; }); film.visible = x; k.dirty(); }
    function panelText() { return { head: 'Stage ' + (st.stage + 1) + ' of ' + STAGES.length + ': ' + STAGES[st.stage].name, steps: STAGES[st.stage].steps, extra: st.xray ? XRAY_LINE : st.held ? WALK_LINE[st.stage === 3 ? 1 : 0] : '' }; }
    const T1 = new V3(), T2 = new V3();
    shape(); pose(); setView(false);

    return {
      hint: 'Take the yellow ball at the shin to bend the knee. Slide the blue ball to move through the four stages.',
      buttons: [
        { label: () => 'Hear it again', act: () => { st.started = true; st.spoken = st.stage; say(clip('s' + (st.stage + 1))); } },
        { label: () => st.xray ? 'Cut open' : 'As on an x-ray', act: () => { st.started = true; setView(!st.xray); if (st.xray) say(clip('x1')); } },
      ],
      st, panelText,
      update(dt, t) {
        const n = Math.round(rail.t(hr.p) * 3);
        if (n !== st.stage) { st.stage = n; st.stable = 0; k.dirty(); }
        st.stable += dt;
        if (st.s !== st.stage) { st.s = st.s < st.stage ? Math.min(st.stage, st.s + dt * 2.5) : Math.max(st.stage, st.s - dt * 2.5); }
        if (st.s !== st.built) shape();
        const prev = st.posed;
        if (st.phi !== st.posed || st.s !== st.posedS) pose();
        st.speed = lerp(st.speed, dt > 0 ? Math.abs(st.phi - (prev < 0 ? st.phi : prev)) / dt : 0, 0.2);
        if (!hs.held) legPoint(st.phi, hs.p);
        if (hs.held !== st.held) { st.held = hs.held; k.dirty(); }
        // the voice: the first press starts it, then each stage asks for its own clip once it has settled
        if (hs.held || hr.held) st.started = true;
        if (st.started && st.spoken !== st.stage && (st.stable > 0.5 || !hr.held)) { st.spoken = st.stage; say(clip('s' + (st.stage + 1))); }
        const want = st.started && st.stage === 3 && st.s > 2.9 && !st.xray;
        if (want && !grind) grind = cue('grind', grindMaker, { at: mark, gain: 0 });
        if (!want && grind) { grind.stop(); grind = null; }
        st.grind = grind ? Math.min(0.3, st.speed * 0.35) : 0; if (grind) grind.gain = st.grind;
        // bone on bone: spurs and loose bits drift, the rub mark glows brighter while the knee moves
        loose.visible = st.s > 2.5 && !st.xray; mark.visible = st.s > 2.9 && !st.xray; bands.forEach(b => { b.visible = st.xray && st.s > 2.5; });
        if (loose.visible) { LB.forEach((p, i) => loose.setMatrixAt(i, M4.makeRotationY(t * 0.4 + i).setPosition(p[0] + 0.02 * Math.sin(t * 0.7 + i * 2), p[1] + 0.02 * Math.cos(t * 0.5 + i), p[2] + 0.015 * Math.sin(t * 0.9 + i)))); loose.instanceMatrix.needsUpdate = true; }
        mark.material.opacity = 0.55 + 0.45 * Math.min(1, st.speed * 1.5);
        let n2 = 0;
        for (const g of TAGS) { g.draw(g.text(), g.hot()); for (const f of g.pts) { const p = g.shown ? f(T1) : null; if (p) { lines.put(n2++, p); lines.put(n2++, T2.copy(g.sp.position).add(S4.set(g.side * -0.03, 0, 0))); } } }
        lines.flush(n2); stageTag.draw(stageTag.text(), false);
        tick();
      },
      draw(x) {
        const P = panelText(); let y = 132;
        x.textAlign = 'left'; x.font = '600 32px ' + SANS; x.fillStyle = css(C.yellow); y = wrapText(x, P.head, 44, y, 680, 40) + 4;
        x.font = '26px ' + SANS; x.fillStyle = '#d5dae2';
        P.steps.forEach((s, i) => { x.fillText((i + 1) + '.', 44, y); y = wrapText(x, s, 80, y, 640, 33) + 5; });
        if (P.extra) { x.fillStyle = css(st.xray ? C.blue : C.teal); y = wrapText(x, P.extra, 44, y + 8, 680, 33); }
        st.bottom = y;
        x.font = '21px ' + SANS; x.fillStyle = '#8d95a3'; x.fillText('Enlarged, not to scale. Not every knee goes through every step.', 44, 590); x.fillText('Educational use only. Not medical advice.', 44, 616);
      },
      reset() { hr.p.copy(stops[0]); st.stage = 0; st.s = 0; st.phi = PHI0; st.spoken = -1; st.stable = 0; if (grind) { grind.stop(); grind = null; } setView(false); shape(); pose(); legPoint(PHI0, hs.p); k.dirty(); },
      test(T) {
        const o = {}, log = window.__sound.log, said = from => log.slice(from).filter(e => e.kind === 'say').map(e => e.id), id = n => 'knee-arthritis/s' + n + '.mp3';
        const thick = () => { const a = fcart.at(24, 12), b = fem.at(18, 13); return Math.hypot(fcart.pos[a], fcart.pos[a + 2]) - Math.hypot(fem.pos[b], fem.pos[b + 2]); };
        const pits = () => { let c = 0; for (let i = 12; i <= 36; i++) { const q = fcart.at(i, 12), th = (150 + 5 * i) * D2R; if (Math.hypot(fcart.pos[q], fcart.pos[q + 2]) - rhoF(th, CUT, st.fl) < 0.9 * tF(i / 50, CUT, st.s, 0)) c++; } return c; };
        const boneGap = () => { const u = T1.set(Math.sin(st.phi), 0, Math.cos(st.phi)); let m = -9; for (let i = 0; i <= 72; i++) { const q = fem.at(i, 13); m = Math.max(m, -(fem.pos[q] * u.x + fem.pos[q + 2] * u.z)); } return tib.position.length() - m; };
        const lining = () => cap.pos[cap.at(0, 4)];
        T.step(2); const at0 = said(0);
        o.starts_at_stage_one = st.stage === 0 && st.s === 0 && !st.xray && T.near(st.phi, PHI0) && hr.p.distanceTo(stops[0]) < 1e-6;
        const m = [], drawC = document.createElement('canvas').getContext('2d'); let fits = true, clips = true, panel = true, labels = true;
        for (let n = 0; n < 4; n++) {
          const from = log.length; T.dragTo(hr, stops[n]); T.step(26);
          m.push({ stage: st.stage, s: st.s, gap: boneGap(), thick: thick(), pits: pits(), spur: spursT.visible ? spursT.size : 0, loose: loose.visible, lining: lining(), cart: TAGS[3].now });
          if (n > 0) clips = clips && said(from).includes(id(n + 1)) && said(from).every(c => c === id(n + 1));
          const P = panelText(); panel = panel && P.head.endsWith(STAGES[n].name) && P.steps[0] === STAGES[n].steps[0] && P.head.startsWith('Stage ' + (n + 1));
          labels = labels && m[n].cart === CART[n] + String(n > 0);
          st.held = true; this.draw(drawC); fits = fits && st.bottom < 570; st.held = false;
        }
        o.first_clip_on_first_grab = at0.includes(id(1));
        o.rail_reaches_every_stage = m.every((e, n) => e.stage === n && e.s === n);
        o.each_stage_asks_its_own_clip = clips;
        o.panel_matches_stage = panel; o.panel_text_fits = fits; o.cartilage_label_follows_stage = labels;
        o.rough_but_same_space = m[0].pits === 0 && m[1].pits >= 6 && T.near(m[1].gap, m[0].gap, 1e-6) && m[1].thick <= m[0].thick + 1e-9 && m[1].thick > 0.5 * m[0].thick && m[0].thick > 0.07;
        o.thin_and_narrower = m[2].thick < 0.6 * m[0].thick && m[2].thick > 0.015 && m[2].gap < m[0].gap - 0.06;
        o.bone_on_bone = m[3].thick < 0.001 && Math.abs(m[3].gap) < 0.01 && m[0].gap > 0.15;
        o.spurs_grow = m[0].spur === 0 && m[1].spur === 0 && m[2].spur > 0.4 && m[3].spur > m[2].spur;
        o.lining_swells_and_bits_float = m[2].lining > m[0].lining + 0.05 && !m[2].loose && m[3].loose && !m[1].loose;
        // bend the knee at stage 4: the shin turns, the bones still meet, the grinding cue is asked for
        T.dragTo(hs, T2.set(K.x - 3, 0, K.z), false); T.step(); const bentGap = boneGap(), gain = st.grind; T.release(); T.step();
        o.bend_to_ninety = T.near(st.phi, PI / 2, 0.02) && T.near(tib.rotation.y, st.phi, 1e-9) && T.near(hs.p.distanceTo(K), legPoint(st.phi, T1).distanceTo(K), 1e-6);
        o.bent_bones_still_meet = Math.abs(bentGap) < 0.01 && mark.visible && log.some(e => e.kind === 'cue' && e.id === 'grind') && grind !== null && gain > 0.1;
        T.dragTo(hs, T2.set(K.x + 2, 0, K.z + 0.2)); T.step(); const lo = st.phi; T.dragTo(hs, T2.set(K.x - 1, 0, K.z + 3)); T.step();
        o.bend_stops_at_ends = lo === 0 && st.phi === PHIMAX;
        // back to stage 1, bent: the cartilage still keeps the bones apart by the same space
        T.dragTo(hr, stops[0]); T.dragTo(hs, T2.set(K.x - 3, 0, K.z)); T.step(76);
        o.healthy_bent_same_space = T.near(boneGap(), m[0].gap, 0.006) && st.s === 0;
        const f2 = log.length; T.press(0); o.hear_it_again = said(f2).length === 1 && said(f2)[0] === id(1);
        const f3 = log.length; T.press(1); const xr = st.xray && fem.material === xrM && !fcart.visible && film.visible && panelText().extra === XRAY_LINE && said(f3)[0] === 'knee-arthritis/x1.mp3' && TAGS[3].now === SPACE[0] + 'false';
        T.press(1); o.xray_view_and_back = xr && !st.xray && fem.material === boneM && fcart.visible && !film.visible;
        T.dragTo(hr, stops[2]); T.step(26); this.reset(); T.step();
        o.reset_to_stage_one = st.stage === 0 && grind === null && st.s === 0 && T.near(st.phi, PHI0) && hr.p.distanceTo(stops[0]) < 1e-6 && T.near(thick(), m[0].thick, 1e-9);
        return o;
      },
    };
  },
};
