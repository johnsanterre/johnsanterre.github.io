// Cases: Maya's breathing trouble (an asthma flare-up) and Walt's breathing trouble (COPD, trapped air).
// The two cases look alike at first; the player tells them apart from the clues.
// Facts come from ../../asthma-airways/SOURCES.md and ../../copd-trapped-air/SOURCES.md. Notes: ../notes/breathing.md.
(function () {
const C = Trail.C;

const ALL = {
  // asthma-airways/SOURCES.md, sources 1 to 9 (8 and 9 named by class, as the patient page names them)
  A1: { t: 'Asthma: What Is Asthma?', org: 'National Heart, Lung, and Blood Institute (NHLBI, NIH)', date: 'no date shown', sec: 'opening section', url: 'https://www.nhlbi.nih.gov/health/asthma' },
  A2: { t: 'Asthma: Causes and Triggers', org: 'NHLBI (NIH)', date: 'last updated 2024-04-17', sec: '"How asthma affects the lungs"', url: 'https://www.nhlbi.nih.gov/health/asthma/causes' },
  A3: { t: 'Asthma: Asthma Attack', org: 'NHLBI (NIH)', sec: 'opening section and figure caption', url: 'https://www.nhlbi.nih.gov/health/asthma/attacks' },
  A4: { t: 'Asthma: Treatment and Action Plan', org: 'NHLBI (NIH)', sec: '"Quick-relief medicines" and "Controller medicines"', url: 'https://www.nhlbi.nih.gov/health/asthma/treatment-action-plan' },
  A5: { t: 'How the Lungs Work: The Respiratory System', org: 'NHLBI (NIH)', sec: '"Airways"', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
  A6: { t: 'Asthma (health topic summary)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'last updated 2024-01-24', sec: 'summary', url: 'https://medlineplus.gov/asthma.html' },
  A7: { t: 'About Asthma', org: 'Centers for Disease Control and Prevention', sec: 'page text', url: 'https://www.cdc.gov/asthma/about/index.html' },
  A8: { t: 'FDA-approved prescribing information for an inhaled short-acting bronchodilator (a beta2-agonist inhalation aerosol)', org: 'DailyMed (National Library of Medicine)', date: 'revised 6/2025', sec: '12.1 Mechanism of Action; 14.1 Clinical Studies', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fd0389e0-3713-42e0-8ef2-3bb97676fded' },
  A9: { t: 'FDA-approved prescribing information for an inhaled corticosteroid inhalation aerosol', org: 'DailyMed (National Library of Medicine)', date: 'revised 3/2026', sec: 'sections 1, 2 and 12.1, and the patient information', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=27a9b531-f0fd-44ee-b197-ac4b7d64b30c' },
  // copd-trapped-air/SOURCES.md
  GOLD: { t: 'Global Strategy for the Diagnosis, Management, and Prevention of Chronic Obstructive Pulmonary Disease, 2027 Report', org: 'Global Initiative for Chronic Obstructive Lung Disease (GOLD)', date: 'v1.1, 2026-11-20', sec: 'printed pp. 19-20, 96 and 164', url: 'https://goldcopd.org/wp-content/uploads/2026/11/GOLD-Report-2027-FINAL-v1.1-20Nov2026_WMV.pdf' },
  'NHLBI-COPD': { t: 'COPD: What Is COPD?', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2024-11-08', url: 'https://www.nhlbi.nih.gov/health/copd' },
  'NHLBI-TX': { t: 'COPD: Treatment', org: 'NHLBI (NIH)', date: 'last updated 2024-10-06', sec: '"Medicines" and the surgery paragraph', url: 'https://www.nhlbi.nih.gov/health/copd/treatment' },
  'NHLBI-RS': { t: 'How the Lungs Work: The Respiratory System', org: 'NHLBI (NIH)', date: 'last updated 2022-03-24', sec: '"Air comes into your body" and "Air fills your lung\'s air sacs"', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
  'NHLBI-BR': { t: 'How the Lungs Work: How Your Body Controls Breathing', org: 'NHLBI (NIH)', date: 'last updated 2022-03-24', sec: '"The muscles used for breathing"', url: 'https://www.nhlbi.nih.gov/health/lungs/body-controls-breathing' }
};
function pick(keys) { const o = {}; keys.forEach(k => { o[k] = ALL[k]; }); return o; }

// ---------- shared drawing ----------
const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => (BY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const clamp01 = v => Math.max(0, Math.min(1, v));

// The faint lace of air sacs that fills the lung around everything (a seeded cell pattern).
let LACE = null;
function laceBg(d) {
  const G = 13, NX = Math.ceil(d.W / G) + 2, NY = Math.ceil(d.H / G) + 2;
  if (!LACE) { LACE = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) LACE.push([(i - 1) * G + 2 + d.hash(i * 41 + j, 7) * 9, (j - 1) * G + 2 + d.hash(i * 41 + j, 8) * 9]); }
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    const ci = Math.floor(x / G) + 1, cj = Math.floor(y / G) + 1; let d1 = 1e9, d2 = 1e9;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const p = LACE[j * NX + i]; if (!p) continue; const q = Math.hypot(x - p[0], y - p[1]); if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; }
    const b = bay(x, y);
    if (d2 - d1 < 1.3) d.px(x, y, b < 0.12 ? C.brown : b < 0.75 ? C.plum : C.black);
    else d.px(x, y, b < 0.06 + 0.06 * Math.min(1, (d2 - d1) / 8) ? C.plum : C.black);
  }
}

// The crew: small explorers of our own design (game characters, not parts of the body).
function helper(d, x, y, o) {
  o = o || {}; x = Math.round(x); y = Math.round(y);
  d.disc(x, y, 4, C.blue); d.disc(x, y, 3, C.cyan); d.px(x - 2, y - 1, C.white);
  d.R(x - 3, y - 4, 7, 2, C.amber); d.px(x, y - 5, C.yellow);
  const lk = o.look || 0; d.px(x - 1 + lk, y, C.black); d.px(x + 1 + lk, y, C.black);
}
function scout(d, x, y, happy) { // Scout Wren, the player
  x = Math.round(x); y = Math.round(y);
  d.disc(x, y, 8, C.blue); d.disc(x, y, 7, C.cyan); d.disc(x - 3, y + 2, 1, C.white);
  d.ellipse(x, y - 5, 7, 3, C.amber); d.R(x - 8, y - 4, 17, 1, C.brown);
  d.disc(x, y - 7, 2, C.yellow); d.px(x, y - 7, C.white);
  d.R(x - 3, y - 1, 2, 2, C.black); d.R(x + 2, y - 1, 2, 2, C.black);
  if (happy) { d.px(x - 1, y + 3, C.plum); d.px(x, y + 4, C.plum); d.px(x + 1, y + 3, C.plum); } else d.R(x - 1, y + 3, 3, 1, C.plum);
  d.R(x - 6, y + 6, 13, 2, C.green); d.px(x + 6, y + 8, C.green);
}
function lerp(a, b, k) { return a + (b - a) * k; }
function out2back(t) { return t < 1.2 ? t / 1.2 : (2.4 - t) / 1.2; }

// ---------- the lungs from the front (the trail map for both cases) ----------
let TREE = null;
function tree() {
  if (TREE) return TREE;
  const segs = [], ends = []; let route = null; const WANT = '10110';
  function br(x, y, a, len, w, depth, path, pts) {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; segs.push([x, y, x2, y2, w]);
    const p2 = pts.concat([[x2, y2]]);
    if (depth === 0) { ends.push([x2, y2]); if (path === WANT) route = p2; return; }
    br(x2, y2, a - 0.42, len * 0.76, Math.max(1, w - 1), depth - 1, path + '0', p2);
    br(x2, y2, a + 0.42, len * 0.76, Math.max(1, w - 1), depth - 1, path + '1', p2);
  }
  const top = [[160, 2], [160, 44]];
  br(160, 44, Math.PI / 2 + 0.85, 24, 4, 4, '0', top);
  br(160, 44, Math.PI / 2 - 0.85, 24, 4, 4, '1', top);
  TREE = { segs, ends, route, target: route[route.length - 1] };
  return TREE;
}
function lungsBg(d) {
  d.dither(0, 0, d.W, d.H, C.black, C.plum, 0.16);
  for (let i = 0; i < 40; i++) d.px(d.hash(i, 71) * d.W, d.hash(i, 72) * d.H, C.plum);
  const inLung = (x, y) => {
    const L = ((x - 113) / 45) ** 2 + ((y - 106) / 66) ** 2 <= 1 && x <= 151;
    const Rr = ((x - 207) / 45) ** 2 + ((y - 106) / 66) ** 2 <= 1 && x >= 169 && Math.hypot(x - 176, y - 150) > 20;
    return L || Rr;
  };
  for (let y = 36; y < 174; y++) for (let x = 64; x < 256; x++) {
    if (!inLung(x, y)) continue;
    const edge = !inLung(x - 2, y) || !inLung(x + 2, y) || !inLung(x, y - 2) || !inLung(x, y + 2);
    const b = bay(x, y), shade = (y - 40) / 150;
    d.px(x, y, edge ? C.red : b < 0.18 + 0.3 * shade ? C.red : b > 0.93 ? C.white : C.skin);
  }
  // windpipe with its rings, then the branching airways
  d.R(155, 0, 11, 46, C.lgrey); d.R(157, 0, 7, 46, C.white); for (let y = 2; y < 44; y += 4) d.R(155, y, 11, 1, C.lgrey);
  const T = tree();
  T.segs.forEach(([x0, y0, x1, y1, w]) => d.thick(x0, y0, x1, y1, w + 2, C.plum));
  T.segs.forEach(([x0, y0, x1, y1, w]) => d.thick(x0, y0, x1, y1, w, w > 2 ? C.lgrey : C.white));
}
function drawLungs(d, s, t) {
  const T = tree(), [tx, ty] = T.target;
  d.ring(tx, ty, 6 + (d.reduce ? 0 : Math.floor(t * 4) % 3), C.yellow);
  let f = 1; if (s.sub.mapT !== undefined && !d.reduce) f = Math.min(1, (t - s.sub.mapT) / 4);
  const P = T.route; let L = 0; const segL = []; for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); segL.push(l); L += l; }
  let rem = f * L, x = P[0][0], y = P[0][1];
  for (let i = 0; i < segL.length; i++) { if (rem <= segL[i]) { const k = rem / segL[i]; x = lerp(P[i][0], P[i + 1][0], k); y = lerp(P[i][1], P[i + 1][1], k); break; } rem -= segL[i]; x = P[i + 1][0]; y = P[i + 1][1]; }
  helper(d, x, y - 6 + d.wob(0, t, 1, 3));
}
const lungsLabels = (s) => { const [tx, ty] = tree().target; return [
  { x: 6, y: 10, text: 'the lungs, from the front', align: 'l' },
  { x: tx + 11, y: ty, text: s && s.c && s.c.id === 'copd' ? 'one small airway and its air sacs' : 'one small airway (marked)', align: 'l' },
  { x: 160, y: 174, text: 'the airways branch into thinner tubes' }
]; };

// ================= case 1: the asthma airway, cut straight across =================
const AX = 152, AY = 92, R_OPEN = 48;
function geoA(s) {
  const sw = clamp01((s.sub.swell || 0) / 35), tg = clamp01((s.sub.tight || 0) / 35);
  const rMi = 60 - 16 * tg, mT = 7 + 4 * tg, sub = 7 + 11 * sw, A = 0.6 + 3.4 * tg, mf = 1 + 2 * sw;
  const rW = rMi - sub, rL = rW - 4, rP = rL - mf;
  return { sw, tg, rMi, mT, sub, A, mf, rW, rL, rP, rOut: rMi + mT + 10 };
}
function airwayBg(d, s) {
  laceBg(d);
  const g = geoA(s);
  for (let y = Math.max(0, AY - 84); y < Math.min(d.H, AY + 85); y++) for (let x = AX - 84; x < AX + 85; x++) {
    const dx = x - AX, dy = y - AY, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), b = bay(x, y);
    const fold = g.A * Math.sin(12 * a + 0.4);
    const rw = g.rW + fold, rl = rw - 4, rp = rl - g.mf - 0.8 * g.sw * (1 + Math.sin(5 * a + 1));
    const rOut = g.rOut + 1.2 * Math.sin(5 * a + 1);
    let c;
    if (r < rp) c = b < 0.42 - 0.3 * (r / Math.max(1, rp)) ? C.black : C.navy;                // the passage for air
    else if (r < rl) c = b < 0.2 + 0.35 * (r - rp) / Math.max(1, rl - rp) ? C.amber : C.yellow; // film of mucus
    else if (r < rw) { const u = (r - rl) / 4, k = Math.floor((a + Math.PI) * 30);                // the lining: tall cells, tiny hairs
      c = u < 0.3 ? (k % 2 ? C.white : C.skin) : (u > 0.45 && u < 0.8 && k % 3 === 0) ? C.plum : (k % 4 === 0 ? C.lgrey : C.skin); }
    else if (r < g.rMi) c = b < 0.08 + 0.4 * g.sw ? C.red : C.plum;                             // the soft inner wall
    else if (r < g.rMi + g.mT) {                                                               // ring of muscle: overlapping bundles
      const f = (a + Math.PI) / (2 * Math.PI) * 16, k = Math.floor(f), ua = f - k;
      const u = (r - g.rMi) / g.mT, mid = 0.5 + (k % 2 ? 0.12 : -0.12), half = 0.5 * (0.3 + 0.7 * Math.sin(Math.PI * ua));
      if (Math.abs(u - mid) < half) c = Math.floor(r * 1.4 + k * 2) % 4 === 0 ? C.plum : (u < mid - half + 1.2 / g.mT ? C.skin : C.red);
      else c = C.black;
    }
    else if (r < rOut) c = r > rOut - 1 ? C.brown : b < 0.3 ? C.brown : C.skin;                  // outer layer of the wall
    else continue;
    d.px(x, y, c);
  }
  // small blood vessels and, when swollen, pale fluid spots in the inner wall
  for (let k = 0; k < 11; k++) { const a = d.hash(k, 81) * Math.PI * 2, r = (g.rW + g.rMi) / 2 + (d.hash(k, 82) - 0.5) * g.sub * 0.4; const x = AX + Math.cos(a) * r, y = AY + Math.sin(a) * r; d.disc(x, y, 1, C.red); d.px(x, y, C.plum); }
  for (let k = 0; k < Math.round(g.sw * 16); k++) { const a = d.hash(k, 83) * Math.PI * 2, r = g.rW + 2 + d.hash(k, 84) * (g.sub - 4); const x = AX + Math.cos(a) * r, y = AY + Math.sin(a) * r; d.R(x, y, 2, 1, C.skin); }
  // extra mucus: blobs on the lining, and a strand across the passage in a bad flare-up
  for (let k = 0; k < Math.round(g.sw * 7); k++) {
    const a = d.hash(k, 85) * Math.PI * 2, r = g.rP - 1, x = AX + Math.cos(a) * r, y = AY + Math.sin(a) * r, br = 2 + Math.round(d.hash(k, 86) * 2);
    d.disc(x, y, br + 1, C.amber); d.disc(x, y, br, C.yellow); d.px(x - 1, y - 1, C.white);
  }
  if (g.sw > 0.6) { const a0 = 0.7, r = g.rP; const x0 = AX + Math.cos(a0) * r, y0 = AY + Math.sin(a0) * r, x1 = AX + Math.cos(a0 + Math.PI - 0.5) * r, y1 = AY + Math.sin(a0 + Math.PI - 0.5) * r;
    d.thick(x0, y0, x1, y1, 3, C.amber); d.line(x0, y0, x1, y1, C.yellow); }
  // the dashed circle: the size of the open passage, for comparison
  if (R_OPEN - g.rP > 6) for (let i = 0; i < 300; i++) { if (i % 6 >= 3) continue; const a = i / 300 * Math.PI * 2; d.px(AX + Math.cos(a) * R_OPEN, AY + Math.sin(a) * R_OPEN, C.white); }
}
function campA(i) { const col = i % 3, row = Math.min(6, Math.floor(i / 3)); return [16 + col * 17, 54 + row * 17]; }
function drawAirway(d, s, t) {
  const g = geoA(s);
  // air drifting in the passage
  for (let i = 0; i < 10; i++) { if (!d.reduce && Math.floor(t * 3 + i * 1.7) % 4 === 0) continue; const a = d.hash(i, 61) * 6.28 + (d.reduce ? 0 : t * 0.4), r = (g.rP - 3) * d.hash(i, 62); d.px(AX + Math.cos(a) * r, AY + Math.sin(a) * r, C.lgrey); }
  // where each medicine works: the muscle glows green, the wall glows amber
  if (d.since('reliever') < 2.5) { d.ring(AX, AY, Math.round(g.rMi + g.mT + 1), C.green); d.ring(AX, AY, Math.round(g.rMi - 1), C.green); }
  if (d.since('controller') < 2.5) { d.ring(AX, AY, Math.round(g.rMi - 1), C.amber); d.ring(AX, AY, Math.round(g.rW + 1), C.amber); }
  // the crew: waits in the lung tissue on the left; when sent, braces the passage and comes back
  const crewT = d.since('crew');
  for (let i = 0; i < s.crew; i++) {
    let [x, y] = campA(i);
    if (crewT < 2.4) { const a = i / Math.max(1, s.crew) * Math.PI * 2, rr = Math.max(3, g.rP - 5), k = out2back(crewT); x = lerp(x, AX + Math.cos(a) * rr, k); y = lerp(y, AY + Math.sin(a) * rr, k); }
    helper(d, x + d.wob(i, t, 1, 2), y + d.wob(i + 7, t, 1, 2.3), { look: 1 });
  }
  scout(d, 36, 30 + d.wob(0, t, 2, 2), s.outcome === 'cleared' || s.called);
  const lt = d.since('look');
  if (lt < 1.6) { const which = s.clueI - 1, rr = which === 0 ? g.rW - 2 : which === 1 ? g.rMi + g.mT / 2 : g.rP + 2; d.ring(AX, AY, Math.max(4, Math.round(rr + Math.floor(lt * 6) % 3)), C.yellow); }
}
function airwayLabels(s) {
  const g = geoA(s);
  return [
    { x: 4, y: 8, text: 'one small airway, cut across', align: 'l' },
    { x: 316, y: 40, text: g.tg > 0.45 ? 'red ring: muscle, squeezing' : 'red ring: muscle', align: 'r' },
    { x: 316, y: 92, text: g.sw > 0.45 ? 'dark red: inner wall, swollen' : 'dark red: inner wall', align: 'r' },
    { x: 316, y: 144, text: 'yellow: mucus', align: 'r' },
    { x: 4, y: 174, text: 'dark middle: passage for air', align: 'l' }
  ];
}
function syncA(s) { s.sub.swell = Math.max(0, s.sub.swell); s.sub.tight = Math.max(0, s.sub.tight); s.trouble = s.sub.swell + s.sub.tight; }

Trail.addCase({
  id: 'asthma', order: 10, group: 'Breathing',
  title: "Maya's breathing trouble",
  place: 'A small airway',
  patient: { name: 'Maya', age: 14, hair: C.black, shirt: C.blue },
  sources: pick(['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'NHLBI-COPD', 'GOLD']),
  meter: { name: 'Narrowing', start: 36, max: 100, growth: 6, rate: 0.08 },
  crew: { name: 'Helpers', start: 4, power: 3, passive: 1, verb: 'Send the helpers',
    text: 'Your helpers rush into the passage and brace it from inside. (They are game characters, not parts of the body.)' },
  energy: { name: "Maya's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Maya rests for a day. Energy comes back, and one more helper joins your crew.',
  init(s) { s.sub.swell = 18; s.sub.tight = 18; s.trouble = 36; },
  status(s) {
    const out = [{ t: "Less air gets in and out of Maya's lungs, and breathing out is harder.", src: ['A7', 'A1'] }];
    if (s.sub.rel && s.sub.tight < 8 && s.sub.swell > 8) out.push({ t: 'The muscle is relaxed, but the wall is still swollen. The swelling is what a controller works on.', src: ['A6'] });
    if (R_OPEN - geoA(s).rP > 6) out.push({ t: 'The dashed circle shows the size of the open passage.' });
    return out;
  },
  intro: [
    { scene: 'lungs', enter: (s, api) => { s.sub.mapT = api.t(); }, t: [
      { t: "Maya, age fourteen, is having a hard time breathing. Less air gets in and out of her lungs, and breathing out is harder.", src: ['A7', 'A1'] },
      { t: 'Inside the lungs, the airways branch into thousands of thinner tubes.', src: ['A5'], cls: 'fact' },
      { t: 'Your crew rides the air down to one small airway deep in the lung.' }] },
    { scene: 'main', t: [
      { t: 'You are Scout Wren. You and your crew of helpers are small enough to ride the air into the lungs. You are game characters, not parts of the body.' },
      { t: 'Here the airway is cut straight across. Air moves through the open middle, and a ring of muscle wraps around the wall.', src: ['A5', 'A6', 'A2'], cls: 'fact' },
      { t: 'Something is narrowing it. Find out what, keep it in check, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, the airway wall is swollen, and it is making more mucus, which can clog the airway.', src: ['A2', 'A7'] },
    { t: 'The ring of muscle around the wall has tightened. It squeezes the airway smaller, from the outside.', src: ['A2', 'A3'] },
    { t: 'This airway is too sensitive. It reacts and narrows too much.', src: ['A2'] },
    { t: "Maya's airways become swollen and narrowed at times. Last month her breathing was easy.", src: ['A1', 'A6'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor shows Maya a picture of one small airway, cut across.' },
      { t: 'A reliever, a quick-relief medicine called a bronchodilator, relaxes the ring of muscle, so the airway opens.', src: ['A4', 'A8'] },
      { t: 'A controller, or long-term control medicine, works by calming the swelling in the airway wall.', src: ['A6', 'A4'] },
      { t: 'The doctor can now talk with you about these two kinds of medicine.' }
    ],
    inset(d, s, t, cx, cy, r) {
      d.dither(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.black, C.plum, 0.2);
      d.disc(cx, cy, 37, C.brown); d.disc(cx, cy, 36, C.skin); d.disc(cx, cy, 31, C.red); d.disc(cx, cy, 26, C.plum);
      for (let k = 0; k < 18; k++) { const a = k * 0.35, rr = 21 + (k % 3) * 1.5; d.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, C.red); }
      d.disc(cx, cy, 18, C.skin); d.disc(cx, cy, 16, C.yellow); d.disc(cx, cy, 14, C.navy);
      const blink = d.reduce || Math.floor(t * 1.5) % 2 === 0;
      d.ring(cx, cy, 33, blink ? C.green : C.lgrey); d.ring(cx, cy, 34, blink ? C.green : C.lgrey);
      d.ring(cx, cy, 23, blink ? C.lgrey : C.amber); d.ring(cx, cy, 24, blink ? C.lgrey : C.amber);
      if (d.reduce) { d.ring(cx, cy, 23, C.amber); d.ring(cx, cy, 24, C.amber); }
    },
    insetLabel: 'green: muscle · amber: swollen wall'
  },
  tools: [{
    id: 'reliever', label: 'Reliever: works on the muscle', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.rel = true; s.sub.tight *= 0.2; syncA(s); api.anim('reliever'); api.sfx('good');
      return [
        { t: 'The reliever relaxes the ring of muscle, so the airway opens and air can flow through.', src: ['A8', 'A4'], cls: 'good' },
        { t: 'It starts to work within minutes.', src: ['A8', 'A4'], cls: 'fact' },
        { t: 'In the picture the wall is still swollen. The swelling is what a controller works on.', src: ['A6'], cls: 'fact' }
      ];
    }
  }, {
    id: 'controller', label: 'Controller: works on the swelling', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.ctrlDay = s.day; api.anim('controller'); api.sfx('event');
      return [
        { t: 'A controller works by calming the swelling (inflammation) in the airway wall. An inhaled corticosteroid, a steroid medicine breathed in, is one kind.', src: ['A6', 'A4', 'A9'], cls: 'fact' },
        { t: 'It does not work at once. Its full effect can take one to two weeks or longer.', src: ['A9'], cls: 'fact' },
        { t: 'In this game its effect builds a little each day.' }
      ];
    },
    daily(s) { const k = Math.min(s.sub.swell, 1.5 * (s.day - s.sub.ctrlDay + 1)); s.sub.swell -= k; syncA(s); return []; }
  }],
  crewHit(s, hit) { const tot = s.sub.swell + s.sub.tight || 1; s.sub.swell -= hit * s.sub.swell / tot; s.sub.tight -= hit * s.sub.tight / tot; syncA(s); },
  dayEnd(s) {
    const pw = s.crew * s.power;
    s.sub.swell += 3 + s.sub.swell * 0.08; s.sub.tight += 3 + s.sub.tight * 0.08;
    const tot = s.sub.swell + s.sub.tight || 1;
    s.sub.swell -= pw * s.sub.swell / tot; s.sub.tight -= pw * s.sub.tight / tot; syncA(s);
  },
  call: {
    label: 'Make the call', q: "What is making Maya's breathing hard?",
    options: [
      { label: 'An asthma flare-up (swelling and squeezing)', correct: true, why: 'Right. In asthma the airways can be too sensitive and narrow too much. In a flare-up, swelling and tightening narrow the airway, from the inside and from the outside.', src: ['A2', 'A3'] },
      { label: 'COPD (damaged air sacs, trapped air)', why: 'Not this time. In COPD, many walls between the air sacs are damaged and air stays trapped. Your scouts found the narrowing in the airway wall and its muscle, and it comes at times.', src: ['NHLBI-COPD', 'GOLD'] },
      { label: 'Nothing: a healthy airway', why: "Not this time. A healthy airway is open in the middle, with a thin film of mucus and a ring of muscle around the wall. Maya's is swollen and squeezed.", src: ['A5', 'A6', 'A2'] }
    ],
    right: 'Your crew knows what it is up against now. Helpers work twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: "Maya's too-sensitive airways react again, and the ring of muscle tightens. Narrowing +5.", src: ['A2'], fx: s => { s.sub.tight += 5; syncA(s); } },
    { t: 'The swollen wall makes more mucus. Narrowing +4.', src: ['A2'], fx: s => { s.sub.swell += 4; syncA(s); } },
    { t: 'One more helper rides a breath down the airway. Helpers +1.', fx: s => { s.crew += 1; } },
    { t: 'A cat walks past the window. Maya watches it. Nothing else happens.' }
  ],
  win: [{ t: "Maya's airway is open again, and air moves through the open middle. Your crew rides a breath back out." }],
  lose: [{ t: 'The airway is narrowing faster than your crew can keep up. Maya goes back to the doctor.' }],
  time: [{ t: "Day ten, and Maya's airway is still narrowed. Maya goes back to the doctor." }],
  debrief: [
    { t: 'In asthma, the airways can become swollen (inflamed) and narrowed at times.', src: ['A1', 'A6'] },
    { t: 'The airways can be too sensitive. They react and narrow too much.', src: ['A2'] },
    { t: 'From the inside, the wall swells and makes more mucus, which can clog the airway. From the outside, the ring of muscle tightens and squeezes the airway smaller.', src: ['A2', 'A7', 'A3'] },
    { t: 'Less air gets in and out of the lungs, and breathing out is harder.', src: ['A7', 'A1'] },
    { t: 'A reliever (a quick-relief bronchodilator) relaxes the muscle and starts to work within minutes. A controller calms the swelling, and its full effect can take one to two weeks or longer.', src: ['A4', 'A8', 'A6', 'A9'] },
    { t: "In this game, what set Maya's case apart from COPD: her narrowing comes at times, and your scouts found it in the airway wall and its muscle." }
  ],
  scenes: {
    main: { bg: (d, s) => airwayBg(d, s), bgKey: s => { const g = geoA(s); return Math.round(g.sw * 8) + ':' + Math.round(g.tg * 8); }, draw: drawAirway, labels: airwayLabels },
    lungs: { bg: (d) => lungsBg(d), draw: drawLungs, labels: lungsLabels }
  }
});

// ================= case 2: COPD, one small airway and its air sacs, cut lengthwise =================
const KX = 234, KY = 92, R_HEALTHY = 52;
function geoC(s) {
  const bd = !!s.sub.bd, rev = s.clueI >= 2;
  const band = Math.round((bd ? 0.6 : 1) * (9 + 12 * Math.min(1, s.trouble / 90)));
  return { bd, rev, band, RC: R_HEALTHY + band, hp: bd ? 9 : 5 };
}
let SEEDS = null;
function seeds(d) { // air sac centres, and which ones have merged into one larger sac because the walls between them broke
  if (SEEDS) return SEEDS;
  const p = []; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = i * 19 + (d.hash(i * 17 + j, 91) - 0.5) * 9, y = j * 19 + (d.hash(i * 17 + j, 92) - 0.5) * 9; if (Math.hypot(x, y) < 74) p.push([x, y]); }
  const grp = p.map((_, i) => i); const find = i => grp[i] === i ? i : (grp[i] = find(grp[i]));
  [93, 94].forEach(hk => p.forEach((a, i) => { if (d.hash(i, hk) < 0.55) { let best = -1, bd = 1e9; p.forEach((b, j) => { if (j === i) return; const q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (q < bd) { bd = q; best = j; } }); grp[find(i)] = find(best); } }));
  SEEDS = p.map((a, i) => [a[0], a[1], find(i)]);
  return SEEDS;
}
function copdBg(d, s) {
  laceBg(d);
  const g = geoC(s), S = seeds(d), sc = g.RC / 66;
  if (!g.rev) { // not scouted yet: the air sacs sit in shadow
    const RF = R_HEALTHY + 12;
    for (let y = KY - RF; y <= KY + RF; y++) for (let x = KX - RF; x <= KX + RF; x++) { const r = Math.hypot(x - KX, y - KY); if (r > RF) continue; d.px(x, y, bay(x, y) < 0.25 + 0.2 * r / RF ? C.plum : C.black); }
    for (let i = 0; i < 240; i++) if (i % 8 < 4) { const a = i / 240 * Math.PI * 2; d.px(KX + Math.cos(a) * RF, KY + Math.sin(a) * RF, C.grey); }
    d.text('?', KX - 7, KY - 30, C.lgrey, 3, C.plum);
  } else {
    for (let y = KY - g.RC; y <= KY + g.RC; y++) for (let x = KX - g.RC; x <= KX + g.RC; x++) {
      const rc = Math.hypot(x - KX, y - KY); if (rc > g.RC) continue;
      const u = (x - KX) / sc, v = (y - KY) / sc; let d1 = 1e9, g1 = -1;
      for (const q of S) { const e = Math.hypot(u - q[0], v - q[1]); if (e < d1) { d1 = e; g1 = q[2]; } }
      let d2 = 1e9, ds = 1e9;
      for (const q of S) { const e = Math.hypot(u - q[0], v - q[1]); if (q[2] !== g1) { if (e < d2) d2 = e; } else if (e > d1 + 1e-6 && e < ds) ds = e; }
      const b = bay(x, y);
      const wall = (d2 - d1) * sc < 2.4, stub = !wall && (ds - d1) * sc < 2.0 && (d2 - d1) * sc < 9;
      let c;
      if (rc > g.RC - 1.6) c = (x + y) % 4 === 0 ? C.red : C.skin;                 // the cluster's rim
      else if (wall || stub) c = (x + 2 * y) % 5 === 0 ? C.red : C.skin;            // sac walls, beaded with tiny blood vessels
      else { const e = Math.min(1, (d2 - d1) * sc / 16); c = b < 0.6 * (1 - e) ? C.blue : C.navy;
        if (rc > R_HEALTHY) c = b < 0.5 ? C.cyan : c; }                              // trapped air, outside the healthy line
      d.px(x, y, c);
    }
    for (let i = 0; i < 330; i++) if (i % 6 < 3) { const a = i / 330 * Math.PI * 2; d.px(KX + Math.cos(a) * R_HEALTHY, KY + Math.sin(a) * R_HEALTHY, C.white); }
  }
  // the small airway, cut lengthwise, with the few air sac walls still attached around it
  const half = g.hp + 21;
  for (let x = 6; x < 176; x += 15) {
    const broken = d.hash(x, 95) < 0.5;
    [-1, 1].forEach(sg => { const y0 = KY + sg * half, y1 = y0 + sg * (broken ? 3 : 13); d.line(x, y0, x - 5, y1, C.skin); if (!broken) d.px(x - 5, y1, C.red); });
  }
  for (let y = KY - half; y <= KY + half; y++) for (let x = 0; x < 190; x++) {
    const inC = Math.hypot(x - KX, y - KY) < g.RC - 2, ay = Math.abs(y - KY), b = bay(x, y);
    if (inC && ay > g.hp) continue;
    let c;
    if (ay <= g.hp) { if (inC && Math.hypot(x - KX, y - KY) < g.RC - 12) continue; c = b < 0.35 ? C.black : C.navy; }
    else if (ay <= g.hp + 3) c = ay === g.hp + 1 ? (x % 2 ? C.white : C.skin) : C.skin;     // lining with tiny hairs
    else if (ay <= g.hp + 10) c = b < 0.45 ? C.red : C.plum;                                 // swollen wall
    else if (ay <= g.hp + 17) c = C.black;                                                   // muscle bed
    else c = ay === half ? C.brown : b < 0.3 ? C.brown : C.skin;                             // outer wall
    d.px(x, y, c);
  }
  // muscle bundles in the wall: fat and tight in COPD, slimmer once relaxed
  for (let x = 6; x < 176; x += 11) [-1, 1].forEach(sg => { const y = KY + sg * (g.hp + 13.5); d.ellipse(x, y, 4, g.bd ? 1 : 2, C.red); d.R(x - 2, y - (g.bd ? 1 : 2), 4, 1, C.skin); });
  // thick mucus on the lining
  for (let k = 0; k < 9; k++) { const x = 10 + d.hash(k, 96) * 160, sg = k % 2 ? 1 : -1, y = KY + sg * (g.hp - 1), br = 1 + Math.round(d.hash(k, 97) * 1.5); d.disc(x, y, br + 1, C.amber); d.disc(x, y, br, C.yellow); }
}
function campC(i) { const col = i % 8, row = Math.min(2, Math.floor(i / 8)); return [14 + col * 17 + (row % 2) * 8, 140 + row * 15]; }
function bandSpot(g, i) { const a = Math.PI * (-0.42 + 0.84 * ((i * 0.38) % 1)) + (i % 2 ? Math.PI * 0.1 : -Math.PI * 0.1); const r = R_HEALTHY + g.band / 2; return [KX + Math.cos(a) * r, KY + Math.sin(a) * r]; }
function drawCopd(d, s, t) {
  const g = geoC(s);
  // the breath: air comes in quickly, then leaves slowly
  const T = 6, ph = d.reduce ? 0.6 : (t % T) / T, inhale = ph < 0.3;
  for (let i = 0; i < 6; i++) {
    const k = inhale ? ph / 0.3 : (ph - 0.3) / 0.7, off = i / 6;
    const x = inhale ? lerp(-6, 200, (k + off) % 1) : lerp(200, -6, (k * 0.8 + off) % 1);
    d.R(x, KY - 1 + ((i % 3) - 1) * Math.max(1, g.hp - 3), 2, 1, C.white);
  }
  if (!d.reduce) d.text(inhale ? 'BREATHING IN' : 'BREATHING OUT', 6, 4, inhale ? C.cyan : C.lgrey, 1);
  if (g.rev) for (let i = 0; i < 7; i++) { if (!d.reduce && Math.floor(t * 2 + i) % 3 === 0) continue; const [x, y] = bandSpot(g, i); d.R(x, y, 2, 2, C.white); }
  if (d.since('bd') < 2.5) [-1, 1].forEach(sg => { d.R(0, KY + sg * (g.hp + 13.5) - 4, 176, 1, C.green); d.R(0, KY + sg * (g.hp + 13.5) + 4, 176, 1, C.green); });
  const crewT = d.since('crew');
  for (let i = 0; i < s.crew; i++) {
    let [x, y] = campC(i);
    if (crewT < 2.4) { const [gx, gy] = g.rev ? bandSpot(g, i) : [KX - 20 + (i % 4) * 12, KY - 10 + (i % 3) * 10]; const k = out2back(crewT); x = lerp(x, gx, k); y = lerp(y, gy, k); }
    helper(d, x + d.wob(i, t, 1, 2), y + d.wob(i + 7, t, 1, 2.3), { look: 1 });
  }
  scout(d, 24, 42 + d.wob(0, t, 2, 2), s.outcome === 'cleared' || s.called);
  const lt = d.since('look');
  if (lt < 1.6) { const w = s.clueI - 1; if (w === 0) d.ring(90, KY, 30 + Math.floor(lt * 6) % 3, C.yellow); else d.ring(KX, KY, (w === 3 ? R_HEALTHY + g.band / 2 : g.RC - 10) + Math.floor(lt * 6) % 3, C.yellow); }
}
function copdLabels(s) {
  const g = geoC(s);
  const L = [
    { x: 92, y: KY - g.hp - 28, text: 'small airway, cut lengthwise' },
    { x: 4, y: 128, text: (g.bd ? 'red: muscle, relaxed' : 'red: muscle, tight') + ' · yellow: mucus', align: 'l' }
  ];
  if (g.rev) L.push({ x: KX, y: 8, text: 'air sacs (alveoli): fewer, larger' }, { x: 316, y: 164, text: 'light blue band: trapped air', align: 'r' }, { x: 316, y: 175, text: 'dashed: healthy size after breathing out', align: 'r' });
  else L.push({ x: KX, y: KY + 22, text: 'air sacs: not scouted yet' });
  return L;
}

Trail.addCase({
  id: 'copd', order: 11, group: 'Breathing',
  title: "Walt's breathing trouble",
  place: 'The air sacs',
  patient: { name: 'Walt', age: 67, hair: C.lgrey, shirt: C.olive },
  sources: pick(['NHLBI-COPD', 'NHLBI-TX', 'NHLBI-RS', 'NHLBI-BR', 'GOLD', 'A3']),
  meter: { name: 'Out of breath', start: 36, max: 100, growth: 6, rate: 0.08 },
  crew: { name: 'Helpers', start: 4, power: 3, passive: 1, verb: 'Send the helpers',
    text: 'Your helpers spread out through the over-full air sacs and get to work. (They are game characters, not parts of the body.)' },
  energy: { name: "Walt's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Walt rests for a day. Energy comes back, and one more helper joins your crew.',
  status(s) {
    const out = [{ t: "It is harder for Walt's lungs to move air out.", src: ['NHLBI-COPD'] }];
    if (s.sub.bd) out.push({ t: 'The airway is wider, but the damaged air sacs still have less spring.', src: ['GOLD'] });
    else if (s.clueI >= 2) out.push({ t: 'The light blue band, outside the dashed line, is air still in the sacs at the end of the breath out.', src: ['GOLD'] });
    return out;
  },
  intro: [
    { scene: 'lungs', enter: (s, api) => { s.sub.mapT = api.t(); }, t: [
      { t: 'Walt, age sixty-seven, finds each breath harder, more so when he is active. It is harder for his lungs to move air out.', src: ['GOLD', 'NHLBI-COPD'] },
      { t: 'The smallest airways end in clusters of tiny air sacs called alveoli.', src: ['NHLBI-RS'], cls: 'fact' },
      { t: 'Your crew rides the air down to the end of one small airway.' }] },
    { scene: 'main', t: [
      { t: 'You are Scout Wren. You and your crew of helpers are small enough to ride the air into the lungs. You are game characters, not parts of the body.' },
      { t: 'Here one small airway opens into a cluster of tiny air sacs. Tiny blood vessels run in the sac walls.', src: ['NHLBI-RS'], cls: 'fact' },
      { t: 'The air sacs are still in shadow. Look closer to scout them, keep the trouble in check, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, the airway wall is swollen, thick mucus forms inside, and the muscle around it is tight. The airway is narrow.', src: ['GOLD', 'NHLBI-COPD'] },
    { t: 'Your scouts light up the air sacs. Many walls between them are damaged. The sacs left are fewer and larger.', src: ['NHLBI-COPD', 'NHLBI-TX'] },
    { t: 'The sacs have lost much of their spring, and fewer walls hold the airway open. On the breath out it narrows and can close, so air leaves slowly.', src: ['GOLD', 'NHLBI-COPD'] },
    { t: 'The breath out ends with air still in the sacs. This trapped air keeps the lung over-full, so the next breath is harder.', src: ['GOLD'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor shows Walt a picture of one small airway and its air sacs.' },
      { t: 'A bronchodilator relaxes the muscle around the airway, so the airway opens wider.', src: ['NHLBI-TX', 'GOLD'] },
      { t: 'It widens the airway. It does not give the air sacs back their spring.', src: ['GOLD'] },
      { t: 'The doctor can now talk with you about a bronchodilator.' }
    ],
    inset(d, s, t, cx, cy, r) {
      d.dither(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.black, C.plum, 0.2);
      const x0 = cx + 10;
      d.disc(x0, cy, 31, C.skin); d.disc(x0, cy, 30, C.cyan); d.disc(x0, cy, 23, C.navy);
      for (let k = 0; k < 5; k++) { const a = k * 1.26 + 0.3; d.line(x0, cy, x0 + Math.cos(a) * 30, cy + Math.sin(a) * 30, C.skin); }
      d.disc(x0, cy, 6, C.navy);
      for (let i = 0; i < 72; i++) if (i % 4 < 2) { const a = i / 72 * Math.PI * 2; d.px(x0 + Math.cos(a) * 23, cy + Math.sin(a) * 23, C.white); }
      d.R(cx - 46, cy - 8, 30, 17, C.skin); d.R(cx - 46, cy - 5, 30, 2, C.red); d.R(cx - 46, cy + 4, 30, 2, C.red); d.R(cx - 46, cy - 2, 34, 5, C.navy);
    },
    insetLabel: 'light blue band: trapped air'
  },
  tools: [{
    id: 'bd', label: 'Bronchodilator: works on the muscle', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.bd = true; api.anim('bd'); api.sfx('good');
      return [
        { t: 'The bronchodilator relaxes the muscle around the airway, so the airway opens wider and air goes out more easily.', src: ['NHLBI-TX', 'GOLD'], cls: 'good' },
        { t: 'The damaged air sacs still have less spring. The medicine widens the airway; it does not give the sacs back their spring.', src: ['GOLD'], cls: 'fact' },
        { t: 'Less air tends to be trapped than without the medicine, but some still is.', src: ['GOLD'], cls: 'fact' }
      ];
    },
    daily(s) { s.trouble -= 2.5; return []; }
  }],
  call: {
    label: 'Make the call', q: "What is making Walt's breathing hard?",
    options: [
      { label: 'An asthma flare-up (swelling and squeezing)', why: 'Not the whole story. In an asthma flare-up, swelling or tightening narrows the airways. Walt\'s airway is narrow too, but your scouts also found damaged air sac walls and trapped air.', src: ['A3'] },
      { label: 'COPD (damaged air sacs, trapped air)', correct: true, why: 'Right. Many walls between the air sacs are damaged, the sacs have lost much of their spring, and air stays trapped at the end of the breath out.', src: ['NHLBI-COPD', 'GOLD'] },
      { label: 'Nothing: a healthy lung', why: "Not this time. In a healthy lung, the stretchy air sacs shrink back on their own on the breath out and push the air out. Walt's sacs stay over-full.", src: ['NHLBI-BR', 'NHLBI-COPD', 'GOLD'] }
    ],
    right: 'Your crew knows what it is up against now. Helpers work twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Walt climbs the stairs. Breathing hard leaves less time to breathe out, so more air stays trapped. Out of breath +6.', src: ['GOLD'], fx: s => { s.trouble += 6; } },
    { t: 'More thick mucus forms in the airway. Out of breath +4.', src: ['NHLBI-COPD'], fx: s => { s.trouble += 4; } },
    { t: 'One more helper rides a breath down the airway. Helpers +1.', fx: s => { s.crew += 1; } },
    { t: 'Walt waters his tomatoes. Nothing else happens.' }
  ],
  win: [{ t: 'Walt is breathing easier for now. Your crew rides a breath back out.' }, { t: 'The damaged air sacs still have less spring, and some air is still trapped.', src: ['GOLD'] }],
  lose: [{ t: 'Walt is getting more out of breath than your crew can keep up with. Walt goes back to the doctor.' }],
  time: [{ t: 'Day ten, and Walt is still out of breath. Walt goes back to the doctor.' }],
  debrief: [
    { t: 'Many walls between the air sacs are damaged. The sacs left are fewer and larger, and have lost much of their spring.', src: ['NHLBI-COPD', 'NHLBI-TX', 'GOLD'] },
    { t: 'The airway wall is swollen, thick mucus forms inside, and the muscle around it is tight.', src: ['GOLD', 'NHLBI-COPD'] },
    { t: 'On the breath out, the airway narrows and can close, so air leaves slowly. The breath out ends with air still in the sacs.', src: ['GOLD', 'NHLBI-COPD'] },
    { t: 'This trapped air keeps the lung over-full, so the next breath is harder, more so in exercise.', src: ['GOLD'] },
    { t: 'A bronchodilator relaxes the muscle and widens the airway, but it does not give the sacs back their spring.', src: ['NHLBI-TX', 'GOLD'] },
    { t: "In this game, what set Walt's case apart from an asthma flare-up: your scouts found damaged air sac walls and trapped air, not only a narrow airway." }
  ],
  scenes: {
    main: { bg: (d, s) => copdBg(d, s), bgKey: s => { const g = geoC(s); return (g.rev ? 'r' : 'h') + g.band + (g.bd ? 'b' : ''); }, draw: drawCopd, labels: copdLabels },
    lungs: { bg: (d) => lungsBg(d), draw: drawLungs, labels: lungsLabels }
  }
});
})();
