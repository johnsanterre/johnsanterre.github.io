// Scans compared: one knee, held in the hands, pictured five ways (Drawing, X-ray, CT, MRI, Ultrasound). The knee is one
// solid model: the flat page's outlines given a width from side to side, so every point has a tissue. The bones and skin
// are drawn from it, and every picture is worked out from it: the X-ray adds up what each ray crosses, the CT and the MRI
// read a slice, the ultrasound follows sound in from the probe. Names and sentences follow patient-ed/scans-compared/.
import { THREE, C, css, rng, wrapText, SANS } from '../kit.js';
import { say, tick } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI, abs = Math.abs;
const clip = n => new URL('../audio/scans-compared/s' + (n + 1) + '.mp3', import.meta.url);

export const STAGES = [
  { short: 'Drawing', name: 'The knee, cut down the middle', with: 'A drawing', ion: 'the key to the four scans', hint: 'Slide the yellow ball to a scan. Slide the pink ball to move the cut through the knee.', steps: [
    'This is one knee cut from front to back down the middle, seen from the side: the thigh bone (femur) above, the shinbone (tibia) below and the kneecap (patella) in front.',
    'The knee joint is made of bone, cartilage, ligaments and fluid. Muscles and tendons move it.',
    'Cartilage covers the ends of the bones where they meet, so they glide over each other. Ligaments join bone to bone and hold the joint steady; the ACL is one inside the knee.',
    'Tendons join muscle to bone. The four scans show this same slice as each scan would picture it.'] },
  { short: 'X-ray', name: 'X-ray: one shadow of the whole knee', with: 'X-rays', ion: 'yes', hint: 'Watch the rays cross the knee to the detector. Slide the yellow ball to another scan.', steps: [
    'X-rays are like light but carry more energy, so they pass through the body to a detector on the other side.',
    'Bone absorbs the most and looks white; fat and other soft tissues absorb less and look gray; air absorbs the least and looks black.',
    'The picture is the shadow of everything the rays crossed, so parts lying side by side in the knee land on top of each other.',
    'It shows bone well and is often used to check for broken bones. Cartilage, ligaments and tendons blend into the same gray; ligaments and tendons show much more clearly on MRI.'] },
  { short: 'CT', name: 'CT: X-rays from many angles, built into slices', with: 'X-rays and a computer', ion: 'yes', hint: 'Slide the pink ball to move the ring up and down the leg. Slide the yellow ball to another scan.', steps: [
    'A CT scanner is an X-ray machine whose X-ray source turns around the body, with detectors opposite it.',
    'A computer combines the many views into cross-sections, like slices of the body, and can stack the slices into a 3D view.',
    'A slice has no overlapping tissue, so CT gives more detail than a plain X-ray.',
    'Bone shows clearly, which makes CT useful for complex fractures. Soft tissues can be faint or hard to see, which is why a contrast agent is sometimes used.'] },
  { short: 'MRI', name: 'MRI: a magnet and radio waves read the water and fat in tissue', with: 'a strong magnet and radio waves', ion: 'no', hint: 'Slide the pink ball to look at another depth of the knee. Slide the yellow ball to another scan.', steps: [
    'An MRI uses a strong magnet, radio waves and a computer. It uses no X-rays.',
    'The magnet lines up protons in the water of the body’s tissues. A pulse of radio waves knocks them out of line.',
    'When the pulse stops, the protons swing back and give off energy that the scanner picks up. Most of the signal comes from water and fat.',
    'Tissues differ in how fast their protons swing back, so each tissue looks different. Muscles, ligaments and tendons show much more clearly than on X-ray or CT, which is why MRI is often used for knee injuries.'] },
  { short: 'Ultrasound', name: 'Ultrasound: echoes of sound', with: 'sound waves', ion: 'no', hint: 'Slide the pink ball to move the probe along the front of the knee, and watch the picture follow.', steps: [
    'A probe on the skin sends sound waves too high to hear into the body. A gel keeps air out from between the probe and the skin.',
    'The sound bounces back from the boundaries between tissues, such as between fluid and soft tissue, or between tissue and bone.',
    'The scanner times each echo to work out how deep its boundary is, and builds the picture live, in real time.',
    'Sound moves easily through soft tissue, so it shows soft tissues well. It is not good for imaging bone or anything holding air, and it sees only what lies in the path of its beam.'] },
];
const NS = 5, CENTRE = [0.1, 0.3, 0.5, 0.7, 0.9], stageOf = t => Math.max(0, Math.min(NS - 1, Math.floor(t * NS)));

// ---- the knee as a solid. u runs from the back of the knee to the front, v down the leg, w from the near side to the far side. ----
// About 24 units to the centimetre. The outlines (u, v) are the flat page's own; the widths (w) are general anatomy.
const AIR = 0, SKIN = 1, FAT = 2, MUS = 3, VES = 4, FLU = 5, LIG = 6, CAR = 7, COR = 8, CAN = 9, TEN = 10;
const seg = p => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], e = p[Math.min(i + 2, p.length - 1)];
  for (let s = 0; s < 4; s++) { const t = s / 4, q = 1 - t; o.push([0, 1].map(k => q * q * q * b[k] + 3 * q * q * t * (b[k] + (c[k] - a[k]) / 6) + 3 * q * t * t * (c[k] - (e[k] - b[k]) / 6) + t * t * t * c[k])); } } o.push(p[p.length - 1]); return o; };
const shape = (...parts) => parts.flatMap(p => p.length > 1 ? seg(p) : p), blob = p => seg([p[p.length - 1], ...p, p[0], p[1]]).slice(4, -4);
const offset = (pts, d) => pts.map((q, i) => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [q[0] + d * dy / L, q[1] - d * dx / L]; });
const band = (p, d) => shape(p, offset(p, d).reverse()), tube = (p, w) => shape(offset(p, w / 2), offset(p, -w / 2).reverse());
const POST = seg([[150, -12], [152, 60], [158, 150], [168, 240], [178, 312], [184, 360], [178, 410], [162, 462], [144, 522], [139, 585], [146, 650], [158, 732]]);
const ANT = seg([[430, -12], [432, 60], [437, 140], [446, 205], [457, 252], [464, 292], [461, 333], [447, 372], [440, 410], [444, 444], [446, 474], [428, 505], [419, 560], [414, 640], [412, 732]]);
const QUAD = shape([[340, -12], [343, 80], [347, 150], [354, 184], [366, 196]], [[398, 196], [408, 162], [417, 100], [420, -12]]);
const QTEN = shape([[358, 168], [364, 200], [370, 228], [380, 252]], [[400, 254], [401, 226], [403, 196], [410, 160]]);
const PTEN = shape([[386, 352], [394, 392], [400, 432], [402, 474]], [[418, 472], [416, 432], [412, 392], [405, 350]]);
const HAM = shape([[178, -12], [181, 80], [189, 170], [200, 240], [214, 290]], [[230, 282], [236, 228], [240, 160], [242, 80], [242, -12]]);
const GASTRO = shape([[214, 344], [196, 394], [176, 452], [161, 520], [157, 590], [163, 660], [172, 732]], [[234, 732], [234, 640], [230, 560], [232, 482], [238, 424], [234, 364]]);
const SOLEUS = shape([[240, 424], [236, 482], [234, 560], [238, 640], [240, 732]], [[266, 732], [262, 640], [258, 560], [248, 496], [234, 458], [224, 440]]);
const POUCH = shape([[346, 160], [350, 200], [355, 232], [360, 252]], [[368, 246], [363, 212], [357, 180], [351, 158]]);
const FEMUR = shape([[340, -40], [341, 80], [344, 160], [350, 220], [356, 262], [358, 298], [354, 326], [345, 344], [336, 350]], [[336, 350], [310, 334], [284, 318], [258, 302]], [[258, 302], [250, 288], [250, 262], [256, 220], [262, 160], [266, 80], [266, -40]]);
const FEMUR_IN = shape([[324, -40], [325, 80], [330, 150], [340, 214], [347, 260], [349, 296], [345, 321], [336, 336], [330, 339]], [[330, 339], [308, 325], [283, 310], [263, 298]], [[263, 298], [257, 286], [257, 262], [263, 222], [276, 170], [282, 100], [282, -40]]);
const PATELLA = blob([[381, 248], [398, 252], [412, 272], [416, 300], [414, 326], [405, 346], [392, 358], [378, 352], [368, 330], [365, 300], [368, 272]]);
const TIBIA = shape([[206, 410], [222, 401], [250, 399], [272, 397], [283, 384], [291, 394], [300, 386], [310, 396], [330, 399], [350, 402], [362, 412], [372, 432], [390, 458], [404, 476], [402, 498], [384, 528], [356, 580], [340, 650], [334, 760]], [[272, 760], [267, 640], [262, 560], [252, 492], [234, 452], [214, 428], [206, 410]]);
const TIBIA_IN = shape([[214, 412], [226, 406], [250, 405], [272, 403], [283, 392], [291, 400], [300, 393], [310, 402], [330, 405], [348, 408], [356, 416], [364, 434], [380, 458], [392, 476], [390, 496], [372, 526], [346, 578], [326, 650], [318, 760]], [[288, 760], [284, 640], [278, 560], [264, 492], [242, 456], [222, 434]]);
const FEM_CART = band([[351, 232], [357, 265], [359, 298], [355, 326], [346, 344], [336, 350]], 7), PAT_CART = band([[372, 262], [366, 288], [365, 318], [373, 346]], -7);
const CONDYLE = blob([[356, 262], [358, 298], [354, 326], [342, 352], [322, 374], [294, 386], [264, 386], [238, 376], [218, 356], [209, 330], [212, 304], [226, 282], [246, 264], [300, 250]]);
const ACL_PTS = [[262, 308], [282, 338], [302, 368], [318, 394]], PCL_PTS = [[330, 344], [304, 360], [272, 380], [244, 400], [226, 418]];
const ART = [[256, -6], [256, 120], [254, 200], [249, 262], [240, 318], [228, 372], [216, 420], [208, 460]], VEIN = ART.map(p => [p[0] - 8, p[1]]);
const FIBULA = [[232, 446], [234, 480], [238, 560], [241, 640], [244, 760]];
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const lv = (L, v) => { if (typeof L === 'number') return L; if (v <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (v <= L[i][0]) { const a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); } return L[L.length - 1][1]; };
const edgeAt = (L, v) => { let i = 1; while (i < L.length - 1 && v > L[i][1]) i++; const a = L[i - 1], b = L[i]; return a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]); };
const WID = [[-12, 140], [100, 138], [200, 134], [300, 132], [400, 124], [470, 116], [560, 118], [640, 114], [732, 104]], PS = 2.3;
const U0 = 110, V0 = -6, Q = 2, NU = 196, NV = 366, NP = NU * NV, UE = U0 + NU * Q, VE = V0 + NV * Q;
// signed distance to an outline, positive inside
function inside(poly, u, v) { let d = 1e9, c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i], ex = b[0] - a[0], ey = b[1] - a[1], px = u - a[0], py = v - a[1], t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey || 1))), x = px - t * ex, y = py - t * ey; d = Math.min(d, x * x + y * y); if ((a[1] > v) !== (b[1] > v) && u < ex * (v - a[1]) / ey + a[0]) c = !c; } return (c ? 1 : -1) * Math.sqrt(d); }
// one part: an outline, a half width H (a number or a list down the leg), an edge rounded over R units, and the side it sits on
const part = (t, poly, H, R, o = {}) => Object.assign({ t, poly, H, R, w0: 0, p: 2.2, g: 0, lo: -1e9 }, o);
const two = (t, poly, H, R, o) => [-56, 56].map(w0 => part(t, poly, H, R, Object.assign({}, o, { w0: w0 * (o.far || 1) })));
const HF = [[-12, 37], [120, 40], [180, 52], [230, 80], [270, 96], [350, 90]], HT = [[380, 20], [397, 22], [402, 96], [440, 94], [480, 74], [530, 52], [600, 40], [732, 36]];
const RT = [[430, 10], [560, 33]], fib = tube(FIBULA, 22), acl = tube(ACL_PTS, 14), pcl = tube(PCL_PTS, 16);
const PARTS = [      // first match wins
  part(CAN, FEMUR_IN, HF.map(([v, h]) => [v, h - (v < 150 ? 15 : 5)]), 24), ...two(CAN, CONDYLE, 41, 40, { g: -4 }), part(CAN, TIBIA_IN, HT.map(([v, h]) => [v, h - (v > 520 ? 14 : 5)]), RT.map(([v, r]) => [v, r * 0.75]), { p: 3 }), part(CAN, PATELLA, 47, 20, { g: -4 }), part(CAN, fib, 7, 7, { w0: 78, g: -4 }),
  part(COR, FEMUR, HF, 37), ...two(COR, CONDYLE, 45, 44, {}), part(COR, TIBIA, HT, RT, { p: 3 }), part(COR, PATELLA, 51, 24), part(COR, fib, 11, 11, { w0: 78 }),
  ...two(CAR, CONDYLE, 44, 40, { g: 7, lo: 285 }), part(CAR, FEM_CART, 82, 4), part(CAR, PAT_CART, 42, 4), ...two(CAR, rect(216, 393, 350, 403), 38, 5, {}),
  ...two(LIG, [[212, 398], [212, 372], [226, 382], [256, 396]], 44, 4, {}), ...two(LIG, [[356, 398], [356, 374], [342, 382], [310, 396]], 44, 4, {}), ...two(LIG, rect(218, 376, 350, 398), 9, 6, { far: 1.66 }), part(LIG, acl, 13, 7), part(LIG, pcl, 14, 8),
  part(TEN, QTEN, 42, 8), part(TEN, PTEN, 30, 8), part(FLU, POUCH, 46, 6), part(VES, tube(ART, 8), 5, 4), part(VES, tube(VEIN, 10), 6, 5),
  part(MUS, QUAD, 70, 30), part(MUS, HAM, 60, 24), part(MUS, GASTRO, 84, 34), part(MUS, SOLEUS, 74, 12)];
function measure(P) {                                       // the part's half width at each point of the plate
  const us = P.poly.map(q => q[0]), vs = P.poly.map(q => q[1]), g = Math.max(0, P.g) + 2;
  P.i0 = Math.max(0, Math.floor((Math.min(...us) - g - U0) / Q)); P.i1 = Math.min(NU, Math.ceil((Math.max(...us) + g - U0) / Q)); P.j0 = Math.max(0, Math.floor((Math.max(P.lo, Math.min(...vs) - g) - V0) / Q)); P.j1 = Math.min(NV, Math.ceil((Math.max(...vs) + g - V0) / Q)); P.n = P.i1 - P.i0;
  P.h = new Float32Array(P.n * (P.j1 - P.j0));
  for (let j = P.j0, n = 0; j < P.j1; j++) { const v = V0 + j * Q, H = lv(P.H, v), R = lv(P.R, v); for (let i = P.i0; i < P.i1; i++, n++) { const d = P.g + inside(P.poly, U0 + i * Q, v); P.h[n] = d <= 0 ? 0 : H * Math.pow(1 - Math.pow(Math.max(0, 1 - d / R), P.p), 1 / P.p); } }
}
const halfSpan = (a, W, w) => abs(w) >= W ? 0 : a * Math.pow(1 - Math.pow(abs(w) / W, PS), 1 / PS);
function soft(u, v, w, f) {                                 // what lies between the skin and the named parts: fat, or muscle away from the middle
  if (!f || abs(w) < 34) return FAT;
  if (v < 300) return u > 296 ? (v < 214 ? MUS : FAT) : u < 284 && v < 296 ? MUS : FAT;
  return v > 440 && (u < 262 || (w > 34 && u > 270 && v > 470)) ? MUS : FAT;
}
function baseAt(u, v, w) { const A = edgeAt(ANT, v), B = edgeAt(POST, v), c = (A + B) / 2, a = (A - B) / 2, W = lv(WID, v), d = abs(u - c); if (d > halfSpan(a, W, w)) return AIR; if (d > halfSpan(a - 5, W - 5, w)) return SKIN; return soft(u, v, w, d < halfSpan(a - 17, W - 17, w)); }
export function tissue(u, v, w) {
  const b = baseAt(u, v, w); if (b === AIR) return AIR;
  const i = Math.round((u - U0) / Q), j = Math.round((v - V0) / Q);
  for (const P of PARTS) if (i >= P.i0 && i < P.i1 && j >= P.j0 && j < P.j1 && abs(w - P.w0) < P.h[(j - P.j0) * P.n + i - P.i0]) return P.t;
  return b;
}
export function slice(w, out) {                             // the tissue at every point of a cut at depth w
  for (let j = 0, n = 0; j < NV; j++) { const v = V0 + j * Q, A = edgeAt(ANT, v), B = edgeAt(POST, v), c = (A + B) / 2, a = (A - B) / 2, W = lv(WID, v), s0 = halfSpan(a, W, w), s1 = halfSpan(a - 5, W - 5, w), s2 = halfSpan(a - 17, W - 17, w);
    for (let i = 0; i < NU; i++, n++) { const u = U0 + i * Q, d = abs(u - c); out[n] = d >= s0 ? AIR : d > s1 ? SKIN : soft(u, v, w, d < s2); } }
  for (let q = PARTS.length - 1; q >= 0; q--) { const P = PARTS[q]; if (abs(w - P.w0) > 100) continue; for (let j = P.j0, n = 0; j < P.j1; j++) for (let i = P.i0, m = j * NU + i; i < P.i1; i++, m++, n++) if (abs(w - P.w0) < P.h[n] && out[m] !== AIR) out[m] = P.t; }
  return out;
}
// ---- the pictures. Each row: a tissue's colour, then how strongly bone lattice, muscle fibres and grain show in it. ----
const gray = (v, l = 0, f = 0) => [v * 255, v * 255, v * 255, l * 255, f * 255, 14];
const LOOK = {
  draw: [[0, 0, 0, 0, 0, 0], [217, 154, 125, 0, 0, 4], [245, 215, 126, 0, 0, 16], [180, 72, 63, 0, 26, 4], [150, 50, 80, 0, 0, 0], [140, 200, 240, 0, 0, 0], [226, 208, 170, 0, 16, 0], [190, 226, 240, 0, 0, 0], [250, 236, 205, 0, 0, 0], [233, 201, 154, 46, 0, 6], [240, 234, 220, 0, 22, 0]],
  ct: [gray(0), gray(0.56), gray(0.2), gray(0.5, 0, 0.03), gray(0.5), gray(0.44), gray(0.55), gray(0.54), gray(0.99), gray(0.76, 0.2), gray(0.58)],
  mri: [gray(0), gray(0.5), gray(0.9), gray(0.34, 0, 0.08), gray(0.06), gray(0.97), gray(0.1, 0, 0.05), gray(0.62), gray(0.04), gray(0.72, 0.16), gray(0.07)],
};
export const MU = [0, 1, 0.82, 1.05, 1.05, 1, 1.05, 1.05, 6.5, 2.9, 1.05];   // how much each tissue stops X-rays (relative, drawn)
const ECHO = [0, 0.7, 0.24, 0.26, 0.05, 0.02, 0.42, 0.04, 0, 0, 0.62], STEP = [0, 0.7, 0.3, 0.35, 0.2, 0.1, 0.5, 0.25, 1, 1, 0.75];   // sound sent back from inside each tissue, and used to size the echo at a boundary
const DEPTH = 165, HALF = 80, NL = 120, ND = 110;
function probeAt(v) {                                       // the probe's face lies along the skin; a = its upper end, d = into the body
  const a = [edgeAt(ANT, v - HALF), v - HALF], b = [edgeAt(ANT, v + HALF), v + HALF], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), d = [-dy / L, dx / L]; let out = 0;
  for (let q = v - HALF; q <= v + HALF; q += 4) out = Math.max(out, -((edgeAt(ANT, q) - a[0]) * d[0] + (q - a[1]) * d[1]));
  a[0] -= d[0] * (out + 3); a[1] -= d[1] * (out + 3); return { a, d, e: [dx / L, dy / L], L, c: [a[0] + dx / 2, a[1] + dy / 2] };
}
let M = null;                                               // the model and its five middle pictures, worked out once
function build() {
  if (M) return M; PARTS.forEach(measure);
  const r = rng(11), lat = new Float32Array(NP), fibre = new Float32Array(NP), grain = new Float32Array(NP), sp = new Float32Array(NL * ND), knots = Array.from({ length: 3600 }, () => r());
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, k = (a, b) => knots[((a * 61 + b * 17) % 3600 + 3600) % 3600]; return (k(i, j) * (1 - f) + k(i + 1, j) * f) * (1 - g) + (k(i, j + 1) * (1 - f) + k(i + 1, j + 1) * f) * g; };
  for (let j = 0, n = 0; j < NV; j++) for (let i = 0; i < NU; i++, n++) { lat[n] = 1 - 5 * abs(vn(i / 4.5, j / 5.5) - 0.5); fibre[n] = Math.sin(i * 1.5 + 3 * vn(i / 9, j / 40)); grain[n] = r() * 2 - 1; }
  for (let n = 0; n < sp.length; n++) sp[n] = Math.sqrt(-Math.log(1 - 0.98 * r())) * 0.95;
  M = { lat, fibre, grain, sp, mid: slice(0, new Uint8Array(NP)), pics: [] };
  M.pics = [paint('draw', M.mid), xray(), paint('ct', M.mid), paint('mri', M.mid), sound(406)];
  return M;
}
function soften(px) { for (const [st, a, b] of [[4, 1, NU - 1], [NU * 4, NU, NP - NU]]) { const s = Uint8Array.from(px); for (let n = 0; n < NP; n++) { const i = st === 4 ? n % NU : n; if (i < a || i >= b) continue; for (let c = 0; c < 3; c++) { const q = n * 4 + c; px[q] = (s[q - st] + 2 * s[q] + s[q + st]) / 4; } } } return px; }
function paint(kind, t, out = new Uint8Array(NP * 4)) {
  const K = LOOK[kind], line = kind === 'draw';
  for (let n = 0; n < NP; n++) { const k = K[t[n]], e = line && t[n] && (t[n] !== t[n + 1] || t[n] !== t[n + NU]) && !(t[n] === FAT && t[n + 1] === MUS) ? 0.72 : 1, x = k[3] * M.lat[n] * 0.5 + k[4] * M.fibre[n] + k[5] * M.grain[n];
    for (let c = 0; c < 3; c++) out[n * 4 + c] = Math.max(0, Math.min(255, (k[c] + x) * e)); out[n * 4 + 3] = t[n] ? 255 : 0; }
  return soften(out);
}
function xray() {                                           // each point adds up everything its ray crosses, from one side of the leg to the other
  const sum = M.sum = new Float32Array(NP), t = new Uint8Array(NP), dw = 4; for (let w = -138; w <= 138; w += dw) { slice(w, t); for (let n = 0; n < NP; n++) sum[n] += MU[t[n]] * dw; }
  const out = new Uint8Array(NP * 4); for (let n = 0; n < NP; n++) { const x = 1 - Math.exp(-sum[n] / 520), g = Math.max(0, Math.min(255, 255 * Math.pow(x, 1.25) * 1.12 + 5 * M.grain[n] + 4)); out[n * 4] = out[n * 4 + 1] = out[n * 4 + 2] = g; out[n * 4 + 3] = 255; } return soften(out);
}
function sound(v, out = new Uint8Array(NP * 4)) {           // follow each line of sound in: an echo at every boundary, nothing past bone
  const P = probeAt(v), map = new Float32Array(NL * ND), step = DEPTH / ND; out.fill(0);
  for (let l = 0; l < NL; l++) { let prev = -1, dead = 0; for (let d = 0; d < ND; d++) { const s = d * step, u = P.a[0] + P.e[0] * P.L * l / (NL - 1) + P.d[0] * s, q = P.a[1] + P.e[1] * P.L * l / (NL - 1) + P.d[1] * s, i = Math.round((u - U0) / Q), j = Math.round((q - V0) / Q), t = i < 0 || i >= NU || j < 0 || j >= NV ? AIR : M.mid[j * NU + i], fade = Math.exp(-s * 0.0045); let e;
      if (dead) { e = dead < 4 ? 1.1 : 0; dead++; } else if (t === COR || t === CAN) { e = 1.2; dead = 1; } else { e = ECHO[t] * M.sp[l * ND + d] * (t === TEN ? 0.8 + 0.5 * Math.sin(s * 1.6) : 1) * fade; if (prev > 0 && t !== prev) e += abs(STEP[t] - STEP[prev]) * 0.9 * fade; }
      prev = t; map[l * ND + d] = e; } }
  for (let j = 0, n = 0; j < NV; j++) for (let i = 0; i < NU; i++, n += 4) { const x = U0 + i * Q - P.a[0], y = V0 + j * Q - P.a[1], l = (x * P.e[0] + y * P.e[1]) / P.L * (NL - 1), d = (x * P.d[0] + y * P.d[1]) / step; if (l < 0 || d < 0 || l >= NL - 1 || d >= ND - 1) continue;
    const a = l | 0, b = d | 0, f = l - a, g = d - b, q = a * ND + b, e = (map[q] * (1 - g) + map[q + 1] * g) * (1 - f) + (map[q + ND] * (1 - g) + map[q + ND + 1] * g) * f, edge = l < 1.2 || l > NL - 2.4 || d > ND - 2.6; out[n] = out[n + 1] = out[n + 2] = Math.max(edge ? 90 : 0, Math.min(255, e * 330)); out[n + 3] = 255; }
  return out;
}
// ---- surfaces for the solid parts: the edge of the parts on a grid of cells, joined into a mesh (surface nets) ----
function net(parts, u0, v0, w0, nu, nv, nw, st, S) {
  const val = new Float32Array(nu * nv * nw), id = new Int32Array(val.length).fill(-1), pos = [], idx = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = u0 + i * st, v = v0 + j * st, col = parts.map(P => [Math.pow(Math.max(0, 1 - (P.g + inside(P.poly, u, v)) / lv(P.R, v)), P.p) + (v < P.lo ? 1 : 0), lv(P.H, v), P.w0, P.p]);
    for (let k = 0; k < nw; k++) { let s = 9; for (const c of col) s = Math.min(s, Math.pow(c[0] + Math.pow(abs(w0 + k * st - c[2]) / c[1], c[3]), 1 / c[3]) - 1); val[(i * nv + j) * nw + k] = s; } }
  const off = [nv * nw, nw, 1], at = (i, j, k) => (i * nv + j) * nw + k;
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) for (let k = 0; k < nw - 1; k++) { const p = [0, 0, 0]; let n = 0, o = at(i, j, k);
    for (let e = 0; e < 3; e++) for (let q = 0; q < 4; q++) { const x = (e + 1) % 3, y = (e + 2) % 3, A = o + (q & 1 ? off[x] : 0) + (q & 2 ? off[y] : 0), a = val[A], b = val[A + off[e]]; if ((a < 0) === (b < 0)) continue; p[e] += a / (a - b); p[x] += q & 1; p[y] += q >> 1; n++; }
    if (!n) continue; id[o] = pos.length / 3; pos.push((u0 + (i + p[0] / n) * st - 300) * S, (w0 + (k + p[2] / n) * st) * S, (360 - v0 - (j + p[1] / n) * st) * S); }
  for (let i = 1; i < nu - 1; i++) for (let j = 1; j < nv - 1; j++) for (let k = 1; k < nw - 1; k++) { const o = at(i, j, k); for (let e = 0; e < 3; e++) { const a = val[o] < 0; if (a === val[o + off[e]] < 0) continue; const x = off[(e + 1) % 3], y = off[(e + 2) % 3], q = [id[o], id[o - x], id[o - x - y], id[o - y]]; if (q.some(n => n < 0)) continue; if (a) idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); else idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// labels on each picture: text, the places it points to, height, side (true = left). From the flat page.
const L = (t, a, y, left) => ({ t: t.split('\n'), a, y, left });
const LABELS = [
  [L('Thigh muscle', [[388, 70]], 70), L('Thigh bone\n(femur)', [[303, 140]], 140), L('Joint fluid', [[357, 214]], 206), L('Kneecap\n(patella)', [[398, 292]], 262), L('Cartilage', [[369, 322], [356, 300]], 324), L('Fat', [[384, 386]], 380), L('Tendon', [[410, 432]], 432), L('Shinbone\n(tibia)', [[318, 600]], 600), L('Hamstring\nmuscles', [[212, 196]], 196, 1), L('Ligaments\ninside the knee,\nincluding the\nACL', [[298, 362], [262, 386]], 370, 1), L('Calf muscle', [[184, 560]], 560, 1), L('Skin', [[148, 648]], 648, 1)],
  [L('Soft tissue:\ngray', [[388, 70]], 70), L('Bone: white', [[303, 140]], 140), L('Kneecap', [[400, 292]], 272), L('Cartilage,\nligaments and\ntendons: the\nsame gray', [[356, 388], [410, 432]], 402), L('Shinbone', [[318, 600]], 600), L('Air: black', [[128, 60]], 60, 1), L('Bones lying\nside by side\noverlap', [[240, 340], [236, 470]], 330, 1), L('Fat and\nmuscle: gray', [[196, 560]], 560, 1)],
  [L('Muscle and\nother soft\ntissue: close\ngrays', [[388, 70]], 76), L('Bone: white,\nwith its inner\ndetail', [[303, 170]], 176), L('Kneecap', [[400, 292]], 272), L('Tendon: faint', [[410, 432]], 432), L('Shinbone', [[318, 600]], 600), L('Ligaments:\nfaint', [[298, 362], [262, 386]], 330, 1), L('One thin slice:\nnothing\noverlaps', [[250, 470]], 480, 1)],
  [L('Thigh muscle', [[388, 70]], 70), L('Thigh bone', [[303, 140]], 140), L('Joint fluid', [[357, 214]], 206), L('Kneecap', [[400, 292]], 262), L('Cartilage', [[369, 322], [356, 300]], 324), L('Tendon: clear', [[410, 432]], 432), L('Shinbone', [[318, 600]], 600), L('Fat', [[162, 100]], 100, 1), L('Ligaments\ninside the knee,\nincluding the\nACL: clear', [[298, 362], [262, 386]], 340, 1), L('Calf muscle:\nclear', [[184, 560]], 560, 1)],
  [L('Outside the\nbeam: not seen', [[250, 180]], 180, 1), L('Kneecap\nsurface: sends\nback an echo', [[414, 330]], 282, 1), L('Tendon', [[410, 420]], 380, 1), L('Shinbone\nsurface: sends\nback an echo', [[386, 456]], 462, 1), L('Bone itself:\nultrasound is\nnot good at\nimaging it', [[340, 440]], 590, 1)],
];

export default {
  id: 'scans-compared', group: 'Tests and scans', title: 'Four scans of one knee', blurb: 'Hold one knee and see how each scan pictures it.',
  create(k) {
    build();
    const S = 0.003, HOME = new V3(1.02, 0.1, 0.55), YAW = [36, 62, 18, 32, 26].map(a => -a * PI / 180);
    const X = u => (u - 300) * S, Z = v => (360 - v) * S;
    const leg = k.add(new THREE.Group()); leg.position.copy(HOME);
    const cutU = { value: 0 }, cutting = m => { m.onBeforeCompile = sh => { sh.uniforms.uCut = cutU; sh.vertexShader = 'varying float vCutY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutY = transformed.y;'); sh.fragmentShader = 'uniform float uCut;\nvarying float vCutY;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (vCutY < uCut) discard;'); }; return m; };
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }, o));
    const put = (geo, mat, parent = leg) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; parent.add(m); return m; };
    // the solid parts, cut away in front of the slice
    const solid = new THREE.Group(); leg.add(solid);
    const cor = PARTS.filter(P => P.t === COR), car = PARTS.filter(P => P.t === CAR && P.lo > 0), boneM = cutting(std(0xefe0c0, { roughness: 0.75 }));
    put(net(cor, 194, -10, -112, 39, 123, 38, 6, S), boneM, solid); put(net(car, 196, 278, -114, 35, 24, 47, 5, S), cutting(std(0xbfe2ef, { roughness: 0.3 })), solid);
    // a strap or cord along a line: half thickness T and half width H at each end
    function strap(pts, T0, T1, H, w, color) { const P = seg(pts), N = P.length - 1, g = new THREE.BufferGeometry(), pos = [], idx = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), T = T0 + (T1 - T0) * i / N; for (let q = 0; q <= 14; q++) { const s = 2 * PI * q / 14, c = T * Math.cos(s); pos.push(X(p[0] + c * (b[1] - a[1]) / L), (w + H * Math.sin(s)) * S, Z(p[1] - c * (b[0] - a[0]) / L)); if (i < N && q < 14) { const m = i * 15 + q; idx.push(m, m + 1, m + 15, m + 1, m + 16, m + 15); } } });
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return put(g, cutting(std(color, { roughness: 0.5 })), solid); }
    strap([[384, 164], [384, 200], [386, 228], [390, 253]], 24, 10, 42, 0, 0xf0ead8); strap([[396, 351], [403, 392], [408, 432], [410, 473]], 9, 8, 30, 0, 0xf0ead8);
    strap(ACL_PTS, 7, 7, 13, 0, 0xd9c08a); strap(PCL_PTS, 8, 8, 14, 0, 0xd9c08a); strap(ART, 4, 4, 5, 0, 0xb8262f); strap(VEIN, 5, 5, 6, 0, 0x5b3f86);
    // the skin, see-through, closed at the top by a real cross-section
    { const g = new THREE.BufferGeometry(), pos = [], idx = [], A = 48, B = 60; for (let j = 0; j <= B; j++) { const v = V0 + (VE - V0) * j / B, a = edgeAt(ANT, v), b = edgeAt(POST, v), W = lv(WID, v); for (let i = 0; i <= A; i++) { const s = 2 * PI * i / A, c = Math.cos(s), n = Math.sin(s); pos.push(X((a + b) / 2 + (a - b) / 2 * Math.sign(c) * Math.pow(abs(c), 2 / PS)), W * Math.sign(n) * Math.pow(abs(n), 2 / PS) * S, Z(v)); if (i < A && j < B) { const m = j * (A + 1) + i; idx.push(m, m + 1, m + A + 1, m + 1, m + A + 2, m + A + 1); } } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      var skinM = cutting(std(0xe0a88c, { transparent: true, opacity: 0.35, depthWrite: false })); put(g, skinM).renderOrder = 3; }
    // flat pictures: a sheet the size of the plate, with the top of the leg at the top
    const sheet = (u0, v0, u1, v1) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([X(u0), 0, Z(v0), X(u1), 0, Z(v0), X(u1), 0, Z(v1), X(u0), 0, Z(v1)], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 2, 1, 0, 3, 2]); return g; };
    const texOf = (data, w, h) => { const t = new THREE.DataTexture(data, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
    const flat = (map, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ map, side: THREE.DoubleSide }, o)), plate = sheet(U0, V0, UE, VE);
    const live = Uint8Array.from(M.pics[0]), tex = texOf(live, NU, NV), t3 = new Uint8Array(NP), tmid = M.mid;
    // the screen: the picture that comes out, at the same size as the knee
    const screen = k.add(new THREE.Group()); screen.position.set(-1.22, 0.1, 0.55);
    const back = put(sheet(-80, -8, 690, 728), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide }), screen), pic = put(plate, flat(tex, { transparent: true }), screen); pic.position.y = -0.006;
    const cover = put(sheet(U0, V0, UE, VE), new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true }), screen); cover.position.y = -0.012;
    const tr = new Uint8Array(NP * 4), trTex = texOf(tr, NU, NV), trace = put(plate, flat(trTex, { transparent: true }), screen); trace.position.y = -0.016; trace.renderOrder = 4;
    { const a = X(-80), b = X(690), c = Z(-8), d = Z(728), e = -0.004; screen.add(k.segs([a, e, c, b, e, c, b, e, c, b, e, d, b, e, d, a, e, d, a, e, d, a, e, c], 0x9aa3b2, 0.7)); }
    const lc = document.createElement('canvas'); lc.width = 1155; lc.height = 1104; const lx = lc.getContext('2d'), ltex = new THREE.CanvasTexture(lc); ltex.flipY = false; ltex.colorSpace = THREE.SRGBColorSpace; ltex.anisotropy = 4;
    const words = put(sheet(-80, -8, 690, 728), flat(ltex, { transparent: true, depthWrite: false }), screen); words.position.y = -0.02; words.renderOrder = 5;
    function write(n) { lx.clearRect(0, 0, 1155, 1104); lx.save(); lx.scale(1.5, 1.5); lx.translate(80, 8); lx.fillStyle = css(C.yellow); lx.font = '600 32px ' + SANS; lx.fillText(STAGES[n].short, -68, 32);
      const halo = n ? '#000000' : '#1a1410'; for (const l of LABELS[n]) { const x = l.left ? 114 : 484, y0 = l.y - (l.t.length - 1) * 13; lx.lineJoin = 'round';
        for (const a of l.a) for (const [c, w] of [[halo, 4], ['#ffffff', 1.5]]) { lx.strokeStyle = lx.fillStyle = c; lx.lineWidth = w; lx.beginPath(); lx.moveTo(x + (l.left ? 5 : -5), l.y); lx.lineTo(a[0], a[1]); lx.stroke(); lx.beginPath(); lx.arc(a[0], a[1], w + 1.6, 0, 7); lx.fill(); }
        lx.textAlign = l.left ? 'right' : 'left'; lx.font = '500 25px ' + SANS; lx.strokeStyle = '#050505'; lx.lineWidth = 5; l.t.forEach((t, i) => { lx.fillStyle = '#f1ede5'; lx.strokeText(t, x, y0 + 8 + i * 26); lx.fillText(t, x, y0 + 8 + i * 26); }); }
      lx.restore(); ltex.needsUpdate = true; }
    const kindOf = [0, 1, 1, 1, 1, 5, 6, 7, 8, 8, 10];
    function outline(t) { tr.fill(0); for (let j = 1; j < NV - 2; j++) for (let i = 1; i < NU - 2; i++) { const n = j * NU + i, a = kindOf[t[n]]; if ((a !== kindOf[t[n + 1]] || a !== kindOf[t[n + NU]]) && (i + j) % 9 < 6) for (const m of [n, n + 1]) { tr[m * 4] = 255; tr[m * 4 + 1] = 198; tr[m * 4 + 2] = 90; tr[m * 4 + 3] = 255; } } trTex.needsUpdate = true; }
    // the same picture inside the knee: the cut face, the slice, or the beam of sound; and on the X-ray detector
    const face = put(plate, flat(tex, { alphaTest: 0.5 })), faceTex = texOf(M.pics[0], NU, NV), under = put(plate, flat(faceTex, { alphaTest: 0.5 }));
    // the stage rail with the five pictures above it
    const rail = k.rail(new V3(-1.95, -0.6, -1.5), new V3(1.95, -0.6, -1.5)), tk = []; CENTRE.forEach(c => { const p = rail.at(c); tk.push(p.x, p.y, p.z - 0.06, p.x, p.y, p.z + 0.06); }); k.add(k.segs(tk, 0xffffff, 0.6));
    const thumbs = M.pics.map((d, i) => { const g = k.add(new THREE.Group()); g.position.copy(rail.at(CENTRE[i])).add(new V3(0.0, 0.02, 0.42)); g.scale.setScalar(0.24); put(sheet(U0 - 12, V0 - 12, UE + 12, VE + 12), new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide }), g).position.y = 0.02; return put(plate, flat(texOf(d, NU, NV), { transparent: true }), g); });
    const names = STAGES.map((q, i) => { const l = k.label(q.short, css(C.yellow), { upright: true, px: 66, wide: 2, size: 0.62 }); l.position.copy(rail.at(CENTRE[i])).add(new V3(0, 0, -0.24)); return l; });
    const tag = (text, u, v, w, g, wide = 2.4, color = '#e8eaee') => { const l = k.label(text, color, { upright: true, px: 58, wide, size: 0.6 }); l.position.set(X(u), w * S, Z(v)); g.add(l); return l; };
    // ---- X-ray: a source on one side, a detector on the other, rays that stop where the tissue stops them ----
    const gx = new THREE.Group(), gc = new THREE.Group(), gm = new THREE.Group(), gu = new THREE.Group(), gears = [null, gx, gc, gm, gu]; leg.add(gx, gc, gm, gu);
    const metal = std(0x9aa3ab, { roughness: 0.4 }), dark = std(0x3d454b), blue = std(0x7fc4e6), SRC = -285, DET = 185;
    { const b = put(new THREE.BoxGeometry(0.26, 0.2, 0.24), metal, gx); b.position.set(0, SRC * S - 0.08, 0); const n = put(new THREE.CylinderGeometry(0.05, 0.08, 0.08, 20), dark, gx); n.position.set(0, SRC * S + 0.05, 0);
      const d = put(new THREE.BoxGeometry((UE - U0) * S + 0.1, 0.05, (VE - V0) * S + 0.1), dark, gx); d.position.set(X((U0 + UE) / 2), DET * S + 0.035, Z((V0 + VE) / 2)); const f = put(plate, flat(tex), gx); f.position.y = DET * S; tag('X-ray source', 300, 440, SRC, gx); tag('detector', 300, -60, DET + 20, gx, 1.8);
      const e = []; for (const [u, v] of [[U0, V0], [UE, V0], [UE, VE], [U0, VE]]) e.push(0, SRC * S, 0, X(u), DET * S, Z(v)); gx.add(k.segs(e, 0xffe08a, 0.35)); }
    const NR = 170, rr = rng(5), rays = []; for (let i = 0; i < NR; i++) { const u = 150 + 310 * rr(), v = 40 + 640 * rr(), from = new V3(0, SRC * S, 0), to = new V3(X(u), DET * S, Z(v)), stop = -Math.log(1 - rr()) * 330; let sum = 0, end = 1, hit = AIR; for (let q = 0.3; q < 1; q += 0.008) { const w = SRC + (DET - SRC) * q, t = tissue(300 + (u - 300) * q, 360 + (v - 360) * q, w); sum += MU[t] * 4.2; if (sum > stop) { end = q; hit = t; break; } } rays.push({ from, to, end, hit, ph: rr() }); }
    const beads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a }), NR); beads.frustumCulled = false; gx.add(beads);
    // ---- CT: a ring that turns round the leg and leaves a stack of slices worked out from the model ----
    const NW = 100, WQ = 3, axial = (v, out = new Uint8Array(NU * NW * 4)) => { for (let a = 0, n = 0; a < NW; a++) for (let i = 0; i < NU; i++, n += 4) { const t = tissue(U0 + i * Q, v, -150 + a * WQ), K = LOOK.ct[t], m = (a * 7 % NV) * NU + i, g = K[0] + K[3] * M.lat[m] * 0.5 + 9 * M.grain[m]; out[n] = out[n + 1] = out[n + 2] = Math.max(0, Math.min(255, g)); out[n + 3] = t ? 255 : 0; } return out; };
    const disc = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([X(U0), -150 * S, 0, X(UE), -150 * S, 0, X(UE), 150 * S, 0, X(U0), 150 * S, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }, dg = disc();
    const stack = []; for (let i = 0; i < 14; i++) { const v = 14 + i * 53, m = put(dg, flat(texOf(axial(v), NU, NW), { alphaTest: 0.5, color: 0xe6eaee }), gc); m.position.z = Z(v); m.v = v; stack.push(m); }
    const ring = new THREE.Group(); gc.add(ring); const RR = 0.66; ring.position.x = X(292);
    { const p = [[RR - 0.03, -0.09], [RR + 0.13, -0.09], [RR + 0.13, 0.09], [RR - 0.03, 0.09], [RR - 0.03, -0.09]].map(q => new THREE.Vector2(...q)); put(new THREE.LatheGeometry(p, 56).rotateX(PI / 2), std(0xdfe4e8, { transparent: true, opacity: 0.3, depthWrite: false }), ring).renderOrder = 4; }
    const spin = new THREE.Group(); ring.add(spin); { const b = put(new THREE.BoxGeometry(0.13, 0.2, 0.15), std(0xffffff, { emissive: 0x555555 }), spin); b.position.x = RR + 0.04; const p = []; for (let i = 0; i <= 12; i++) { const a = PI - 0.5 + i / 12; p.push(new V3((RR + 0.03) * Math.cos(a), (RR + 0.03) * Math.sin(a), 0)); } put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, 0.045, 8), std(0x7fc4e6, { emissive: 0x1d4658 }), spin);
      const f = []; for (let i = 0; i < 12; i++) f.push(RR, 0, 0, p[i].x, p[i].y, 0, p[i + 1].x, p[i + 1].y, 0); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f, 3)); put(g, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), spin).renderOrder = 5; }
    const ax = axial(400), axTex = texOf(ax, NU, NW), top = put(dg, flat(axTex, { alphaTest: 0.5 }), gc); tag('White: X-ray source. Blue: detectors.', 300, 790, 0, gc, 4.8, '#ffe08a');
    // ---- MRI: two rings of the magnet, protons in the slice, a radio pulse in and a signal out ----
    [30, 690].forEach(v => { const m = put(new THREE.TorusGeometry(0.62, 0.07, 12, 48).scale(1, 1, 1.3), std(0x8794a0, { transparent: true, opacity: 0.55, depthWrite: false }), gm); m.position.set(X(292), 0, Z(v)); }); tag('strong magnet', 300, -55, 0, gm);
    const NA = 120, arrowG = new THREE.ConeGeometry(0.017, 0.1, 8), protons = new THREE.InstancedMesh(arrowG, new THREE.MeshBasicMaterial({ color: 0xffffff }), NA), cores = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 10, 8), std(0xd0763a), NA); protons.frustumCulled = cores.frustumCulled = false; gm.add(protons, cores);
    const spots = Array.from({ length: NA }, () => ({ u: 0, v: 0, t: 0, a: rr() * 2 * PI })), WET = [FAT, MUS, FLU, CAR, CAN];
    function seat() { const r = rng(31); spots.forEach((p, i) => { const gx0 = i % 8, gy0 = Math.floor(i / 8); let n = 0; do { p.u = 150 + (gx0 + r()) * 40; p.v = 10 + (gy0 + r()) * 47; p.t = tissue(p.u, p.v, s.cut); } while (!WET.includes(p.t) && n++ < 30); if (!WET.includes(p.t)) p.t = -1; }); }
    const NB = 44, wave = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NB); wave.frustumCulled = false; gm.add(wave);
    const says = ['The magnet lines the protons up.', 'A radio pulse tips them over.', 'They swing back, giving off a signal.'].map(t => tag(t, 300, 768, 0, gm, 4.8, '#ffe08a'));
    // ---- Ultrasound: the probe on the skin, sound going in and echoes coming back ----
    const probe = new THREE.Group(); gu.add(probe); { const b = put(new THREE.BoxGeometry(0.13, 0.2, 2 * HALF * S), std(0xe3e8ea, { roughness: 0.4 }), probe); b.position.x = 0.075; const n = put(new THREE.CylinderGeometry(0.05, 0.085, 0.16, 18).rotateZ(-PI / 2), std(0xb9c2c7), probe); n.position.x = 0.21; put(new THREE.BoxGeometry(0.02, 0.2, 2 * HALF * S), blue, probe);
      put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0.28, 0, 0), new V3(0.35, 0.03, 0.06), new V3(0.35, 0.12, 0.3), new V3(0.28, 0.25, 0.6)]), 24, 0.018, 8), dark, probe); }
    const bar = (c, h) => put(new THREE.BoxGeometry(0.014, 0.05, h), new THREE.MeshBasicMaterial({ color: c }), probe), pulse = bar(0xffd36b, 0.2), echoes = [0, 1, 2, 3, 4, 5].map(() => bar(0x58c4ff, 0.17)); const uTag = tag('probe and gel', 0, 0, 0, gu), echoTag = tag('Yellow: sound going in. Blue: echoes.', 300, 768, 0, gu, 4.8, '#ffe08a');

    const s = { stage: 0, shown: -1, spoken: -1, started: false, since: 0, clock: 0, cut: 0, ring: 406, probe: 406, sweep: 0, reach: 1, trace: false, title: '', lastY: 0, yaw: YAW[0], tilt: 0, bounds: [], signal: 0, cyc: 0 };
    const h = k.handle(rail.at(CENTRE[0]), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: q => { q.p.copy(rail.at(CENTRE[stageOf(rail.t(q.p))])); } });
    // the pink ball: along the slice (Drawing, MRI), up the leg (CT) or along the front of the knee (Ultrasound)
    const loc = new V3(), clampTo = (a, b, x) => Math.max(a, Math.min(b, x)), toMath = v => v.applyQuaternion(leg.quaternion).add(leg.position), inv = new THREE.Quaternion();
    const topOf = () => s.stage === 3 ? -140 : -75; function place(v) { if (s.stage === 0 || s.stage === 3) v.set(X(300), s.cut * S, Z(topOf())); else if (s.stage === 2) v.set(X(592), 0, Z(s.ring)); else if (s.stage === 4) { const P = probeAt(s.probe); v.set(X(P.c[0] - P.d[0] * 145), 0, Z(P.c[1] - P.d[1] * 145)); } else return v.set(0, 0, 1e4); return toMath(v); }
    const g = k.handle(new V3(0, 0, 1e4), C.pink, { radius: 0.11, constrain: v => { loc.copy(v).sub(leg.position).applyQuaternion(inv.copy(leg.quaternion).invert()); if (s.stage === 0 || s.stage === 3) s.cut = clampTo(-118, 118, loc.y / S); else if (s.stage === 2) { s.ring = clampTo(14, 703, 360 - loc.z / S); s.sweep = 9; } else if (s.stage === 4) s.probe = clampTo(180, 600, 360 - loc.z / S); return place(v); }, onRelease: () => { if (abs(s.cut) < 9) s.cut = 0; } });
    const track = k.dyn(2, C.pink, 0.7);
    const mtx = new THREE.Matrix4(), qt = new THREE.Quaternion(), pp = new V3(), dir = new V3(), one = new V3(1, 1, 1), YUP = new V3(0, 1, 0), col = new THREE.Color(), SIG = new THREE.Color(0x58c4ff), WHITE = new THREE.Color(0xffffff);
    let drawnCut = 0, drawnRing = -1, drawnProbe = -1, seated = NaN;
    function reslice() { slice(s.cut, t3); paint(s.stage === 3 ? 'mri' : 'draw', t3, live); tex.needsUpdate = true; if (s.trace) outline(t3); drawnCut = s.cut; }
    function aim() {                                        // put the probe on the skin, picture what it hears, and find the boundaries on its middle line
      sound(s.probe, live); tex.needsUpdate = true; drawnProbe = s.probe; const P = probeAt(s.probe); probe.position.set(X(P.c[0]), 0, Z(P.c[1])); probe.rotation.y = Math.atan2(-P.d[1], -P.d[0]);
      s.bounds.length = 0; let prev = -1; for (let d = 0; d < DEPTH; d += 1.5) { const t = tissue(P.c[0] + P.d[0] * d, P.c[1] + P.d[1] * d, 0); if (prev > 0 && t !== prev && s.bounds.length < 6) s.bounds.push(d); prev = t; if (t === COR || t === CAN) break; }
      uTag.position.set(X(P.c[0] - P.d[0] * 60), 0, Z(P.c[1] + 125));
    }
    function enter(n) {
      s.stage = s.shown = n; s.since = s.clock; s.cut = 0; s.ring = n === 2 ? 14 : 406; s.probe = 406; s.sweep = 0; s.reach = n === 2 ? 14 : 720; drawnCut = 0; drawnRing = -1; seated = NaN;
      live.set(M.pics[n]); tex.needsUpdate = true; write(n); outline(tmid); if (n === 4) aim();
      gears.forEach((q, i) => { if (q) q.visible = i === n; }); solid.visible = n !== 2; face.visible = n !== 1 && n !== 2; under.visible = n === 4; skinM.opacity = n === 1 ? 0.3 : n === 2 ? 0.14 : 0.42; g.mesh.visible = track.obj.visible = n !== 1; k.dirty();
    }
    function pose() {
      const n = s.stage, open = n === 0 || n === 3 || n === 4; leg.rotation.set(s.tilt, 0, s.yaw); cutU.value = open ? s.cut * S : -9; face.position.y = s.cut * S - 0.008; under.position.y = 0; if (n === 4) { under.position.y = -0.006; face.position.y = -0.012; }
      if (!g.held) place(g.p); if (n === 0 || n === 3) { track.put(0, toMath(pp.set(0, -118 * S, Z(topOf())))); track.put(1, toMath(pp.set(0, 118 * S, Z(topOf())))); } else if (n === 2) { track.put(0, toMath(pp.set(X(592), 0, Z(14)))); track.put(1, toMath(pp.set(X(592), 0, Z(703)))); } else { track.put(0, g.p); track.put(1, g.p); } track.flush(2);
      trace.visible = s.trace; words.visible = !s.cut && (n !== 4 || abs(s.probe - 406) < 12);
      const age = s.clock - s.since; cover.visible = n > 0; if (n === 2) { cover.material.opacity = 1; const f = Math.max(0, (VE - s.reach) / (VE - V0)); cover.visible = f > 0.03; cover.scale.z = f; cover.position.z = Z(VE) * (1 - f); } else { cover.scale.z = 1; cover.position.z = 0; cover.material.opacity = Math.max(0, 1 - age / (n === 4 ? 0.6 : 2.5)); }
    }
    function gear(dt) {
      const n = s.stage, age = s.clock - s.since;
      if (n === 1) { rays.forEach((r, i) => { const f = (s.clock * 0.45 + r.ph) % 1.15, on = f < r.end; dir.copy(r.to).sub(r.from); pp.copy(r.from).addScaledVector(dir, f); qt.setFromUnitVectors(YUP, dir.normalize()); mtx.compose(pp, qt, one); if (!on) mtx.makeScale(1e-5, 1e-5, 1e-5); beads.setMatrixAt(i, mtx); }); beads.instanceMatrix.needsUpdate = true; }
      if (n === 2) {
        if (s.sweep < 5) { s.sweep += dt; s.ring = Math.min(703, 14 + 689 * s.sweep / 5); } else if (s.sweep < 6.2) { s.sweep += dt; s.ring = 703 - 297 * Math.min(1, (s.sweep - 5) / 1.2); }
        s.reach = s.ring > 695 || s.sweep > 5 ? 726 : Math.max(s.reach, s.ring); spin.rotation.z = s.clock * 2.6; ring.position.z = top.position.z = Z(s.ring); stack.forEach(m => { m.visible = m.v <= s.reach && abs(m.v - s.ring) > 8; });
        if (abs(s.ring - drawnRing) > 5 || drawnRing < 0) { axial(s.ring, ax); axTex.needsUpdate = true; drawnRing = s.ring; }
      }
      if (n === 3) {
        if (!(abs(seated - s.cut) < 6)) { seat(); seated = s.cut; }
        const c = s.cyc = (age / 4.2) % 1, q = c < 0.25 ? 0 : c < 0.4 ? 1 : 2, first = age < 4.2 ? Math.min(1, age / 1) : 1; let sum = 0; says.forEach((l, i) => { l.visible = i === q; });
        spots.forEach((p, i) => { const tau = 0.05 + 0.3 * (1 - LOOK.mri[Math.max(0, p.t)][0] / 255), a = q === 0 ? p.a * (1 - first) : (q === 1 ? (c - 0.25) / 0.15 : Math.exp(-(c - 0.4) / tau)) * PI / 2, sg = q === 2 ? Math.sin(a) : 0; sum += sg; pp.set(X(p.u), s.cut * S - 0.03, Z(p.v)); dir.set(Math.sin(a), 0, Math.cos(a)); one.setScalar(p.t < 0 ? 1e-5 : 1); mtx.makeScale(one.x, one.x, one.x).setPosition(pp); cores.setMatrixAt(i, mtx); pp.addScaledVector(dir, 0.06); qt.setFromUnitVectors(YUP, dir); mtx.compose(pp, qt, one); protons.setMatrixAt(i, mtx); protons.setColorAt(i, col.copy(WHITE).lerp(SIG, Math.min(1, 1.4 * sg))); }); one.set(1, 1, 1);
        cores.instanceMatrix.needsUpdate = protons.instanceMatrix.needsUpdate = protons.instanceColor.needsUpdate = true; s.signal = sum / NA; face.material.color.setScalar(q === 2 ? 0.45 + 0.75 * Math.min(1, s.signal * 1.4) : 0.45);
        const amp = q === 1 ? 0.07 : q === 2 ? 0.1 * s.signal : 0; for (let i = 0; i < NB; i++) { const f = i / NB, x = q === 1 ? 610 - 130 * f : 470 + 140 * f; pp.set(X(x), s.cut * S - 0.03, 0.02 + amp * Math.sin(f * 22 - s.clock * 14)); const z = amp > 0.004 ? 1 : 1e-5; mtx.makeScale(z, z, z).setPosition(pp); wave.setMatrixAt(i, mtx); } wave.instanceMatrix.needsUpdate = true; wave.material.color.setHex(q === 1 ? 0xffd36b : 0x58c4ff);
      } else face.material.color.setScalar(1);
      if (n === 4) { const far = s.bounds.length ? s.bounds[s.bounds.length - 1] : DEPTH, t = (s.clock * 70) % (2.25 * far); pulse.visible = t < far; pulse.position.set(-t * S, -0.02, 0); echoes.forEach((e, i) => { const b = s.bounds[i], d = b === undefined ? -1 : 2 * b - t; e.visible = b !== undefined && t > b && d > 0; e.position.set(-d * S, -0.02, 0); }); }
    }
    const YB = new V3();
    const api = {
      get hint() { return STAGES[s.stage].hint; },
      buttons: [{ label: () => 'Hear it again', act: () => { s.started = true; say(clip(s.stage)); s.spoken = s.stage; } },
                { label: () => s.trace ? 'Hide the drawing' : 'Trace the drawing', act: () => { s.trace = !s.trace; if (s.trace) outline(s.cut ? t3 : tmid); } }],
      s, h, g, rail,
      update(dt) {
        s.clock += dt; if ((h.held || g.held) && !s.started) s.started = true;
        const st = stageOf(rail.t(h.p)); if (st !== s.shown) enter(st);
        if (s.started && s.spoken !== s.stage && (!h.held || s.clock - s.since > 0.6)) { say(clip(s.stage)); s.spoken = s.stage; }
        const to = YAW[s.stage]; s.yaw += Math.sign(to - s.yaw) * Math.min(abs(to - s.yaw), dt * 1.2); s.tilt += clampTo(-dt * 0.5, dt * 0.5, (s.stage === 2 ? 0.42 : 0) - s.tilt);
        if ((s.stage === 0 || s.stage === 3) && abs(s.cut - drawnCut) > (g.held ? 1.5 : 0)) reslice(); if (s.stage === 4 && abs(s.probe - drawnProbe) > 1.5) aim();
        gear(dt); pose(); names.forEach((l, i) => { l.material.opacity = i === s.stage ? 1 : 0.45; thumbs[i].material.color.setScalar(i === s.stage ? 1 : 0.5); }); tick();
      },
      draw(x, W) {
        const q = STAGES[s.stage]; s.title = q.name; x.font = '600 29px ' + SANS; x.fillStyle = css(C.yellow); let y = wrapText(x, q.name, 44, 126, W - 88, 34) + 2;
        x.font = '21px ' + SANS; x.fillStyle = '#8fd3ff'; x.fillText(s.stage ? 'Makes the picture with: ' + q.with : q.with + ': ' + q.ion, 44, y); if (s.stage) { y += 27; x.fillStyle = q.ion === 'yes' ? '#ffb27a' : '#9be08a'; x.fillText('Ionizing radiation: ' + q.ion, 44, y); } y += 36;
        x.font = '23px ' + SANS; q.steps.forEach((t, i) => { x.fillStyle = '#7f8896'; x.fillText((i + 1) + '.', 44, y); x.fillStyle = '#c3c9d3'; y = wrapText(x, t, 74, y, W - 112, 27) + 6; });
        s.lastY = y; x.font = '19px ' + SANS; x.fillStyle = '#8b94a3'; x.fillText('Educational use only. Not medical advice.', 44, 620);
      },
      reset() { h.p.copy(rail.at(CENTRE[0])); s.spoken = -1; s.trace = false; s.yaw = YAW[0]; s.tilt = 0; enter(0); gear(0); pose(); },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; }, cl = n => 'scans-compared/s' + n + '.mp3';
        const says = id => log.filter(e => e.kind === 'say' && e.id === id).length, settle = n => { for (let i = 0; i < n; i++) api.update(0.1); T.step(2); }, go = n => { T.dragTo(h, rail.at(CENTRE[n])); settle(4); };
        const px = (u, v) => live[(Math.round((v - V0) / Q) * NU + Math.round((u - U0) / Q)) * 4], avg = (u, v) => { let a = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) a += px(u + 2 * i, v + 2 * j); return a / 25; }, on = n => s.stage === n && s.title === STAGES[n].name && s.lastY < 606 && gears.every((q, i) => !q || q.visible === (i === n));
        T.step(2); o.starts_with_drawing = on(0) && words.visible && face.visible; o.model_tissues = tissue(303, 140, 0) === CAN && tissue(398, 300, 0) === CAN && tissue(410, 432, 0) === TEN && tissue(212, 196, 0) === MUS && tissue(120, 40, 0) === AIR && tissue(240, 550, 78) >= COR && tissue(290, 370, 56) === CAN && tissue(262, 386, 0) === LIG;
        const before = Uint8Array.from(live); T.dragTo(g, toMath(new V3(0, 56 * S, Z(topOf())))); T.step(2); let ch = 0; for (let n = 0; n < NP; n++) if (abs(live[n * 4] - before[n * 4]) > 40) ch++; o.cut_moves = T.near(s.cut, 56, 0.5) && T.near(cutU.value, 56 * S, 0.003) && ch > 4000 && !words.visible; o.grab_says_s1 = said() === cl(1);
        go(1); o.xray_stage = on(1) && said() === cl(2) && s.cut === 0 && !g.mesh.visible; o.xray_tones = avg(303, 60) > avg(388, 60) + 60 && avg(388, 60) > avg(120, 60) + 40 && abs(avg(410, 432) - avg(425, 432)) < 30;
        const sh = (Math.round((60 - V0) / Q)) * NU + Math.round((388 - U0) / Q); let by = 0; for (let w = -148; w < 148; w++) by += MU[tissue(388, 60, w + 0.5)]; o.shadow_adds_up = abs(M.sum[sh] - by) / by < 0.05; const bone = rays.filter(r => r.hit === COR || r.hit === CAN).length; o.rays_stop_in_bone = bone > 25 && rays.filter(r => r.end === 1).length > 40;
        settle(15); o.leg_turns = T.near(s.yaw, YAW[1]);
        go(2); o.ct_stage = on(2) && said() === cl(3) && !solid.visible; const n0 = stack.filter(m => m.visible).length; settle(65); o.ct_stack_grows = n0 < 5 && stack.filter(m => m.visible).length >= 12 && !cover.visible && T.near(s.ring, 406, 1);
        o.ct_tones = avg(272, 60) + avg(334, 60) > 2 * avg(388, 60) + 120 && abs(avg(410, 432) - avg(388, 60)) < 40; T.dragTo(g, toMath(new V3(X(592), 0, Z(120)))); T.step(2); o.ring_moves = T.near(s.ring, 120, 1) && T.near(ring.position.z, Z(120), 0.01) && T.near(drawnRing, 120, 6);
        go(3); o.mri_stage = on(3) && said() === cl(4); o.mri_tones = avg(410, 432) < 60 && avg(384, 386) > 190 && avg(388, 60) > avg(410, 432) + 30; s.since = s.clock - 4.2 * 1.3; api.update(0.01); const tip = s.cyc > 0.25 && s.cyc < 0.4; s.since = s.clock - 4.2 * 1.42; api.update(0.01); const s1 = s.signal; s.since = s.clock - 4.2 * 1.95; api.update(0.01); o.mri_signal_fades = tip && s1 > 0.5 && s.signal < s1 / 3;
        go(4); o.ultrasound_stage = on(4) && said() === cl(5); o.sound_stops_at_bone = px(340, 440) === 0 && px(250, 180) === 0 && avg(410, 420) > 60 && s.bounds.length >= 3; const y0 = probe.position.z, b0 = Uint8Array.from(live); T.dragTo(g, toMath(new V3(X(560), 0, Z(230)))); T.step(2); ch = 0; for (let n = 0; n < NP; n++) if (abs(live[n * 4] - b0[n * 4]) > 40) ch++; o.probe_moves = s.probe < 300 && probe.position.z > y0 + 0.3 && ch > 2000;
        const n = says(cl(5)); T.press(0); o.hear_again = says(cl(5)) === n + 1; T.press(1); T.step(1); let yel = 0; for (let i = 0; i < NP; i++) if (tr[i * 4 + 3]) yel++; o.trace_shows = trace.visible && yel > 800; T.press(1); T.step(1); o.trace_hides = !trace.visible;
        api.reset(); T.step(2); o.reset_drawing = on(0) && s.cut === 0 && T.near(rail.t(h.p), CENTRE[0]) && words.visible;
        return o;
      },
    };
    api.reset(); return api;
  },
};
