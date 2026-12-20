// Draft case (text first, no pictures yet): Marta's narrowing artery (plaque, LDL and how a statin works).
// Facts come from ../../plaque-statins/SOURCES.md and ../../ldl-and-lipids/SOURCES.md only. Notes: ../notes/draft-plaque.md.
(function () {
const C = Trail.C;

const SOURCES = {
  S1: { t: 'LDL: The "Bad" Cholesterol', org: 'MedlinePlus, U.S. National Library of Medicine (NIH)', date: 'last updated 22 March 2024', url: 'https://medlineplus.gov/ldlthebadcholesterol.html' },
  S2: { t: 'Cholesterol (High Cholesterol)', org: 'MedlinePlus, U.S. National Library of Medicine (NIH)', date: 'last updated 18 March 2025', url: 'https://medlineplus.gov/cholesterol.html' },
  S3: { t: 'Statins', org: 'MedlinePlus, U.S. National Library of Medicine (NIH)', date: 'last updated 5 May 2025', sec: 'How do statins lower cholesterol?', url: 'https://medlineplus.gov/statins.html' },
  S5: { t: 'Atherosclerosis: What Is Atherosclerosis?', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 28 October 2024', url: 'https://www.nhlbi.nih.gov/health/atherosclerosis' },
  S6: { t: 'Atherosclerosis: Causes and Risk Factors', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 28 October 2024', sec: 'What causes atherosclerosis?', url: 'https://www.nhlbi.nih.gov/health/atherosclerosis/causes' },
  S7: { t: 'Blood Cholesterol: What Is Blood Cholesterol?', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 17 April 2024', url: 'https://www.nhlbi.nih.gov/health/blood-cholesterol' },
  S8: { t: 'LIPITOR (atorvastatin calcium) tablets, full prescribing information (FDA-approved labeling)', org: 'Viatris Specialty LLC; on DailyMed, U.S. National Library of Medicine', date: 'revised 4/2024', sec: '12.1 Mechanism of Action, 12.2 Pharmacodynamics', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a60cc18b-0631-4cf0-b021-9f52224ece65' },
  LDLR: { t: 'LDLR gene, Normal Function', org: 'MedlinePlus Genetics, U.S. National Library of Medicine (NIH)', date: 'updated 1 January 2020', url: 'https://medlineplus.gov/genetics/gene/ldlr/' }
};

// The plaque only ever grows in this game: no opened source says a statin shrinks it (see notes).
function plaqueWords(s) {
  const p = s.sub.plaque;
  if (p < 35) return { t: 'A small bump has formed in the wall of the artery.' };
  if (p < 60) return { t: 'The bump in the wall has grown. As it builds up, the artery narrows.', src: ['S5', 'S6'] };
  return { t: 'The bump has grown more, and the artery is narrower. Less blood gets through.', src: ['S5', 'S1'] };
}

Trail.addCase({
  id: 'plaque', order: 200, group: 'Drafts', draft: true,
  title: "Marta's narrowing artery",
  place: 'The wall of a heart artery',
  patient: { name: 'Marta', age: 58, hair: C.grey, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'LDL in the blood', start: 40, max: 100, growth: 6, rate: 0.08 },
  crew: { name: 'LDL receptors', start: 3, power: 4, passive: 1, verb: 'Catch LDL at the liver',
    fact: { t: 'Liver cells have catchers on their surface, called LDL receptors. They pull LDL out of the blood.', src: ['S8', 'S3', 'LDLR'] },
    text: 'Your crew of catchers gets to work on the liver cells as the blood flows past.' },
  energy: { name: "Marta's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Marta has a quiet day. Energy comes back, and your crew grows by one.',
  init(s) { s.sub.plaque = 20; },
  status: (s) => [{ t: 'Marta, 58, has a high LDL level.' }, plaqueWords(s)],
  intro: [
    { scene: 'main', t: [
      { t: 'Marta, age 58, has a high LDL level. Your crew is watching the wall of one of the heart\'s own arteries, where something is building up.' },
      { t: 'LDL particles are small and round. They carry cholesterol in the blood.', src: ['S7', 'S1'], cls: 'fact' },
      { t: 'A high LDL level leads to a buildup of cholesterol in the arteries.', src: ['S1', 'S2', 'S7'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'Your crew are LDL receptors, the catchers on liver cells. The number of receptors on liver cells sets how quickly cholesterol is removed from the blood.', src: ['LDLR'], cls: 'fact' },
      { t: 'Find out what is building up in the artery wall, keep the LDL down, and make the call.' }] }
  ],
  clues: [
    { t: 'The buildup started at a spot where the inner layer of the artery wall was damaged.', src: ['S6'] },
    { t: 'Cells came to the damaged spot and sent signals. Cholesterol and cell waste collected there.', src: ['S6'] },
    { t: 'White blood cells came, ate the cholesterol and clumped together.', src: ['S6'] },
    { t: 'Up close, the buildup holds fat, cholesterol, calcium and other things from the blood.', src: ['S5'] }
  ],
  dayEnd(s, api, out) {
    s.trouble += s.c.meter.growth + s.trouble * s.c.meter.rate - s.crew * s.c.crew.passive * s.power;
    s.trouble = Math.max(0, s.trouble);
    s.sub.plaque += Math.max(0, s.trouble) * 0.06 * (s.sub.statin ? 0.5 : 1);
  },
  doctor: {
    texts: [
      { t: 'The doctor explains where the LDL in the blood comes from and where it goes.' },
      { t: 'The liver makes cholesterol. An enzyme (HMG-CoA reductase) sets how fast.', src: ['S1', 'S3', 'S8'] },
      { t: 'The liver is the main place where cholesterol is made and where LDL is cleared from the blood.', src: ['S8'] },
      { t: 'Plaque often starts to form in childhood and gets worse with age.', src: ['S5'] },
      { t: 'The doctor can now talk with you about a statin.' }
    ],
    insetLabel: "sketch: a liver cell's enzyme"
  },
  tools: [{
    id: 'statin', label: 'Try a statin', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.statin = true; s.crew += 2; api.anim('statin'); api.sfx('event');
      return [
        { t: 'The statin blocks the enzyme, so the liver makes less cholesterol.', src: ['S3', 'S8'] },
        { t: 'The liver removes more LDL that is already in the blood.', src: ['S3'] },
        { t: 'It puts out more LDL receptors to catch it. This part was shown in animal studies. Receptors +2.', src: ['S8'], cls: 'fact' },
        { t: 'With less LDL in the blood, a statin can slow the formation of plaque. It does not take away the plaque you found.', src: ['S3'] }
      ];
    },
    daily(s) { s.trouble -= 3; return []; }
  }],
  call: {
    label: 'Name the buildup', q: "What is building up in the wall of Marta's artery?",
    options: [
      { label: 'Plaque', correct: true, why: 'Right. Cholesterol and cell waste collected at a damaged spot, and white blood cells that ate the cholesterol clumped together. This is plaque, in the wall of the artery.', src: ['S6', 'S5'] },
      { label: 'LDL particles stuck in the blood', why: 'Not quite. LDL particles carry cholesterol in the blood. The buildup is in the wall of the artery itself.', src: ['S7', 'S5'] },
      { label: 'Calcium and nothing else', why: 'Calcium is only one part. Plaque is fat, cholesterol, calcium and other things from the blood.', src: ['S5'] }
    ],
    right: 'Now your crew knows what the LDL feeds. Receptors work twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'The liver keeps making cholesterol. LDL +6.', src: ['S1'], fx: s => { s.trouble += 6; } },
    { t: 'Plaque can form in almost any artery in the body, including ones in the heart, brain, arms, legs, pelvis and kidneys.', src: ['S5'] },
    { t: 'A convoy of red cells rolls past in the artery. They wave. Nothing else happens.' }
  ],
  win: [{ t: 'Less LDL is left in the blood. The plaque you found stays in the wall: nothing in this game shrinks it.' }],
  lose: [{ t: 'The LDL in the blood is piling up faster than your crew can catch it. Back to the doctor.' }],
  time: [{ t: 'Day ten, and the LDL is still high. Back to the doctor.' }],
  debrief: [
    { t: 'Plaque buildup starts with damage to the inner layer of an artery wall.', src: ['S6'] },
    { t: 'Cells come to the damaged spot and send signals. Cholesterol and cell waste collect there.', src: ['S6'] },
    { t: 'White blood cells eat the cholesterol and clump together, forming plaque in the wall of the artery.', src: ['S6', 'S5'] },
    { t: 'Plaque is fat, cholesterol, calcium and other things from the blood. As it builds up, the artery narrows and less blood gets through.', src: ['S5', 'S6'] },
    { t: 'A high LDL level leads to more cholesterol building up.', src: ['S1', 'S2', 'S7'] },
    { t: 'The liver makes cholesterol and clears LDL from the blood with its LDL receptors.', src: ['S1', 'S8'] },
    { t: 'A statin blocks the enzyme that sets how fast the liver makes cholesterol, and the liver removes more LDL from the blood. This can slow the formation of plaque.', src: ['S3', 'S8'] }
  ],
  realLife: 'In real life, a doctor decides whether any medicine is needed. This game only shows how the body works. The meters are game rules, not test results.'
});
})();
