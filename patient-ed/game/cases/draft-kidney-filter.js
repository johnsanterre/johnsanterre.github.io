// Draft case (text first): The quiet leak (damaged kidney filters letting albumin through).
// Facts come from ../../kidney-filter/SOURCES.md and ../../creatinine-egfr/SOURCES.md only. Notes: ../notes/draft-kidney-filter.md.
(function () {
const C = Trail.C;

const SOURCES = {
  N1: { t: 'Your Kidneys & How They Work', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed June 2018', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work' },
  N2: { t: 'Chronic Kidney Disease Tests & Diagnosis', org: 'NIDDK (NIH)', date: 'last reviewed October 2016', sec: 'Urine test for albumin', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/tests-diagnosis' },
  N3: { t: 'Causes of Chronic Kidney Disease in Adults', org: 'NIDDK (NIH)', date: 'last reviewed February 2025', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/causes' },
  N4: { t: 'What Is Chronic Kidney Disease in Adults?', org: 'NIDDK (NIH)', date: 'last reviewed February 2025', url: 'https://www.niddk.nih.gov/health-information/kidney-disease/chronic-kidney-disease-ckd/what-is-chronic-kidney-disease' },
  N7: { t: 'The Kidneys and How They Work, NIH Publication No. 09-3195 (archived copy, University of North Texas web archive)', org: 'NIDDK (NIH)', date: 'February 2009', sec: 'p. 2', url: 'https://webarchive.library.unt.edu/web/20130215070050/http://kidney.niddk.nih.gov/KUDiseases/pubs/yourkidneys/yourkidneys_508.pdf' },
  'SEER-K': { t: 'SEER Training Modules: Kidneys', org: 'National Cancer Institute (NIH)', date: 'no date shown; read 20 Dec 2026', url: 'https://training.seer.cancer.gov/anatomy/urinary/components/kidney.html' }
};

Trail.addCase({
  id: 'kidney-filter', order: 240, group: 'Drafts', draft: true,
  title: 'The quiet leak',
  place: "One of the kidney's filters",
  patient: { name: 'Ines', age: 58, hair: C.grey, shirt: C.cyan },
  sources: SOURCES,
  meter: { name: 'Filters damaged', start: 15, max: 100, growth: 3, rate: 0.05 },
  crew: { name: 'Scouts', start: 3, power: 0, passive: 0, verb: 'Send the scouts down the tubule',
    text: 'Your scouts ride the filtered fluid down the tubule and write down everything that passed the filter.' },
  energy: { name: "Ines's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Ines has a quiet day. Energy comes back, and one more scout joins your team.',
  crewHit(s) { if ((s.sub.trips || 0) < 3) { s.sub.trips = (s.sub.trips || 0) + 1; s.score += 5; } },
  dayEnd(s) {
    if (s.sub.handed) { s.outcome = 'cleared'; if (s.day >= s.c.days) s.day = s.c.days - 1; return; }
    s.trouble += s.c.meter.growth + s.trouble * s.c.meter.rate;
  },
  status: (s) => [{ t: 'Ines feels fine. She has had diabetes for some years.' }]
    .concat(s.called ? [{ t: 'You know what is wrong with the filters. Take your scouts\' report to the doctor.' }] : []),
  intro: [
    { t: [{ t: 'Ines, age 58, feels fine. She has had diabetes for some years.' },
      { t: 'Each kidney has about a million filtering units called nephrons.', src: ['N1'], cls: 'fact' },
      { t: 'As blood flows into each one, it enters the filter, the glomerulus: a cluster of tiny blood vessels inside a cup.', src: ['N1', 'SEER-K'], cls: 'fact' }] },
    { t: [{ t: 'Its thin walls let water, wastes and other small molecules pass into the tubule. Blood cells and proteins stay in the blood.', src: ['N1'], cls: 'fact' },
      { t: "You are Pip, a scout small enough to stand beside a filter. Watch what passes through the walls of Ines's filters, and find out whether anything is wrong." }] }
  ],
  clues: [
    { t: 'Water and wastes pass through the thin walls into the tubule, as they should. Red blood cells stay in the blood.', src: ['N1'] },
    { t: 'But a few small round particles are slipping through the walls too. They are albumin, a protein found in the blood.', src: ['N2'] },
    { t: "A healthy kidney does not let albumin pass into the urine. A damaged kidney lets some albumin pass into the urine.", src: ['N2'] },
    { t: 'The filter still lets water and wastes through, so it has not stopped working. It is leaking.', src: ['N1', 'N2'] }
  ],
  doctor: {
    texts: [
      { t: 'Ines tells the doctor she feels fine.' },
      { t: 'Kidney disease often develops slowly, and most people in its early stages have no symptoms.', src: ['N4'] },
      { t: 'The most common causes of kidney disease in adults are diabetes and high blood pressure.', src: ['N3'] },
      { t: "High blood sugar can damage the kidneys' filters.", src: ['N3'] },
      { t: 'The doctor would like to know what your scouts find in the fluid that passes the filter.' }
    ],
    insetLabel: 'the doctor listens'
  },
  tools: [{
    id: 'report', label: "Take your scouts' report to the doctor", hint: 'ends the case', requires: 'call', once: true, energy: 1, scene: 'doctor',
    use(s, api) { s.sub.handed = true; s.score += 10; api.sfx('good');
      return [{ t: "Pip's report: some albumin is passing through damaged filters into the urine.", src: ['N2'], cls: 'good' },
        { t: 'The doctor decides what comes next.' }]; }
  }],
  call: {
    label: 'Name the trouble', q: "What is happening at Ines's filters?",
    options: [
      { label: 'Damaged filters letting some protein leak through', correct: true, why: 'Right. Damaged kidneys can let proteins pass out of the blood and into the urine. Albumin is one of them.', src: ['N3', 'N2'] },
      { label: 'Healthy filters, working as they should', why: 'Not this time. A healthy kidney does not let albumin pass into the urine, and your scouts found albumin getting through.', src: ['N2'] },
      { label: 'Filters lost, no longer filtering at all', why: 'Not yet. Most kidney diseases attack the nephrons, and the damaged ones can lose their power to filter. These filters still let water and wastes through.', src: ['N7', 'N1'] }
    ],
    right: "You have found the trouble. Now take your scouts' report to the doctor."
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: "High blood sugar can damage the kidneys' filters. Damage +5.", src: ['N3'], fx: s => { s.trouble += 5; } },
    { t: 'A blood vessel runs beside the tubule. It takes back almost all of the water, with the minerals and nutrients the body needs.', src: ['N1'] },
    { t: 'The fluid and wastes left in the tubule become urine.', src: ['N1'] },
    { t: 'Ines still feels fine today. Most people in the early stages of kidney disease have no symptoms.', src: ['N4'] }
  ],
  win: [{ t: 'Ines is with the doctor, who now knows that some albumin is leaking through her filters. The doctor decides what comes next.' }],
  lose: [{ t: 'Too long without an answer. Ines goes back to the doctor.' }],
  time: [{ t: 'Day ten, and no report has reached the doctor. Ines goes back to the doctor.' }],
  debrief: [
    { t: 'Each kidney has about a million filtering units called nephrons. Each one has a filter, the glomerulus, and a tubule.', src: ['N1'] },
    { t: "The filter's thin walls let water, wastes and other small molecules pass into the tubule. Blood cells and proteins stay in the blood.", src: ['N1'] },
    { t: 'The most common causes of kidney disease in adults are diabetes and high blood pressure. High blood sugar can damage the filters.', src: ['N3'] },
    { t: 'Albumin is a protein found in the blood. A healthy kidney does not let it pass into the urine; a damaged kidney lets some through.', src: ['N2'] },
    { t: 'Kidney disease often develops slowly, and most people in its early stages have no symptoms.', src: ['N4'] },
    { t: 'When the kidneys cannot filter the blood the way they should, waste and extra fluid can build up in the body.', src: ['N4'] },
    { t: 'Advanced, long-lasting kidney disease usually cannot be reversed.', src: ['N4'] }
  ]
});
})();
