// Cases: Mia's itchy arm (a local allergic reaction, hives) and Leo at the party (anaphylaxis).
// Facts come from ../../allergy-anaphylaxis/SOURCES.md, and the pictures follow what ../../allergy-anaphylaxis/index.html shows.
(function () {
const C = Trail.C;

const SOURCES = {
  NIAID: { t: 'Immune Cells', org: 'National Institute of Allergy and Infectious Diseases (NIH)', date: 'last reviewed 2026-02-18', sec: 'Mast cells; B cells', url: 'https://www.niaid.nih.gov/research/immune-cells' },
  NCI: { t: 'NCI Dictionary of Cancer Terms: mast cell', org: 'National Cancer Institute (NIH)', date: 'read December 2026', url: 'https://www.cancer.gov/publications/dictionaries/cancer-terms/def/mast-cell' },
  PP20: { t: 'Anaphylaxis: a 2020 practice parameter update, systematic review, and GRADE analysis (Shaker MS et al.), J Allergy Clin Immunol 2020;145(4):1082-1123', org: 'Joint Task Force on Practice Parameters (AAAAI and ACAAI)', date: 'April 2020', sec: 'Pathogenesis, pp. 1091-1092; Role of epinephrine, p. 1092', url: 'https://www.aaaai.org/Aaaai/media/Media-Library-PDFs/Professional%20Education/Podcasts/Anaphylaxis-2020-grade-document.pdf' },
  PP23: { t: 'Anaphylaxis: a 2023 practice parameter update (Golden DBK et al.), Ann Allergy Asthma Immunol', org: 'Joint Task Force on Practice Parameters (AAAAI and ACAAI)', date: '2023', sec: 'Epinephrine autoinjectors, p. 4; Table 4, p. 10', url: 'https://www.aaaai.org/Aaaai/media/Media-Library-PDFs/Allergist%20Resources/Statements%20and%20Practice%20Parameters/Anaphylaxis-Practice-Paramaters-2023.pdf' },
  MLAL: { t: 'Allergy', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2025-11-19', sec: 'Summary', url: 'https://medlineplus.gov/allergy.html' },
  MLAN: { t: 'Anaphylaxis', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2026-12-11', sec: 'What is, causes, symptoms, treatments', url: 'https://medlineplus.gov/anaphylaxis.html' },
  AAR: { t: 'Allergic Reactions', org: 'American Academy of Allergy, Asthma & Immunology', date: 'page dated 6/18/2026', sec: 'What is the immune system?', url: 'https://www.aaaai.org/tools-for-the-public/conditions-library/allergies/allergic-reactions' },
  AAN: { t: 'Anaphylaxis', org: 'American Academy of Allergy, Asthma & Immunology', date: 'page dated 6/18/2026', sec: 'opening paragraphs', url: 'https://www.aaaai.org/tools-for-the-public/conditions-library/allergies/anaphylaxis' },
  HIVES: { t: 'Hives', org: 'NHS', date: 'reviewed 2024-04-26', sec: 'Symptoms; Causes', url: 'https://www.nhs.uk/conditions/hives/' },
  NHSA: { t: 'Allergies', org: 'NHS', date: 'reviewed 2026-03-05', sec: 'severe allergic reaction', url: 'https://www.nhs.uk/conditions/allergies/' },
  FDA: { t: 'EpiPen and EpiPen Jr (epinephrine injection), prescribing information', org: 'U.S. FDA (label Reference ID 5766590)', date: 'revised 3/2026', sec: '12.1 Mechanism of Action; 12.2 Pharmacodynamics; Patient Information', url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/019430Orig1s120lbl.pdf' },
  MLEPI: { t: 'Epinephrine Injection', org: 'MedlinePlus drug information, National Library of Medicine (NIH)', date: 'revised 2026-06-15', sec: 'why it is prescribed', url: 'https://medlineplus.gov/druginfo/meds/a603002.html' }
};

// How strong the reaction looks, 0 (calm) to 4 (strong), from the game meter.
const lvl = s => Math.max(0, Math.min(4, Math.floor((((s && s.trouble) || 0) + 9) / 20)));

// ---------- shared sprites ----------
// One of the player's scouts: a tiny yellow pod (a game character, not a body cell).
function scout(d, x, y, big) {
  x = Math.round(x); y = Math.round(y);
  if (big) {
    d.capsule(x - 8, y - 4, 17, 9, C.yellow, C.brown); d.R(x - 5, y - 3, 9, 2, C.red);
    d.disc(x + 4, y + 1, 2, C.blue); d.px(x + 3, y, C.white);
    d.R(x - 10, y - 2, 2, 5, C.brown); d.line(x - 2, y - 5, x - 4, y - 9, C.lgrey); d.px(x - 4, y - 10, C.red);
  } else {
    d.capsule(x - 5, y - 3, 11, 7, C.yellow, C.brown); d.px(x + 2, y, C.blue); d.px(x + 3, y, C.blue); d.px(x + 2, y - 1, C.white);
    d.R(x - 7, y - 1, 2, 3, C.brown);
  }
}
// A bit of allergen: a small amber clump with spikes.
function allergen(d, x, y) {
  x = Math.round(x); y = Math.round(y);
  d.disc(x, y, 2, C.amber); d.px(x - 1, y - 1, C.yellow);
  d.px(x - 3, y, C.brown); d.px(x + 3, y, C.brown); d.px(x, y - 3, C.brown); d.px(x, y + 3, C.brown);
}
// Histamine: a small teal dot with a dark edge.
function hist(d, x, y) { x = Math.round(x); y = Math.round(y); d.R(x - 1, y - 1, 5, 5, C.navy); d.R(x, y, 3, 3, C.cyan); d.px(x, y, C.white); }
// Adrenaline: a small green diamond.
function epiDot(d, x, y) { x = Math.round(x); y = Math.round(y); d.px(x, y - 2, C.dgreen); d.R(x - 1, y - 1, 3, 1, C.green); d.R(x - 2, y, 5, 1, C.green); d.R(x - 1, y + 1, 3, 1, C.green); d.px(x, y + 2, C.dgreen); d.px(x, y, C.white); }

// A small airway cut across: muscle ring, folded lining, air space. open: 0 squeezed .. 1 open.
function airway(d, cx, cy, r, L, relaxed) {
  d.disc(cx, cy, r, C.skin); for (let k = 0; k < 40; k++) { const a = d.hash(k, 95) * Math.PI * 2, rr = r * (0.84 + 0.14 * d.hash(k, 96)); d.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, C.red); }
  const mo = Math.round(r * 0.8), mi = Math.round(r * 0.64);
  d.disc(cx, cy, mo, relaxed ? C.red : C.plum); d.disc(cx, cy, mo - 1, C.red);
  for (let k = 0; k < 28; k++) { const a = k * Math.PI / 14; d.line(cx + Math.cos(a) * (mi + 1), cy + Math.sin(a) * (mi + 1), cx + Math.cos(a) * (mo - 1), cy + Math.sin(a) * (mo - 1), relaxed ? C.amber : C.plum); }
  d.disc(cx, cy, mi, C.white); d.disc(cx, cy, mi - 1, C.skin);
  const sq = relaxed ? Math.min(L, 1) : L;
  const lr = r * Math.max(0.14, 0.5 - 0.085 * sq);
  const pts = []; for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24; const rr = lr * (1 + (relaxed ? 0.06 : 0.14 + 0.03 * sq) * Math.sin(8 * a)); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  d.poly(pts.map(p => [p[0] + Math.sign(p[0] - cx), p[1] + Math.sign(p[1] - cy)]), C.lgrey);
  d.poly(pts, C.navy);
  d.poly(pts.map(p => [cx + (p[0] - cx) * 0.8, cy + (p[1] - cy) * 0.8 - 1]), C.blue);
  d.poly(pts.map(p => [cx + (p[0] - cx) * 0.55, cy + (p[1] - cy) * 0.55]), C.navy);
}

// ---------- the skin close-up: surface, outer skin, mast cell, small blood vessel ----------
const MX = 150, MY = 98, VY = 150;
function surfY(x, L) { const b = Math.exp(-Math.pow((x - MX) / 46, 2)); return 22 - Math.round([0, 4, 8, 11, 14][L] * b); }
function vesH(L) { return 5 + L; }
function granules(d, L) {
  const n = [24, 20, 15, 10, 7][L]; const out = [];
  for (let i = 0; out.length < n && i < 400; i++) {
    const a = d.hash(i, 61) * Math.PI * 2, rr = Math.sqrt(d.hash(i, 62));
    const x = MX + Math.cos(a) * rr * 24, y = MY + Math.sin(a) * rr * 16;
    if (Math.hypot((x - (MX - 3)) / 11, (y - (MY + 2)) / 8) < 1.15) continue;
    if (out.some(p => Math.hypot(p[0] - x, p[1] - y) < 6)) continue;
    out.push([x, y]);
  }
  return out;
}
function igeTips() { const t = []; for (let k = 0; k < 7; k++) { const a = -Math.PI * (0.84 - k * 0.113); t.push({ a, bx: MX + Math.cos(a) * 31, by: MY + Math.sin(a) * 23 }); } return t; }
function skinBg(d, s) {
  const L = lvl(s);
  d.vgrad(0, 0, d.W, 24, C.black, C.navy);
  for (let i = 0; i < 18; i++) d.px(d.hash(i, 71) * d.W, d.hash(i, 72) * 14, C.grey);
  // deeper tissue, pinker where the vessels widen
  d.dither(0, 20, d.W, 160, C.skin, C.red, 0.08 + 0.025 * L);
  d.dither(0, 168, d.W, 12, C.skin, C.brown, 0.35);
  // fibres in the tissue
  for (let i = 0; i < 18; i++) {
    const x0 = d.hash(i, 73) * d.W, y0 = 60 + d.hash(i, 74) * 74;
    for (let k = 0; k < 30; k++) d.px(x0 + k, y0 + Math.round(Math.sin(k / 4 + i) * 2), k % 9 === 8 ? C.lgrey : C.white);
  }
  // the outer skin: layered cells, pushed up into a hive over the mast cell
  for (let x = 0; x < d.W; x++) {
    const y0 = surfY(x, L), b = Math.exp(-Math.pow((x - MX) / 46, 2));
    d.R(x, y0, 1, 2, C.lgrey); d.px(x, y0, C.white);
    d.dither(x, y0 + 2, 1, 22, C.skin, C.white, 0.22);
    if (L > 0) d.dither(x, y0 + 2, 1, 22 + Math.round(b * 2 * L), C.skin, C.red, 0.12 * L * b);
    for (let r = 0; r < 4; r++) { const yy = y0 + 7 + r * 5; d.px(x, yy, (x + r) % 3 ? C.brown : C.skin); if ((x + r * 5) % 10 === 0) d.R(x, yy - 4, 1, 4, C.brown); }
    if (x % 10 === 5) d.R(x, y0 + 20, 2, 2, C.brown);
    // swollen, fluid-filled tissue under the hive
    if (L > 1 && b > 0.25) d.dither(x, y0 + 24, 1, Math.round(b * 3 * L), C.skin, C.white, 0.3);
  }
  // the small blood vessel, wider when the reaction is stronger, with gaps in its wall
  const h = vesH(L);
  d.dither(0, VY - h, d.W, 2 * h + 1, C.plum, C.black, 0.18);
  const gap = x => L >= 2 && (x % 46) >= 20 && (x % 46) < 20 + L - 1;
  for (let x = 0; x < d.W; x++) {
    if (!gap(x)) { d.R(x, VY - h - 3, 1, 3, C.red); d.px(x, VY - h - 4, C.plum); }
    d.R(x, VY + h + 1, 1, 3, C.red); d.px(x, VY + h + 4, C.plum);
    if (x % 14 === 4) { d.px(x, VY - h - 2, C.skin); d.px(x + 1, VY - h - 2, C.skin); d.px(x, VY + h + 2, C.skin); d.px(x + 1, VY + h + 2, C.skin); }
  }
  if (L >= 2) for (let x = 20; x < d.W; x += 46) d.dither(x - 3, VY - h - 12, L + 6, 9, C.skin, C.white, 0.35); // fluid seeping out
  // the mast cell
  d.ellipse(MX + 2, MY + 3, 31, 23, C.brown);
  d.ellipse(MX, MY, 31, 23, C.lgrey); d.ellipse(MX, MY, 30, 22, C.white);
  d.dither(MX - 20, MY + 6, 42, 14, C.white, C.lgrey, 0.12);
  d.ellipse(MX - 3, MY + 2, 10, 7, C.navy); d.ellipse(MX - 3, MY + 2, 9, 6, C.blue); d.px(MX - 6, MY, C.white);
  granules(d, L).forEach(([x, y]) => { d.disc(x, y, 2, C.plum); d.px(x - 1, y - 1, C.red); });
  // emptied granules just outside the cell
  for (let i = 0; i < 3 * L; i++) { const a = 0.1 + i * 0.42, x = MX + Math.cos(a) * 38, y = MY + Math.sin(a) * 28; d.ring(x, y, 2, C.lgrey); }
  // IgE antibodies on the cell (Y shapes)
  igeTips().forEach(({ a, bx, by }) => {
    const tx = bx + Math.cos(a) * 4, ty = by + Math.sin(a) * 4;
    d.line(bx, by, tx, ty, C.blue);
    d.line(tx, ty, tx + Math.cos(a - 0.6) * 3, ty + Math.sin(a - 0.6) * 3, C.blue);
    d.line(tx, ty, tx + Math.cos(a + 0.6) * 3, ty + Math.sin(a + 0.6) * 3, C.blue);
  });
}
function skinDraw(d, s, t) {
  const L = lvl(s), h = vesH(L);
  for (let i = 0; i < 12; i++) d.sprite.redCell(((i * 29 + t * 24) % 345) - 12, VY + d.wob(i, t, h > 6 ? 2 : 1, 2), 3);
  // allergen linking pairs of IgE, and more drifting in from the surface
  const tips = igeTips();
  if (s.trouble > 0) for (let k = 0; k < 3; k++) { const p = tips[k * 2], q = tips[k * 2 + 1]; allergen(d, (p.bx + q.bx) / 2 + Math.cos(p.a) * 8, (p.by + q.by) / 2 + Math.sin(p.a) * 8); }
  if (L > 0) for (let i = 0; i < 2; i++) { const f = d.reduce ? 0.5 : ((t * 0.12 + i * 0.5) % 1); allergen(d, 104 + i * 92 + d.wob(i, t, 3, 1), 34 + f * 26); }
  // histamine streaming out of the cell
  const n = Math.min(26, Math.ceil(s.trouble / 4));
  for (let i = 0; i < n; i++) {
    const a = d.hash(i, 81) * Math.PI * 2, r = 30 + ((d.reduce ? 0 : t * 10) + d.hash(i, 82) * 50) % 50;
    let x = MX + Math.cos(a) * r * 1.5, y = MY + Math.sin(a) * r;
    y = Math.max(surfY(Math.round(x), L) + 6, Math.min(VY - h - 6, y));
    hist(d, x, y);
  }
  // adrenaline on the mast cell: it helps stop the cell releasing more
  if (s.sub.epi) for (let i = 0; i < 8; i++) { const a = Math.PI * (0.1 + i * 0.23); epiDot(d, MX + Math.cos(a) * 32, MY + Math.sin(a) * 24); }
  // the scouts
  const crewT = d.since('crew');
  for (let i = 0; i < Math.min(s.crew, 12); i++) {
    const hx = 214 + (i % 4) * 22, hy = 54 + Math.floor(i / 4) * 16;
    let x = hx, y = hy;
    if (crewT < 2.4) { const a = d.hash(i, 81) * Math.PI * 2; const gx = MX + Math.cos(a) * 60, gy = MY + Math.sin(a) * 30; const k = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (gx - hx) * k; y = hy + (gy - hy) * k; }
    scout(d, x + d.wob(i, t, 1, 2), y + d.wob(i + 7, t, 1, 2.3));
  }
  scout(d, 30, 74 + d.wob(0, t, 2, 2), true);
  if (d.since('look') < 1.6) d.ring(MX, MY - 26, 9 + Math.floor(d.since('look') * 6) % 5, C.yellow);
}
const skinLabels = (s) => [
  { x: 316, y: 6, text: 'skin surface', align: 'r' },
  { x: 4, y: 33, text: 'outer skin', align: 'l' },
  { x: MX - 34, y: MY + 12, text: 'mast cell, an immune cell', align: 'r' },
  { x: MX + 34, y: MY - 30, text: 'IgE antibodies', align: 'l' },
  { x: 316, y: 172, text: lvl(s) >= 2 ? 'small blood vessel, widened and leaky' : 'small blood vessel', align: 'r' }
];

// ---------- the whole body, front view, with a small airway in a round callout ----------
const BX = 112, HY = 30, AX = 262, AY = 74, AR = 34;
function inBody(x, y) {
  if (Math.hypot((x - BX) / 13, (y - HY) / 16) < 1) return 'face';
  if (y > 64 && y < 176 && x > 80 && x < 144) return 'torso';
  for (const sgn of [-1, 1]) { const x0 = BX + sgn * 38, x1 = BX + sgn * 50; const f = (y - 66) / 84; if (f > 0 && f < 1 && Math.abs(x - (x0 + (x1 - x0) * f)) < 5) return 'arm'; }
  return null;
}
function hivePts(d) { const out = []; for (let i = 0; out.length < 34 && i < 600; i++) { const x = 60 + d.hash(i, 91) * 104, y = 20 + d.hash(i, 92) * 156; const w = inBody(x, y); if (!w) continue; if (w === 'face' && (Math.abs(y - 38) < 4 || Math.abs(y - 26) < 3)) continue; if (w === 'torso' && Math.hypot(x - 124, y - 100) < 10) continue; out.push([x, y]); } return out; }
function bodyBg(d, s) {
  const L = lvl(s), epi = !!s.sub.epi;
  d.dither(0, 0, d.W, d.H, C.navy, C.black, 0.35);
  for (let i = 0; i < 30; i++) d.px(d.hash(i, 93) * d.W, d.hash(i, 94) * d.H, C.blue);
  const sk = C.skin, sh = C.brown;
  // arms, shoulders, torso, neck, head
  for (const sgn of [-1, 1]) { d.thick(BX + sgn * 36, 66, BX + sgn * 50, 150, 13, sh); d.thick(BX + sgn * 36, 66, BX + sgn * 50, 150, 11, sk); d.disc(BX + sgn * 51, 156, 6, sh); d.disc(BX + sgn * 51, 156, 5, sk); d.disc(BX + sgn * 30, 64, 10, sk); }
  d.poly([[BX - 34, 58], [BX + 34, 58], [BX + 32, 180], [BX - 32, 180]], sk);
  d.dither(BX + 29, 62, 3, 118, sk, sh, 0.5); d.R(BX + 32, 62, 1, 118, sh); d.R(BX - 33, 62, 1, 118, sh);
  d.R(BX - 7, 42, 15, 18, sk); d.dither(BX + 3, 44, 5, 14, sk, sh, 0.3);
  d.ellipse(BX, HY, 14, 17, sh); d.ellipse(BX, HY, 13, 16, sk);
  d.ellipse(BX, HY - 10, 14, 8, s.c.patient.hair); d.R(BX - 14, HY - 10, 4, 10, s.c.patient.hair); d.R(BX + 11, HY - 10, 4, 10, s.c.patient.hair);
  // face: eyes shut tight when the reaction is strong
  if (L >= 3) { d.R(BX - 7, HY, 4, 1, C.black); d.R(BX + 4, HY, 4, 1, C.black); } else { d.R(BX - 6, HY - 1, 2, 2, C.black); d.R(BX + 5, HY - 1, 2, 2, C.black); }
  // lips, swelling with the reaction
  const lw = 4 + (epi ? Math.min(L, 1) : L), lh = 1 + Math.floor((epi ? Math.min(L, 1) : L) / 2);
  d.ellipse(BX, HY + 9, lw, lh, C.red); d.R(BX - lw + 1, HY + 9, 2 * lw - 1, 1, C.plum);
  // throat: tight and swollen
  if (L >= 2 && !epi) { d.dither(BX - 7, 44, 15, 14, sk, C.red, 0.15 * L); d.R(BX - 8, 46, 1, 10, C.red); d.R(BX + 8, 46, 1, 10, C.red); }
  // airways showing through
  d.thick(BX, 46, BX, 90, 5, C.lgrey); for (let y = 48; y < 90; y += 3) d.R(BX - 2, y, 5, 1, C.white);
  d.thick(BX, 90, BX - 14, 106, 4, C.lgrey); d.thick(BX, 90, BX + 14, 106, 4, C.lgrey);
  d.thick(BX - 14, 106, BX - 22, 118, 2, C.lgrey); d.thick(BX - 14, 106, BX - 8, 120, 2, C.lgrey);
  d.thick(BX + 14, 106, BX + 22, 118, 2, C.lgrey); d.thick(BX + 14, 106, BX + 8, 120, 2, C.lgrey);
  // gut
  d.ellipse(BX - 8, 134, 11, 7, C.brown); d.ellipse(BX - 8, 134, 10, 6, C.amber);
  for (let k = 0; k < 4; k++) { d.ring(BX - 10 + (k % 2) * 14, 152 + Math.floor(k / 2) * 10, 5, C.brown); d.ring(BX - 10 + (k % 2) * 14, 152 + Math.floor(k / 2) * 10, 4, C.amber); }
  // hives over the skin
  const hv = hivePts(d), nh = epi ? [0, 3, 6, 10, 14][L] : [0, 8, 16, 24, 34][L];
  hv.slice(0, nh).forEach(([x, y]) => { d.ellipse(x, y, 4, 3, C.red); d.ellipse(x, y, 2, 1, C.skin); d.px(x - 1, y - 1, C.white); });
  // the callout: a small airway cut across, joined to the airway it shows
  for (let k = 0; k < 20; k++) { const f = k / 20; if (k % 2) d.px(BX + 22 + (AX - AR - BX - 22) * f, 118 + (AY + 10 - 118) * f, C.lgrey); }
  d.disc(AX, AY, AR + 3, C.black); d.disc(AX, AY, AR + 1, C.lgrey);
  airway(d, AX, AY, AR, L, epi);
}
const HEART = [BX + 12, 100];
const EPI_PATHS = [[[BX + 12, 100], [BX, 60], [BX, 24]], [[BX + 12, 100], [BX - 30, 70], [BX - 50, 150]], [[BX + 12, 100], [BX + 34, 70], [BX + 50, 150]], [[BX + 12, 100], [BX, 130], [BX - 2, 160]]];
function along(p, f) { const k = f * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k)), u = k - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]; }
function bodyDraw(d, s, t) {
  const L = lvl(s);
  // the heart, beating faster when the reaction is strong
  const beat = d.reduce ? 0 : Math.max(0, Math.sin(t * (4 + L * 2.2)));
  const hr = 3 + Math.round(beat);
  d.disc(HEART[0] - 2, HEART[1] - 1, hr, C.plum); d.disc(HEART[0] + 2, HEART[1] - 1, hr, C.plum); d.poly([[HEART[0] - 2 - hr, HEART[1]], [HEART[0] + 2 + hr, HEART[1]], [HEART[0], HEART[1] + 4 + hr]], C.plum);
  d.disc(HEART[0] - 2, HEART[1] - 1, hr - 1, C.red); d.disc(HEART[0] + 2, HEART[1] - 1, hr - 1, C.red); d.poly([[HEART[0] - 1 - hr, HEART[1]], [HEART[0] + 1 + hr, HEART[1]], [HEART[0], HEART[1] + 3 + hr]], C.red);
  // histamine all through the body
  const hv = hivePts(d), n = Math.min(30, Math.ceil(s.trouble / 4));
  for (let i = 0; i < n; i++) { const [x, y] = hv[(i * 7) % hv.length]; hist(d, x + 3 + d.wob(i, t, 2, 1.3), y - 3 + d.wob(i + 4, t, 2, 1.1)); }
  // adrenaline carried out from the heart
  if (s.sub.epi) for (let i = 0; i < 16; i++) { const p = EPI_PATHS[i % 4], f = ((d.reduce ? 0 : t * 0.25) + Math.floor(i / 4) / 4 + 0.1) % 1; const [x, y] = along(p, f); epiDot(d, x, y); }
  if (s.sub.epi) for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; epiDot(d, AX + Math.cos(a) * AR * 0.72, AY + Math.sin(a) * AR * 0.72); }
  // the scouts
  const crewT = d.since('crew');
  for (let i = 0; i < Math.min(s.crew, 12); i++) {
    const hx = 22 + (i % 2) * 20, hy = 60 + Math.floor(i / 2) * 18;
    let x = hx, y = hy;
    if (crewT < 2.4) { const [gx, gy] = hv[(i * 7) % hv.length]; const k = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (gx - hx) * k; y = hy + (gy - hy) * k; }
    scout(d, x + d.wob(i, t, 1, 2), y + d.wob(i + 7, t, 1, 2.3));
  }
  scout(d, 30, 34 + d.wob(0, t, 2, 2), true);
  // emergency help: needed, or here
  if (!s.doctor && s.outcome !== 'cleared') {
    const on = d.reduce || Math.floor(t * 2) % 2 === 0;
    const bc = on ? C.red : C.plum;
    d.R(191, 4, 127, 15, C.black); d.R(191, 4, 127, 1, bc); d.R(191, 18, 127, 1, bc); d.R(191, 4, 1, 15, bc); d.R(317, 4, 1, 15, bc);
    d.text('NEEDS EMERGENCY HELP', 195, 8, on ? C.yellow : C.white, 1);
  } else if (s.doctor) {
    const x = 200, y = 150, fl = d.reduce || Math.floor(t * 3) % 2 === 0;
    d.rrect(x, y, 40, 18, 2, C.white, C.lgrey); d.R(x + 40, y + 6, 10, 12, C.white); d.R(x + 41, y + 7, 7, 5, C.blue); d.R(x + 49, y + 13, 1, 5, C.lgrey);
    d.R(x + 3, y + 3, 34, 2, C.red); d.text('HELP', x + 8, y + 8, C.red, 1);
    d.R(x + 8, y - 3, 12, 3, fl ? C.blue : C.navy); d.R(x + 20, y - 3, 12, 3, fl ? C.navy : C.blue);
    d.disc(x + 9, y + 19, 3, C.black); d.disc(x + 41, y + 19, 3, C.black); d.px(x + 9, y + 19, C.lgrey); d.px(x + 41, y + 19, C.lgrey);
    d.R(240, 4, 78, 15, C.black); d.text('HELP IS HERE', 244, 8, C.white, 1);
  }
  if (d.since('look') < 1.6) d.ring(BX, 70, 12 + Math.floor(d.since('look') * 6) % 5, C.yellow);
}
const bodyLabels = (s) => {
  const eased = s.sub && s.sub.epi;
  return [
    { x: BX + 16, y: HY + 9, text: eased ? 'swelling of the lips eases' : 'lips and tongue swell', align: 'l' },
    { x: BX + 12, y: 51, text: eased ? 'airways open' : 'throat tightens and swells', align: 'l' },
    { x: 3, y: 172, text: eased ? 'hives fade' : 'hives spread over the skin', align: 'l' },
    { x: HEART[0] + 8, y: HEART[1], text: eased ? 'vessels tighten' : 'fast, weak pulse', align: 'l' },
    { x: AX, y: AY + AR + 10, text: eased ? 'airway muscle relaxes' : 'airway muscle squeezes' }
  ];
};

// ---------- what the doctor sees ----------
function hiveInset(d, s, t, cx, cy, r) {
  d.disc(cx, cy, r, C.skin); for (let k = 0; k < 60; k++) d.px(cx - r + d.hash(k, 97) * 2 * r, cy - r + d.hash(k, 98) * 2 * r, C.brown);
  const L = Math.max(1, lvl(s));
  const W = [[-14, -10, 10, 7], [10, -14, 8, 6], [12, 10, 12, 8], [-12, 14, 9, 6], [0, 0, 7, 5]];
  W.slice(0, 2 + L).forEach(([x, y, a, b]) => { d.ellipse(cx + x, cy + y, a + 4, b + 4, C.red); d.ellipse(cx + x, cy + y + 1, a, b, C.brown); d.ellipse(cx + x, cy + y, a, b, C.skin); d.ellipse(cx + x - 2, cy + y - 2, Math.max(1, a - 4), Math.max(1, b - 3), C.white); });
}

// ---------------- case 1: a local reaction (hives) ----------------
Trail.addCase({
  id: 'allergy', order: 20, group: 'Allergy',
  title: "Mia's itchy arm",
  place: 'The skin of the forearm',
  patient: { name: 'Mia', age: 10, hair: C.amber, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'Reaction', start: 30, max: 100, growth: 5, rate: 0.1 },
  crew: { name: 'Scouts', start: 4, power: 4, passive: 1, verb: 'Send the scouts',
    text: 'Your scouts sweep the patch around the mast cell. In this game, that brings the Reaction meter down.' },
  energy: { name: "Mia's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Mia rests for a day. Energy comes back, and one more scout joins your crew.',
  status: (s) => [{ t: "Mia has red, itchy, raised welts on the skin of her forearm.", src: ['HIVES', 'FDA'] }],
  intro: [
    { scene: 'main', t: [
      { t: 'Mia, age ten, came home from a picnic with red, itchy, raised welts on the skin of her forearm.', src: ['HIVES', 'FDA'] },
      { t: 'Something has set off a reaction under her skin.' }] },
    { scene: 'main', t: [
      { t: 'You lead the Trail crew, a team of tiny scouts. You are a game crew, not part of the body.' },
      { t: 'This is a mast cell, an immune cell. Mast cells sit in the tissue under the skin, near small blood vessels.', src: ['NIAID', 'NCI'], cls: 'fact' },
      { t: 'Find out what set off the reaction, keep it in check, and make the call.' }] }
  ],
  clues: [
    { t: 'The mast cell is packed with granules: packets of ready-made chemicals, including histamine.', src: ['NCI', 'PP20'] },
    { t: 'Y-shaped antibodies called IgE sit on the cell. In an allergy, the immune system treats something harmless as an invader, and it makes these antibodies.', src: ['MLAL', 'AAR', 'PP20'] },
    { t: 'Bits of an allergen have attached to the IgE and linked the antibodies together. That set the cell off: it is emptying its granules, releasing histamine and other chemicals.', src: ['PP20', 'NIAID'] },
    { t: "Your scouts check the rest of Mia's body. The reaction is only here, in one patch of skin. Hives can stay in one area or spread across the body.", src: ['HIVES'] }
  ],
  doctor: {
    texts: [
      { t: "The doctor looks at the skin of Mia's forearm." },
      { t: 'The skin is red, itchy and raised into welts called hives.', src: ['HIVES', 'FDA'] },
      { t: 'Hives come when histamine and other chemicals are released in the skin.', src: ['HIVES'] },
      { t: 'The doctor will decide what Mia needs.' }
    ],
    inset: hiveInset,
    insetLabel: 'the forearm: red, raised hives'
  },
  call: {
    label: 'Name the reaction', q: "What is happening in the skin of Mia's forearm?",
    options: [
      { label: 'A local allergic reaction (hives)', correct: true, why: 'Right. The mast cells in one patch of skin released histamine. It widened the small blood vessels nearby, fluid seeped out through their walls, and the skin rose into hives.', src: ['PP20', 'NCI', 'FDA', 'HIVES'] },
      { label: 'Anaphylaxis', why: 'Not this time. In anaphylaxis, mast cells release their chemicals suddenly, all through the body, and many parts react at once. Your scouts found one patch of skin.', src: ['PP23', 'MLAN'] },
      { label: 'Germs (an infection)', why: 'Not this time. Your scouts found an allergen, not germs. In an allergy, the immune system treats something harmless as an invader.', src: ['MLAL', 'AAR'] }
    ],
    right: 'Your scouts know what they are dealing with now. They work twice as hard.'
  },
  events: [
    { t: 'Mia scratches at the welts all evening. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long, quiet sleep. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'The mast cell empties another granule of histamine. Reaction +6.', src: ['PP20', 'NIAID'], fx: s => { s.trouble += 6; } },
    { t: 'Histamine reaches the small vessel, and a little more fluid seeps out through its wall. Reaction +4.', src: ['NCI', 'FDA'], fx: s => { s.trouble += 4; } },
    { t: 'A convoy of red cells rolls through the small vessel. Nothing else happens.' },
    { t: 'A lost scout finds its way back to the crew. Scouts +1.', fx: s => { s.crew += 1; } }
  ],
  win: [{ t: "The patch of skin on Mia's forearm is calm again in this game. Your scouts pack up." }],
  lose: [{ t: 'The reaction is growing faster than your scouts can keep up. Mia goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the reaction is still here. Mia goes back to the doctor.' }],
  debrief: [
    { t: 'A mast cell is an immune cell. Mast cells sit in the tissue under the skin, near small blood vessels.', src: ['NIAID', 'NCI'] },
    { t: 'It is packed with granules: packets of ready-made chemicals, including histamine.', src: ['NCI', 'PP20'] },
    { t: 'In an allergy, the immune system treats something harmless as an invader. It makes antibodies called IgE, which sit on the mast cell.', src: ['MLAL', 'AAR', 'PP20'] },
    { t: 'The allergen, such as a food, a medicine or an insect sting, attaches to the IgE and links the antibodies together. That sets the cell off.', src: ['PP20', 'MLAN'] },
    { t: 'The mast cell empties its granules. Histamine widens the small blood vessels nearby, and fluid seeps out through their walls.', src: ['PP20', 'NIAID', 'NCI', 'FDA'] },
    { t: 'The skin turns red, itches and swells into raised welts called hives. Hives can stay in one area or spread across the body.', src: ['HIVES', 'FDA'] },
    { t: 'Anaphylaxis is different: many parts of the body react at once, such as the skin, mouth and throat, airways, heart and blood vessels, and gut. MedlinePlus: "It may be life-threatening and needs emergency medical help right away."', src: ['MLAN', 'AAN'] }
  ],
  scenes: {
    main: { bg: (d, s) => skinBg(d, s), bgKey: (s) => String(lvl(s)), draw: skinDraw, labels: skinLabels }
  }
});

// ---------------- case 2: anaphylaxis ----------------
Trail.addCase({
  id: 'allergy-anaphylaxis', order: 21, group: 'Allergy',
  title: 'Leo at the party',
  place: 'The whole body',
  patient: { name: 'Leo', age: 12, hair: C.black, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Reaction', start: 32, max: 100, growth: 0, rate: 0 },
  crew: { name: 'Scouts', start: 4, power: 4, passive: 0, verb: 'Send the scouts',
    text: 'Your scouts race out over the body.' },
  energy: { name: "Leo's energy", start: 6, max: 8 },
  days: 8,
  restLabel: 'Regroup the scouts',
  restText: 'Your scouts regroup. Energy +3, and one more scout joins. The reaction does not pause while they do.',
  init(s) { s.sub.helpDay = 0; },
  status(s) {
    const out = [];
    if (!s.sub.epi) {
      out.push({ t: "Hives are spreading over Leo's skin, and his lips and tongue are swelling.", src: ['MLAN'] });
      out.push({ t: 'His throat feels tight, and he is short of breath.', src: ['MLAN'] });
    } else out.push({ t: 'The emergency team is with Leo and keeps watch.' });
    if (!s.doctor) out.push({ t: 'No emergency help yet. MedlinePlus: "It may be life-threatening and needs emergency medical help right away."', src: ['MLAN'], cls: 'bad' });
    return out;
  },
  intro: [
    { scene: 'main', t: [
      { t: 'Leo, age twelve, ate a snack at a party. Within minutes, hives spread over his skin, his lips swell, and his throat feels tight.', src: ['MLAN'] },
      { t: 'Many parts of his body are reacting at once.', src: ['MLAN'] }] },
    { scene: 'skin', t: [
      { t: 'You lead the Trail crew, a team of tiny scouts. You are a game crew, not part of the body.' },
      { t: 'Under the skin, a mast cell is emptying its granules of histamine.', src: ['PP20', 'NIAID'], cls: 'fact' },
      { t: 'A reaction that affects many parts of the body at once can be anaphylaxis. MedlinePlus: "It may be life-threatening and needs emergency medical help right away."', src: ['MLAN', 'AAN'], cls: 'bad' },
      { t: 'Game rule: in this case one turn on the counter is a few moments, not a day. Every turn without emergency help, the reaction grows faster, and your scouts cannot turn it around on their own. Get emergency help first. Your scouts can look closer once help is on the way.' }] }
  ],
  clues: [
    { t: 'Your scouts check the skin, the lips, the throat and the chest. The mast cells are not releasing in one patch: they are releasing their chemicals suddenly, all through the body.', src: ['PP23'] },
    { t: "Leo's pulse is fast and weak. Widened, leaky vessels lose fluid from the blood, so blood pressure can drop.", src: ['MLAN', 'FDA'] },
    { t: 'In the airways, the muscle tightens and the throat can swell, so breathing gets hard.', src: ['FDA', 'PP20', 'MLAN'] }
  ],
  crewHit(s, hit) { if (s.doctor) s.trouble -= hit; else s.sub.crewNote = true; },
  dayEnd(s, api, out) {
    if (s.sub.crewNote) { s.sub.crewNote = false; out.push({ t: 'Your scouts are no match for a reaction all through the body. In this game, only emergency help can turn it around.', cls: 'bad' }); }
    if (!s.doctor) {
      const g = 10 + 4 * s.day; s.trouble += g;
      out.push({ t: 'Still no emergency help, and the reaction keeps spreading. Reaction +' + g + '.', cls: 'bad' });
    } else {
      if (!s.sub.helpDay) {
        s.sub.helpDay = s.day; const bonus = Math.max(0, 50 - 15 * (s.day - 1)); s.score += bonus;
        out.push({ t: s.day === 1 ? 'Emergency help on the very first turn. +' + bonus + ' points.' : bonus > 0 ? 'Emergency help is here. Sooner is better: +' + bonus + ' points.' : 'Emergency help is here at last. No bonus: it came late.', cls: bonus > 0 ? 'good' : 'bad' });
      }
      s.trouble -= s.crew * s.power * 0.5;
    }
  },
  doctor: {
    label: 'Get emergency help',
    texts: [
      { t: 'Emergency help is here.' },
      { t: "The team sees hives, swollen lips and a tight throat: many parts of Leo's body are reacting at once.", src: ['MLAN'] },
      { t: 'In a small airway, the muscle is squeezing and the lining is swollen, so breathing is hard.', src: ['FDA', 'PP20'] },
      { t: 'The team decides what Leo needs. Adrenaline is now on the list: the doctor\'s call.' }
    ],
    inset(d, s, t, cx, cy, r) { airway(d, cx, cy, r, Math.max(2, lvl(s)), !!s.sub.epi); },
    insetLabel: 'a small airway, cut across'
  },
  tools: [{
    id: 'epi', label: 'Adrenaline (epinephrine)', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0, scene: 'skin',
    use(s, api) {
      s.sub.epi = true; api.anim('epi'); api.sfx('good');
      return [
        { t: 'Adrenaline, also called epinephrine, acts on receptors of its own in every organ that anaphylaxis affects.', src: ['PP20', 'NHSA', 'FDA'] },
        { t: 'It tightens the widened vessels so less fluid leaks out, and it helps raise low blood pressure.', src: ['FDA', 'PP20', 'MLEPI'] },
        { t: 'It relaxes the airway muscle, so the airways open. It eases hives and swelling, and helps stop mast cells releasing more.', src: ['FDA', 'PP20'], cls: 'good' }
      ];
    },
    daily(s) { s.trouble -= 25; return []; }
  }, {
    id: 'antihist', label: 'Try antihistamine pills', hint: "the doctor's call", requires: null, once: true, energy: 0,
    use(s, api) {
      s.score -= 20; api.sfx('bad');
      return [
        { t: 'MedlinePlus: "Antihistamine pills may help some skin symptoms, but they don\'t treat anaphylaxis. They work too slowly."', src: ['MLAN'], cls: 'bad' },
        { t: 'A turn is gone. Points −20.' }
      ];
    }
  }],
  call: {
    label: 'Name the reaction', q: 'What is happening to Leo?',
    options: [
      { label: 'A local allergic reaction (hives)', why: 'Not this time. Hives can stay in one patch of skin, but Leo\'s lips, throat, airways and blood vessels are reacting too.', src: ['HIVES', 'MLAN'] },
      { label: 'Anaphylaxis', correct: true, why: 'Right. Mast cells are releasing their chemicals all through the body, and many parts react at once. MedlinePlus: "It may be life-threatening and needs emergency medical help right away."', src: ['PP23', 'MLAN'] },
      { label: 'Germs (an infection)', why: 'Not this time. Your scouts found no germs. In an allergy, the immune system treats something harmless, such as a food, as an invader.', src: ['MLAL', 'AAR', 'MLAN'] }
    ],
    right: 'Your scouts know what they face now and work twice as hard. Emergency help comes first.'
  },
  events: [
    { t: 'Leo feels dizzy. Reaction +4.', src: ['MLAN'], when: s => !s.doctor, fx: s => { s.trouble += 4; } },
    { t: "Leo's stomach cramps, and he feels sick. Reaction +4.", src: ['MLAN'], when: s => !s.doctor, fx: s => { s.trouble += 4; } },
    { t: 'A friend stays close beside Leo. Energy +1.', fx: s => { s.energy += 1; } },
    { t: 'The emergency team keeps a close watch on Leo.', when: s => s.doctor }
  ],
  win: [{ t: 'The reaction is easing, and the emergency team keeps watch over Leo. Case closed.' }],
  lose: [{ t: 'In this game, the reaction spread faster than help could arrive. The emergency team takes over.' }, { t: 'Anaphylaxis may be life-threatening and needs emergency medical help right away.', src: ['MLAN'] }],
  time: [{ t: 'The counter ran out with the reaction still going. The emergency team takes over.' }],
  debrief: [
    { t: 'In anaphylaxis, mast cells release their chemicals suddenly, all through the body.', src: ['PP23'] },
    { t: 'Many parts react at once: skin, mouth and throat, airways, heart and blood vessels, and gut. Symptoms usually begin within minutes.', src: ['MLAN', 'AAN'] },
    { t: 'Widened, leaky vessels lose fluid from the blood, so blood pressure can drop.', src: ['FDA', 'MLAN'] },
    { t: 'The airway muscle tightens and the throat can swell, so breathing gets hard.', src: ['FDA', 'PP20', 'MLAN'] },
    { t: 'MedlinePlus: "It may be life-threatening and needs emergency medical help right away."', src: ['MLAN'] },
    { t: 'Adrenaline, also called epinephrine, tightens the widened vessels, relaxes the airway muscle, eases hives and swelling, and helps stop mast cells releasing more. It acts fast, and its effect is short.', src: ['FDA', 'PP20', 'NHSA'] },
    { t: 'The 2023 guideline: "Epinephrine is the first-line treatment for anaphylaxis."', src: ['PP23'] },
    { t: 'MedlinePlus: "Antihistamine pills may help some skin symptoms, but they don\'t treat anaphylaxis. They work too slowly."', src: ['MLAN'] }
  ],
  realLife: 'In real life, doctors and the emergency team decide what is needed. This game only shows how the body works; it is not a plan for an emergency.',
  scenes: {
    main: { bg: (d, s) => bodyBg(d, s), bgKey: (s) => lvl(s) + ':' + (s.sub.epi ? 1 : 0), draw: bodyDraw, labels: bodyLabels },
    skin: { bg: (d, s) => skinBg(d, s), bgKey: (s) => String(lvl(s)), draw: skinDraw, labels: skinLabels }
  }
});
})();
