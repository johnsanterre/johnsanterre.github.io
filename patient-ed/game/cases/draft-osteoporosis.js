// Text-first draft (GUIDE.md, "Text-first drafts"): Ines's wrist (osteoporosis: inside spongy bone).
// Facts come only from ../../osteoporosis/SOURCES.md. No scenes and no doctor.inset yet.
(function () {
const C = Trail.C;

const SOURCES = {
  BHOF: { t: "The clinician's guide to prevention and treatment of osteoporosis (LeBoff MS et al.)", org: 'Bone Health and Osteoporosis Foundation, Osteoporosis International 33(10):2049-2102', date: '2022', sec: 'Bone remodeling; Pathogenesis of osteoporosis; Skeletal lifecycle; Fig. 3; Glossary', url: 'https://link.springer.com/article/10.1007/s00198-021-05900-y' },
  'NIAMS-OP': { t: 'Osteoporosis: Overview, Symptoms, and Causes', org: 'National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIH)', date: 'last reviewed Dec 2022', sec: 'Overview; Symptoms', url: 'https://www.niams.nih.gov/health-topics/osteoporosis' },
  'NIAMS-B': { t: 'Health Lesson: Learning About Bones', org: 'National Institute of Arthritis and Musculoskeletal and Skin Diseases (NIH)', date: 'last updated June 2025', url: 'https://www.niams.nih.gov/health-topics/kids/healthy-bones' },
  NIA: { t: 'Osteoporosis', org: 'National Institute on Aging (NIH)', date: 'content reviewed 2022-11-15', sec: 'opening; How is osteoporosis treated?', url: 'https://www.nia.nih.gov/health/osteoporosis/osteoporosis' }
};

Trail.addCase({
  id: 'osteoporosis', order: 251, group: 'Drafts', draft: true,
  title: "Ines's wrist",
  place: 'Inside spongy bone',
  patient: { name: 'Ines', age: 68, hair: C.lgrey, shirt: C.dgreen },
  sources: SOURCES,
  meter: { name: 'Open pits', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Osteoblasts', start: 4, power: 4, passive: 1, verb: 'Send the osteoblasts',
    fact: { t: 'Osteoblasts are the bone cells that make new bone. They fill the holes that osteoclasts dig in old bone.', src: ['NIAMS-B', 'BHOF'] },
    text: 'Your osteoblasts lay down new bone in the dug-out pits.' },
  energy: { name: "Ines's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Ines rests for a day. Energy comes back, and one more osteoblast joins your crew.',
  status(s) {
    const out = [{ t: "Ines's wrist is in a cast after the break." }];
    if (s.called) out.push({ t: 'With age, old bone is broken down faster than new bone is made.', src: ['NIAMS-B'] });
    if (s.sub.med) out.push({ t: 'A medicine is in play. Some medicines slow bone loss; others help rebuild bone.', src: ['NIA'] });
    return out;
  },
  intro: [
    { scene: 'main', t: [
      { t: 'Ines, age 68, tripped and fell from standing height. She put out her hand, and her wrist broke.' },
      { t: 'She had felt nothing wrong with her bones before the fall.' }] },
    { scene: 'main', t: [
      { t: 'You are Captain Bram, an osteoblast, a bone-building cell.', src: ['NIAMS-B'] },
      { t: 'Bone is alive. A solid outer shell covers spongy bone inside: a lattice of plates and struts, with marrow filling the spaces.', src: ['NIAMS-B', 'NIA', 'BHOF'], cls: 'fact' },
      { t: 'Osteoclasts, the bone-removing cells, dig out old bone. Your crew fills the holes with new bone.', src: ['NIAMS-B', 'BHOF'], cls: 'fact' },
      { t: 'Find out why a small fall broke this bone, keep up with the pits, and make the call.' }] }
  ],
  clues: [
    { t: 'A minor fall, such as a fall from standing height, was enough to break the wrist.', src: ['NIAMS-OP'] },
    { t: 'Up close, the plates and struts of the spongy bone are thin.', src: ['BHOF'] },
    { t: 'Some whole plates and links are gone. The spaces between the struts are larger, and the outer shell is thinner too.', src: ['BHOF', 'NIA'] },
    { t: 'At one spot an osteoclast dug out old bone, and the osteoblasts filled the hole only part of the way. Each repair puts back a little less bone than it took away.', src: ['NIAMS-B', 'BHOF'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor asks whether Ines had any warning signs. She had none.' },
      { t: 'Osteoporosis is a "silent" disease: there are typically no symptoms until a bone is broken.', src: ['NIAMS-OP'], cls: 'fact' },
      { t: 'Breaks happen most often at the hip, the spine and the wrist.', src: ['NIAMS-OP'] },
      { t: 'The doctor can now talk with you about a bone medicine.' }
    ]
  },
  tools: [{
    id: 'med', label: 'Ask about a bone medicine', hint: "the doctor's call", requires: 'doctor', once: true, energy: 0,
    use(s, api) {
      s.sub.med = true; api.sfx('event');
      return [
        { t: 'Some medicines slow bone loss; others help rebuild bone.', src: ['NIA'], cls: 'fact' },
        { t: 'Whether Ines takes one, and which, is up to Ines and the doctor.' }
      ];
    }
  }],
  dayEnd(s) {
    const growth = s.sub.med ? 3 : 6;
    s.trouble += growth + s.trouble * 0.12 - s.crew * s.power;
  },
  call: {
    label: 'Name the trouble', q: "Why did a small fall break Ines's wrist?",
    options: [
      { label: 'A very hard fall', why: 'Not this time. It was a minor fall from standing height. In osteoporosis a minor fall, or even a cough, can be enough to break a bone.', src: ['NIAMS-OP', 'NIA'] },
      { label: 'Osteoporosis: the spongy bone has lost plates and links', correct: true, why: 'Right. The struts are thin and some plates and links are lost, leaving weaker bone that is more likely to break under everyday loads.', src: ['BHOF', 'NIA'] },
      { label: 'A bone problem that should have hurt long before', why: 'Not this time. Osteoporosis is a "silent" disease: there are typically no symptoms until a bone is broken.', src: ['NIAMS-OP'] }
    ],
    right: 'Your crew knows what it is up against now. Osteoblasts work twice as hard.'
  },
  events: [
    { t: 'Ines stays up late. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Ines takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A new osteoblast joins your crew. Osteoblasts +1.', fx: s => { s.crew += 1; } },
    { t: 'An osteoclast digs out a patch of old bone. Open pits +5.', src: ['NIAMS-B', 'BHOF'], fx: s => { s.trouble += 5; } },
    { t: 'A pit is filled, but a little less bone goes back than was taken. With each repair cycle, there is a net loss of bone.', src: ['BHOF'] },
    { t: 'Ines has a coughing fit. In bone weakened by osteoporosis, even a cough can be enough to break a bone. This time, nothing breaks.', src: ['NIAMS-OP', 'NIA'] },
    { t: 'Marrow sits quietly in the spaces between the struts. Nothing else happens.', src: ['NIAMS-B'] }
  ],
  win: [{ t: 'Every pit in this patch is filled for now. Bone keeps being broken down and rebuilt, so the work goes on.', src: ['NIAMS-B'] }],
  lose: [{ t: 'The pits are opening faster than your osteoblasts can fill them. Ines goes back to the doctor.' }],
  time: [{ t: 'Day ten, and pits are still open. Ines goes back to the doctor.' }],
  debrief: [
    { t: 'Bone is alive. Osteoclasts (bone-removing cells) dig out old bone, and osteoblasts (bone-building cells) fill the hole with new bone.', src: ['NIAMS-B', 'NIA', 'BHOF'] },
    { t: 'A solid outer shell covers spongy bone inside: a lattice of plates and struts, with marrow filling the spaces.', src: ['NIAMS-B', 'BHOF', 'NIA'] },
    { t: 'In healthy young adults, the bone put back matches the bone removed. Most people have the most bone by their mid- to late 20s.', src: ['BHOF', 'NIAMS-B'] },
    { t: 'With age, old bone is broken down faster than new bone is made. Each repair puts back a little less bone than it took away.', src: ['NIAMS-B', 'BHOF'] },
    { t: 'Over many repairs, the plates and struts get thinner. Spongy bone has the most surface, so it loses bone faster than the solid shell.', src: ['BHOF'] },
    { t: 'In osteoporosis, whole plates and links are lost, the spaces grow larger and the outer shell gets thinner. The bone is weaker and more likely to break.', src: ['BHOF', 'NIA'] },
    { t: 'Usually there are no symptoms until a bone breaks, most often at the hip, the spine or the wrist. A minor fall, or even a cough, can be enough.', src: ['NIAMS-OP', 'NIA'] },
    { t: 'Some medicines slow bone loss; others help rebuild bone.', src: ['NIA'] }
  ],
  realLife: 'In real life, a doctor decides what is needed. This game only shows how the body works.'
});
})();
