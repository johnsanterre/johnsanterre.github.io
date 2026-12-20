// Draft case (text first, no pictures yet): Nadia's vanishing catchers (PCSK9 and the LDL receptor's round trip).
// Facts come from ../../pcsk9/SOURCES.md only. Notes: ../notes/draft-pcsk9.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'MLG-LDLR': { t: 'LDLR gene', org: 'MedlinePlus Genetics, U.S. National Library of Medicine (NIH)', date: 'last updated 1 January 2020', sec: 'Normal Function', url: 'https://medlineplus.gov/genetics/gene/ldlr/' },
  MLG: { t: 'PCSK9 gene', org: 'MedlinePlus Genetics, U.S. National Library of Medicine (NIH)', date: 'last updated 1 January 2020', sec: 'Normal Function', url: 'https://medlineplus.gov/genetics/gene/pcsk9/' },
  NHLBI: { t: 'Blood Cholesterol: Treatment', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 19 April 2024', sec: 'Medicines', url: 'https://www.nhlbi.nih.gov/health/blood-cholesterol/treatment' },
  REP: { t: 'REPATHA (evolocumab) injection, full prescribing information (FDA-approved labeling)', org: 'Amgen USA Inc.; on DailyMed, U.S. National Library of Medicine', date: 'revised 10/2026', sec: '12.1 Mechanism of Action, 12.2 Pharmacodynamics', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=cd61e902-166d-4aa6-9f3c-a18c1008d07e' },
  PRA: { t: 'PRALUENT (alirocumab) injection, full prescribing information (FDA-approved labeling)', org: 'Sanofi-Aventis U.S. LLC; on DailyMed, U.S. National Library of Medicine', date: 'revised 10/2025', sec: '12.1, 12.2', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=446f6b5c-0dd4-44ff-9bc2-c2b41f2806b4' },
  LEQ: { t: 'LEQVIO (inclisiran) injection, full prescribing information (FDA-approved labeling)', org: 'Novartis Pharmaceuticals Corporation; on DailyMed, U.S. National Library of Medicine', date: 'revised 8/2026', sec: '12.1, 12.2', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6fc0afca-4513-4c35-b594-6544aee29a44' },
  'MLP-INC': { t: 'Inclisiran Injection (Drug Information)', org: 'MedlinePlus, U.S. National Library of Medicine (NIH), AHFS', date: 'last revised 03/15/2026', sec: 'Why is this medication prescribed?', url: 'https://medlineplus.gov/druginfo/meds/a622009.html' }
};

const oneAtATime = [{ t: 'One PCSK9 medicine is already at work in this game. Nothing more changes.' }];
const noCompare = { t: 'The game does not compare the two kinds of medicine.' };

Trail.addCase({
  id: 'pcsk9', order: 201, group: 'Drafts', draft: true,
  title: "Nadia's vanishing catchers",
  place: 'The surface of a liver cell',
  patient: { name: 'Nadia', age: 49, hair: C.brown, shirt: C.dgreen },
  sources: SOURCES,
  meter: { name: 'LDL in the blood', start: 40, max: 100, growth: 6, rate: 0.08 },
  crew: { name: 'LDL receptors', start: 5, power: 4, passive: 1, verb: 'Catch LDL from the blood',
    fact: { t: 'LDL receptors on the liver cell catch LDL from the blood and carry it into the cell, where the LDL is broken down to release cholesterol.', src: ['MLG-LDLR', 'MLG'] },
    text: 'Your catchers grab LDL from the passing blood and pull it in.' },
  energy: { name: "Nadia's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Nadia has a quiet day. Energy comes back, and one new receptor reaches the surface.',
  status: (s) => [{ t: 'Nadia, 49, has a high LDL level.' }]
    .concat(s.sub.med ? [{ t: 'Receptors are no longer vanishing from the surface.' }] : [{ t: 'Every other day, one of your receptors goes into the cell and never comes back.' }]),
  intro: [
    { scene: 'main', t: [
      { t: 'Nadia, age 49, has a high LDL level. Your crew works on the surface of one of her liver cells.' },
      { t: 'LDL particles are the main carriers of cholesterol in the blood.', src: ['MLG'], cls: 'fact' },
      { t: 'LDL receptors sit on the surface of many kinds of cells, and there are many of them in the liver.', src: ['MLG-LDLR'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'Your crew are LDL receptors, the catchers. Something keeps taking them away. Find out what it is, keep the LDL down, and make the call.' }] }
  ],
  clues: [
    { t: 'After a receptor drops off its LDL inside the cell, it is recycled back to the surface to catch more. But some of your receptors never come back.', src: ['MLG-LDLR'] },
    { t: 'The liver also makes a protein called PCSK9. Some of it is in the blood.', src: ['NHLBI', 'REP'] },
    { t: 'PCSK9 attaches to receptors on the surface of liver cells, and the cell breaks those receptors down.', src: ['REP', 'PRA'] },
    { t: 'The number of receptors on liver cells determines how quickly cholesterol is removed from the blood.', src: ['MLG'] }
  ],
  dayEnd(s, api, out) {
    s.trouble += s.c.meter.growth + s.trouble * s.c.meter.rate - s.crew * s.c.crew.passive * s.power;
    s.trouble = Math.max(0, s.trouble);
    if (!s.sub.med && s.crew > 2 && s.day % 2 === 1) {
      s.crew -= 1;
      if (!s.sub.told) { s.sub.told = true; out.push({ t: 'One receptor went into the cell and did not come back. Receptors −1.', cls: 'bad' }); }
    }
  },
  doctor: {
    texts: [
      { t: "The doctor explains a receptor's round trip." },
      { t: 'Each receptor carries its LDL into the cell, where the LDL is broken down to release cholesterol.', src: ['MLG-LDLR'] },
      { t: 'The receptor then goes back to the surface to catch more.', src: ['MLG-LDLR'] },
      { t: 'When PCSK9 has attached to a receptor, the cell breaks that receptor down instead, so fewer receptors come back and more LDL stays in the blood.', src: ['REP', 'PRA', 'MLG'] },
      { t: 'The doctor can now talk with you about PCSK9 medicines.' }
    ],
    insetLabel: "sketch: a receptor's round trip"
  },
  tools: [{
    id: 'antibody', label: 'Try the antibody medicine', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      if (s.sub.med) return oneAtATime;
      s.sub.med = 'antibody'; s.crew += 2; api.sfx('event');
      return [
        { t: 'The antibody medicine (evolocumab, alirocumab) is a protein that latches onto PCSK9 in the blood.', src: ['REP', 'PRA'] },
        { t: 'PCSK9 held this way cannot attach to the receptors.', src: ['REP', 'PRA'] },
        { t: 'Fewer receptors are broken down, so more of them come back to the surface. Receptors +2.', src: ['MLG-LDLR', 'REP', 'PRA'], cls: 'fact' },
        noCompare
      ];
    }
  }, {
    id: 'inclisiran', label: 'Try inclisiran', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      if (s.sub.med) return oneAtATime;
      s.sub.med = 'inclisiran'; s.crew += 2; api.sfx('event');
      return [
        { t: "Inclisiran works inside the liver cell. It breaks down the cell's instructions for making PCSK9 (the mRNA).", src: ['MLG', 'LEQ', 'MLP-INC'] },
        { t: 'With the instructions broken down, less PCSK9 reaches the blood.', src: ['LEQ'] },
        { t: "More receptors are recycled back to the cell's surface. Receptors +2.", src: ['LEQ'], cls: 'fact' },
        noCompare
      ];
    }
  }],
  call: {
    label: 'Name the thief', q: 'What keeps taking the receptors away?',
    options: [
      { label: 'PCSK9, a protein the liver makes', correct: true, why: 'Right. PCSK9 attaches to receptors on the surface, and the cell breaks those receptors down. Fewer come back, so more LDL stays in the blood.', src: ['NHLBI', 'REP', 'PRA', 'MLG'] },
      { label: 'The LDL wears the receptors out', why: 'Not so. After a receptor drops off its LDL, it is recycled back to the surface to pick up more.', src: ['MLG-LDLR'] },
      { label: 'The receptors are on the wrong cells', why: 'Not so. LDL receptors sit on many kinds of cells, and there are many of them in the liver.', src: ['MLG-LDLR'] }
    ],
    right: 'Your crew knows what to dodge now. Receptors work twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'The trouble grows. LDL +6.', fx: s => { s.trouble += 6; } },
    { t: 'The cell makes a new receptor, and it reaches the surface. Receptors +1.', src: ['MLG-LDLR'], fx: s => { s.crew += 1; } },
    { t: 'A convoy of red cells rolls past in the blood. They wave. Nothing else happens.' }
  ],
  win: [{ t: 'More receptors are on the surface, and less LDL is left in the blood. The meter is a game rule, not a test result.' }],
  lose: [{ t: 'The LDL is piling up faster than your crew can catch it. Back to the doctor.' }],
  time: [{ t: 'Day ten, and the LDL is still high. Back to the doctor.' }],
  debrief: [
    { t: 'LDL receptors on the liver cell catch LDL from the blood and carry it into the cell, where the LDL is broken down to release cholesterol.', src: ['MLG-LDLR', 'MLG'] },
    { t: 'The receptor then goes back to the surface to catch more.', src: ['MLG-LDLR'] },
    { t: 'The liver also makes a protein called PCSK9. PCSK9 attaches to receptors on the surface, and the cell breaks those receptors down instead.', src: ['NHLBI', 'REP', 'PRA'] },
    { t: 'Fewer receptors come back, so more LDL stays in the blood.', src: ['MLG', 'REP'] },
    { t: 'The antibody medicine (evolocumab, alirocumab) latches onto PCSK9 in the blood, so PCSK9 cannot attach to the receptors.', src: ['REP', 'PRA'] },
    { t: "Inclisiran works inside the liver cell and breaks down the cell's instructions for making PCSK9, so less PCSK9 reaches the blood.", src: ['LEQ', 'MLG', 'MLP-INC'] },
    { t: 'Either way, more receptors come back to the surface, and less LDL is left in the blood.', src: ['REP', 'PRA', 'LEQ'] }
  ],
  realLife: 'In real life, a doctor decides whether any medicine is needed and which one. This game only shows how the body works. The meters are game rules, not test results.'
});
})();
