// Cases: The pebble on the trail (a small kidney stone that passes) and The stone that got stuck (a larger stone that blocks the ureter).
// Facts come from ../../kidney-stones/SOURCES.md only. Every sentence and its source line: ../notes/kidney-stones.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'NIDDK-DF': { t: 'Definition & Facts for Kidney Stones', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed May 2017', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/definition-facts' },
  'NIDDK-SC': { t: 'Symptoms & Causes of Kidney Stones', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed May 2017', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/symptoms-causes' },
  'NIDDK-TX': { t: 'Treatment for Kidney Stones', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed May 2017', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/treatment' },
  'NIDDK-UT': { t: 'The Urinary Tract & How It Works', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed June 2020', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-tract-how-it-works' },
  'MLP-CR': { t: 'Crystals in Urine (Lab Tests)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'last updated 19 Dec 2024', url: 'https://medlineplus.gov/lab-tests/crystals-in-urine/' },
  NHS: { t: 'Kidney stones', org: 'NHS', date: 'page last reviewed 17 Sep 2026', sec: 'Symptoms; Treatments', url: 'https://www.nhs.uk/conditions/kidney-stones/' },
  'SEER-K': { t: 'SEER Training Modules: Kidneys', org: 'National Cancer Institute (NIH)', date: 'no date shown; read 20 Dec 2026', url: 'https://training.seer.cancer.gov/anatomy/urinary/components/kidney.html' },
  'SEER-U': { t: 'SEER Training Modules: Ureters', org: 'National Cancer Institute (NIH)', date: 'no date shown; read 20 Dec 2026', url: 'https://training.seer.cancer.gov/anatomy/urinary/components/ureters.html' },
  'SEER-B': { t: 'SEER Training Modules: Urinary Bladder', org: 'National Cancer Institute (NIH)', date: 'no date shown; read 20 Dec 2026', url: 'https://training.seer.cancer.gov/anatomy/urinary/components/bladder.html' }
};

// ================= geometry: the lower body from the front, as on the patient page =================
// The kidney on the right of the picture (the patient's left) is drawn cut open; the stone travels down its ureter.
const UR = [[110, 50], [107, 60], [105, 76], [104, 94], [103, 110], [101, 124], [98, 136], [95, 142]]; // ureter, stone side
const UL = [[71, 62], [74, 72], [76, 88], [77, 104], [78, 118], [80, 130], [83, 138], [86, 142]];   // ureter, other side
const CUP = [121, 49];
const ROUTE = [CUP].concat(UR, [[90, 148], [90, 158], [90, 179]]);
function lengths(p) { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; }
const RL = lengths(ROUTE), URL_ = lengths(UR);
const F_H = RL[1] / RL[RL.length - 1], F_BL = RL[UR.length] / RL[RL.length - 1];
const U_STUCK = URL_[2] / URL_[URL_.length - 1]; // the larger stone sticks at UR[2], just below the kidney
const STUCK = UR[2];
function along(p, L, f) {
  const T = L[L.length - 1] * Math.max(0, Math.min(1, f)); let i = 1;
  while (i < L.length - 1 && L[i] < T) i++;
  const a = p[i - 1], b = p[i], u = (T - L[i - 1]) / ((L[i] - L[i - 1]) || 1);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, b[0] - a[0], b[1] - a[1]];
}
function edgeL(y) { // the left edge of the torso; the right edge is 180 - x
  const P = [[0, 30], [30, 28], [70, 24], [110, 16], [150, 10], [180, 8]];
  for (let i = 0; i < P.length - 1; i++) { const [y0, x0] = P[i], [y1, x1] = P[i + 1]; if (y <= y1) return x0 + (x1 - x0) * (y - y0) / (y1 - y0); }
  return 8;
}
function ellD(d, x0, y0, rx, ry, c1, c2, den) { x0 = Math.round(x0); y0 = Math.round(y0); ry = Math.max(1, Math.round(ry)); for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry)))); d.dither(x0 - w, y0 + y, 2 * w + 1, 1, c1, c2, den); } }
function path(d, p, w, c) { for (let i = 0; i < p.length - 1; i++) d.thick(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], w, c); }

function bean(d, x, y, rx, ry) { // a whole kidney, notch toward the spine (to the right here)
  d.ellipse(x, y, rx + 1, ry + 1, C.plum); ellD(d, x, y, rx, ry, C.brown, C.red, 0.3);
  ellD(d, x - 4, y - 6, 3, 7, C.red, C.skin, 0.2);
  d.ellipse(x + rx, y + 2, 4, 6, C.skin); d.disc(x + rx - 3, y + 3, 2, C.yellow);
}
function cutKidney(d, x, y, rx, ry, cheap) { // cut open: outer tissue, striped pyramids, cups and the funnel; hilum on the left
  d.ellipse(x, y, rx + 1, ry + 1, C.plum);
  if (cheap) d.ellipse(x, y, rx, ry, C.red); else ellD(d, x, y, rx, ry, C.red, C.brown, 0.22);
  const hx = x - rx + 2, hy = y + 2;
  d.ellipse(x - rx * 0.4, y + 1, rx * 0.42, ry * 0.42, C.skin);
  [-1.2, -0.6, 0, 0.6, 1.2].forEach(a => {
    const bx = x + Math.cos(a) * (rx - 2), by = y + Math.sin(a) * (ry - 2);
    const ax = bx + (hx - bx) * 0.42, ay = by + (hy - by) * 0.42;
    let nx = -(ay - by), ny = ax - bx; const L = Math.hypot(nx, ny) || 1, w = Math.max(2, rx * 0.3); nx /= L; ny /= L;
    d.poly([[bx + nx * w, by + ny * w], [bx - nx * w, by - ny * w], [ax, ay]], C.plum);
    d.line(bx, by, ax, ay, C.brown); if (!cheap || rx > 20) { d.line(bx + nx * w * 0.5, by + ny * w * 0.5, ax, ay, C.red); }
    const cx2 = ax + (hx - ax) * 0.16, cy2 = ay + (hy - ay) * 0.16;
    d.thick(cx2, cy2, hx + 2, hy, Math.max(2, Math.round(rx * 0.12)), C.yellow); d.disc(cx2, cy2, Math.max(1, Math.round(rx * 0.1)), C.yellow);
  });
  d.disc(hx + 2, hy, Math.max(2, Math.round(rx * 0.18)), C.yellow); d.ring(hx + 2, hy, Math.max(2, Math.round(rx * 0.18)), C.amber);
}

function painGlow(d) { // the side on the stone's side, spreading toward the groin (NHS, as shaded on the patient page)
  for (let y = 36; y < 104; y++) {
    const xr = Math.round(180 - edgeL(y)) - 1, x0 = xr - 24;
    for (let x = x0; x < xr; x++) { const den = 0.62 * Math.max(0, 1 - Math.abs(y - 66) / 36) * ((x - x0) / 24); if (den > 0) d.dither(x, y, 1, 1, C.skin, C.red, den); }
  }
  for (let y = 154; y < 180; y++) for (let x = 106; x < 140; x++) { const r = Math.hypot(x - 122, (y - 170) * 1.2); if (r < 15) d.dither(x, y, 1, 1, C.skin, C.red, 0.5 * (1 - r / 15)); }
}

// the lens: a round close-up on the right, joined to the spot on the trail
const LX = 252, LY = 82, LR = 50;
function fatPix(d, dx, dy) {
  const gx = Math.floor((dx + 200) / 10), gy = Math.floor((dy + 200) / 10);
  const cx = gx * 10 - 195 + (d.hash(gx, gy) - 0.5) * 3, cy = gy * 10 - 195 + (d.hash(gy, gx + 9) - 0.5) * 3;
  const r = Math.hypot(dx - cx, dy - cy);
  return r > 4.2 && r < 5.4 ? C.lgrey : r < 2 && d.hash(gx + 3, gy) < 0.3 ? C.white : C.skin;
}
function lumStuck(dy) { return dy < -6 ? 11 : dy < 10 ? Math.round(11 - (dy + 6) * 0.5) : 3; }
function tubePix(d, dx, dy, lum, held) {
  const a = Math.abs(dx);
  if (a < lum) return held ? (((dx + dy) & 1) ? C.amber : C.yellow) : C.yellow;
  if (a < lum + 2) return C.white;                                         // lining
  if (a < lum + 9) { const k = a - lum - 2; if (k < 3) return (dy & 3) === 0 ? C.plum : C.red; return k % 2 ? C.plum : C.red; } // muscle: inner circular, outer lengthwise
  if (a < lum + 12) return ((dx + dy) & 1) ? C.brown : C.amber;           // outer coat
  return fatPix(d, dx, dy);
}
function cupPix(d, dx, dy) {
  const ex = dx / 22, ey = (dy - 20) / 15, e = ex * ex + ey * ey;
  if (dy > 30 && Math.abs(dx) < 5) return C.yellow;                       // the funnel
  if (dy > 30 && Math.abs(dx) < 7) return C.white;
  if (e < 1 && dy > 6) return C.yellow;                                    // urine in the cup
  const hw = 26 * (8 - dy) / 58;
  if (dy <= 8 && Math.abs(dx) < hw) { const ang = Math.atan2(dx, 8 - dy); return (Math.floor(ang * 30 + 100) & 1) ? C.plum : C.red; } // striped pyramid
  if (e < 1.4 && dy > -2) return C.white;                                  // the cup's wall
  if (dy < -6) return (((dx * 7 + dy * 13) % 5 + 5) % 5 === 0) ? C.brown : C.red; // kidney tissue
  return fatPix(d, dx, dy);
}
const UX = -14; // where the ureter runs through the bladder wall in the bladder close-up
function bladderPix(d, dx, dy) {
  const a = Math.abs(dx - UX), fold = 10 + Math.round(Math.sin(dx * 0.6) * 1.5);
  if (dy < 11 && a < 4) return C.yellow;
  if (dy < 10 && a < 6) return C.white;
  if (dy < -8 && a < 12) return (dy & 3) === 0 ? C.plum : C.red;
  if (dy < -8) return fatPix(d, dx, dy);
  if (dy < fold - 1) return ((((dx + dy) % 4) + 4) % 4 === 0 || (((dx - dy) % 5) + 5) % 5 === 0) ? C.plum : C.red; // interwoven muscle
  if (dy < fold + 2) return C.white;                                       // folded lining
  return ((dx * 5 + dy * 3) % 11 === 0) ? C.white : C.yellow;              // urine in the bladder
}
function lensPix(d, mode) {
  if (mode === 'cup') return (dx, dy) => cupPix(d, dx, dy);
  if (mode === 'bladder') return (dx, dy) => bladderPix(d, dx, dy);
  if (mode === 'stuck') return (dx, dy) => tubePix(d, dx, dy, lumStuck(dy), dy < 4);
  if (mode === 'held') return (dx, dy) => tubePix(d, dx, dy, lumStuck(dy - 40), dy - 40 < 4);
  return (dx, dy) => tubePix(d, dx, dy, 7, false);
}
function lensBg(d, mode) {
  d.disc(LX + 2, LY + 3, LR + 3, C.black);
  const fn = lensPix(d, mode);
  for (let dy = -LR; dy <= LR; dy++) { const w = Math.floor(Math.sqrt(LR * LR - dy * dy)); for (let dx = -w; dx <= w; dx++) d.px(LX + dx, LY + dy, fn(dx, dy)); }
  if (mode === 'bladder') { d.poly([[LX + UX + 5, LY + 9], [LX + UX - 3, LY + 17], [LX + UX + 5, LY + 13]], C.skin); d.line(LX + UX + 5, LY + 9, LX + UX - 3, LY + 17, C.white); }
  d.ring(LX, LY, LR, C.lgrey); d.ring(LX, LY, LR + 1, C.white); d.ring(LX, LY, LR + 2, C.grey);
}
function hr(d, dy, x0, x1, c) { if (dy < -LR || dy > LR) return; const w = Math.floor(Math.sqrt(LR * LR - dy * dy)); const a = Math.max(x0, -w), b = Math.min(x1, w); if (b >= a) d.R(LX + a, LY + dy, b - a + 1, 1, c); }
function lensWaves(d, t, lumAt, y0, y1, n) { // squeeze waves: the muscle narrows the tube as each wave passes down
  const span = y1 - y0;
  for (let k = 0; k < n; k++) {
    const yy = Math.round(y0 + (((d.reduce ? 0 : t) * 16 + k * span / n) % span));
    for (let j = 0; j < 4; j++) { const dy = yy + j, L = lumAt(dy); hr(d, dy, -L - 2, -L + 1, C.red); hr(d, dy, -L + 2, -L + 3, C.white); hr(d, dy, L - 3, L - 2, C.white); hr(d, dy, L - 1, L + 2, C.red); }
  }
}
function motes(d, t, y0, y1, xw, n, speed) { const span = y1 - y0; for (let k = 0; k < n; k++) { const dy = Math.round(y0 + (((d.reduce ? 0 : t) * speed + k * 17) % span)); hr(d, dy, (k * 37) % (2 * xw + 1) - xw, (k * 37) % (2 * xw + 1) - xw, C.white); } }
function stoneAt(d, x, y, r, seed) { // a jagged yellow-brown stone (NIDDK-DF)
  const pts = [], inn = [];
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.3, rr = r * (0.74 + 0.4 * d.hash(k, seed)); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); inn.push([x + Math.cos(a) * rr * 0.66 - 0.5, y + Math.sin(a) * rr * 0.66 - 0.5]); }
  d.poly(pts, C.brown); d.poly(inn, C.amber); d.px(x - 1, y - Math.round(r * 0.4), C.yellow); d.px(x, y - Math.round(r * 0.4), C.yellow); if (r > 5) { d.px(x + 2, y + 1, C.brown); d.px(x + 3, y + 2, C.brown); }
}
function crystal(d, x, y) { x = Math.round(x); y = Math.round(y); d.px(x, y - 1, C.white); d.px(x - 1, y, C.white); d.px(x + 1, y, C.white); d.px(x, y + 1, C.white); d.px(x, y, C.lgrey); }
// Pip, the player's trail scout: a character of our own, small enough to ride in the urine
function pipBig(d, x, y) {
  x = Math.round(x); y = Math.round(y);
  d.R(x - 5, y - 10, 11, 4, C.black); d.R(x - 3, y - 12, 7, 2, C.black); d.R(x - 4, y - 8, 9, 13, C.black); d.R(x - 4, y + 4, 9, 4, C.black);
  d.R(x - 4, y - 9, 9, 2, C.amber); d.R(x - 2, y - 11, 5, 2, C.amber); d.px(x, y - 11, C.yellow);
  d.R(x - 3, y - 7, 7, 5, C.skin); d.px(x - 1, y - 6, C.black); d.px(x + 2, y - 6, C.black); d.px(x, y - 4, C.plum); d.px(x + 1, y - 4, C.plum);
  d.R(x - 3, y - 2, 7, 6, C.navy); d.R(x - 3, y + 1, 7, 1, C.amber); d.px(x + 3, y - 1, C.yellow);
  d.R(x - 3, y + 4, 2, 3, C.navy); d.R(x + 2, y + 4, 2, 3, C.navy); d.R(x - 3, y + 6, 2, 1, C.black); d.R(x + 2, y + 6, 2, 1, C.black);
}
function pipSmall(d, x, y) { x = Math.round(x); y = Math.round(y); d.R(x - 3, y - 4, 7, 8, C.black); d.R(x - 2, y - 3, 5, 1, C.amber); d.R(x - 1, y - 2, 3, 2, C.skin); d.R(x - 1, y, 3, 3, C.navy); d.px(x + 1, y + 1, C.yellow); }
function lensLink(d, x, y) { // dotted lines from the spot on the trail to the lens
  d.ring(Math.round(x), Math.round(y), 5, C.white);
  [[LX - 36, LY - 35], [LX - 36, LY + 35]].forEach(([ex, ey]) => { const n = Math.hypot(ex - x, ey - y); for (let k = 7; k < n; k += 3) d.px(x + (ex - x) * k / n, y + (ey - y) * k / n, C.white); });
}
function mapWaves(d, s, t, uMax, off) { // the crew: squeeze waves running down the ureter
  const n = Math.min(6, Math.max(1, s.crew));
  for (let k = 0; k < n; k++) {
    const u = ((((d.reduce ? 0 : t) * 0.12) + k / n) % 1) * uMax, p = along(UR, URL_, u), L = Math.hypot(p[2], p[3]) || 1, nx = -p[3] / L, ny = p[2] / L;
    d.R(p[0] + nx * off - 1, p[1] + ny * off - 1, 2, 2, C.white); d.R(p[0] - nx * off - 1, p[1] - ny * off - 1, 2, 2, C.white);
  }
  const ct = d.since('crew');
  if (ct < 1.6) { const p = along(UR, URL_, Math.min(1, ct / 1.4) * uMax); d.ring(p[0], p[1], off + 2, C.white); d.ring(p[0], p[1], off + 3, C.yellow); }
}

// o: { held: -1 or 0..4, pain, flags: n, lens: mode }
function mapBg(d, o) {
  d.dither(0, 0, d.W, d.H, C.navy, C.black, 0.35);
  for (let i = 0; i < 26; i++) d.px(186 + d.hash(i, 61) * 132, d.hash(i, 62) * 178, C.blue);
  for (let y = 0; y < 180; y++) { const xl = Math.round(edgeL(y)), xr = 180 - xl; d.R(xl, y, xr - xl + 1, 1, C.brown); d.R(xl + 1, y, xr - xl - 1, 1, C.skin); d.dither(xl + 1, y, 4, 1, C.skin, C.brown, 0.28); d.dither(xr - 4, y, 4, 1, C.skin, C.brown, 0.28); }
  if (o.pain) painGlow(d);
  // hip bones and the bony ring of the pelvis
  [50, 130].forEach(x => { d.ellipse(x, 126, 22, 14, C.grey); ellD(d, x, 126, 20, 12, C.lgrey, C.white, 0.1); });
  [[62, 136, 78, 164], [118, 136, 102, 164], [78, 164, 102, 164]].forEach(([a, b, c2, e]) => { d.thick(a, b, c2, e, 5, C.grey); d.thick(a, b, c2, e, 3, C.lgrey); });
  // spine and sacrum
  for (let y = -2; y < 112; y += 10) { d.rrect(83, y, 15, 8, 2, C.lgrey, C.grey); d.R(86, y + 2, 9, 1, C.white); }
  d.poly([[80, 112], [101, 112], [97, 141], [84, 141]], C.grey); d.poly([[82, 113], [99, 113], [96, 139], [85, 139]], C.lgrey);
  for (let k = 0; k < 3; k++) { d.px(86, 119 + k * 7, C.grey); d.px(95, 119 + k * 7, C.grey); }
  // kidneys: the one on the left of the picture sits a little lower (SEER-K)
  bean(d, 60, 58, 12, 19);
  cutKidney(d, 121, 48, 13, 20, false);
  // lower ribs over the kidneys' tops
  const R1 = [[83, 3], [70, 5], [54, 11], [42, 21], [35, 33]], R2 = [[83, 14], [68, 18], [55, 26], [47, 37]];
  [R1, R2].forEach(r => { [r, r.map(p => [180 - p[0], p[1]])].forEach(q => { path(d, q, 3, C.grey); path(d, q.map(p => [p[0], p[1] - 1]), 1, C.white); }); });
  // ureters
  path(d, UL, 4, C.brown); path(d, UL, 2, C.yellow);
  if (o.held >= 0) {
    const up = UR.slice(0, 3), lo = UR.slice(2);
    path(d, lo, 3, C.brown); for (let i = 0; i < lo.length - 1; i++) { const n = Math.hypot(lo[i + 1][0] - lo[i][0], lo[i + 1][1] - lo[i][1]); for (let k = 0; k < n; k += 3) d.px(lo[i][0] + (lo[i + 1][0] - lo[i][0]) * k / n, lo[i][1] + (lo[i + 1][1] - lo[i][1]) * k / n, C.yellow); }
    path(d, up, 5 + o.held, C.brown); path(d, up, 3 + o.held, C.amber); path(d, up, 1, C.yellow);
  } else { path(d, UR, 4, C.brown); path(d, UR, 2, C.yellow); }
  // bladder and urethra
  d.ellipse(90, 148, 18, 12, C.red); ellD(d, 90, 148, 16, 10, C.skin, C.red, 0.4);
  d.line(76, 146, 104, 146, C.plum); d.line(78, 151, 102, 151, C.plum); d.line(84, 139, 84, 157, C.plum); d.line(96, 139, 96, 157, C.plum);
  ellD(d, 84, 143, 5, 2, C.skin, C.white, 0.5);
  d.thick(90, 159, 90, 180, 4, C.red); d.line(90, 160, 90, 180, C.yellow);
  // flags where the scouts have been
  (o.flags || []).forEach(([x, y]) => { d.R(x + 3, y - 9, 1, 8, C.black); d.R(x + 4, y - 9, 4, 3, C.yellow); });
  lensBg(d, o.lens);
}

// ================= the full-screen close-up of a kidney cup (case 1 intro) =================
function cupSceneBg(d) {
  for (let y = 0; y < 180; y++) for (let x = 0; x < 320; x++) d.px(x, y, cupPix(d, Math.floor((x - 160) / 2), Math.floor((y - 60) / 2)));
}
function drawCupScene(d, s, t) {
  const T = d.reduce ? 0 : t;
  for (let k = 0; k < 3; k++) { const yy = 78 + ((T * 14 + k * 9) % 24); d.disc(160, yy, 1, C.white); }
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + T * 0.3, rad = 34 - ((T * 3 + k * 5) % 22); crystal(d, 160 + Math.cos(a) * rad, 116 + Math.sin(a) * rad * 0.35); }
  stoneAt(d, 160, 116, 6, 3);
  pipBig(d, 196 + d.wob(1, t, 1, 1.5), 112 + d.wob(2, t, 1, 2));
}
const cupLabels = () => [{ x: 6, y: 10, text: 'kidney tissue', align: 'l' }, { x: 174, y: 82, text: 'urine drips out', align: 'l' },
  { x: 236, y: 100, text: 'cup (calyx)', align: 'l' }, { x: 148, y: 116, text: 'crystals stuck together: a stone', align: 'r' }, { x: 174, y: 170, text: 'on to the funnel and the ureter', align: 'l' }];

// ================= case 1: a small stone on the move =================
function zone(f) { return f < F_H ? 'cup' : f < F_BL ? 'ureter' : 'bladder'; }
function drawSmall(d, s, t) {
  let tr = s.trouble; const ct = d.since('crew');
  if (ct < 1.6 && s.sub.fromT !== undefined) tr = s.sub.fromT + (s.trouble - s.sub.fromT) * Math.min(1, ct / 1.2);
  const f = 1 - tr / 100, p = along(ROUTE, RL, f), z = zone(1 - s.trouble / 100);
  mapWaves(d, s, t, 1, 3);
  const bob = d.wob(0, t, 0.6, 3);
  if (f < 0.995) { d.R(Math.round(p[0]) - 1, Math.round(p[1] + bob) - 1, 3, 3, C.brown); d.px(Math.round(p[0]), Math.round(p[1] + bob) - 1, C.amber); }
  pipSmall(d, p[0] + 7, p[1] - 5 + bob);
  if (d.since('look') < 1.6) d.ring(Math.round(p[0]), Math.round(p[1]), 8 + Math.floor(d.since('look') * 6) % 4, C.yellow);
  lensLink(d, p[0], p[1]);
  // the close-up
  if (z === 'ureter') {
    lensWaves(d, t, () => 7, -LR, LR, 3); motes(d, t, -LR, LR, 5, 6, 22);
    stoneAt(d, LX, LY + 6 + d.wob(1, t, 1, 3), 4.5, 7); pipBig(d, LX, LY - 10 + d.wob(2, t, 1, 3));
  } else if (z === 'bladder') {
    const q = Math.max(0, Math.min(1, (f - F_BL) / (1 - F_BL)));
    const sx = q < 0.35 ? UX : UX + (4 - UX) * (q - 0.35) / 0.65, sy = q < 0.35 ? -30 + q / 0.35 * 42 : 12 + (q - 0.35) / 0.65 * 30;
    stoneAt(d, LX + sx, LY + sy, 4.5, 7); pipBig(d, LX + sx + 12, LY + sy - 4 + d.wob(3, t, 1, 2));
  } else { stoneAt(d, LX, LY + 22, 4.5, 7); pipBig(d, LX + 12, LY + 18); }
}
function smallLabels(s) {
  const z = zone(1 - s.trouble / 100);
  return [{ x: 14, y: 56, text: 'kidney', align: 'l' }, { x: 70, y: 96, text: 'ureter', align: 'r' }, { x: 110, y: 152, text: 'bladder', align: 'l' }, { x: 96, y: 172, text: 'urethra', align: 'l' },
    { x: LX, y: 146, text: z === 'ureter' ? "close-up: the ureter's muscle wall" : z === 'bladder' ? 'close-up: the flap into the bladder' : 'close-up: a cup in the kidney' }];
}

Trail.addCase({
  id: 'stone-small', order: 40, group: 'Kidneys',
  title: 'The pebble on the trail',
  place: 'Kidney to bladder',
  patient: { name: 'Tomas', age: 35, hair: C.black, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'Trail to go', start: 90, max: 100, growth: 0, rate: 0 },
  crew: { name: 'Squeeze waves', start: 3, power: 3, passive: 0.5, verb: 'Send a squeeze wave',
    fact: { t: 'The ureter has a muscle layer in its wall. It squeezes in waves that push the urine down.', src: ['SEER-U'] },
    text: 'A wave runs down the ureter, and the urine carries the little stone along.' },
  energy: { name: "Tomas's energy", start: 8, max: 8 },
  days: 10,
  restText: 'A quiet day for Tomas. Energy comes back, and your crew gets one more wave.',
  lookLabel: 'Look closer',
  init(s) { s.sub.fromT = s.trouble; },
  crewHit(s, hit) { s.sub.fromT = s.trouble; s.trouble -= hit; },
  status: (s) => {
    const z = zone(1 - s.trouble / 100), f = 1 - s.trouble / 100;
    const out = [{ t: 'Tomas feels little or no pain.', src: ['NIDDK-DF', 'MLP-CR'] }];
    if (z === 'ureter') out.push({ t: 'Pip and the stone are in the ureter, on the way to the bladder.' });
    else if (z === 'bladder' && f < (F_BL + 1) / 2) out.push({ t: 'Where the ureter opens into the bladder, a small flap lets urine in and keeps it from flowing back up.', src: ['SEER-B'] });
    else if (z === 'bladder') out.push({ t: 'From the bladder, the urethra carries urine out of the body.', src: ['NIDDK-UT'] });
    return out;
  },
  intro: [
    { scene: 'cup', t: [{ t: 'Tomas, age 35, feels fine today.' },
      { t: 'Inside each kidney, urine drips into small cups (calyces), gathers in a funnel (the renal pelvis) and flows on into the ureter.', src: ['SEER-K'], cls: 'fact' },
      { t: "In one of Tomas's kidney cups, something small and hard has started to move." }] },
    { scene: 'main', t: [{ t: 'The kidneys sit just below the rib cage, one on each side of the spine. They filter the blood and make urine.', src: ['NIDDK-UT', 'MLP-CR'], cls: 'fact' },
      { t: "You are Pip, a trail scout small enough to ride in the urine. Your crew is the ureter's squeeze waves. Find out what is travelling down Tomas's trail, and see it to the end." }] }
  ],
  clues: [
    { t: 'Up close, it is hard, jagged and yellow-brown. Minerals in the urine clumped into crystals, and the crystals stuck together into a stone.', src: ['NIDDK-DF', 'MLP-CR'] },
    { t: 'It is tiny, as small as a grain of sand.', src: ['NIDDK-DF'] },
    { t: 'Urine still flows past it. Each squeeze wave pushes the urine down, and the stone moves down with it.', src: ['SEER-U'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor draws the inside of a kidney for Tomas.' },
      { t: 'Urine drips into small cups (calyces), gathers in a funnel (the renal pelvis) and flows on into the ureter.', src: ['SEER-K'] },
      { t: 'A stone can be as small as a grain of sand or as large as a pea. Small stones often cause no symptoms.', src: ['NIDDK-DF', 'NHS'] },
      { t: 'A lab can test a passed stone to find out what it is made of.', src: ['NIDDK-TX'] }
    ],
    inset(d, s, t, cx, cy, r) {
      d.disc(cx, cy, r, C.skin); d.thick(cx - 9, cy + 6, cx - 26, cy + 46, 6, C.brown); d.thick(cx - 9, cy + 6, cx - 26, cy + 46, 3, C.yellow);
      cutKidney(d, cx + 10, cy, 24, 34, true); stoneAt(d, cx + 1, cy + 3, 2.5, 7);
    },
    insetLabel: "the doctor's sketch: inside a kidney"
  },
  call: {
    label: 'Name what is on the trail', q: "What is travelling down Tomas's ureter?",
    options: [
      { label: 'A small stone, passing on its own', correct: true, why: 'Right. A small stone may pass through the urinary tract on its own, with little or no pain.', src: ['NIDDK-DF'] },
      { label: 'A larger stone, stuck and blocking the urine', why: 'Not this one. A stuck stone blocks the flow of urine, so urine is held back above it. Your scouts saw urine flowing past this stone.', src: ['NIDDK-DF', 'MLP-CR'] },
      { label: 'Loose crystals, still in a kidney cup', why: 'Not quite. Crystals can stick together into a stone, and this one has already left the kidney for the ureter.', src: ['MLP-CR', 'NIDDK-DF'] }
    ],
    right: 'Now you know what you are guiding. In this game, a right call makes every wave push twice as hard.'
  },
  events: [
    { t: 'Tomas stays up late. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Tomas sleeps well. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A strong wave squeezes down the ureter and pushes the urine on. Trail −5.', src: ['SEER-U'], fx: s => { s.sub.fromT = s.trouble; s.trouble -= 5; } },
    { t: 'Tomas notices nothing at all today. Small stones are common and may cause no symptoms.', src: ['NHS'] },
    { t: 'The kidneys keep filtering the blood and making urine, and it flows on down the trail.', src: ['MLP-CR', 'SEER-U'] },
    { t: 'Pip waves to a passing drop of urine. Nothing else happens.' }
  ],
  win: [{ t: "The little stone leaves Tomas's body in the urine, through the urethra.", src: ['MLP-CR', 'NIDDK-UT'] },
    { t: 'Small stones may pass without being noticed.', src: ['NHS'] }],
  lose: [{ t: 'The stone is still on the trail. Tomas goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the stone is still on its way.' }, { t: 'Passing a stone can take a few weeks.', src: ['NHS'] }],
  debrief: [
    { t: 'The kidneys filter the blood and make urine. Inside each kidney, urine drips into small cups, gathers in a funnel and flows on into the ureter.', src: ['MLP-CR', 'SEER-K'] },
    { t: 'When urine holds high levels of certain minerals, they can clump into crystals, and crystals can stick together into a stone.', src: ['MLP-CR', 'NIDDK-DF'] },
    { t: 'A stone can be as small as a grain of sand or as large as a pea.', src: ['NIDDK-DF'] },
    { t: 'The ureter is a small tube, about 25 cm long, that carries urine to the bladder. Its muscle layer squeezes in waves that push the urine down.', src: ['SEER-U'] },
    { t: 'A small stone may pass all the way through on its own, with little or no pain.', src: ['NIDDK-DF', 'MLP-CR'] },
    { t: 'Where the ureter opens into the bladder, a small flap lets urine in and keeps it from flowing back up.', src: ['SEER-B'] },
    { t: 'From the bladder, a stone can leave the body in the urine, through the urethra. Passing a stone can take a few weeks.', src: ['MLP-CR', 'NIDDK-UT', 'NHS'] },
    { t: 'A lab can test a passed stone to find out what it is made of.', src: ['NIDDK-TX'] }
  ],
  scenes: {
    main: { bg: (d, s) => mapBg(d, { held: -1, lens: zone(1 - s.trouble / 100) }), bgKey: (s) => zone(1 - s.trouble / 100), draw: drawSmall, labels: smallLabels },
    cup: { bg: (d) => cupSceneBg(d), draw: drawCupScene, labels: cupLabels }
  }
});

// ================= case 2: a larger stone that gets stuck =================
const STOPS = [[126, 38], CUP, [107, 62], [106, 70], [94, 146]]; // where Pip stands after 0..4 clues
function found(s) { return s.clueI >= 3 || s.called; }
function heldLvl(s) { return (s.clueI >= 2 || s.called) ? Math.max(0, Math.min(4, Math.floor(s.trouble / 25))) : -1; }
function mode2(s) { if (s.called || s.clueI === 3) return 'stuck'; if (s.clueI >= 4) return 'bladder'; if (s.clueI === 2) return 'held'; return 'cup'; }
function pipAt(d, s) {
  const st = Math.min(s.clueI, 4); let [x, y] = STOPS[st]; const lt = d.since('look');
  if (lt < 1.2 && st > 0) { const [x0, y0] = STOPS[st - 1], k = lt / 1.2; x = x0 + (x - x0) * k; y = y0 + (y - y0) * k; }
  return [x, y];
}
function drawStuck(d, s, t) {
  const held = heldLvl(s), m = mode2(s);
  mapWaves(d, s, t, U_STUCK * 0.96, held >= 0 ? 3 + held / 2 : 3);
  if (!d.reduce) { const ph = (t % 3) / 3; if (ph < 0.45) d.ring(150, 64, 3 + Math.round(ph * 30), C.red); }
  if (found(s)) stoneAt(d, STUCK[0], STUCK[1], 3.2, 11);
  const [px_, py_] = pipAt(d, s); pipSmall(d, px_ + 6, py_ - 4);
  if (d.since('look') < 1.6) d.ring(Math.round(px_), Math.round(py_), 8 + Math.floor(d.since('look') * 6) % 4, C.yellow);
  if (m === 'stuck') lensLink(d, STUCK[0], STUCK[1]); else lensLink(d, px_, py_);
  // the close-up
  if (m === 'stuck') {
    lensWaves(d, t, lumStuck, -LR, -10, 2); motes(d, t, -LR, -6, 8, 5, 6); motes(d, t, 12, LR, 1, 3, 4);
    const ct = d.since('crew'), push = ct < 1.4 ? Math.round(Math.sin(ct * 9) * 1) : 0;
    stoneAt(d, LX, LY + 4 + push, 8, 11); pipBig(d, LX + 2, LY - 24 + d.wob(2, t, 1, 2));
  } else if (m === 'held') {
    lensWaves(d, t, (dy) => lumStuck(dy - 40), -LR, 30, 3); motes(d, t, -LR, 34, 8, 6, 6); pipBig(d, LX, LY - 6 + d.wob(2, t, 1, 2));
  } else if (m === 'bladder') {
    for (let k = 0; k < 3; k++) { const dy = 12 + Math.round(((d.reduce ? 0 : t) * 5 + k * 9) % 26); hr(d, dy, UX + 1 + k * 3, UX + 1 + k * 3, C.white); }
    pipBig(d, LX + 12, LY + 26 + d.wob(2, t, 1, 2));
  } else {
    for (let k = 0; k < 2; k++) { const yy = 10 + ((d.reduce ? 0 : t) * 10 + k * 9) % 16; d.disc(LX, LY + yy, 1, C.white); }
    if (s.clueI >= 1) for (let k = 0; k < 6; k++) { const a = k * 1.05 + (d.reduce ? 0 : t) * 0.4, rad = 12 - k % 3 * 2; crystal(d, LX + Math.cos(a) * rad, LY + 24 + Math.sin(a) * rad * 0.4); }
    pipBig(d, LX + 14, LY + 26 + d.wob(2, t, 1, 2));
  }
}
const CAP2 = { cup: 'close-up: a cup in the kidney', held: 'close-up: the ureter, very full', stuck: 'close-up: the stone, stuck', bladder: 'close-up: the flap into the bladder' };
function stuckLabels(s) {
  return [{ x: 14, y: 56, text: 'kidney', align: 'l' }, { x: 70, y: 96, text: 'ureter', align: 'r' }, { x: 110, y: 152, text: 'bladder', align: 'l' }, { x: 96, y: 172, text: 'urethra', align: 'l' },
    { x: LX, y: 146, text: CAP2[mode2(s)] }];
}

Trail.addCase({
  id: 'stone-stuck', order: 41, group: 'Kidneys',
  title: 'The stone that got stuck',
  place: 'Kidney to bladder',
  patient: { name: 'Mara', age: 46, hair: C.amber, shirt: C.dgreen },
  sources: SOURCES,
  meter: { name: 'Urine held back', start: 20, max: 100, growth: 5, rate: 0.06 },
  crew: { name: 'Squeeze waves', start: 3, power: 0, passive: 0, verb: 'Send a squeeze wave',
    fact: { t: 'The ureter has a muscle layer in its wall. It squeezes in waves that push the urine down.', src: ['SEER-U'] },
    text: 'A wave runs down from the kidney. Just below the kidney it meets something that does not move, and little urine gets past.' },
  energy: { name: "Mara's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Mara rests as best she can. Energy comes back, and your crew gets one more wave.',
  crewHit() { /* the waves do not move a stuck stone in this game; see the notes */ },
  dayEnd(s) {
    if (s.sub.handed) { s.outcome = 'cleared'; if (s.day >= s.c.days) s.day = s.c.days - 1; return; }
    s.trouble += s.c.meter.growth + s.trouble * s.c.meter.rate;
  },
  status: (s) => [{ t: 'Mara has severe pain. It started in her side and spreads toward the groin.', src: ['NIDDK-DF', 'NHS'] }]
    .concat(s.called ? [{ t: 'You know where the trouble is. Take your trail map to the doctor.' }] : []),
  intro: [
    { scene: 'main', t: [{ t: 'Mara, age 46, has severe pain. It started in her side and spreads toward the groin.', src: ['NIDDK-DF', 'NHS'] },
      { t: 'The pain comes and goes in waves.', src: ['NIDDK-SC', 'NHS'], cls: 'fact' }] },
    { scene: 'main', t: [{ t: 'The urinary tract includes two kidneys, two ureters, a bladder and a urethra.', src: ['NIDDK-UT'], cls: 'fact' },
      { t: 'You are Pip, a trail scout small enough to ride in the urine. Start in the kidney on the side that hurts, scout the trail down to the bladder, and find the trouble.' }] }
  ],
  clues: [
    { t: 'In a kidney cup, Pip finds crystals. When urine holds high levels of certain minerals, they can clump into crystals.', src: ['MLP-CR'] },
    { t: 'Just below the kidney, the ureter is wide and full. Urine is being held back here.', src: ['NIDDK-DF', 'MLP-CR'] },
    { t: 'Then a jagged, yellow-brown stone, as large as a pea, fills the tube. Little urine gets past it.', src: ['NIDDK-DF', 'MLP-CR'] },
    { t: 'At the bottom, the flap over the ureter\'s opening lets urine into the bladder. There is no stone in the bladder, and only a trickle arrives from this side.', src: ['SEER-B'] }
  ],
  doctor: {
    texts: [
      { t: 'Mara shows the doctor where it hurts. The pain started in her side and spreads down toward the groin.', src: ['NHS'] },
      { t: 'It comes and goes in waves.', src: ['NIDDK-SC', 'NHS'] },
      { t: 'Sharp pain in the back, side, lower belly or groin is one of the symptoms of kidney stones.', src: ['NIDDK-SC'] },
      { t: 'The doctor would like to know what your scouts find on the trail.' }
    ],
    inset(d, s, t, cx, cy, r) {
      d.disc(cx, cy, r, C.navy);
      d.rrect(cx - 24, cy - 52, 48, 108, 10, C.skin, C.brown); d.R(cx - 2, cy - 50, 4, 64, C.lgrey);
      d.ellipse(cx - 12, cy - 16, 5, 8, C.brown); d.ellipse(cx + 12, cy - 19, 5, 8, C.brown);
      d.line(cx - 8, cy - 12, cx - 4, cy + 22, C.amber); d.line(cx + 8, cy - 15, cx + 4, cy + 22, C.amber); d.ellipse(cx, cy + 25, 7, 5, C.red);
      const pulse = Math.round(d.wob(0, t, 1.5, 2.2));
      d.disc(cx + 20, cy - 10, 9 + pulse, C.red); d.disc(cx + 20, cy - 10, 4, C.amber); d.disc(cx + 9, cy + 36, 5 + pulse, C.red);
      for (let k = 0; k < 8; k++) d.px(cx + 18 - k * 1.2, cy + 2 + k * 3.6, C.yellow);
    },
    insetLabel: 'where Mara feels the pain'
  },
  tools: [{
    id: 'map', label: 'Take your trail map to the doctor', hint: 'ends the case', requires: 'call', once: true, energy: 1, scene: 'doctor',
    use(s, api) { s.sub.handed = true; s.score += 10; api.sfx('good');
      return [{ t: 'Pip shows the doctor the map: a larger stone, stuck in the ureter just below the kidney, with urine held back above it.', src: ['NIDDK-DF', 'MLP-CR'], cls: 'good' },
        { t: 'The doctor decides what comes next.' }]; }
  }],
  call: {
    label: 'Name the trouble', q: "What is the trouble on Mara's trail, and where is it?",
    options: [
      { label: 'A larger stone, stuck in the ureter', correct: true, why: 'Right. A larger stone may get stuck along the way. It blocks the flow of urine, so urine is held back above it.', src: ['NIDDK-DF', 'MLP-CR'] },
      { label: 'A stone still in a kidney cup', why: 'Not this time. Stones form in the kidney, and small stones often cause no symptoms. Pip found this one lower down, in the ureter.', src: ['MLP-CR', 'NHS'] },
      { label: 'A small stone, passing on its own', why: 'Not this time. A small stone may pass with little or no pain. Pip found urine held back above a stone that does not move.', src: ['NIDDK-DF'] },
      { label: 'A stone already in the bladder', why: 'Not this time. From the bladder, a stone can leave the body in the urine, through the urethra. Pip found no stone in the bladder.', src: ['MLP-CR', 'NIDDK-UT'] }
    ],
    right: 'You have found the trouble. Now get your trail map to the doctor.'
  },
  events: [
    { t: 'A restless night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A short nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'The pain eases, then comes back. It can come and go in waves.', src: ['NIDDK-SC', 'NHS'] },
    { t: 'The kidney keeps filtering the blood and making urine, and more of it is held back above the stone. Held back +6.', src: ['MLP-CR', 'NIDDK-DF'], when: found, fx: s => { s.trouble += 6; } },
    { t: 'On the other side, the other ureter keeps carrying urine to the bladder.', src: ['NIDDK-UT'] },
    { t: 'Pip checks the map twice. Nothing else happens.' }
  ],
  win: [{ t: 'Mara is with the doctor, who now knows where the stone is stuck. The doctor decides what comes next.' }],
  lose: [{ t: 'Too long on the trail without an answer. Mara goes back to the doctor.' }],
  time: [{ t: 'Day ten, and Mara is still waiting for an answer. She goes back to the doctor.' }],
  debrief: [
    { t: 'When urine holds high levels of certain minerals, they can clump into crystals, and crystals can stick together into a stone.', src: ['MLP-CR', 'NIDDK-DF'] },
    { t: 'A stone can leave the kidney and travel down the ureter, a small tube about 25 cm long that carries urine to the bladder.', src: ['NIDDK-DF', 'SEER-U'] },
    { t: 'A larger stone may get stuck along the way.', src: ['NIDDK-DF'] },
    { t: 'A stuck stone can block the flow of urine, so the urine is held back above it.', src: ['NIDDK-DF', 'MLP-CR'] },
    { t: 'This can cause severe pain or bleeding. The pain usually starts in the side or the lower back and may spread to the groin.', src: ['NIDDK-DF', 'NHS'] },
    { t: 'The pain may come and go in waves.', src: ['NIDDK-SC', 'NHS'] }
  ],
  scenes: {
    main: {
      bg: (d, s) => mapBg(d, { held: heldLvl(s), pain: true, lens: mode2(s), flags: STOPS.slice(1, Math.min(s.clueI, 4) + 1) }),
      bgKey: (s) => mode2(s) + '|' + heldLvl(s) + '|' + Math.min(s.clueI, 4),
      draw: drawStuck, labels: stuckLabels
    }
  }
});
})();
