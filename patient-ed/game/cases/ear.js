// Cases: Kit's earache (bacteria) and The stubborn earache (resistant bacteria).
// Facts come from ../../child-ear-infection/SOURCES.md, ../../antibiotics-viruses/SOURCES.md and ../../cbc/SOURCES.md.
(function () {
const C = Trail.C;

const SOURCES = {
  NIDCD: { t: 'Ear Infections in Children', org: 'National Institute on Deafness and Other Communication Disorders (NIH)', date: 'updated 2022-03-16', url: 'https://www.nidcd.nih.gov/health/ear-infections-children' },
  NIH: { t: 'Ear Infection (Otitis Media)', org: 'National Institutes of Health, health.nih.gov', date: 'read 2026-12-19', url: 'https://health.nih.gov/health-topics-a-z/ear-infection' },
  MLP: { t: 'Ear Infections', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2025-12-04', url: 'https://medlineplus.gov/earinfections.html' },
  S1: { t: 'Bacterial Infections', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2024-09-27', url: 'https://medlineplus.gov/bacterialinfections.html' },
  S2: { t: 'Newly Identified Cell Wall Construction Workers: A Novel Antibiotic Target?', org: 'National Institute of General Medical Sciences (NIH), Biomedical Beat', date: '2016-10-12', url: 'https://nigms.nih.gov/biobeat/2016/10/newly-identified-cell-wall-construction-workers-a-novel-antibiotic-target' },
  S3: { t: 'What Is Antibiotic Resistance?', org: 'National Institute of General Medical Sciences (NIH), Biomedical Beat', date: '2023-11-22', url: 'https://nigms.nih.gov/biobeat/2023/11/what-is-antibiotic-resistance' },
  S4: { t: 'Amoxicillin Capsules, USP 500 mg, prescribing information', org: 'U.S. FDA label as posted on DailyMed (NLM)', date: 'revised 2/2016', url: 'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=2b59175e-42f0-0ebc-e054-00144ff8d46c&type=display' },
  S5: { t: 'Viral Infections', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2023-11-08', url: 'https://medlineplus.gov/viralinfections.html' },
  S9: { t: 'Antibiotic Resistance', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2024-09-27', url: 'https://medlineplus.gov/antibioticresistance.html' },
  S10: { t: 'About Antimicrobial Resistance', org: 'Centers for Disease Control and Prevention', date: 'reviewed 2026-10-25', url: 'https://www.cdc.gov/antimicrobial-resistance/about/index.html' },
  SEER: { t: 'Introduction to Blood (SEER Training Modules)', org: 'National Cancer Institute (NIH)', date: 'updated 2025-12-02', url: 'https://training.seer.cancer.gov/hematopoietic1/intro-to-blood.html' },
  DIFF: { t: 'Blood Differential', org: 'MedlinePlus Medical Tests (NLM, NIH)', date: 'updated 2024-10-09', url: 'https://medlineplus.gov/lab-tests/blood-differential/' }
};

// ---- the middle ear, cut open: eardrum on the left, ear bones at the top, fluid below, tube at the lower right ----
function drumX(y, b) { return 36 + b * Math.sin(Math.PI * (y - 12) / 156); }
function earBg(d) {
  const b = 7;
  d.dither(0, 0, d.W, d.H, C.black, C.plum, 0.12);
  d.dither(0, 0, 34, d.H, C.brown, C.plum, 0.35); // ear canal side
  d.dither(38, 10, 282, 158, C.navy, C.black, 0.25);
  d.ellipse(250, 46, 90, 52, C.olive); d.ellipse(250, 46, 88, 50, C.grey);
  for (let y = 0; y < 96; y++) for (let x = 162; x < 320; x++) { const dx = (x - 250) / 88, dy = (y - 46) / 50; if (dx * dx + dy * dy <= 1 && d.hash(x * 3 + y, 61) < 0.12) d.px(x, y, C.lgrey); }
  for (let a = 0; a < 15; a += 0.04) { const r = 3 + a * 1.9; d.disc(262 + Math.cos(a) * r, 44 + Math.sin(a) * r * 0.8, 1, C.skin); } // cochlea, snail-shaped
  d.R(38, 8, 282, 3, C.skin); d.R(38, 166, 282, 3, C.skin);
  // fluid that cannot drain, creamy with infection
  for (let y = 100; y < 166; y++) { const x0 = Math.ceil(drumX(y, b)) + 3; d.dither(x0, y, 320 - x0, 1, C.brown, C.amber, 0.42 - (y - 100) / 260); }
  for (let x = 40; x < 320; x += 3) d.px(x, 100 + (x % 6 === 0 ? 1 : 0), C.white);
  // the eardrum, red and bulging
  for (let y = 12; y < 168; y++) { const x = drumX(y, b); d.R(x, y, 3, 1, C.red); if (y % 7 === 0) d.px(x + 1, y, C.amber); }
  // three tiny ear bones
  d.thick(drumX(86, b) + 2, 86, 86, 38, 3, C.white); d.disc(89, 33, 5, C.white); d.ring(89, 33, 5, C.lgrey);
  d.disc(106, 34, 6, C.white); d.ring(106, 34, 6, C.lgrey); d.thick(108, 38, 126, 64, 3, C.white);
  d.thick(128, 64, 160, 58, 2, C.white); d.thick(128, 68, 160, 78, 2, C.white); d.R(158, 56, 3, 24, C.white);
  // the tube to the back of the nose, lower right
  d.thick(262, 150, 330, 196, 16, C.skin); d.thick(266, 152, 330, 192, 8, C.plum); d.thick(270, 156, 300, 176, 4, C.yellow);
  // the lining's capillary along the floor
  d.R(38, 169, 282, 11, C.skin); d.R(38, 172, 282, 5, C.red); d.R(38, 173, 282, 3, C.plum);
}
function spot(d, i) { return [52 + d.hash(i, 31) * 200, 108 + d.hash(i, 32) * 50]; }
function drawEar(d, s, t) {
  for (let i = 0; i < 12; i++) d.sprite.redCell(((i * 27 + t * 22) % 300) + 36, 174, 2);
  const plain = Math.ceil((s.sub.plain === undefined ? s.trouble : s.sub.plain) / 4);
  const changed = Math.ceil((s.sub.changed || 0) / 4);
  const dead = Math.min(14, s.sub.dead || 0);
  for (let i = 0; i < dead; i++) { const [x, y] = spot(d, 60 + i); d.sprite.bacterium(x, y + 4, { dead: true }); }
  for (let i = 0; i < plain; i++) { const [x, y] = spot(d, i); d.sprite.bacterium(x + d.wob(i, t, 2, 1.1), y + d.wob(i + 5, t, 1.5, 1.3)); }
  for (let i = 0; i < changed; i++) { const [x, y] = spot(d, 30 + i); d.sprite.bacterium(x + d.wob(i, t, 2, 1.1), y + d.wob(i + 9, t, 1.5, 1.2), { changed: true }); }
  if (s.sub.ab) for (let i = 0; i < 16; i++) { const y = 166 - ((i * 11 + (d.reduce ? 30 : t * 12)) % 64); d.sprite.molecule(50 + d.hash(i, 41) * 220, y); }
  const crewT = d.since('crew');
  for (let i = 0; i < s.crew; i++) {
    const hx = 60 + (i * 29) % 190, hy = 160;
    let x = hx, y = hy;
    if (crewT < 2.4) { const [gx, gy] = spot(d, i); const k = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (gx - hx) * k; y = hy + (gy - hy) * k; }
    d.sprite.whiteCell(x + d.wob(i, t, 1, 2), y + d.wob(i + 7, t, 1, 2.3), 5, { look: 1 });
  }
  d.sprite.whiteCell(66, 128 + d.wob(0, t, 2, 2), 9, { captain: true, happy: s.outcome === 'cleared' || s.called });
  if (d.since('look') < 1.6) { const [x, y] = spot(d, changed && s.clueI >= 3 ? 30 : 0); d.ring(x + 6, y + 3, 11 + Math.floor(d.since('look') * 6) % 5, C.white); }
}
const earLabels = () => [
  { x: 4, y: 52, text: 'eardrum, red and bulging', align: 'l' }, { x: 108, y: 18, text: 'three tiny ear bones' },
  { x: 316, y: 12, text: 'inner ear: the snail-shaped cochlea', align: 'r' }, { x: 132, y: 92, text: 'middle ear: fluid behind the eardrum' }, { x: 316, y: 148, text: 'tube to the back of the nose', align: 'r' }
];

// ---- the trail map: a child's head from the side ----
const ROUTE = [[196, 150], [190, 118], [178, 104], [150, 96], [122, 90], [106, 86]];
function mapBg(d) {
  d.dither(0, 0, d.W, d.H, C.navy, C.black, 0.3);
  for (let i = 0; i < 30; i++) d.px(d.hash(i, 51) * d.W, d.hash(i, 52) * d.H, C.blue);
  d.R(150, 132, 74, 48, C.skin); d.R(150, 132, 2, 48, C.brown); d.R(222, 132, 2, 48, C.brown);
  d.ellipse(160, 80, 98, 70, C.brown); d.ellipse(160, 80, 96, 68, C.skin);
  d.poly([[248, 70], [276, 104], [248, 108]], C.skin); d.line(248, 70, 276, 104, C.brown); d.line(276, 104, 248, 108, C.brown);
  d.ellipse(120, 30, 70, 24, C.brown); // hair
  d.R(222, 66, 10, 2, C.black); d.px(222, 64, C.black); // closed eye
  d.ellipse(82, 86, 9, 15, C.skin); d.ring(82, 86, 9, C.brown); d.ellipse(82, 86, 4, 8, C.brown); // outer ear
  d.thick(246, 100, 196, 106, 8, C.red); d.thick(196, 106, 196, 180, 10, C.red); d.thick(246, 100, 196, 106, 4, C.plum); d.thick(196, 108, 196, 180, 5, C.plum); // nose and throat
  d.thick(106, 86, 182, 104, 5, C.red); d.thick(106, 86, 182, 104, 2, C.plum); // the tube, small and level
  d.disc(104, 86, 7, C.navy); d.dither(98, 88, 14, 6, C.yellow, C.amber, 0.3); d.R(94, 78, 2, 16, C.red); // middle ear with fluid, eardrum
  for (let i = 0; i < ROUTE.length - 1; i++) { const [x0, y0] = ROUTE[i], [x1, y1] = ROUTE[i + 1]; const n = Math.hypot(x1 - x0, y1 - y0) / 6; for (let k = 0; k < n; k++) d.px(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, C.yellow); }
}
function drawMap(d, s, t) {
  const step = s.sub.mapStep || 0;
  let pos = ROUTE[0];
  if (step >= 1) { const f = d.reduce ? 1 : Math.min(1, (t - (s.sub.mapT || 0)) / 4); const L = ROUTE.length - 1, k = f * L, i = Math.min(L - 1, Math.floor(k)), u = k - i; pos = [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * u, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * u]; }
  d.sprite.whiteCell(pos[0], pos[1] + d.wob(0, t, 1, 3), 4, { captain: true });
  if (step >= 1) for (let i = 0; i < 3; i++) d.sprite.bacterium(100 + i * 4 - 6, 86 + (i % 2) * 3 - 2);
}
const mapLabels = (s) => [{ x: 212, y: 160, text: 'back of the nose and throat', align: 'l' }, { x: 150, y: 112, text: 'tube: small and level in a child' }, { x: 60, y: 62, text: 'middle ear', align: 'r' }];

const shared = {
  meter: { name: 'Germs', start: 30, max: 100, growth: 6, rate: 0.13 },
  crew: { name: 'White cells', start: 4, power: 4, passive: 1, verb: 'Send the white cells',
    fact: { t: 'White cells travel in the blood, then move through the wall of the smallest vessels into the tissue, where they fight germs.', src: ['SEER'] },
    text: 'Your crew squeezes out of the capillary and goes after the invaders in the fluid.' },
  energy: { name: 'Energy', start: 6, max: 8 },
  days: 10,
  doctor: {
    texts: [
      { t: 'The doctor looks at the eardrum with an otoscope, a lighted instrument.', src: ['NIDCD'] },
      { t: 'The doctor sees a red, bulging eardrum, a sign of infection.', src: ['NIDCD', 'NIH'] },
      { t: 'With fluid behind it, the eardrum moves less with a puff of air from the otoscope.', src: ['NIDCD'] },
      { t: 'The doctor can now talk with you about an antibiotic.' }
    ],
    inset(d, s, t, cx, cy, r) { d.disc(cx, cy, r, C.brown); d.disc(cx, cy, r - 6, C.red); d.disc(cx + 2, cy + 2, r - 18, C.amber); d.disc(cx + 3, cy + 3, r - 28, C.yellow); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; d.line(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7), cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16), C.plum); } },
    insetLabel: 'otoscope view: red and bulging'
  },
  scenes: {
    main: { bg: (d) => earBg(d), draw: drawEar, labels: earLabels },
    map: { bg: (d) => mapBg(d), draw: drawMap, labels: mapLabels }
  },
  win: [{ t: 'The middle ear is clear of bacteria. Your crew heads back into the capillary.' }],
  lose: [{ t: 'The bacteria are growing faster than your crew can keep up. Back to the doctor.' }],
  time: [{ t: 'Day ten, and the bacteria are still here. Back to the doctor.' }],
  sources: SOURCES
};
const commonEvents = [
  { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
  { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
  { t: 'More white cells arrive in the blood and squeeze out into the tissue. White cells +1.', src: ['SEER'], fx: s => { s.crew += 1; } },
  { t: 'Sound does not pass well through the fluid, so hearing is harder today.', src: ['MLP'] },
  { t: 'The fluid cannot drain down the small, level tube. Germs +6.', src: ['NIDCD'], fx: s => { s.trouble += 6; if (s.sub.plain !== undefined) s.sub.plain += 6; } }
];
const abText = [
  { t: 'The antibiotic is carried in the blood and spreads into most body tissues.', src: ['S4'] },
  { t: "There it blocks the proteins that build the bacterium's wall.", src: ['S2', 'S3', 'S4'] }
];

// ---------------- case 2: Kit's earache ----------------
Trail.addCase(Object.assign({}, shared, {
  id: 'earache', order: 2, group: 'Germs',
  title: "Kit's earache",
  place: 'The middle ear',
  patient: { name: 'Kit', age: 6, hair: C.brown, shirt: C.green },
  restText: 'Kit rests at home for a day. Energy comes back, and one more white cell joins your crew.',
  status: () => ['Kit has an earache, and a fever.'],
  intro: [
    { scene: 'map', enter: (s) => { s.sub.mapStep = 0; }, t: [{ t: 'Kit, age six, had a cold last week. Now Kit has an earache, and a fever.', src: ['NIDCD'] }, { t: 'An ear infection often begins after a cold or a sore throat.', src: ['NIDCD'], cls: 'fact' }] },
    { scene: 'map', enter: (s, api) => { s.sub.mapStep = 1; s.sub.mapT = api.t(); }, t: [{ t: 'A cold can make the tube to the ear swell, or block it with mucus.', src: ['NIDCD'], cls: 'fact' }, { t: "In a child's smaller, more level tube, fluid then may not be able to drain from the middle ear.", src: ['NIDCD', 'NIH'], cls: 'fact' }, { t: 'Your crew follows the trail up the tube.' }] },
    { scene: 'main', t: [{ t: 'You are Captain Nell, a neutrophil, the body\'s main defence against germs.', src: ['DIFF'] }, { t: 'You have reached the middle ear, the air space behind the eardrum. Something is growing in the fluid. Find out what it is, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, each invader is a living thing made of just one cell.', src: ['S1'] },
    { t: 'Each one builds a wall around itself, and it needs that wall to survive.', src: ['S2', 'S3'] },
    { t: "Kit's own cells have a membrane around them, but no wall. These invaders are something else.", src: ['S2'] }
  ],
  tools: [{
    id: 'ab', label: 'Try an antibiotic', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) { s.sub.ab = true; api.anim('ab'); api.sfx('good'); return abText.concat([{ t: "Without a working wall, the bacteria die. Kit's cells have no wall, so the medicine finds nothing to block in them.", src: ['S2'], cls: 'good' }]); },
    daily(s) { const k = Math.min(s.trouble, 16); s.trouble -= k; s.sub.dead = (s.sub.dead || 0) + Math.round(k / 4); return []; }
  }],
  call: {
    label: 'Name the invader', q: "What is growing in the fluid behind Kit's eardrum?",
    options: [
      { label: 'Bacteria', correct: true, why: 'Right. Each invader is a living thing made of one cell, with a wall it needs to survive.', src: ['S1', 'S2'] },
      { label: 'A virus', why: 'Not this time. A virus is not a cell, and your scouts found living cells with walls.', src: ['S5'] },
      { label: 'Bacteria that changed (resistance)', why: 'No sign of that yet. These bacteria have not met an antibiotic, and none of them look different.' }
    ],
    right: 'Your crew knows what it is looking for now. White cells work twice as hard.'
  },
  events: commonEvents,
  debrief: [
    { t: 'An ear infection often begins after a cold. A cold can make the tube to the ear swell or block it with mucus.', src: ['NIDCD'] },
    { t: 'Germs, usually bacteria, move into the middle ear and infect it, and fluid builds up behind the eardrum.', src: ['NIDCD'] },
    { t: 'Through the otoscope the doctor sees a red, bulging eardrum, a sign of infection.', src: ['NIDCD', 'NIH'] },
    { t: "An antibiotic blocks the proteins that build a bacterium's wall. Without a working wall, the bacteria die.", src: ['S2', 'S3', 'S4'] },
    { t: 'After the infection clears, fluid can stay behind the eardrum, often with no symptoms. It usually goes away within three to six weeks.', src: ['NIDCD', 'NIH'] }
  ]
}));

// ---------------- case 3: The stubborn earache ----------------
Trail.addCase(Object.assign({}, shared, {
  id: 'stubborn-earache', order: 3, group: 'Germs',
  title: 'The stubborn earache',
  place: 'The middle ear',
  patient: { name: 'Sam', age: 7, hair: C.black, shirt: C.amber },
  restText: 'Sam rests at home for a day. Energy comes back, and one more white cell joins your crew.',
  init(s) { s.sub.plain = 26; s.sub.changed = 4; s.trouble = 30; },
  status: (s) => ['Sam has an earache, and a fever.'].concat(s.sub.ab && s.sub.changed > 4 ? ['The antibiotic is working on some invaders, but not on the amber ones.'] : []),
  intro: [
    { scene: 'main', t: [{ t: 'Sam, age seven, has an earache, and a fever.', src: ['NIDCD'] }, { t: "Something is growing in the fluid behind Sam's eardrum. A few of the invaders are a different colour from the rest." }] },
    { scene: 'main', t: [{ t: 'You are Captain Nell, a neutrophil, the body\'s main defence against germs.', src: ['DIFF'] }, { t: 'Find out what the invaders are, and keep an eye on the amber ones.' }] }
  ],
  clues: [
    { t: 'Up close, each invader is a living thing made of just one cell, with a wall it needs to survive.', src: ['S1', 'S2', 'S3'] },
    { t: 'Among many bacteria, a few may have changed in their genes. The amber ones are changed.', src: ['S3', 'S9'] },
    { t: 'One amber invader has a pump in its wall. A pump like this pushes an antibiotic back out.', src: ['S3'] }
  ],
  crewHit(s, hit) { const tot = s.sub.plain + s.sub.changed || 1; const a = hit * s.sub.plain / tot, b = hit * s.sub.changed / tot; s.sub.plain = Math.max(0, s.sub.plain - a); s.sub.changed = Math.max(0, s.sub.changed - b); s.trouble = s.sub.plain + s.sub.changed; },
  dayEnd(s, api, out) {
    const passive = s.crew * s.power, tot = s.sub.plain + s.sub.changed || 1;
    if (!s.sub.ab) s.sub.plain += 5 + s.sub.plain * 0.13;
    s.sub.changed += s.sub.ab ? 3 + s.sub.changed * 0.25 : 1 + s.sub.changed * 0.1;
    s.sub.plain = Math.max(0, s.sub.plain - passive * s.sub.plain / tot); s.sub.changed = Math.max(0, s.sub.changed - passive * s.sub.changed / tot);
    s.trouble = s.sub.plain + s.sub.changed;
  },
  tools: [{
    id: 'ab', label: 'Try an antibiotic', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) { s.sub.ab = true; api.anim('ab'); api.sfx('event'); return abText.concat([{ t: 'Watch the amber ones.' }]); },
    daily(s, api, out) {
      const k = Math.min(s.sub.plain, 18); s.sub.plain -= k; s.sub.dead = (s.sub.dead || 0) + Math.round(k / 4); s.trouble = s.sub.plain + s.sub.changed;
      if (!s.sub.toldResist && s.sub.changed > 0) { s.sub.toldResist = true; return [
        { t: 'The bacteria without the change lose their walls and die.', src: ['S2', 'S3'], cls: 'good' },
        { t: 'The changed bacteria survive, multiply and spread. This is antibiotic resistance.', src: ['S9', 'S10'], cls: 'bad' }]; }
      return [];
    }
  }, {
    id: 'tell', label: 'Tell the doctor the medicine is not working on them', hint: '+1 white cell', requires: 'call', once: true, energy: 1,
    use(s) { s.score += 10; s.crew += 1; return [{ t: 'The doctor now knows these bacteria are resistant. It is the bacteria that have changed, not Sam\'s body.', src: ['S9'], cls: 'fact' }, { t: 'The doctor will decide what comes next. Your crew keeps working.' }]; }
  }],
  call: {
    label: 'Name the invader', q: "What is growing in the fluid behind Sam's eardrum?",
    options: [
      { label: 'Bacteria', why: 'Close. They are bacteria, but some of them have changed. Look again at the amber ones.', src: ['S3'] },
      { label: 'Bacteria that changed (resistance)', correct: true, why: 'Right. A few bacteria have changed in their genes, and the changed ones survive an antibiotic, multiply and spread.', src: ['S3', 'S9', 'S10'] },
      { label: 'A virus', why: 'Not this time. A virus is not a cell, and your scouts found living cells with walls.', src: ['S5'] }
    ],
    right: 'Your crew knows to go after the amber ones. White cells work twice as hard.'
  },
  events: commonEvents,
  debrief: [
    { t: 'Among many bacteria, a few may have changed in their genes.', src: ['S3', 'S9'] },
    { t: 'The antibiotic arrives, and the bacteria without the change lose their walls and die.', src: ['S2', 'S3'] },
    { t: 'One such change is a pump in the wall that pushes the antibiotic back out.', src: ['S3'] },
    { t: 'The changed bacteria survive, multiply and spread. This is antibiotic resistance.', src: ['S9', 'S10'] },
    { t: 'It is the bacteria that have changed, not the body.', src: ['S9'] }
  ]
}));
})();
