// Draft case (text first, no pictures yet): Dev's still leg (the calf pump, slow blood and clots).
// Facts come from ../../calf-pump/SOURCES.md only. Notes: ../notes/draft-calf-pump.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'NHLBI-VTE': { t: 'What Is Venous Thromboembolism?', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 19 Sep 2022', url: 'https://www.nhlbi.nih.gov/health/venous-thromboembolism' },
  'NHLBI-CAUSES': { t: 'Venous Thromboembolism: Causes and Risk Factors', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 19 Sep 2022', url: 'https://www.nhlbi.nih.gov/health/venous-thromboembolism/causes' },
  'NHLBI-PREVENT': { t: 'Venous Thromboembolism: Preventing Blood Clots', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 20 Sep 2022', url: 'https://www.nhlbi.nih.gov/health/venous-thromboembolism/preventing-blood-clots' },
  'NHLBI-DVT': { t: 'Venous Thromboembolism: Deep Vein Thrombosis (DVT)', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 19 Sep 2022', url: 'https://www.nhlbi.nih.gov/health/deep-vein-thrombosis' },
  'NHLBI-VV': { t: 'Varicose Veins ("What causes varicose veins?")', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 26 Sep 2023', url: 'https://www.nhlbi.nih.gov/health/varicose-veins' },
  'MLP-DVT': { t: 'Deep Vein Thrombosis (health topic page)', org: 'MedlinePlus, U.S. National Library of Medicine', date: 'last updated 20 Nov 2025', url: 'https://medlineplus.gov/deepveinthrombosis.html' },
  'CDC-RISK': { t: 'Risk Factors for Blood Clots', org: 'Centers for Disease Control and Prevention', date: '15 May 2024', url: 'https://www.cdc.gov/blood-clots/risk-factors/index.html' },
  'CDC-YB': { t: 'Deep Vein Thrombosis and Pulmonary Embolism (CDC Yellow Book 2026; Reyes NL, Abe K)', org: 'Centers for Disease Control and Prevention', date: '23 Apr 2025', url: 'https://www.cdc.gov/yellow-book/hcp/travel-air-sea/deep-vein-thrombosis-and-pulmonary-embolism.html' },
  OXH: { t: 'Fundamentals of Lower Limb Management, Part 1: Circulation, Leg Ulcers, Oedema (Russell F, Williams M), training slides', org: 'Oxford Health NHS Foundation Trust', date: 'posted Sep 2025', sec: 'slide "Calf and foot muscle pumps"', url: 'https://www.oxfordhealth.nhs.uk/wp-content/uploads/sites/51/2025/09/Fundamentals-of-Lower-Limb-Management-Part-1-Circulation-Leg-Ulcers-Oedema.pdf' }
};

Trail.addCase({
  id: 'calf-pump', order: 280, group: 'Drafts', draft: true,
  title: "Dev's still leg",
  place: 'A deep vein in the calf',
  patient: { name: 'Dev', age: 63, hair: C.grey, shirt: C.olive },
  sources: SOURCES,
  meter: { name: 'Pooling', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Pump crew', start: 4, power: 4, passive: 1, verb: 'Work the calf pump',
    fact: { t: 'When the calf muscle tightens, it gets shorter and wider and squeezes the veins like a pump, pushing blood up toward the heart.', src: ['OXH', 'NHLBI-VV'] },
    text: 'Your pump crew are game characters, not a part of the body. They help the calf muscle tighten and relax, and each squeeze pushes blood up the vein.' },
  energy: { name: "Dev's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Dev sleeps. Energy comes back, and one more helper joins your pump crew.',
  restLabel: 'Sleep for a night',
  status: (s) => [{ t: 'Dev is in bed after surgery. His legs have barely moved.' }]
    .concat(s.sub.walk ? [{ t: 'Dev walks a little with the care team each day.' }] : []),
  intro: [
    { scene: 'main', t: [
      { t: 'Dev, age 63, is in bed after surgery. His legs have barely moved for days.' },
      { t: 'Being in bed after surgery is one cause of slow blood flow.', src: ['CDC-RISK'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'Veins carry blood from the leg back up to the heart. In the leg, that blood is under low pressure and has to go upward, against gravity.', src: ['OXH', 'NHLBI-VV'], cls: 'fact' },
      { t: 'Your crew waits in a deep vein of Dev\'s calf. Find out what is wrong with the blood here, keep it moving, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, the calf muscle around the deep vein is at rest. When it tightens, it squeezes the vein like a pump. Right now it is not squeezing.', src: ['OXH', 'NHLBI-VV'] },
    { t: 'The red blood cells barely creep upward. Being still slows blood flow through the veins in the legs.', src: ['NHLBI-CAUSES'] },
    { t: 'The vein looks wide and full. Slow blood can pool in the deep veins of the leg.', src: ['NHLBI-CAUSES', 'NHLBI-VV', 'OXH'] },
    { t: 'The one-way valves still open and close to keep blood flowing toward the heart. No clot sits on the wall yet.', src: ['NHLBI-VV', 'OXH'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor explains that being still slows the flow of blood through the leg veins.', src: ['NHLBI-CAUSES'] },
      { t: 'Slow blood can pool in the deep veins of the leg, and slow, pooled blood makes a clot more likely to form.', src: ['NHLBI-CAUSES', 'NHLBI-PREVENT', 'NHLBI-VV'] },
      { t: 'A care team may ask a person to move around as soon as possible after surgery.', src: ['NHLBI-PREVENT'] },
      { t: 'The care team can now help Dev get up and walk a little.' }
    ],
    insetLabel: "the doctor's sketch of the calf vein"
  },
  tools: [{
    id: 'walk', label: 'Walk a little with the care team', hint: "the care team's call", requires: 'doctor', once: true, energy: 1,
    use(s, api) {
      s.sub.walk = true; api.anim('walk'); api.sfx('good');
      return [
        { t: 'Walking makes the calf muscle tighten again and again.', src: ['NHLBI-VV'], cls: 'fact' },
        { t: 'Helping the blood circulate makes it harder for clots to form.', src: ['NHLBI-PREVENT'], cls: 'good' }
      ];
    },
    // Game rule: once Dev is walking, the pooling falls a little each day.
    daily(s) { s.trouble -= 4; return []; }
  }],
  call: {
    label: 'Name the trouble', q: 'What is the trouble in the deep vein of Dev\'s calf?',
    options: [
      { label: 'A still leg: the blood is slowing and pooling', correct: true, why: 'Right. With the leg still, the calf muscle is not squeezing the vein. Being still slows blood flow, slow blood can pool in the deep veins, and that makes a clot more likely.', src: ['OXH', 'NHLBI-CAUSES', 'NHLBI-PREVENT'] },
      { label: 'A clot has broken loose and gone to the lungs', why: 'Not this time. That is a pulmonary embolism: a clot breaks loose and travels through the bloodstream to the lungs. Your scouts found no clot.', src: ['NHLBI-VTE'] },
      { label: 'The calf muscle is squeezing too hard', why: 'Not this time. A squeeze from the calf muscle pushes blood up toward the heart. Here the muscle is at rest.', src: ['OXH', 'NHLBI-VV'] }
    ],
    right: 'Your crew knows what to do now: keep the blood moving. The pump crew works twice as hard.'
  },
  events: [
    { t: 'A late night on the ward. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Dev lies still all afternoon. Being still slows blood flow through the leg veins. Pooling goes up.', src: ['NHLBI-CAUSES'], fx: s => { s.trouble += 6; } },
    { t: 'Dev sits in a chair for a long time. Sitting for a long time is another cause of slow blood flow. Pooling goes up.', src: ['CDC-RISK', 'MLP-DVT'], fx: s => { s.trouble += 5; } },
    { t: 'The one-way valves close as the muscle relaxes, so the blood does not flow back down.', src: ['NHLBI-VV', 'OXH'] }
  ],
  win: [{ t: 'The blood in the deep vein is moving again, and the pooling meter is down to zero. Your pump crew rests.' }, { t: 'Blood that keeps moving makes it harder for clots to form.', src: ['NHLBI-PREVENT'] }],
  lose: [{ t: 'The blood has pooled too long, and slow, pooled blood makes a clot more likely to form. The care team checks on Dev.', src: ['NHLBI-CAUSES', 'NHLBI-PREVENT'] }],
  time: [{ t: 'Day ten, and the blood in Dev\'s calf is still slow. The care team checks on Dev.' }],
  debrief: [
    { t: 'Veins carry blood from the leg back up to the heart, at low pressure and against gravity. One-way valves keep it flowing toward the heart.', src: ['OXH', 'NHLBI-VV'] },
    { t: 'When the calf muscle tightens, it squeezes the deep veins like a pump and pushes blood up. When it relaxes, the valves keep the blood from flowing back down. Walking makes the calf tighten again and again.', src: ['OXH', 'NHLBI-VV'] },
    { t: 'When a leg stays still for a long time, such as in bed after surgery or sitting on a long trip, the blood in the leg veins slows.', src: ['CDC-RISK', 'CDC-YB', 'NHLBI-CAUSES'] },
    { t: 'Slow blood can pool in the deep veins, and that makes a clot more likely to form.', src: ['NHLBI-CAUSES', 'NHLBI-PREVENT'] },
    { t: 'A clot in a deep vein is deep vein thrombosis (DVT). It usually forms in the lower leg, thigh or pelvis. It is made of long protein strands that clump with platelets and red blood cells.', src: ['NHLBI-DVT', 'NHLBI-CAUSES'] },
    { t: 'A clot can break loose and travel in the bloodstream to the lungs: a pulmonary embolism.', src: ['NHLBI-VTE'] },
    { t: 'Blood that keeps moving makes it harder for clots to form, which is why a care team may ask a person to move around as soon as possible after surgery.', src: ['NHLBI-PREVENT'] }
  ]
});
})();
