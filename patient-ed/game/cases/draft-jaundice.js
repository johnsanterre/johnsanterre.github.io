// Draft case (text first, pictures later): Baby Leo's yellow skin (newborn jaundice).
// Facts come from ../../newborn-jaundice/SOURCES.md only. Notes and the sentence table: ../notes/draft-jaundice.md.
(function () {
const C = Trail.C;

const SOURCES = {
  NHS: { t: 'Jaundice in babies', org: 'NHS (nhs.uk)', date: 'page last reviewed 2026-03-24', url: 'https://www.nhs.uk/conditions/jaundice-newborn/' },
  CDC: { t: 'What are Jaundice and Kernicterus?', org: 'Centers for Disease Control and Prevention', date: 'last reviewed 2020-12-08 (CDC archive copy)', url: 'https://archive.cdc.gov/www_cdc_gov/ncbddd/jaundice/facts.html' },
  MLP: { t: 'Bilirubin Blood Test', org: 'MedlinePlus Medical Tests (NLM, NIH)', date: 'updated 2024-10-27', url: 'https://medlineplus.gov/lab-tests/bilirubin-blood-test/' },
  UHS: { t: 'Neonatal jaundice: information for parents and carers', org: 'University Hospital Southampton NHS Foundation Trust', date: 'leaflet 3680, version 1, May 2024', url: 'https://www.uhs.nhs.uk/Media/UHS-website-2019/Patientinformation/Neonatal/Neonatal-jaundice-3680-PIL.pdf' },
  HEY: { t: 'Jaundice in the Newborn Baby', org: 'Hull University Teaching Hospitals NHS Trust', date: 'leaflet HEY006/2026, updated 2026-10-31', url: 'https://www.hey.nhs.uk/patient-leaflet/jaundice-newborn-baby/' },
  WORCS: { t: 'Jaundice, Phototherapy and your baby', org: 'Worcestershire Acute Hospitals NHS Trust', date: 'version 1, undated', url: 'https://www.worcsacute.nhs.uk/leaflets/jaundice-phototherapy-and-your-baby/' },
  OXF: { t: 'Jaundice home phototherapy', org: 'Oxford Health NHS Foundation Trust', date: 'leaflet OH 004.25 (2025)', url: 'https://www.oxfordhealth.nhs.uk/wp-content/uploads/sites/44/2025/02/OH-004.25-Community-Childrens-Nursing-Hospital-at-Home-Team-Jaundice-Home-Phototherapy-Leaflet-FINAL.pdf' }
};

Trail.addCase({
  id: 'jaundice', order: 260, group: 'Drafts', draft: true,
  title: "Baby Leo's yellow skin",
  place: "A newborn's blood and liver",
  patient: { name: 'Leo', age: '3 days old', hair: C.brown, shirt: C.cyan },
  sources: SOURCES,
  meter: { name: 'Bilirubin', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Liver crew', start: 4, power: 4, passive: 1, verb: 'Send the liver crew',
    fact: { t: 'The liver removes bilirubin from the blood and passes it out through the bile ducts in bile. It leaves the body in the stool (poo).', src: ['MLP', 'UHS'] },
    text: 'Your crew pulls bilirubin out of the blood as it passes through the liver.' },
  energy: { name: "Leo's energy", start: 6, max: 8 },
  days: 10,
  restLabel: 'Feed and sleep',
  restText: 'Leo feeds and sleeps. Energy comes back, and one more helper joins the liver crew.',
  status: (s) => [{ t: "Leo is three days old. His skin and the whites of his eyes look yellow.", src: ['NHS', 'CDC'] }]
    .concat(s.trouble >= 70 ? [{ t: 'The yellow has spread down to his belly, arms and legs. It moves down the body as the level gets higher.', src: ['CDC'], cls: 'bad' }] : []),
  intro: [
    { t: [
      { t: 'Leo is three days old. His skin and the whites of his eyes have turned yellow.', src: ['NHS', 'CDC'] },
      { t: 'In a newborn, the yellow is most noticeable at around three days old.', src: ['NHS'], cls: 'fact' },
      { t: "Leo's yellow did not start in his first 24 hours." }] },
    { t: [
      { t: 'You lead the liver crew.' },
      { t: "Before birth, the mother's liver removed bilirubin for the baby. After birth, the baby's own liver must do it.", src: ['CDC'], cls: 'fact' },
      { t: 'Find out where the yellow comes from, keep it in check, and make the call.' }] }
  ],
  clues: [
    { t: 'Up close in the blood, old red blood cells are being broken down. Each one leaves a yellow substance called bilirubin.', src: ['MLP', 'OXF'] },
    { t: 'A newborn has a high number of red blood cells, broken down and replaced often, so a lot of bilirubin is made.', src: ['UHS'] },
    { t: "Leo's liver is not fully developed yet, so it is less effective at removing bilirubin from the blood.", src: ['UHS', 'WORCS'] },
    { t: 'The yellow started on his face and has moved to his chest. It moves down the body as the bilirubin level gets higher.', src: ['CDC'] }
  ],
  doctor: {
    texts: [
      { t: "The doctor looks at Leo's skin and the whites of his eyes." },
      { t: 'High bilirubin levels can lead to brain damage, so newborns are often tested as a precaution.', src: ['MLP'] },
      { t: 'Newborn jaundice is usually harmless, and it usually goes by about 2 weeks without treatment.', src: ['NHS', 'UHS'] },
      { t: 'Yellow that starts in the first 24 hours, or lasts past 2 weeks, can be a sign of another condition, so doctors look for its cause.', src: ['UHS'], cls: 'bad' },
      { t: 'The doctor can now talk with you about a special blue light.' }
    ]
  },
  tools: [{
    id: 'light', label: 'Blue light', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.light = true; api.sfx('event');
      return [
        { t: 'Leo lies under a special blue light, undressed apart from a nappy so the light reaches as much skin as possible. His eyes are covered.', src: ['UHS', 'WORCS'] },
        { t: 'The light changes the bilirubin in the blood into a form the liver can break down more easily.', src: ['UHS'], cls: 'fact' },
        { t: 'The body then passes it out. Plenty of urine (wee) helps the bilirubin leave the body.', src: ['HEY'], cls: 'fact' },
        { t: 'It is a special light, not sunlight. Sunlight is not a safe way to treat jaundice.', src: ['HEY', 'CDC'], cls: 'fact' }
      ];
    },
    daily(s) { s.trouble -= Math.min(s.trouble, 10); return []; }
  }],
  call: {
    label: 'Name the cause', q: "Why has Leo's skin turned yellow?",
    options: [
      { label: 'Bilirubin is building up faster than his young liver can remove it', correct: true, why: 'Right. A newborn makes a lot of bilirubin, and a liver that is not fully developed is less effective at removing it, so it builds up in the blood.', src: ['UHS', 'WORCS', 'CDC'] },
      { label: 'He has too few red blood cells', why: 'Not this time. A newborn has a high number of red blood cells, broken down and replaced often, so a lot of bilirubin is made.', src: ['UHS'] },
      { label: 'His liver is not working at all', why: 'Not quite. His liver is working, but it is not fully developed yet, so it is less effective at removing bilirubin.', src: ['UHS', 'WORCS'] }
    ],
    right: 'Your crew knows what it is up against now. The liver crew works twice as hard.'
  },
  events: [
    { t: 'Leo feeds well, and wet nappies and stools follow. Passing waste also removes bilirubin from the blood. Bilirubin −5.', src: ['CDC', 'UHS'], fx: s => { s.trouble -= 5; } },
    { t: 'Frequent, effective feeding helps the baby\'s liver remove bilirubin from the blood. Leo feeds often today. Liver crew +1.', src: ['UHS'], fx: s => { s.crew += 1; } },
    { t: 'Jaundice can make a baby less wakeful, and so less ready to feed. A sleepy day. Energy −1.', src: ['HEY', 'WORCS'], fx: s => { s.energy -= 1; } },
    { t: 'More old red blood cells are broken down today, and each one leaves bilirubin behind. Bilirubin +6.', src: ['MLP', 'UHS'], fx: s => { s.trouble += 6; } },
    { t: 'The liver keeps developing. By the time a baby is about 2 weeks old, the liver is more effective at processing bilirubin. Liver crew +1.', src: ['OXF', 'NHS'], when: s => s.day >= 5, fx: s => { s.crew += 1; } },
    { t: 'A fussy night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long, cosy nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Grandpa hums a song over the cot. Leo yawns. Nothing else happens.' }
  ],
  win: [
    { t: 'The bilirubin level falls, and the yellow fades. As the liver develops, bilirubin levels return to normal.', src: ['NHS', 'OXF'] },
    { t: 'Your crew keeps working quietly in the liver.' }
  ],
  lose: [
    { t: 'Bilirubin is building up faster than your crew can clear it.' },
    { t: 'High bilirubin levels can lead to brain damage, so newborns are often tested as a precaution.', src: ['MLP'] },
    { t: 'Leo goes back to the doctor.' }
  ],
  time: [
    { t: 'Day ten, and the yellow is still there. Leo goes back to the doctor.' },
    { t: 'Yellow that lasts past 2 weeks can be a sign of another condition, so doctors look for its cause.', src: ['UHS'] }
  ],
  debrief: [
    { t: 'Red blood cells carry oxygen. When old ones are broken down, they make a yellow substance called bilirubin.', src: ['MLP', 'OXF'] },
    { t: 'A newborn has a high number of red blood cells, broken down and replaced often, so a lot of bilirubin is made.', src: ['UHS'] },
    { t: 'The liver removes bilirubin from the blood and passes it out through the bile ducts in bile. It leaves the body in the stool (poo).', src: ['MLP', 'UHS'] },
    { t: "Before birth, the mother's liver removed bilirubin for the baby. After birth, the baby's own liver must do it.", src: ['CDC'] },
    { t: "A newborn's liver is not fully developed, so it is less effective at removing bilirubin from the blood. Bilirubin builds up, and the skin and the whites of the eyes turn yellow. This is jaundice.", src: ['UHS', 'WORCS', 'NHS', 'CDC'] },
    { t: 'Frequent, effective feeding helps the baby\'s liver remove bilirubin, and passing waste also removes it.', src: ['UHS', 'CDC'] },
    { t: 'Under a special blue light, bilirubin in the blood changes into a form the liver can break down more easily.', src: ['UHS'] },
    { t: 'Bilirubin levels usually rise over the first few days, then fall slowly over the next week or two. Newborn jaundice is usually harmless.', src: ['OXF', 'NHS'] },
    { t: 'Yellow that starts in the first 24 hours, or lasts past 2 weeks, can be a sign of another condition, so doctors look for its cause.', src: ['UHS'] }
  ],
  realLife: 'In real life, a doctor decides what a baby needs. This game only shows how the body works.'
});
})();
