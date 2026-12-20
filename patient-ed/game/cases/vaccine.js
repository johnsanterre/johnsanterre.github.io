// Cases: Rosa and the green germ (a first meeting) and Leo and the green germ (a later meeting, after a vaccine).
// Facts come from ../../vaccine-doses/SOURCES.md only. Notes and the sentence-by-sentence table: ../notes/vaccine.md.
(function () {
const C = Trail.C;

const SOURCES = {
  PINK: { t: 'Epidemiology and Prevention of Vaccine-Preventable Diseases (the Pink Book), Chapter 1: Principles of Vaccination', org: 'Centers for Disease Control and Prevention', date: 'page dated 2024-03-22', url: 'https://www.cdc.gov/pinkbook/hcp/table-of-contents/chapter-1-principles-of-vaccination.html' },
  GLOSS: { t: 'Vaccine Glossary', org: 'Centers for Disease Control and Prevention', date: 'updated 2024-09-17', url: 'https://www.cdc.gov/vaccines/glossary/', sec: 'Antibody, B cells, Memory cell, Booster shots' },
  EXPL: { t: 'Explaining How Vaccines Work', org: 'Centers for Disease Control and Prevention', date: '2024-08-10', url: 'https://www.cdc.gov/vaccines/basics/explaining-how-vaccines-work.html' },
  TIMING: { t: 'Timing and Spacing of Immunobiologics (General Best Practice Guidelines for Immunization)', org: 'Centers for Disease Control and Prevention', date: '2024-07-24', url: 'https://www.cdc.gov/vaccines/hcp/imz-best-practices/timing-spacing-immunobiologics.html' },
  WHO: { t: 'How do vaccines work? (feature story)', org: 'World Health Organization', date: 'updated 2025-02-25', url: 'https://www.who.int/news-room/feature-stories/detail/how-do-vaccines-work' },
  WHOEU: { t: 'How vaccines work (fact sheet)', org: 'WHO Regional Office for Europe', date: '2015-09-24', url: 'https://www.who.int/europe/news-room/fact-sheets/item/how-vaccines-work' },
  ECDC: { t: 'European Vaccination Information Portal: How vaccines work', org: 'European Centre for Disease Prevention and Control (ECDC)', date: 'no page date, footer 2026', url: 'https://vaccination-info.europa.eu/en/about-vaccines/how-vaccines-work' }
};

// ---------------- the picture: a small blood vessel cut open (top), the tissue beside it, and the level strip (bottom) ----------------
const STRIP = 128, BASE = 169, LVH = 29;           // strip top, strip baseline, height of a full level
const ly = (L) => BASE - Math.round(Math.max(0, Math.min(1, L)) * LVH);
function wallTop(x) { return 5 + Math.round(1.2 * Math.sin(x / 19)); }
function wallBot(x) { return 49 + Math.round(1.2 * Math.sin(x / 23 + 1)); }

// the earlier story on Leo's strip: a small, slow first rise, a fall, a fast, high rise after the later dose, a slow fall
const D1X = 32, D2X = 102, NOWX = 180;
function hist2(x) {
  const u = x - D1X, v = x - D2X;
  const a = u <= 0 ? 0 : 0.3 * Math.pow(u / 20, 2) * Math.exp(2 * (1 - u / 20));
  const b = v <= 0 ? 0 : (1 - Math.exp(-Math.pow(v / 6, 1.6))) * Math.exp(-v / 70);
  return a + b * 0.95;
}
function dayX(kind, k) { return kind === 'later' ? NOWX + k * 13.2 : 16 + k * 29.6; }

function sceneBg(d, kind) {
  const W = d.W;
  // tissue: deep violet with faint wavy fibres
  d.R(0, 0, W, STRIP, C.plum);
  for (let j = 0; j < 40; j++) d.dither(0, 88 + j, W, 1, C.plum, C.black, 0.5 * j / 39);
  for (let i = 0; i < 22; i++) {
    const y0 = 58 + d.hash(i, 1) * 64, x0 = d.hash(i, 2) * W - 20, len = 30 + d.hash(i, 3) * 70;
    for (let k = 0; k < len; k += 3) d.px(x0 + k, y0 + 2 * Math.sin((x0 + k + i * 13) / 9), C.navy);
  }
  for (let i = 0; i < 40; i++) d.px(d.hash(i, 4) * W, 54 + d.hash(i, 5) * 72, d.hash(i, 6) < 0.5 ? C.grey : C.black);
  // the vessel, cut open lengthwise: outer wall, a lining of flat cells, the blood inside
  for (let x = 0; x < W; x++) {
    const t = wallTop(x), b = wallBot(x);
    d.R(x, t, 1, 4, C.red); d.px(x, t, C.plum); if ((x + 2) % 6 === 0) d.px(x, t + 2, C.plum);
    d.R(x, t + 4, 1, 2, C.skin);
    d.dither(x, t + 6, 1, b - t - 11, C.plum, C.brown, 0.28);
    d.px(x, t + 6, C.black); d.px(x, b - 6, C.black);
    d.R(x, b - 5, 1, 2, C.skin);
    d.R(x, b - 3, 1, 4, C.red); d.px(x, b, C.plum); if ((x + 4) % 6 === 0) d.px(x, b - 1, C.plum);
  }
  for (let x = 3; x < W; x += 15) { d.R(x, wallTop(x) + 4, 6, 1, C.brown); d.R(x + 7, wallBot(x + 7) - 4, 6, 1, C.brown); } // the lining cells' long nuclei
  // the level strip: no numbers on either axis
  d.R(0, STRIP, W, 52, C.black); d.R(0, STRIP, W, 1, C.navy); d.R(0, STRIP + 1, W, 1, C.grey);
  d.R(12, 138, 1, BASE - 137, C.grey); d.R(12, BASE + 1, 302, 1, C.grey); d.px(313, BASE, C.grey); d.px(313, BASE + 2, C.grey);
  for (let x = 16; x < 312; x += 4) d.px(x, ly(0.5), C.plum); // a faint guide line, half way up
  if (kind === 'later') {
    for (let x = 13; x <= NOWX; x++) { const y = ly(hist2(x)); d.R(x, y + 1, 1, BASE - y, C.navy); }
    for (let x = 13; x < NOWX; x++) d.line(x, ly(hist2(x)), x + 1, ly(hist2(x + 1)), C.yellow);
    [D1X, D2X].forEach(x => { for (let y = 138; y < BASE; y += 3) d.px(x, y, C.green); d.text('DOSE', x - 11, BASE + 3, C.lgrey); });
    // the gap between doses
    d.R(D1X, 136, D2X - D1X + 1, 1, C.green); d.R(D1X, 135, 1, 3, C.green); d.R(D2X, 135, 1, 3, C.green);
    for (let y = 138; y < BASE; y += 3) d.px(NOWX, y, C.green);
    d.text('GERM', NOWX - 11, BASE + 3, C.green);
  } else {
    for (let y = 138; y < BASE; y += 3) d.px(16, y, C.green);
    d.text('GERM', 14, BASE + 3, C.green);
  }
  d.text('TIME', 290, BASE + 3, C.lgrey);
}

// small sprites of our own
function antibody(d, x, y, c) { x = Math.round(x); y = Math.round(y); c = c === undefined ? C.yellow : c; d.px(x - 2, y - 2, c); d.px(x - 1, y - 1, c); d.px(x + 2, y - 2, c); d.px(x + 1, y - 1, c); d.R(x, y, 1, 3, c); }
function germ(d, x, y, mood) {
  x = Math.round(x); y = Math.round(y);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; d.px(x + Math.cos(a) * 5, y + Math.sin(a) * 5, C.green); d.px(x + Math.cos(a) * 6, y + Math.sin(a) * 6, C.yellow); }
  d.disc(x, y, 4, C.dgreen); d.disc(x, y - 1, 3, C.green); d.px(x - 1, y - 2, C.yellow);
  d.px(x - 2, y, C.black); d.px(x + 1, y, C.black); if (mood) { d.px(x - 3, y - 2, C.black); d.px(x + 2, y - 2, C.black); }
}
function maker(d, x, y) { // an antibody-making cell (plasma cell): larger oval, off-centre nucleus, pale spot beside it
  x = Math.round(x); y = Math.round(y);
  d.ellipse(x, y, 7, 5, C.blue); d.ellipse(x, y, 6, 4, C.cyan); d.disc(x + 2, y, 2, C.navy); d.px(x - 1, y - 1, C.white);
  d.px(x - 4, y, C.black); d.px(x - 2, y, C.black); d.px(x - 3, y + 2, C.navy);
}
function memory(d, x, y, r, o) { d.ring(x, y, r + 1, C.yellow); d.ring(x, y, r + 2, C.amber); d.sprite.whiteCell(x, y, r, o || { look: 1 }); }

// where things sit
const CREW = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) CREW.push([42 + c * 18 + (r % 2) * 9, 62 + r * 16]);
function spot(d, i) { return [138 + d.hash(i, 11) * 168, 60 + d.hash(i, 12) * 60]; }

// the antibody level shown at the end of each day (a drawing of the game state, not a measurement)
function levelNow(s) { const h = s.sub.hist; return h[h.length - 1]; }

function drawScene(d, s, t, kind) {
  const W = d.W, L = levelNow(s), cleared = s.outcome === 'cleared';
  // blood: red cells and antibodies drift along the vessel
  for (let i = 0; i < 10; i++) d.sprite.redCell(((i * 37 + t * 20) % 350) - 15, 18 + d.hash(i, 21) * 20 + d.wob(i, t, 1, 1.5), 3);
  const nY = Math.round(L * 28);
  for (let i = 0; i < nY; i++) antibody(d, ((d.hash(i, 22) * 350 + t * 22 * (0.85 + 0.3 * d.hash(i, 23))) % 350) - 15, 15 + d.hash(i, 24) * 26);
  // memory cells riding in the blood
  const memBlood = kind === 'later' ? 3 : (cleared ? 2 : (s.sub.met && s.sub.ramp >= 0.8 ? 1 : 0));
  for (let i = 0; i < memBlood; i++) memory(d, ((i * 120 + 40 + t * 11) % 360) - 20, 27 + d.wob(i, t, 1.5, 1.2), 4);
  // the germs in the tissue, with antibodies stuck on some of them
  const n = cleared ? 0 : Math.min(28, Math.ceil(s.trouble / 3.5));
  for (let i = 0; i < n; i++) {
    const [x, y] = spot(d, i), gx = x + d.wob(i, t, 1.5, 1.1), gy = y + d.wob(i + 5, t, 1.5, 1.3);
    germ(d, gx, gy, !s.called);
    if (d.hash(i, 13) < L * 1.4) antibody(d, gx + 5, gy - 6);
    if (d.hash(i, 14) < L * 0.8) antibody(d, gx - 6, gy + 7);
  }
  // the crew in the tissue
  const nc = Math.min(CREW.length, s.crew, cleared ? 3 : 99);
  const makers = kind === 'later' ? nc : (s.sub.met ? Math.round(nc * (s.sub.ramp - 0.2) / 0.8) : 0);
  for (let i = 0; i < nc; i++) {
    const [x, y] = CREW[i], cx = x + d.wob(i, t, 1, 2), cy = y + d.wob(i + 7, t, 1, 2.3);
    if (kind === 'later') memory(d, cx, cy, 5); else if (i < makers) maker(d, cx, cy); else d.sprite.whiteCell(cx, cy, 5, { look: 1 });
  }
  if (cleared && kind === 'first') { memory(d, 112, 96, 5); memory(d, 96, 108, 5); }
  // new antibodies rising from the antibody-making cells into the blood
  if (L > 0.02 && !cleared) {
    const k = Math.min(makers, 10);
    for (let j = 0; j < k; j++) { const [x, y] = CREW[j]; const ph = ((d.reduce ? 0.5 : t * 0.45) + d.hash(j, 31)) % 1; antibody(d, x + d.wob(j, t, 2, 1.7), y - 8 - ph * (y - 8 - 46), C.yellow); }
  }
  // sending the crew: a burst of antibodies flies to the germs
  const ct = d.since('crew');
  if (ct < 1.8 && n) for (let i = 0; i < Math.min(16, Math.max(2, makers) * 2); i++) {
    const [x0, y0] = CREW[i % Math.max(1, nc)], [x1, y1] = spot(d, i % n), k = Math.min(1, ct / 1.2);
    antibody(d, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k);
  }
  // the captain
  d.sprite.whiteCell(18, 90 + d.wob(0, t, 2, 2), 8, { captain: true, happy: cleared || s.called });
  // looking closer: a ring on what the clue is about
  const lt = d.since('look');
  if (lt < 1.6 && s.clueI > 0) { const p = (kind === 'later' ? LOOK2 : LOOK1)[s.clueI - 1](d); d.ring(p[0], p[1], p[2] + Math.floor(lt * 6) % 4, C.white); }
  // the level strip: the curve so far and a "now" line
  const h = s.sub.hist;
  for (let k = 0; k + 1 < h.length; k++) {
    const x0 = Math.round(dayX(kind, k)), x1 = Math.round(dayX(kind, k + 1));
    for (let x = x0; x <= x1; x++) { const L2 = h[k] + (h[k + 1] - h[k]) * (x - x0) / Math.max(1, x1 - x0), y = ly(L2); d.R(x, y + 1, 1, BASE - y, C.navy); }
    d.line(x0, ly(h[k]), x1, ly(h[k + 1]), C.yellow);
  }
  const nx = Math.round(dayX(kind, h.length - 1));
  for (let y = 138; y < BASE; y += 2) d.px(nx, y, C.white);
  d.disc(nx, ly(L), 1, C.white);
}
const LOOK1 = [d => [160, 27, 12], d => [250, 27, 12], d => { const p = spot(d, 0); return [p[0], p[1], 9]; }];
const LOOK2 = [() => [CREW[0][0], CREW[0][1], 9], () => [67, 150, 18], () => [D2X + 10, 145, 14]];

function sceneLabels(kind) {
  return () => [
    { x: 316, y: 6, text: 'small blood vessel, cut open', align: 'r' },
    { x: 316, y: 123, text: 'tissue beside it', align: 'r' },
    kind === 'later' ? { x: 316, y: 133, text: 'antibody level in the blood', align: 'r' } : { x: 16, y: 133, text: 'antibody level in the blood', align: 'l' },
    { x: 64, y: 123, text: kind === 'later' ? 'your crew: memory cells' : 'your crew: B cells' }
  ].concat(kind === 'later' ? [{ x: (D1X + D2X) / 2, y: 132, text: 'gap between doses' }] : []);
}

// day end: the usual trouble rule, then the strip records the level
function recordLevel(s, kind) {
  const h = s.sub.hist, L = h[h.length - 1];
  let n;
  if (kind === 'later') {
    if (s.sub.woke) { const T = Math.min(0.97, 0.3 + 0.11 * s.crew); n = L + (T - L) * 0.8; } else n = Math.max(0.2, L - 0.01);
  } else {
    if (s.sub.met) { const T = Math.min(0.6, s.crew * (s.sub.ramp - 0.2) * 0.13); n = L + (T - L) * 0.5; } else n = 0;
  }
  h.push(n);
}

const commonEvents = [
  { t: 'A late night. Energy −1.', fx: s => { s.energy -= 1; } },
  { t: 'A long nap. Energy +2.', fx: s => { s.energy += 2; } },
  { t: 'The trouble grows. Germs +6.', fx: s => { s.trouble += 6; } },
  { t: 'A convoy of red cells rolls past in the blood vessel. They wave. Nothing else happens.' }
];

// ---------------- case 1: Rosa and the green germ (a first meeting) ----------------
Trail.addCase({
  id: 'vaccine', order: 100, group: 'Germs',
  title: 'Rosa and the green germ',
  place: 'Beside a small blood vessel',
  patient: { name: 'Rosa', age: 9, hair: C.black, shirt: C.red },
  sources: SOURCES,
  meter: { name: 'Germs', start: 22, max: 100, growth: 4, rate: 0.12 },
  crew: { name: 'B cells', start: 3, power: 3, passive: 1, verb: 'Send the B cells to the germ',
    fact: { t: "B cells that meet a germ's antigen can develop into antibody-making cells (plasma cells). Each antibody recognises one antigen.", src: ['GLOSS', 'WHOEU', 'WHO'] },
    text: 'Your B cells head out across the tissue to meet the germ.' },
  energy: { name: "Rosa's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Rosa has a quiet day. Energy comes back, and one more B cell joins your crew.',
  init(s) { s.sub.hist = [0]; s.sub.ramp = 0.2; s.sub.met = false; },
  status(s) {
    const L = levelNow(s);
    if (!s.sub.met || L < 0.03) return [{ t: 'No antibodies to this germ in the blood yet. The body makes antibodies in response to a germ.', src: ['GLOSS', 'WHOEU'] }];
    if (s.sub.ramp < 1) return [{ t: 'A few antibodies to this germ are in the blood now. The level is rising slowly.', src: ['GLOSS', 'WHO'] }];
    return [{ t: 'Your antibody-making cells are all at work, and the level keeps rising.', src: ['GLOSS'] }];
  },
  intro: [
    { scene: 'main', t: [
      { t: 'Rosa, age nine, has picked up a germ. It has got into the tissue beside a small blood vessel.' },
      { t: 'This is a tiny blood vessel, cut open and greatly enlarged, with the tissue beside it. The strip below shows the antibody level in the blood over time.', src: ['GLOSS'] }] },
    { scene: 'main', t: [
      { t: 'You are Captain Bea, a B cell. B cells are white blood cells that help the body defend itself against infection.', src: ['GLOSS'], cls: 'fact' },
      { t: 'An antibody is a protein in the blood. The body makes it in response to a germ, and it binds to the germ to help destroy it.', src: ['GLOSS'], cls: 'fact' },
      { t: "Find out whether Rosa's body has met this germ before, send your crew, and make the call." }] }
  ],
  clues: [
    { t: 'Up close, the blood carries no antibodies to this germ. Before the body has met a germ or a vaccine against it, it has made no antibodies to it.', src: ['GLOSS', 'WHOEU'] },
    { t: 'No memory cells ride in the blood, and none come forward. Memory cells remember a germ the body has met before.', src: ['GLOSS'] },
    { t: 'Each antibody recognises one specific antigen, the parts of one particular germ. Rosa needs antibodies made for this one.', src: ['WHO'] }
  ],
  crewHit(s, hit, api) {
    s.sub.met = true;
    s.trouble -= hit * s.sub.ramp;
  },
  dayEnd(s, api, out) {
    const wasRamp = s.sub.ramp;
    if (s.sub.met) s.sub.ramp = Math.min(1, s.sub.ramp + 0.2);
    s.trouble += s.c.meter.growth + s.trouble * s.c.meter.rate - s.crew * s.c.crew.passive * s.power * s.sub.ramp;
    s.trouble = Math.max(0, s.trouble);
    if (wasRamp <= 0.2 && s.sub.ramp > 0.2) out.push({ t: 'A few of your B cells have become antibody-making cells. On a first meeting the antibody answer builds slowly.', src: ['GLOSS', 'WHO'], cls: 'fact' });
    else if (wasRamp < 1 && s.sub.ramp >= 1) out.push({ t: 'Now most of your crew are antibody-making cells. Your crew is at full strength (a game rule).' });
    recordLevel(s, 'first');
  },
  doctor: {
    texts: [
      { t: "The doctor sketches what is happening inside, so Rosa can see it." },
      { t: 'An antibody is a protein in the blood. It binds to a germ to help destroy it.', src: ['GLOSS'] },
      { t: "B cells that meet the germ's antigen can develop into antibody-making cells (plasma cells).", src: ['GLOSS'] },
      { t: 'Each antibody recognises one specific antigen.', src: ['WHO'] }
    ],
    inset(d, s, t, cx, cy, r) {
      d.dither(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.black, C.plum, 0.5);
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + 0.2; d.thick(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 3, C.green); d.disc(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, 2, C.yellow); }
      d.disc(cx, cy, 12, C.dgreen); d.disc(cx, cy - 1, 10, C.green); d.disc(cx - 4, cy - 5, 2, C.yellow);
      // three antibodies bound to the germ's tips
      [0.2 + Math.PI / 4, 0.2 + Math.PI, 0.2 + 7 * Math.PI / 4].forEach(a => {
        const tx = cx + Math.cos(a) * 19, ty = cy + Math.sin(a) * 19, bx = cx + Math.cos(a) * 39, by = cy + Math.sin(a) * 39;
        const px = -Math.sin(a) * 6, py = Math.cos(a) * 6, mx = cx + Math.cos(a) * 28, my = cy + Math.sin(a) * 28;
        d.thick(bx, by, mx, my, 3, C.yellow); d.thick(mx, my, tx + px, ty + py, 3, C.yellow); d.thick(mx, my, tx - px, ty - py, 3, C.yellow);
      });
    },
    insetLabel: 'sketch: antibodies bind a germ'
  },
  call: {
    label: 'Make the call', q: "Has Rosa's body met this germ before?",
    options: [
      { label: 'No. This is a first meeting.', correct: true, why: 'Right. There are no antibodies to it yet and no memory cells answer it. On a first meeting the antibody answer is slower than it will be next time.', src: ['GLOSS', 'WHOEU', 'WHO'] },
      { label: 'Yes. Memory cells remember it.', why: 'Not this time. Memory cells that remember a germ multiply and make antibody quickly. Here no memory cells answer at all.', src: ['PINK', 'GLOSS'] },
      { label: 'It does not matter. Any antibody will do.', why: 'Not so. Each antibody recognises one specific antigen, so Rosa needs antibodies made for this germ.', src: ['WHO'] }
    ],
    right: 'Now you know what you are up against. B cells work twice as hard.'
  },
  events: commonEvents.concat([
    { t: 'Another B cell wanders over from deeper in the tissue. B cells +1.', fx: s => { s.crew += 1; } }
  ]),
  win: [{ t: 'The germ is gone. Rosa\'s body has learned it: memory cells remain after the germ is defeated.', src: ['WHO'] }],
  lose: [{ t: 'The germ is spreading faster than your crew can answer. Rosa goes to the doctor.' }],
  time: [{ t: 'Day ten, and the germ is still here. Rosa goes back to the doctor.' }],
  debrief: [
    { t: 'Before the body has met a germ or a vaccine against it, it has made no antibodies to it.', src: ['GLOSS', 'WHOEU'] },
    { t: "B cells that meet the germ's antigen can develop into antibody-making cells (plasma cells). Each antibody recognises one antigen.", src: ['GLOSS', 'WHOEU', 'WHO'] },
    { t: 'An antibody is a protein in the blood. It binds to the germ to help destroy it.', src: ['GLOSS'] },
    { t: 'The body also forms memory cells, which remain after the germ is defeated.', src: ['WHO'] },
    { t: 'When the fight is over, the cells stop multiplying, and their numbers dwindle until only a few are left to keep watch.', src: ['EXPL'] },
    { t: 'If the body meets the same germ again, the antibody answer is much faster than the first time around. Leo\'s case shows a body that learned this germ from a vaccine.', src: ['WHO'] }
  ],
  realLife: 'In real life, ask a doctor about your own care. This game only shows how the body works. It names no vaccine and gives no schedule.',
  scenes: { main: { bg: (d) => sceneBg(d, 'first'), draw: (d, s, t) => drawScene(d, s, t, 'first'), labels: sceneLabels('first') } }
});

// ---------------- case 2: Leo and the green germ (a later meeting, after a vaccine) ----------------
Trail.addCase({
  id: 'vaccine-later', order: 101, group: 'Germs',
  title: 'Leo and the green germ',
  place: 'Beside a small blood vessel',
  patient: { name: 'Leo', age: 8, hair: C.brown, shirt: C.yellow },
  sources: SOURCES,
  meter: { name: 'Germs', start: 30, max: 100, growth: 7, rate: 0.13 },
  crew: { name: 'Memory cells', start: 4, power: 4, passive: 1, verb: 'Wake the memory cells',
    fact: { t: 'Memory cells that meet the same antigen again multiply and make antibody quickly.', src: ['PINK', 'GLOSS'] },
    text: 'Your crew goes after the germ. Memory cells +1.' },
  energy: { name: "Leo's energy", start: 6, max: 8 },
  days: 10,
  restText: 'Leo has a quiet day. Energy comes back, and one more memory cell joins your crew.',
  init(s) { s.sub.hist = [hist2(NOWX)]; s.sub.woke = false; },
  status(s) {
    if (!s.sub.woke) return [{ t: 'Cells with a gold rim are gathering near the germ. The antibody level is still low.' }];
    return [{ t: 'The antibody level is rising fast, faster than the first time around.', src: ['PINK', 'WHO'] }];
  },
  intro: [
    { scene: 'main', t: [
      { t: 'Leo, age eight, has picked up the same kind of green germ. It has got into the tissue beside a small blood vessel.' },
      { t: 'The strip below shows the antibody level in the blood over time. On Leo\'s strip there is an earlier story, long before the germ arrived: two rises and two falls.', src: ['GLOSS'] }] },
    { scene: 'main', t: [
      { t: 'You are Captain Bea, a B cell. B cells are white blood cells that help the body defend itself against infection.', src: ['GLOSS'], cls: 'fact' },
      { t: 'Cells with a gold rim are already gathering. Find out who they are and why they are so quick, wake them, and make the call.' }] }
  ],
  clues: [
    { t: 'The gold-rim cells are memory cells. Memory cells remember a germ the body has met before. Some keep circulating in the blood for many years.', src: ['GLOSS', 'PINK'] },
    { t: "Leo's record: he had a vaccine against this germ, given as more than one dose. A vaccine holds weakened or inactive parts of a germ, called antigen.", src: ['WHO'] },
    { t: 'The two earlier rises on the strip are the doses. After the later dose the memory cells made antibody quickly, and the level rose faster and higher than after the first.', src: ['PINK', 'WHO', 'WHOEU'] }
  ],
  crewHit(s, hit, api) { s.sub.woke = true; s.trouble -= hit; s.crew += 1; },
  dayEnd(s, api, out) {
    s.trouble += s.c.meter.growth + s.trouble * s.c.meter.rate - s.crew * s.c.crew.passive * s.power;
    s.trouble = Math.max(0, s.trouble);
    recordLevel(s, 'later');
  },
  doctor: {
    texts: [
      { t: "The doctor walks through Leo's strip, one dose at a time." },
      { t: 'For many vaccines, the first dose does not protect on its own. It “primes” the immune system.', src: ['PINK'] },
      { t: 'Some vaccines are given as several doses, weeks or months apart. The gap is sometimes needed to let long-lived antibodies and memory cells develop.', src: ['WHO'] },
      { t: 'For many vaccines, protection develops after the second or third dose. Vaccines differ in how many doses they need.', src: ['PINK', 'ECDC', 'EXPL'] }
    ],
    inset(d, s, t, cx, cy, r) {
      d.dither(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.black, C.navy, 0.3);
      const x0 = cx - 34, x1 = cx + 34, yb = cy + 18, hgt = 40;
      d.R(x0, cy - 24, 1, yb - cy + 25, C.lgrey); d.R(x0, yb, x1 - x0 + 1, 1, C.lgrey);
      const f = (x) => hist2(13 + (x - x0) / (x1 - x0) * (NOWX - 13));
      for (let x = x0 + 1; x < x1; x++) { const y = yb - Math.round(f(x) * hgt); d.R(x, y + 1, 1, yb - y - 1, C.plum); }
      for (let x = x0 + 1; x < x1; x++) d.thick(x, yb - f(x) * hgt, x + 1, yb - f(x + 1) * hgt, 2, C.yellow);
      [D1X, D2X].forEach(dx => { const x = x0 + (dx - 13) / (NOWX - 13) * (x1 - x0); for (let y = cy - 24; y < yb; y += 3) d.px(x, y, C.green); d.R(x - 2, yb + 3, 5, 3, C.green); });
    },
    insetLabel: "the doctor's dose chart"
  },
  call: {
    label: 'Make the call', q: "Why does Leo's body answer this germ so fast?",
    options: [
      { label: 'Memory cells from the vaccine remember it.', correct: true, why: 'Right. Memory cells stay after the doses. When the real germ arrives later, they remember it and the right antibodies are made quickly.', src: ['PINK', 'GLOSS', 'ECDC'] },
      { label: 'It is a first meeting with this germ.', why: 'Not this time. On a first meeting the body has no antibodies to the germ yet, and the answer is slower. Leo\'s answer is fast.', src: ['GLOSS', 'WHOEU', 'WHO'] },
      { label: 'The vaccine itself is fighting the germ.', why: 'Not so. A vaccine holds weakened or inactive parts of a germ. It is the body\'s own B cells that develop into antibody-making cells.', src: ['WHO', 'GLOSS'] }
    ],
    right: 'Your crew knows what it is looking for now. Memory cells work twice as hard.'
  },
  events: commonEvents.concat([
    { t: 'Another memory cell, carried in the blood, joins in. Memory cells +1.', src: ['PINK'], fx: s => { s.crew += 1; } }
  ]),
  win: [{ t: 'The germ is gone, and fast. Most of your crew stands down, and a few memory cells stay to keep watch.', src: ['EXPL', 'PINK'] }],
  lose: [{ t: 'Your crew never got going, and the germ is spreading. Leo goes to the doctor.' }],
  time: [{ t: 'Day ten, and your crew has not finished the job. Leo goes back to the doctor.' }],
  debrief: [
    { t: 'A vaccine holds weakened or inactive parts of a germ, called antigen.', src: ['WHO'] },
    { t: 'At the first dose, B cells that meet it develop into antibody-making cells, and the body forms memory cells. The level rises slowly; for many vaccines the first dose only “primes” the immune system.', src: ['GLOSS', 'WHO', 'EXPL', 'PINK'] },
    { t: 'With time the antibody level falls, but memory cells stay. Some keep circulating in the blood for many years.', src: ['PINK'] },
    { t: 'At a later dose the memory cells remember the antigen, multiply and make antibody quickly. More antibodies are made than the first time.', src: ['PINK', 'WHO', 'WHOEU'] },
    { t: 'Some vaccines are given as several doses, weeks or months apart. The gap is sometimes needed to let long-lived antibodies and memory cells develop. Doses given too close together can give a weaker response.', src: ['WHO', 'TIMING'] },
    { t: 'If the real germ arrives later, the memory cells remember it and the right antibodies are made quickly.', src: ['GLOSS', 'ECDC'] },
    { t: 'For some vaccines protection fades, and a booster is given to “boost” the response. For others, immunity can last a lifetime. Vaccines differ in how many doses they need.', src: ['PINK', 'GLOSS', 'ECDC'] }
  ],
  realLife: 'In real life, ask a doctor about your own care. This game only shows how the body works. It names no vaccine and gives no schedule.',
  scenes: { main: { bg: (d) => sceneBg(d, 'later'), draw: (d, s, t) => drawScene(d, s, t, 'later'), labels: sceneLabels('later') } }
});
})();
