// Case: Kit's sore throat (a virus). Reference case for GUIDE.md.
// Facts come from ../../antibiotics-viruses/SOURCES.md, ../../cbc/SOURCES.md and ../../child-ear-infection/SOURCES.md.
(function () {
const C = Trail.C;

const SOURCES = {
  S2: { t: 'Newly Identified Cell Wall Construction Workers: A Novel Antibiotic Target?', org: 'National Institute of General Medical Sciences (NIH), Biomedical Beat', date: '2016-10-12', url: 'https://nigms.nih.gov/biobeat/2016/10/newly-identified-cell-wall-construction-workers-a-novel-antibiotic-target' },
  S4: { t: 'Amoxicillin Capsules, USP 500 mg, prescribing information', org: 'U.S. FDA label as posted on DailyMed (NLM)', date: 'revised 2/2016', url: 'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=2b59175e-42f0-0ebc-e054-00144ff8d46c&type=display' },
  S5: { t: 'Viral Infections', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2023-11-08', url: 'https://medlineplus.gov/viralinfections.html' },
  S6: { t: 'What are microbes?', org: 'InformedHealth.org, IQWiG (Germany)', date: 'updated 2025-04-16', url: 'https://www.informedhealth.org/what-are-microbes.html' },
  S1: { t: 'Bacterial Infections', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2024-09-27', url: 'https://medlineplus.gov/bacterialinfections.html' },
  S7: { t: 'Antibiotics', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2023-04-17', url: 'https://medlineplus.gov/antibiotics.html' },
  S8: { t: "Healthy Habits: Antibiotic Do's and Don'ts", org: 'Centers for Disease Control and Prevention', date: 'reviewed 2026-12-16', url: 'https://www.cdc.gov/antibiotic-use/about/index.html' },
  SEER: { t: 'Introduction to Blood (SEER Training Modules)', org: 'National Cancer Institute (NIH)', date: 'updated 2025-12-02', url: 'https://training.seer.cancer.gov/hematopoietic1/intro-to-blood.html' },
  DIFF: { t: 'Blood Differential', org: 'MedlinePlus Medical Tests (NLM, NIH)', date: 'updated 2024-10-09', url: 'https://medlineplus.gov/lab-tests/blood-differential/' },
  NIDCD: { t: 'Ear Infections in Children', org: 'National Institute on Deafness and Other Communication Disorders (NIH)', date: 'updated 2022-03-16', url: 'https://www.nidcd.nih.gov/health/ear-infections-children' },
  TMU: { t: 'Introduction to Health Assessment for the Nursing Professional, ch. 16, Otoscopic Examination', org: 'Lapum and Hughes, Toronto Metropolitan University', date: '2024', url: 'https://pressbooks.library.torontomu.ca/assessmentnursingmain/chapter/otoscopic-examination/' }
};

// The throat lining, seen from the side: fluid above, lining cells, a capillary below.
const CELLS = []; for (let x = -8; x < 330; x += 30) CELLS.push(x);
function throatBg(d) {
  d.vgrad(0, 0, d.W, 30, C.black, C.plum); d.R(0, 30, d.W, 88, C.plum);
  for (let i = 0; i < 70; i++) d.px(d.hash(i, 3) * d.W, 8 + d.hash(i, 4) * 105, d.hash(i, 5) < 0.5 ? C.grey : C.brown);
  CELLS.forEach((x, i) => {
    d.rrect(x + 1, 117, 29, 30, 4, C.skin, C.red);
    d.ellipse(x + 15, 134, 6, 4, C.plum); d.px(x + 13, 133, C.brown); d.px(x + 17, 135, C.brown);
    d.R(x + 4, 119, 22, 1, C.white);
  });
  d.R(0, 147, d.W, 3, C.brown);
  d.R(0, 150, d.W, 2, C.red); d.dither(0, 152, d.W, 18, C.plum, C.black, 0.2); d.R(0, 170, d.W, 2, C.red);
  for (let x = 10; x < d.W; x += 46) d.ellipse(x, 151, 5, 1, C.skin);
  d.dither(0, 172, d.W, 8, C.brown, C.plum, 0.35);
}
// Where the n-th germ sits in the fluid (a stable spot per index).
function spot(d, i) { return [12 + d.hash(i, 11) * 290, 22 + d.hash(i, 12) * 82]; }

function drawThroat(d, s, t) {
  const n = Math.ceil(s.trouble / 4);
  const inFluid = Math.ceil(n / 2), inside = n - inFluid;
  // red cells flowing through the capillary
  for (let i = 0; i < 11; i++) d.sprite.redCell(((i * 31 + t * 26) % 345) - 12, 161 + d.wob(i, t, 1.5), 3);
  // virus copies inside our own cells
  for (let i = 0; i < inside; i++) {
    const x = CELLS[1 + (i % (CELLS.length - 2))] + 15, k = Math.floor(i / (CELLS.length - 2));
    const ox = [-8, 8, -9, 9, 0][k % 5], oy = [-6, -6, 5, 5, -9][k % 5];
    d.disc(x + ox, 134 + oy, 2, C.cyan); d.px(x + ox, 134 + oy, C.plum);
  }
  // free viruses in the fluid
  const crewT = d.since('crew');
  for (let i = 0; i < inFluid; i++) { const [x, y] = spot(d, i); d.sprite.virus(x + d.wob(i, t, 2, 1.2), y + d.wob(i + 3, t, 2, 1.0)); }
  // medicine molecules, if an antibiotic was tried: they drift and find nothing to block
  if (s.sub.ab) for (let i = 0; i < 14; i++) { const y = 150 - ((i * 13 + (d.reduce ? 40 : t * 14)) % 140); d.sprite.molecule(10 + d.hash(i, 21) * 296, y); }
  // the crew
  for (let i = 0; i < s.crew; i++) {
    const hx = 40 + (i * 37) % 260, hy = 108 - (i % 3) * 4;
    let x = hx, y = hy;
    if (crewT < 2.4) { const [gx, gy] = spot(d, i % Math.max(1, inFluid)); const k = crewT < 1.2 ? crewT / 1.2 : (2.4 - crewT) / 1.2; x = hx + (gx - hx) * k; y = hy + (gy - hy) * k; }
    d.sprite.whiteCell(x + d.wob(i, t, 1, 2), y + d.wob(i + 7, t, 1, 2.3), 5, { look: 1 });
  }
  d.sprite.whiteCell(22, 86 + d.wob(0, t, 2, 2), 9, { captain: true, happy: s.outcome === 'cleared' || s.called });
  if (d.since('look') < 1.6) d.ring(spot(d, 0)[0], spot(d, 0)[1], 10 + Math.floor(d.since('look') * 6) % 5, C.yellow);
}

Trail.addCase({
  id: 'cold', order: 1, group: 'Germs',
  title: "Kit's sore throat",
  place: 'The throat lining',
  patient: { name: 'Kit', age: 6, hair: C.brown, shirt: C.green },
  sources: SOURCES,
  meter: { name: 'Germs', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'White cells', start: 4, power: 4, passive: 1, verb: 'Send the white cells',
    fact: { t: 'White cells travel in the blood, then move through the wall of the smallest vessels into the tissue, where they fight germs.', src: ['SEER'] },
    text: 'Your crew squeezes out of the capillary and goes after the invaders in the fluid.' },
  energy: { name: "Kit's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Kit rests at home for a day. Energy comes back, and one more white cell joins your crew.',
  status: () => ['Kit has a cold and a sore throat.'],
  intro: [
    { scene: 'main', t: [{ t: 'Kit, age six, has a cold and a sore throat.' }, { t: "Something has moved into the lining of Kit's throat." }] },
    { scene: 'main', t: [
      { t: 'You are Captain Nell, a neutrophil. Neutrophils are the most common kind of white cell, and they are the body\'s main defence against germs.', src: ['DIFF'], cls: 'fact' },
      { t: 'Your crew waits in the capillary under the lining. Find out what the invader is, keep it in check, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, the invader is not a cell. It is genetic material inside a protein coat.', src: ['S5', 'S6'] },
    { t: "It gets into one of Kit's own cells and uses that cell to make copies of itself.", src: ['S5', 'S6'] },
    { t: 'Germs like this cause the common cold, the flu and other illnesses.', src: ['S5'] }
  ],
  doctor: {
    texts: [
      { t: "The doctor looks into Kit's ear with an otoscope, a lighted instrument.", src: ['NIDCD'] },
      { t: 'The eardrum looks light grey, shiny and see-through, the way a normal one looks.', src: ['TMU'] },
      { t: 'With a puff of air from the otoscope, it moves back and forth easily.', src: ['NIDCD'] },
      { t: "Kit's ear looks healthy, so the trouble stays in the throat. The doctor can now talk with you about an antibiotic." }
    ],
    inset(d, s, t, cx, cy, r) { d.disc(cx, cy, r, C.brown); d.disc(cx, cy, r - 8, C.lgrey); d.disc(cx - 4, cy - 4, r - 20, C.white); d.poly([[cx, cy], [cx + 10, cy + 24], [cx + 3, cy + 26]], C.white); d.thick(cx - 4, cy - 18, cx, cy, 2, C.white); },
    insetLabel: 'otoscope view: a healthy eardrum'
  },
  tools: [{
    id: 'ab', label: 'Try an antibiotic', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.ab = true; s.score -= 25; api.anim('ab'); api.sfx('bad');
      return [
        { t: "The antibiotic reaches Kit's throat in the blood.", src: ['S4'] },
        { t: "But a virus has no wall to block, and Kit's own cell is making the copies, so the copying goes on.", src: ['S5', 'S6'], cls: 'bad' },
        { t: 'Antibiotics do not work on viruses, such as the viruses of the common cold.', src: ['S4', 'S5', 'S7', 'S8'], cls: 'fact' }
      ];
    }
  }],
  call: {
    label: 'Name the invader', q: "What has moved into Kit's throat lining?",
    options: [
      { label: 'A virus', correct: true, why: "Right. It is not a cell. It is genetic material in a protein coat, and it makes copies inside Kit's own cells.", src: ['S5', 'S6'] },
      { label: 'Bacteria', why: 'Not this time. A bacterium is a living thing made of one cell, and your scouts found no cell at all.', src: ['S1'] },
      { label: 'Bacteria that changed (resistance)', why: 'Not this time. There are no bacteria here at all.' }
    ],
    right: 'Your crew knows what it is looking for now. White cells work twice as hard.'
  },
  events: [
    { t: 'Kit stays up late. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Kit takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'More white cells arrive in the blood and squeeze out into the tissue. White cells +1.', src: ['SEER'], fx: s => { s.crew += 1; } },
    { t: "Inside one of Kit's throat cells, the virus keeps making copies of itself. Germs +6.", src: ['S5'], fx: s => { s.trouble += 6; } },
    { t: 'A convoy of red cells rolls past in the capillary. They wave. Nothing else happens.' }
  ],
  win: [{ t: "Kit's throat lining is clear of the invader. Your crew heads back into the capillary." }],
  lose: [{ t: 'The copies are piling up faster than your crew can keep up. Kit goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the invader is still here. Kit goes back to the doctor.' }],
  debrief: [
    { t: 'A virus is not a cell. It is genetic material inside a protein coat.', src: ['S5', 'S6'] },
    { t: 'It gets into one of our own cells and uses that cell to make copies of itself.', src: ['S5', 'S6'] },
    { t: 'Neutrophils are the body\'s main defence when bacteria, viruses or other germs get in.', src: ['DIFF'] },
    { t: 'Antibiotics do not work on viruses, such as the viruses of the common cold.', src: ['S4', 'S5', 'S7', 'S8'] }
  ],
  scenes: {
    main: {
      bg: (d) => throatBg(d), draw: drawThroat,
      labels: () => [{ x: 312, y: 10, text: 'fluid over the throat lining', align: 'r' }, { x: 160, y: 140, text: 'lining cells: a membrane, no wall' }, { x: 8, y: 176, text: 'capillary, the smallest blood vessel', align: 'l' }]
    }
  }
});
})();
