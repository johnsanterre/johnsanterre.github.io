// Cases: Maya's high blood sugar (type 1, the key is missing) and Ray's high blood sugar (type 2, the lock is stiff).
// Facts come from ../../insulin-key/SOURCES.md (the patient page "Insulin: the key that lets sugar into cells").
(function () {
const C = Trail.C;

const SOURCES = {
  WHAT: { t: 'What Is Diabetes?', org: 'NIDDK (NIH)', date: 'last reviewed April 2023', url: 'https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes' },
  T1: { t: 'Type 1 Diabetes', org: 'NIDDK (NIH)', date: 'last reviewed February 2025', url: 'https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/type-1-diabetes' },
  T2: { t: 'Type 2 Diabetes', org: 'NIDDK (NIH)', date: 'last reviewed May 2017', url: 'https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/type-2-diabetes' },
  IR: { t: 'Insulin Resistance & Prediabetes', org: 'NIDDK (NIH)', date: 'last reviewed March 2025', url: 'https://www.niddk.nih.gov/health-information/diabetes/overview/what-is-diabetes/prediabetes-insulin-resistance' },
  CDC: { t: 'About Insulin Resistance and Type 2 Diabetes', org: 'Centers for Disease Control and Prevention', date: '2024-05-15', url: 'https://www.cdc.gov/diabetes/about/insulin-resistance-type-2-diabetes.html' },
  INS: { t: 'Insulin in Blood Test', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2026-09-30', url: 'https://medlineplus.gov/lab-tests/insulin-in-blood-test/' },
  INSR: { t: 'INSR gene', org: 'MedlinePlus Genetics, National Library of Medicine (NIH)', date: 'updated 2014-12-01', url: 'https://medlineplus.gov/genetics/gene/insr/' },
  N10: { t: 'NIH Study Shows How Insulin Stimulates Fat Cells to Take in Glucose (news release)', org: 'NICHD (NIH), with NIDDK researchers', date: '2010-09-07', url: 'https://www.nichd.nih.gov/news/releases/Pages/090710-insulin-stimulates-fat-cells.aspx' },
  N05: { t: 'NIH Researchers Discover How Insulin Allows Entry of Glucose Into Cells (news release)', org: 'NICHD (NIH), with NIDDK researchers', date: '2005-05-25', url: 'https://www.nichd.nih.gov/newsroom/releases/insulin05' }
};

// ---------------- small sprites ----------------
// Sugar (glucose): a six-sided ring, as on the patient page.
function sugar(d, x, y) {
  x = Math.round(x); y = Math.round(y);
  d.R(x - 1, y - 3, 3, 1, C.amber); d.R(x - 2, y - 2, 5, 1, C.amber); d.R(x - 3, y - 1, 7, 3, C.amber); d.R(x - 2, y + 2, 5, 1, C.amber); d.R(x - 1, y + 3, 3, 1, C.amber);
  d.R(x - 1, y - 1, 3, 3, C.yellow); d.px(x, y, C.brown);
}
// Insulin, the key. Lying flat (bow on the left) or standing (bow on top, for a key in a lock).
function keyFlat(d, x, y) {
  x = Math.round(x); y = Math.round(y);
  d.disc(x, y, 3, C.cyan); d.R(x - 1, y - 1, 2, 2, C.navy);
  d.R(x + 3, y - 1, 8, 2, C.cyan); d.R(x + 7, y + 1, 1, 2, C.cyan); d.R(x + 9, y + 1, 2, 2, C.cyan);
}
function keyUp(d, x, y) { // bow at (x, y), tip at about y + 12
  x = Math.round(x); y = Math.round(y);
  d.disc(x, y, 3, C.cyan); d.R(x - 1, y - 1, 2, 2, C.navy);
  d.R(x - 1, y + 3, 2, 9, C.cyan); d.R(x + 1, y + 7, 2, 1, C.cyan); d.R(x + 1, y + 10, 2, 2, C.cyan);
}
// A scout: the player's own helper, a game character with a lamp helmet. Not a part of the body.
function scout(d, x, y, o) {
  o = o || {}; x = Math.round(x); y = Math.round(y); // y is the top of the helmet
  const big = o.captain;
  if (!big) {
    d.R(x - 2, y, 5, 2, C.white); d.R(x - 3, y + 1, 7, 1, C.white); d.px(x + 3, y + 1, C.yellow);
    d.R(x - 2, y + 2, 5, 3, C.skin); d.px(x + 1, y + 3, C.black);
    d.R(x - 3, y + 5, 7, 4, C.blue); d.R(x - 1, y + 5, 3, 1, C.white);
    d.R(x - 2, y + 9, 2, 2, C.black); d.R(x + 1, y + 9, 2, 2, C.black);
    return;
  }
  // captain: twice the size, red helmet, a flag
  d.R(x - 4, y, 9, 3, C.red); d.R(x - 5, y + 2, 11, 2, C.red); d.R(x + 4, y + 1, 2, 2, C.yellow);
  d.R(x - 4, y + 4, 9, 6, C.skin); d.R(x + 2, y + 6, 1, 2, C.black);
  if (o.happy) { d.px(x, y + 8, C.plum); d.R(x + 1, y + 9, 2, 1, C.plum); d.px(x + 3, y + 8, C.plum); } else d.R(x + 1, y + 8, 2, 1, C.plum);
  d.R(x - 5, y + 10, 11, 8, C.blue); d.R(x - 1, y + 10, 3, 2, C.white); d.R(x - 5, y + 14, 11, 1, C.navy);
  d.R(x - 4, y + 18, 3, 4, C.black); d.R(x + 2, y + 18, 3, 4, C.black);
  d.R(x + 7, y - 6, 1, 22, C.lgrey); d.R(x + 8, y - 6, 6, 4, C.yellow); d.px(x + 8, y - 2, C.amber);
}

// ---------------- the main scene: a small blood vessel over the surface of a muscle cell ----------------
const RECEPT = [70, 160, 250];               // the locks (insulin receptors)
const DOORS = [38, 104, 128, 196, 220, 286]; // where the sugar doors (glucose transporters) sit when they are up
const MEM = 98;                              // the top of the membrane
function vesselBg(d) {
  // tissue above the vessel
  d.dither(0, 0, d.W, 8, C.plum, C.black, 0.4);
  // vessel wall (top) and plasma
  d.R(0, 8, d.W, 2, C.red); d.R(0, 10, d.W, 2, C.skin);
  d.vgrad(0, 12, d.W, 40, C.plum, C.black); d.dither(0, 12, d.W, 6, C.plum, C.red, 0.12);
  d.dither(0, 34, d.W, 18, C.plum, C.black, 0.18);
  // vessel wall (bottom): a row of lining cells
  d.R(0, 52, d.W, 8, C.red);
  for (let x = -6; x < d.W; x += 26) { d.rrect(x, 52, 26, 8, 3, C.skin, C.red); d.ellipse(x + 13, 56, 5, 1, C.plum); }
  // tissue fluid between the vessel and the cell
  d.dither(0, 60, d.W, 38, C.navy, C.black, 0.3);
  for (let i = 0; i < 40; i++) d.px(d.hash(i, 61) * d.W, 62 + d.hash(i, 62) * 34, C.blue);
  // the cell membrane: heads, tails, heads
  for (let x = 0; x < d.W; x += 2) { d.px(x, MEM, C.skin); d.px(x + 1, MEM, C.white); d.px(x, MEM + 5, C.skin); d.px(x + 1, MEM + 5, C.white); }
  d.dither(0, MEM + 1, d.W, 4, C.olive, C.brown, 0.35);
  // the muscle cell: striped, with nuclei under the membrane
  for (let x = 0; x < d.W; x++) {
    const band = Math.floor((x + 3) / 7) % 2, thin = (x % 14) === 10;
    d.dither(x, MEM + 6, 1, d.H - MEM - 6, band ? C.red : C.brown, band ? C.brown : C.plum, band ? 0.32 : 0.4);
    if (thin) d.R(x, MEM + 6, 1, d.H - MEM - 6, C.plum);
  }
  [[14, 118], [306, 118], [82, 170], [244, 170]].forEach(([x, y], i) => { // nuclei
    d.ellipse(x, y, 11, 5, C.black); d.ellipse(x, y, 10, 4, C.plum);
    for (let k = 0; k < 10; k++) d.px(x - 7 + d.hash(i * 10 + k, 77) * 14, y - 2 + d.hash(i * 10 + k, 78) * 4, C.grey);
    d.disc(x + 2, y, 1, C.navy); d.R(x - 6, y - 3, 5, 1, C.olive);
  });
  // the receptors: two arms above the membrane (the lock), a stem inside the cell
  RECEPT.forEach(x => {
    d.R(x - 6, MEM - 12, 3, 14, C.lgrey); d.R(x + 4, MEM - 12, 3, 14, C.lgrey); d.R(x - 6, MEM - 1, 13, 4, C.lgrey);
    d.px(x - 5, MEM - 12, C.white); d.px(x + 5, MEM - 12, C.white); d.R(x - 5, MEM - 11, 1, 9, C.white);
    d.R(x - 2, MEM + 3, 5, 9, C.lgrey); d.R(x - 1, MEM + 3, 1, 8, C.white); d.R(x - 3, MEM + 11, 7, 2, C.grey);
  });
  // empty slots in the membrane where a door can come up
  DOORS.forEach(x => { d.R(x - 3, MEM + 1, 7, 4, C.plum); });
}
function sugarSpot(d, i) { // stable spots: most in the plasma, some in the tissue fluid
  if (i % 3 === 2) return [10 + d.hash(i, 71) * 300, 68 + d.hash(i, 72) * 12];
  return [8 + d.hash(i, 73) * 304, 16 + d.hash(i, 74) * 32];
}
function doorUp(d, x, t, k) {
  // a green barrel through the membrane, with sugar passing down through it into the cell
  d.R(x - 4, MEM - 3, 9, 11, C.dgreen); d.R(x - 3, MEM - 2, 7, 9, C.green); d.R(x - 1, MEM - 3, 3, 11, C.dgreen);
  d.px(x - 3, MEM - 2, C.white);
  const ph = d.reduce ? 0.55 : ((t * 0.6 + k * 0.37) % 1);
  const y = MEM - 12 + ph * 30;
  if (ph < 0.85) sugar(d, x, y);
  else { d.px(x - 2, MEM + 18, C.yellow); d.px(x + 2, MEM + 17, C.yellow); d.px(x, MEM + 20, C.white); }
}
function bubble(d, x, y, withDoor) {
  d.ring(x, y, 6, C.lgrey); d.ring(x, y, 5, C.grey);
  if (withDoor) { d.R(x - 3, y - 2, 7, 5, C.dgreen); d.R(x - 2, y - 1, 5, 3, C.green); }
}
function caseState(s) {
  if (s.c.id === 'type1') return { blood: 0, dock: [0, 0, 0], up: [0, 0, 0, 0, 0, 0] };
  if (s.sub.later) return { blood: 4, dock: [1, 1, 0], up: [0, 0, 1, 0, 0, 0] };
  return { blood: 10, dock: [1, 1, 1], up: [0, 0, 1, 0, 0, 1] };
}
function drawVessel(d, s, t) {
  const st = caseState(s);
  // red cells rolling through the vessel
  for (let i = 0; i < 9; i++) d.sprite.redCell(((i * 41 + t * 20) % 360) - 20, 22 + ((i * 7) % 3) * 9 + d.wob(i, t, 1, 1.3), 4);
  // sugar left waiting: grows and shrinks with the meter
  const n = Math.min(30, Math.ceil(s.trouble / 3.5));
  for (let i = 0; i < n; i++) { const [x, y] = sugarSpot(d, i); sugar(d, x + d.wob(i, t, 2, 0.9), y + d.wob(i + 4, t, 1.5, 1.1)); }
  // keys in the blood (none when the key is missing)
  for (let i = 0; i < st.blood; i++) { const x = ((i * 37 + t * 14) % 340) - 14, y = 18 + d.hash(i, 81) * 28 + d.wob(i, t, 2, 1.4); keyFlat(d, x, y); }
  // keys in the locks
  RECEPT.forEach((x, i) => { if (st.dock[i]) keyUp(d, x, MEM - 19 + Math.round(d.wob(i, t, 0.6, 3))); });
  // doors: up in the membrane, or down in bubbles inside the cell; plus spare bubbles
  DOORS.forEach((x, i) => { if (st.up[i]) doorUp(d, x, t, i); else bubble(d, x, MEM + 26 + (i % 2) * 12 + d.wob(i, t, 0.8, 1.1), true); });
  [[70, 150], [160, 140], [250, 152]].forEach(([x, y], i) => bubble(d, x, y + d.wob(i + 9, t, 0.8, 1.2), i !== 1));
  // the scouts wait on the outer side of the vessel wall; sent, they climb into the vessel and back
  const crewT = d.since('crew');
  for (let i = 0; i < Math.min(12, s.crew); i++) {
    const hx = 46 + (i * 23) % 260, hy = 63;
    let x = hx, y = hy;
    if (crewT < 2.4) { const [gx, gy] = sugarSpot(d, i * 3); const k = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (gx - hx) * k; y = hy + (gy - 6 - hy) * k; }
    scout(d, x, y + d.wob(i, t, 0.7, 3));
  }
  scout(d, 16, 63 + d.wob(0, t, 0.6, 2), { captain: true, happy: s.outcome === 'cleared' || s.called });
  // a yellow ring shows where the last clue was found
  const lk = d.since('look');
  if (lk < 1.6 && s.clueI > 0) {
    const tg = s.c.lookAt[Math.min(s.clueI, s.c.lookAt.length) - 1];
    d.ring(tg[0], tg[1], 11 + Math.floor(lk * 6) % 5, C.yellow);
  }
}
const vesselLabels = (s) => [
  { x: 316, y: 5, text: 'small blood vessel', align: 'r' },
  { x: 250, y: 116, text: 'receptor: the lock' },
  s.c && s.c.id === 'type1' ? { x: 116, y: 116, text: 'sugar doors stay inside' } : { x: 128, y: 116, text: 'sugar door (glucose transporter)' },
  { x: 160, y: 162, text: 'spare doors wait in small bubbles' },
  { x: 6, y: 175, text: 'muscle cell', align: 'l' }
];

// ---------------- the trail map: from a meal to a muscle cell ----------------
const ROUTE = [[96, 64], [98, 84], [116, 92], [134, 96], [150, 110], [164, 128], [176, 142]];
function mapBg(d, s) {
  const pt = s.c.patient;
  d.dither(0, 0, d.W, d.H, C.navy, C.black, 0.35);
  for (let i = 0; i < 30; i++) d.px(d.hash(i, 91) * d.W, d.hash(i, 92) * d.H, C.blue);
  // a person, front view, arms out to the side
  d.disc(96, 26, 15, C.skin); d.ellipse(96, 16, 15, 8, pt.hair); d.R(81, 14, 4, 12, pt.hair); d.R(108, 14, 4, 12, pt.hair);
  d.R(90, 23, 2, 2, C.black); d.R(101, 23, 2, 2, C.black); d.R(93, 32, 7, 1, C.plum);
  d.R(91, 40, 11, 6, C.skin);
  d.rrect(68, 44, 57, 78, 8, pt.shirt, C.black);
  d.thick(72, 52, 44, 112, 12, pt.shirt); d.thick(121, 52, 176, 138, 12, pt.shirt); // arms
  d.disc(44, 116, 6, C.skin);
  d.R(74, 122, 20, 50, C.navy); d.R(99, 122, 20, 50, C.navy); d.R(72, 170, 23, 6, C.black); d.R(97, 170, 23, 6, C.black);
  // inside: the gut and the pancreas (schematic)
  d.ellipse(86, 72, 11, 8, C.skin); d.ellipse(86, 72, 9, 6, C.red); d.px(84, 70, C.white);
  for (let k = 0; k < 4; k++) d.thick(78 + (k % 2) * 4, 96 + k * 5, 112 - (k % 2) * 4, 96 + k * 5, 3, C.red);
  d.thick(90, 86, 116, 82, 5, C.amber); d.disc(116, 82, 4, C.amber); d.px(104, 84, C.yellow); d.px(98, 85, C.yellow);
  // a blood vessel running out along the right arm
  d.thick(100, 66, 112, 92, 2, C.red); d.thick(112, 92, 176, 142, 2, C.red);
  // the magnifier: where the case takes place
  d.thick(178, 140, 214, 118, 1, C.lgrey);
  const cx = 256, cy = 92, r = 50;
  d.disc(cx, cy, r + 2, C.black); d.disc(cx, cy, r, C.grey);
  d.disc(cx, cy, r - 2, C.plum);
  for (let y = -r + 2; y <= r - 2; y++) {
    const w = Math.floor(Math.sqrt((r - 2) * (r - 2) - y * y)), Y = cy + y;
    if (Y < cy - 24) d.dither(cx - w, Y, 2 * w + 1, 1, C.plum, C.red, 0.12);
    else if (Y < cy - 20) d.R(cx - w, Y, 2 * w + 1, 1, C.skin);
    else if (Y < cy + 4) d.dither(cx - w, Y, 2 * w + 1, 1, C.navy, C.black, 0.3);
    else if (Y < cy + 8) d.R(cx - w, Y, 2 * w + 1, 1, Y === cy + 4 || Y === cy + 7 ? C.skin : C.olive);
    else for (let x = cx - w; x <= cx + w; x++) d.px(x, Y, Math.floor((x + 3) / 6) % 2 ? C.red : C.brown);
  }
  d.ring(cx, cy, r - 1, C.lgrey);
  for (let k = 0; k < 4; k++) d.sprite.redCell(cx - 30 + k * 18, cy - 34 + (k % 2) * 6, 4);
}
function drawMap(d, s, t) {
  // sugar from the meal travels from the gut into the blood and out to the muscle
  const L = ROUTE.length - 1;
  for (let j = 0; j < 3; j++) {
    const f = d.reduce ? (0.2 + j * 0.3) : ((t * 0.22 + j / 3) % 1);
    const k = f * L, i = Math.min(L - 1, Math.floor(k)), u = k - i;
    sugar(d, ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * u, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * u);
  }
  for (let k = 0; k < 4; k++) sugar(d, 228 + k * 16 + d.wob(k, t, 1.5, 1), 74 + (k % 2) * 6 + d.wob(k + 3, t, 1, 1.2));
  scout(d, 222, 104 + d.wob(0, t, 0.6, 2), { captain: true, happy: true });
}
const mapLabels = () => [
  { x: 58, y: 70, text: 'gut', align: 'r' },
  { x: 126, y: 80, text: 'pancreas', align: 'l' },
  { x: 160, y: 158, text: 'blood carries the sugar', align: 'l' },
  { x: 256, y: 152, text: 'muscle cell, up close' }
];

// ---------------- the doctor's round view: an islet in the pancreas ----------------
const BETA = [[0, 0], [-12, -6], [12, -6], [-12, 8], [12, 8], [0, -14], [0, 14], [-22, 1], [22, 1]];
function isletInset(d, s, t, cx, cy, r) {
  d.dither(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.brown, C.skin, 0.3);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, rr = r - 8; d.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 6, 4, C.skin); d.px(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, C.brown); }
  d.ellipse(cx, cy, 32, 24, C.plum); d.ellipse(cx, cy, 30, 22, C.lgrey);
  const t1 = s.c.id === 'type1', later = !!s.sub.later;
  BETA.forEach(([dx, dy], i) => {
    const x = cx + dx, y = cy + dy;
    if (t1 && i % 3 !== 0) { d.ring(x, y, 5, C.grey); d.px(x, y, C.grey); return; } // destroyed
    const tired = later && i % 2 === 1;
    d.disc(x, y, 5, tired ? C.olive : C.white); d.ring(x, y, 5, C.grey);
    d.disc(x, y, 1, C.navy);
    if (!tired) { d.px(x - 3, y - 1, C.cyan); d.px(x + 2, y + 2, C.cyan); if (!t1) { d.px(x + 3, y - 2, C.cyan); d.px(x - 2, y + 3, C.cyan); } }
  });
  // the islet's small blood vessel along the bottom of the view
  d.R(cx - r, cy + 26, 2 * r + 1, 2, C.red); d.dither(cx - r, cy + 28, 2 * r + 1, 8, C.plum, C.red, 0.15); d.R(cx - r, cy + 36, 2 * r + 1, 2, C.red);
  if (t1) { // immune cells attack the beta cells
    [[-9, 2], [9, -3], [3, 10]].forEach(([dx, dy], i) => d.sprite.whiteCell(cx + dx + d.wob(i, t, 1, 2), cy + dy + d.wob(i + 3, t, 1, 2.2), 6));
  } else { // keys leave the islet in the blood
    const nk = later ? 1 : 4;
    for (let i = 0; i < nk; i++) { const f = d.reduce ? (i + 0.5) / nk : ((t * 0.15 + i / nk) % 1); keyFlat(d, cx - 34 + f * 60, cy + 31); }
  }
}

// ---------------- what both cases share ----------------
function makeCase(o) {
  const P = o.patient.name;
  return {
    id: o.id, order: o.order, group: 'Blood sugar',
    title: P + "'s high blood sugar",
    place: 'Outside a muscle cell',
    patient: o.patient,
    sources: SOURCES,
    meter: { name: 'Sugar jam', start: 30, max: 100, growth: 6, rate: 0.12 },
    crew: { name: 'Scouts', start: 3, power: 2, passive: 1, verb: 'Send the scouts',
      fact: { t: 'Your scouts are game helpers. Nothing like them lives in the body. They hold back the sugar jam while you work out what is wrong.', cls: '' },
      text: 'Your scouts wade into the sugar jam and hold it back for another day.' },
    energy: { name: P + "'s energy", start: 6, max: 8 },
    days: 10,
    restText: P + ' rests for a day. Energy comes back, and one more scout signs on.',
    lookLabel: 'Look closer',
    intro: [
      { scene: 'map', t: [
        { t: o.introLine, src: o.introSrc },
        { t: 'After a meal, food is broken down into sugar (glucose), which travels in the blood.', src: ['CDC', 'N10'], cls: 'fact' },
        { t: 'The rise in blood sugar makes the pancreas release insulin.', src: ['CDC'], cls: 'fact' }] },
      { scene: 'main', t: [
        { t: 'Insulin works like a key in a lock. It attaches to receptors on the surface of cells, mainly muscle and fat cells.', src: ['N10', 'INSR'], cls: 'fact' },
        { t: 'The receptor sends a signal inside the cell. Sugar doors (glucose transporters) move up to the surface and carry sugar in.', src: ['INSR', 'N10', 'N05'], cls: 'fact' },
        { t: 'The cell uses the sugar for energy, and the blood sugar returns to a normal level.', src: ['CDC', 'WHAT'], cls: 'fact' }] },
      { scene: 'main', t: [
        { t: 'You are Captain Pip, leader of a team of scouts. You have followed the sugar to the surface of one of ' + P + "'s muscle cells, and too much of it is waiting outside." },
        { t: 'Look closer, and work out what has gone wrong: is the key missing, or is the lock stiff?' }] }
    ],
    status: o.status,
    clues: o.clues,
    lookAt: o.lookAt,
    doctor: {
      texts: [
        { t: 'The doctor shows you where the keys come from. Insulin is made by beta cells, in clusters called islets in the pancreas.', src: ['T1'] },
        o.doctorLine,
        { t: 'The round view is a drawing to help you see it, not a test.' }
      ],
      inset: isletInset,
      insetLabel: 'drawing: an islet in the pancreas'
    },
    call: {
      label: 'Make the call', q: 'Why is the sugar piling up outside ' + P + "'s muscle cell?",
      options: o.options,
      right: 'Your scouts know what they are up against now. They work three times as hard.',
      power: 3
    },
    events: [
      { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
      { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
      { t: 'A new scout signs on. Scouts +1.', fx: s => { s.crew += 1; } },
      { t: 'A convoy of red cells rolls past in the vessel. They wave. Nothing else happens.' },
      { t: 'Another meal. Food is broken down into sugar, which travels in the blood. Sugar jam +6.', src: ['CDC', 'N10'], fx: s => { s.trouble += 6; } }
    ].concat(o.events || []),
    win: [{ t: 'Your scouts have cleared the sugar jam from this stretch of the trail, and you have found out why it formed.' }, o.winLine],
    lose: [{ t: 'The sugar jam is more than your scouts can hold back. ' + P + ' goes back to the doctor.' }],
    time: [{ t: 'Day ten, and the sugar is still piling up. ' + P + ' goes back to the doctor.' }],
    debrief: o.debrief,
    realLife: 'In real life there are no scouts, and a doctor decides what care is needed. This game only shows how the key and the lock work.',
    init: o.init, dayEnd: o.dayEnd,
    scenes: {
      main: { bg: (d) => vesselBg(d), draw: drawVessel, labels: vesselLabels },
      map: { bg: (d, s) => mapBg(d, s), bgKey: (s) => s.c.id, draw: drawMap, labels: mapLabels }
    }
  };
}

const keyLines = [
  { t: 'After a meal, food is broken down into sugar, which travels in the blood. The rise makes the pancreas release insulin.', src: ['CDC', 'N10'] },
  { t: 'Insulin works like a key in a lock: it attaches to receptors on muscle and fat cells, the receptor sends a signal inside, and sugar doors come up and carry sugar in.', src: ['N10', 'INSR', 'N05'] }
];
const healthyWrong = { label: 'Nothing is wrong: a healthy cell at work', why: 'Not this time. In a healthy body the cell uses the sugar for energy, and the blood sugar returns to a normal level. Here the sugar keeps piling up.', src: ['CDC', 'WHAT'] };
const drawingNote = { t: 'The picture is a simplified drawing. It shows the doors staying inside, or few doors coming up, to make the idea easy to see.', cls: '' };

// ---------------- case 1: type 1, the key is missing ----------------
Trail.addCase(makeCase({
  id: 'type1', order: 30,
  patient: { name: 'Maya', age: 12, hair: C.black, shirt: C.green },
  winLine: { t: "But Maya's body still makes little or no insulin. That part is for her doctor.", src: ['T1'], cls: 'fact' },
  introLine: 'Maya, age twelve, has high blood sugar, and her cells lack energy.', introSrc: ['T1'],
  status: () => [{ t: "Maya's blood sugar is high, and her cells lack energy.", src: ['T1'] }],
  clues: [
    { t: 'After breakfast, food was broken down into sugar, which travels in the blood. Plenty of it has reached the cell, but it is waiting outside.', src: ['CDC', 'N10'] },
    { t: 'The locks are here: receptors on the surface of the cell, where insulin attaches. But every lock is empty. No keys are in the blood.', src: ['N10', 'INSR'] },
    { t: 'It is the key in the lock that makes the receptor send its signal and bring the sugar doors up. With the locks empty, the doors stay down in their bubbles.', src: ['INSR', 'N10'] },
    { t: 'Without insulin, sugar in the blood can\'t get into the cells. The cells lack energy, and the blood sugar goes up.', src: ['T1'] }
  ],
  lookAt: [[150, 30], [160, 88], [104, 124], [128, 124]],
  doctorLine: { t: "In the doctor's drawing of Maya's islet, immune cells are attacking the beta cells, the cells that make insulin.", src: ['T1'] },
  options: [
    { label: 'The key is missing (type 1 diabetes)', correct: true, why: 'Right. In type 1 diabetes the immune system destroys the beta cells that make insulin. The body makes little or no insulin, so sugar in the blood can\'t get into the cells.', src: ['T1'] },
    { label: 'The lock is stiff (type 2 diabetes)', why: 'Not this time. When cells respond poorly to insulin, the pancreas pumps out extra insulin, so the blood would be full of keys. Here there are none.', src: ['CDC', 'INS'] },
    healthyWrong
  ],
  events: [
    { t: 'Without insulin, sugar in the blood can\'t get into the cells, and the cells lack energy. Energy −1.', src: ['T1'], fx: s => { s.energy -= 1; } }
  ],
  debrief: keyLines.concat([
    { t: 'In type 1 diabetes, the immune system destroys the beta cells in the pancreas that make insulin.', src: ['T1'] },
    { t: 'The body makes little or no insulin. Without insulin, sugar in the blood can\'t get into the cells.', src: ['T1'] },
    { t: 'The cells lack energy, and the blood sugar goes up. The key is missing.', src: ['T1'] },
    drawingNote
  ])
}));

// ---------------- case 2: type 2, the lock is stiff ----------------
Trail.addCase(makeCase({
  id: 'type2', order: 31,
  patient: { name: 'Ray', age: 52, hair: C.lgrey, shirt: C.olive },
  winLine: { t: "But Ray's cells still respond poorly to insulin. That part is for his doctor.", src: ['IR'], cls: 'fact' },
  introLine: 'Ray, age fifty-two, has high blood sugar, and not enough sugar reaches his cells.', introSrc: ['T2'],
  status: (s) => [{ t: "Ray's blood sugar is high, and not enough sugar reaches his cells.", src: ['T2'] }]
    .concat(s.sub.later ? [{ t: "Ray's pancreas can't keep up any more.", src: ['CDC'] }] : []),
  init(s) { s.sub.later = false; },
  dayEnd(s, api, out) {
    const c = s.c;
    s.trouble += c.meter.growth + (s.sub.later ? 3 : 0) + s.trouble * c.meter.rate - s.crew * c.crew.passive * s.power;
    if (!s.sub.later && s.day >= 6) {
      s.sub.later = true;
      out.push({ t: "Over time, the pancreas can't keep up. It can't make enough insulin for cells that respond poorly, and the blood sugar keeps rising. Fewer keys arrive, and the sugar jam now grows faster.", src: ['CDC', 'INS', 'IR'], cls: 'bad' });
    }
  },
  clues: [
    { t: 'After breakfast, food was broken down into sugar, which travels in the blood. A lot of it is still waiting outside the cell.', src: ['CDC', 'N10'] },
    { t: 'Keys are everywhere in the blood. The pancreas is pumping out extra insulin to get more sugar into the cells.', src: ['CDC', 'INS'] },
    { t: 'Keys sit in the locks, yet only a few sugar doors come up. The cell does not respond well to insulin.', src: ['IR'] },
    { t: 'Less sugar gets into the cells, so more stays in the blood. While blood sugar stays high, the pancreas keeps releasing more insulin.', src: ['IR', 'CDC'] }
  ],
  lookAt: [[150, 30], [120, 30], [160, 88], [128, 100]],
  doctorLine: { t: "In the doctor's drawing of Ray's islet, the beta cells are hard at work, sending out extra insulin.", src: ['CDC', 'INS', 'T1'] },
  options: [
    { label: 'The key is missing (type 1 diabetes)', why: 'Not this time. The blood is full of keys: the pancreas is pumping out extra insulin to get more sugar into the cells.', src: ['CDC', 'INS'] },
    { label: 'The lock is stiff (type 2 diabetes)', correct: true, why: 'Right. The keys are there, but in type 2 diabetes cells in muscle, fat and the liver don\'t respond well to insulin. This is called insulin resistance.', src: ['IR'] },
    healthyWrong
  ],
  events: [
    { t: 'The pancreas keeps releasing more insulin, but the cell still responds poorly. Few doors come up.', src: ['CDC', 'IR'] }
  ],
  debrief: keyLines.concat([
    { t: 'In type 2 diabetes, cells in muscle, fat and the liver don\'t respond well to insulin. This is called insulin resistance.', src: ['IR'] },
    { t: 'Less sugar gets into the cells, so more stays in the blood.', src: ['IR'] },
    { t: 'The pancreas pumps out extra insulin, and while blood sugar stays high it keeps releasing more.', src: ['CDC', 'INS'] },
    { t: "Over time, the pancreas can't keep up. Too much sugar stays in the blood, not enough reaches the cells, and the blood sugar keeps rising.", src: ['CDC', 'INS', 'IR', 'T2'] },
    { t: 'The keys are there, but the lock is stiff.', src: ['IR'] },
    drawingNote
  ])
}));
})();
