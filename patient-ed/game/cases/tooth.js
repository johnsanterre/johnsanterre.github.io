// Case: Rosa's back tooth (tooth decay: plaque bacteria, sugar, acid and the enamel).
// Facts come from ../../tooth-decay/SOURCES.md only. Notes and the sentence table: ../notes/tooth.md.
(function () {
const C = Trail.C;

const SOURCES = {
  NIDCR: { t: 'Tooth Decay', org: 'National Institute of Dental and Craniofacial Research (NIDCR, NIH)', date: 'last reviewed September 2025', url: 'https://www.nidcr.nih.gov/health-info/tooth-decay' },
  PROC: { t: 'The Tooth Decay Process: How to Reverse It and Avoid a Cavity', org: 'National Institute of Dental and Craniofacial Research (NIDCR, NIH)', date: 'last reviewed January 2025', url: 'https://www.nidcr.nih.gov/health-info/tooth-decay/more-info/tooth-decay-process' },
  CDC: { t: 'About Cavities (Tooth Decay)', org: 'Centers for Disease Control and Prevention', date: '2024-05-15', sec: 'Overview and Risk factors', url: 'https://www.cdc.gov/oral-health/about/cavities-tooth-decay.html' },
  MLP: { t: 'Tooth Decay (health topic; summary credited to NIDCR)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2022-11-16', url: 'https://medlineplus.gov/toothdecay.html' },
  NHS: { t: 'Tooth decay', org: 'NHS (nhs.uk)', date: 'reviewed 2025-08-13', url: 'https://www.nhs.uk/conditions/tooth-decay/' },
  TK4: { t: 'Delivering better oral health: an evidence-based toolkit for prevention', org: 'Department of Health and Social Care, Welsh Government, Department of Health Northern Ireland, NHS England (GOV.UK)', date: 'updated 2025-09-10', sec: 'Chapter 4: dental caries', url: 'https://www.gov.uk/government/publications/delivering-better-oral-health-an-evidence-based-toolkit-for-prevention/chapter-4-dental-caries' },
  TK10: { t: 'Delivering better oral health: an evidence-based toolkit for prevention', org: 'Department of Health and Social Care, Welsh Government, Department of Health Northern Ireland, NHS England (GOV.UK)', date: 'updated 2025-09-10', sec: 'Chapter 10: healthier eating (the Stephan curve, figure 10.2)', url: 'https://www.gov.uk/government/publications/delivering-better-oral-health-an-evidence-based-toolkit-for-prevention/chapter-10-healthier-eating' }
};

const MAX = 100;
// ---------------- the main scene: the enamel surface, much enlarged ----------------
// Saliva at the top, the plaque film of bacteria in the middle, the enamel's mineral rods below, dentine at the foot.
const ET = 104, DENT = 158, ROD = 12;
const plaqueTop = x => 60 + Math.round(3 * Math.sin(x / 11) + 2 * Math.sin(x / 5));
const trOf = s => (s && s.trouble !== undefined ? Math.max(0, Math.min(1, s.trouble / MAX)) : 0.3);
const bucket = s => Math.round(trOf(s) * 20);

function mainBg(d, s) {
  const tr = bucket(s) / 20, lost = s && s.outcome === 'lost';
  d.R(0, 0, d.W, d.H, C.grey); // a base under everything, so no pixel of the cached picture is left transparent
  // saliva
  d.dither(0, 0, d.W, 70, C.navy, C.blue, 0.2);
  for (let i = 0; i < 5; i++) { const y0 = 9 + i * 11; for (let x = 0; x < d.W; x++) if ((x + i * 17) % 46 < 24) d.px(x, y0 + Math.round(1.5 * Math.sin((x + i * 23) / 8)), C.blue); }
  // plaque: a khaki film with an uneven top
  for (let x = 0; x < d.W; x++) { const top = plaqueTop(x); d.dither(x, top, 1, ET + 3 - top, C.olive, C.yellow, 0.55); d.px(x, top, C.yellow); d.px(x, top + 1, C.yellow); }
  // strands in the film
  for (let i = 0; i < 26; i++) { const x = 6 + d.hash(i, 51) * 300, y = 70 + d.hash(i, 52) * 26; for (let k = 0; k < 9; k++) d.px(x + k, y + Math.round(Math.sin(k / 1.6 + i)), C.olive); }
  // enamel rods of mineral, side-on
  for (let x0 = -4; x0 < d.W; x0 += ROD) {
    const t0 = ET;
    d.R(x0 + 1, t0 + 2, ROD - 2, DENT - t0 - 2, C.white); d.R(x0 + 2, t0 + 1, ROD - 4, 1, C.white); d.R(x0 + 3, t0, ROD - 6, 1, C.white);
    d.R(x0 + ROD - 3, t0 + 3, 2, DENT - t0 - 3, C.lgrey); d.R(x0, t0 + 3, 1, DENT - t0 - 3, C.grey);
    for (let y = t0 + 8; y < DENT - 2; y += 7) d.R(x0 + 3, y, ROD - 7, 1, C.lgrey);
  }
  // mineral loss: a dull, porous zone in the enamel under the plaque, wider and deeper as the loss grows
  const [cx, rx, ry] = zone(tr);
  if (tr > 0.02) for (let y = ET; y < Math.min(DENT, ET + ry); y++) {
    const w = rx * Math.sqrt(Math.max(0, 1 - ((y - ET) / ry) ** 2));
    for (let x = Math.max(0, Math.round(cx - w)); x <= Math.min(d.W - 1, Math.round(cx + w)); x++) {
      const m = ((x + 4) % ROD + ROD) % ROD; if (m < 1 || m > 8) continue; // rod bodies only, so the rods stay readable
      const near = 1 - (y - ET) / ry, edge = Math.abs(x - cx) / Math.max(1, w), dens = (0.45 + 0.5 * near) * (1 - 0.4 * edge);
      if ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < dens) d.px(x, y, C.lgrey);
    }
    // a few pits, mostly near the surface
    if ((y - ET) % 2 === 0) for (let i = 0; i < 5; i++) { const h = d.hash(y * 13 + i, 9); if (h < 0.75 * (1 - (y - ET) / ry)) { const x = Math.round(cx + (d.hash(y * 13 + i, 10) - 0.5) * 2 * w * 0.85); d.R(x, y, 2, 2, C.grey); } }
  }
  // the rod tops wear down in the middle of the zone
  if (tr > 0.15) for (let x = Math.round(cx - rx * 0.7); x <= Math.round(cx + rx * 0.7); x++) { const k = 1 - Math.abs(x - cx) / (rx * 0.7), dd = Math.round(k * tr * 4 * (0.6 + 0.4 * d.hash(x, 12))); if (dd > 0) d.dither(x, ET, 1, dd, C.olive, C.yellow, 0.55); }
  // a hole only once the case is lost: a cavity is permanent, so the picture never shows one that could go away
  if (lost) {
    for (let y = ET; y <= ET + 24; y++) { const w = Math.round(32 * Math.sqrt(Math.max(0, 1 - ((y - ET) / 24) ** 2))); d.R(cx - w - 2, y, 2 * w + 5, 1, C.brown); }
    for (let y = ET; y <= ET + 21; y++) { const w = Math.round(29 * Math.sqrt(Math.max(0, 1 - ((y - ET) / 21) ** 2))); d.dither(cx - w, y, 2 * w + 1, 1, C.olive, C.yellow, 0.55); }
    d.sprite.bacterium(cx - 16, ET + 6); d.sprite.bacterium(cx + 2, ET + 11); d.disc(cx - 6, ET + 15, 2, C.green); d.disc(cx - 1, ET + 16, 2, C.green);
  }
  // dentine
  d.R(0, DENT, d.W, 1, C.amber);
  d.dither(0, DENT + 1, d.W, d.H - DENT - 1, C.skin, C.amber, 0.25);
  for (let x = 4; x < d.W; x += 9) for (let y = DENT + 3; y < d.H; y += 3) d.px(x + ((y >> 2) & 1), y, C.brown);
  // bacteria stuck in the film: rods and chains of round ones
  for (let i = 0; i < 9; i++) { const [x, y] = rodSpot(d, i); d.sprite.bacterium(x, y, { flip: i % 2 }); }
  for (let i = 0; i < 7; i++) { const [x, y] = cocSpot(d, i); for (let k = 0; k < 3; k++) { d.disc(x + k * 5, y + (k % 2), 3, C.dgreen); d.disc(x + k * 5, y + (k % 2), 2, C.green); d.px(x + k * 5 - 1, y + (k % 2) - 1, C.yellow); } }
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const zone = tr => [160, 14 + 104 * tr, 3 + 36 * tr];
function rodSpot(d, i) { return [14 + (i * 34 + Math.round(d.hash(i, 61) * 14)) % 290, 72 + Math.round(d.hash(i, 62) * 16)]; }
function cocSpot(d, i) { return [30 + (i * 43 + Math.round(d.hash(i, 63) * 12)) % 270, 86 + Math.round(d.hash(i, 64) * 8)]; }
function acidSpot(d, i) { const x = 6 + d.hash(i, 71) * 306; const top = plaqueTop(Math.round(x)); return [x, top + 5 + d.hash(i, 72) * (ET - top - 9)]; }

// A drop of saliva: our own character. o: {captain, happy}
function drop(d, x, y, r, o) {
  o = o || {}; x = Math.round(x); y = Math.round(y);
  d.disc(x, y, r + 1, C.white); d.poly([[x - r, y - 1], [x + r, y - 1], [x, y - r - 6]], C.white);
  d.disc(x, y, r, C.cyan); d.poly([[x - r + 1, y - 1], [x + r - 1, y - 1], [x, y - r - 4]], C.cyan);
  d.R(x - r + 2, y + r - 1, 2 * r - 3, 1, C.blue); d.px(x + r - 1, y + 1, C.blue); d.px(x + r - 1, y + 2, C.blue);
  d.px(x - r + 2, y - 2, C.white); d.px(x - r + 2, y - 1, C.white);
  d.R(x - 2, y, 1, 2, C.black); d.R(x + 2, y, 1, 2, C.black);
  if (o.happy) { d.px(x - 1, y + 3, C.plum); d.px(x, y + 4, C.plum); d.px(x + 1, y + 3, C.plum); }
  if (o.captain) { d.R(x - 3, y - r - 2, 7, 2, C.red); d.R(x - 2, y - r - 3, 5, 1, C.red); d.px(x + 2, y - r - 2, C.yellow); }
}
function crystal(d, x, y, c) { x = Math.round(x); y = Math.round(y); d.R(x - 1, y - 1, 3, 3, c || C.white); d.px(x, y - 2, c || C.white); d.px(x, y + 2, c || C.white); d.px(x - 2, y, C.lgrey); d.px(x + 2, y, C.lgrey); }

function drawMain(d, s, t) {
  const tr = trOf(s), crewT = d.since('crew');
  const k = crewT < 2.4 ? (crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2) : 0;
  // sugar falling through the saliva, after a sugary event
  const st = s.sub.sugarT;
  if (!d.reduce && st !== undefined && t - st < 3) for (let i = 0; i < 10; i++) {
    const y = -6 + (t - st) * 32 + d.hash(i, 92) * 22, x = 30 + d.hash(i, 91) * 260 + 3 * Math.sin(t * 3 + i);
    if (y < plaqueTop(Math.round(x)) + 2) { d.R(x - 1, y - 1, 4, 4, C.lgrey); d.R(x - 1, y - 1, 3, 3, C.white); }
  }
  // acid in the plaque: more when more minerals are being lost; thinned while the crew washes over
  const nA = Math.round(tr * 34 * (crewT < 2.4 ? 1 - 0.7 * Math.min(1, crewT / 1.2) : 1));
  for (let i = 0; i < nA; i++) { const [x, y] = acidSpot(d, i); const xx = x + d.wob(i, t, 1, 2.2), yy = y + d.wob(i + 4, t, 1, 1.7); d.R(xx, yy, 3, 3, C.red); d.px(xx + 1, yy + 1, C.plum); }
  // minerals: leaving the enamel, or sinking back in while the crew is at work
  const nM = 2 + Math.round(tr * 8);
  for (let i = 0; i < nM; i++) {
    const x = 128 + (d.hash(i, 82) - 0.5) * (40 + 190 * tr);
    if (crewT < 2.4) { const u = Math.min(1, crewT / 2); crystal(d, x, ET - 30 + u * 34 + d.hash(i, 83) * 6, C.white); }
    else { const u = d.reduce ? d.hash(i, 81) : (t * 0.22 + d.hash(i, 81)) % 1; crystal(d, x + 2 * Math.sin(u * 6 + i), ET - u * 40, C.white); }
  }
  // the crew: drops of saliva
  for (let i = 0; i < s.crew; i++) {
    const hx = 52 + (i * 41) % 252, hy = 24 + (i % 3) * 9;
    const x = hx + (hx > 160 ? -8 : 8) * k, y = hy + (plaqueTop(hx) - 6 - hy) * k;
    drop(d, x + d.wob(i, t, 1, 1.8), y + d.wob(i + 7, t, 1, 2.1), 4, { happy: s.outcome === 'cleared' });
  }
  drop(d, 22, 34 + d.wob(0, t, 2, 2), 7, { captain: true, happy: s.outcome === 'cleared' || s.called });
  if (d.since('look') < 1.6) { const sp = s.clueI <= 1 ? rodSpot(d, 4) : s.clueI === 2 ? acidSpot(d, 0) : [150, ET + 6]; d.ring(sp[0] + (s.clueI <= 1 ? 6 : 1), sp[1] + (s.clueI <= 1 ? 3 : 1), 10 + Math.floor(d.since('look') * 6) % 5, C.yellow); }
}
const mainLabels = (s) => [
  { x: 316, y: 8, text: 'saliva', align: 'r' },
  { x: 316, y: 58, text: 'plaque: a sticky film of bacteria', align: 'r' },
  { x: 316, y: 128, text: 'enamel: mineral, the hard outer layer', align: 'r' },
  { x: 316, y: 172, text: 'dentine', align: 'r' }
].concat(s && s.outcome === 'lost' ? [{ x: 160, y: 140, text: 'a cavity' }] : (s && s.trouble > 12 ? [{ x: 160, y: Math.min(150, Math.round(ET + zone(trOf(s))[2] + 6)), text: 'minerals lost here' }] : []));

// ---------------- the tooth scene: a back tooth cut in half ----------------
const CROWN = [[70, 96], [66, 72], [67, 52], [74, 38], [86, 30], [98, 33], [110, 42], [122, 33], [134, 30], [146, 38], [153, 52], [154, 72], [150, 96]];
const ROOTS = [[150, 96], [148, 122], [143, 150], [137, 174], [129, 174], [125, 150], [119, 130], [110, 124], [101, 130], [95, 150], [91, 174], [83, 174], [77, 150], [72, 122], [70, 96]];
const DEJ = [[72, 98], [74, 72], [79, 54], [88, 43], [99, 46], [110, 53], [121, 46], [132, 43], [141, 54], [146, 72], [148, 98]];
const PULP = [[93, 92], [91, 72], [96, 60], [103, 66], [110, 70], [117, 66], [124, 60], [129, 72], [127, 92], [125, 112], [122, 148], [119, 168], [116, 168], [115, 134], [110, 120], [105, 134], [104, 168], [101, 168], [98, 148], [95, 112]];
const LX = 252, LY = 80, LR = 50;
function toothBg(d) {
  d.dither(0, 0, d.W, d.H, C.black, C.plum, 0.35);
  // bone, then the tooth over it, then the gum
  d.dither(14, 118, 196, 62, C.olive, C.yellow, 0.3);
  for (let i = 0; i < 40; i++) d.ellipse(18 + d.hash(i, 21) * 188, 124 + d.hash(i, 22) * 52, 2 + Math.round(d.hash(i, 23) * 2), 1, C.olive);
  d.poly(CROWN.concat(ROOTS.slice(1)), C.lgrey);
  d.poly(CROWN.map(([x, y]) => [x + (x < 110 ? 1 : -1), y + 1]), C.white); // enamel covers the crown only
  d.poly(DEJ.concat(ROOTS.slice(1, -1).map(([x, y]) => [x + (x < 110 ? 1 : -1), y])), C.amber);
  d.poly(DEJ.map(([x, y]) => [x + (x < 110 ? 1 : -1), y + 1]).concat(ROOTS.slice(1, -1).map(([x, y]) => [x + (x < 110 ? 2 : -2), y + (y > 170 ? -1 : 0)])), C.skin);
  d.poly(PULP, C.plum); d.poly(PULP.map(([x, y]) => [x + (x < 110 ? 1 : -1), y + (y < 80 ? 1 : 0)]), C.red);
  for (let y = 100; y < 160; y += 9) d.px(110, y, C.plum);
  // enamel shine
  d.line(70, 80, 70, 58, C.white); d.line(71, 56, 78, 40, C.white);
  // gum on both sides of the neck of the tooth
  d.poly([[10, 104], [44, 100], [64, 92], [72, 96], [73, 126], [10, 130]], C.red);
  d.poly([[147, 96], [156, 92], [176, 98], [212, 104], [212, 130], [147, 126]], C.red);
  d.dither(12, 108, 58, 18, C.red, C.skin, 0.2); d.dither(152, 104, 58, 20, C.red, C.skin, 0.2);
  d.line(64, 92, 72, 96, C.skin); d.line(147, 96, 156, 92, C.skin);
  // plaque along the gum line on the right of the crown
  d.thick(155, 66, 155, 90, 3, C.yellow);
  // the spot that is enlarged, and the lines to the circle
  d.ring(156, 80, 7, C.yellow);
  d.line(158, 73, LX - 18, LY - LR + 4, C.yellow); d.line(158, 87, LX - 18, LY + LR - 4, C.yellow);
  // inside the circle: saliva, plaque, enamel rods, dentine (the main scene, in small)
  for (let y = LY - LR; y <= LY + LR; y++) {
    const w = Math.round(Math.sqrt(LR * LR - (y - LY) ** 2)), x0 = LX - w;
    const yy = y - (LY - LR);
    const c = yy < 34 ? C.navy : yy < 54 ? (yy < 36 ? C.yellow : C.olive) : yy < 84 ? C.white : C.skin;
    d.R(x0, y, 2 * w + 1, 1, c);
    if (yy >= 36 && yy < 54) for (let x = x0; x <= LX + w; x++) if (((x + y) & 1) === 0) d.px(x, y, C.yellow);
    if (yy >= 54 && yy < 84) for (let x = x0 + ((LX - x0) % 6); x <= LX + w; x += 6) d.px(x, y, C.lgrey);
    if (yy < 34 && yy % 8 === 4) for (let x = x0; x <= LX + w; x++) if ((x >> 3) % 2) d.px(x, y + Math.round(Math.sin(x / 4)), C.blue);
  }
  for (let i = 0; i < 6; i++) { const x = LX - 34 + i * 13, y = LY - 6 + (i % 2) * 6; d.capsule(x, y, 9, 5, C.green, C.dgreen); }
  d.ring(LX, LY, LR, C.lgrey); d.ring(LX, LY, LR + 1, C.black); d.ring(LX, LY, LR + 2, C.lgrey);
  // leader lines from the labels on the left
  [[[30, 40], [69, 52]], [[34, 66], [82, 70]], [[60, 146], [101, 140]]].forEach(([a, b]) => { d.line(a[0], a[1], b[0], b[1], C.white); d.disc(b[0], b[1], 1, C.white); });
}
function drawTooth(d, s, t) {
  drop(d, LX - 22, LY - 30 + d.wob(0, t, 1.5, 2), 5, { captain: true });
  for (let i = 0; i < 3; i++) drop(d, LX - 2 + i * 14, LY - 32 + d.wob(i + 1, t, 1, 2.4), 3, {});
}
const toothLabels = () => [
  { x: 6, y: 40, text: 'enamel', align: 'l' }, { x: 6, y: 66, text: 'dentine', align: 'l' },
  { x: 6, y: 146, text: 'pulp: soft centre', align: 'l' }, { x: 6, y: 112, text: 'gum', align: 'l' },
  { x: LX, y: 140, text: 'this spot, much enlarged' }
];

// ---------------- the day scene: acid in the plaque through two waking days ----------------
// A toy model drawn to agree with source TK10's timings (acid up within a minute, back over about half an hour). Not measured.
const DAY = 900, THR = 0.4;
const MEALS = [{ t: 30, d: 20, k: 'meal' }, { t: 330, d: 25, k: 'meal' }, { t: 690, d: 30, k: 'meal' }];
const SIPS = []; for (let m = 540; m < 600; m += 8) SIPS.push({ t: m, d: 1, k: 'sip' });
const DAYS = [
  { y: 34, ev: MEALS },
  { y: 112, ev: MEALS.concat([{ t: 105, d: 10, k: 'snack' }, { t: 180, d: 10, k: 'snack' }, { t: 250, d: 10, k: 'snack' }, { t: 420, d: 10, k: 'snack' }, { t: 480, d: 10, k: 'snack' }], SIPS, [{ t: 810, d: 10, k: 'snack' }]) }
];
DAYS.forEach(D => { const A = new Float32Array(DAY + 1); let a = 0; for (let m = 0; m <= DAY; m++) { const eat = D.ev.some(e => m >= e.t && m < e.t + e.d); A[m] = a; for (let q = 0; q < 4; q++) a += eat ? (1 - a) * (1 - Math.exp(-0.25 / 0.7)) : -a * (1 - Math.exp(-0.25 / 9)); } D.A = A; let n = 0; for (let m = 0; m < DAY; m++) if (A[m] > THR) n++; D.frac = n / DAY; });
const SX0 = 74, SX1 = 314, DEPTH = 34;
const sxm = m => SX0 + (SX1 - SX0) * m / DAY;
function dayBg(d) {
  d.dither(0, 0, d.W, d.H, C.black, C.navy, 0.3);
  DAYS.forEach(D => {
    const y0 = D.y;
    d.R(SX0 - 2, y0 - 6, SX1 - SX0 + 5, DEPTH + 26, C.plum);
    d.R(SX0, y0, SX1 - SX0, 1, C.lgrey);
    for (let x = SX0; x < SX1; x++) { const m0 = Math.floor((x - SX0) / (SX1 - SX0) * DAY), m1 = Math.floor((x + 1 - SX0) / (SX1 - SX0) * DAY); let a = 0; for (let m = m0; m <= Math.min(DAY, m1); m++) a = Math.max(a, D.A[m]); const yy = y0 + Math.round(a * DEPTH), yt = y0 + Math.round(THR * DEPTH);
      if (yy > y0 + 1) d.R(x, y0 + 1, 1, Math.min(yy, yt) - y0 - 1, C.grey);
      if (yy > yt) d.R(x, yt, 1, yy - yt, C.red);
      d.px(x, yy, C.white); }
    for (let x = SX0; x < SX1; x += 4) d.R(x, y0 + Math.round(THR * DEPTH), 2, 1, C.red);
    // what was eaten, under the strip
    const my = y0 + DEPTH + 6; const seen = {};
    D.ev.forEach(e => { const x = Math.round(sxm(e.t + e.d / 2));
      if (e.k === 'meal') { d.ellipse(x, my, 5, 2, C.white); d.ellipse(x, my - 1, 3, 1, C.amber); }
      else if (e.k === 'snack') { d.disc(x, my, 2, C.amber); d.px(x, my, C.brown); }
      else if (!seen.sip) { seen.sip = 1; const xa = Math.round(sxm(540)), xb = Math.round(sxm(600)); d.R(xa, my + 3, xb - xa, 1, C.lgrey); d.R(xa + 1, my - 3, 5, 6, C.cyan); d.R(xa + 2, my - 1, 3, 3, C.amber); } });
    // the day summed: acid time, then time for repair
    const by = y0 + DEPTH + 12, wA = Math.max(4, Math.round((SX1 - SX0) * D.frac));
    d.R(SX0, by, wA, 5, C.red); d.R(SX0 + wA + 2, by, SX1 - SX0 - wA - 2, 5, C.green);
  });
}
function drawDay(d, s, t) {
  const m = d.reduce ? 360 : (t * 40) % DAY, x = sxm(m);
  DAYS.forEach(D => { const y0 = D.y; d.R(x, y0 - 4, 1, DEPTH + 8, C.yellow); d.disc(x, y0 + Math.round(D.A[Math.round(m)] * DEPTH), 2, C.yellow); });
}
const dayLabels = () => [
  { x: SX0 - 2, y: 20, text: 'sugar only at meals', align: 'l' }, { x: SX0 - 2, y: 98, text: 'sugar again and again', align: 'l' },
  { x: SX0 - 5, y: 34, text: 'less acid', align: 'r' }, { x: SX0 - 5, y: 52, text: 'minerals leave', align: 'r' },
  { x: SX0 - 5, y: 162, text: 'this day', align: 'r' }, { x: SX1, y: 174, text: 'red: acid time · green: time for repair', align: 'r' }
];

Trail.addCase({
  id: 'tooth', order: 60, group: 'Teeth',
  title: "Rosa's back tooth",
  place: 'The enamel surface',
  patient: { name: 'Rosa', age: 8, hair: C.black, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Minerals lost', start: 30, max: MAX, growth: 6, rate: 0.12 },
  crew: { name: 'Saliva drops', start: 4, power: 4, passive: 1, verb: 'Send the saliva',
    fact: { t: 'Saliva washes the acid away over 20 to 40 minutes. Minerals from saliva then go back into the enamel and repair it.', src: ['PROC', 'CDC', 'TK10'] },
    text: 'Your crew rolls down over the plaque and gets to work on the enamel.' },
  energy: { name: 'Energy', start: 6, max: 8 },
  days: 10,
  doctor: {
    label: 'Visit the dentist',
    texts: [
      { t: "The dentist looks closely at Rosa's back tooth." },
      { t: 'There is a white spot on the enamel, where minerals have been lost.', src: ['NIDCR'] },
      { t: 'At this stage, tooth decay can be stopped or reversed.', src: ['NIDCR', 'TK4'] },
      { t: 'If more minerals are lost than can come back, the enamel weakens and breaks down, and a hole forms: a cavity.', src: ['NIDCR'] },
      { t: 'The dentist can now show you a whole day of acid in the plaque.' }
    ],
    inset(d, s, t, cx, cy, r) {
      const tr = trOf(s);
      d.R(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.plum); d.disc(cx, cy - 6, r - 6, C.brown); d.dither(cx - r, cy - r, 2 * r + 1, 14, C.plum, C.black, 0.5);
      // the crown of a back tooth from the side, gum below
      const P = [[cx - 26, cy + 24], [cx - 29, cy - 2], [cx - 24, cy - 17], [cx - 13, cy - 23], [cx - 4, cy - 16], [cx + 4, cy - 22], [cx + 15, cy - 25], [cx + 25, cy - 16], [cx + 29, cy - 1], [cx + 27, cy + 24]];
      d.poly(P, C.lgrey); d.poly(P.map(([x, y]) => [x + (x < cx ? 2 : -3), y + 2]), C.white);
      d.poly([[cx - 26, cy + 8], [cx + 27, cy + 8], [cx + 27, cy + 24], [cx - 26, cy + 24]], C.lgrey);
      d.line(cx - 24, cy + 7, cx - 22, cy - 10, C.white);
      // the white spot, bigger as more minerals are lost, near the gum line
      const sx = cx + 6, sy = cy + 13;
      const ex = 4 + Math.round(tr * 11), ey = 2 + Math.round(tr * 4);
      d.ellipse(sx, sy, ex + 1, ey + 1, C.grey); d.ellipse(sx, sy, ex, ey, C.white);
      for (let i = 0; i < 4 + Math.round(tr * 6); i++) d.px(sx - ex + 2 + Math.round(d.hash(i, 31) * (2 * ex - 4)), sy - ey + 1 + Math.round(d.hash(i, 32) * Math.max(0, 2 * ey - 2)), C.lgrey);
      if (s && s.outcome === 'lost') d.ellipse(sx, sy, 4, 3, C.black);
      // plaque at the gum line, then the gum
      d.thick(cx - 26, cy + 23, cx + 27, cy + 23, 2, C.yellow);
      d.ellipse(cx, cy + 40, r, 15, C.red); d.dither(cx - r, cy + 30, 2 * r, 20, C.red, C.skin, 0.18);
    },
    insetLabel: "dentist's view: a white spot"
  },
  restText: 'A quiet day for your crew. Energy comes back, and one more saliva drop joins in.',
  status: (s) => ["Something is wearing away the enamel on Rosa's back tooth."].concat(s.trouble >= 70 ? [{ t: 'The enamel is getting weak. If the loss goes on, the enamel breaks down and a hole forms.', src: ['NIDCR', 'TK4'], cls: 'bad' }] : []),
  intro: [
    { scene: 'tooth', t: [{ t: "Rosa, age eight, has a back tooth with trouble on it. Something is wearing away the enamel near the gum." }, { t: 'Your crew is sent to the spot in the ring, shown much enlarged in the circle.' }] },
    { scene: 'main', t: [
      { t: 'You are Captain Sal, a drop of saliva.' },
      { t: 'Saliva clears away the acid and helps to repair the enamel.', src: ['CDC'], cls: 'fact' },
      { t: 'Your crew waits in the saliva above the plaque. Find out what is wearing the enamel away, keep it in check, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, a soft, sticky film covers the tooth. It is plaque, a film of bacteria.', src: ['CDC', 'MLP', 'NHS'] },
    { t: 'Each time Rosa eats or drinks something with sugar or starch, the bacteria in the plaque use it to make acid. The acid in the plaque rises within a minute.', src: ['NIDCR', 'PROC', 'TK10'] },
    { t: "The acid draws minerals out of the enamel, the tooth's hard outer layer.", src: ['NIDCR', 'PROC', 'MLP'] }
  ],
  tools: [{
    id: 'day', label: 'Watch a whole day of acid', hint: 'the dentist shows you · 1 energy', requires: 'doctor', once: true, energy: 1, scene: 'day',
    use(s) {
      s.score += 10; s.crew += 1;
      return [
        { t: 'The dentist shows you two days of acid in the plaque. The line dips each time sugar arrives.' },
        { t: 'The acid in plaque rises within a minute of sugar. Saliva washes it away over 20 to 40 minutes.', src: ['TK10'], cls: 'fact' },
        { t: 'With sugar only at meals, the acid attacks are hours apart, so there is good time for repair between them.', src: ['TK10'], cls: 'fact' },
        { t: 'With sugar again and again, the acid stays high for long stretches, and the gaps between attacks are too short for repair.', src: ['CDC', 'TK10'], cls: 'fact' },
        { t: 'Your crew learns when the attacks come. Saliva drops +1.' }
      ];
    }
  }],
  call: {
    label: 'Name the trouble', q: "What is wearing away the enamel on Rosa's tooth?",
    options: [
      { label: 'Acid, made by plaque bacteria from sugar', correct: true, why: 'Right. The bacteria in plaque use sugar or starch to make acid, and the acid draws minerals out of the enamel.', src: ['NIDCR', 'PROC', 'MLP'] },
      { label: 'Sugar, wearing the tooth away by itself', why: 'Close, but not quite. The bacteria in plaque use the sugar to make acid, and it is the acid that draws minerals out of the enamel.', src: ['NIDCR', 'PROC'] },
      { label: 'Saliva', why: "Not this time. Saliva is on the tooth's side: it clears away the acid and helps to repair the enamel.", src: ['CDC'] }
    ],
    right: 'Your crew knows what it is up against now. Saliva drops work twice as hard.'
  },
  events: [
    { t: 'Rosa has a snack with sugar between meals. Every snack with sugar starts a new acid attack. Minerals lost +6.', src: ['CDC', 'TK10'], fx: (s, api) => { s.trouble += 6; s.sub.sugarT = api.t(); } },
    { t: 'Rosa sips a sugary drink for a long time. With sugar again and again, the acid stays high, and the gaps between attacks are too short for repair. Minerals lost +8.', src: ['CDC', 'TK10'], fx: (s, api) => { s.trouble += 8; s.sub.sugarT = api.t(); } },
    { t: 'A slice of bread at lunch. The bacteria in plaque use starch to make acid too. Minerals lost +4.', src: ['NIDCR', 'PROC'], fx: (s, api) => { s.trouble += 4; s.sub.sugarT = api.t(); } },
    { t: 'Today Rosa has sugar only at meals. The acid attacks are hours apart, so there is good time for repair between them. Minerals lost −5.', src: ['TK10'], fx: s => { s.trouble -= 5; } },
    { t: 'Fresh saliva rolls in over the tooth. Saliva drops +1.', fx: s => { s.crew += 1; } },
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Rosa laughs so hard at a joke that the whole mouth shakes. Your crew holds on tight.' }
  ],
  win: [
    { t: 'The minerals are back in the enamel. Caught at this early stage, the decay has been reversed.', src: ['PROC', 'NIDCR', 'TK4'] },
    { t: 'Your crew settles back into the saliva.' }
  ],
  lose: [
    { t: 'The enamel has broken down and a hole has formed: a cavity.', src: ['NIDCR', 'PROC'] },
    { t: 'A cavity is permanent damage that a dentist has to repair with a filling.', src: ['PROC'] },
    { t: 'Rosa goes back to the dentist.' }
  ],
  time: [{ t: 'Day ten, and minerals are still leaving faster than your crew can bring them back. Rosa goes back to the dentist.' }],
  debrief: [
    { t: 'Plaque is a soft, sticky film of bacteria on the teeth.', src: ['CDC', 'MLP', 'NHS'] },
    { t: 'Each time we eat or drink something with sugar or starch, the bacteria in plaque use it to make acid. The acid in plaque rises within a minute.', src: ['NIDCR', 'PROC', 'TK10'] },
    { t: "The acid draws minerals out of the enamel, the tooth's hard outer layer.", src: ['NIDCR', 'PROC', 'MLP'] },
    { t: 'Saliva washes the acid away over 20 to 40 minutes. Minerals from saliva then go back into the enamel and repair it.', src: ['PROC', 'CDC', 'TK10'] },
    { t: 'With sugar again and again, the acid stays high for long stretches, and the gaps between attacks are too short for repair.', src: ['CDC', 'TK10'] },
    { t: 'When, day after day, more minerals leave than come back, the enamel weakens. A white spot can be the first sign, and at this stage decay can be stopped or reversed.', src: ['NIDCR', 'PROC', 'TK4'] },
    { t: 'If the loss goes on, the enamel breaks down and a hole forms: a cavity. A cavity is permanent damage.', src: ['NIDCR', 'PROC', 'TK4'] }
  ],
  realLife: 'In real life, a dentist decides what is needed. This game only shows how the tooth works.',
  scenes: {
    main: { bg: (d, s) => mainBg(d, s), bgKey: (s) => bucket(s) + (s && s.outcome === 'lost' ? 'L' : ''), draw: drawMain, labels: mainLabels },
    tooth: { bg: (d) => toothBg(d), draw: drawTooth, labels: toothLabels },
    day: { bg: (d) => dayBg(d), draw: drawDay, labels: dayLabels }
  }
});
})();
