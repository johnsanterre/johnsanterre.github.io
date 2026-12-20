// Text-first draft (GUIDE.md, "Text-first drafts"): Mia's broken arm (how a broken bone heals).
// Facts come only from ../../fracture-healing/SOURCES.md. No scenes and no doctor.inset yet.
(function () {
const C = Trail.C;

const SOURCES = {
  'NIAMS-B': { t: 'Health Lesson: Learning About Bones', org: 'National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIH)', date: 'last updated June 2025', sec: 'broken bones, remodelling, parts of a bone', url: 'https://www.niams.nih.gov/health-topics/educational-resources/health-lesson-learning-about-bones' },
  'AAOS-FX': { t: 'Fractures (Broken Bones)', org: 'OrthoInfo, American Academy of Orthopaedic Surgeons', date: '2025', url: 'https://www.orthoinfo.org/en/diseases--conditions/fractures-broken-bones/' },
  'AAOS-HEAL': { t: 'How Broken Bones Heal (video page)', org: 'OrthoInfo, American Academy of Orthopaedic Surgeons', date: 'no date on the page', url: 'https://www.orthoinfo.org/en/recovery/fracture-healing-video/' },
  'AAOS-NU': { t: 'Nonunions', org: 'OrthoInfo, American Academy of Orthopaedic Surgeons', date: '2023', sec: 'Bone Healing', url: 'https://www.orthoinfo.org/en/diseases--conditions/nonunions/' },
  'MLP-FX': { t: 'Fractures (health topic)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2024-05-14', sec: 'Summary', url: 'https://medlineplus.gov/fractures.html' }
};

Trail.addCase({
  id: 'fracture', order: 250, group: 'Drafts', draft: true,
  title: "Mia's broken arm",
  place: 'The broken forearm bone',
  patient: { name: 'Mia', age: 9, hair: C.brown, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Break', start: 30, max: 100, growth: 5, rate: 0.1 },
  crew: { name: 'Healing cells', start: 4, power: 4, passive: 1, verb: 'Send the healing cells',
    fact: { t: 'The blood clot around a break protects it and brings the cells that will heal it.', src: ['NIAMS-B'] },
    text: 'Your healing cells get to work on the callus around the break.' },
  energy: { name: "Mia's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Mia rests for a day. Energy comes back, and one more healing cell joins your crew.',
  status(s) {
    if (s.trouble > 45) return [{ t: 'The area around the break is swollen, bruised and tender.', src: ['AAOS-FX'] }];
    if (s.trouble > 20) return [{ t: "Mia's arm is in a cast. A cast holds the broken ends in the right place while they heal.", src: ['AAOS-FX'] }];
    return [{ t: "Mia's arm hardly hurts now, but the bone is not solid yet. Pain usually stops long before a broken bone is solid enough for everyday use.", src: ['AAOS-FX'] }];
  },
  intro: [
    { scene: 'main', t: [
      { t: 'Mia, age nine, fell off the climbing frame. Her forearm hurts, and she cannot move it well.', src: ['AAOS-FX'] },
      { t: 'A bone in her forearm has broken all the way through. A broken bone is also called a fracture.', src: ['NIAMS-B'], cls: 'fact' },
      { t: 'Many breaks are very painful and make it hard to move the injured part.', src: ['AAOS-FX'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'You are Captain Callie. You lead a crew of healing cells, brought to the break by the blood.', src: ['NIAMS-B'] },
      { t: 'In this game each day stands for a stretch of healing. Most broken bones heal within a few months.', src: ['NIAMS-B'], cls: 'fact' },
      { t: 'Find out what is happening at the break, help it heal, and make the call.' }] }
  ],
  clues: [
    { t: 'Blood has formed a clot around the break. The clot protects the break and brings the cells that will heal it.', src: ['NIAMS-B'] },
    { t: 'A healing zone called a callus is forming around the break. At first the callus is soft.', src: ['NIAMS-B'] },
    { t: 'Blood is coming back to the bone. It brings oxygen and other things the healing bone needs, and the blood supply usually returns on its own.', src: ['AAOS-NU'] },
    { t: 'Threads of new bone are growing from both sides of the break toward each other. The callus gets harder and stronger as the bone heals.', src: ['AAOS-HEAL', 'NIAMS-B'] }
  ],
  doctor: {
    texts: [
      { t: "The doctor checks Mia's cast. A cast holds the broken ends in the right place while they heal.", src: ['AAOS-FX'] },
      { t: 'The broken pieces have to be kept from moving out of place until they heal.', src: ['AAOS-NU'], cls: 'fact' },
      { t: 'How long the cast stays on depends on the type of break and which bone is broken. The doctor says when it can come off.', src: ['MLP-FX'] },
      { t: 'Most broken bones heal within a few months. Some take longer, up to a year.', src: ['NIAMS-B', 'AAOS-HEAL', 'AAOS-FX'] }
    ]
  },
  call: {
    label: 'Name what is happening', q: "What is happening at the break in Mia's arm?",
    options: [
      { label: 'It is healing in stages: a clot, then a callus, then new bone', correct: true, why: 'Right. A clot forms first, then a soft callus that grows harder and stronger, while threads of new bone grow in from both sides.', src: ['NIAMS-B', 'AAOS-HEAL'] },
      { label: 'It stopped hurting, so the bone is already solid', why: 'Not this time. Pain usually stops long before a broken bone is solid enough for everyday use.', src: ['AAOS-FX'] },
      { label: 'Bone grows back by itself, so it does not matter if the ends move', why: 'Not this time. The broken pieces have to be kept from moving out of place until they heal. That is what the cast is for.', src: ['AAOS-NU', 'AAOS-FX'] }
    ],
    right: 'Your crew knows what stage the break is in. Healing cells work twice as hard.'
  },
  events: [
    { t: 'Mia stays up late reading. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Mia takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Mia knocks her cast on a door frame. The cast holds the broken ends in place.', src: ['AAOS-FX'] },
    { t: 'More blood reaches the break, bringing what the healing bone needs. Healing cells +1.', src: ['AAOS-NU'], fx: s => { s.crew += 1; } },
    { t: 'Her friends draw a dragon on the cast. Nothing else happens.' },
    { t: 'The callus around the break is a little harder today.', src: ['NIAMS-B'], when: s => s.clueI >= 2, fx: s => { s.trouble -= 3; } }
  ],
  win: [{ t: 'Threads of new bone have met across the break, and the break has closed. The doctor will say when the cast can come off.', src: ['AAOS-HEAL', 'MLP-FX'] }],
  lose: [{ t: 'The break is not closing in this game. Mia goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the break has not closed yet. Mia goes back to the doctor.' }],
  debrief: [
    { t: 'A broken bone is also called a fracture. It can go through part of the bone or all the way through.', src: ['NIAMS-B'] },
    { t: 'First, blood forms a clot around the break. The clot protects the break and brings the cells that will heal it.', src: ['NIAMS-B'] },
    { t: 'Next, a healing zone called a callus forms around the break. At first the callus is soft, and it gets harder and stronger as the bone heals.', src: ['NIAMS-B'] },
    { t: 'Blood brings oxygen and other things the healing bone needs, and the blood supply to the bone usually comes back on its own.', src: ['AAOS-NU'] },
    { t: 'Threads of new bone grow from both sides of the break toward each other. The break closes, and the callus is absorbed.', src: ['AAOS-HEAL'] },
    { t: 'The broken pieces have to be kept from moving out of place until they heal. A cast holds the broken ends in the right place.', src: ['AAOS-NU', 'AAOS-FX'] },
    { t: 'Pain usually stops long before the bone is solid enough for everyday use.', src: ['AAOS-FX'] },
    { t: 'Bone rebuilds itself all the time: old bone is broken down and new bone is made to replace it. This is called remodelling.', src: ['NIAMS-B'] },
    { t: 'Most broken bones heal within a few months. Some take longer, up to a year. The doctor says when the cast can come off.', src: ['NIAMS-B', 'AAOS-HEAL', 'AAOS-FX', 'MLP-FX'] }
  ],
  realLife: 'In real life, the doctor decides when the cast comes off. This game only shows how the body works.'
});
})();
