// Draft case (text first, no pictures yet): Frank's noisy nights (snoring or obstructive sleep apnea; CPAP holds the airway open).
// Facts come from ../../sleep-apnea-cpap/SOURCES.md only. Notes: ../notes/draft-sleep-apnea.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'NHLBI-SA': { t: 'What Is Sleep Apnea?', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 9 Jan 2025', sec: 'opening; types of sleep apnea', url: 'https://www.nhlbi.nih.gov/health/sleep-apnea' },
  'NHLBI-C': { t: 'Sleep Apnea: Causes and Risk Factors', org: 'NHLBI (NIH)', date: 'last updated 9 Jan 2025', sec: '"Obstructive sleep apnea", its figure and caption', url: 'https://www.nhlbi.nih.gov/health/sleep-apnea/causes' },
  'NHLBI-T': { t: 'Sleep Apnea: Treatment', org: 'NHLBI (NIH)', date: 'last updated 9 Jan 2025', sec: 'breathing devices (PAP)', url: 'https://www.nhlbi.nih.gov/health/sleep-apnea/treatment' },
  'NHLBI-CPAP': { t: 'What Is CPAP?', org: 'NHLBI (NIH)', date: 'last updated 24 Mar 2022', sec: 'opening; "What does a CPAP machine include?"; benefits', url: 'https://www.nhlbi.nih.gov/health/cpap' },
  'NHLBI-L': { t: 'How the Lungs Work: The Respiratory System', org: 'NHLBI (NIH)', date: 'last updated 24 Mar 2022', sec: 'airways', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
  MLP: { t: 'Sleep Apnea (health topic summary)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'last updated 28 Sept 2025', sec: 'summary', url: 'https://medlineplus.gov/sleepapnea.html' },
  'NHS-SA': { t: 'Sleep apnoea', org: 'NHS (UK)', date: 'last reviewed 11 May 2026', sec: 'opening; symptoms; treatment (CPAP)', url: 'https://www.nhs.uk/conditions/sleep-apnoea/' },
  'NHS-SN': { t: 'Snoring', org: 'NHS (UK)', date: 'last reviewed 4 Aug 2023', sec: 'causes of snoring', url: 'https://www.nhs.uk/conditions/snoring/' }
};

Trail.addCase({
  id: 'sleep-apnea', order: 211, group: 'Drafts', draft: true,
  title: "Frank's noisy nights",
  place: 'The throat, at night',
  patient: { name: 'Frank', age: 52, hair: C.brown, shirt: C.navy },
  sources: SOURCES,
  meter: { name: 'Breathing pauses', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 1, verb: 'Send the helpers',
    text: 'Your helpers keep watch along the throat through the night. (They are game characters, not parts of the body.)' },
  energy: { name: "Frank's energy", start: 6, max: 8 },
  days: 10,
  restLabel: 'Take a quiet day',
  restText: 'Frank takes a quiet day. Energy comes back, and one more helper joins your crew.',
  status: (s) => [{ t: 'Frank snores. His partner says he sometimes gasps for air in his sleep, and he is drowsy during the day.', src: ['NHLBI-SA', 'MLP'] }]
    .concat(s.sub.cpap ? [{ t: 'With CPAP, the steady air pressure keeps the airway open, so breathing goes on.', src: ['NHLBI-T', 'NHLBI-CPAP'] }] : []),
  intro: [
    { scene: 'main', t: [
      { t: 'Frank, age 52, snores. His partner says he sometimes gasps for air in his sleep, and he is drowsy during the day.', src: ['NHLBI-SA', 'MLP'] },
      { t: 'Not everyone who snores has sleep apnea.', src: ['MLP'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'You are Scout Wren. You and your crew of helpers are small enough to ride the air into the body. You are game characters, not parts of the body.' },
      { t: 'Air enters through the nose or mouth. It passes the soft palate and the tongue, then goes past the voice box and down the windpipe to the lungs.', src: ['NHLBI-L', 'NHLBI-C'], cls: 'fact' },
      { t: 'Your crew waits in Frank\'s throat as he falls asleep. Find out what happens to his airway at night, keep the trouble in check, and make the call.' }] }
  ],
  clues: [
    { t: 'As Frank falls asleep, his tongue, mouth and throat relax and narrow. As air passes, the soft parts vibrate. That sound is snoring.', src: ['NHS-SN'] },
    { t: 'Later, his tongue falls back, and with the soft palate it blocks the airway.', src: ['NHLBI-C'] },
    { t: 'Air stops flowing. The pause can last from a few seconds to minutes, and the body may not get enough oxygen.', src: ['NHLBI-SA', 'MLP'] },
    { t: 'Breathing starts again with a snort or a choking sound. It happens many times a night.', src: ['MLP', 'NHLBI-SA'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor asks about the snoring and the gasping for air during sleep.', src: ['NHLBI-SA'] },
      { t: 'Sleep apnea is a common disorder that causes breathing to stop or get very shallow.', src: ['MLP'] },
      { t: 'The doctor can now talk with you about a CPAP machine.' }
    ],
    insetLabel: 'the upper airway'
  },
  tools: [{
    id: 'cpap', label: 'CPAP: steady air pressure', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.cpap = true; api.sfx('good');
      return [
        { t: 'A CPAP machine has a motor that blows air into a tube, which leads to a mask over the nose.', src: ['NHLBI-CPAP', 'NHS-SA'], cls: 'fact' },
        { t: 'It gives steady, mild air pressure. The pressure keeps the airway open, so it does not get too narrow.', src: ['NHLBI-T', 'NHLBI-CPAP', 'NHS-SA'], cls: 'good' },
        { t: 'People may notice better sleep, less or no snoring, and less daytime sleepiness.', src: ['NHLBI-CPAP'], cls: 'fact' }
      ];
    },
    daily(s) { s.trouble -= 6; return []; }
  }],
  call: {
    label: 'Make the call', q: 'What is happening to Frank\'s airway at night?',
    options: [
      { label: 'Obstructive sleep apnea: the airway closes in sleep', correct: true, why: 'Right. In obstructive sleep apnea the upper airway becomes blocked many times during sleep. The tongue falls back, and with the soft palate it blocks the airway.', src: ['NHLBI-SA', 'NHLBI-C'] },
      { label: 'Snoring only: a narrowed throat that vibrates', why: 'Not the whole story. In snoring, the relaxed throat narrows and its soft parts vibrate. Your scouts also saw the airway close and the air stop.', src: ['NHS-SN', 'NHLBI-SA'] },
      { label: 'Something stuck in the throat', why: 'Not this time. Your scouts found nothing stuck there. The block is made of Frank\'s own soft parts: the tongue falls back, and with the soft palate it blocks the airway.', src: ['NHLBI-C'] }
    ],
    right: 'Your crew knows what it is up against now. Helpers work twice as hard.'
  },
  events: [
    { t: 'Frank\'s sleep was broken many times last night, so he is drowsy today. Energy −1.', src: ['NHLBI-SA', 'MLP'], fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'In the night, the tongue falls back again and blocks the airway. Breathing pauses +6.', src: ['NHLBI-C'], fx: s => { s.trouble += 6; } },
    { t: 'As air passes the narrowed throat, its soft parts vibrate. Frank\'s partner hears snoring.', src: ['NHS-SN'] },
    { t: 'One more helper rides a breath down the throat. Helpers +1.', fx: s => { s.crew += 1; } },
    { t: 'Frank\'s dog sleeps through it all. Nothing else happens.' }
  ],
  win: [{ t: 'Frank\'s airway stays open through the night, and his breathing goes on. Your crew rides a breath back out in the morning.' }],
  lose: [{ t: 'The pauses are coming faster than your crew can keep up. Frank goes back to the doctor.' }],
  time: [{ t: 'Day ten, and Frank\'s breathing still stops in the night. Frank goes back to the doctor.' }],
  debrief: [
    { t: 'In sleep, the tongue, mouth and throat relax and narrow. As air passes, these soft parts vibrate, and that sound is snoring.', src: ['NHS-SN'] },
    { t: 'In obstructive sleep apnea, the tongue falls back, and with the soft palate it blocks the airway. The blockage can reduce or completely stop airflow.', src: ['NHLBI-C', 'NHLBI-SA'] },
    { t: 'The pause can last from a few seconds to minutes, and the body may not get enough oxygen.', src: ['MLP', 'NHLBI-SA'] },
    { t: 'Breathing starts again with a snort or choking sound. When this happens many times a night, sleep is broken and the person may be drowsy by day.', src: ['MLP', 'NHLBI-SA'] },
    { t: 'A CPAP machine gives steady, mild air pressure through a mask. The pressure keeps the airway open, so it does not get too narrow.', src: ['NHLBI-T', 'NHLBI-CPAP', 'NHS-SA'] },
    { t: 'Not everyone who snores has sleep apnea.', src: ['MLP'] }
  ]
});
})();
