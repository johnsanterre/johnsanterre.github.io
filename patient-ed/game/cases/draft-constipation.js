// Draft case (text first, pictures later): Dana's slow stool (constipation, and what fiber does in the colon).
// Facts come from ../../fiber-constipation/SOURCES.md only. Notes and the sentence table: ../notes/draft-constipation.md.
(function () {
const C = Trail.C;

const SOURCES = {
  AGA: { t: 'Clinical Practice Guideline: Pharmacological Management of Chronic Idiopathic Constipation (Chang, Chey, Imdad et al.)', org: 'American Gastroenterological Association and American College of Gastroenterology, Am J Gastroenterol 2023;118(6):936-954', date: '2023 (HHS author manuscript)', sec: 'p. 10 and Table 4', url: 'https://escholarship.org/content/qt36c605nk/qt36c605nk_noSplash_e6fc09fe63714df4ec30431d28fc4f60.pdf' },
  ACG: { t: 'Constipation and Defecation Problems (patient page)', org: 'American College of Gastroenterology', date: 'updated June 2026', url: 'https://gi.org/topics/constipation-and-defection-problems/' },
  DS: { t: 'Your Digestive System & How It Works', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed December 2017', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works' },
  SC: { t: 'Symptoms & Causes of Constipation', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed May 2018', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/symptoms-causes' },
  ED: { t: 'Eating, Diet, & Nutrition for Constipation', org: 'National Institute of Diabetes and Digestive and Kidney Diseases (NIH)', date: 'last reviewed May 2018', url: 'https://www.niddk.nih.gov/health-information/digestive-diseases/constipation/eating-diet-nutrition' },
  GS: { t: 'General Structure of the Digestive System (SEER Training Modules)', org: 'National Cancer Institute (NIH)', date: 'no date on the page', url: 'https://training.seer.cancer.gov/anatomy/digestive/structure.html' },
  LI: { t: 'Small & Large Intestine (SEER Training Modules)', org: 'National Cancer Institute (NIH)', date: 'no date on the page', url: 'https://training.seer.cancer.gov/anatomy/digestive/regions/intestine.html' }
};

Trail.addCase({
  id: 'constipation', order: 261, group: 'Drafts', draft: true,
  title: "Dana's slow stool",
  place: 'The colon',
  patient: { name: 'Dana', age: 40, hair: C.brown, shirt: C.blue },
  sources: SOURCES,
  meter: { name: 'Stuck stool', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Muscle squeezes', start: 4, power: 4, passive: 1, verb: 'Send a squeeze',
    fact: { t: 'Muscle in the colon wall squeezes behind the stool and pushes it along.', src: ['DS'] },
    text: 'Your crew squeezes behind the stool and pushes it a little further along.' },
  energy: { name: 'Energy', start: 6, max: 8 },
  days: 10,
  restText: 'Dana rests for a day. Energy comes back, and one more squeeze joins your crew.',
  status: (s) => [{ t: "Dana's stools are hard, dry and lumpy, and difficult to pass.", src: ['SC'] }]
    .concat(s.trouble >= 70 ? [{ t: 'The longer the stool sits, the more water is taken out of it.', src: ['ACG'], cls: 'bad' }] : []),
  intro: [
    { t: [
      { t: "Dana, age forty, has stools that are hard, dry and lumpy, and difficult to pass.", src: ['SC'] },
      { t: 'The large intestine is the colon, the rectum and the anal canal. It begins where the small intestine enters it.', src: ['LI'], cls: 'fact' },
      { t: "Your crew is waiting in the wall of Dana's colon." }] },
    { t: [
      { t: 'You are Captain Ring, from the circle of muscle in the colon wall.' },
      { t: 'The wall has two layers of muscle: an inner circular layer and an outer lengthwise layer.', src: ['GS'], cls: 'fact' },
      { t: 'Find out why the stool is so hard and slow, keep it moving, and make the call.' }] }
  ],
  clues: [
    { t: 'Waste from the small intestine reaches the colon as a liquid. The colon takes water back out of it and turns it into stool.', src: ['DS'] },
    { t: 'As the stool moves, water passes through the lining into the blood vessels in the wall.', src: ['DS', 'GS'] },
    { t: 'This stool carries little fiber from food, and it is moving slowly. Not eating enough fiber and slow movement through the colon are both causes of constipation.', src: ['SC'] },
    { t: 'When stool moves slowly, too much water is taken out of it. It turns hard, dry and lumpy.', src: ['ACG', 'SC'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor talks with Dana about how the colon handles stool.' },
      { t: 'Fiber holds on to water, so a stool with fiber keeps more of it and stays soft.', src: ['AGA', 'ACG'] },
      { t: 'Fiber also adds bulk. A bigger, heavier stool moves through the colon faster.', src: ['AGA', 'ACG'] },
      { t: 'Not drinking enough liquid can also make stool harder.', src: ['ACG', 'SC'] },
      { t: 'The doctor can now show you a stool with more fiber going by.' }
    ]
  },
  tools: [{
    id: 'compare', label: 'Watch a stool with more fiber go by', hint: 'the doctor shows you · 1 energy', requires: 'doctor', once: true, energy: 1,
    use(s) {
      s.score += 10; s.crew += 1;
      return [
        { t: 'The doctor shows you the same colon with a stool that carries more fiber.' },
        { t: 'Fiber holds on to water, so this stool keeps more of it and stays soft.', src: ['AGA', 'ACG'], cls: 'fact' },
        { t: 'It is bigger and heavier, so it moves through the colon faster and reaches the rectum first.', src: ['AGA', 'ACG'], cls: 'fact' },
        { t: 'The rectum, the end of the large intestine, holds stool until a bowel movement. A soft stool is easier to pass.', src: ['DS', 'ED', 'ACG'], cls: 'fact' },
        { t: 'Your crew learns the rhythm of a squeeze. Muscle squeezes +1.' }
      ];
    }
  }],
  call: {
    label: 'Name the trouble', q: "Why is Dana's stool so hard and slow?",
    options: [
      { label: 'Little fiber: a small stool moves slowly, and the colon takes too much water out', correct: true, why: 'Right. With little fiber, the stool is smaller and moves slowly. When stool moves slowly, too much water is taken out of it, so it turns hard and dry.', src: ['SC', 'AGA', 'ACG'] },
      { label: 'The colon is adding too much water to the stool', why: 'Not this time. The colon takes water back out of the waste and turns it into stool.', src: ['DS'] },
      { label: 'The rectum is pushing the stool out too soon', why: 'Not this time. The rectum holds stool until a bowel movement.', src: ['DS'] }
    ],
    right: 'Your crew knows what it is up against now. Each squeeze works twice as hard.'
  },
  events: [
    { t: 'The colon keeps taking water out of the slow stool. Stuck stool +6.', src: ['ACG'], fx: s => { s.trouble += 6; } },
    { t: 'A day with little to drink. Not drinking enough liquid can also make stool harder. Stuck stool +5.', src: ['ACG', 'SC'], fx: s => { s.trouble += 5; } },
    { t: 'Waste with more fiber arrives behind the stuck stool. Fiber holds water and adds bulk, and the increased bulk causes movements of the large intestine. Stuck stool −5.', src: ['AGA', 'ACG'], fx: s => { s.trouble -= 5; } },
    { t: 'A long day at a desk. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A good night of sleep. Energy +2.', fx: s => { s.energy += 2; } },
    { t: "Dana's cat sits on the newspaper. Nothing else happens." }
  ],
  win: [
    { t: 'The stool reaches the rectum, the end of the large intestine, which holds stool until a bowel movement.', src: ['DS'] },
    { t: 'It stayed soft enough to be easier to pass. Your crew rests in the colon wall.', src: ['ED', 'ACG'] }
  ],
  lose: [
    { t: 'The stool has turned hard, dry and lumpy, and it is difficult to pass.', src: ['SC', 'ACG'] },
    { t: 'Dana goes back to the doctor.' }
  ],
  time: [{ t: 'Day ten, and the stool is still stuck. Dana goes back to the doctor.' }],
  debrief: [
    { t: 'Waste from the small intestine reaches the large intestine, the colon, as a liquid. The colon takes water back out of it and turns it into stool.', src: ['DS'] },
    { t: 'Muscle in the colon wall squeezes behind the stool and pushes it along. As the stool moves, water passes through the lining into the blood vessels in the wall.', src: ['DS', 'GS'] },
    { t: 'Fiber holds on to water, so a stool with fiber keeps more of it and stays soft.', src: ['AGA', 'ACG'] },
    { t: 'Fiber also adds bulk. A bigger, heavier stool moves through the colon faster, and a soft stool is easier to pass.', src: ['AGA', 'ACG', 'ED'] },
    { t: 'With little fiber, the stool is smaller and moves slowly. Slow movement through the colon is one cause of constipation.', src: ['SC', 'AGA'] },
    { t: 'When stool moves slowly, too much water is taken out of it. It turns hard, dry and lumpy, and is harder to pass.', src: ['ACG', 'SC'] },
    { t: 'Not drinking enough liquid can also make stool harder.', src: ['ACG', 'SC'] }
  ]
});
})();
