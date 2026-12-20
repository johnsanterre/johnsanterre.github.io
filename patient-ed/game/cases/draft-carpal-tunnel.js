// Draft case (text first, pictures later): Rosa's tingling fingers (carpal tunnel syndrome).
// Facts come only from ../../carpal-tunnel/SOURCES.md.
(function () {
const C = Trail.C;

const SOURCES = {
  AAOS: { t: 'Carpal Tunnel Syndrome (OrthoInfo)', org: 'American Academy of Orthopaedic Surgeons', date: 'published 2022-03-30', sec: 'Anatomy; Description; Cause; Symptoms; Nonsurgical Treatment (bracing sentence only)', url: 'https://www.orthoinfo.org/en/diseases--conditions/carpal-tunnel-syndrome/' },
  MLP: { t: 'Carpal Tunnel Syndrome', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2024-01-10', sec: 'What is carpal tunnel syndrome?; symptoms', url: 'https://medlineplus.gov/carpaltunnelsyndrome.html' },
  NIAMS: { t: 'Carpal Tunnel Syndrome: Overview, Symptoms, & Causes', org: 'National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIH)', date: 'reviewed December 2023', sec: 'Overview; Symptoms; Causes', url: 'https://www.niams.nih.gov/health-topics/carpal-tunnel-syndrome' },
  NHS: { t: 'Carpal tunnel syndrome', org: 'NHS', date: 'reviewed 2024-04-17', sec: 'overview; Symptoms; What causes carpal tunnel syndrome', url: 'https://www.nhs.uk/conditions/carpal-tunnel-syndrome/' }
};

Trail.addCase({
  id: 'carpal-tunnel', order: 220, group: 'Drafts', draft: true,
  title: "Rosa's tingling fingers",
  place: 'The carpal tunnel in the wrist',
  patient: { name: 'Rosa', age: 45, hair: C.brown, shirt: C.dgreen },
  sources: SOURCES,
  meter: { name: 'Pressure', start: 30, max: 100, growth: 5, rate: 0.1 },
  crew: { name: 'Scouts', start: 4, power: 4, passive: 1, verb: 'Send the scouts',
    text: 'Your scouts work along the nerve in the tunnel. In this game, that brings the Pressure meter down.' },
  energy: { name: "Rosa's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Rosa rests for a day. Energy comes back, and one more scout joins your crew.',
  status: () => [
    { t: 'Rosa has numbness and tingling in her thumb, index and middle fingers.', src: ['MLP'] },
    { t: 'It often wakes her at night.', src: ['AAOS', 'MLP', 'NHS'] }
  ],
  intro: [
    { scene: 'main', t: [
      { t: 'Rosa, age forty-five, has numbness and tingling in her thumb, index and middle fingers.', src: ['MLP'] },
      { t: 'It comes when she holds a phone or drives, and it often wakes her at night.', src: ['AAOS', 'MLP', 'NHS'] }] },
    { scene: 'main', t: [
      { t: 'You lead the Trail crew, a team of tiny scouts. You are a game crew, not part of the body.' },
      { t: 'The median nerve runs from the forearm, through the wrist, into the palm of the hand.', src: ['NIAMS'], cls: 'fact' },
      { t: 'Your scouts follow it down to the base of the palm. Find out what is pressing on it, and make the call.' }] }
  ],
  clues: [
    { t: 'The carpal tunnel is a narrow passage about an inch wide. Small wrist bones form its floor and sides, and a tough ligament is its roof.', src: ['AAOS'] },
    { t: 'The median nerve runs through it with nine tendons that bend the fingers and thumb. The walls are stiff, so the tunnel has little room to stretch.', src: ['AAOS'] },
    { t: 'The lining around the tendons (the synovium) has swollen. The tunnel can hardly stretch, so the swelling presses on the nerve.', src: ['AAOS', 'NHS'] },
    { t: "The pressure reduces the nerve's blood supply. The squeezed nerve brings numbness, tingling and pain, mainly in the thumb, index, middle and ring fingers.", src: ['AAOS', 'MLP'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor asks Rosa where she feels it.' },
      { t: 'She feels numbness and tingling mainly in the thumb, index, middle and ring fingers.', src: ['AAOS', 'MLP'] },
      { t: 'The median nerve gives feeling to the thumb, index and middle fingers and half the ring finger, but not the little finger.', src: ['AAOS', 'NIAMS'] },
      { t: 'The doctor will decide what Rosa needs.' }
    ],
    insetLabel: 'where the median nerve gives feeling'
  },
  call: {
    label: 'Name the trouble', q: "What is pressing on the nerve in Rosa's wrist?",
    options: [
      { label: 'Swollen lining around the tendons in the carpal tunnel', correct: true, why: 'Right. The lining around the tendons has swollen inside a tunnel that can hardly stretch, so it presses on the median nerve.', src: ['AAOS', 'NHS'] },
      { label: 'Trouble with a nerve for the little finger', why: 'Not this time. Rosa feels it in the thumb and first fingers. The median nerve gives feeling there, and not to the little finger.', src: ['AAOS', 'NIAMS'] },
      { label: 'Only the bent wrist', why: 'Not the whole story. Holding the wrist bent far forward or far back for a long time can raise the pressure on the nerve, but your scouts found the lining around the tendons swollen.', src: ['AAOS'] }
    ],
    right: 'Your scouts know what they are up against now. They work twice as hard.'
  },
  events: [
    { t: 'Rosa drives for a long time with her wrist bent. Holding the wrist bent for a long time can raise the pressure on the nerve. Pressure +6.', src: ['AAOS'], fx: s => { s.trouble += 6; } },
    { t: 'A long phone call with the wrist bent, and Rosa\'s fingers tingle. Pressure +4.', src: ['AAOS', 'MLP', 'NIAMS'], fx: s => { s.trouble += 4; } },
    { t: 'Rosa sleeps with her wrists bent, and the tingling wakes her. Energy −1.', src: ['AAOS', 'MLP'], fx: s => { s.energy -= 1; } },
    { t: "Rosa's wrist rests straight for a while. With the wrist straight, the pressure on the nerve is lower. Pressure −3.", src: ['AAOS', 'NHS'], fx: s => { s.trouble -= 3; } },
    { t: 'A quiet afternoon. Energy +2.', fx: s => { s.energy += 2; } }
  ],
  win: [{ t: 'The pressure on the nerve is down in this game. Your scouts head back up the forearm.' }],
  lose: [{ t: 'The pressure is rising faster than your scouts can keep up. Rosa goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the pressure is still there. Rosa goes back to the doctor.' }],
  debrief: [
    { t: 'The carpal tunnel is a narrow passage about an inch wide. Small wrist bones form its floor and sides, and a tough ligament is its roof.', src: ['AAOS'] },
    { t: 'The median nerve runs through it with nine tendons that bend the fingers and thumb. The walls are stiff, so the tunnel has little room to stretch.', src: ['AAOS'] },
    { t: 'This nerve gives feeling to the thumb, index and middle fingers and half the ring finger, but not the little finger.', src: ['AAOS', 'NIAMS'] },
    { t: 'In carpal tunnel syndrome, the lining around the tendons (the synovium) can swell. The tunnel can hardly stretch, so the swelling presses on the nerve.', src: ['AAOS', 'NHS'] },
    { t: "The pressure reduces the nerve's blood supply, and the squeezed nerve brings numbness, tingling and pain, mainly in the thumb, index, middle and ring fingers.", src: ['AAOS', 'MLP'] },
    { t: 'Holding the wrist bent far forward or far back for a long time can raise the pressure on the nerve. With the wrist straight, the pressure on the nerve is lower.', src: ['AAOS', 'NHS'] },
    { t: 'Many people sleep with their wrists bent, so symptoms often wake them at night.', src: ['AAOS', 'MLP', 'NHS'] }
  ]
});
})();
