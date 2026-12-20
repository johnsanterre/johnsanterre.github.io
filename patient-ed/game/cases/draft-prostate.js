// Draft case (text first): The narrow pass (an enlarged prostate squeezing the urethra).
// Facts come from ../../enlarged-prostate/SOURCES.md only. Notes: ../notes/draft-prostate.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'NIDDK-BPH': { t: 'Enlarged Prostate (Benign Prostatic Hyperplasia)', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed June 2024', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/prostate-enlargement-benign-prostatic-hyperplasia' },
  'NIDDK-PP': { t: 'Prostate Problems', org: 'NIDDK (NIH)', date: 'last reviewed March 2016', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems' },
  'NIDDK-UT': { t: 'The Urinary Tract & How It Works', org: 'NIDDK (NIH)', date: 'last reviewed June 2020', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/urinary-tract-how-it-works' },
  SEER: { t: 'Prostate: Anatomy (SEER Training Modules)', org: 'National Cancer Institute (NIH)', date: 'updated 15 June 2026', url: 'https://training.seer.cancer.gov/prostate/anatomy/' },
  FLOMAX: { t: 'FLOMAX (tamsulosin hydrochloride) capsules, prescribing information', org: 'FDA label on DailyMed (National Library of Medicine); repackaged copy by RedPharm Drug', date: 'updated 25 July 2024', sec: '12.1', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b3384748-92f1-0b49-e053-2a95a90abc73' },
  PROSCAR: { t: 'PROSCAR (finasteride) tablets, prescribing information', org: 'FDA label on DailyMed; Organon LLC', date: 'revised 3/2026', sec: '12.1', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6f988153-fc74-4ca4-b29a-111f750c4a4b' }
};

Trail.addCase({
  id: 'prostate', order: 241, group: 'Drafts', draft: true,
  title: 'The narrow pass',
  place: 'Below the bladder',
  patient: { name: 'Walt', age: 67, hair: C.lgrey, shirt: C.olive },
  sources: SOURCES,
  meter: { name: 'Bladder strain', start: 15, max: 100, growth: 4, rate: 0.05 },
  crew: { name: 'Scouts', start: 3, power: 0, passive: 0, verb: 'Send the scouts down the urethra',
    text: 'Your scouts ride the urine down the urethra and mark every place where the tube is tight.' },
  energy: { name: "Walt's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Walt has a quiet day. Energy comes back, and one more scout joins your team.',
  crewHit(s) { if ((s.sub.trips || 0) < 3) { s.sub.trips = (s.sub.trips || 0) + 1; s.score += 5; } },
  dayEnd(s) {
    if (s.sub.handed) { s.outcome = 'cleared'; if (s.day >= s.c.days) s.day = s.c.days - 1; return; }
    s.trouble += s.c.meter.growth + s.trouble * s.c.meter.rate;
  },
  status: (s) => [{ t: 'Walt has trouble starting a urine stream. The stream is weak, and it stops and starts.', src: ['NIDDK-BPH'] }]
    .concat(s.called ? [{ t: "You know what is narrowing the tube. Take your scouts' map to the doctor." }] : []),
  intro: [
    { t: [{ t: 'Walt, age 67, has trouble starting a urine stream. The stream is weak, and it stops and starts.', src: ['NIDDK-BPH'] },
      { t: 'The bladder is a muscular, balloon-shaped bag that stretches as it fills.', src: ['NIDDK-UT'], cls: 'fact' }] },
    { t: [{ t: 'To empty, the bladder wall tightens and the sphincter muscles relax, so urine flows out through the urethra, the tube that carries urine out of the body.', src: ['NIDDK-UT', 'NIDDK-PP'], cls: 'fact' },
      { t: "You are Pip, a trail scout small enough to ride in the urine. Follow the urine out of Walt's bladder and find what is narrowing the tube." }] }
  ],
  clues: [
    { t: 'Just below the bladder, a gland wraps around the urethra. It is the prostate.', src: ['NIDDK-BPH', 'SEER'] },
    { t: 'This prostate has grown larger, and as it grows, it squeezes the urethra.', src: ['NIDDK-BPH'] },
    { t: 'Above it, the bladder muscle has to work harder to push urine through the narrowed tube.', src: ['NIDDK-BPH'] },
    { t: 'Pip checks the bladder after it empties. This time, no urine is left behind.' }
  ],
  doctor: {
    texts: [
      { t: 'Walt tells the doctor about the slow start, the weak stream and the stops.' },
      { t: 'The prostate sits just below the bladder and wraps around the urethra.', src: ['NIDDK-BPH'] },
      { t: 'It is about the size of a walnut and sits in front of the rectum.', src: ['SEER', 'NIDDK-PP'] },
      { t: 'A bigger prostate does not always mean worse symptoms.', src: ['FLOMAX'] },
      { t: 'The doctor would like to see where your scouts found the tube narrowed.' }
    ],
    insetLabel: 'the doctor listens'
  },
  tools: [{
    id: 'meds', label: 'Ask how the two kinds of medicine work', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use() {
      return [
        { t: 'Two things squeeze the tube: the size of the prostate, and how tight the muscle is in the prostate and at the bladder neck.', src: ['FLOMAX'], cls: 'fact' },
        { t: 'An alpha blocker relaxes that muscle, which makes it easier to urinate.', src: ['NIDDK-BPH', 'FLOMAX'], cls: 'fact' },
        { t: 'A 5-ARI (5-alpha reductase inhibitor) blocks the step that turns testosterone into DHT, a hormone the prostate needs to grow. Over months the prostate gets smaller and squeezes the tube less.', src: ['PROSCAR', 'NIDDK-BPH'], cls: 'fact' },
        { t: 'Whether Walt needs either one is the doctor\'s call. In this game, asking changes nothing on the trail.' }
      ];
    }
  }, {
    id: 'report', label: "Take your scouts' map to the doctor", hint: 'ends the case', requires: 'call', once: true, energy: 1, scene: 'doctor',
    use(s, api) { s.sub.handed = true; s.score += 10; api.sfx('good');
      return [{ t: "Pip's map: an enlarged prostate squeezes the urethra just below the bladder, and the bladder muscle works harder to push urine through.", src: ['NIDDK-BPH'], cls: 'good' },
        { t: 'The doctor decides what comes next.' }]; }
  }],
  call: {
    label: 'Name the trouble', q: "What is narrowing Walt's urine stream?",
    options: [
      { label: 'An enlarged prostate squeezing the urethra (BPH)', correct: true, why: 'Right. With age the prostate often grows larger. This is BPH, and it is not caused by cancer. As the prostate grows, it squeezes the urethra.', src: ['NIDDK-BPH'] },
      { label: 'A bladder muscle too weak to empty (urinary retention)', why: 'Not yet. Over time the bladder muscle may weaken and be unable to empty completely; that is urinary retention. Pip found no urine left behind.', src: ['NIDDK-BPH'] },
      { label: 'Bacteria in the bladder (an infection)', why: 'Not this time. Urine left in the bladder can let bacteria grow and makes a urinary tract infection more likely, but Pip found the bladder emptying all the way.', src: ['NIDDK-UT'] }
    ],
    right: "You have found the narrow pass. Now take your scouts' map to the doctor."
  },
  events: [
    { t: 'A restless night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'The bladder muscle pushes hard against the narrowed tube. Strain +5.', src: ['NIDDK-BPH'], when: s => s.clueI >= 3 || s.called, fx: s => { s.trouble += 5; } },
    { t: 'While the bladder fills, its wall stays relaxed and the sphincter muscles stay closed.', src: ['NIDDK-UT'] },
    { t: 'Pip waves to a passing drop of urine. Nothing else happens.' }
  ],
  win: [{ t: 'Walt is with the doctor, who now knows where the tube is narrowed. The doctor decides what comes next.' }],
  lose: [{ t: 'Too long without an answer. Walt goes back to the doctor.' }],
  time: [{ t: 'Day ten, and no map has reached the doctor. Walt goes back to the doctor.' }],
  debrief: [
    { t: 'The prostate sits just below the bladder and wraps around the urethra, the tube that carries urine out of the body.', src: ['NIDDK-BPH', 'NIDDK-PP'] },
    { t: 'With age the prostate often grows larger. This is called BPH (benign prostatic hyperplasia), and it is not caused by cancer.', src: ['NIDDK-BPH'] },
    { t: 'As the prostate grows, it squeezes the urethra, and the bladder muscle has to work harder to push urine through the narrowed tube.', src: ['NIDDK-BPH'] },
    { t: 'The stream can be hard to start, weak, or stop and start.', src: ['NIDDK-BPH'] },
    { t: 'Over time the bladder muscle may weaken. Then it cannot empty all the way, and some urine stays in the bladder. This is called urinary retention.', src: ['NIDDK-BPH'] },
    { t: 'Urine left in the bladder lets bacteria grow more easily, which makes a urinary tract infection more likely.', src: ['NIDDK-UT', 'NIDDK-BPH'] },
    { t: 'A bigger prostate does not always mean worse symptoms.', src: ['FLOMAX'] }
  ]
});
})();
