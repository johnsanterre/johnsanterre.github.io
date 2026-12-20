// Draft case (text first, no pictures yet): Rosa's hazy view (age-related cataract).
// Facts come only from ../../cataract/SOURCES.md. The helpers are a game invention with no medical claim.
// Surgery is the only way to remove a cataract (MLP), so the helpers cannot clear it; only the surgery tool can.
(function () {
const C = Trail.C;

const SOURCES = {
  'NEI-CAT': { t: 'Cataracts', org: 'National Eye Institute (NIH)', date: 'updated 19 Aug 2026', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts' },
  'NEI-CAUSE': { t: 'Causes of Cataracts', org: 'National Eye Institute (NIH)', date: 'updated 5 Dec 2024', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts/causes-cataract' },
  'NEI-EYE': { t: 'Cataracts and the Eye (interactive graphic, text panels)', org: 'National Eye Institute (NIH)', date: 'updated 24 Aug 2023', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts/cataracts-and-eye' },
  'NEI-HOW': { t: 'How the Eyes Work', org: 'National Eye Institute (NIH)', date: 'updated 20 Apr 2022', url: 'https://www.nei.nih.gov/learn-about-eye-health/healthy-vision/how-eyes-work' },
  'NEI-SURG': { t: 'Cataract Surgery', org: 'National Eye Institute (NIH)', date: 'updated 5 Dec 2024', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts/cataract-surgery' },
  'NEI-TYPES': { t: 'Types of Cataract', org: 'National Eye Institute (NIH)', date: 'updated 6 Aug 2025', url: 'https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts/types-cataract' },
  MLP: { t: 'Cataract (health topic summary)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 25 Nov 2025', url: 'https://medlineplus.gov/cataract.html' },
  'NHS-CAT': { t: 'Cataracts in adults', org: 'NHS (UK)', date: 'reviewed 12 Mar 2025', url: 'https://www.nhs.uk/conditions/cataracts/' },
  'NHS-SURG': { t: 'Cataract surgery', org: 'NHS (UK)', date: 'reviewed 6 Mar 2025', url: 'https://www.nhs.uk/tests-and-treatments/cataract-surgery/' },
  'MEH-CAT': { t: 'Cataract (page and the transcript of its surgery video)', org: 'Moorfields Eye Hospital NHS Foundation Trust', date: 'no date shown; read Dec 2026', url: 'https://www.moorfields.nhs.uk/eye-conditions/cataract' },
  'MEH-ANAT': { t: 'What makes up your eye', org: 'Moorfields Eye Hospital NHS Foundation Trust', date: 'no date shown; read Dec 2026', url: 'https://www.moorfields.nhs.uk/for-patients/your-eye-health/anatomy' }
};

Trail.addCase({
  id: 'cataract', order: 291, group: 'Drafts', draft: true,
  title: "Rosa's hazy view",
  place: 'The lens of the eye',
  patient: { name: 'Rosa', age: 72, hair: C.white, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Cloudy lens', start: 30, max: 100, growth: 4, rate: 0.06 },
  crew: { name: 'Helpers', start: 4, power: 4, passive: 0, verb: 'Send the helpers to clear the view',
    fact: { t: 'Surgery is the only way to remove a cataract.', src: ['MLP'] },
    text: 'Your helpers scrub the window of the room until it shines. The view stays hazy. The trouble is not out here.' },
  energy: { name: "Rosa's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Rosa rests for a day. Energy comes back, and one more helper joins your crew.',
  // The helpers cannot clear a cataract, so a crew turn changes nothing on the meter.
  crewHit() {},
  // After the operation the cloudy lens is gone, so the meter stops growing; the surgery tool's daily() lowers it as the eye heals.
  dayEnd(s) { if (!s.sub.surgery) s.trouble += 4 + s.trouble * 0.06; },
  status: (s) => s.sub.surgery
    ? [{ t: "Rosa's eye is healing. Vision can be blurry at first while the eye recovers.", src: ['NEI-SURG'] }]
    : [{ t: "Rosa's vision is blurry and hazy. Lamps and sunlight seem too bright, with a halo around lights.", src: ['NEI-CAT', 'NHS-CAT'] }],
  intro: [
    { scene: 'main', t: [
      { t: 'Rosa, age 72, finds it harder to read. Lamps and sunlight seem too bright, and colours look faded.', src: ['NEI-CAT', 'NHS-CAT'] },
      { t: 'Light comes in through the cornea, the clear front window of the eye, and through the pupil. Just behind the pupil sits the lens. With the cornea, it focuses the light on the retina.', src: ['NEI-HOW', 'MEH-ANAT'], cls: 'fact' }] },
    { scene: 'main', t: [
      { t: 'The retina turns the light into signals. The optic nerve carries them to the brain, which turns them into the picture you see.', src: ['NEI-HOW'], cls: 'fact' },
      { t: "You lead a small crew of helpers, this game's own. Follow the light into Rosa's eye, find where it goes hazy, and make the call." }] }
  ],
  clues: [
    { t: 'The retina and the optic nerve are doing their job, but less light is reaching the back of the eye.', src: ['NEI-HOW', 'MLP'] },
    { t: 'From about age 40, proteins in the lens start to break down and clump together.', src: ['NEI-CAT', 'NEI-CAUSE'] },
    { t: 'A clump makes a cloudy area in the lens. Light cannot easily pass through the clumps.', src: ['NEI-CAT', 'NEI-CAUSE'] },
    { t: 'The lens has turned a little yellow-brown, which can change how colours look. Blue fades most of all.', src: ['NEI-CAUSE', 'NHS-CAT'] }
  ],
  doctor: {
    texts: [
      { t: "The doctor looks closely at Rosa's eye." },
      { t: 'The lens behind the pupil is cloudy and yellow-brown.', src: ['NEI-CAT', 'NEI-CAUSE'] },
      { t: 'Once you make the call, the doctor can talk with you about surgery.' }
    ],
    insetLabel: 'the lens behind the pupil'
  },
  tools: [{
    id: 'surgery', label: 'Cataract surgery', hint: "the doctor's call", requires: 'call', once: true, energy: 1,
    use(s, api) {
      s.sub.surgery = true; s.doctor = true; api.anim('surgery');
      return [
        { t: 'The eye is numbed, and drops widen the pupil.', src: ['NEI-SURG', 'NHS-SURG'] },
        { t: 'Through a tiny opening, the cloudy lens is broken up and removed.', src: ['NEI-SURG', 'NHS-SURG', 'MEH-CAT'] },
        { t: 'The capsule, the thin pocket that held the lens, stays. A clear artificial lens goes inside it, and the capsule holds it in place.', src: ['NHS-SURG', 'MEH-CAT', 'NEI-CAT'] },
        { t: 'During the operation Rosa may see light and movement, but no detail.', src: ['NHS-SURG', 'NEI-SURG'] }
      ];
    },
    daily(s) { s.trouble -= Math.min(s.trouble, 22); return []; }
  }],
  call: {
    label: 'Make the call', q: "Where does the light go hazy in Rosa's eye?",
    options: [
      { label: 'A cataract: a cloudy area in the lens', correct: true, why: 'Right. Proteins in the lens have broken down and clumped together. The clumps make a cloudy area, and light cannot easily pass through them.', src: ['NEI-CAT', 'NEI-CAUSE'] },
      { label: 'A problem in the retina or the optic nerve', why: 'Not this time. The retina turns light into signals and the optic nerve carries them to the brain, and both are working. The trouble is that less light reaches them.', src: ['NEI-HOW', 'MLP'] },
      { label: 'A cataract that spread from the other eye', why: 'Not this time. A cataract can form in one eye or both, but it cannot spread from one eye to the other.', src: ['NEI-CAT', 'MLP'] }
    ],
    right: 'You found it: the cloudy area is in the lens. The doctor can now talk with you about surgery.'
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'Rosa takes a long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'Headlights on the street seem too bright to Rosa tonight.', src: ['NEI-CAT'] },
    { t: 'Rosa has trouble reading today.', src: ['NEI-CAT', 'MLP'] },
    { t: 'Over time, the clumps of protein get bigger and thicker. Cloudy lens +6.', src: ['NEI-CAUSE'], when: s => !s.sub.surgery, fx: s => { s.trouble += 6; } },
    { t: 'A new helper joins the crew. Helpers +1.', fx: s => { s.crew += 1; } }
  ],
  win: [{ t: "Rosa's new lens is clear, and her eye has healed. Your helpers wave from behind the pupil." }],
  lose: [{ t: 'More and more of the lens has turned cloudy. Rosa goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the view is still hazy. Rosa goes back to the doctor.' }],
  debrief: [
    { t: 'Light passes through the cornea and the pupil. The lens, with the cornea, focuses it on the retina, and the optic nerve carries the signals to the brain.', src: ['NEI-HOW', 'MEH-ANAT'] },
    { t: 'From about age 40, proteins in the lens start to break down and clump together.', src: ['NEI-CAT', 'NEI-CAUSE'] },
    { t: 'A clump makes a cloudy area in the lens. That cloudy area is a cataract. It usually grows slowly, and at first you may not notice any change.', src: ['NEI-CAT', 'MLP'] },
    { t: 'Light cannot easily pass through the clumps, so less light reaches the retina, and it is harder to focus.', src: ['NEI-CAUSE', 'MLP', 'NEI-EYE'] },
    { t: 'The lens may turn yellow or brown. Colours look faded, especially blue.', src: ['NEI-CAUSE', 'NHS-CAT'] },
    { t: 'Surgery is the only way to remove a cataract. The cloudy lens is broken up and removed, and a clear artificial lens goes into the capsule that held it.', src: ['MLP', 'NEI-SURG', 'NHS-SURG', 'MEH-CAT'] },
    { t: 'Most people see better afterward, though vision can be blurry at first while the eye heals. Glasses may still be needed.', src: ['NEI-SURG', 'NHS-CAT', 'NHS-SURG'] },
    { t: 'The cataract cannot grow back. Months or years later the capsule can turn cloudy (a secondary cataract), and a laser can open it.', src: ['MEH-CAT', 'NEI-SURG', 'NEI-TYPES', 'NHS-SURG'] }
  ],
  realLife: 'In real life, the doctor and the patient decide together whether and when to have surgery. This game only shows how the eye works.'
});
})();
