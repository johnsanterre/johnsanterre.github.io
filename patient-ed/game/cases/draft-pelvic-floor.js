// Draft case (text first, no pictures yet): Rosa's cough (the pelvic floor and stress incontinence).
// Facts come from ../../pelvic-floor/SOURCES.md only. Notes: ../notes/draft-pelvic-floor.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'NIDDK-KEGEL': { t: 'Kegel Exercises', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed November 2021', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/kegel-exercises' },
  'NIDDK-SC': { t: 'Symptoms & Causes of Bladder Control Problems (Urinary Incontinence)', org: 'NIDDK (NIH)', date: 'last reviewed July 2021', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-control-problems/symptoms-causes' },
  'NIDDK-DF': { t: 'Definition & Facts for Bladder Control Problems (Urinary Incontinence)', org: 'NIDDK (NIH)', date: 'last reviewed July 2021', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-control-problems/definition-facts' },
  'NIDDK-TX': { t: 'Treatment for Bladder Control Problems (Urinary Incontinence)', org: 'NIDDK (NIH)', date: 'last reviewed July 2021', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/bladder-control-problems/treatment' },
  'NIDDK-UT': { t: 'The Urinary Tract & How It Works', org: 'NIDDK (NIH)', date: 'last reviewed June 2020', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-tract-how-it-works' },
  'RPH-W': { t: 'Pelvic floor exercises for women, leaflet PI 107', org: 'Royal Papworth Hospital NHS Foundation Trust, Physiotherapy', date: 'version 3.1, printed August 2026', url: 'https://royalpapworth.nhs.uk/download_file/1536/305' },
  'GHT': { t: 'Pelvic floor exercises for men, GHPI0322_07_25', org: 'Gloucestershire Hospitals NHS Foundation Trust, Physiotherapy', date: 'July 2025', url: 'https://www.gloshospitals.nhs.uk/documents/24093/Pelvic_floor_exercises_for_men_GHPI0322_07_25.pdf' },
  'RUH': { t: 'Pelvic floor exercises, RUH PHY/031', org: 'Royal United Hospitals Bath NHS Foundation Trust, Physiotherapy', date: 'June 2024', url: 'https://www.ruh.nhs.uk/patients/patient_information/PHY031_Pelvic_Floor_Exercises.pdf' },
  'CUH': { t: 'Female pelvic floor muscle exercises', org: 'Cambridge University Hospitals NHS Foundation Trust', date: 'web page, 2026', url: 'https://www.cuh.nhs.uk/patient-information/female-pelvic-floor-muscle-exercises/' }
};

Trail.addCase({
  id: 'pelvic-floor', order: 281, group: 'Drafts', draft: true,
  title: "Rosa's cough",
  place: 'The floor of the pelvis',
  patient: { name: 'Rosa', age: 58, hair: C.brown, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Leaks', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Floor crew', start: 4, power: 4, passive: 1, verb: 'Send the floor crew to the sling',
    fact: { t: 'In the body, a strong pelvic floor that tightens in time copes with the push of a cough and holds firm.', src: ['RPH-W', 'CUH', 'NIDDK-TX'] },
    text: 'Your floor crew are game characters, not a part of the body. They brace the sling of muscle from below as the next cough comes.' },
  energy: { name: "Rosa's energy", start: 6, max: 8 },
  days: 10,
  restText: 'A quiet day. Energy comes back, and one more helper joins your floor crew.',
  status: (s) => [{ t: 'Rosa has a cough. A little urine leaks when she coughs, sneezes or laughs.' }]
    .concat(s.sub.train ? [{ t: 'Rosa has started pelvic floor training.' }] : []),
  intro: [
    { scene: 'main', t: [
      { t: 'Rosa, age 58, has had a cough for a week. A little urine leaks each time she coughs, sneezes or laughs.' },
      { t: 'Coughing, sneezing and laughing all put pressure on the bladder.', src: ['NIDDK-DF'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'Your crew waits on the floor of Rosa\'s pelvis, under her bladder. Find out why the urine gets out, help hold it in, and make the call.' }] }
  ],
  clues: [
    { t: 'Each leak comes with a cough, a sneeze or a laugh. Each one pushes down suddenly on the bladder and the pelvic floor.', src: ['NIDDK-DF', 'RPH-W', 'GHT'] },
    { t: 'Up close, the pelvic floor is a sling of muscle, like a hammock from the pubic bone to the tailbone. It supports the bladder, the womb and the bowel.', src: ['NIDDK-KEGEL', 'RPH-W', 'RUH', 'CUH'] },
    { t: 'When a cough pushes down, Rosa\'s pelvic floor sags. A weak floor gives the bladder less support.', src: ['NIDDK-SC', 'RUH'] },
    { t: 'Rosa has had two children. Pregnancy and childbirth, surgery and getting older can weaken these muscles.', src: ['NIDDK-KEGEL'] }
  ],
  doctor: {
    texts: [
      { t: 'Rosa tells the doctor that a little urine leaks when she coughs, sneezes or laughs.' },
      { t: 'Urine that leaks when a cough, a sneeze, a laugh or movement puts pressure on the bladder is called stress incontinence.', src: ['NIDDK-DF', 'RPH-W'] },
      { t: 'Weak pelvic floor muscles can make it hard for the bladder to hold urine in.', src: ['NIDDK-SC'] },
      { t: 'The doctor can now talk with Rosa about pelvic floor training.' }
    ],
    insetLabel: "the doctor's sketch of the pelvic floor"
  },
  tools: [{
    id: 'train', label: 'Pelvic floor training', hint: "the doctor's call", requires: 'doctor', once: true, energy: 1,
    use(s, api) {
      s.sub.train = true; api.anim('train'); api.sfx('good');
      return [
        { t: 'Like any other muscle, the pelvic floor can be made stronger with exercise.', src: ['GHT', 'NIDDK-KEGEL'], cls: 'fact' },
        { t: 'Strong pelvic floor muscles hold in urine better than weak muscles.', src: ['NIDDK-TX'], cls: 'good' },
        { t: 'In some cases these exercises may not be a good option, so a health care professional checks first.', src: ['NIDDK-KEGEL'] }
      ];
    },
    // Game rule: once training starts, one more helper joins the crew every other day.
    daily(s) { s.sub.td = (s.sub.td || 0) + 1; if (s.sub.td % 2 === 0) s.crew += 1; return []; }
  }],
  call: {
    label: 'Name the trouble', q: 'Why does urine leak when Rosa coughs?',
    options: [
      { label: 'A weak pelvic floor gives way under the push (stress incontinence)', correct: true, why: 'Right. A cough pushes down suddenly on the bladder. Weak pelvic floor muscles make it hard for the bladder to hold urine in, so a little leaks. This is stress incontinence.', src: ['NIDDK-DF', 'NIDDK-SC', 'NIDDK-KEGEL', 'RPH-W'] },
      { label: 'The tummy muscles are too weak to push', why: 'Not this time. The tummy pushes down from above. Tightening the tummy instead of the pelvic floor puts more pressure on the bladder, which makes it easier to leak.', src: ['NIDDK-KEGEL'] },
      { label: 'The urine tube has no muscle around it', why: 'Not this time. Sphincter muscles surround the urine tube and keep it closed, and squeezing them with the pelvic floor muscles keeps urine from leaking out.', src: ['NIDDK-UT'] }
    ],
    right: 'Your crew knows where to stand now: under the sling, ready before each cough. The floor crew works twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A coughing fit. Every cough puts pressure on the pelvic floor muscles. Leaks go up.', src: ['GHT'], fx: s => { s.trouble += 6; } },
    { t: 'Rosa laughs at a joke. A laugh pushes down suddenly on the bladder. Leaks go up a little.', src: ['NIDDK-DF', 'RPH-W'], fx: s => { s.trouble += 4; } },
    { t: 'Rosa strains on the toilet. That pushing-down movement can overstretch the pelvic floor muscles and make them weaker. Leaks go up.', src: ['GHT', 'RUH'], fx: s => { s.trouble += 5; } },
    { t: 'Between coughs, the muscles around the urine tube keep it closed, and the urine stays in the bladder.', src: ['NIDDK-UT'] }
  ],
  win: [{ t: 'The leaks meter is down to zero. Your floor crew stands down.' }, { t: 'Strong pelvic floor muscles hold in urine better than weak muscles.', src: ['NIDDK-TX'] }],
  lose: [{ t: 'The leaks are coming faster than your crew can keep up. Rosa goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the leaks are still here. Rosa goes back to the doctor.' }],
  debrief: [
    { t: 'The pelvic floor is a sling of muscle. It stretches like a hammock from the pubic bone at the front to the tailbone at the back, and it supports the bladder, the womb and the bowel.', src: ['NIDDK-KEGEL', 'RPH-W', 'RUH', 'CUH'] },
    { t: 'The urine tube, the vagina and the back passage pass through it, and the muscle helps control them.', src: ['CUH', 'NIDDK-KEGEL'] },
    { t: 'A correct squeeze tightens the muscles around the front and back passages and lifts them, up and in. It is not a bearing-down effort.', src: ['RPH-W'] },
    { t: 'A cough, a sneeze or a laugh pushes down suddenly on the bladder and the pelvic floor.', src: ['NIDDK-DF', 'RPH-W', 'GHT'] },
    { t: 'A strong pelvic floor that tightens in time copes with the push and holds firm, and the muscles around the urine tube keep it closed.', src: ['RPH-W', 'CUH', 'NIDDK-UT', 'NIDDK-TX'] },
    { t: 'Weak pelvic floor muscles make it hard for the bladder to hold urine in, so a little urine leaks. This is called stress incontinence.', src: ['NIDDK-SC', 'NIDDK-KEGEL', 'RPH-W'] },
    { t: 'Pregnancy and childbirth, surgery and getting older can weaken these muscles. Like other muscles, the pelvic floor can be made stronger with exercise.', src: ['NIDDK-KEGEL', 'GHT'] }
  ],
  realLife: 'In real life, a doctor can explain what fits each person. This game only shows how the body works.'
});
})();
