// The Inside Trail: game engine. Cases live in cases/*.js and call Trail.addCase({...}).
// The contract for a case is in GUIDE.md. Do not change this file from a case agent.
(function () {
'use strict';

const W = 320, H = 180;
// DawnBringer 16 palette (a public pixel-art palette). Index numbers are used everywhere.
const P = ['#140c1c', '#442434', '#30346d', '#4e4a4e', '#854c30', '#346524', '#d04648', '#757161',
           '#597dce', '#d27d2c', '#8595a1', '#6daa2c', '#d2aa99', '#6dc2ca', '#dad45e', '#deeed6'];
const C = { black: 0, plum: 1, navy: 2, grey: 3, brown: 4, dgreen: 5, red: 6, olive: 7, blue: 8, amber: 9,
            lgrey: 10, green: 11, skin: 12, cyan: 13, yellow: 14, white: 15 };

const qs = new URLSearchParams(location.search);
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches || qs.has('still');

const canvas = document.getElementById('scene');
const main = canvas.getContext('2d');
let ctx = main;

// ---------- pixel drawing ----------
function col(c) { return typeof c === 'number' ? P[c] : c; }
function R(x, y, w, h, c) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col(c); ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function px(x, y, c) { R(x, y, 1, 1, c); }
function disc(x0, y0, r, c) { x0 = Math.round(x0); y0 = Math.round(y0); r = Math.round(r); for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); R(x0 - w, y0 + y, 2 * w + 1, 1, c); } }
function ellipse(x0, y0, rx, ry, c) { x0 = Math.round(x0); y0 = Math.round(y0); ry = Math.max(1, Math.round(ry)); for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry)))); R(x0 - w, y0 + y, 2 * w + 1, 1, c); } }
function ring(x0, y0, r, c) { x0 = Math.round(x0); y0 = Math.round(y0); let x = r, y = 0, e = 1 - r; while (x >= y) { [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]].forEach(([a, b]) => px(x0 + a, y0 + b, c)); y++; if (e < 0) e += 2 * y + 1; else { x--; e += 2 * (y - x) + 1; } } }
function line(x0, y0, x1, y1, c) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (let i = 0; i < 2000; i++) { px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
function thick(x0, y0, x1, y1, w, c) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); const r = Math.max(0, (w - 1) / 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (r < 1) px(x, y, c); else disc(x, y, r, c); } }
function poly(pts, c) { // filled polygon, scanline
  let y0 = Infinity, y1 = -Infinity; pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); } xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) R(Math.round(xs[i]), y, Math.round(xs[i + 1]) - Math.round(xs[i]) + 1, 1, c); }
}
function dither(x, y, w, h, c1, c2, density) { // density 0..1 of c2 over c1, ordered (Bayer 4x4)
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  R(x, y, w, h, c1); if (density === undefined) density = 0.5; if (density <= 0) return;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j; if ((B[(Y & 3) * 4 + (X & 3)] + 0.5) / 16 < density) px(X, Y, c2); }
}
function vgrad(x, y, w, h, c1, c2) { for (let j = 0; j < h; j++) dither(x, y + j, w, 1, c1, c2, j / Math.max(1, h - 1)); }
function capsule(x, y, w, h, fill, edge) { const r = Math.floor(h / 2); R(x + r, y, w - 2 * r, 2 * r + 1, edge); disc(x + r, y + r, r, edge); disc(x + w - 1 - r, y + r, r, edge); if (r >= 1) { R(x + r, y + 1, w - 2 * r, 2 * r - 1, fill); disc(x + r, y + r, r - 1, fill); disc(x + w - 1 - r, y + r, r - 1, fill); } }
function rrect(x, y, w, h, r, fill, edge) { if (edge !== undefined) { rrect(x, y, w, h, r, edge); rrect(x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1), fill); return; } R(x + r, y, w - 2 * r, h, fill); R(x, y + r, w, h - 2 * r, fill); if (r > 0) { disc(x + r, y + r, r, fill); disc(x + w - 1 - r, y + r, r, fill); disc(x + r, y + h - 1 - r, r, fill); disc(x + w - 1 - r, y + h - 1 - r, r, fill); } }

// 5x7 bitmap font, upper case, digits and a little punctuation
const FONT = {
  A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.', C: '.###.#...##....#....#....#...#.###.', D: '####.#...##...##...##...##...#####.',
  E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....', G: '.###.#...##....#.####...##...#.####', H: '#...##...##...#######...##...##...#',
  I: '#####..#....#....#....#....#..#####', J: '..###...#....#....#....#.#..#..##..', K: '#...##..#.#.#..##...#.#..#..#.#...#', L: '#....#....#....#....#....#....#####',
  M: '#...###.###.#.##...##...##...##...#', N: '#...###..##.#.##..###...##...##...#', O: '.###.#...##...##...##...##...#.###.', P: '####.#...##...#####.#....#....#....',
  Q: '.###.#...##...##...##.#.##..#..##.#', R: '####.#...##...#####.#.#..#..#.#...#', S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..',
  U: '#...##...##...##...##...##...#.###.', V: '#...##...##...##...##...#.#.#...#..', W: '#...##...##...##.#.##.#.##.#.#.#.#.', X: '#...##...#.#.#...#...#.#.#...##...#',
  Y: '#...##...#.#.#...#....#....#....#..', Z: '#####....#...#...#...#...#....#####', ' ': '...................................',
  '0': '.###.#...##..###.#.###..##...#.###.', '1': '..#...##....#....#....#....#...###.', '2': '.###.#...#....#...#...#...#...#####', '3': '####.....#....#.###.....#....#####.',
  '4': '#...##...##...######....#....#....#', '5': '######....####.....#....#....#####.', '6': '.###.#....#....####.#...##...#.###.', '7': '#####....#...#...#...#....#....#...',
  '8': '.###.#...##...#.###.#...##...#.###.', '9': '.###.#...##...#.####....#....#.###.', '!': '..#....#....#....#....#.........#..', '?': '.###.#...#....#...#...#.........#..',
  '.': '..............................#....', ':': '..........#.........#..............', '-': '...............###.................', "'": '..#....#...........................'
};
function text(str, x, y, c, scale, shadow) {
  scale = scale || 1; str = String(str).toUpperCase();
  if (shadow !== undefined) text(str, x + scale, y + scale, shadow, scale);
  for (let k = 0; k < str.length; k++) { const g = FONT[str[k]] || FONT['?']; for (let i = 0; i < 35; i++) if (g[i] === '#') R(x + (k * 6 + (i % 5)) * scale, y + Math.floor(i / 5) * scale, scale, scale, c); }
}
function textWidth(str, scale) { return (String(str).length * 6 - 1) * (scale || 1); }

// deterministic random
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(i, k) { return rng(i * 7919 + (k || 0) * 104729 + 17)(); }

// ---------- shared sprites ----------
const sprite = {
  // A white cell. o: {captain, happy, look:-1|0|1}
  whiteCell(x, y, r, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    disc(x, y, r, C.lgrey); disc(x, y, r - 1, C.white);
    if (r >= 6) { disc(x - 3, y - 3, 1, C.plum); disc(x, y - 4, 1, C.plum); disc(x + 3, y - 3, 1, C.plum); px(x - 2, y - 4, C.plum); px(x + 2, y - 4, C.plum); }
    else { px(x - 1, y - 2, C.plum); px(x + 1, y - 2, C.plum); }
    const ex = r >= 7 ? 3 : 2, lk = o.look || 0;
    R(x - ex + lk, y, 1, r >= 7 ? 3 : 2, C.black); R(x + ex + lk, y, 1, r >= 7 ? 3 : 2, C.black);
    if (o.happy && r >= 6) { px(x - 1, y + 4, C.red); px(x, y + 5, C.red); px(x + 1, y + 4, C.red); }
    if (o.captain) { R(x - r + 2, y - r + 1, 2 * r - 3, 2, C.red); R(x - r + 3, y - r, 2 * r - 5, 1, C.red); px(x + r - 2, y - r + 1, C.yellow); }
  },
  redCell(x, y, r) { r = r || 3; disc(x, y, r, C.red); if (r >= 3) disc(x, y, 1, C.plum); },
  // A rod-shaped bacterium. o: {changed, dead, flip}
  bacterium(x, y, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    const fill = o.dead ? C.olive : o.changed ? C.amber : C.green, edge = o.dead ? C.grey : o.changed ? C.brown : C.dgreen;
    capsule(x, y, 13, 7, fill, edge);
    if (!o.dead) { px(x + 4, y + 3, C.yellow); px(x + 8, y + 2, C.yellow); px(x - 1, y + 3, edge); px(x - 2, y + 2, edge); px(x - 3, y + 3, edge); px(x - 4, y + 4, edge); }
    else { px(x + 6, y, C.black); px(x + 7, y + 1, C.black); px(x + 6, y + 2, C.black); }
    if (o.changed && !o.dead) { R(x + 5, y - 1, 2, 2, C.black); R(x + 8, y + 6, 2, 2, C.black); }
  },
  virus(x, y) { x = Math.round(x); y = Math.round(y); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; line(x + Math.cos(a) * 3, y + Math.sin(a) * 3, x + Math.cos(a) * 5, y + Math.sin(a) * 5, C.blue); } disc(x, y, 3, C.blue); disc(x, y, 2, C.cyan); px(x, y, C.plum); px(x + 1, y, C.plum); },
  // A medicine molecule (a four-sided ring joined to a five-sided ring), hugely enlarged.
  molecule(x, y, c) { c = c === undefined ? C.yellow : c; x = Math.round(x); y = Math.round(y); R(x, y, 3, 1, c); R(x, y + 2, 3, 1, c); R(x, y, 1, 3, c); R(x + 2, y, 1, 3, c); px(x + 3, y + 1, c); R(x + 4, y, 2, 1, c); R(x + 4, y + 2, 2, 1, c); px(x + 6, y + 1, c); },
  // A seated child seen from the side, facing right. o: {hair, shirt, sad}
  kid(x, y, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    R(x - 6, y + 8, 13, 15, o.shirt === undefined ? C.green : o.shirt); R(x + 5, y + 12, 7, 3, o.shirt === undefined ? C.green : o.shirt); R(x + 11, y + 12, 2, 3, C.skin);
    R(x - 6, y + 23, 16, 5, C.navy); R(x + 7, y + 23, 4, 12, C.navy); R(x + 7, y + 35, 6, 2, C.black);
    disc(x, y, 7, C.skin); ellipse(x - 1, y - 4, 7, 4, o.hair === undefined ? C.brown : o.hair); R(x - 7, y - 4, 4, 7, o.hair === undefined ? C.brown : o.hair);
    disc(x - 3, y + 1, 2, C.skin); px(x - 3, y + 1, C.brown);
    px(x + 4, y - 1, C.black); px(x + 4, y, C.black);
    if (o.sad) { px(x + 3, y + 4, C.plum); px(x + 4, y + 3, C.plum); } else { px(x + 3, y + 3, C.plum); px(x + 4, y + 4, C.plum); }
    px(x + 7, y + 1, C.skin);
  },
  // A seated adult seen from the side, facing right. o: {hair, shirt}
  adult(x, y, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    const sh = o.shirt === undefined ? C.blue : o.shirt, hr = o.hair === undefined ? C.brown : o.hair;
    R(x - 8, y + 9, 17, 20, sh); R(x + 7, y + 14, 9, 4, sh); R(x + 15, y + 14, 3, 4, C.skin);
    R(x - 8, y + 29, 22, 6, C.navy); R(x + 10, y + 29, 5, 16, C.navy); R(x + 10, y + 45, 8, 2, C.black);
    disc(x, y, 8, C.skin); ellipse(x - 1, y - 5, 8, 4, hr); R(x - 8, y - 5, 4, 8, hr);
    disc(x - 4, y + 1, 2, C.skin); px(x - 4, y + 1, C.brown);
    px(x + 5, y - 1, C.black); px(x + 5, y, C.black); R(x + 3, y + 4, 3, 1, C.plum); px(x + 8, y + 1, C.skin);
  },
  // A standing doctor facing left. o: {hair, coat, tool:true}
  doctor(x, y, o) {
    o = o || {}; x = Math.round(x); y = Math.round(y);
    R(x - 4, y + 38, 4, 14, C.navy); R(x + 2, y + 38, 4, 14, C.navy); R(x - 6, y + 51, 6, 2, C.black); R(x + 2, y + 51, 6, 2, C.black);
    rrect(x - 9, y + 8, 19, 32, 3, o.coat === undefined ? C.white : o.coat, C.lgrey); R(x - 1, y + 9, 2, 30, C.lgrey);
    R(x - 3, y + 8, 7, 3, C.cyan);
    disc(x, y, 7, C.skin); ellipse(x + 1, y - 4, 7, 4, o.hair === undefined ? C.black : o.hair); R(x + 3, y - 4, 5, 8, o.hair === undefined ? C.black : o.hair);
    px(x - 4, y - 1, C.black); px(x - 4, y, C.black); px(x - 4, y + 3, C.plum); px(x - 3, y + 4, C.plum);
    if (o.tool !== false) { thick(x - 8, y + 14, x - 20, y + 10, 3, C.white); R(x - 27, y + 7, 7, 4, C.grey); R(x - 30, y + 8, 3, 2, C.yellow); }
  }
};

// ---------- state, sound, engine ----------
const Trail = window.Trail = { cases: [], addCase(c) { this.cases.push(c); }, C, P, W, H };
let s = null;            // the game state for the case being played
let view = null;         // the current panel view
let sceneName = 'title';
let tNow = 0;

let soundOn = !qs.has('mute'); let AC = null;
const SFX = { tap: [[660, .05, 0]], clue: [[880, .05, 0], [1175, .09, .06]], good: [[523, .08, 0], [659, .08, .08], [784, .16, .16]], bad: [[330, .12, 0], [247, .22, .12]], event: [[440, .06, 0], [554, .08, .08]], win: [[523, .1, 0], [659, .1, .1], [784, .1, .2], [1047, .3, .3]], lose: [[392, .15, 0], [330, .15, .15], [262, .35, .3]] };
function sfx(name) { if (!soundOn) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t0 = AC.currentTime + 0.01; (SFX[name] || []).forEach(([f, d, st]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + st); g.gain.exponentialRampToValueAtTime(0.05, t0 + st + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + st + d); o.connect(g); g.connect(AC.destination); o.start(t0 + st); o.stop(t0 + st + d + 0.03); }); } catch (e) { /* sound is optional */ } }
const sndBtn = document.getElementById('snd');
function paintSnd() { sndBtn.textContent = 'Sound: ' + (soundOn ? 'on' : 'off'); sndBtn.setAttribute('aria-pressed', String(soundOn)); }
sndBtn.addEventListener('click', () => { soundOn = !soundOn; paintSnd(); sfx('tap'); }); paintSnd();

let rand = rng(qs.has('seed') ? +qs.get('seed') : (Date.now() & 0xffffff));

// helpers handed to case code
const api = {
  t: () => tNow,
  anim(kind) { if (s) s.anim = { kind, t0: tNow }; },
  since(kind) { if (REDUCE) return Infinity; return s && s.anim && s.anim.kind === kind ? tNow - s.anim.t0 : Infinity; },
  rand: () => rand(),
  sfx
};
const d = { W, H, P, C, R, px, disc, ellipse, ring, line, thick, poly, dither, vgrad, capsule, rrect, text, textWidth, rng, hash, sprite, reduce: REDUCE,
  since: (k) => api.since(k),
  wob(i, t, amp, speed) { return REDUCE ? 0 : Math.sin(t * (speed || 2) + i * 1.7) * (amp === undefined ? 1 : amp); } };
Trail.draw = d; Trail.api = api;

function srcTag(src) { return src && src.length ? '<sup class="src">[' + src.join(', ') + ']</sup>' : ''; }
function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function para(p) { if (typeof p === 'string') p = { t: p }; return '<p' + (p.cls ? ' class="' + p.cls + '"' : '') + '>' + esc(p.t) + srcTag(p.src) + '</p>'; }

const elWhere = document.getElementById('where'), elText = document.getElementById('text'), elCh = document.getElementById('choices'), elHud = document.getElementById('hud'), elLabels = document.getElementById('labels'), elScroll = document.getElementById('scroll');

function show(v) {
  view = v; sceneName = v.scene || sceneName;
  elWhere.textContent = v.where || '';
  elText.innerHTML = (v.title ? '<h2>' + esc(v.title) + '</h2>' : '') + (v.html || '') + (v.texts || []).map(para).join('');
  elCh.innerHTML = '';
  let n = 0;
  (v.choices || []).forEach(ch => {
    const b = document.createElement('button'); b.type = 'button';
    if (ch.group) { b.className = 'ch grp'; b.disabled = true; b.textContent = ch.group; elCh.appendChild(b); return; }
    n++; b.className = 'ch'; b.dataset.key = String(n); b.dataset.id = ch.id || '';
    b.innerHTML = '<b>' + n + '</b><span>' + esc(ch.label) + '</span>' + (ch.hint ? '<small>' + esc(ch.hint) + '</small>' : '');
    b.disabled = !!ch.disabled;
    b.addEventListener('click', () => { if (b.disabled) return; sfx('tap'); ch.fn(); });
    elCh.appendChild(b);
  });
  elScroll.scrollTop = 0;
  renderHud(); renderLabels(); renderSources();
  if (REDUCE) requestAnimationFrame(frame);
}
document.addEventListener('keydown', e => { if (e.key >= '1' && e.key <= '9') { const b = elCh.querySelector('button.ch[data-key="' + e.key + '"]'); if (b && !b.disabled) b.click(); } });

function renderHud() {
  if (!s || !view || view.noHud) { elHud.innerHTML = '<div class="m">Pick a case</div><div class="m">Read the clues</div><div class="m">Make the call</div><div class="m">Clear the trouble</div>'; return; }
  const c = s.c, tr = Math.max(0, Math.min(1, s.trouble / c.meter.max));
  const trc = tr > 0.7 ? '#d04648' : tr > 0.4 ? '#d27d2c' : '#6daa2c';
  const en = s.energy / c.energy.max;
  elHud.innerHTML =
    '<div class="m">Day <b>' + Math.min(s.day, c.days) + '</b> of ' + c.days + '<div class="bar"><i style="width:' + (100 * Math.min(s.day, c.days) / c.days) + '%;background:#597dce"></i></div></div>' +
    '<div class="m">' + esc(c.meter.name) + ' <b>' + Math.max(0, Math.round(s.trouble)) + '</b><div class="bar"><i style="width:' + (100 * tr) + '%;background:' + trc + '"></i></div></div>' +
    '<div class="m">' + esc(c.crew.name) + ' <b>' + s.crew + '</b><div class="bar"><i style="width:' + Math.min(100, 100 * s.crew / 12) + '%;background:#deeed6"></i></div></div>' +
    '<div class="m">' + esc(c.energy.name) + ' <b>' + s.energy + '</b><div class="bar"><i style="width:' + (100 * en) + '%;background:#dad45e"></i></div></div>';
}
// A placeholder for cases written as text first (draft: true, no scenes yet).
const GENERIC = {
  bg(dd, st) { dither(0, 0, W, H, C.plum, C.black, 0.3); for (let i = 0; i < 50; i++) px(hash(i, 71) * W, hash(i, 72) * H, C.grey);
    R(0, 150, W, 2, C.red); dither(0, 152, W, 18, C.plum, C.black, 0.25); R(0, 170, W, 2, C.red);
    const m = 'PICTURE COMING'; text(m, (W - textWidth(m)) / 2, 8, C.grey, 1); },
  draw(dd, st, t) {
    for (let i = 0; i < 11; i++) sprite.redCell(((i * 31 + t * 26) % 345) - 12, 161 + d.wob(i, t, 1.5), 3);
    const n = st ? Math.ceil(st.trouble / 4) : 0;
    for (let i = 0; i < n; i++) { const x = 120 + hash(i, 73) * 185, y = 26 + hash(i, 74) * 110; disc(x + d.wob(i, t, 2, 1.2), y + d.wob(i + 3, t, 2, 1), 4, C.amber); disc(x + d.wob(i, t, 2, 1.2), y + d.wob(i + 3, t, 2, 1), 2, C.red); }
    for (let i = 0; i < (st ? st.crew : 0); i++) sprite.whiteCell(30 + (i * 23) % 90, 136 - (i % 3) * 14 + d.wob(i, t, 1, 2), 5, { look: 1 });
    sprite.whiteCell(40, 70 + d.wob(0, t, 2, 2), 9, { captain: true, happy: !!(st && (st.called || st.outcome === 'cleared')) });
  },
  labels(st) { return st && st.c ? [{ x: 160, y: 30, text: st.c.place }] : []; }
};
function curScene() {
  if (sceneName === 'title') return TITLE;
  if (sceneName === 'doctor') return DOCTOR;
  const sc = s && s.c.scenes;
  return (sc && (sc[sceneName] || sc.main)) || (s ? GENERIC : TITLE);
}
function renderLabels() {
  const sc = curScene(); const L = sc.labels ? sc.labels(s || {}) : [];
  elLabels.innerHTML = L.map(l => '<span class="' + (l.align || '') + '" style="left:' + (100 * l.x / W) + '%;top:' + (100 * l.y / H) + '%">' + esc(l.text) + '</span>').join('');
}
function renderSources() {
  const box = document.getElementById('srcbox');
  const src = s ? s.c.sources : null;
  let h = '<p><b>Where each fact comes from.</b> Every sentence that states a fact about the body carries a tag such as [S5]; the tag points to a source below. The meters, numbers, days and characters are game rules and drawings, not medical measurements. Pictures are schematic and not to scale. No clinician has read this prototype yet.</p>';
  if (src) h += Object.keys(src).map(k => { const x = src[k]; return '<p><b>[' + esc(k) + ']</b> ' + esc(x.t) + '. ' + esc(x.org) + (x.date ? ', ' + esc(x.date) : '') + (x.sec ? ', ' + esc(x.sec) : '') + '. <a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.url) + '</a></p>'; }).join('');
  else h += '<p>Pick a case to see its sources.</p>';
  box.innerHTML = h;
}

// ---------- the engine's own scenes ----------
const bgCache = {};
function cachedBg(key, fn) {
  if (!bgCache[key]) { const oc = document.createElement('canvas'); oc.width = W; oc.height = H; const keep = ctx; ctx = oc.getContext('2d'); try { fn(); } finally { ctx = keep; } bgCache[key] = oc; }
  main.drawImage(bgCache[key], 0, 0);
}
const TITLE = {
  bg() { vgrad(0, 0, W, 120, C.black, C.plum); R(0, 120, W, 60, C.plum); for (let i = 0; i < 40; i++) px(hash(i, 1) * W, hash(i, 2) * 110, C.grey);
    R(0, 146, W, 2, C.red); dither(0, 148, W, 22, C.plum, C.black, 0.25); R(0, 170, W, 2, C.red); dither(0, 172, W, 8, C.brown, C.plum, 0.4);
    const t1 = 'THE INSIDE', t2 = 'TRAIL'; text(t1, (W - textWidth(t1, 3)) / 2, 14, C.yellow, 3, C.brown); text(t2, (W - textWidth(t2, 3)) / 2, 42, C.yellow, 3, C.brown);
    const t3 = 'A GERM DETECTIVE GAME'; text(t3, (W - textWidth(t3, 1)) / 2, 70, C.cyan, 1); },
  draw(dd, st, t) {
    cachedBg('title', TITLE.bg);
    for (let i = 0; i < 12; i++) sprite.redCell(((i * 29 + t * 24) % 350) - 15, 159 + d.wob(i, t, 1.5), 3);
    sprite.whiteCell(70, 118 + d.wob(0, t, 2, 2.4), 10, { captain: true, happy: true });
    for (let i = 0; i < 4; i++) sprite.whiteCell(34 + i * 18 - (i > 1 ? 50 : 0), 134 + d.wob(i + 1, t, 1.5, 3) - (i > 1 ? 0 : 0), 5, { look: 1 });
    sprite.virus(220 + d.wob(1, t, 3, 1.3), 112 + d.wob(2, t, 3, 1.1));
    sprite.virus(262 + d.wob(3, t, 3, 1.2), 128 + d.wob(4, t, 3, 1.4));
    sprite.bacterium(236 + d.wob(5, t, 2, 1.2), 128 + d.wob(6, t, 2, 1.3));
    sprite.bacterium(276 + d.wob(7, t, 2, 1.1), 104 + d.wob(8, t, 2, 1.6), { changed: true });
    if (!REDUCE && Math.floor(t * 2) % 2 === 0) { const s4 = 'PRESS 1 OR TAP A CHOICE'; text(s4, (W - textWidth(s4)) / 2, 86, C.lgrey, 1); }
  },
  labels() { return []; }
};
// A doctor's office. The case draws what the doctor sees inside the round view (doctor.inset).
const DOCTOR = {
  bg() {
    dither(0, 0, W, 120, C.blue, C.navy, 0.18); R(0, 112, W, 4, C.navy); dither(0, 116, W, 64, C.brown, C.plum, 0.2);
    for (let x = 0; x < W; x += 32) R(x, 116, 1, 64, C.plum);
    rrect(16, 16, 46, 54, 2, C.white, C.lgrey); // eye chart
    text('E', 34, 22, C.black, 2); text('FP', 31, 40, C.black, 1); text('TOZ', 30, 50, C.black, 1); text('LPED', 27, 59, C.black, 1);
    R(84, 126, 86, 8, C.olive); R(84, 126, 86, 2, C.lgrey); R(90, 134, 4, 30, C.grey); R(160, 134, 4, 30, C.grey); // exam table
  },
  draw(dd, st, t) {
    cachedBg('doctor', DOCTOR.bg);
    const pt = (st && st.c && st.c.patient) || {};
    if (pt.adult || (pt.age && pt.age >= 16)) sprite.adult(118, 82, { hair: pt.hair, shirt: pt.shirt });
    else sprite.kid(118, 92, { hair: pt.hair, shirt: pt.shirt, sad: !(st && st.outcome === 'cleared') });
    sprite.doctor(176, 76 + d.wob(0, t, 0.6, 1.5), { tool: !(st && st.c && st.c.doctor && st.c.doctor.tool === false) });
    // the round view
    const cx = 262, cy = 64, r = 44;
    disc(cx, cy, r + 3, C.black); disc(cx, cy, r + 1, C.grey);
    main.save(); main.beginPath(); main.arc(cx, cy, r, 0, Math.PI * 2); main.clip();
    R(cx - r, cy - r, 2 * r + 1, 2 * r + 1, C.black);
    if (st && st.c && st.c.doctor && st.c.doctor.inset) st.c.doctor.inset(d, st, t, cx, cy, r); else text('?', cx - 6, cy - 10, C.grey, 3);
    main.restore();
    ring(cx, cy, r, C.lgrey); ring(cx, cy, r + 1, C.black);
    thick(216, 96, 140, 92, 1, C.lgrey); // line of sight from the view to the patient
  },
  labels(st) { const l = st && st.c && st.c.doctor && st.c.doctor.insetLabel; return l ? [{ x: 262, y: 120, text: l }] : []; }
};

function frame(ms) {
  tNow = REDUCE ? 0 : ms / 1000;
  ctx = main; main.setTransform(1, 0, 0, 1, 0, 0);
  const sc = curScene();
  try {
    if (sc === TITLE || sc === DOCTOR) sc.draw(d, s, tNow);
    else {
      const key = (s ? s.c.id : '') + ':' + sceneName + ':' + (sc.bgKey ? sc.bgKey(s) : '');
      if (sc.bg) cachedBg(key, () => sc.bg(d, s)); else R(0, 0, W, H, C.black);
      sc.draw(d, s, tNow);
    }
  } catch (e) { console.error(e); }
  if (!REDUCE) requestAnimationFrame(frame);
}

// ---------- game flow ----------
function title() {
  s = null; sceneName = 'title';
  show({ scene: 'title', where: 'Welcome', noHud: true,
    texts: [
      'You lead a small crew inside the body. Each case gives you a patient, a few symptoms and a trail of clues.',
      'Look closer to find clues, send your crew, rest, and visit the doctor. When you know what the trouble is, make the call. A right call makes your crew twice as strong.',
      { t: 'The facts in the game come from approved health sources, and each one carries a tag you can look up under Sources. The meters and numbers are game rules.', cls: 'fact' }
    ],
    choices: [{ id: 'play', label: 'Pick a case', fn: caseMenu }, { id: 'mystery', label: 'Mystery case (picked for you)', fn: () => startCase(Trail.cases[Math.floor(rand() * Trail.cases.length)], true) }]
  });
}
function caseMenu() {
  const groups = []; Trail.cases.forEach(c => { const g = c.group || 'Cases'; if (!groups.includes(g)) groups.push(g); });
  const ch = [];
  groups.forEach(g => { ch.push({ group: g }); Trail.cases.filter(c => (c.group || 'Cases') === g).forEach(c => ch.push({ id: 'case-' + c.id, label: c.title, hint: c.patient ? c.patient.name + ', ' + c.patient.age : '', fn: () => startCase(c) })); });
  ch.push({ group: ' ' }); ch.push({ id: 'back', label: 'Back to the start', fn: title });
  show({ scene: 'title', where: 'Pick a case', noHud: true, texts: ['Each case is a different patient and a different kind of trouble. You find out what the trouble is by playing.'], choices: ch });
}

function startCase(c, mystery) {
  s = { c, day: 1, trouble: c.meter.start, crew: c.crew.start, energy: c.energy.start, clueI: 0, clues: [], doctor: false,
        called: false, callTries: 0, used: {}, score: 0, power: 1, anim: null, sub: {}, outcome: null, eventsUsed: {}, mystery: !!mystery, firstCrew: true, log: [] };
  if (c.init) c.init(s, api);
  introStep(0);
}
function introStep(i) {
  const c = s.c;
  if (i >= (c.intro || []).length) { turn(); return; }
  const it = c.intro[i];
  if (it.enter) it.enter(s, api);
  show({ scene: it.scene || 'main', where: c.place + ' · Case: ' + c.title, texts: it.t, choices: [{ id: 'next', label: i + 1 < c.intro.length ? 'Continue' : 'Start the case', fn: () => introStep(i + 1) }] });
}
function where() { return s.c.place + ' · Day ' + Math.min(s.day, s.c.days); }
function turn() {
  const c = s.c; sceneName = 'main';
  const st = c.status ? c.status(s) : [];
  const ch = [];
  const moreClues = s.clueI < c.clues.length;
  ch.push({ id: 'look', label: c.lookLabel || 'Look closer', hint: moreClues ? '1 energy · clue ' + (s.clueI + 1) + ' of ' + c.clues.length : 'no new clues', disabled: !moreClues || s.energy < 1, fn: () => act('look') });
  ch.push({ id: 'crew', label: c.crew.verb, hint: '2 energy', disabled: s.energy < 2, fn: () => act('crew') });
  ch.push({ id: 'rest', label: c.restLabel || 'Rest for a day', hint: '+3 energy', fn: () => act('rest') });
  ch.push({ id: 'doctor', label: c.doctor.label || 'Visit the doctor', hint: s.doctor ? 'seen · 1 energy' : '1 energy', disabled: s.energy < 1, fn: () => act('doctor') });
  (c.tools || []).forEach(tl => {
    const avail = (!tl.requires || (tl.requires === 'doctor' && s.doctor) || (tl.requires === 'call' && s.called));
    if (!avail) return;
    const done = tl.once && s.used[tl.id];
    ch.push({ id: 'tool-' + tl.id, label: tl.label, hint: done ? 'done' : (tl.hint || ''), disabled: done || s.energy < (tl.energy || 0), fn: () => act('tool', tl) });
  });
  if (!s.called) ch.push({ id: 'call', label: c.call.label || 'Make the call', hint: 'no day passes', fn: callScreen });
  const texts = st.map(x => typeof x === 'string' ? { t: x } : x);
  if (s.clues.length) texts.push({ t: 'Clues so far: ' + s.clues.length + ' of ' + c.clues.length + '.', cls: '' });
  texts.push({ t: s.called ? 'You made the call. Now clear the trouble.' : 'What will you do today?' });
  show({ scene: 'main', where: where(), texts, choices: ch });
}

function act(kind, tool) {
  const c = s.c; const out = [];
  let scene = 'main';
  if (kind === 'look') {
    s.energy -= 1; const cl = c.clues[s.clueI++]; s.clues.push(cl); s.score += 5; api.anim('look'); sfx('clue');
    out.push(Object.assign({ cls: 'fact' }, cl));
  } else if (kind === 'crew') {
    s.energy -= 2; api.anim('crew'); sfx('good');
    if (s.firstCrew && c.crew.fact) { out.push(Object.assign({ cls: 'fact' }, c.crew.fact)); }
    s.firstCrew = false;
    out.push({ t: c.crew.text });
    const hit = s.crew * c.crew.power * s.power;
    if (c.crewHit) c.crewHit(s, hit, api); else s.trouble -= hit;
  } else if (kind === 'rest') {
    s.energy = Math.min(c.energy.max, s.energy + 3); s.crew += 1; api.anim('rest');
    out.push({ t: c.restText || 'A quiet day. Energy comes back, and one more helper joins the crew.' });
  } else if (kind === 'doctor') {
    s.energy -= 1; s.doctor = true; scene = 'doctor'; sfx('event');
    c.doctor.texts.forEach(x => out.push(x));
  } else if (kind === 'tool') {
    s.energy -= (tool.energy || 0); s.used[tool.id] = (s.used[tool.id] || 0) + 1;
    (tool.use(s, api) || []).forEach(x => out.push(x));
    if (tool.scene) scene = tool.scene;
  }
  endOfDay(out);
  show({ scene, where: where(), texts: out, choices: [{ id: 'next', label: 'Continue', fn: afterDay }] });
}
function endOfDay(out) {
  const c = s.c;
  (c.tools || []).forEach(tl => { if (s.used[tl.id] && tl.daily) (tl.daily(s, api, out) || []).forEach(x => out.push(x)); });
  if (c.dayEnd) c.dayEnd(s, api, out);
  else s.trouble += c.meter.growth + s.trouble * c.meter.rate - s.crew * (c.crew.passive === undefined ? 1 : c.crew.passive) * s.power;
  if (rand() < (c.eventRate === undefined ? 0.4 : c.eventRate)) {
    const pool = (c.events || []).filter((e, i) => !s.eventsUsed[i] && (!e.when || e.when(s)));
    if (pool.length) { const e = pool[Math.floor(rand() * pool.length)]; s.eventsUsed[c.events.indexOf(e)] = true; if (e.fx) e.fx(s, api); out.push(Object.assign({ cls: 'ev' }, e)); sfx('event'); }
  }
  s.trouble = Math.max(0, Math.min(c.meter.max, s.trouble)); s.energy = Math.max(0, Math.min(c.energy.max, s.energy)); s.crew = Math.max(0, s.crew);
  if (s.trouble <= 0.5) { s.trouble = 0; s.outcome = 'cleared'; }
  else if (s.trouble >= c.meter.max) s.outcome = 'lost';
  else if (s.day >= c.days) s.outcome = 'time';
  if (!s.outcome) s.day++;
}
function afterDay() { if (s.outcome) end(); else turn(); }

function callScreen() {
  const c = s.c;
  const ch = c.call.options.map((o, i) => ({ id: 'opt-' + i, label: o.label, fn: () => makeCall(o) }));
  ch.push({ id: 'back', label: 'Not yet. Go back.', fn: turn });
  show({ scene: 'main', where: where(), texts: [{ t: c.call.q }, { t: s.clues.length ? 'You have ' + s.clues.length + ' of ' + c.clues.length + ' clues.' : 'You have no clues yet. A guess is allowed, but a wrong call costs energy.' }], choices: ch });
}
function makeCall(o) {
  const c = s.c; const out = [];
  if (o.correct) {
    s.called = true; s.power = c.call.power || 2; s.score += s.callTries === 0 ? 40 : 20; sfx('good'); api.anim('called');
    out.push({ t: o.why, src: o.src, cls: 'good' }); out.push({ t: c.call.right || 'Your crew knows what it is looking for now. It works twice as hard.' });
  } else {
    s.callTries++; s.energy = Math.max(0, s.energy - 1); sfx('bad');
    out.push({ t: o.why, src: o.src, cls: 'bad' }); out.push({ t: 'A wrong call costs 1 energy. Find another clue and try again.' });
  }
  show({ scene: 'main', where: where(), texts: out, choices: [{ id: 'next', label: 'Continue', fn: turn }] });
}

function end() {
  const c = s.c, o = s.outcome; const out = [];
  let pts = s.score;
  if (o === 'cleared') { pts += 30 + Math.max(0, c.days - s.day) * 3; sfx('win'); } else sfx('lose');
  (c[o === 'cleared' ? 'win' : o === 'lost' ? 'lose' : 'time'] || []).forEach(x => out.push(Object.assign({ cls: o === 'cleared' ? 'good' : 'bad' }, typeof x === 'string' ? { t: x } : x)));
  if (!s.called) { const right = c.call.options.find(x => x.correct); out.push({ t: 'You did not make the call. The answer was: ' + right.label + '.', cls: 'bad' }); out.push({ t: right.why, src: right.src }); }
  pts = Math.max(0, Math.round(pts));
  const rank = pts >= 110 ? 'Chief of the Crew' : pts >= 80 ? 'Sharp Scout' : pts >= 50 ? 'Steady Helper' : 'Trainee';
  let html = '<p class="score">Score ' + pts + ' · ' + rank + '</p>';
  out.push({ t: 'What happened, step by step', cls: 'ev' });
  (c.debrief || []).forEach(x => out.push(Object.assign({ cls: 'fact' }, x)));
  out.push({ t: c.realLife || 'In real life, a doctor decides what is needed. This game only shows how the body works.' });
  s.anim = { kind: 'end', t0: tNow };
  show({ scene: 'main', where: c.place + ' · Case closed', title: o === 'cleared' ? 'Case closed' : 'Back to the doctor', html, texts: out,
    choices: [{ id: 'again', label: 'Play this case again', fn: () => startCase(c) }, { id: 'menu', label: 'Pick another case', fn: caseMenu }, { id: 'title', label: 'Back to the start', fn: title }] });
}

// ---------- loading ----------
function load(names, done) {
  let i = 0;
  (function next() {
    if (i >= names.length) return done();
    const sc = document.createElement('script'); sc.src = 'cases/' + names[i++] + '.js';
    sc.onload = next; sc.onerror = () => { console.error('case file failed to load: ' + sc.src); next(); };
    document.head.appendChild(sc);
  })();
}
const only = qs.get('case');
const files = only ? [only.split(':')[0]] : (window.TRAIL_CASES || []);
load(files, () => {
  Trail.cases.sort((a, b) => (a.order || 99) - (b.order || 99));
  const want = only && only.includes(':') ? only.split(':')[1] : null;
  if (only) { const c = want ? Trail.cases.find(x => x.id === want) : Trail.cases[0]; if (c) startCase(c); else title(); }
  else title();
  requestAnimationFrame(frame);
  if (REDUCE) frame(0);
});

// test hooks
window.__trail = {
  state: () => s, view: () => view, scene: () => sceneName,
  choices: () => Array.from(elCh.querySelectorAll('button.ch:not(.grp)')).map(b => ({ id: b.dataset.id, text: b.textContent, disabled: b.disabled })),
  choose(id) { const b = Array.from(elCh.querySelectorAll('button.ch:not(.grp)')).find(x => x.dataset.id === id); if (!b) throw new Error('no choice ' + id); if (b.disabled) throw new Error('choice disabled ' + id); b.click(); },
  redraw() { frame(performance.now()); }
};
})();
