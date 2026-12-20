// Draft case (text first, no pictures yet): Tom's quiet liver, fat building up inside the liver cells.
// Facts come only from ../../fatty-liver/SOURCES.md. No medicine, no weight target, no advice.
(function () {
const C = Trail.C;

const SOURCES = {
  SEER: { t: 'Accessory Organs (SEER Training Modules: liver)', org: 'National Cancer Institute (NIH)', date: 'no date shown', url: 'https://training.seer.cancer.gov/anatomy/digestive/regions/accessory.html' },
  MESH: { t: 'Steatotic Liver Disease, MeSH descriptor D005234, scope note', org: 'National Library of Medicine (NIH)', date: 'MeSH 2027 edition', url: 'https://meshb.nlm.nih.gov/record/ui?ui=D005234' },
  MLP: { t: 'Steatotic Liver Disease (Fatty Liver Disease)', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2026-07-10', url: 'https://medlineplus.gov/steatoticliverdisease.html' },
  NHS: { t: 'Non-alcoholic fatty liver disease (NAFLD)', org: 'NHS', date: 'reviewed 2025-07-31', url: 'https://www.nhs.uk/conditions/non-alcoholic-fatty-liver-disease/' },
  N5: { t: 'Definition & Facts of NAFLD & NASH', org: 'NIDDK (NIH)', date: 'reviewed April 2021', url: 'https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/definition-facts' },
  N6: { t: 'Symptoms & Causes of NAFLD & NASH', org: 'NIDDK (NIH)', date: 'reviewed April 2021', url: 'https://www.niddk.nih.gov/health-information/liver-disease/nafld-nash/symptoms-causes' },
  CIR: { t: 'Definition & Facts for Cirrhosis', org: 'NIDDK (NIH)', date: 'reviewed June 2023', url: 'https://www.niddk.nih.gov/health-information/liver-disease/cirrhosis/definition-facts' },
  HEP: { t: 'Hepatitis', org: 'MedlinePlus, National Library of Medicine (NIH)', date: 'updated 2023-10-20', url: 'https://medlineplus.gov/hepatitis.html' },
  GEN: { t: 'Metabolic dysfunction-associated steatotic liver disease', org: 'MedlinePlus Genetics, National Library of Medicine (NIH)', date: 'updated 2026-04-01', url: 'https://medlineplus.gov/genetics/condition/non-alcoholic-fatty-liver-disease/' }
};

Trail.addCase({
  id: 'fatty-liver', order: 231, group: 'Drafts', draft: true,
  title: "Tom's quiet liver",
  place: 'Inside one lobule of the liver',
  patient: { name: 'Tom', age: 50, hair: C.brown, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Fat build-up', start: 30, max: 100, growth: 6, rate: 0.12 },
  crew: { name: 'Rangers', start: 3, power: 2, passive: 1, verb: 'Send the rangers',
    fact: { t: 'Your rangers are game helpers. Nothing like them lives in the body. They hold back the build-up while you work out what is going on.', cls: '' },
    text: 'Your rangers fan out along the blood channels and hold back the build-up for another day.' },
  energy: { name: "Tom's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Tom rests for a day. Energy comes back, and one more ranger signs on.',
  status: (s) => [{ t: 'Tom feels fine. Liver trouble like this is often a silent disease, with few or no symptoms.', src: ['N6'] }]
    .concat(s.sub.scar ? [{ t: 'Scar tissue is starting to form in the lobule.', src: ['N5'] }] : s.sub.inflamed ? [{ t: 'Immune cells have gathered, and liver cells are being damaged.', src: ['GEN', 'N5'] }] : []),
  intro: [
    { t: [
      { t: 'Tom, age fifty, feels fine. But something is building up inside his liver.' },
      { t: 'The liver is built of many tiny units called lobules. Liver cells do most of the liver\'s work.', src: ['SEER'], cls: 'fact' }] },
    { t: [
      { t: 'Blood comes in at the edge of the lobule: from the portal vein, carrying blood from the gut, and from the hepatic artery, carrying fresh oxygen.', src: ['SEER'], cls: 'fact' },
      { t: 'It runs between the liver cells in small channels and leaves by the central vein.', src: ['SEER'], cls: 'fact' },
      { t: 'You are Captain Moss, leader of a team of rangers. Walk the channels, find out what is building up and how far it has gone, and make the call.' }] }
  ],
  clues: [
    { t: 'Inside the liver cells, fat has collected, as one large droplet or as many small ones.', src: ['MESH'] },
    { t: 'Some fat in liver cells is normal, but too much can be a problem. Here there is too much.', src: ['MLP'] },
    { t: 'A liver full of fat looks more yellow, and this one does.', src: ['MESH'] },
    { t: 'The first stage of this trouble is a build-up of fat but no damage to the liver. Most people only have this stage.', src: ['NHS'] }
  ],
  doctor: {
    texts: [
      { t: 'The doctor explains that liver trouble like this is often a silent disease, with few or no symptoms.', src: ['N6'] },
      { t: 'When fat builds up with no damage, it is the first stage. Most people only have this stage, and it does not usually cause any problems.', src: ['NHS'] },
      { t: 'If the build-up of fat causes inflammation, liver cells are damaged. That stage is called MASH.', src: ['NHS', 'N5'] }
    ]
  },
  call: {
    label: 'Make the call', q: "What is going on inside Tom's liver?",
    options: [
      { label: 'Too much fat inside the liver cells', correct: true, why: 'Right. Too much fat has built up inside the liver cells. At first there is no damage, but if the fat causes inflammation, liver cells are damaged.', src: ['MLP', 'NHS', 'N5'] },
      { label: 'Too little fat: the liver cells are empty', why: 'Not this time. Some fat in liver cells is normal, but here there is too much.', src: ['MLP'] },
      { label: 'Scar tissue that blocks the blood (cirrhosis)', why: 'Not this time. In cirrhosis, scar tissue replaces healthy liver tissue and partly blocks the flow of blood through the liver. Your rangers found fat in the cells, not thick bands of scar.', src: ['CIR'] }
    ],
    right: 'Your rangers know what they are up against now. They work three times as hard.',
    power: 3
  },
  dayEnd(s, api, out) {
    const c = s.c;
    s.trouble += c.meter.growth + s.trouble * c.meter.rate - s.crew * c.crew.passive * s.power;
    if (!s.sub.inflamed && s.trouble >= 60) {
      s.sub.inflamed = true;
      out.push({ t: 'The build-up of fat has caused inflammation, swelling that happens when tissue is injured. One possible cause is the immune system reacting to the fat. Liver cells are being damaged.', src: ['NHS', 'HEP', 'GEN', 'N5'], cls: 'bad' });
    } else if (s.sub.inflamed && !s.sub.scar && s.trouble >= 85) {
      s.sub.scar = true;
      out.push({ t: 'The inflammation and damage cause scar tissue, called fibrosis. Scar tissue begins to replace normal liver tissue.', src: ['N5', 'GEN'], cls: 'bad' });
    }
  },
  events: [
    { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
    { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
    { t: 'A new ranger signs on. Rangers +1.', fx: s => { s.crew += 1; } },
    { t: 'Blood rich in nutrients from the gut arrives at the edge of the lobule through the portal vein.', src: ['SEER'] },
    { t: 'More fat collects in the liver cells. Fat build-up +6.', src: ['MLP'], fx: s => { s.trouble += 6; } }
  ],
  win: [{ t: 'Your rangers have held back the build-up for now, and you have found out what was building up.' }],
  lose: [{ t: 'The build-up has gone too far for your rangers. Tom goes back to the doctor.' }],
  time: [{ t: 'Day ten, and the fat is still building up. Tom goes back to the doctor.' }],
  debrief: [
    { t: 'The liver is built of many tiny units called lobules. Blood comes in at the edge, runs between the liver cells in small channels and leaves by the central vein.', src: ['SEER'] },
    { t: 'Some fat in liver cells is normal. Fatty liver disease happens when too much fat builds up inside the liver cells, as one large droplet or many small ones.', src: ['MLP', 'MESH'] },
    { t: 'At first there is a build-up of fat but no damage. Most people only have this stage, and it does not usually cause any problems.', src: ['NHS'] },
    { t: 'In some people the fat causes inflammation and liver damage. This is called MASH.', src: ['NHS', 'N5'] },
    { t: 'The inflammation and damage can cause scarring, called fibrosis. Scar tissue begins to replace normal liver tissue.', src: ['N5', 'GEN'] },
    { t: 'In cirrhosis, scar tissue replaces healthy liver tissue, partly blocks the flow of blood through the liver, and the liver is permanently damaged.', src: ['CIR'] },
    { t: 'Losing weight can reduce fat in the liver, inflammation and fibrosis. Cirrhosis is permanent damage.', src: ['MLP', 'CIR'] }
  ],
  realLife: 'In real life there are no rangers, and a doctor decides what care is needed. This game only shows how fat builds up in the liver.'
});
})();
