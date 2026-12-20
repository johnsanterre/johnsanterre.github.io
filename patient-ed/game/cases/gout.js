// Case: Ray's big toe (gout: uric acid crystals in a joint, and the joint lining's reaction to them).
// Facts come from ../../gout-crystals/SOURCES.md, with ../../knee-arthritis/SOURCES.md for the wear-of-the-joint side.
(function () {
const C = Trail.C;

const SOURCES = {
  NIAMS: { t: 'Gout: Symptoms, Causes, & Risk Factors', org: 'National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIH)', date: 'last reviewed Dec 2023', url: 'https://www.niams.nih.gov/health-topics/gout' },
  'NIAMS-TX': { t: 'Gout: Diagnosis, Treatment, and Steps to Take', org: 'NIAMS (NIH)', date: 'last reviewed Dec 2023', sec: 'Diagnosis; Medications', url: 'https://www.niams.nih.gov/health-topics/gout/diagnosis-treatment-and-steps-to-take' },
  'ACR-PT': { t: 'Gout (patient fact sheet)', org: 'American College of Rheumatology', date: 'updated Feb 2025', url: 'https://rheumatology.org/patients/gout' },
  'MLP-SFA': { t: 'Synovial Fluid Analysis', org: 'MedlinePlus Medical Tests (NLM, NIH)', date: 'last updated 2024-06-03', url: 'https://medlineplus.gov/lab-tests/synovial-fluid-analysis/' },
  ACR2018: { t: 'July 2018 Author Statement Explaining Different Serum Urate Targets in 2012 ACR Gout Guideline and 2018 ACR Electronic Clinical Quality Measures for Gout', org: 'American College of Rheumatology', date: '2018', sec: 'paragraph 3', url: 'https://assets.contentstack.io/v3/assets/bltee37abb6b278ab2c/blt60946368c6b59bc7/632cab8c13b09f72eb738eca/gout-guideline-author-statement-2018.pdf' },
  ACR2015: { t: '2015 ACR/EULAR Gout Classification Criteria (slide set)', org: 'American College of Rheumatology with EULAR', date: '2015', url: 'https://assets.contentstack.io/v3/assets/bltee37abb6b278ab2c/blt6766cda027b6770d/gout-classification-criteria-slides-2015.pdf' },
  ACR2020: { t: '2020 American College of Rheumatology Guideline for the Management of Gout', org: 'American College of Rheumatology, Arthritis Care & Research 72(6)', date: '2020', sec: 'pp. 746 and 756', url: 'https://assets.contentstack.io/v3/assets/bltee37abb6b278ab2c/blt04d52e3b6ff5112f/632cab5b258fb55f6b2186af/gout-guideline-2020.pdf' },
  'ACR2012-1': { t: '2012 ACR Guidelines for Management of Gout. Part 1', org: 'American College of Rheumatology, Arthritis Care & Research 64(10)', date: '2012', sec: 'p. 1431', url: 'https://assets.contentstack.io/v3/assets/bltee37abb6b278ab2c/blt4b722960c52444dd/632cab8c8966566ecdfbeb99/gout-guideline-part-1-2012.pdf' },
  'ACR2012-2': { t: '2012 ACR Guidelines for Management of Gout. Part 2', org: 'American College of Rheumatology, Arthritis Care & Research 64(10)', date: '2012', sec: 'p. 1448', url: 'https://assets.contentstack.io/v3/assets/bltee37abb6b278ab2c/blt30f8433fad273a97/632cab8c0fc50838c8ba8667/gout-guideline-part-2-2012.pdf' },
  'FDA-FEB': { t: 'Febuxostat tablets, prescribing information (Macleods Pharmaceuticals)', org: 'U.S. FDA label as posted on DailyMed (NLM)', date: 'revised 09/2023', sec: 'sections 5.2 and 12.1', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=77875ed1-049e-421b-a8d5-569b4af4a1b5' },
  NHS: { t: 'Gout', org: 'NHS', date: 'last reviewed 2023-08-24', url: 'https://www.nhs.uk/conditions/gout/' },
  'MLP-OA': { t: 'Osteoarthritis (health topic)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2024-01-08', url: 'https://medlineplus.gov/osteoarthritis.html' },
  'NIAMS-OA': { t: 'Osteoarthritis: Overview, Symptoms, & Causes', org: 'National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIH)', date: 'reviewed Sep 2023', url: 'https://www.niams.nih.gov/health-topics/osteoarthritis' }
};

// ---------------- the big toe joint, cut open lengthwise ----------------
// Foot bone (left) with its round head, the toe bone (right) with its cup, cartilage on both,
// joint fluid in the joint and its pouches above and below, the joint lining around it,
// tendons above and below, then the sole.
const JX = 118, JY = 92, HEAD = 40, CUP = 50;      // centre and radii of the foot bone's head and the toe bone's cup
const FX = 150, FY = 92, FRX = 86, FRY = 64;       // the joint fluid's outline (an ellipse)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const halfw = x => x < 200 ? 34 - (x - 150) * 0.24 : 22;
const footBone = (x, y) => Math.hypot(x - JX, y - JY) <= HEAD || (x < JX && Math.abs(y - JY) <= 22);
const toeBone = (x, y) => x >= 150 && Math.hypot(x - JX, y - JY) >= CUP + 3 && Math.abs(y - JY) <= halfw(x);
const ell = (x, y) => Math.hypot((x - FX) / FRX, (y - FY) / FRY);

function jointBg(d, f) {
  const lt = 0.045 + 0.075 * f; // the lining thickens in a flare
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    const r = Math.hypot(x - JX, y - JY), e = ell(x, y);
    let c;
    const fb = footBone(x, y), tb = toeBone(x, y);
    if (fb || tb) {
      const same = fb ? footBone : toeBone;
      const edge = !same(x - 1, y) || !same(x + 1, y) || !same(x, y - 1) || !same(x, y + 1);
      const edge2 = !same(x - 2, y) || !same(x + 2, y) || !same(x, y - 2) || !same(x, y + 2);
      if (edge) c = C.olive; else if (edge2) c = C.lgrey;
      else { const h = d.hash(x * 331 + y, 9); c = h < 0.07 ? C.skin : h < 0.1 ? C.lgrey : (th < 0.12 ? C.lgrey : C.white); }
    } else if (e < 1.02 && r > HEAD && r <= HEAD + 3.2) c = r > HEAD + 2.3 ? C.white : C.cyan;             // cartilage on the head
    else if (e < 1.05 && x >= 150 && r >= CUP && r < CUP + 3 && Math.abs(y - JY) <= halfw(x)) c = r < CUP + 0.9 ? C.white : C.cyan; // cartilage in the cup
    else if (e < 1) c = th < 0.3 ? C.white : C.yellow;                                                      // joint fluid, pale yellow
    else if (e < 1 + lt) c = th < 0.15 + 0.75 * f ? C.red : C.skin;                                          // joint lining
    else if (e < 1 + lt + 0.02) c = f > 0.5 ? C.red : C.lgrey;                                               // the joint's outer wall
    else if (y < 4) c = (x > 70 && x < 240 && th < f * 0.7) ? C.red : C.skin;                                // skin over the joint
    else if (y === 4) c = C.brown;
    else if (y >= 9 && y <= 13) c = (y === 9 || y === 13) ? C.lgrey : ((x + y * 3) % 11 === 0 ? C.lgrey : C.white); // tendon above
    else if (y >= 165 && y <= 169) c = (y === 165 || y === 169) ? C.lgrey : ((x + y * 3) % 11 === 0 ? C.lgrey : C.white); // tendon below
    else if (y >= 170 && y <= 173) c = th < 0.5 ? C.yellow : C.skin;                                         // fat pad of the sole
    else if (y === 174) c = C.brown;
    else if (y > 174) c = C.skin;
    else { const glow = f * Math.max(0, 1 - (e - 1 - lt) / 0.4); c = th < 0.07 + glow * 0.8 ? C.red : C.plum; } // soft tissue, reddening near the lining in a flare
    d.px(x, y, c);
  }
  // the gauge frame: uric acid in the blood, with the limit marked
  d.R(5, 147, 58, 8, C.black); d.R(6, 148, 30, 6, C.blue); d.R(36, 148, 26, 6, C.amber);
  d.R(35, 145, 2, 12, C.yellow); d.text('LIMIT', 22, 157, C.yellow);
}

// Stable spots in the joint fluid, clear of bone and cartilage.
const SPOTS = [];
(function () {
  const d = Trail.draw;
  for (let k = 0; SPOTS.length < 70 && k < 4000; k++) {
    const x = 72 + d.hash(k, 61) * 160, y = 30 + d.hash(k, 62) * 124, r = Math.hypot(x - JX, y - JY);
    if (ell(x, y) > 0.88 || r < HEAD + 7) continue;
    if (x >= 145 && r > CUP - 6 && Math.abs(y - JY) <= halfw(x) + 6) continue;
    if (x < JX && Math.abs(y - JY) <= 28) continue;
    if (SPOTS.some(p => Math.hypot(p[0] - x, p[1] - y) < 9)) continue;
    SPOTS.push([x, y, d.hash(k, 63) * Math.PI, 9 + d.hash(k, 64) * 6]);
  }
})();

function needle(d, x, y, ang, len) {
  const dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
  const nx = Math.round(-Math.sin(ang)), ny = Math.round(Math.cos(ang)); // one pixel across the needle
  d.line(x - dx - nx, y - dy - ny, x + dx - nx, y + dy - ny, C.navy);
  d.line(x - dx + 2 * nx, y - dy + 2 * ny, x + dx + 2 * nx, y + dy + 2 * ny, C.navy);
  d.line(x - dx + nx, y - dy + ny, x + dx + nx, y + dy + ny, C.lgrey);
  d.line(x - dx, y - dy, x + dx, y + dy, C.white);
}
// A helper: a water drop with eyes. o: {captain, happy}
function drop(d, x, y, r, o) {
  o = o || {}; x = Math.round(x); y = Math.round(y);
  d.disc(x, y, r, C.navy); d.poly([[x - r + 1, y - 1], [x, y - r - 5], [x + r - 1, y - 1]], C.navy);
  d.disc(x, y, r - 1, C.blue); d.poly([[x - r + 2, y - 1], [x, y - r - 3], [x + r - 2, y - 1]], C.blue);
  d.px(x - Math.ceil(r / 2), y - 1, C.cyan); d.px(x - Math.ceil(r / 2), y - 2, C.cyan);
  const eh = r >= 6 ? 2 : 1;
  d.R(x, y, 1, eh, C.black); d.R(x + 2, y, 1, eh, C.black);
  if (o.happy && r >= 6) { d.px(x, y + 3, C.white); d.px(x + 1, y + 4, C.white); d.px(x + 2, y + 3, C.white); }
  if (o.captain) { d.R(x - 3, y - r - 3, 7, 3, C.red); d.R(x - 4, y - r - 1, 9, 1, C.red); d.px(x + 2, y - r - 2, C.yellow); }
}

const CAPTAIN = [100, 44];
function crewHome(i) { const row = Math.floor(i / 9), k = i % 9; return [106 + k * 11 + row * 5, 147 - row * 10]; }

function drawJoint(d, s, t) {
  // dissolved uric acid, drawn as dots
  for (let i = 0; i < 14; i++) { const p = SPOTS[69 - i]; if (!p) break; const x = p[0] + d.wob(i, t, 2, 0.8), y = p[1] + 3 + d.wob(i + 4, t, 2, 0.7); d.R(x, y, 2, 2, C.amber); d.R(x + 1, y + 1, 1, 1, C.brown); }
  // the crystals: needles, fewer as the meter falls, shorter once the level is below the limit
  const n = Math.min(36, Math.ceil(s.trouble / 2.6));
  const shrink = s.sub.med ? 0.7 : 1;
  for (let i = 0; i < n; i++) {
    const p = SPOTS[i % SPOTS.length];
    needle(d, p[0], p[1], p[2], p[3] * shrink);
  }
  // the crew
  const crewT = d.since('crew');
  const shown = Math.min(s.crew, 18);
  for (let i = 0; i < shown; i++) {
    const [hx, hy] = crewHome(i);
    let x = hx, y = hy;
    if (crewT < 2.4 && n > 0) { const p = SPOTS[i % n]; const k = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (p[0] - hx) * k; y = hy + (p[1] + 6 - hy) * k; }
    drop(d, x + d.wob(i, t, 1, 2), y + d.wob(i + 7, t, 1, 2.3), 4);
  }
  drop(d, CAPTAIN[0] + d.wob(0, t, 1.5, 1.6), CAPTAIN[1] + d.wob(1, t, 1.5, 2), 7, { captain: true, happy: s.outcome === 'cleared' || s.called });
  // the scouts' look
  if (d.since('look') < 1.6) { const p = SPOTS[Math.min(n, 3)] || SPOTS[0]; d.ring(p[0], p[1], 8 + Math.floor(d.since('look') * 6) % 4, C.plum); }
  // the gauge marker: above the limit, or below it once a urate-lowering medicine is in play
  const mx = s.sub.med ? 20 : 50;
  d.poly([[mx - 3, 142], [mx + 3, 142], [mx, 146]], C.white); d.R(mx, 148, 1, 6, C.white);
}
const jointLabels = () => [
  { x: 4, y: 92, text: 'foot bone', align: 'l' },
  { x: 316, y: 92, text: 'toe bone', align: 'r' },
  { x: 238, y: 30, text: 'joint lining' },
  { x: 226, y: 150, text: 'joint fluid' },
  { x: 4, y: 134, text: 'uric acid in the blood', align: 'l' }
];

// ---------------- the foot at night, from the inner side ----------------
const FOOT = [[84, 66], [116, 70], [132, 88], [170, 101], [214, 113], [250, 120], [278, 124], [291, 129], [294, 137], [287, 145], [250, 148], [222, 147], [200, 142], [170, 140], [140, 145], [110, 150], [88, 148], [84, 130]];
const MTP = [232, 130];
function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function footBg(d) {
  d.dither(0, 0, d.W, 150, C.navy, C.black, 0.45);
  // window with the moon
  d.R(20, 12, 54, 44, C.grey); d.R(22, 14, 50, 40, C.black); d.R(46, 14, 2, 40, C.grey); d.R(22, 33, 50, 2, C.grey);
  d.disc(60, 24, 6, C.yellow); d.disc(63, 22, 5, C.black);
  for (let i = 0; i < 6; i++) d.px(25 + d.hash(i, 71) * 18, 17 + d.hash(i, 72) * 14, C.white);
  // the bed
  d.R(0, 148, d.W, 32, C.lgrey); d.dither(0, 160, d.W, 20, C.lgrey, C.grey, 0.35); d.R(0, 148, d.W, 1, C.white);
  // the foot, painted pixel by pixel so the joint can glow
  for (let y = 60; y < 152; y++) for (let x = 80; x < 300; x++) {
    const dj = Math.hypot(x - MTP[0], y - MTP[1]);
    const inside = inPoly(x, y, FOOT) || (dj < 9 && y > 118);
    if (!inside) continue;
    const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
    const edge = !(inPoly(x - 1, y, FOOT) || Math.hypot(x - 1 - MTP[0], y - MTP[1]) < 9 && y > 118) || !(inPoly(x, y - 1, FOOT) || Math.hypot(x - MTP[0], y - 1 - MTP[1]) < 9 && y - 1 > 118) || !(inPoly(x + 1, y, FOOT) || Math.hypot(x + 1 - MTP[0], y - MTP[1]) < 9 && y > 118);
    let c = th < Math.max(0, (y - 134) / 50) ? C.brown : C.skin;              // shade toward the sole
    if (dj < 20) c = th < 0.95 - dj / 20 ? C.red : c;                         // red and warm over the big toe joint
    if (dj < 8) c = th < 0.3 ? C.amber : C.red;
    if (edge) c = dj < 16 ? C.plum : C.brown;
    d.px(x, y, c);
  }
  d.R(279, 124, 9, 3, C.white); d.R(279, 127, 9, 1, C.lgrey);              // toenail
  d.line(250, 141, 262, 140, C.brown); d.line(266, 140, 276, 138, C.brown); // toe creases
  // the blanket over the leg
  d.poly([[0, 52], [70, 46], [106, 58], [112, 100], [104, 152], [0, 152]], C.blue);
  d.poly([[0, 52], [70, 46], [106, 58], [100, 64], [60, 56], [0, 62]], C.cyan);
  for (let i = 0; i < 4; i++) d.line(20 + i * 22, 70, 30 + i * 24, 150, C.navy);
  d.line(106, 58, 112, 100, C.navy); d.line(112, 100, 104, 152, C.navy);
}
function drawFoot(d, s, t) {
  if (!d.reduce) { const k = (t * 1.2) % 1; d.ring(MTP[0], MTP[1], 10 + Math.round(k * 10), k < 0.5 ? C.red : C.plum); }
  else d.ring(MTP[0], MTP[1], 14, C.red);
  // the crew waits at the joint
  if (s.sub.footStep) drop(d, 214 + d.wob(0, t, 1, 2), 104 + d.wob(1, t, 1, 2), 5, { captain: true });
}
const footLabels = () => [{ x: 232, y: 164, text: 'big toe joint: red, swollen, warm' }, { x: 8, y: 8, text: 'night', align: 'l' }];

// ---------------- the case ----------------
Trail.addCase({
  id: 'gout', order: 50, group: 'Joints',
  title: "Ray's big toe",
  place: 'The big toe joint',
  patient: { name: 'Ray', age: 52, hair: C.lgrey, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'Crystals', start: 30, max: 100, growth: 5, rate: 0.1 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 1, verb: 'Send the helpers',
    fact: { t: 'In the body, the crystals shrink when the uric acid level is below the limit: uric acid moves out of the crystals.', src: ['FDA-FEB', 'ACR2012-2', 'ACR-PT'] },
    text: 'Your helpers swim out among the needles and break them down, one by one.' },
  energy: { name: "Ray's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Ray rests the foot for a day. Energy comes back, and one more helper joins your crew.',
  init(s) { s.sub.flare = 1; },
  status(s) {
    const f = s.sub.flare || 0, out = [];
    if (f > 0.55) out.push({ t: "Ray's big toe joint is painful, swollen, red and warm.", src: ['NIAMS', 'NHS'] });
    else if (f > 0.2) out.push(s.called ? { t: 'The flare is easing. A flare usually gets better in a week or two.', src: ['NIAMS', 'NHS'] } : { t: 'The pain and swelling are easing a little.' });
    else out.push(s.called ? { t: 'The flare has settled, but the crystals are still in the joint. Crystals can be there without any pain.', src: ['ACR2020', 'NIAMS'] } : { t: 'The pain has settled, but something is still in the joint.' });
    if (s.sub.med) out.push({ t: 'The uric acid level in the blood is below the limit now, and the needles are shrinking.', src: ['NIAMS-TX', 'FDA-FEB'] });
    return out;
  },
  intro: [
    { scene: 'foot', enter: (s) => { s.sub.footStep = 0; }, t: [
      { t: "Ray, age 52, wakes in the night. His big toe joint is painful, swollen, red and warm.", src: ['NIAMS', 'NHS'] },
      { t: 'It came on suddenly. Yesterday the toe felt fine.' }] },
    { scene: 'main', enter: (s) => { s.sub.footStep = 1; }, t: [
      { t: "You are Captain Rill. You lead a crew of helpers into Ray's big toe joint. The helpers are game characters, not a part of the body." },
      { t: 'Inside the joint, joint fluid cushions and protects the ends of the bones.', src: ['MLP-SFA'], cls: 'fact' },
      { t: 'In a healthy joint, smooth, slippery cartilage covers the ends of the bones. It pads them and helps them glide.', src: ['MLP-OA'], cls: 'fact' },
      { t: 'Something white and sharp is in the fluid. Find out what is behind the pain, and make the call.' }] }
  ],
  clues: [
    { t: 'The pain came on suddenly, overnight. Joint damage in osteoarthritis usually develops slowly, over years.', src: ['NIAMS-OA'] },
    { t: "The cartilage on the ends of Ray's bones is still smooth. In osteoarthritis the cartilage breaks down and becomes rough.", src: ['MLP-OA'] },
    { t: 'Your scouts search the joint fluid. They find no germs. They find needle-shaped crystals, in and around the joint.', src: ['NIAMS'] },
    { t: 'Above a limit in the blood, uric acid cannot all stay dissolved. It comes out of the joint fluid as needle-shaped crystals.', src: ['ACR2018', 'ACR2012-1', 'NIAMS'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor takes a sample of fluid from the painful joint with a needle, to look for crystals under a special microscope.', src: ['NIAMS-TX', 'ACR-PT', 'MLP-SFA'] },
      { t: 'Joint fluid is usually light yellow and clear. In the drop from Ray\'s toe, the lab sees needle-shaped crystals.', src: ['MLP-SFA', 'NIAMS'] },
      { t: 'Crystals found in the joint fluid are a sign of gout.', src: ['MLP-SFA', 'ACR2015'], cls: 'fact' },
      { t: "The lab's microscope uses polarized light, which gives its own colours. This picture shows only the shapes.", src: ['ACR2015'] },
      { t: 'The doctor can now talk with you about a medicine that lowers uric acid.' }
    ],
    inset(d, s, t, cx, cy, r) {
      d.disc(cx, cy, r, C.yellow); d.dither(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.yellow, C.white, 0.45);
      d.disc(cx - 10, cy - 12, 9, C.white);
      for (let i = 0; i < 9; i++) { const a = d.hash(i, 81) * Math.PI, rr = i === 0 ? 0 : (0.45 + 0.3 * d.hash(i, 82)) * (r - 8), b = i * 0.785 + d.hash(i, 83) * 0.4; needle(d, cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, a, 12 + d.hash(i, 84) * 10); }
      for (let i = 0; i < 8; i++) { const b = d.hash(i, 85) * 6.28, rr = d.hash(i, 86) * (r - 6); d.R(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, 2, 2, C.amber); }
    },
    insetLabel: 'joint fluid: needle crystals'
  },
  tools: [{
    id: 'med', label: 'Ask about a medicine that lowers uric acid', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.med = true; s.sub.medDay = s.day; api.anim('med'); api.sfx('event');
      return [
        { t: 'A urate-lowering medicine makes the body produce less uric acid, or helps the kidneys remove more, so the level falls below the limit.', src: ['NIAMS-TX', 'FDA-FEB'] },
        { t: 'Below the limit, uric acid moves out of the crystals, and they shrink.', src: ['FDA-FEB', 'ACR2012-2', 'ACR-PT', 'ACR2020'], cls: 'good' },
        { t: 'While the crystals change, flares are more common at first.', src: ['FDA-FEB', 'ACR2012-2'], cls: 'fact' },
        { t: 'Whether Ray takes one is up to Ray and the doctor.' }
      ];
    }
  }],
  dayEnd(s, api, out) {
    const growth = s.sub.med ? -2 : 5, rate = s.sub.med ? 0 : 0.1;
    s.trouble += growth + s.trouble * rate - s.crew * s.power;
    s.sub.flare = (s.sub.flare || 0) * 0.8;
    if (s.sub.med && !s.sub.reflare && s.day > s.sub.medDay) {
      s.sub.reflare = true; s.sub.flare = Math.max(s.sub.flare, 0.8); s.energy -= 1;
      out.push({ t: "While the crystals change, flares are more common at first. Ray's toe flares up again tonight. Energy −1.", src: ['FDA-FEB', 'ACR2012-2'], cls: 'ev' });
    }
  },
  call: {
    label: 'Name the trouble', q: "What is behind the pain in Ray's big toe joint?",
    options: [
      { label: 'Germs (an infection)', why: 'Not this time. Your scouts searched the joint fluid and found no germs, only needle-shaped crystals.', src: ['NIAMS'] },
      { label: 'Uric acid crystals (gout)', correct: true, why: 'Right. Needle-shaped crystals sit in and around the joint, and crystals found in the joint fluid are a sign of gout.', src: ['NIAMS', 'MLP-SFA', 'ACR2015'] },
      { label: 'Wear of the joint (osteoarthritis)', why: "Not this time. In osteoarthritis the cartilage breaks down and becomes rough, usually slowly, over years. Ray's cartilage is smooth, and the pain came on overnight.", src: ['MLP-OA', 'NIAMS-OA'] }
    ],
    right: 'Your helpers know what they are working on now. They work twice as hard.'
  },
  events: [
    { t: 'Ray stays up late. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Ray takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A new helper signs on. Helpers +1.', fx: s => { s.crew += 1; } },
    { t: 'Purines in the body\'s tissues and in food break down and become uric acid. With the level above the limit, more comes out as crystals. Crystals +5.', src: ['NIAMS', 'ACR2018', 'ACR2012-1'], when: s => !s.sub.med, fx: s => { s.trouble += 5; } },
    { t: "Some uric acid leaves Ray's body in urine, as it normally does.", src: ['NIAMS'] },
    { t: "In the night, Ray's toe flares up again. Gout flares often start suddenly at night. Energy −1.", src: ['NIAMS'], when: s => s.called && (s.sub.flare || 0) < 0.45, fx: s => { s.sub.flare = 0.8; s.energy -= 1; } },
    { t: 'Ray\'s cat sleeps on the blanket, well away from the sore toe. Nothing else happens.' }
  ],
  win: [{ t: "Your scouts can no longer find needles in the fluid of Ray's toe joint. Your helpers head home." }],
  lose: [{ t: 'The crystals are piling up faster than your helpers can keep up. Ray goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the crystals are still in the joint. Ray goes back to the doctor.' }],
  debrief: [
    { t: "Uric acid comes from purines, found in the body's own tissues and in many foods. When purines break down, they become uric acid. It normally leaves the body in urine.", src: ['NIAMS'] },
    { t: 'Below a limit of about 6.8 mg/dL in the blood, uric acid stays dissolved, in the blood and in the joint fluid.', src: ['ACR2018', 'ACR2012-1', 'MLP-SFA'] },
    { t: 'When the body makes too much uric acid, or removes too little, the level rises above the limit. Not all of it can stay dissolved, and it comes out as needle-shaped crystals, in and around the joint.', src: ['NIAMS', 'ACR2018', 'ACR2012-1'] },
    { t: 'This can happen without any pain. Many people with a high level never get gout.', src: ['ACR2020', 'NIAMS'] },
    { t: 'The crystals set off inflammation of the joint lining. The joint becomes painful, swollen, red and warm, often suddenly at night.', src: ['NIAMS', 'ACR2012-2', 'NHS'] },
    { t: 'Many people have their first flare in a big toe. A flare usually gets better in a week or two.', src: ['NIAMS', 'ACR2015', 'NHS'] },
    { t: 'Crystals found in the joint fluid are a sign of gout. In osteoarthritis, by contrast, the cartilage breaks down and becomes rough, usually over years.', src: ['MLP-SFA', 'ACR2015', 'MLP-OA', 'NIAMS-OA'] },
    { t: 'Below the limit, uric acid moves out of the crystals, and they shrink. Kept below the limit, flares come less often.', src: ['FDA-FEB', 'ACR2012-2', 'ACR2020'] }
  ],
  realLife: 'In real life, a doctor decides what is needed. This game only shows how the body works, and the helpers are game characters, not a part of the body.',
  scenes: {
    main: { bg: (d, s) => jointBg(d, Math.min(4, Math.round(((s && s.sub.flare) || 0) * 4)) / 4), bgKey: s => 'f' + Math.min(4, Math.round(((s && s.sub.flare) || 0) * 4)), draw: drawJoint, labels: jointLabels },
    foot: { bg: (d) => footBg(d), draw: drawFoot, labels: footLabels }
  }
});
})();
