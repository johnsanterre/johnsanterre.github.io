// Draft case (text first, no pictures yet): Frank's swollen ankles (heart failure: where the fluid goes).
// Facts come only from ../../heart-failure-fluid/SOURCES.md (keys S1 to S9 are that file's sources 1 to 9).
(function () {
const C = Trail.C;

const SOURCES = {
  S1: { t: 'Heart Failure: Causes and Risk Factors', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2022-03-24', url: 'https://www.nhlbi.nih.gov/health/heart-failure/causes' },
  S2: { t: 'Heart Failure: Symptoms', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2022-03-24', url: 'https://www.nhlbi.nih.gov/health/heart-failure/symptoms' },
  S3: { t: 'Heart Failure: Diagnosis', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2022-03-24', url: 'https://www.nhlbi.nih.gov/health/heart-failure/diagnosis' },
  S4: { t: 'Heart Failure: Treatment', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2022-03-24', url: 'https://www.nhlbi.nih.gov/health/heart-failure/treatment' },
  S5: { t: 'How the Heart Works: How Blood Flows through the Heart', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 2025-06-25', url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow' },
  S6: { t: 'Heart Failure (health topic)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'last updated 2025-03-11', sec: 'Summary', url: 'https://medlineplus.gov/heartfailure.html' },
  S7: { t: 'Furosemide (Drug Information)', org: 'MedlinePlus (NLM); text from AHFS Patient Medication Information, American Society of Health-System Pharmacists', date: 'last revised 2025-04-15', url: 'https://medlineplus.gov/druginfo/meds/a682858.html' },
  S8: { t: 'Heart failure', org: 'NHS (England)', date: 'page last reviewed 2026-06-26', url: 'https://www.nhs.uk/conditions/heart-failure/' },
  S9: { t: 'LASIX (furosemide) tablets, prescribing information', org: 'FDA label via DailyMed (NLM); Validus Pharmaceuticals', date: 'published 2025-10-02', sec: 'Clinical Pharmacology; Indications', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=2c9b4d8f-0770-482d-a9e6-9c616a440b1a' }
};

Trail.addCase({
  id: 'heart-failure', order: 270, group: 'Drafts', draft: true,
  title: "Frank's swollen ankles",
  place: 'The heart, lungs and legs',
  patient: { name: 'Frank', age: 72, hair: C.lgrey, shirt: C.olive },
  sources: SOURCES,
  meter: { name: 'Fluid', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 1, verb: 'Send the helpers',
    fact: { t: 'In heart failure, fluid may leak from the blood vessels and collect in the tissues of the body, causing swelling (edema).', src: ['S6'] },
    text: 'Your helpers mop up leaked fluid in the lungs and the legs. Remember, they are game characters, not part of the body.' },
  energy: { name: "Frank's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Frank rests for a day. Energy comes back, and one more helper joins your crew.',
  status: (s) => [
    { t: 'Frank has trouble breathing, and he cannot sleep lying flat.', src: ['S2'] },
    { t: 'His ankles, feet and legs are swollen.', src: ['S2'] }
  ].concat(s.sub.pill ? [{ t: 'With the water pill, less fluid builds up, but the heart itself has not changed.', src: ['S4', 'S8', 'S9'] }] : []),
  intro: [
    { t: [
      { t: 'Frank, age 72, has trouble breathing and cannot sleep lying flat. His ankles and feet are swollen.', src: ['S2'] },
      { t: 'The right side of the heart sends blood to the lungs to pick up oxygen. The left side pumps that blood out to the whole body.', src: ['S1'], cls: 'fact' },
      { t: 'Veins bring the blood back: from the lungs into the left side, and from the body into the right side.', src: ['S5'], cls: 'fact' }] },
    { t: [
      { t: "Heart failure means the heart cannot pump enough blood for the body's needs. There are two main kinds, each based on how well the heart pumps.", src: ['S6', 'S1'], cls: 'fact' },
      { t: "You lead a crew of helpers. They are game characters, not part of the body. Find out what kind of trouble Frank's heart has and where the fluid goes, keep the fluid down, and make the call." }] }
  ],
  clues: [
    { t: "Frank's left lower chamber squeezes only a little with each beat. The left side is weak and cannot pump enough blood out to the body.", src: ['S1'] },
    { t: 'Blood moves through the heart too slowly, so it backs up in the veins that bring it back from the lungs. Fluid leaks out of those vessels into the lungs.', src: ['S6', 'S5', 'S2'] },
    { t: 'Blood is also backing up in the veins from the body, and the veins in the neck are swollen.', src: ['S6', 'S5', 'S2'] },
    { t: 'Over time a weak left side can make the right side weak too. A weak left side is the main cause of a weak right side.', src: ['S1'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor orders a heart ultrasound (echo) to measure the ejection fraction: the share of the blood in the lower left chamber that is pumped out in one beat.', src: ['S3'] },
      { t: 'If 40% or less is pumped out in one beat, it is called heart failure with reduced ejection fraction. If 50% or more, it is heart failure with preserved ejection fraction.', src: ['S3'] },
      { t: 'The doctor can now talk with you about a water pill.' }
    ],
    insetLabel: 'heart ultrasound (echo)'
  },
  tools: [{
    id: 'pill', label: 'Try a water pill', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.pill = true; api.sfx('event');
      return [
        { t: 'A water pill (diuretic) makes the kidneys remove extra salt and water from the body, in the urine.', src: ['S7', 'S8'], cls: 'fact' },
        { t: 'That lowers the amount of blood the heart must pump, so less fluid builds up.', src: ['S4', 'S8'], cls: 'fact' },
        { t: 'The pill acts in the kidneys, not on the heart muscle.', src: ['S9', 'S7'], cls: 'fact' },
        { t: "Whether Frank takes one is the doctor's decision. Your helpers keep working." }
      ];
    },
    // less fluid builds up while the pill is in use (the page draws the fluid smaller, not gone)
    daily(s) { s.trouble -= 3; return []; }
  }],
  call: {
    label: 'Name the trouble', q: "What kind of trouble does Frank's heart have?",
    options: [
      { label: 'A weak pump, now on both sides', correct: true, why: 'Right. The left side is weak and cannot pump enough blood out, so fluid leaks into the lungs. Over time the right side weakened too, so blood also backs up from the body and fluid collects in the legs.', src: ['S1', 'S6', 'S2'] },
      { label: 'A stiff pump', why: 'Not this time. A stiff left side cannot fully relax and fill with enough blood, but it still pumps out 50% or more of what it holds. Your scouts found a left side that squeezes only a little.', src: ['S1', 'S3'] },
      { label: 'A weak pump, on the left side only', why: 'Close. But blood is also backing up in the veins from the body, and the neck veins are swollen, so the right side is weak too.', src: ['S6', 'S2', 'S1'] }
    ],
    right: 'Your helpers know where the fluid comes from now. They work twice as hard.'
  },
  events: [
    { t: 'Frank spends the night sitting up in a chair. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Frank takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A new helper arrives. Helpers +1.', fx: s => { s.crew += 1; } },
    { t: 'The weak left side cannot pump enough blood out today. Fluid +6.', src: ['S1'], fx: s => { s.trouble += 6; } },
    { t: 'Fluid collects in his belly as well as his legs.', src: ['S6', 'S2'] },
    { t: 'The veins in his neck look swollen today.', src: ['S2'] }
  ],
  win: [{ t: "Most of the leaked fluid is gone from Frank's lungs and legs for now. Your helpers head home." }],
  lose: [{ t: 'The fluid builds up faster than your helpers can keep up. Frank goes back to the doctor.' }],
  time: [{ t: 'Day ten, and fluid is still building up. Frank goes back to the doctor.' }],
  debrief: [
    { t: "Heart failure means the heart cannot pump enough blood for the body's needs.", src: ['S6'] },
    { t: 'In a weak pump (heart failure with reduced ejection fraction), the left side is weak and cannot pump enough blood out to the body. Each beat empties 40% or less of the lower left chamber.', src: ['S1', 'S3'] },
    { t: 'Blood moves through the heart too slowly, so it backs up in the veins from the lungs, and fluid leaks into the lungs. Breathing gets harder; some people are short of breath lying flat.', src: ['S6', 'S5', 'S2'] },
    { t: 'Over time the right side can weaken too. Its main cause is a weak left side.', src: ['S1'] },
    { t: 'Then blood also backs up in the veins from the body. Fluid collects in the ankles, feet, legs and belly (edema), and the neck veins swell.', src: ['S6', 'S5', 'S2'] },
    { t: 'In a stiff pump (heart failure with preserved ejection fraction), the left side is too stiff to fully relax between beats, so it cannot fill with enough blood. High blood pressure is a main cause.', src: ['S1', 'S6'] },
    { t: 'A water pill makes the kidneys remove extra salt and water. That lowers the amount of blood the heart must pump, so less fluid builds up.', src: ['S7', 'S8', 'S4'] }
  ],
  realLife: "In real life, a doctor decides what is needed. Frank's helpers are game characters; this case only shows where the fluid goes in heart failure."
});
})();
