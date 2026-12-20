// Draft case (text first, no pictures yet): Rosa's low oxygen (pneumonia fills the air sacs, so less oxygen gets into the blood).
// Facts come from ../../oxygen-into-blood/SOURCES.md only. Notes: ../notes/draft-oxygen.md.
(function () {
const C = Trail.C;

const SOURCES = {
  'NHLBI-L': { t: 'How the Lungs Work: The Respiratory System', org: 'National Heart, Lung, and Blood Institute (NIH)', date: 'last updated 24 Mar 2022', sec: 'airways; alveoli; blood vessels and capillaries', url: 'https://www.nhlbi.nih.gov/health/lungs/respiratory-system' },
  'NHLBI-H': { t: 'How the Heart Works: How Blood Flows through the Heart', org: 'NHLBI (NIH)', date: 'last updated 25 Jun 2025', sec: 'the pulmonary artery, pulmonary veins, aorta', url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow' },
  SEER: { t: 'Bronchi, Bronchial Tree, & Lungs (SEER Training Modules)', org: 'National Cancer Institute (NIH), SEER Program', date: 'undated web module, cited 20 Dec 2026', sec: 'alveoli', url: 'https://training.seer.cancer.gov/anatomy/respiratory/passages/bronchi.html' },
  'NHS-GAS': { t: 'Normal Gas Exchange (Stenson B, checked by Quine D)', org: 'NHS Scotland, Right Decisions service', date: '1 May 2024', sec: '"Oxygenation"', url: 'https://www.rightdecisions.scot.nhs.uk/media/knpjfyrf/normal-gas-exchange-1-5-34.pdf' },
  'MLP-HB': { t: 'Hemoglobin Test', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'last updated 27 Oct 2024', sec: '"What is a hemoglobin test?"', url: 'https://medlineplus.gov/lab-tests/hemoglobin-test/' },
  'MLP-HBA2': { t: 'HBA2 gene', org: 'MedlinePlus Genetics, National Library of Medicine (NIH)', date: 'last updated 2 Dec 2022', sec: '"Normal Function"', url: 'https://medlineplus.gov/genetics/gene/hba2/' },
  'NHLBI-PN': { t: 'Pneumonia: What Is Pneumonia?', org: 'NHLBI (NIH)', date: 'last updated 24 Mar 2022', sec: 'opening paragraph', url: 'https://www.nhlbi.nih.gov/health/pneumonia' },
  'MLP-ABS': { t: 'Abscess', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'last updated 12 Oct 2024', sec: 'summary', url: 'https://medlineplus.gov/abscess.html' },
  'NHLBI-PNDX': { t: 'Pneumonia: Diagnosis', org: 'NHLBI (NIH)', date: 'last updated 24 Mar 2022', sec: '"Pulse oximetry"', url: 'https://www.nhlbi.nih.gov/health/pneumonia/diagnosis' }
};

Trail.addCase({
  id: 'oxygen', order: 210, group: 'Drafts', draft: true,
  title: "Rosa's low oxygen",
  place: 'An air sac in the lung',
  patient: { name: 'Rosa', age: 58, hair: C.brown, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Fluid in the sacs', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 1, verb: 'Send the helpers',
    text: 'Your helpers bail fluid out of the air sacs so air can get back in. (They are game characters, not parts of the body.)' },
  energy: { name: "Rosa's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Rosa rests for a day. Energy comes back, and one more helper joins your crew.',
  status: () => [{ t: 'The pulse oximeter on Rosa\'s finger measures how much oxygen is in her blood. Today the reading is low.', src: ['NHLBI-PNDX'] }],
  intro: [
    { scene: 'main', t: [
      { t: 'Rosa, age 58, feels unwell. A small sensor on her finger, a pulse oximeter, measures how much oxygen is in her blood, and the reading is low.', src: ['NHLBI-PNDX'] },
      { t: 'Air you breathe in travels down the airways into tiny air sacs. The lungs have about 150 million of them.', src: ['NHLBI-L'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'You are Scout Wren. You and your crew of helpers are small enough to ride the air into the lungs. You are game characters, not parts of the body.' },
      { t: 'The air sac wall is made of flat cells, with tiny blood vessels (capillaries) inside it. Blood arrives from the heart low in oxygen and carrying carbon dioxide, a waste gas.', src: ['SEER', 'NHLBI-L', 'NHLBI-H'], cls: 'fact' },
      { t: 'Your crew waits by one air sac deep in Rosa\'s lung. Find out why less oxygen is getting into her blood, keep the trouble in check, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close, many air sacs are not filled with air. They are filled with fluid or pus.', src: ['NHLBI-PN'] },
    { t: 'The pus is a mixture of white blood cells, germs and dead tissue.', src: ['MLP-ABS'] },
    { t: 'Oxygen gets into the blood where an air sac holds air. In this sac, only a small pocket of air is left.', src: ['NHS-GAS'] },
    { t: 'The red cells leaving this wall are a less bright red. Oxygen on hemoglobin is what makes blood bright red.', src: ['MLP-HBA2'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor checks the small sensor on Rosa\'s finger, a pulse oximeter. It measures how much oxygen is in her blood.', src: ['NHLBI-PNDX'] },
      { t: 'Hemoglobin, an iron-rich protein in the red blood cells, carries oxygen from the lungs to the rest of the body.', src: ['MLP-HB'] },
      { t: 'The doctor can now talk with you about what comes next.' }
    ],
    insetLabel: 'the pulse oximeter'
  },
  call: {
    label: 'Make the call', q: 'Why is less oxygen getting into Rosa\'s blood?',
    options: [
      { label: 'Pneumonia: the air sacs are filled with fluid or pus', correct: true, why: 'Right. Pneumonia is an infection that affects one or both lungs. The air sacs fill with fluid or pus, and pneumonia can keep the lungs from getting enough oxygen into the blood.', src: ['NHLBI-PN', 'NHLBI-PNDX'] },
      { label: 'The blood has stopped moving past the wall', why: 'Not this time. Your scouts saw the blood moving. Blood low in oxygen keeps arriving as the filled blood moves on, and that keeps the difference going.', src: ['NHS-GAS'] },
      { label: 'Nothing: a healthy air sac', why: 'Not this time. A healthy air sac is filled with air, and oxygen passes quickly through its wall into the blood. These sacs hold fluid.', src: ['NHLBI-L', 'SEER', 'NHS-GAS'] }
    ],
    right: 'Your crew knows what it is up against now. Helpers work twice as hard.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Another air sac fills up with fluid. Fluid +6.', src: ['NHLBI-PN'], fx: s => { s.trouble += 6; } },
    { t: 'Carbon dioxide moves from the blood into the air inside the sacs, and the airways carry it out of the lungs.', src: ['NHLBI-L'] },
    { t: 'Blood low in oxygen keeps arriving from the heart. Where a sac holds air, oxygen moves from the air into the blood.', src: ['NHLBI-L', 'NHS-GAS'] },
    { t: 'One more helper rides a breath down the airway. Helpers +1.', fx: s => { s.crew += 1; } }
  ],
  win: [{ t: 'The air sacs hold air again, and the red cells leave the wall bright red. Your crew rides a breath back out.' }],
  lose: [{ t: 'The fluid is filling the air sacs faster than your crew can keep up. Rosa goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the air sacs still hold fluid. Rosa goes back to the doctor.' }],
  debrief: [
    { t: 'Air travels down the airways into tiny air sacs. The air sac wall is made of flat cells, with tiny blood vessels inside it.', src: ['NHLBI-L', 'SEER'] },
    { t: 'Oxygen passes quickly through the wall, from the air, where there is more, into the blood, where there is less. Carbon dioxide moves the other way, into the air.', src: ['SEER', 'NHS-GAS', 'NHLBI-L'] },
    { t: 'Hemoglobin, a protein in each red blood cell, picks up the oxygen: up to four molecules on each one. Oxygen on hemoglobin makes the blood bright red.', src: ['MLP-HB', 'MLP-HBA2'] },
    { t: 'The blood goes back to the heart, which pumps it through the aorta to the whole body.', src: ['NHLBI-H', 'MLP-HB'] },
    { t: 'Pneumonia is an infection that affects one or both lungs. The air sacs fill up with fluid or pus.', src: ['NHLBI-PN'] },
    { t: 'Oxygen gets into the blood where an air sac holds air. With fluid in the sacs, pneumonia can keep the lungs from getting enough oxygen into the blood.', src: ['NHS-GAS', 'NHLBI-PN', 'NHLBI-PNDX'] },
    { t: 'A pulse oximeter, a small sensor on a finger or ear, measures how much oxygen is in the blood.', src: ['NHLBI-PNDX'] }
  ]
});
})();
