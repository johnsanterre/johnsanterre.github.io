// Draft case (text first, no pictures yet): Dev's lunch, the short GLP-1 signal.
// Facts come only from ../../glp1/SOURCES.md. No medicine is named; no dose, no advice.
(function () {
const C = Trail.C;

const SOURCES = {
  OZ: { t: 'Ozempic (semaglutide) injection, prescribing information', org: 'FDA-approved label (Novo Nordisk), on DailyMed', date: 'revised 5/2026', sec: 'sections 12.1, 12.2, 12.3', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=adec4fd2-6858-4c99-91d4-531f5f2a2d79' },
  WEG: { t: 'Wegovy (semaglutide) injection and tablets, prescribing information', org: 'FDA-approved label (Novo Nordisk), on DailyMed', date: 'revised 6/2026', sec: 'sections 11, 12.1, 12.2, 12.3', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ee06186f-2aa3-4990-a760-757579d8f77b' },
  JAN: { t: 'Januvia (sitagliptin) tablets, prescribing information', org: 'FDA-approved label (Merck), on DailyMed', date: 'revised 7/2023', sec: 'section 12.1 (used only for the body\'s own GLP-1)', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f85a48d0-0407-4c50-b0fa-7673a160bf01' },
  NID: { t: 'Prescription Medications to Treat Overweight & Obesity', org: 'NIDDK, National Institutes of Health', date: 'last reviewed June 2024', sec: 'the medicine table ("How It Works")', url: 'https://www.niddk.nih.gov/health-information/weight-management/prescription-medications-treat-overweight-obesity' },
  MLP: { t: 'Semaglutide Injection: MedlinePlus Drug Information', org: 'MedlinePlus, U.S. National Library of Medicine', date: 'last revised 2026-05-15', sec: '"Why is this medication prescribed?"', url: 'https://medlineplus.gov/druginfo/meds/a618008.html' },
  NHS: { t: 'Semaglutide: a medicine to manage type 2 diabetes or treat obesity', org: 'NHS (England)', date: 'reviewed 2026-05-15', url: 'https://www.nhs.uk/medicines/semaglutide/' }
};

Trail.addCase({
  id: 'glp1', order: 230, group: 'Drafts', draft: true,
  title: "Dev's lunch: the short signal",
  place: 'From the gut to the pancreas',
  patient: { name: 'Dev', age: 45, hair: C.black, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'Sugar after lunch', start: 30, max: 100, growth: 5, rate: 0.1 },
  crew: { name: 'GLP-1 signals', start: 4, power: 3, passive: 1, verb: 'Send the GLP-1 signals',
    fact: { t: 'After a meal, the gut releases more of a hormone called GLP-1 into the blood.', src: ['JAN'] },
    text: 'Your signals head for the pancreas and get to work.' },
  energy: { name: "Dev's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Dev rests for a day. Energy comes back, and one more signal joins your crew.',
  status: (s) => [{ t: 'Dev has just eaten lunch, and sugar from the meal is reaching his blood.', src: ['OZ'] }]
    .concat(s.sub.told ? [] : [{ t: 'Watch your signals: some of them fade every day.' }]),
  intro: [
    { t: [
      { t: 'Dev, age forty-five, has just eaten lunch.' },
      { t: 'After a meal, the gut releases more of a hormone called GLP-1 into the blood.', src: ['JAN'], cls: 'fact' },
      { t: 'Insulin helps move sugar from the blood into the body\'s tissues, where it is used for energy.', src: ['MLP'], cls: 'fact' }] },
    { t: [
      { t: 'You are Captain Wren, and your crew is Dev\'s own GLP-1, fresh from the gut. Carry the message to the pancreas while the sugar from lunch is high.' },
      { t: 'But your crew keeps shrinking. Look closer and work out why each signal lasts so short a time.' }] }
  ],
  clues: [
    { t: 'In the pancreas, while blood sugar is high, GLP-1 helps the cells that make insulin release more, and the cells that make glucagon release less.', src: ['JAN'] },
    { t: 'Less glucagon means the liver makes less sugar.', src: ['JAN'] },
    { t: 'GLP-1 is one of the body\'s own signals for appetite and how much a person eats. The brain has GLP-1 receptors in areas that control appetite.', src: ['WEG'] },
    { t: 'Up close, an enzyme called DPP-4 is breaking your signals apart. The body breaks its own GLP-1 down quickly.', src: ['JAN'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor explains that a GLP-1 medicine fits the same receptor, a docking spot on a cell, as the body\'s own GLP-1, so it acts like it.', src: ['WEG', 'NID'] },
      { t: 'The body does not break it down quickly. Its half-life, the time for half of it to leave the body, is about one week.', src: ['WEG', 'OZ'] },
      { t: 'Whether a medicine like this is right for anyone is the doctor\'s call. The doctor can now tell you more about how it acts.' }
    ]
  },
  tools: [{
    id: 'med', label: 'Ask how a GLP-1 medicine acts', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use() {
      return [
        { t: 'Pancreas: when blood sugar is high, it makes the cells release more insulin and less glucagon.', src: ['OZ', 'MLP'], cls: 'fact' },
        { t: 'Stomach: food leaves the stomach a little more slowly soon after a meal, so sugar from the meal reaches the blood more slowly.', src: ['OZ', 'WEG', 'MLP'], cls: 'fact' },
        { t: 'Brain: it acts on areas of the brain that control appetite. Appetite goes down, and the person feels fuller for longer.', src: ['NID', 'WEG', 'NHS'], cls: 'fact' },
        { t: 'This changes nothing in the game. Your crew is still Dev\'s own GLP-1.' }
      ];
    }
  }],
  call: {
    label: 'Make the call', q: 'Why does each of your GLP-1 signals last only a short time?',
    options: [
      { label: 'The body breaks its own GLP-1 down quickly', correct: true, why: 'Right. An enzyme called DPP-4 inactivates the body\'s own GLP-1 rapidly, so the signal from each meal is short.', src: ['JAN'] },
      { label: 'It stays in the blood for about a week', why: 'Not this time. That is a GLP-1 medicine, which is built so that DPP-4 does not break it down quickly. The body\'s own GLP-1 is broken down fast.', src: ['WEG', 'OZ', 'JAN'] },
      { label: 'The pancreas stops listening to it', why: 'Not this time. While blood sugar is high, GLP-1 helps the cells that make insulin release more.', src: ['JAN'] }
    ],
    right: 'You know your signals fade fast now, so you send them at the right moments. They work three times as hard.',
    power: 3
  },
  dayEnd(s, api, out) {
    const c = s.c;
    s.trouble += c.meter.growth + s.trouble * c.meter.rate - s.crew * c.crew.passive * s.power;
    if (s.crew > 2) {
      s.crew -= 1;
      if (!s.sub.told) { s.sub.told = true; out.push({ t: 'One of your signals has broken apart overnight. GLP-1 signals −1.', cls: 'bad' }); }
      else out.push({ t: 'Another signal breaks apart. GLP-1 signals −1.' });
    }
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'The gut releases a little more GLP-1. GLP-1 signals +1.', src: ['JAN'], fx: s => { s.crew += 1; } },
    { t: 'An afternoon snack. Sugar from it appears in the blood. Sugar after lunch +5.', src: ['OZ'], fx: s => { s.trouble += 5; } },
    { t: 'One signal drifts up to the brain, where GLP-1 receptors sit in areas that control appetite.', src: ['WEG'] }
  ],
  win: [{ t: 'The sugar from lunch has moved out of Dev\'s blood into his tissues, where it is used for energy.', src: ['MLP'] }],
  lose: [{ t: 'Your signals faded before the job was done. Dev goes to see the doctor.' }],
  time: [{ t: 'Day ten, and your signals have faded. Dev goes to see the doctor.' }],
  debrief: [
    { t: 'After a meal, the gut releases more of a hormone called GLP-1 into the blood.', src: ['JAN'] },
    { t: 'In the pancreas, while blood sugar is high, GLP-1 helps the cells that make insulin release more, and the cells that make glucagon release less.', src: ['JAN'] },
    { t: 'Insulin helps move sugar from the blood into the body\'s tissues, where it is used for energy. Less glucagon means the liver makes less sugar.', src: ['MLP', 'JAN'] },
    { t: 'GLP-1 is one of the body\'s own signals for appetite and how much a person eats.', src: ['WEG'] },
    { t: 'The body breaks its own GLP-1 down quickly, so the signal from each meal is short.', src: ['JAN'] },
    { t: 'A GLP-1 medicine fits the same receptor and acts like it, but the body does not break it down quickly. It acts on the pancreas, the stomach and the brain.', src: ['WEG', 'OZ', 'NID'] }
  ],
  realLife: 'In real life, a doctor decides whether any medicine is needed. This game only shows how the body\'s GLP-1 signal works.'
});
})();
