// Draft case (text first, pictures later): Dan's aching leg (a slipped disc and sciatica).
// Facts come only from ../../slipped-disc-sciatica/SOURCES.md.
(function () {
const C = Trail.C;

const SOURCES = {
  AAOS: { t: 'Herniated Disk in the Lower Back (OrthoInfo)', org: 'American Academy of Orthopaedic Surgeons', date: 'page dated 2026-04-14', sec: 'opening; Anatomy of the Spine; What Is a Herniated Disk?; Causes; Symptoms; Treatment', url: 'https://www.orthoinfo.org/bodypart/back/herniated-disk-in-the-lower-back/' },
  NASS: { t: 'Diagnosis and Treatment of Lumbar Disc Herniation with Radiculopathy (Kreiner DS et al.)', org: 'North American Spine Society', date: '2012', sec: 'Section III, Definition and Natural History, p. 9', url: 'https://www.spine.org/Portals/0/Assets/Downloads/ResearchClinicalCare/Guidelines/LumbarDiscHerniation.pdf' },
  NIAMS: { t: 'Back Pain', org: 'National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIH)', date: 'reviewed February 2023', sec: 'Understanding the Anatomy of the Back; Mechanical/Structural Problems', url: 'https://www.niams.nih.gov/health-topics/back-pain' },
  MLPSCI: { t: 'Sciatica', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2024-09-16', sec: 'Summary', url: 'https://medlineplus.gov/sciatica.html' },
  NHSSCI: { t: 'Sciatica', org: 'NHS', date: 'reviewed 2024-12-03', sec: 'opening; Symptoms of sciatica; Causes of sciatica', url: 'https://www.nhs.uk/conditions/sciatica/' },
  NHSSD: { t: 'Slipped disc', org: 'NHS', date: 'reviewed 2024-04-24', sec: 'opening; Symptoms of a slipped disc', url: 'https://www.nhs.uk/conditions/slipped-disc/' }
};

Trail.addCase({
  id: 'sciatica', order: 221, group: 'Drafts', draft: true,
  title: "Dan's aching leg",
  place: 'The lower spine',
  patient: { name: 'Dan', age: 50, hair: C.grey, shirt: C.navy },
  sources: SOURCES,
  meter: { name: 'Pressure', start: 30, max: 100, growth: 5, rate: 0.1 },
  crew: { name: 'Scouts', start: 4, power: 4, passive: 1, verb: 'Send the scouts',
    text: 'Your scouts work around the squeezed nerve root. In this game, that brings the Pressure meter down.' },
  energy: { name: "Dan's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Dan rests for a day. Energy comes back, and one more scout joins your crew.',
  status: () => [
    { t: 'Dan has a sharp, shooting pain that travels from his buttock down the back of one leg.', src: ['AAOS'] },
    { t: 'His lower back hurts too, but not as much as the leg.', src: ['NHSSCI'] }
  ],
  intro: [
    { scene: 'main', t: [
      { t: 'Dan, age fifty, has a sharp, shooting pain that travels from his buttock down the back of one leg, sometimes to his foot.', src: ['AAOS', 'NHSSCI'] },
      { t: 'His leg tingles and feels numb, and his back hurts too, but not as much as the leg.', src: ['AAOS', 'NHSSCI'] }] },
    { scene: 'main', t: [
      { t: 'You lead the Trail crew, a team of tiny scouts. You are a game crew, not part of the body.' },
      { t: 'These are bones of the lower spine, called vertebrae. Nerve roots branch out through openings between them.', src: ['AAOS'], cls: 'fact' },
      { t: 'Your scouts have reached the lower back. Find out what is pressing on a nerve root, and make the call.' }] }
  ],
  clues: [
    { t: 'Between each pair of bones sits a disc, a soft cushion that acts like a shock absorber. Each disc has a tough outer ring and a soft, jelly-like center.', src: ['AAOS', 'NIAMS'] },
    { t: 'With age, discs lose water and become less flexible. In this disc, the jelly-like center has pushed all the way through a tear in the outer ring.', src: ['AAOS'] },
    { t: 'The pushed-out center squeezes a nearby nerve root, and the disc material releases chemicals that irritate the nerve.', src: ['AAOS', 'NIAMS'] },
    { t: 'Pressure on a nerve root here can cause pain, numbness or weakness in the leg, called sciatica.', src: ['AAOS'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor asks Dan where he feels it.' },
      { t: 'The pain runs from the buttock down the back of one leg, with tingling, numbness or weakness in the leg or foot.', src: ['AAOS', 'NHSSCI'] },
      { t: 'The back may hurt too, but usually not as much as the leg.', src: ['NHSSCI'] },
      { t: 'The doctor will decide what Dan needs.' }
    ],
    insetLabel: 'where Dan feels it'
  },
  call: {
    label: 'Name the trouble', q: "What is causing the pain in Dan's leg?",
    options: [
      { label: 'A slipped (herniated) disc pressing on a nerve root', correct: true, why: 'Right. The jelly-like center pushed through the outer ring. It squeezes a nearby nerve root and irritates it with chemicals, and that can cause pain, numbness or weakness in the leg, called sciatica.', src: ['AAOS'] },
      { label: 'A bulging disc that touches nothing', why: 'Not this time. A bulge can cause lower back pain, and not every slipped disc causes symptoms, but this one has pushed through and reaches a nerve root.', src: ['AAOS', 'NHSSD'] },
      { label: 'Something wrong in the leg itself', why: 'Not this time. Your scouts found the trouble at a disc in the lower back. Pressure on nerve roots there can cause pain, numbness or weakness in the legs.', src: ['AAOS'] }
    ],
    right: 'Your scouts know what they are up against now. They work twice as hard.'
  },
  events: [
    { t: 'The disc material releases more chemicals that irritate the nerve. Pressure +5.', src: ['AAOS'], fx: s => { s.trouble += 5; } },
    { t: 'The pushed-out part shrinks a little. Over time, the pushed-out part of a disc often shrinks, and the body can absorb it. Pressure −5.', src: ['NASS', 'AAOS'], fx: s => { s.trouble -= 5; } },
    { t: "Pins and needles in Dan's foot today.", src: ['NHSSCI'] },
    { t: 'A long day on his feet. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A good night of sleep. Energy +2.', fx: s => { s.energy += 2; } }
  ],
  win: [{ t: 'The nerve root is clear in this game. Your scouts climb back up the spine.' }],
  lose: [{ t: 'The pressure is rising faster than your scouts can keep up. Dan goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the nerve root is still squeezed. Dan goes back to the doctor.' }],
  debrief: [
    { t: 'Between each pair of bones in the lower spine sits a disc, a soft cushion that acts like a shock absorber. It has a tough outer ring and a soft, jelly-like center.', src: ['AAOS', 'NIAMS'] },
    { t: 'With age, discs lose water and become less flexible. The jelly-like center presses on the outer ring and can make it bulge, and this pressure may cause lower back pain.', src: ['AAOS'] },
    { t: 'The center can push all the way through a tear in the outer ring. This is a herniated, or slipped, disc. It can happen slowly with wear, or suddenly after an injury.', src: ['AAOS', 'NHSSD'] },
    { t: 'It squeezes a nearby nerve root, and the disc material releases chemicals that irritate the nerve.', src: ['AAOS', 'NIAMS'] },
    { t: 'This can cause pain, numbness or weakness in the leg, called sciatica: often a sharp, shooting pain from the buttock down the back of one leg, sometimes to the foot.', src: ['AAOS', 'NHSSCI', 'MLPSCI'] },
    { t: 'Not every slipped disc causes symptoms.', src: ['NHSSD'] },
    { t: 'Over time, the pushed-out part of a disc often shrinks, and the body can absorb it.', src: ['NASS', 'AAOS'] }
  ]
});
})();
