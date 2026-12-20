// Case: Ruth's uneven heartbeat (atrial fibrillation, pooled blood and a clot).
// Facts come only from ../../afib-clots/SOURCES.md (keys S1 to S8 are that file's sources 1 to 8).
(function () {
const C = Trail.C, W = Trail.W, H = Trail.H, hash = Trail.draw.hash;

const SOURCES = {
  S1: { t: 'What is Atrial Fibrillation (AFib or AF)?', org: 'American Heart Association', date: 'last reviewed 2025-03-26', url: 'https://www.heart.org/en/health-topics/atrial-fibrillation/what-is-atrial-fibrillation-afib-or-af' },
  S2: { t: 'Atrial Fibrillation: What Is Atrial Fibrillation?', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2022-11-30', url: 'https://www.nhlbi.nih.gov/health/atrial-fibrillation' },
  S3: { t: 'Atrial Fibrillation: Causes and Risk Factors', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2022-11-30', sec: "how the heart's signal works; Changes to electrical signaling", url: 'https://www.nhlbi.nih.gov/health/atrial-fibrillation/causes' },
  S4: { t: 'Atrial Fibrillation: Treatment', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2022-11-30', sec: 'Medicines (blood thinners); Procedures or surgery (left atrial appendage)', url: 'https://www.nhlbi.nih.gov/health/atrial-fibrillation/treatment' },
  S5: { t: 'How the Heart Works: How the Heart Beats', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2025-06-25', sec: 'Heartbeat', url: 'https://www.nhlbi.nih.gov/health/heart/heart-beats' },
  S6: { t: 'Blood Thinners', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'last updated 2024-06-27', sec: 'Summary', url: 'https://medlineplus.gov/bloodthinners.html' },
  S7: { t: 'Joglar JA, Chung MK, et al. 2023 ACC/AHA/ACCP/HRS Guideline for the Diagnosis and Management of Atrial Fibrillation', org: 'ACC, AHA, ACCP and HRS, Circulation 2024;149:e1-e156', date: 'online 2023-11-30', sec: 'section 2.3 (p. e11), Table 4 (p. e17), section 6.5 (p. e42), section 6.6.1 (p. e49)', url: 'https://doi.org/10.1161/CIR.0000000000001193' },
  S8: { t: 'How the Heart Works: Blood Flow', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2025-06-25', sec: 'the heart valves; the superior and inferior vena cava; the aorta', url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow' }
};

// ---------------- the heart, cut open and seen from the front (its left side is on the right of the picture) ----------------
const RA_M = { x: 112, y: 80, rx: 36, ry: 32 }, RA_C = { x: 112, y: 80, rx: 26, ry: 24 };   // right upper chamber: muscle, cavity
const LA_M = { x: 200, y: 72, rx: 36, ry: 24 }, LA_C = { x: 200, y: 73, rx: 27, ry: 16 };   // left upper chamber
const POUCH_M = [[212, 60], [224, 46], [240, 37], [254, 34], [262, 40], [258, 50], [244, 58], [232, 68], [220, 70]];
const POUCH_C = [[220, 63], [230, 52], [243, 44], [253, 41], [256, 45], [246, 51], [232, 61], [224, 66]];
const VMASS = [[80, 100], [110, 104], [145, 106], [160, 104], [220, 96], [254, 92], [261, 104], [256, 124], [240, 146], [214, 166], [190, 176], [176, 175], [150, 164], [120, 150], [96, 132]];
const RVC = [[96, 114], [138, 112], [142, 140], [130, 150], [106, 136]];                                   // right lower chamber cavity
const LVC = [[148, 109], [160, 107], [238, 100], [244, 118], [228, 142], [204, 160], [184, 164], [170, 150], [160, 128], [154, 118]]; // left lower chamber cavity
const TV = { x: 118, y: 108, hw: 11, dir: 1 }, MV = { x: 204, y: 97, hw: 11, dir: 1 }, AV = { x: 152, y: 107, hw: 6, dir: -1 };
const SA = [108, 53], AVN = [137, 103];
const ARCH = [[152, 40], [155, 27], [164, 18], [178, 14], [194, 16], [207, 23], [214, 34]];
const HEADS = [[[164, 22], [161, -2]], [[178, 16], [178, -2]], [[192, 18], [195, -2]]];
const TIP = [249, 45];

const inEll = (x, y, e) => ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2 <= 1;
function inPoly(x, y, p) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const muscle = (x, y) => inEll(x, y, RA_M) || inEll(x, y, LA_M) || inPoly(x, y, VMASS) || inPoly(x, y, POUCH_M);
const atria = (x, y) => (inEll(x, y, RA_M) || inEll(x, y, LA_M) || inPoly(x, y, POUCH_M)) && !(x > 142 && x < 162 && y < 110);
const ventricles = (x, y) => inPoly(x, y, VMASS) && y > 104 && !(inEll(x, y, RA_M) || inEll(x, y, LA_M));
function shrink(p, k) { let cx = 0, cy = 0; p.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= p.length; cy /= p.length; return p.map(q => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const ramp = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));

// spots for pooled red cells: in the pouch and the top right of the left upper chamber
const POOL = []; for (let i = 0; POOL.length < 24 && i < 600; i++) { const x = 206 + hash(i, 81) * 52, y = 40 + hash(i, 82) * 46; if ((inPoly(x, y, shrink(POUCH_C, 0.85)) || (inEll(x, y, { x: 200, y: 73, rx: 23, ry: 12 }) && x > 196)) && Math.hypot(x - TIP[0], y - TIP[1]) > 5) POOL.push([x, y]); }
POOL.sort((a, b) => Math.hypot(a[0] - TIP[0], a[1] - TIP[1]) - Math.hypot(b[0] - TIP[0], b[1] - TIP[1]));
// AFib wavelets: many near the lung veins, the rest scattered over both upper chambers
const WAVES = []; for (let i = 0, k = 0; WAVES.length < 20 && k < 800; k++) { let x, y; if (i < 8) { x = 220 + hash(k, 71) * 14; y = 62 + hash(k, 72) * 26; } else { x = 80 + hash(k, 71) * 160; y = 52 + hash(k, 72) * 50; } if (!atria(x, y)) continue; WAVES.push({ x, y, ph: hash(k, 73), sp: 1.1 + hash(k, 74) * 1.5, a0: hash(k, 75) * 6.28 }); i++; }

// ---- the beat: normal rhythm and AFib. The valves into the lower chambers and the valve out are never open together. ----
function normalState(t) {
  const T = 1.6, p = (((t % T) + T) % T) / T;
  return {
    p,
    inlet: p < 0.36 ? 1 : p < 0.40 ? 1 - ramp(0.36, 0.40, p) : p < 0.76 ? 0 : ramp(0.76, 0.80, p),
    outlet: p < 0.42 ? 0 : p < 0.46 ? ramp(0.42, 0.46, p) : p < 0.68 ? 1 : p < 0.72 ? 1 - ramp(0.68, 0.72, p) : 0,
    aWave: p < 0.24 ? p / 0.24 : null, aSq: p < 0.3 ? Math.sin(Math.PI * p / 0.3) : 0,
    av: p >= 0.2 && p < 0.38 ? Math.sin(Math.PI * (p - 0.2) / 0.18) : 0,
    sept: p >= 0.36 && p < 0.46 ? ramp(0.36, 0.46, p) : null,
    vWave: p >= 0.42 && p < 0.6 ? ramp(0.42, 0.6, p) : null,
    vSq: p < 0.42 ? 0 : p < 0.5 ? ramp(0.42, 0.5, p) : p < 0.68 ? 1 : p < 0.76 ? 1 - ramp(0.68, 0.76, p) : 0
  };
}
const IV = [], STARTS = []; let LOOP = 0;
for (let i = 0; i < 24; i++) { STARTS.push(LOOP); const v = 0.7 + hash(i, 91) * 1.3; IV.push(v); LOOP += v; }
function afState(t) {
  const tm = ((t % LOOP) + LOOP) % LOOP; let i = STARTS.length - 1; while (STARTS[i] > tm) i--;
  const u = tm - STARTS[i], iv = IV[i];
  return {
    u, iv,
    inlet: u < 0.04 ? 1 - u / 0.04 : u < 0.46 ? 0 : Math.min(1, (u - 0.46) / 0.04),
    outlet: u < 0.06 ? 0 : u < 0.10 ? (u - 0.06) / 0.04 : u < 0.36 ? 1 : u < 0.40 ? 1 - (u - 0.36) / 0.04 : 0,
    vSq: u < 0.42 ? Math.sin(Math.PI * u / 0.42) : 0,
    inRemain: iv - u, outRemain: 0.36 - u
  };
}

// ---- one small clot travelling: pouch, left upper chamber, valve in, left lower chamber, valve out, main artery, artery to the head ----
const PATH = [[249, 45], [238, 52], [224, 64], [212, 78], [205, 90], [204, 104], [202, 120], [192, 136], [176, 134], [162, 122], [154, 114], [152, 98], [152, 70], [153, 44], [158, 28], [168, 19], [178, 12], [178, -8]];
const GATE = { 4: 'in', 10: 'out' };
const TRAVEL_LOOP = 11;
function travelClot(t) {
  const t0 = t - (((t % TRAVEL_LOOP) + TRAVEL_LOOP) % TRAVEL_LOOP), T = t - t0, dt = 1 / 30;
  let k = 0, f = 0, tau = 0;
  while (tau < T) {
    if (k >= PATH.length - 1) return null;
    if (f === 0 && GATE[k]) { const v = afState(t0 + tau); const open = GATE[k] === 'in' ? v.inlet >= 1 && v.inRemain > 0.2 : v.outlet >= 1 && v.outRemain > 0.14; if (!open) { tau += dt; continue; } }
    const a = PATH[k], b = PATH[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const sp = GATE[k] ? 150 : k >= 11 ? 60 : 32;
    f += sp * dt / L; tau += dt; if (f >= 1) { k++; f = 0; }
  }
  if (k >= PATH.length - 1) return null;
  const a = PATH[k], b = PATH[k + 1];
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0], dy: b[1] - a[1] };
}

// ---------------- drawing ----------------
function heartBg(d, lvl) {
  d.dither(0, 0, W, H, C.black, C.plum, 0.2);
  for (let i = 0; i < 60; i++) d.px(hash(i, 61) * W, hash(i, 62) * H, hash(i, 63) < 0.5 ? C.navy : C.plum);
  // behind the heart: the main artery going down, the lower large vein, the veins from the lungs
  d.thick(214, 32, 224, 70, 12, C.plum); d.thick(214, 32, 224, 70, 7, C.black);
  d.thick(78, 184, 78, 124, 14, C.black); d.thick(78, 184, 78, 124, 12, C.navy); d.R(74, 124, 2, 60, C.blue);
  d.thick(228, 70, 274, 64, 9, C.skin); d.thick(228, 70, 274, 64, 6, C.red); d.thick(228, 70, 274, 64, 2, C.plum);
  d.thick(230, 86, 274, 90, 9, C.skin); d.thick(230, 86, 274, 90, 6, C.red); d.thick(230, 86, 274, 90, 2, C.plum);
  // the heart muscle, shaded from the upper left, with a pale rim on the lit side and a dark rim on the far side
  for (let y = 30; y < H; y++) for (let x = 70; x < 266; x++) {
    if (!muscle(x, y)) continue;
    const sh = (x - 70) / 196 * 0.55 + (y - 34) / 146 * 0.55, b = bay(x, y);
    let c = sh > b + 0.82 ? C.plum : sh > b + 0.42 ? C.brown : C.red;
    if (!muscle(x - 2, y - 2) || !muscle(x - 1, y - 2)) c = C.skin;
    else if (!muscle(x + 1, y) || !muscle(x, y + 1) || !muscle(x - 1, y) || !muscle(x, y - 1)) c = C.plum;
    d.px(x, y, c);
  }
  // groove between upper and lower chambers, and a few muscle fibres
  for (let x = 84; x < 258; x += 2) { const y = x < 146 ? 108 + (x - 84) * 0.02 : 103 - (x - 146) * 0.1; if (muscle(x, y)) d.px(x, y, C.plum); }
  for (let i = 0; i < 26; i++) { const x = 100 + hash(i, 64) * 150, y = 112 + hash(i, 65) * 56; if (ventricles(x, y) && ventricles(x + 4, y + 2) && !inPoly(x, y, RVC) && !inPoly(x, y, LVC)) d.line(x, y, x + 3, y + 2, C.brown); }
  // the cavities: oxygen-poor blood on the right side (blue), oxygen-rich on the left (dark red)
  d.ellipse(RA_C.x, RA_C.y, RA_C.rx, RA_C.ry, C.black); d.ellipse(RA_C.x, RA_C.y, RA_C.rx - 1, RA_C.ry - 1, C.navy);
  d.poly(RVC, C.black); d.poly(shrink(RVC, 0.94), C.navy);
  d.poly(LVC, C.black); d.poly(shrink(LVC, 0.96), C.plum);
  d.ellipse(LA_C.x, LA_C.y, LA_C.rx, LA_C.ry, C.black); d.poly(POUCH_C, C.black);
  d.ellipse(LA_C.x, LA_C.y, LA_C.rx - 1, LA_C.ry - 1, C.plum); d.poly(shrink(POUCH_C, 0.9), C.plum);
  // the openings between upper and lower chambers, where the valves sit
  d.R(TV.x - TV.hw + 1, 100, 2 * TV.hw - 1, 16, C.navy); d.R(MV.x - MV.hw + 1, 86, 2 * MV.hw - 1, 20, C.plum);
  // ridges inside the right upper chamber and the pouch
  for (let a = 0.6; a < 2.6; a += 0.35) d.line(RA_C.x - Math.cos(a) * RA_C.rx, RA_C.y - Math.sin(a) * RA_C.ry, RA_C.x - Math.cos(a) * (RA_C.rx - 4), RA_C.y - Math.sin(a) * (RA_C.ry - 4), C.blue);
  // pooled blood darkens the left upper chamber and the pouch, most of all at the pouch tip
  if (lvl > 0) for (let y = 36; y < 92; y++) for (let x = 172; x < 260; x++) {
    if (!(inEll(x, y, { x: LA_C.x, y: LA_C.y, rx: LA_C.rx - 1, ry: LA_C.ry - 1 }) || inPoly(x, y, shrink(POUCH_C, 0.9)))) continue;
    const D = Math.hypot(x - TIP[0], y - TIP[1]), dens = (lvl / 5) * Math.max(0, Math.min(1, 1.25 - D / 75));
    if (bay(x, y) < dens) d.px(x, y, C.black);
  }
  // the two great veins open into the right upper chamber
  d.R(92, 0, 14, 62, C.black); d.R(93, 0, 12, 62, C.navy); d.R(95, 0, 2, 56, C.blue);
  d.thick(78, 126, 94, 100, 13, C.navy); d.R(72, 120, 12, 8, C.navy);
  // the main artery, its arch and the three arteries to the head
  HEADS.forEach(([a, b]) => d.thick(a[0], a[1], b[0], b[1], 7, C.skin));
  for (let i = 0; i + 1 < ARCH.length; i++) d.thick(ARCH[i][0], ARCH[i][1], ARCH[i + 1][0], ARCH[i + 1][1], 16, C.skin);
  d.R(144, 38, 17, 70, C.skin);
  HEADS.forEach(([a, b]) => d.thick(a[0], a[1], b[0], b[1], 3, C.plum));
  for (let i = 0; i + 1 < ARCH.length; i++) d.thick(ARCH[i][0], ARCH[i][1], ARCH[i + 1][0], ARCH[i + 1][1], 11, C.plum);
  d.R(147, 38, 11, 71, C.plum); d.R(147, 40, 1, 66, C.red); d.R(157, 40, 1, 66, C.brown);
  for (let i = 0; i + 1 < ARCH.length; i++) d.thick(ARCH[i][0] - 3, ARCH[i][1] - 3, ARCH[i + 1][0] - 3, ARCH[i + 1][1] - 3, 1, C.white);
  // the wiring: natural pacemaker, AV node, and the paths down the wall between the lower chambers (drawn dim)
  d.thick(AVN[0], AVN[1], 150, 112, 1, C.brown); d.line(150, 112, 152, 150, C.brown); d.line(152, 150, 176, 168, C.brown); d.line(176, 168, 232, 132, C.brown); d.line(150, 128, 132, 150, C.brown); d.line(132, 150, 110, 132, C.brown);
  d.disc(SA[0], SA[1], 2, C.amber); d.disc(AVN[0], AVN[1], 2, C.amber);
}

function valve(d, v, open) {
  const { x, y, hw, dir } = v, o = Math.max(0, Math.min(1, open));
  const ex = hw * 0.15 + (hw - 2 - hw * 0.15) * o, ey = dir * (1 + (hw - 1) * o);
  d.R(x - hw - 1, y - 1, 2, 3, C.skin); d.R(x + hw, y - 1, 2, 3, C.skin);
  d.thick(x - hw, y, x - ex, y + ey, 2, C.white); d.thick(x + hw, y, x + ex, y + ey, 2, C.white);
}
function chevron(d, x, y, dir, c) { for (let i = -3; i <= 3; i++) { d.px(x + i, y - dir * (3 - Math.abs(i)), c); d.px(x + i, y - dir * (3 - Math.abs(i)) - dir, c); } }
function clot(d, x, y, r, thin) {
  x = Math.round(x); y = Math.round(y);
  if (thin) { for (let k = 0; k < 20; k++) if (k % 2 === 0) { const a = k * Math.PI / 10; d.px(x + Math.cos(a) * r, y + Math.sin(a) * r, C.lgrey); } return; }
  d.disc(x, y, r + 1, C.skin); d.disc(x, y, r, C.black); d.disc(x - 1, y - 1, Math.max(1, r - 2), C.plum);
  if (r >= 3) { d.line(x - r + 1, y - 1, x + r - 2, y + 1, C.lgrey); d.line(x - 1, y - r + 1, x + 1, y + r - 1, C.lgrey); d.px(x + 1, y - 1, C.red); d.px(x - 2, y + 1, C.red); }
  else { d.px(x, y, C.lgrey); }
}
function helper(d, x, y, cap) {
  x = Math.round(x); y = Math.round(y);
  if (cap) { d.rrect(x - 5, y + 1, 11, 9, 2, C.cyan, C.navy); d.R(x - 2, y + 3, 5, 1, C.white); d.disc(x, y - 3, 4, C.white); d.R(x - 2, y - 4, 5, 2, C.navy); d.px(x + 1, y - 4, C.cyan); d.R(x - 4, y - 7, 9, 1, C.yellow); d.px(x - 3, y + 10, C.black); d.px(x + 3, y + 10, C.black); return; }
  d.rrect(x - 3, y + 1, 7, 6, 1, C.cyan, C.navy); d.disc(x, y - 2, 3, C.white); d.R(x - 1, y - 3, 3, 1, C.navy); d.px(x - 2, y + 7, C.black); d.px(x + 2, y + 7, C.black);
}
function dottedLeader(d, x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i += 2) d.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, C.lgrey); d.disc(x1, y1, 1, C.white); }

function drawElectric(d, t, st, mode) {
  if (mode === 'normal') {
    if (st.aWave !== null) { const r = 6 + st.aWave * 130; for (let k = 0; k < 90; k++) { const a = k * Math.PI * 2 / 90; for (const rr of [r, r - 2]) { const x = SA[0] + Math.cos(a) * rr, y = SA[1] + Math.sin(a) * rr; if (atria(x, y)) d.px(x, y, rr === r ? C.yellow : C.amber); } } d.disc(SA[0], SA[1], 3, C.yellow); }
    if (st.av > 0) { d.disc(AVN[0], AVN[1], 2 + Math.round(st.av * 2), C.amber); d.disc(AVN[0], AVN[1], 2, C.yellow); }
    if (st.sept !== null) { const y = 112 + st.sept * 38; d.line(AVN[0], AVN[1], 150, 112, C.yellow); d.line(150, 112, 150 + (y - 112) / 19, y, C.yellow); }
    if (st.vWave !== null) { const r = 4 + st.vWave * 110; for (let k = 0; k < 90; k++) { const a = k * Math.PI * 2 / 90; const x = 152 + Math.cos(a) * r, y = 150 + Math.sin(a) * r; if (ventricles(x, y)) d.px(x, y, C.yellow); } d.line(150, 112, 152, 150, C.yellow); d.line(152, 150, 176, 168, C.yellow); d.line(176, 168, 232, 132, C.yellow); d.line(150, 128, 132, 150, C.yellow); d.line(132, 150, 110, 132, C.yellow); }
  } else {
    WAVES.forEach((w, i) => {
      const life = ((t * w.sp + w.ph) % 1 + 1) % 1; if (life > 0.6) return;
      const r = 2 + life * 11, c = life < 0.3 ? C.yellow : C.amber;
      for (let k = 0; k < 9; k++) { const a = w.a0 + k * 0.22; const x = w.x + Math.cos(a) * r, y = w.y + Math.sin(a) * r; if (atria(x, y)) d.px(x, y, c); }
    });
    const flick = d.reduce ? 1 : hash(Math.floor(t * 14), 3);
    if (st.u < 0.06 || flick > 0.75) d.disc(AVN[0], AVN[1], 3, C.amber);
    if (st.u < 0.12) { d.line(AVN[0], AVN[1], 150, 112, C.yellow); d.line(150, 112, 152, 150, C.yellow); }
    // the upper chamber walls quiver
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + t, e = k % 2 ? LA_C : RA_C; d.px(e.x + Math.cos(a) * (e.rx + 1) + d.wob(k, t, 1, 23), e.y + Math.sin(a) * (e.ry + 1), C.skin); }
  }
}

function drawHeart(d, s, t, mode) {
  const tt = d.reduce ? (mode === 'normal' ? 0.29 : 0.25) : t;
  const st = mode === 'normal' ? normalState(tt) : afState(tt);
  // the lower chambers squeeze: the walls thicken
  if (st.vSq > 0.05) { d.poly(LVC, C.red); d.poly(shrink(LVC, 1 - 0.16 * st.vSq), C.plum); d.poly(RVC, C.red); d.poly(shrink(RVC, 1 - 0.16 * st.vSq), C.navy); }
  if (mode === 'normal' && st.aSq > 0.05) { const k = 0.12 * st.aSq; d.ellipse(RA_C.x, RA_C.y, RA_C.rx, RA_C.ry, C.red); d.ellipse(RA_C.x, RA_C.y, RA_C.rx * (1 - k), RA_C.ry * (1 - k), C.navy); d.ellipse(LA_C.x, LA_C.y, LA_C.rx, LA_C.ry, C.red); d.ellipse(LA_C.x, LA_C.y, LA_C.rx * (1 - k), LA_C.ry * (1 - k), C.plum); }
  // the valves
  valve(d, TV, st.inlet); valve(d, MV, st.inlet); valve(d, AV, st.outlet);
  // pale arrows of blood flow, normal rhythm only
  if (mode === 'normal') {
    if (st.inlet >= 1) { const o = d.reduce ? 4 : Math.floor((t * 20) % 8); chevron(d, TV.x, TV.y + 6 + o, -1, C.lgrey); chevron(d, MV.x, MV.y + 6 + o, -1, C.lgrey); }
    if (st.outlet >= 1) { const o = d.reduce ? 10 : Math.floor((t * 40) % 40); chevron(d, 152, 92 - o, 1, C.lgrey); }
  }
  drawElectric(d, tt, st, mode);
  // pooled red cells (sluggish) and the clot at the pouch tip
  if (mode !== 'normal') {
    const tr = mode === 'travel' ? 70 : s.trouble;
    const n = Math.min(POOL.length, Math.ceil(tr / 5));
    for (let i = 0; i < n; i++) d.sprite.redCell(POOL[i][0] + d.wob(i, t, 0.6, 0.5), POOL[i][1] + d.wob(i + 4, t, 0.6, 0.4), 2);
    if (tr >= 45) clot(d, TIP[0], TIP[1], Math.min(5, 2 + Math.floor((tr - 45) / 15)), s && s.sub && s.sub.thin);
    if (mode === 'travel' || (s && s.outcome === 'lost')) {
      const c = d.reduce ? { x: 152, y: 62, dx: 0, dy: -1 } : travelClot(t);
      if (c) { clot(d, c.x, c.y, 3, s && s.sub && s.sub.thin); const L = Math.hypot(c.dx, c.dy) || 1, ux = c.dx / L, uy = c.dy / L; const ax = c.x + ux * 8, ay = c.y + uy * 8; d.line(ax, ay, ax - ux * 3 - uy * 3, ay - uy * 3 + ux * 3, C.white); d.line(ax, ay, ax - ux * 3 + uy * 3, ay - uy * 3 - ux * 3, C.white); }
    }
  }
}

function drawMain(d, s, t) {
  drawHeart(d, s, t, 'af');
  // the Trail crew (game characters, not part of the body)
  const crewT = d.since('crew');
  const happy = s.outcome === 'cleared';
  for (let i = 0; i < s.crew; i++) {
    const hx = 272 + (i % 4) * 12, hy = 138 + (Math.floor(i / 4) % 3) * 14;
    let x = hx, y = hy;
    if (crewT < 2.4) { const g = POOL[i % POOL.length]; const k = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (g[0] - hx) * k; y = hy + (g[1] - 3 - hy) * k; }
    helper(d, x + d.wob(i, t, 0.8, 2), y + d.wob(i + 7, t, 0.8, 2.4), false);
  }
  helper(d, 292, 118 + d.wob(0, t, 1.5, 2), true);
  if (happy || s.called) { d.px(290, 122, C.red); d.px(291, 123, C.red); d.px(292, 123, C.red); d.px(293, 122, C.red); }
  if (d.since('look') < 1.6) d.ring(TIP[0] - 8, TIP[1] + 8, 12 + Math.floor(d.since('look') * 6) % 5, C.yellow);
  dottedLeader(d, 62, 12, 96, 18); dottedLeader(d, 62, 170, 73, 166); dottedLeader(d, 274, 30, 252, 38);
  if (s.trouble >= 45) dottedLeader(d, 266, 47, 254, 46);
}

const mainLabels = (s) => {
  const L = [
    { x: 4, y: 8, text: 'upper large vein', align: 'l' }, { x: 4, y: 15, text: '(superior vena cava)', align: 'l' },
    { x: 4, y: 166, text: 'lower large vein', align: 'l' }, { x: 4, y: 173, text: '(inferior vena cava)', align: 'l' },
    { x: 316, y: 30, text: 'pouch (left atrial appendage)', align: 'r' },
    { x: 196, y: 84, text: 'left upper chamber' },
    { x: 278, y: 64, text: 'veins from', align: 'l' }, { x: 278, y: 71, text: 'the lungs', align: 'l' }
  ];
  if (s && s.trouble >= 45 && !s.outcome) L.push({ x: 268, y: 47, text: s.sub && s.sub.thin ? 'clot less likely' : 'clot', align: 'l' });
  return L;
};
const normalLabels = () => [
  { x: 4, y: 40, text: 'natural pacemaker', align: 'l' }, { x: 4, y: 47, text: '(SA node)', align: 'l' },
  { x: 4, y: 90, text: 'AV node', align: 'l' }, { x: 4, y: 97, text: '(signal slows here)', align: 'l' },
  { x: 268, y: 104, text: 'valve into the', align: 'l' }, { x: 268, y: 111, text: 'lower chamber', align: 'l' },
  { x: 4, y: 140, text: 'valve out to', align: 'l' }, { x: 4, y: 147, text: 'the main artery', align: 'l' }
];
const travelLabels = () => [
  { x: 200, y: 5, text: 'arteries to the head and brain', align: 'l' },
  { x: 318, y: 14, text: 'a clot can travel to the brain', align: 'r' },
  { x: 4, y: 60, text: 'main artery (aorta)', align: 'l' },
  { x: 318, y: 30, text: 'pouch, with a clot', align: 'r' },
  { x: 268, y: 104, text: 'valve into the', align: 'l' }, { x: 268, y: 111, text: 'lower chamber', align: 'l' },
  { x: 4, y: 140, text: 'valve out to', align: 'l' }, { x: 4, y: 147, text: 'the main artery', align: 'l' }
];

Trail.addCase({
  id: 'afib', order: 70, group: 'Heart',
  title: "Ruth's uneven heartbeat",
  place: 'The heart',
  patient: { name: 'Ruth', age: 67, hair: C.lgrey, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'Pooled blood', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 1, verb: 'Send the helpers',
    fact: { t: 'The blood pools because not enough of it is pumped out of the upper chambers.', src: ['S1', 'S2'] },
    text: 'Your helpers dive into the pouch and push the pooled blood back toward the valve. Remember, they are game characters, not part of the body.' },
  energy: { name: "Ruth's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Ruth rests for a day. Energy comes back, and one more helper joins your crew.',
  status: (s) => [{ t: "Ruth's heart beats irregularly, and sometimes much faster than normal.", src: ['S2'] }]
    .concat(s.sub.thin ? [{ t: 'With the blood thinner, blood still pools, but a clot is less likely to form.', src: ['S4', 'S6'] }] : []),
  intro: [
    { scene: 'normal', t: [
      { t: 'Ruth, age 67, has a heart that beats irregularly, and sometimes much faster than normal.', src: ['S2'] },
      { t: 'First, a normal beat to compare with.' },
      { t: 'Each beat starts with an electrical signal from the natural pacemaker, the SA node, in the right upper chamber.', src: ['S3', 'S5'], cls: 'fact' },
      { t: 'The signal spreads across both upper chambers in one smooth wave, and they squeeze blood down into the lower chambers.', src: ['S3', 'S5', 'S7'], cls: 'fact' }] },
    { scene: 'normal', t: [
      { t: 'At the AV node the signal slows down slightly, so the lower chambers can finish filling with blood. Then they squeeze blood out of the heart.', src: ['S5'], cls: 'fact' },
      { t: 'The valves keep blood flowing one way. While the lower chambers squeeze, the valves into them are shut and the valve out to the main artery is open; while they refill, it is the other way round.', src: ['S5', 'S8'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: "This is Ruth's heart today. The rhythm is wrong, and dark, still blood is gathering in the pouch of the left upper chamber." },
      { t: 'Oxygen-poor blood from the body comes into the right upper chamber through two large veins, the superior and inferior vena cava.', src: ['S8'], cls: 'fact' },
      { t: 'You lead the Trail crew, a team of tiny helpers. They are game characters, not part of the body. Find out what is wrong, keep the pooled blood down, and make the call.' }] },
    { scene: 'travel', t: [
      { t: 'Why the pooled blood matters:' },
      { t: 'Pooled blood can clot, which can be very dangerous.', src: ['S1'], cls: 'fact' },
      { t: 'A clot can be pumped out of the heart to the brain. There it blocks the blood supply, and that is a stroke.', src: ['S1'], cls: 'fact' }] }
  ],
  clues: [
    { t: 'The beat does not start with one smooth wave from the natural pacemaker. Unusual electrical signals in the upper chambers interrupt it.', src: ['S3', 'S5'] },
    { t: 'These signals often start where the veins from the lungs join the left upper chamber.', src: ['S7'] },
    { t: 'The electrical activity is fast and chaotic, and the upper chambers quiver instead of squeezing.', src: ['S1', 'S7'] },
    { t: 'The lower chambers beat irregularly, and not enough blood is pumped out of the upper chambers, so blood pools there.', src: ['S1', 'S2', 'S7'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor draws the pouch for you: a small sac in the muscle wall of the left upper chamber.', src: ['S4'] },
      { t: 'In AFib it is the most common place for a clot to form.', src: ['S7'] },
      { t: 'Pooled blood can clot, which can be very dangerous.', src: ['S1'] },
      { t: 'The doctor can now talk with you about a blood thinner.' }
    ],
    inset(d, s, t, cx, cy, r) {
      d.R(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.red);
      for (let i = 0; i < 40; i++) d.line(cx - r + hash(i, 101) * 2 * r, cy - r + hash(i, 102) * 2 * r, cx - r + hash(i, 101) * 2 * r + 4, cy - r + hash(i, 102) * 2 * r + 2, C.brown);
      d.ellipse(cx - 2, cy + 2, 36, 19, C.skin); d.ellipse(cx - 2, cy + 2, 34, 17, C.plum);
      d.ellipse(cx - 2, cy + 2, 34, 17, C.plum); for (let y = -16; y <= 16; y++) for (let x = 0; x < 34; x++) { const X = cx - 2 + x, Y = cy + 2 + y; if ((x / 34) ** 2 + (y / 17) ** 2 <= 1 && bay(X, Y) < x / 40) d.px(X, Y, C.black); }
      for (let i = 0; i < 16; i++) d.sprite.redCell(cx + 4 + hash(i, 103) * 20 + d.wob(i, t, 0.5, 0.6), cy - 8 + hash(i, 104) * 20, 3);
      clot(d, cx + 24, cy + 2, s && s.sub && s.sub.thin ? 9 : 8, s && s.sub && s.sub.thin);
    },
    insetLabel: 'the pouch, enlarged: pooled blood'
  },
  tools: [{
    id: 'thin', label: 'Try a blood thinner', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.thin = true; api.sfx('event');
      return [
        { t: 'A blood thinner works on clotting, not on the heartbeat: the upper chambers still quiver and blood still pools.', src: ['S4', 'S6'], cls: 'fact' },
        { t: "It slows the body's process of making clots, so a clot is less likely to form in the pooled blood.", src: ['S4', 'S6'], cls: 'fact' },
        { t: 'It can stop a clot from getting bigger, but it does not break up a clot that is already there.', src: ['S6'], cls: 'fact' },
        { t: 'It lowers the risk of a stroke. Bleeding is its most common side effect.', src: ['S4', 'S6', 'S7'], cls: 'fact' },
        { t: 'Whether Ruth takes one is the doctor\'s decision. Your helpers keep working.' }
      ];
    }
  }],
  call: {
    label: 'Name the trouble', q: "What is wrong with Ruth's heart?",
    options: [
      { label: 'Atrial fibrillation (AFib)', correct: true, why: 'Right. Unusual signals make the electrical activity in the upper chambers fast and chaotic, the upper chambers quiver, and blood pools.', src: ['S1', 'S3', 'S7'] },
      { label: 'A normal rhythm', why: 'Not this time. In a normal rhythm each beat starts at the natural pacemaker and spreads in one smooth wave. Your scouts found chaotic waves.', src: ['S3', 'S5', 'S7'] },
      { label: 'A signal stuck at the AV node', why: 'Not this time. The AV node does slow the signal slightly, so the lower chambers can finish filling, but the trouble starts in the upper chambers.', src: ['S3', 'S5'] },
      { label: 'A stroke', why: 'Not this time. A stroke is when a clot pumped out of the heart blocks the blood supply to the brain. Ruth\'s trouble is still in the heart.', src: ['S1'] }
    ],
    right: 'Your helpers know what they are up against now. They work twice as hard.'
  },
  events: [
    { t: 'Ruth sleeps badly. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Ruth takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A new helper arrives at the trail camp. Helpers +1.', fx: s => { s.crew += 1; } },
    { t: 'A burst of unusual signals starts where the veins from the lungs join the left upper chamber. Pooled blood +6.', src: ['S3', 'S7'], fx: s => { s.trouble += 6; } },
    { t: "Ruth's upper and lower chambers do not work together as they should.", src: ['S2'] },
    { t: 'The blood in the pouch is very still today. Pooled blood can clot, which can be very dangerous.', src: ['S1'], when: s => s.trouble > 50 }
  ],
  win: [{ t: "Your helpers have pushed the pooled blood back in the pouch. They head back to camp." }],
  lose: [
    { t: 'The pooled blood fills the pouch, and your helpers cannot keep up.' },
    { t: 'Pooled blood can clot. A clot can be pumped out of the heart to the brain, where it blocks the blood supply: that is a stroke.', src: ['S1'] }
  ],
  time: [{ t: 'Day ten, and blood is still pooling in the pouch. Ruth goes back to the doctor.' }],
  debrief: [
    { t: 'In a normal beat, the signal starts at the natural pacemaker and spreads across both upper chambers in one smooth wave.', src: ['S3', 'S5', 'S7'] },
    { t: 'In AFib, unusual electrical signals in the upper chambers interrupt the normal beat. They often start where the veins from the lungs join the left upper chamber.', src: ['S3', 'S7'] },
    { t: 'The electrical activity is fast and chaotic, and the upper chambers quiver instead of squeezing.', src: ['S1', 'S7'] },
    { t: 'The lower chambers beat irregularly, and the upper and lower chambers do not work together.', src: ['S2', 'S7'] },
    { t: 'Not enough blood is pumped out of the upper chambers, so blood pools there.', src: ['S1', 'S2'] },
    { t: 'Pooled blood can clot. The most common place is the pouch in the wall of the left upper chamber (the left atrial appendage).', src: ['S1', 'S4', 'S7'] },
    { t: 'A clot can be pumped out of the heart to the brain. There it blocks the blood supply, and that is a stroke.', src: ['S1'] },
    { t: 'A blood thinner slows the body\'s process of making clots and lowers the risk of a stroke, but it does not break up a clot that is already there.', src: ['S4', 'S6', 'S7'] }
  ],
  realLife: "In real life, a doctor decides what is needed. Ruth's helpers are game characters; this case only shows how AFib, pooled blood and clots work.",
  scenes: {
    main: { bg: (d, s) => heartBg(d, Math.min(5, Math.floor((s ? s.trouble : 30) / 20))), bgKey: (s) => 'p' + Math.min(5, Math.floor(s.trouble / 20)), draw: drawMain, labels: mainLabels },
    normal: { bg: (d) => heartBg(d, 0), draw: (d, s, t) => { drawHeart(d, s, t, 'normal'); dottedLeader(d, 56, 44, SA[0], SA[1]); dottedLeader(d, 70, 94, AVN[0] - 2, AVN[1]); dottedLeader(d, 266, 107, MV.x + MV.hw, MV.y); dottedLeader(d, 50, 143, AV.x - 4, AV.y); }, labels: normalLabels },
    travel: { bg: (d) => heartBg(d, 4), draw: (d, s, t) => { drawHeart(d, s, t, 'travel'); dottedLeader(d, 58, 60, 146, 64); dottedLeader(d, 266, 107, MV.x + MV.hw, MV.y); dottedLeader(d, 50, 143, AV.x - 4, AV.y); dottedLeader(d, 270, 34, 254, 42); }, labels: travelLabels }
  }
});
})();
