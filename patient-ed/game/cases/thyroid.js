// Cases: Dana's cold days (underactive thyroid) and Omar's racing heart (overactive thyroid).
// The thyroid and the pituitary told as a heater and a thermostat. Facts come only from
// ../../thyroid-thermostat/SOURCES.md; the picture follows ../../thyroid-thermostat/index.html.
// The dial techs and the heater's dial are game inventions with no medical claim.
(function () {
const C = Trail.C;

const SOURCES = {
  'ATA-TFT': { t: 'Thyroid Function Tests (patient brochure)', org: 'American Thyroid Association', date: 'page © 2026', url: 'https://www.thyroid.org/thyroid-function-tests/' },
  'ATA-HYPO': { t: 'Adult Hypothyroidism (patient brochure)', org: 'American Thyroid Association', date: 'page © 2026', url: 'https://www.thyroid.org/hypothyroidism/' },
  'ATA-HYPER': { t: 'Hyperthyroidism (patient brochure)', org: 'American Thyroid Association', date: 'page © 2026', url: 'https://www.thyroid.org/hyperthyroidism/' },
  'ATA-GOITER': { t: 'Goiter (patient brochure)', org: 'American Thyroid Association', date: 'page © 2026', url: 'https://www.thyroid.org/goiter/' },
  'NIDDK-HYPO': { t: 'Hypothyroidism (Underactive Thyroid)', org: 'NIDDK, NIH', date: 'last reviewed March 2021', url: 'https://www.niddk.nih.gov/health-information/endocrine-diseases/hypothyroidism' },
  'NIDDK-HYPER': { t: 'Hyperthyroidism (Overactive Thyroid)', org: 'NIDDK, NIH', date: 'last reviewed August 2021', url: 'https://www.niddk.nih.gov/health-information/endocrine-diseases/hyperthyroidism' },
  'NIDDK-TESTS': { t: 'Thyroid Tests', org: 'NIDDK, NIH', date: 'last reviewed May 2017', url: 'https://www.niddk.nih.gov/health-information/diagnostic-tests/thyroid' },
  'MLP-TSH': { t: 'TSH (Thyroid-stimulating hormone) Test', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 30 Oct 2024', url: 'https://medlineplus.gov/lab-tests/tsh-thyroid-stimulating-hormone-test/' },
  'MLP-PIT': { t: 'Pituitary Disorders (health topic)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 16 Dec 2024', url: 'https://medlineplus.gov/pituitarydisorders.html' },
  'NCI-THY': { t: 'What Is Thyroid Cancer?', org: 'National Cancer Institute (NIH)', date: 'updated 12 Feb 2025', url: 'https://www.cancer.gov/types/thyroid/what-is-thyroid-cancer' },
  'SEER-BV': { t: 'Classification & Structure of Blood Vessels (SEER Training Modules)', org: 'National Cancer Institute', date: 'no date shown; read 20 Dec 2026', url: 'https://training.seer.cancer.gov/anatomy/cardiovascular/blood/classification.html' }
};

// The state of the case being played, so the crew's words can change after the call.
let cur = null;

// ---------- small sprites ----------
// A dial tech (a game helper, not a body part), drawn from a pixel map with run-length rows.
const TECH = [
  '..YYYY..',
  '.YYYYYY.',
  'AAAAAAAA',
  '.SSSSSS.',
  '.SKSSKS.',
  '.SSSSSS.',
  '..SSSS..',
  '.BBBBBB.',
  'SBWBBWBS',
  '.BBBBBB.',
  '.NN..NN.',
  '.KK..KK.'
];
function tech(d, x, y, k, chief) {
  const pal = { Y: chief ? C.red : C.yellow, A: chief ? C.plum : C.amber, S: C.skin, K: C.black, B: chief ? C.navy : C.blue, W: C.white, N: C.navy };
  x = Math.round(x - 4 * k); y = Math.round(y - 6 * k);
  for (let j = 0; j < TECH.length; j++) {
    const row = TECH[j]; let i = 0;
    while (i < row.length) {
      const ch = row[i]; let n = 1; while (i + n < row.length && row[i + n] === ch) n++;
      if (ch !== '.') d.R(x + i * k, y + j * k, n * k, k, pal[ch]);
      i += n;
    }
  }
}
// TSH: an amber diamond. Thyroid hormone: a teal dot. The same two marks as the patient page.
function tsh(d, x, y) { x = Math.round(x); y = Math.round(y); d.R(x - 1, y - 3, 3, 7, C.black); d.R(x - 3, y - 1, 7, 3, C.black); d.R(x - 2, y - 2, 5, 5, C.black); d.R(x, y - 3, 1, 7, C.amber); d.R(x - 1, y - 2, 3, 5, C.amber); d.R(x - 2, y - 1, 5, 3, C.amber); d.R(x - 3, y, 7, 1, C.amber); d.px(x, y - 1, C.yellow); d.px(x - 1, y, C.yellow); }
function horm(d, x, y) { x = Math.round(x); y = Math.round(y); d.disc(x, y, 3, C.black); d.disc(x, y, 2, C.cyan); d.px(x - 1, y - 1, C.white); d.px(x + 1, y + 1, C.blue); }

// ---------- paths for the blood ----------
const HORM_PATH = [[88, 138], [60, 138], [40, 118], [40, 62], [56, 44], [93, 44]];   // thyroid up to the pituitary
const TSH_PATH = [[116, 44], [152, 44], [170, 62], [170, 118], [150, 138], [122, 138]]; // pituitary down to the thyroid
const TISSUE_PATH = [[124, 160], [142, 174], [316, 174]];                               // thyroid out to every tissue
function pathLen(P) { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; }
function along(P, u) {
  let need = u * pathLen(P);
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (need <= L) { const f = need / L; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; } need -= L; }
  return P[P.length - 1];
}
function vessel(d, P, w) {
  for (let i = 1; i < P.length; i++) d.thick(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], w + 2, C.plum);
  for (let i = 1; i < P.length; i++) d.thick(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], w, C.red);
  for (let i = 1; i < P.length; i++) d.thick(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], w - 4, C.plum);
}

// How far off, from 0 to 1, and which way (-1 too little hormone, +1 too much).
function dev(s) { return Math.max(0, Math.min(1, s.trouble / 70)); }
function side(s) { return s.c.id === 'thyroid-low' ? -1 : 1; }
function counts(s) {
  const k = dev(s);
  return side(s) < 0 ? { h: Math.round(5 - 4 * k), t: Math.round(5 + 7 * k) } : { h: Math.round(5 + 7 * k), t: Math.round(5 - 5 * k) };
}

// ---------- the main scene: the thermostat loop ----------
function inLobe(x, y) { const a = ((x - 86) / 12) ** 2 + ((y - 142) / 20) ** 2, b = ((x - 124) / 12) ** 2 + ((y - 142) / 20) ** 2; return a <= 1 || b <= 1 || (x >= 96 && x <= 114 && y >= 139 && y <= 152); }
function loopBg(d, s) {
  const low = side(s) < 0, bucket = Math.min(4, Math.floor(s.trouble / 20));
  d.dither(0, 0, d.W, d.H, C.black, C.plum, 0.22);
  for (let i = 0; i < 50; i++) d.px(d.hash(i, 61) * 206, 30 + d.hash(i, 62) * 140, C.plum);
  // the base of the brain, cut across, with folds
  d.ellipse(104, -30, 124, 60, C.plum); d.ellipse(104, -30, 122, 58, C.skin);
  for (let y = 12; y < 29; y++) { const w = Math.round(120 * Math.sqrt(Math.max(0, 1 - ((y + 30) / 58) ** 2))); if (w > 0) d.dither(104 - w, y, 2 * w + 1, 1, C.skin, C.red, 0.06 + (y - 12) / 90); }
  for (let y = 0; y < 29; y++) { const w = Math.round(122 * Math.sqrt(Math.max(0, 1 - ((y + 30) / 58) ** 2))); if (w > 0) { d.px(104 - w, y, C.plum); d.px(104 + w, y, C.plum); } }
  for (let i = 0; i < 22; i++) { const x = 6 + d.hash(i, 71) * 196, y = 3 + d.hash(i, 72) * 18; d.line(x, y, x + 4, y + 2, C.red); d.line(x + 4, y + 2, x + 8, y, C.red); }
  d.R(0, 0, 208, 1, C.plum);
  // the stalk and the bone cup under the gland
  d.thick(104, 24, 104, 36, 4, C.plum); d.thick(104, 24, 104, 36, 2, C.skin);
  d.dither(62, 50, 84, 12, C.lgrey, C.white, 0.35); d.R(62, 50, 84, 1, C.grey); d.R(62, 61, 84, 1, C.grey);
  for (let i = 0; i < 26; i++) d.px(64 + d.hash(i, 81) * 80, 52 + d.hash(i, 82) * 8, C.olive);
  d.ellipse(104, 48, 16, 8, C.lgrey); d.ellipse(104, 47, 14, 7, C.black);
  // the pituitary gland: the thermostat
  d.ellipse(104, 43, 12, 8, C.plum); d.ellipse(104, 43, 11, 7, C.red);
  for (let i = 0; i < 14; i++) d.px(96 + d.hash(i, 91) * 16, 39 + d.hash(i, 92) * 8, C.skin);
  d.ellipse(100, 40, 3, 1, C.skin);
  // the blood: hormone up on the left, TSH down on the right, and out to the tissues along the floor
  vessel(d, HORM_PATH, 7); vessel(d, TSH_PATH, 7); vessel(d, TISSUE_PATH, 7);
  // voice box and windpipe behind the gland
  d.poly([[91, 95], [119, 95], [117, 107], [105, 115], [93, 107]], C.lgrey); d.poly([[93, 96], [117, 96], [115, 106], [105, 113], [95, 106]], C.white);
  d.line(105, 97, 105, 112, C.lgrey);
  d.R(95, 114, 21, 66, C.grey); d.R(96, 114, 19, 66, C.lgrey);
  for (let y = 116; y < 180; y += 5) { d.R(96, y, 19, 3, C.white); d.px(96, y + 1, C.lgrey); d.px(114, y + 1, C.lgrey); }
  // the thyroid gland: the heater, a butterfly of two lobes and a bridge
  for (let y = 120; y <= 164; y++) for (let x = 72; x <= 138; x++) {
    if (!inLobe(x, y)) continue;
    const edge = !inLobe(x - 1, y) || !inLobe(x + 1, y) || !inLobe(x, y - 1) || !inLobe(x, y + 1);
    let c = edge ? C.plum : C.red;
    if (!edge && (x * 3 + y * 5) % 17 === 0) c = C.plum; // lobules
    if (!edge && x < 84 && y < 134 && (x + y) % 3 === 0) c = C.skin;                     // light from the upper left
    if (low && !edge && bucket > 0 && d.hash(x * 31 + y, 3) < 0.05 * bucket) c = C.lgrey;  // pale patches
    d.px(x, y, c);
  }
  if (low) {
    // immune cells clustered on the gland (Hashimoto's), a symbol
    [[80, 131], [88, 151], [126, 130], [120, 153], [103, 144]].forEach(([x, y]) => { [[0, 0], [4, 1], [1, 4]].forEach(([a, b]) => { d.disc(x + a, y + b, 2, C.black); }); [[0, 0], [4, 1], [1, 4]].forEach(([a, b]) => { d.disc(x + a, y + b, 1, C.blue); d.px(x + a - 1, y + b - 1, C.cyan); }); });
  } else {
    // antibodies on the gland (Graves'), Y-shaped symbols, and a glow that grows with the trouble
    for (let i = 0; i < 2 + bucket; i++) { const r = 24 + i * 2; for (let a = 0; a < 60; a++) { const ang = a / 60 * Math.PI * 2; const x = 105 + Math.cos(ang) * (r + 12), y = 142 + Math.sin(ang) * r; if (!inLobe(Math.round(x), Math.round(y)) && d.hash(a, i + 5) < 0.5) d.px(x, y, i % 2 ? C.amber : C.yellow); } }
    [[82, 133], [88, 152], [127, 133], [122, 152], [104, 146]].forEach(([x, y]) => { d.line(x, y + 3, x, y, C.white); d.line(x, y, x - 2, y - 2, C.white); d.line(x, y, x + 2, y - 2, C.white); });
  }
  // the heater's dial (a game prop) on a post
  d.thick(136, 116, 128, 128, 3, C.grey);
  d.disc(144, 104, 12, C.black); d.disc(144, 104, 11, C.grey); d.disc(144, 104, 9, C.white);
  for (let k = 0; k <= 8; k++) { const a = -Math.PI / 2 - 1.25 + 2.5 * k / 8; const c = k < 3 ? C.blue : k > 5 ? C.red : C.green; d.px(144 + Math.cos(a) * 8, 104 + Math.sin(a) * 8, c); d.px(144 + Math.cos(a) * 7, 104 + Math.sin(a) * 7, c); }
  // every tissue: a panel with the heart, the body's heat and food into energy
  d.rrect(210, 2, 108, 168, 4, C.navy, C.blue);
  d.dither(212, 4, 104, 164, C.navy, C.black, 0.25);
  d.R(216, 58, 52, 16, C.black); d.R(216, 58, 52, 1, C.grey); d.R(216, 73, 52, 1, C.grey);              // heart trace screen
  d.rrect(288, 18, 11, 64, 4, C.white, C.lgrey); d.disc(293, 88, 8, C.lgrey); d.disc(293, 88, 7, C.white);  // thermometer
  for (let y = 24; y < 80; y += 8) d.R(300, y, 3, 1, C.lgrey);
  d.R(226, 148, 48, 4, C.grey); d.R(226, 152, 4, 8, C.grey); d.R(270, 152, 4, 8, C.grey);               // a little stove
  d.R(222, 160, 56, 3, C.olive);
  d.disc(290, 152, 6, C.red); d.px(288, 149, C.white); d.line(290, 146, 292, 143, C.dgreen); d.px(293, 143, C.green); // an apple: food
}
function heart(d, cx, cy, big) {
  const k = big ? 1 : 0;
  d.disc(cx - 4, cy - 2, 5 + k, C.plum); d.disc(cx + 4, cy - 2, 5 + k, C.plum); d.poly([[cx - 9 - k, cy - 1], [cx + 9 + k, cy - 1], [cx, cy + 10 + k]], C.plum);
  d.disc(cx - 4, cy - 2, 4 + k, C.red); d.disc(cx + 4, cy - 2, 4 + k, C.red); d.poly([[cx - 8 - k, cy - 1], [cx + 8 + k, cy - 1], [cx, cy + 9 + k]], C.red);
  d.px(cx - 6, cy - 4, C.white); d.px(cx - 5, cy - 5, C.white);
}
const RING_AT = [[242, 36], [250, 134], [104, 43], [105, 142]];
function drawLoop(d, s, t) {
  const n = counts(s), k = dev(s), sd = side(s), h = sd * k;
  // the messages in the blood
  for (let i = 0; i < n.h; i++) { const [x, y] = along(HORM_PATH, ((i + 0.5) / n.h + t * 0.07) % 1); horm(d, x, y); }
  for (let i = 0; i < n.t; i++) { const [x, y] = along(TSH_PATH, ((i + 0.5) / n.t + t * 0.07) % 1); tsh(d, x, y); }
  const nt = Math.max(1, Math.round(n.h * 0.8));
  for (let i = 0; i < nt; i++) { const [x, y] = along(TISSUE_PATH, ((i + 0.3) / nt + t * 0.05) % 1); horm(d, x, y); }
  // every tissue: the heart beats slower or faster, the heat and the flame fall or rise
  const f = 1.1 + 0.8 * h, ph = d.reduce ? 0.5 : (t * f) % 1;
  heart(d, 242, 36, ph < 0.14);
  for (let x = 0; x < 50; x++) { const u = ((x / 50) * 2.2 * f + (d.reduce ? 0 : t * f)) % 1; const y = u < 0.06 ? 60 + Math.round(u * 60) : u < 0.1 ? 71 - Math.round((u - 0.06) * 120) : 66; d.px(267 - x, y, C.green); }
  const lv = Math.round(28 + 22 * h);
  d.R(291, 82 - lv, 5, lv + 4, C.red); d.disc(293, 88, 5, C.red); d.px(291, 86, C.white);
  const fh = Math.round(11 + 8 * h + d.wob(1, t, 1.2, 9));
  for (let j = 0; j < fh; j++) { const w = Math.max(1, Math.round((fh - j) * 0.55 + d.wob(j, t, 0.8, 7))); d.R(250 - w, 147 - j, 2 * w, 1, j > fh * 0.6 ? C.yellow : j > fh * 0.25 ? C.amber : C.red); }
  // the dial's needle: it swings, unsure, until the call is made
  const sure = s.called || s.outcome === 'cleared';
  const ang = sure ? sd * k * 1.25 : (d.reduce ? 0 : Math.sin(t * 2.6) * 0.9);
  d.thick(144, 104, 144 + Math.sin(ang) * 8, 104 - Math.cos(ang) * 8, 2, C.black); d.disc(144, 104, 1, C.red);
  if (!sure) d.text('?', 156, 92, C.yellow, 1, C.black);
  // the crew: home on the floor, out to the dial when sent
  const crewT = d.since('crew'), m = Math.min(12, s.crew);
  for (let i = 0; i < m; i++) {
    const hx = 144 + (i % 6) * 11, hy = 150 + Math.floor(i / 6) * 12;
    let x = hx, y = hy;
    if (crewT < 2.4) { const gx = 132 + (i % 4) * 8, gy = 92 + Math.floor(i / 4) * 2 - (i % 2) * 3; const q = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (gx - hx) * q; y = hy + (gy - hy) * q; }
    tech(d, x, y + d.wob(i, t, 0.6, 3), 1, false);
  }
  tech(d, 192, 104 + d.wob(0, t, 1, 2), 2, true);
  if (s.outcome === 'cleared' || s.called) { d.px(190, 104, C.black); d.px(193, 104, C.black); }
  if (d.since('look') < 1.6) { const [x, y] = RING_AT[Math.max(0, Math.min(3, s.clueI - 1))]; d.ring(x, y, 14 + Math.floor(d.since('look') * 6) % 5, C.yellow); }
}
const loopLabels = () => [
  { x: 120, y: 34, text: 'pituitary: the thermostat', align: 'l' },
  { x: 70, y: 168, text: 'thyroid: the heater', align: 'r' },
  { x: 47, y: 74, text: '↑ hormone in the blood', align: 'l' },
  { x: 164, y: 86, text: 'TSH in the blood ↓', align: 'r' },
  { x: 263, y: 10, text: 'every tissue' }
];

// ---------- the locator: an adult head and neck from the front ----------
function mapBg(d, s) {
  const hair = s.c.patient.hair, shirt = s.c.patient.shirt;
  d.dither(0, 0, d.W, d.H, C.navy, C.black, 0.3);
  for (let i = 0; i < 30; i++) d.px(d.hash(i, 51) * d.W, d.hash(i, 52) * d.H, C.blue);
  d.ellipse(160, 186, 112, 40, C.plum); d.ellipse(160, 186, 110, 38, shirt);                       // shoulders
  d.R(137, 96, 46, 64, C.plum); d.R(138, 96, 44, 64, C.skin); d.dither(138, 96, 8, 64, C.skin, C.brown, 0.25); d.dither(174, 96, 8, 64, C.skin, C.brown, 0.25);
  d.poly([[138, 150], [160, 166], [182, 150], [182, 160], [138, 160]], C.skin);
  d.ellipse(160, 60, 44, 54, C.plum); d.ellipse(160, 60, 43, 53, C.skin);                          // head
  d.ellipse(160, 22, 44, 22, hair); d.R(116, 20, 8, 30, hair); d.R(196, 20, 8, 30, hair);
  d.ellipse(116, 66, 5, 9, C.skin); d.ellipse(204, 66, 5, 9, C.skin);                               // ears
  for (let y = 26; y <= 62; y++) { const w = Math.round(32 * Math.sqrt(Math.max(0, 1 - ((y - 44) / 18) ** 2))); if (w > 0) { d.dither(160 - w, y, 2 * w + 1, 1, C.skin, C.red, 0.28); d.px(160 - w, y, C.red); d.px(160 + w, y, C.red); } } // the brain, ghosted
  d.R(134, 70, 9, 2, C.black); d.R(177, 70, 9, 2, C.black); d.px(134, 68, C.black); d.px(185, 68, C.black); // eyes
  d.line(160, 72, 157, 86, C.brown); d.R(157, 86, 6, 1, C.brown);                                    // nose
  d.R(155, 96, 11, 1, C.red);                                                                        // mouth
  d.ellipse(160, 118, 6, 4, C.lgrey);                                                                // voice box
  d.R(156, 122, 9, 38, C.lgrey); for (let y = 124; y < 160; y += 4) d.R(156, y, 9, 2, C.white);       // windpipe
  // the routes in the blood
  d.thick(150, 64, 150, 130, 3, C.red); d.thick(170, 64, 170, 130, 3, C.red);
  // the two glands
  d.ellipse(160, 64, 5, 3, C.plum); d.ellipse(160, 64, 4, 2, C.red);
  d.ellipse(153, 132, 5, 8, C.plum); d.ellipse(167, 132, 5, 8, C.plum); d.R(155, 132, 10, 4, C.plum);
  d.ellipse(153, 132, 4, 7, C.red); d.ellipse(167, 132, 4, 7, C.red); d.R(156, 133, 8, 2, C.red);
  // leader lines to the labels
  d.line(154, 62, 112, 48, C.yellow); d.line(173, 134, 214, 148, C.yellow);
}
function drawMap(d, s, t) {
  for (let i = 0; i < 4; i++) { const u = (i / 4 + t * 0.12) % 1; tsh(d, 170, 70 + u * 56); horm(d, 150, 126 - u * 56); }
  const r = d.reduce ? 6 : 5 + Math.floor(t * 4) % 4;
  d.ring(160, 64, r, C.yellow); d.ring(160, 132, r + 8, C.yellow);
  tech(d, 228, 84 + d.wob(0, t, 1, 2), 2, true);
}
const mapLabels = () => [{ x: 110, y: 46, text: 'pituitary gland, base of the brain', align: 'r' }, { x: 216, y: 150, text: 'thyroid gland, front of the neck', align: 'l' }];

// ---------- the doctor's blood test ----------
function testInset(d, s, t, cx, cy, r) {
  const low = side(s) < 0;
  d.R(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.white); d.R(cx - r, cy - r, 2 * r + 1, 16, C.lgrey);
  const tube = (x, lvl, fill) => {
    d.rrect(x - 7, cy - 24, 14, 46, 3, C.white, C.grey);
    d.dither(x - 6, cy - 6, 12, 10, C.white, C.green, 0.5);
    const top = cy + 20 - Math.round(lvl * 42); d.R(x - 5, top, 10, cy + 20 - top, fill);
    d.R(x - 9, cy - 6, 2, 1, C.dgreen); d.R(x - 9, cy + 3, 2, 1, C.dgreen);
  };
  tube(cx - 14, low ? 0.92 : 0.06, C.amber);
  tube(cx + 14, low ? 0.18 : 0.88, C.cyan);
  tsh(d, cx - 14, cy - 32); horm(d, cx + 14, cy - 32);
  d.text('TSH', cx - 22, cy + 26, C.black);
  d.R(cx + 9, cy + 26, 11, 7, C.white); horm(d, cx + 14, cy + 29);
}

// ---------- shared parts ----------
const crew = {
  name: 'Dial techs', start: 4, power: 4, passive: 0, verb: 'Send the techs to the dial',
  fact: { t: 'The thyroid and the pituitary act in many ways like a heater and a thermostat: they turn each other on and off.', src: ['ATA-TFT'] },
  get text() {
    return cur && cur.called
      ? "Your techs know which way the heater is off. They climb to its dial and turn it hard the right way."
      : "Your techs climb to the heater's dial. They do not know yet which way it is off, so they only nudge it.";
  }
};
const shared = {
  group: 'Hormones',
  sources: SOURCES,
  meter: { name: 'Thermostat off', start: 30, max: 100, growth: 3, rate: 0.08 },
  crew,
  days: 10,
  lookLabel: 'Look closer',
  init(s) { cur = s; },
  crewHit(s, hit) { s.trouble -= s.called ? hit : hit * 0.5; },
  doctor: { label: 'Visit the doctor for a blood test', texts: [], inset: testInset, insetLabel: 'blood test: TSH and hormone' },
  scenes: {
    main: { bg: (d, s) => loopBg(d, s), bgKey: (s) => String(Math.min(4, Math.floor(s.trouble / 20))), draw: drawLoop, labels: loopLabels },
    map: { bg: (d, s) => mapBg(d, s), draw: drawMap, labels: mapLabels }
  },
  realLife: 'In real life, a doctor decides what is needed. No gland has a dial, and the techs are a game; this game only shows how the thermostat works.'
};
const pituitaryOption = { label: 'The thermostat itself: a pituitary problem', why: 'Not likely. A problem in the pituitary does not happen often. When the pituitary is the cause of too little hormone, TSH is low along with the hormone.', src: ['ATA-TFT', 'MLP-TSH'] };
const firstSteps = [
  { t: 'The pituitary, a pea-sized gland at the base of the brain, makes TSH. TSH travels in the blood to the thyroid and tells it how much hormone to make.', src: ['MLP-PIT', 'ATA-TFT', 'MLP-TSH'] }
];
const earlyWarning = { t: 'TSH often changes first, before the hormone leaves its usual range. Health professionals usually check the amount of TSH in the blood first.', src: ['ATA-TFT', 'NIDDK-TESTS'] };
const sharedClue1 = { t: "The thyroid's hormone reaches every tissue in the blood. It controls heart rate, body temperature and how quickly food is changed into energy.", src: ['ATA-TFT', 'NCI-THY'] };
const commonEvents = [
  { t: 'Blood rushes up the artery from the heart. The techs wave at it. Nothing else happens.', src: ['SEER-BV'] },
  { t: 'A new tech signs up for the crew. Dial techs +1.', fx: s => { s.crew += 1; } }
];

// ---------------- case 1: underactive ----------------
Trail.addCase(Object.assign({}, shared, {
  id: 'thyroid-low', order: 90,
  title: "Dana's cold days",
  place: 'The thermostat loop',
  patient: { name: 'Dana', age: 44, hair: C.brown, shirt: C.blue },
  energy: { name: "Dana's energy", start: 6, max: 8 },
  restText: 'Dana rests for a day. Energy comes back, and one more tech joins your crew.',
  status: (s) => [{ t: 'Dana feels cold and tired.', src: ['ATA-HYPO'] }]
    .concat(s.doctor ? [{ t: "Dana's blood test showed TSH high and the thyroid hormone low.", src: ['ATA-TFT'] }] : [])
    .concat(s.called ? [{ t: "Your techs know which way to turn the heater's dial: up." }] : []),
  intro: [
    { scene: 'map', t: [
      { t: 'Dana, age 44, feels cold and tired.', src: ['ATA-HYPO'] },
      { t: 'The pituitary is a pea-sized gland at the base of the brain. The thyroid is a butterfly-shaped gland in the lower front of the neck, near the windpipe.', src: ['MLP-PIT', 'NCI-THY', 'ATA-TFT'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'The thyroid and the pituitary act in many ways like a heater and a thermostat.', src: ['ATA-TFT'], cls: 'fact' },
      { t: 'The pituitary sends TSH into the blood, and TSH tells the thyroid how much hormone to make. The hormone is carried in the blood to every tissue.', src: ['ATA-TFT', 'MLP-TSH'], cls: 'fact' },
      { t: "You are Chief Tech Juno. Your dial techs are this game's helpers; no gland has a real dial. Find out which way Dana's thermostat is off, make the call, and turn the heater's dial back." }] }
  ],
  clues: [
    sharedClue1,
    { t: "Without enough thyroid hormone, many of the body's functions slow down. A person may feel cold and tired.", src: ['NIDDK-HYPO', 'ATA-HYPO'] },
    { t: 'The pituitary senses the hormone. When the hormone is too low, it makes larger amounts of TSH, to tell the thyroid to work harder.', src: ['ATA-TFT', 'MLP-TSH'] },
    { t: "Clusters of immune cells sit on the gland. In Hashimoto's disease the immune system attacks the thyroid, and it can't make enough hormone.", src: ['NIDDK-HYPO'] }
  ],
  doctor: Object.assign({}, shared.doctor, { texts: [
    { t: "The doctor checks the amount of TSH in Dana's blood first, as health professionals usually do.", src: ['NIDDK-TESTS'] },
    { t: 'The test shows TSH high and the thyroid hormone low.', src: ['ATA-TFT'] },
    { t: 'Remember who answers whom: the thermostat sets TSH by the hormone it senses.' }
  ] }),
  tools: [{
    id: 'push', label: 'Ask what all that TSH does', hint: '1 energy · +1 tech', requires: 'doctor', once: true, energy: 1,
    use(s) { s.score += 10; s.crew += 1; return [
      { t: 'The pituitary senses a low hormone level and sends more TSH to push the thyroid. That push can make the gland grow, which may produce a goiter.', src: ['ATA-GOITER'], cls: 'fact' },
      { t: 'One more tech joins your crew.' }]; }
  }],
  call: {
    label: 'Make the call', q: "Which way is Dana's thermostat off?",
    options: [
      { label: 'Underactive thyroid: the heater makes too little hormone', correct: true, why: 'Right. The thyroid makes too little hormone, so the pituitary sends more TSH to tell it to work harder. TSH is high and the hormone is low.', src: ['MLP-TSH', 'ATA-TFT'] },
      { label: 'Overactive thyroid: the heater makes too much hormone', why: "Not this time. With too much hormone, the body's functions speed up, and the pituitary stops sending TSH. It does not send more.", src: ['NIDDK-HYPER', 'NIDDK-TESTS'] },
      pituitaryOption
    ],
    right: "Your techs know which way to turn the heater's dial now. They work twice as hard."
  },
  events: [
    { t: 'A slow, sleepy morning. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Dana takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Dana feels cold today and pulls on a second sweater.', src: ['ATA-HYPO'] },
    { t: "The inflamed gland can't make enough hormone. Thermostat off +5.", src: ['NIDDK-HYPO'], fx: s => { s.trouble += 5; } }
  ].concat(commonEvents),
  win: [{ t: "The heater's dial reads close to usual again. Your techs climb down and pack their tools." }],
  lose: [{ t: 'The thermostat is too far off for your crew to keep up. Dana goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the thermostat is still off. Dana goes back to the doctor.' }],
  debrief: firstSteps.concat([
    { t: "Most often the immune system attacks the thyroid (Hashimoto's disease), and the gland makes less hormone.", src: ['NIDDK-HYPO'] },
    { t: 'The pituitary senses less hormone and sends more TSH, to tell the thyroid to work harder.', src: ['ATA-TFT', 'MLP-TSH'] },
    { t: 'So TSH is high and the hormone is low. TSH moves the opposite way to the hormone.', src: ['ATA-TFT', 'ATA-HYPO'] },
    { t: "Without enough hormone, many of the body's functions slow down. A person may feel cold and tired.", src: ['NIDDK-HYPO', 'ATA-HYPO'] },
    earlyWarning,
    { t: 'The constant push of TSH can make the gland grow (a goiter).', src: ['ATA-GOITER'] }
  ])
}));

// ---------------- case 2: overactive ----------------
Trail.addCase(Object.assign({}, shared, {
  id: 'thyroid-high', order: 91,
  title: "Omar's racing heart",
  place: 'The thermostat loop',
  patient: { name: 'Omar', age: 38, hair: C.black, shirt: C.dgreen },
  energy: { name: "Omar's energy", start: 6, max: 8 },
  restText: 'Omar rests for a day. Energy comes back, and one more tech joins your crew.',
  status: (s) => [{ t: 'Omar feels hot and shaky, and his heart feels like it is racing.', src: ['ATA-HYPER'] }]
    .concat(s.doctor ? [{ t: "Omar's blood test showed TSH low and the thyroid hormone high.", src: ['ATA-TFT'] }] : [])
    .concat(s.called ? [{ t: "Your techs know which way to turn the heater's dial: down." }] : []),
  intro: [
    { scene: 'map', t: [
      { t: 'Omar, age 38, feels hot and shaky, and his heart feels like it is racing.', src: ['ATA-HYPER'] },
      { t: 'The pituitary is a pea-sized gland at the base of the brain. The thyroid is a butterfly-shaped gland in the lower front of the neck, near the windpipe.', src: ['MLP-PIT', 'NCI-THY', 'ATA-TFT'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'The thyroid and the pituitary act in many ways like a heater and a thermostat.', src: ['ATA-TFT'], cls: 'fact' },
      { t: 'The pituitary sends TSH into the blood, and TSH tells the thyroid how much hormone to make. The hormone is carried in the blood to every tissue.', src: ['ATA-TFT', 'MLP-TSH'], cls: 'fact' },
      { t: "You are Chief Tech Juno. Your dial techs are this game's helpers; no gland has a real dial. Find out which way Omar's thermostat is off, make the call, and turn the heater's dial back." }] }
  ],
  clues: [
    sharedClue1,
    { t: "With too much thyroid hormone, many of the body's functions speed up. A person may feel hot and shaky, with a racing heart.", src: ['NIDDK-HYPER', 'ATA-HYPER'] },
    { t: 'The pituitary senses the hormone. When the hormone is too high, it makes little or no TSH.', src: ['ATA-TFT', 'MLP-TSH'] },
    { t: "Y-shaped antibodies cling to the gland. In Graves' disease, antibodies push all the cells of the thyroid to make too much hormone.", src: ['ATA-HYPER'] }
  ],
  doctor: Object.assign({}, shared.doctor, { texts: [
    { t: "The doctor checks the amount of TSH in Omar's blood first, as health professionals usually do.", src: ['NIDDK-TESTS'] },
    { t: 'The test shows TSH close to zero and the thyroid hormone high.', src: ['ATA-HYPER', 'ATA-TFT'] },
    { t: 'Remember who answers whom: the thermostat sets TSH by the hormone it senses.' }
  ] }),
  tools: [{
    id: 'listen', label: 'Ask why TSH is so low', hint: '1 energy · +1 tech', requires: 'doctor', once: true, energy: 1,
    use(s) { s.score += 10; s.crew += 1; return [
      { t: 'TSH close to zero means there is too much hormone, and the pituitary is trying to stop the thyroid from making more.', src: ['ATA-HYPER'], cls: 'fact' },
      { t: 'But the gland does not listen to TSH and keeps making too much hormone.', src: ['ATA-HYPER'], cls: 'fact' },
      { t: 'One more tech joins your crew.' }]; }
  }],
  call: {
    label: 'Make the call', q: "Which way is Omar's thermostat off?",
    options: [
      { label: 'Underactive thyroid: the heater makes too little hormone', why: "Not this time. With too little hormone, the body's functions slow down, and the pituitary sends more TSH, not less.", src: ['NIDDK-HYPO', 'MLP-TSH'] },
      { label: 'Overactive thyroid: the heater makes too much hormone', correct: true, why: 'Right. The thyroid makes too much hormone, and the pituitary turns TSH down, close to zero, trying to stop it. The gland does not listen.', src: ['ATA-HYPER', 'NIDDK-TESTS'] },
      pituitaryOption
    ],
    right: "Your techs know which way to turn the heater's dial now. They work twice as hard."
  },
  events: [
    { t: 'A restless night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Omar takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Omar sweats more than usual and feels hot.', src: ['ATA-HYPER'] },
    { t: "Omar's hands shake a little today.", src: ['ATA-HYPER'] },
    { t: 'The antibodies keep pushing the gland, and it keeps making too much hormone. Thermostat off +5.', src: ['ATA-HYPER'], fx: s => { s.trouble += 5; } }
  ].concat(commonEvents),
  win: [{ t: "The heater's dial reads close to usual again. Your techs climb down and pack their tools." }],
  lose: [{ t: 'The thermostat is too far off for your crew to keep up. Omar goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the thermostat is still off. Omar goes back to the doctor.' }],
  debrief: firstSteps.concat([
    { t: "Most often, antibodies made by the immune system push the thyroid to make too much hormone (Graves' disease).", src: ['ATA-HYPER'] },
    { t: 'The pituitary senses the extra hormone and turns its TSH down, sometimes close to zero, trying to stop the gland.', src: ['NIDDK-TESTS', 'ATA-HYPER'] },
    { t: 'But the gland does not listen to TSH and keeps making too much hormone.', src: ['ATA-HYPER'] },
    { t: 'So TSH is low and the hormone is high. TSH moves the opposite way to the hormone.', src: ['ATA-TFT'] },
    { t: "With too much hormone, many of the body's functions speed up. A person may feel hot and shaky, with a racing heart.", src: ['NIDDK-HYPER', 'ATA-HYPER'] },
    earlyWarning
  ])
}));
})();
