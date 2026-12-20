// Draft case (text first, no pictures yet): Ray's quiet eye (open-angle glaucoma).
// Facts come only from ../../glaucoma/SOURCES.md. The pressure crew is a game invention with no medical claim.
(function () {
const C = Trail.C;

const SOURCES = {
  S1: { t: 'Glaucoma', org: 'National Eye Institute (NIH)', date: 'last updated 2026-08-19', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/glaucoma' },
  S2: { t: 'Glaucoma and Eye Pressure', org: 'National Eye Institute (NIH)', date: 'last updated 2024-12-05', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/glaucoma/causes' },
  S3: { t: 'Glaucoma Medicines', org: 'National Eye Institute (NIH)', date: 'last updated 2024-12-05', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/glaucoma/glaucoma-medicines' },
  S4: { t: 'Types of Glaucoma', org: 'National Eye Institute (NIH)', date: 'last updated 2024-12-05', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/glaucoma/types-glaucoma' },
  S5: { t: 'Primary Open-Angle Glaucoma: Screening. Final Recommendation Statement', org: 'U.S. Preventive Services Task Force (convened by AHRQ, HHS)', date: '2022-05-24', url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/primary-open-angle-glaucoma-screening' },
  S6: { t: 'Glaucoma - being a glaucoma suspect (resource 4147/VER4)', org: "Guy's and St Thomas' NHS Foundation Trust", date: 'last reviewed January 2026', url: 'https://guysandstthomas.nhs.uk/health-information/glaucoma-being-glaucoma-suspect' },
  S7: { t: 'Glaucoma and monitoring tests (DGH/PIL/01156, v5)', org: 'The Dudley Group NHS Foundation Trust', date: 'January 2025', url: 'https://www.dgft.nhs.uk/pil/glaucoma-and-monitoring-tests/' },
  S8a: { t: 'Glaucoma', org: 'Moorfields Eye Hospital NHS Foundation Trust', date: 'no date on page', url: 'https://www.moorfields.nhs.uk/eye-conditions/glaucoma' },
  S8b: { t: 'What makes up your eye', org: 'Moorfields Eye Hospital NHS Foundation Trust', date: 'no date on page', url: 'https://www.moorfields.nhs.uk/for-patients/your-eye-health/anatomy' }
};

Trail.addCase({
  id: 'glaucoma', order: 290, group: 'Drafts', draft: true,
  title: "Ray's quiet eye",
  place: 'The back of the eye',
  patient: { name: 'Ray', age: 62, hair: C.lgrey, shirt: C.navy },
  sources: SOURCES,
  meter: { name: 'Eye pressure', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Pressure crew', start: 4, power: 4, passive: 1, verb: 'Send the crew to the drain',
    fact: { t: 'Fluid at the front of the eye normally flows out of an opening where the iris and the cornea meet.', src: ['S2'] },
    text: 'Your crew bails fluid toward the drain. They are game helpers; nothing inside a real eye does this.' },
  energy: { name: "Ray's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Ray rests for a day. Energy comes back, and one more helper joins your crew.',
  status: (s) => [{ t: 'Ray feels fine, and nothing hurts.' }]
    .concat(s.clueI >= 4 ? [{ t: 'His side vision has started to go, in an arc on the nose side.', src: ['S1', 'S7'] }] : []),
  intro: [
    { scene: 'main', t: [
      { t: 'Ray, age 62, feels fine, and nothing hurts. His eye doctor wants a closer look at the back of his eye.' },
      { t: 'The optic nerve carries signals from the retina to the brain.', src: ['S8b'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'Fluid at the front of the eye normally flows out where the iris meets the cornea.', src: ['S2'], cls: 'fact' },
      { t: "You lead a pressure crew, this game's helpers. Find out what is quietly going wrong in Ray's eye, make the call, and keep the pressure down." }] }
  ],
  clues: [
    { t: 'At the drain where the iris meets the cornea, the fluid passes too slowly. It builds up and raises the pressure inside the eye.', src: ['S2'] },
    { t: 'The pressure pushes on the optic nerve in the back of the eye, where the nerve leaves the eye.', src: ['S4', 'S8a'] },
    { t: 'The layer of nerve fibres is thinning.', src: ['S5'] },
    { t: "Ray's side vision has started to go, in an arc on the nose side. The loss is so gradual and painless that people are often unaware of it.", src: ['S1', 'S7'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor gives eye drops to widen the pupil, then looks at the back of the eye with a light and a lens.', src: ['S1', 'S7'] },
      { t: 'The round spot is the optic nerve head, where the optic nerve begins.', src: ['S6'] },
      { t: 'The layer of nerve fibres around it has thinned.', src: ['S5'] },
      { t: 'The doctor can now talk with you about treatment.' }
    ],
    insetLabel: "doctor's view: the optic nerve head"
  },
  tools: [{
    id: 'treat', label: 'Ask what treatment does', hint: "the doctor's call", requires: 'doctor', once: true, energy: 1,
    use(s) { s.score += 10; return [
      { t: 'Treatment that lowers the pressure helps protect the optic nerve, and it can stop the loss getting worse.', src: ['S3', 'S1'], cls: 'fact' },
      { t: 'Vision that is already lost does not come back.', src: ['S1', 'S8a'], cls: 'fact' },
      { t: 'The doctor will decide what comes next. Your crew keeps working.' }]; }
  }],
  call: {
    label: 'Make the call', q: "What is quietly going wrong in Ray's eye?",
    options: [
      { label: 'Glaucoma: pressure is damaging the optic nerve', correct: true, why: 'Right. The pressure pushes on the optic nerve where it leaves the eye, and over time it damages the nerve. The layer of nerve fibres thins, and side vision starts to go.', src: ['S4', 'S8a', 'S5', 'S1'] },
      { label: 'High pressure only, with no harm to the nerve', why: 'Not this time. Some people with high eye pressure never get glaucoma, but your scouts found the layer of nerve fibres thinning.', src: ['S1', 'S5'] },
      { label: 'Nothing is wrong, because it does not hurt', why: 'Not this time. The loss of vision is so gradual and painless that people are often unaware of it.', src: ['S7'] }
    ],
    right: 'Your crew knows what it is up against now. It works twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Ray takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'The fluid keeps passing too slowly through the drain. Eye pressure +6.', src: ['S2'], fx: s => { s.trouble += 6; } },
    { t: 'Ray walks in the park and notices nothing new. Because it happens so slowly, many people can\'t tell their vision is changing at first.', src: ['S1'] },
    { t: 'A new helper joins the crew. Pressure crew +1.', fx: s => { s.crew += 1; } }
  ],
  win: [{ t: 'The pressure is back down. Your crew rests by the drain.' }],
  lose: [{ t: 'The pressure is climbing faster than your crew can bail. Ray goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the pressure is still up. Ray goes back to the doctor.' }],
  debrief: [
    { t: 'Fluid at the front of the eye normally flows out where the iris meets the cornea.', src: ['S2'] },
    { t: 'In open-angle glaucoma the fluid passes too slowly through the drain, builds up and raises the pressure inside the eye.', src: ['S2'] },
    { t: 'The pressure pushes on the optic nerve where it leaves the eye, and over time it damages the nerve. The layer of nerve fibres thins.', src: ['S4', 'S8a', 'S5'] },
    { t: 'Side vision starts to go, often in an arc on the nose side. It is painless, and many people do not notice it at first.', src: ['S1', 'S7'] },
    { t: 'By the time side vision is lost, the optic nerve is already damaged.', src: ['S5'] },
    { t: 'Treatment that lowers the pressure helps protect the optic nerve and can stop the loss getting worse. Vision that is lost does not come back.', src: ['S3', 'S1', 'S8a'] },
    { t: 'Some people get this damage with normal eye pressure, and some with high pressure never do.', src: ['S1', 'S5'] }
  ]
});
})();
