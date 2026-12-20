// Case: Marta's heartburn (the valve at the bottom of the food pipe opens at the wrong time).
// Facts come from ../../acid-reflux/SOURCES.md only. Notes: ../notes/reflux.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'NIDDK-DS': { t: 'Your Digestive System & How It Works', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed December 2017', sec: 'esophagus; peristalsis; lower esophageal sphincter; stomach', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works' },
  'NIDDK-SC': { t: 'Symptoms & Causes of GER & GERD', org: 'NIDDK (NIH)', date: 'last reviewed July 2020', sec: 'heartburn; what causes GER and GERD; hiatal hernia', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/symptoms-causes' },
  'NIDDK-DF': { t: 'Definition & Facts for GER & GERD', org: 'NIDDK (NIH)', date: 'last reviewed July 2020', sec: 'definitions; esophagitis', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/definition-facts' },
  'NIDDK-TX': { t: 'Treatment for GER & GERD', org: 'NIDDK (NIH)', date: 'last reviewed July 2020', sec: 'H2 blockers; proton pump inhibitors', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/treatment' },
  'MLP-GERD': { t: 'GERD (health topic page)', org: 'MedlinePlus, U.S. National Library of Medicine', date: 'last updated 24 November 2025', sec: 'summary', url: 'https://medlineplus.gov/gerd.html' },
  'MLP-HH': { t: 'Hiatal Hernia (health topic page)', org: 'MedlinePlus, U.S. National Library of Medicine', date: 'last updated 17 November 2025', sec: 'summary', url: 'https://medlineplus.gov/hiatalhernia.html' },
  NHS: { t: 'Heartburn and acid reflux', org: 'NHS (England)', date: 'page last reviewed 20 November 2023', sec: 'opening; when symptoms are worse', url: 'https://www.nhs.uk/conditions/heartburn-and-acid-reflux/' },
  ACG: { t: 'Acid Reflux / GERD (patient page), by S. Gavini and M. Gupta', org: 'American College of Gastroenterology', date: 'updated April 2025', sec: 'overview; causes; treatment', url: 'https://gi.org/topics/acid-reflux/' }
};

// ---------- geometry: the junction of the food pipe and the stomach, cut open, seen from the front ----------
const PIPE_END = 102;                       // the food pipe opens into the stomach here
const VALVE0 = 80, VALVE1 = 101;            // the ring of muscle (valve) at the bottom of the pipe
function cx(y) { return 150 + Math.max(0, y - 50) * 0.15; }
function hw(y) { return y >= VALVE0 ? 19 : 15; }
const MUS = 4, MUS_V = 8;                   // muscle thickness in the pipe and at the valve
const LUNG_L = [[0, 0], [128, 0], [128, 30], [122, 44], [104, 40], [72, 44], [30, 58], [0, 78]];
const LUNG_R = [[173, 0], [320, 0], [320, 80], [292, 58], [250, 44], [214, 42], [192, 48], [180, 56], [174, 40]];
const DIA_L = [[-4, 90], [30, 67], [72, 51], [104, 47], [121, 55], [129, 68], [131, 92]];
const DIA_R = [[324, 90], [292, 65], [250, 51], [214, 49], [196, 54], [186, 66], [183, 90]];
const LIVER = [[0, 96], [30, 74], [72, 60], [104, 56], [119, 63], [125, 78], [125, 104], [118, 124], [100, 136], [60, 140], [20, 136], [0, 128]];
const STOM = [[141, 101], [147, 116], [157, 128], [158, 138], [148, 142], [130, 142], [116, 145], [113, 157], [130, 165], [156, 172], [186, 177], [218, 176],
              [244, 166], [261, 148], [268, 124], [266, 98], [254, 76], [234, 62], [214, 58], [202, 63], [196, 76], [190, 94], [175, 102]];
const POOL_Y = 128;                         // top of the food and acid in the stomach

function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function segD(x, y, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; let u = L ? ((x - a[0]) * dx + (y - a[1]) * dy) / L : 0; u = Math.max(0, Math.min(1, u)); return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); }
// distance to the stomach wall, leaving out the last edge (the opening where the food pipe comes in)
function wallD(x, y) { let m = 1e9; for (let i = 0; i < STOM.length - 1; i++) m = Math.min(m, segD(x, y, STOM[i], STOM[i + 1])); return m; }
function fillPoly(d, P, fn) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; P.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(d.H - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(d.W - 1, Math.ceil(x1)); x++) if (inPoly(x + 0.5, y + 0.5, P)) { const c = fn(x, y); if (c !== null) d.px(x, y, c); }
}
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function bay(x, y, dens) { return (B4[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < dens; }
function polyline(d, P, w, c) { for (let i = 0; i + 1 < P.length; i++) d.thick(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], w, c); }

function junctionBg(d, s) {
  const red = s && s.sub && s.sub.red;
  // chest behind everything, and belly fat below the breathing muscle
  d.dither(0, 0, d.W, d.H, C.black, C.navy, 0.28);
  d.dither(0, 60, d.W, d.H - 60, C.black, C.plum, 0.3);
  // lungs: muted pink sponge
  [LUNG_L, LUNG_R].forEach((P, k) => fillPoly(d, P, (x, y) => { const u = (x % 7) - 3, v = (y % 7) - 3, q = u * u + v * v; return q >= 7 && q <= 10 ? (d.hash(x * 7 + y * 131, 4) < 0.25 ? C.red : C.brown) : C.plum; }));
  // the liver, beside the stomach under the right dome of the breathing muscle (viewer's left)
  fillPoly(d, LIVER, (x, y) => { const sh = (y - 56) / 90 + (x < 20 ? 0.2 : 0); return bay(x, y, Math.max(0, sh - 0.35)) ? C.plum : bay(x, y, Math.max(0, 0.3 - (y - 56) / 60)) ? C.amber : C.brown; });
  // the stomach: muscle wall, folded red lining that makes acid, air space, and food with acid
  fillPoly(d, STOM, (x, y) => {
    const w = wallD(x, y);
    if (w < 1.2) return C.plum;
    if (w < 4) return ((x + y) % 4 === 0) ? C.plum : C.red;
    const fold = 6 + 1.6 * Math.sin((x * 0.5 + y * 0.35));
    if (w < fold) return bay(x, y, 0.35) ? C.skin : C.red;
    if (y >= POOL_Y) { // food and acid (paler when there is less acid)
      if (d.hash(x * 17 + y * 389, 6) < 0.05) return C.brown;
      return red ? (bay(x, y, 0.45) ? C.white : C.yellow) : (bay(x, y, 0.4) ? C.yellow : C.amber);
    }
    if (w < fold + 2 && bay(x, y, 0.5)) return C.plum;
    return bay(x, y, 0.15) ? C.plum : C.black;
  });
  for (let x = 122; x < 268; x++) if (inPoly(x + 0.5, POOL_Y + 0.5, STOM) && wallD(x, POOL_Y) > 7) d.px(x, POOL_Y, red ? C.white : C.yellow);
  // the way out of the stomach, lower left
  d.thick(116, 152, 96, 162, 11, C.plum); d.thick(96, 162, 86, 184, 11, C.plum); d.thick(116, 152, 96, 162, 8, C.red); d.thick(96, 162, 86, 184, 8, C.red); d.thick(112, 154, 96, 163, 3, C.black); d.thick(96, 163, 88, 184, 3, C.black);
  // the food pipe: muscle coat with ring fibres, pale lining, a closed slit
  for (let y = 0; y <= PIPE_END; y++) {
    const c = cx(y), h = hw(y), valve = y >= VALVE0;
    for (let dx = -h; dx <= h; dx++) {
      const a = Math.abs(dx), x = Math.round(c + dx);
      let col;
      if (a === h) col = C.plum;
      else if (a > h - (valve ? MUS_V : MUS)) col = valve ? ((y % 2) ? C.brown : C.red) : ((y % 3 === 0) ? C.brown : C.red);
      else if (a > 1) col = (a === 2 || bay(x, y, 0.2)) ? C.white : C.skin;
      else col = C.plum;
      if (y > PIPE_END - 3 && a <= h - MUS_V) col = a > 1 ? C.red : C.black;
      d.px(x, y, col);
    }
  }
  // the breathing muscle (diaphragm): two domes, coming down beside the pipe
  [DIA_L, DIA_R].forEach(P => { polyline(d, P, 7, C.plum); polyline(d, P, 5, C.red); polyline(d, P.map(p => [p[0], p[1] - 1]), 1, C.skin); });
  d.text('CHEST', 6, 4, C.lgrey, 1, C.black); d.text('BELLY', 6, 150, C.lgrey, 1, C.black);
}

// a scout pod of the player's crew (our own design): a small round pod with a window and a light
function pod(d, x, y, cap, t, i) {
  x = Math.round(x); y = Math.round(y);
  if (cap) {
    d.ellipse(x, y, 8, 5, C.navy); d.ellipse(x, y, 7, 4, C.cyan); d.R(x - 7, y + 1, 15, 2, C.red); d.disc(x + 3, y - 1, 2, C.white); d.px(x + 4, y - 2, C.blue);
    d.px(x - 8, y - 1, (Math.floor(t * 3) % 2) ? C.yellow : C.amber); d.R(x - 1, y - 7, 1, 2, C.lgrey); d.px(x - 1, y - 8, C.yellow);
  } else {
    d.ellipse(x, y, 6, 4, C.navy); d.ellipse(x, y, 5, 3, C.cyan); d.R(x + 1, y - 2, 3, 2, C.white); d.R(x - 5, y + 1, 11, 1, C.blue);
    d.px(x - 7, y + ((Math.floor(t * 6 + i) % 2) ? -1 : 0), C.lgrey);
  }
}
function homeOf(i) { return [198 + (i % 5) * 13, 82 + Math.floor(i / 5) * 11 + (i % 2) * 4]; }

function acidLevel(s) { return Math.max(0, Math.min(1, s.trouble / s.c.meter.max)); }

function drawJunction(d, s, t) {
  const red = s.sub.red, lv = acidLevel(s);
  const open = s.trouble > 0.5 && (d.reduce || (t % 4) < 2.6);
  // how far the stomach contents climb the food pipe, and how far the lining is irritated
  const swing = d.reduce ? 0 : Math.max(0, Math.sin(Math.min(1, (t % 4) / 2.6) * Math.PI)) * 8;
  const top = s.trouble > 0.5 ? Math.round(PIPE_END - 14 - lv * 70 - swing) : PIPE_END;
  const irr = s.trouble > 0.5 ? Math.round(PIPE_END - 10 - lv * 80) : PIPE_END + 1;
  const A1 = red ? C.yellow : C.amber, A2 = red ? C.white : C.yellow;
  // irritated lining: the pale lining turns red, with sore spots
  for (let y = irr; y < PIPE_END - 2; y++) {
    const c = cx(y), h = hw(y), inner = h - (y >= VALVE0 ? MUS_V : MUS), k = (y - irr) / Math.max(1, PIPE_END - irr);
    const col = (red && k < 0.5) ? C.skin : C.red;
    d.R(Math.round(c - inner), y, inner - 1, 1, col); d.R(Math.round(c + 2), y, inner - 1, 1, col);
    if (d.hash(y, 71) < 0.35 + lv * 0.3) d.px(Math.round(c + (d.hash(y, 72) < 0.5 ? -1 : 1) * (2 + Math.floor(d.hash(y, 73) * (inner - 2)))), y, C.plum);
  }
  // the contents coming back up: through an open valve, or left in the pipe as the valve closes
  if (s.trouble > 0.5) {
    const valveTop = open ? PIPE_END : VALVE0;
    for (let y = top; y < valveTop; y++) { const c = Math.round(cx(y)); const wv = y === top ? 2 : 3; d.R(c - wv, y, 2 * wv + 1, 1, A1); if ((y + Math.floor(t * 8)) % 3 === 0) d.px(c + ((y >> 1) % 3) - 1, y, A2); }
    if (open) for (let y = VALVE0; y < PIPE_END; y++) { const c = Math.round(cx(y)); d.R(c - 4, y, 9, 1, (y % 2) ? A1 : A2); }
    // drops rising up the pipe
    const n = Math.ceil(lv * 6);
    for (let i = 0; i < n; i++) { const span = Math.max(4, PIPE_END - top); const y = d.reduce ? top + 4 + i * 9 % span : PIPE_END - ((t * 14 + i * 13) % span); if (y < top) continue; const c = Math.round(cx(y)); d.R(c - 1, y, 3, 2, A2); }
  }
  // the crew of scout pods
  const crewT = d.since('crew');
  for (let i = 0; i < s.crew; i++) {
    const [hx, hy] = homeOf(i); let x = hx, y = hy;
    if (crewT < 2.6) { const gx = 152 + (i % 6) * 6, gy = 108 + (i % 2) * 5 + Math.floor(i / 6) * 4; const k = crewT < 1.2 ? crewT / 1.2 : crewT < 1.6 ? 1 : (2.6 - crewT) / 1.0; x = hx + (gx - hx) * k; y = hy + (gy - hy) * k; }
    pod(d, x + d.wob(i, t, 1, 1.7), y + d.wob(i + 4, t, 1, 2.1), false, t, i);
  }
  pod(d, 236, 116 + d.wob(0, t, 1.5, 1.6), true, t, 0);
  if (s.called || s.outcome === 'cleared') { d.px(232, 123, C.yellow); d.px(240, 123, C.yellow); }
  if (d.since('look') < 1.6) d.ring(Math.round(cx(90)), 90, 17 + Math.floor(d.since('look') * 6) % 4, C.yellow);
}
function junctionLabels(s) {
  const L = [
    { x: 172, y: 10, text: 'food pipe (esophagus)', align: 'l' },
    { x: 122, y: 92, text: 'valve: a ring of muscle', align: 'r' },
    { x: 316, y: 38, text: 'breathing muscle (diaphragm)', align: 'r' },
    { x: 264, y: 170, text: 'stomach: its lining makes acid', align: 'r' }
  ];
  if (s && s.c && s.trouble > 0.5) L.push({ x: 122, y: Math.max(56, Math.min(76, Math.round(PIPE_END - 14 - acidLevel(s) * 70))), text: s.sub.red ? 'less acid coming up' : 'acid coming back up', align: 'r' });
  return L;
}

// ---------- the locator: Marta from the front, with the burning behind the breastbone ----------
function bodyBg(d, s) {
  d.dither(0, 0, d.W, d.H, C.navy, C.black, 0.35);
  for (let i = 0; i < 26; i++) d.px(d.hash(i, 81) * d.W, d.hash(i, 82) * d.H, C.blue);
  const hair = (s && s.c && s.c.patient.hair !== undefined) ? s.c.patient.hair : C.brown;
  const shirt = (s && s.c && s.c.patient.shirt !== undefined) ? s.c.patient.shirt : C.blue;
  // arms behind the body: short sleeves, then skin
  d.thick(110, 60, 98, 150, 15, C.brown); d.thick(210, 60, 222, 150, 15, C.brown); d.thick(110, 60, 98, 150, 12, C.skin); d.thick(210, 60, 222, 150, 12, C.skin);
  d.thick(110, 58, 104, 88, 16, C.navy); d.thick(210, 58, 216, 88, 16, C.navy); d.thick(110, 58, 104, 86, 13, shirt); d.thick(210, 58, 216, 86, 13, shirt);
  // neck and body in a plain top
  d.R(152, 34, 17, 18, C.skin); d.R(152, 34, 1, 16, C.brown); d.R(168, 34, 1, 16, C.brown);
  const T = [[118, 50], [202, 50], [214, 60], [208, 120], [204, 181], [116, 181], [112, 120], [106, 60]];
  d.poly(T.map(p => [p[0] - 1, p[1]]), C.navy); d.poly(T.map(p => [p[0] + 1, p[1]]), C.navy); d.poly(T, shirt);
  d.poly([[148, 50], [172, 50], [160, 62]], C.skin); d.line(148, 50, 160, 62, C.navy); d.line(172, 50, 160, 62, C.navy);
  d.dither(112, 150, 96, 31, shirt, C.navy, 0.18);
  // head, with hair to the shoulders
  d.R(144, 14, 6, 30, hair); d.R(171, 14, 6, 30, hair);
  d.disc(160, 24, 14, C.brown); d.disc(160, 24, 13, C.skin); d.ellipse(160, 14, 15, 7, hair); d.R(146, 13, 4, 10, hair); d.R(171, 13, 4, 10, hair);
  d.R(154, 24, 2, 2, C.black); d.R(165, 24, 2, 2, C.black); d.R(157, 31, 7, 1, C.plum); d.px(156, 32, C.plum); d.px(164, 32, C.plum);
  // the close-up box
  for (let x = 138; x <= 186; x += 4) { d.R(x, 70, 2, 1, C.yellow); d.R(x, 118, 2, 1, C.yellow); }
  for (let y = 70; y <= 118; y += 4) { d.R(138, y, 1, 2, C.yellow); d.R(187, y, 1, 2, C.yellow); }
}
function drawBody(d, s, t) {
  const p = d.reduce ? 0 : (Math.sin(t * 3) + 1) / 2;
  d.disc(160, 84, 10 + Math.round(p * 2), C.red); d.disc(160, 84, 6 + Math.round(p), C.amber); d.disc(160, 84, 3, C.yellow);
}
const bodyLabels = () => [{ x: 196, y: 84, text: 'burning: behind the breastbone', align: 'l' }, { x: 196, y: 112, text: 'the close-up', align: 'l' }];

// ---------- the doctor's sketch, inside the round view ----------
function sketch(d, s, t, X, Y, r) {
  d.disc(X, Y, r, C.white);
  for (let y = Y - r; y < Y + r; y += 6) d.R(X - r, y, 2 * r, 1, C.lgrey);
  // diaphragm
  for (let k = 0; k <= 34; k++) { d.R(X - 44 + k, Y + 6 - Math.round(12 * Math.sin(Math.PI * k / 40)), 1, 3, C.red); d.R(X + 10 + k, Y + 2 - Math.round(10 * Math.sin(Math.PI * (34 - k) / 40)), 1, 3, C.red); }
  // pipe and valve
  d.R(X - 6, Y - r, 2, r + 8, C.navy); d.R(X + 4, Y - r, 2, r + 8, C.navy);
  for (let y = Y - 2; y < Y + 8; y += 2) { d.R(X - 8, y, 4, 1, C.navy); d.R(X + 4, y, 4, 1, C.navy); }
  // stomach outline
  for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; d.px(X + 14 + Math.cos(a) * 20, Y + 24 + Math.sin(a) * 15, C.navy); }
  d.ellipse(X + 14, Y + 30, 17, 7, C.amber); d.R(X - 3, Y + 22, 34, 2, C.white);
  // contents coming back up the pipe
  const h = d.reduce ? 22 : 12 + Math.round((Math.sin(t * 2) + 1) * 6);
  d.R(X - 2, Y + 8 - h, 4, h + 14, C.amber); d.R(X - 1, Y + 8 - h, 1, h, C.yellow);
}

Trail.addCase({
  id: 'reflux', order: 80, group: 'Stomach',
  title: "Marta's heartburn",
  place: 'The bottom of the food pipe',
  patient: { name: 'Marta', age: 48, hair: C.black, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'Irritation', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 1, verb: 'Send the helpers to the valve',
    fact: { t: 'In the body, the closed valve, the breathing muscle (diaphragm) around it, and gravity keep the stomach contents from coming back up.', src: ['NIDDK-SC', 'ACG', 'NIDDK-DS'] },
    text: 'Your helpers are game characters, not a part of the body. They brace the valve and push what came up back down into the stomach.' },
  energy: { name: "Marta's energy", start: 6, max: 8 },
  days: 10,
  restText: 'A quiet day. Energy comes back, and one more helper joins your crew.',
  lookLabel: 'Look closer at the valve',
  status: (s) => [{ t: 'Marta has heartburn: a burning feeling in the middle of the chest, behind the breastbone.', src: ['NIDDK-SC'] }]
    .concat(s.sub.red ? [{ t: 'With the acid reducer, what comes up carries less acid.', src: ['ACG', 'NIDDK-TX'] }] : []),
  intro: [
    { scene: 'body', t: [
      { t: 'Marta, age 48, has a burning feeling in the middle of her chest, behind her breastbone. It keeps coming back.', src: ['NIDDK-SC'] },
      { t: 'It is often worse after she eats, when she lies down and when she bends over.', src: ['NHS'] },
      { t: 'The box shows where your crew is going: the bottom of the food pipe, where it meets the stomach.' }] },
    { scene: 'main', t: [
      { t: 'The food pipe (esophagus) is the tube that carries food from the mouth to the stomach.', src: ['MLP-GERD'], cls: 'fact' },
      { t: 'You pilot the big scout pod. Your crew of helpers waits in the top of the stomach. Find out what lets the burning start, keep it in check, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, the ring of muscle at the bottom of the food pipe, the valve, should stay closed between swallows. Here it opens when it should not.', src: ['NIDDK-DS', 'NIDDK-SC', 'MLP-GERD'] },
    { t: 'What comes up through it is stomach contents: food, digestive juices and the acid that glands in the stomach lining make.', src: ['NIDDK-DF', 'NIDDK-DS'] },
    { t: 'The stomach is built to handle its acid. The food pipe lining is not, and here it is red and irritated.', src: ['ACG', 'MLP-GERD'] },
    { t: 'The breathing muscle (diaphragm) separates the chest from the belly. The top of Marta\'s stomach sits below it, in the belly, not pushed up into the chest.', src: ['MLP-HH'] }
  ],
  doctor: {
    texts: [
      { t: 'Marta tells the doctor where it burns: in the middle of the chest, behind the breastbone. It is often worse after eating and when lying down.', src: ['NIDDK-SC', 'NHS'] },
      { t: 'Almost everyone has heartburn now and then. In reflux disease (GERD), reflux causes symptoms again and again, and it lasts.', src: ['ACG', 'NIDDK-DF', 'MLP-GERD'] },
      { t: 'The doctor sketches the valve at the bottom of the food pipe. The doctor can now talk with Marta about an acid-reducing medicine.' }
    ],
    inset: sketch,
    insetLabel: "the doctor's sketch of the valve"
  },
  tools: [{
    id: 'reducer', label: 'Try an acid reducer', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.red = true; api.anim('reducer'); api.sfx('event');
      return [
        { t: 'An acid-reducing medicine lowers the amount of acid the stomach makes.', src: ['NIDDK-TX', 'NHS', 'ACG'], cls: 'fact' },
        { t: 'It works on the acid. The valve can still open at the wrong time, but what comes up carries less acid.', src: ['ACG', 'NIDDK-TX'] },
        { t: 'With less acid, the lining of the food pipe can heal.', src: ['NIDDK-TX'], cls: 'good' }
      ];
    }
  }],
  // Game rule: with the acid reducer, the irritation grows more slowly (less acid comes up).
  dayEnd(s) {
    const m = s.c.meter, k = s.sub.red ? 0.4 : 1;
    s.trouble += m.growth * k + s.trouble * m.rate * (s.sub.red ? 0.5 : 1) - s.crew * s.c.crew.passive * s.power;
  },
  call: {
    label: 'Name the trouble', q: 'What is letting the acid into Marta\'s food pipe?',
    options: [
      { label: 'The valve opens at the wrong time (reflux disease, GERD)', correct: true, why: 'Right. The valve is weak or relaxes at the wrong time, so stomach contents come back up the food pipe. When that keeps causing symptoms, it is reflux disease (GERD).', src: ['NIDDK-SC', 'MLP-GERD', 'NIDDK-DF'] },
      { label: 'A hiatal hernia', why: 'Not this time. In a hiatal hernia, the upper part of the stomach bulges up through the opening in the diaphragm, into the chest. Your scouts found the top of Marta\'s stomach below the diaphragm.', src: ['MLP-HH', 'NIDDK-SC'] },
      { label: 'The stomach is making acid it should not make', why: 'Not this time. Glands in the stomach lining make acid as part of their work, and the stomach is built to handle it. The trouble is where the acid goes.', src: ['NIDDK-DS', 'ACG'] }
    ],
    right: 'Your crew knows where to stand now: at the valve. The helpers work twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A heavy meal. Heartburn comes most often after a heavy meal. Irritation goes up.', src: ['ACG'], fx: s => { s.trouble += s.sub.red ? 3 : 6; } },
    { t: 'Marta lies down. Lying flat, the help from gravity is lost, and heartburn is often worse lying down. Irritation goes up.', src: ['ACG', 'NHS'], fx: s => { s.trouble += s.sub.red ? 3 : 6; } },
    { t: 'Marta bends over to pick something up. Symptoms are often worse when bending over. Irritation goes up a little.', src: ['NHS'], fx: s => { s.trouble += s.sub.red ? 2 : 4; } },
    { t: 'A swallow comes down the pipe. The muscle behind it squeezes it forward, and the valve relaxes to let it into the stomach.', src: ['NIDDK-DS'] }
  ],
  win: [{ t: 'The irritation meter is down to zero, and your crew heads back to the top of the stomach.' }, { t: 'Reflux disease is a long-lasting condition, and the valve can still open at the wrong time.', src: ['NIDDK-DF', 'NIDDK-SC'] }],
  lose: [{ t: 'The irritation is building faster than your crew can keep up. Marta goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the lining is still irritated. Marta goes back to the doctor.' }],
  debrief: [
    { t: 'The food pipe (esophagus) carries food from the mouth to the stomach. At the bottom, a ring of muscle, the valve, relaxes to let food in. It usually stays closed.', src: ['MLP-GERD', 'NIDDK-DS'] },
    { t: 'The closed valve, the breathing muscle (diaphragm) around it, and gravity keep the stomach contents from coming back up.', src: ['NIDDK-SC', 'ACG'] },
    { t: 'In reflux disease (GERD), the valve is weak or relaxes at the wrong time, and stomach contents come back up the food pipe.', src: ['NIDDK-SC', 'MLP-GERD', 'NIDDK-DF'] },
    { t: 'The stomach is built to handle its acid. The food pipe lining is not, and the acid irritates it. Inflammation in the food pipe is called esophagitis.', src: ['ACG', 'MLP-GERD', 'NIDDK-DF'] },
    { t: 'That is felt as heartburn: a burning in the middle of the chest, behind the breastbone. It is often worse after eating, when lying down and when bending over.', src: ['NIDDK-SC', 'NHS'] },
    { t: 'An acid-reducing medicine lowers the amount of acid the stomach makes. With less acid, the lining can heal. These medicines are treatments, not cures.', src: ['NIDDK-TX', 'ACG'] }
  ],
  realLife: 'In real life, a doctor works out what is causing a burning or a pain in the chest, and decides what is needed. This game only shows how the body works.',
  scenes: {
    main: { bg: (d, s) => junctionBg(d, s), bgKey: (s) => (s && s.sub && s.sub.red) ? 'reducer' : 'acid', draw: drawJunction, labels: junctionLabels },
    body: { bg: (d, s) => bodyBg(d, s), draw: drawBody, labels: bodyLabels }
  }
});
})();
