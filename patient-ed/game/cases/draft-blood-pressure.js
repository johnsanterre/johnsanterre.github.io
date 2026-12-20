// Draft case (text first, no pictures yet): Nadia's quiet pressure (high blood pressure and the artery wall).
// Facts come only from ../../blood-pressure-artery/SOURCES.md (keys S1 to S8 are that file's sources 1 to 8).
(function () {
const C = Trail.C;

const SOURCES = {
  S1: { t: 'High Blood Pressure: What Is High Blood Pressure?', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'updated 2024-04-25', sec: 'definition; systolic and diastolic; Blood pressure levels', url: 'https://www.nhlbi.nih.gov/health/high-blood-pressure' },
  S2: { t: 'New High Blood Pressure Guideline Emphasizes Prevention, Early Treatment to Reduce CVD Risk (press release for the 2025 AHA/ACC and partners guideline; Jones DW et al., Hypertension 2025;82(10):e212-e316)', org: 'American College of Cardiology with the American Heart Association', date: '2025-08-14', sec: 'BP categories', url: 'https://www.acc.org/About-ACC/Press-Releases/2025/08/13/20/03/New-high-blood-pressure-guideline-emphasizes-prevention-early-treatment-to-reduce-cvd-risk' },
  S3: { t: 'Health Threats from High Blood Pressure', org: 'American Heart Association', date: 'reviewed 2025-08-14', sec: 'arteries; heart; list of threats', url: 'https://www.heart.org/en/health-topics/high-blood-pressure/health-threats-from-high-blood-pressure' },
  S4: { t: 'How High Blood Pressure Can Lead to Heart Failure', org: 'American Heart Association', date: 'reviewed 2024-05-09', url: 'https://www.heart.org/en/health-topics/high-blood-pressure/health-threats-from-high-blood-pressure/how-high-blood-pressure-can-lead-to-heart-failure' },
  S5: { t: 'What is High Blood Pressure?', org: 'American Heart Association', date: 'reviewed 2025-08-14', sec: 'the two forces; damage to the walls', url: 'https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/what-is-high-blood-pressure' },
  S6: { t: 'About High Blood Pressure', org: 'Centers for Disease Control and Prevention', date: 'updated 2026-10-13', url: 'https://www.cdc.gov/high-blood-pressure/about/index.html' },
  S7: { t: 'Hypertension', org: 'MedlinePlus Genetics, National Library of Medicine (NIH)', date: 'updated 2019-01-01', sec: 'Description', url: 'https://medlineplus.gov/genetics/condition/hypertension' },
  S8: { t: 'Classification & Structure of Blood Vessels', org: 'SEER Training Modules, National Cancer Institute (NIH)', date: 'undated', sec: 'Structure of blood vessels (artery wall)', url: 'https://training.seer.cancer.gov/anatomy/cardiovascular/blood/classification.html' }
};

Trail.addCase({
  id: 'blood-pressure', order: 271, group: 'Drafts', draft: true,
  title: "Nadia's quiet pressure",
  place: 'The artery wall',
  patient: { name: 'Nadia', age: 58, hair: C.black, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Wall strain', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 1, verb: 'Send the helpers',
    fact: { t: 'Blood pressure is the push of blood on the artery wall.', src: ['S1', 'S6'] },
    text: 'Your helpers brace the artery wall against the push. Remember, they are game characters, not part of the body.' },
  energy: { name: "Nadia's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Nadia rests for a day. Energy comes back, and one more helper joins your crew.',
  status: () => [
    { t: 'Nadia feels fine.' },
    { t: 'High blood pressure usually has no signs or symptoms, so many people do not know they have it.', src: ['S6', 'S7'] }
  ],
  intro: [
    { t: [
      { t: 'Nadia, age 58, feels fine. At a check-up, she is told her blood pressure is high.' },
      { t: 'Blood pressure is the push of blood on the artery wall.', src: ['S1', 'S6'], cls: 'fact' },
      { t: 'It rises as the heart pumps blood out (the top number) and falls between beats, as the heart fills (the bottom number).', src: ['S1', 'S5', 'S6'], cls: 'fact' }] },
    { t: [
      { t: "This is a close-up of the wall of one of Nadia's arteries, cut across." },
      { t: 'The wall has three layers: a thin inner lining, a thick middle layer that is mostly muscle, and an outer layer that attaches the artery to the tissue around it.', src: ['S8'], cls: 'fact' },
      { t: 'You lead a crew of helpers. They are game characters, not part of the body. Find out what the pressure has done to the wall, keep the strain down, and make the call.' }] }
  ],
  clues: [
    { t: 'With each beat, the blood pushes on the wall harder than normal.', src: ['S1', 'S5'] },
    { t: 'The middle layer, mostly smooth muscle, is thicker. The wall is harder and less flexible, and the opening for blood is narrower.', src: ['S7', 'S4', 'S8'] },
    { t: 'There are tiny tears in the wall. Pressure that stays high for too long can make them.', src: ['S3', 'S5'] },
    { t: 'Cholesterol and fats have built up at a damaged spot as plaque, which narrows the artery more.', src: ['S3', 'S5'] }
  ],
  doctor: {
    texts: [
      { t: "The doctor checks Nadia's blood pressure. It has two numbers: the top number, as the heart pumps blood out, and the bottom number, between beats as the heart fills.", src: ['S1', 'S5', 'S6'] },
      { t: 'Normal is below 120/80. High blood pressure starts when the top number is 130 or more, or the bottom number is 80 or more.', src: ['S1', 'S2'] },
      { t: 'The heart and the arteries have to work harder than normal to move the blood.', src: ['S7'] }
    ],
    insetLabel: 'a blood pressure check'
  },
  call: {
    label: 'Name the trouble', q: "What is happening in Nadia's artery wall?",
    options: [
      { label: 'High blood pressure for years', correct: true, why: 'Right. The extra work has thickened the muscle in the wall and made it harder, and pressure that stayed high too long made tiny tears where plaque built up.', src: ['S7', 'S3', 'S5'] },
      { label: 'Normal blood pressure', why: 'Not this time. At normal pressure the blood does not push on the wall harder than normal, and your scouts found that it does.', src: ['S1', 'S5'] },
      { label: 'High blood pressure that has only just started', why: 'Not quite. When the pressure is first high, the wall has not changed yet. Your scouts found a thicker, harder wall with tears, which comes with time.', src: ['S1', 'S5', 'S7'] }
    ],
    right: 'Your helpers know what the wall has been through now. They work twice as hard.'
  },
  events: [
    { t: 'Nadia has a busy week. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A quiet weekend. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A new helper arrives. Helpers +1.', fx: s => { s.crew += 1; } },
    { t: 'The heart and the arteries have to work harder than normal to move the blood. Wall strain +5.', src: ['S7'], fx: s => { s.trouble += 5; } },
    { t: 'Nadia still feels fine. High blood pressure usually has no signs or symptoms.', src: ['S6', 'S7'] },
    { t: 'The heart muscle has thickened too, and the heart is bigger. It still pumps, but less well.', src: ['S4', 'S3', 'S7'] }
  ],
  win: [{ t: "The strain on Nadia's artery wall is down for now. Your helpers head home." }],
  lose: [
    { t: 'The strain is more than your helpers can hold. Nadia goes back to the doctor.' },
    { t: 'Over the years, high blood pressure raises the risk of heart attack, stroke, heart failure and kidney disease.', src: ['S6', 'S3'] }
  ],
  time: [{ t: 'Day ten, and the strain on the wall is still there. Nadia goes back to the doctor.' }],
  debrief: [
    { t: 'Blood pressure is the push of blood on the artery wall. It rises as the heart pumps blood out and falls between beats, as the heart fills.', src: ['S1', 'S5', 'S6'] },
    { t: 'Normal is below 120/80. High blood pressure starts when the top number is 130 or more, or the bottom number is 80 or more.', src: ['S1', 'S2'] },
    { t: 'At first the wall has not changed, but the blood pushes on it harder than normal with each beat. The heart and the arteries have to work harder than normal.', src: ['S1', 'S5', 'S7'] },
    { t: 'Over time the extra work thickens the muscle in the artery wall. The wall gets harder and less flexible, and the opening for blood gets narrower.', src: ['S7', 'S4'] },
    { t: 'Pressure that stays high for too long can make tiny tears in the wall. Cholesterol and fats can build up at these damaged spots as plaque, which narrows the artery more.', src: ['S3', 'S5'] },
    { t: 'The heart muscle thickens too, and the heart gets bigger. It still pumps, but less well.', src: ['S4', 'S3', 'S7'] },
    { t: 'Over the years this raises the risk of heart attack, stroke, heart failure and kidney disease.', src: ['S6', 'S3'] },
    { t: 'High blood pressure usually has no signs or symptoms, so many people do not know they have it.', src: ['S6', 'S7'] }
  ],
  realLife: "In real life, a doctor decides what is needed. Nadia's helpers are game characters; this case only shows what high blood pressure does to the artery wall."
});
})();
