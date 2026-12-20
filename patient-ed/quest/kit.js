// Copied from quest-demos/library/kit.js on 2026-12-20 for the patient demos (wall title, page title and count path changed).
// Shared code for the math demo library: the scene, the hand, controller and mouse controls, the two
// panels (the demo list on the left, the readout on the right) and the headset view. Each demo is a
// small module in demos/ that draws its own maths with the helpers handed to it here.
//
// Math frame: x to the right, y away from the viewer, z up, one unit = 18 cm at the starting size.
import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';

export { THREE };
export const C = { green: 0x83c167, red: 0xfc6255, blue: 0x58c4dd, yellow: 0xffe14d, pink: 0xff5fa2, teal: 0x29abca, grey: 0x9aa3b2, white: 0xffffff, grid: 0x29abca };
export const css = n => '#' + n.toString(16).padStart(6, '0');
export const fmt = (v, d = 2) => { const r = Math.abs(v) < 0.5 * 10 ** -d ? 0 : v; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d); };
export const vecText = v => '(' + fmt(v.x) + ', ' + fmt(v.y) + ', ' + fmt(v.z) + ')';
export const SANS = '-apple-system, "Segoe UI", Roboto, "Noto Sans", Helvetica, Arial, sans-serif';
export const SERIF = 'Georgia, "Noto Serif", "Times New Roman", serif';
export function rounded(x, X, Y, W, H, R) { x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R); x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath(); }
export function wrapText(x, text, X, Y, W, lh) { let line = ''; for (const w of text.split(' ')) { if (x.measureText(line + w).width > W && line) { x.fillText(line.trim(), X, Y); Y += lh; line = ''; } line += w + ' '; } x.fillText(line.trim(), X, Y); return Y + lh; }
// Line segments of the whole-number lattice from -N to N (axes left out), and the three axes.
export function latticePoints(N = 2) { const p = []; for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) { if (a === 0 && b === 0) continue; p.push(-N, a, b, N, a, b, a, -N, b, a, N, b, a, b, -N, a, b, N); } return p; }
export const axesPoints = (N = 2) => [-N, 0, 0, N, 0, 0, 0, -N, 0, 0, N, 0, 0, 0, -N, 0, 0, N];
// A repeatable random source (mulberry32), so a demo's points are the same on every visit.
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Liang-Barsky: the part of the line p0 + t d inside the square |x|, |y| <= h, as two [x, y] ends, or null.
export function clipLine(px, py, dx, dy, h = 2) {
  let t0 = -1e9, t1 = 1e9;
  for (const [p, d] of [[px, dx], [py, dy]]) { if (Math.abs(d) < 1e-12) { if (Math.abs(p) > h) return null; continue; } const a = (-h - p) / d, b = (h - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
  return t1 > t0 ? [[px + t0 * dx, py + t0 * dy], [px + t1 * dx, py + t1 * dy]] : null;
}
// Marching squares: segments where f(x, y) = 0 over the square |x|, |y| <= h, as a flat list x0, y0, x1, y1, ...
export function contour(f, h = 2, n = 60) {
  const v = [], out = [], c = i => -h + 2 * h * i / n;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(f(c(i), c(j)));
  const at = (i, j) => v[j * (n + 1) + i];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = [[c(i), c(j), at(i, j)], [c(i + 1), c(j), at(i + 1, j)], [c(i + 1), c(j + 1), at(i + 1, j + 1)], [c(i), c(j + 1), at(i, j + 1)]], pts = [];
    for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4]; if ((a[2] < 0) !== (b[2] < 0)) { const t = a[2] / (a[2] - b[2]); pts.push(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])); } }
    if (pts.length === 4) out.push(...pts); else if (pts.length === 8) out.push(...pts);
  }
  return out;
}
export const sigmoid = t => 1 / (1 + Math.exp(-t));
// erf by Abramowitz and Stegun 7.1.26 (error below 1.5e-7), and the standard normal's cumulative probability.
export function erf(x) { const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); }
export const Phi = x => 0.5 * (1 + erf(x / Math.SQRT2));
export const clampBox = (v, L = 2) => { v.x = Math.max(-L, Math.min(L, v.x)); v.y = Math.max(-L, Math.min(L, v.y)); v.z = Math.max(-L, Math.min(L, v.z)); return v; };
export function softSnap(v, tol = 0.06) { for (const c of ['x', 'y', 'z']) { const r = Math.round(v[c] * 2) / 2; if (Math.abs(v[c] - r) < tol) v[c] = r; } return v; }
// A 3 by 3 matrix drawn with brackets; cols is three Vector3 columns, colours one per column.
export function drawMatrix(x, cols, colours, X, Y, size = 50) {
  const dx = size * 2.5, dy = size * 1.5; x.textAlign = 'center'; x.font = size + 'px ' + SERIF;
  for (let c = 0; c < 3; c++) { x.fillStyle = colours[c]; const v = cols[c].toArray(); for (let r = 0; r < 3; r++) x.fillText(fmt(v[r]), X + dx * (c + 0.5) + 16, Y + dy * (r + 0.75)); }
  const H = dy * 3 + 6, W = dx * 3 + 32; x.strokeStyle = '#e8eaee'; x.lineWidth = 4; x.lineCap = 'square';
  x.beginPath(); x.moveTo(X + 18, Y); x.lineTo(X, Y); x.lineTo(X, Y + H); x.lineTo(X + 18, Y + H); x.stroke();
  x.beginPath(); x.moveTo(X + W - 18, Y); x.lineTo(X + W, Y); x.lineTo(X + W, Y + H); x.lineTo(X + W - 18, Y + H); x.stroke();
  x.textAlign = 'left'; return Y + H;
}

// John's Apps puts a fixed bar of its own above every page it serves. The canvas and the landing list start below it,
// and the 3D view uses the height that is left. Without the bar (the headset app, a local copy) the offset is zero.
function barH() { const b = document.getElementById('ps-appbar'); return b ? Math.ceil(b.getBoundingClientRect().height) : 0; }
function viewH() { return Math.max(1, window.innerHeight - barH()); }
function placeBelowBar(canvas) { const t = barH() + 'px'; canvas.style.position = 'fixed'; canvas.style.left = '0'; canvas.style.top = t; const l = document.getElementById('landing'); if (l) l.style.top = t; }
// Each copy of the library counts opened demos under its own GoatCounter prefix: the John's Apps copy sets data-count-base
// on <html> (John's Apps loads GoatCounter itself), and the headset and local copies use the path in their own tag.
function countBase() { const b = document.documentElement.dataset.countBase; if (b) return b; try { return JSON.parse(document.querySelector('script[data-goatcounter]').dataset.goatcounterSettings).path || '/patient-ed/quest'; } catch (e) { return '/patient-ed/quest'; } }
// ---------- the chart panel: an error curve beside the model (2026-12-05) ----------
// A demo that returns chart() gets a second panel on its left. chart() returns
//   { title, xlabel, ylabel, log, floor, ymin, ymax, ymaxMin, ytop, yn, xmax, xstep, xticks: [{ i, label }],
//     series: [{ name, color, ys, n, faint, dots, mark }], lines: [{ y, color, name }] }
// ys are read at x = 0, 1, 2, ...; n limits how many are drawn; mark moves the dot off the last point.
export function niceCeil(v) { if (!(v > 0)) return 1; const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1.0000001 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
const tickText = v => { const a = Math.abs(v), s = a >= 100 ? a.toFixed(0) : a >= 1 ? String(+a.toFixed(2)) : a === 0 ? '0' : a < 0.001 ? (+a.toPrecision(2)).toExponential().replace('e-', 'e−') : String(+a.toPrecision(2)); return (v < 0 && a > 0 ? '−' : '') + s; };   // a tick below 0.001 reads 1e−6: 0.000001 ran into the axis label
export function chartRange(c) {
  const count = s => Math.max(0, Math.min(s.ys.length, s.n === undefined ? s.ys.length : s.n));
  let hi = -Infinity, lo = Infinity, len = 1;
  for (const s of c.series) { const n = count(s); len = Math.max(len, n); for (let i = 0; i < n; i++) { const v = s.ys[i]; if (Number.isFinite(v)) { if (v > hi) hi = v; if (v < lo) lo = v; } } }
  for (const l of c.lines || []) { if (l.y > hi) hi = l.y; if (l.y < lo) lo = l.y; }
  if (hi === -Infinity) { hi = 1; lo = 0; }
  const xmax = Math.max(1, c.xmax !== undefined ? c.xmax : len - 1);
  // the top of the scale is the next round number above the data, never below ymaxMin and never above ytop
  hi = Math.max(hi, c.ymaxMin === undefined ? -Infinity : c.ymaxMin); if (c.ytop !== undefined) hi = Math.min(hi, c.ytop);
  if (c.log) { const ymin = c.ymin || c.floor || 1e-4, ymax = c.ymax || 10 ** Math.ceil(Math.log10(Math.max(hi, ymin * 10)) - 1e-9); return { xmax, ymin, ymax, count }; }
  const ymin = c.ymin !== undefined ? c.ymin : lo < 0 ? -niceCeil(-lo) : 0, ymax = c.ymax !== undefined ? c.ymax : niceCeil(Math.max(hi, 1e-6));
  return { xmax, ymin, ymax: ymax > ymin ? ymax : ymin + 1, count };
}
export function drawChart(x, W, H, c) {
  x.clearRect(0, 0, W, H); rounded(x, 4, 4, W - 8, H - 8, 28); x.fillStyle = 'rgba(12,14,18,0.9)'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#2f3540'; x.stroke();
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#e8eaee'; x.font = '600 38px ' + SANS; x.fillText(c.title || '', 44, 66);
  // the key: one swatch and name for each curve and each level line
  let kx = 44, ky = 112; x.font = '25px ' + SANS;
  const key = (name, color, dash, alpha) => { if (!name) return; const w = 46 + x.measureText(name).width + 30; if (kx + w > W - 30 && kx > 44) { kx = 44; ky += 34; }
    x.globalAlpha = alpha; x.strokeStyle = color; x.lineWidth = 5; x.setLineDash(dash); x.beginPath(); x.moveTo(kx, ky - 8); x.lineTo(kx + 34, ky - 8); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; x.fillStyle = color; x.fillText(name, kx + 46, ky); kx += w; };
  for (const s of c.series) key(s.name, s.color, [], s.faint ? 0.55 : 1); for (const l of c.lines || []) key(l.name, l.color, [8, 7], 0.9);
  const L = 140, R = W - 40, T = ky + 30, B = H - 92, r = chartRange(c), lg = v => Math.log10(Math.max(v, r.ymin));
  const X = i => L + (R - L) * i / r.xmax, Yv = v => c.log ? (lg(v) - lg(r.ymin)) / (lg(r.ymax) - lg(r.ymin)) : (v - r.ymin) / (r.ymax - r.ymin), Y = v => B - (B - T) * Math.max(-0.02, Math.min(1.02, Yv(v)));
  // level lines and numbers up the side
  const yt = []; if (c.log) { for (let e = Math.round(Math.log10(r.ymin)); e <= Math.round(Math.log10(r.ymax)); e++) yt.push(10 ** e); } else for (let i = 0, n = c.yn || 4; i <= n; i++) yt.push(r.ymin + (r.ymax - r.ymin) * i / n);
  x.font = '23px ' + SANS; x.textAlign = 'right'; x.textBaseline = 'middle';
  for (const v of yt) { x.strokeStyle = '#262c36'; x.lineWidth = 2; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(R, Y(v)); x.stroke(); x.fillStyle = '#9aa3b2'; x.fillText(tickText(v), L - 12, Y(v)); }
  // numbers along the bottom
  let xt = c.xticks; if (!xt) { xt = []; const st = Math.max(1, niceCeil(r.xmax / 4)); for (let i = 0; i <= r.xmax + 1e-9; i += st) xt.push({ i, label: String(Math.round(i * (c.xstep || 1))) }); }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; for (const tk of xt) { x.strokeStyle = '#596273'; x.beginPath(); x.moveTo(X(tk.i), B); x.lineTo(X(tk.i), B + 8); x.stroke(); x.fillStyle = '#9aa3b2'; x.fillText(tk.label, X(tk.i), B + 34); }
  x.strokeStyle = '#596273'; x.lineWidth = 2; x.beginPath(); x.moveTo(L, T); x.lineTo(L, B); x.lineTo(R, B); x.stroke();
  x.fillStyle = '#c3c9d3'; x.font = '25px ' + SANS; if (c.xlabel) x.fillText(c.xlabel, (L + R) / 2, H - 28);
  if (c.ylabel) { x.save(); x.translate(32, (T + B) / 2); x.rotate(-Math.PI / 2); x.fillText(c.ylabel, 0, 0); x.restore(); }
  x.textAlign = 'left';
  for (const l of c.lines || []) { x.globalAlpha = 0.9; x.strokeStyle = l.color; x.lineWidth = 3; x.setLineDash([8, 7]); x.beginPath(); x.moveTo(L, Y(l.y)); x.lineTo(R, Y(l.y)); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
  // the curves, with a dot on the newest value of each
  x.save(); x.beginPath(); x.rect(L - 12, T - 14, R - L + 24, B - T + 28); x.clip(); x.lineJoin = 'round'; x.lineCap = 'round';
  for (const s of c.series) { const n = r.count(s); if (!n) continue;
    x.globalAlpha = s.faint ? 0.5 : 1; x.strokeStyle = s.color; x.fillStyle = s.color; x.lineWidth = s.faint ? 3 : 4.5; x.beginPath(); let pen = false;
    for (let i = 0; i < n; i++) { const v = s.ys[i]; if (!Number.isFinite(v)) { pen = false; continue; } if (pen) x.lineTo(X(i), Y(v)); else x.moveTo(X(i), Y(v)); pen = true; } x.stroke();
    if (s.dots) for (let i = 0; i < n; i++) if (Number.isFinite(s.ys[i])) { x.beginPath(); x.arc(X(i), Y(s.ys[i]), 5.5, 0, 7); x.fill(); }
    const m = s.mark === undefined ? n - 1 : s.mark; if (!s.faint && m >= 0 && m < n && Number.isFinite(s.ys[m])) { x.beginPath(); x.arc(X(m), Y(s.ys[m]), 10, 0, 7); x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#0c0e12'; x.stroke(); } }
  x.restore(); x.globalAlpha = 1;
}
// What a chart shows, as one string: the panel is redrawn only when this changes.
export function chartKey(c) { const r = chartRange(c); return [c.title, r.xmax, r.ymin, r.ymax].concat(c.series.map(s => { const n = r.count(s); let sum = 0; for (let i = 0; i < n; i++) sum += s.ys[i]; return n + ':' + sum + ':' + s.ys[n - 1] + ':' + s.mark; }), (c.lines || []).map(l => l.y)).join('|'); }

export function start(demos) {
  const V3 = THREE.Vector3, Q = THREE.Quaternion, $ = id => document.getElementById(id);
  const diag = window.__diag = { errors: [], xr: 'unknown', session: null, frames: 0, demo: 'home' };
  window.addEventListener('error', e => diag.errors.push(String(e.message)));
  window.addEventListener('unhandledrejection', e => diag.errors.push(String(e.reason)));
  const HOME = { pos: new V3(0, 1.1, -0.75), scale: 0.18 }, Y = new V3(0, 1, 0), UP = new V3(0, 1, 0);

  // ---------- renderer, scene, camera ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(window.innerWidth, viewH());
  renderer.setClearColor(0x000000, 1); renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
  document.body.appendChild(renderer.domElement); placeBelowBar(renderer.domElement);
  { const bar = document.getElementById('ps-appbar'); if (bar && window.ResizeObserver) new ResizeObserver(() => window.dispatchEvent(new Event('resize'))).observe(bar); }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / viewH(), 0.02, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 2.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(1, 3, 2); scene.add(sun);
  const stage = new THREE.Group(); scene.add(stage);
  const math = new THREE.Group(); math.rotation.x = -Math.PI / 2; stage.add(math);
  const homeStage = () => { stage.position.copy(HOME.pos); stage.quaternion.identity(); stage.scale.setScalar(HOME.scale); };
  homeStage();

  const HOMEDEMO = { update() {}, draw() {}, reset() {}, buttons: [], hint: '' };
  let demo = HOMEDEMO, demoIdx = -1, handles = [], dirty = true, isAR = false, dim = false, touched = false, placePending = 0;
  const isHome = () => demoIdx < 0;

  // ---------- helpers handed to each demo ----------
  const qa = new Q(), dirv = new V3();
  const k = {
    THREE, C, css, fmt, math,
    dirty: () => { dirty = true; },
    add: o => { math.add(o); return o; },
    segs(points, color, opacity = 1) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
      l.frustumCulled = false; return l;
    },
    // The floor grid and axes that never move, so the viewer can see where space was.
    refGrid(N = 2) {
      const p = []; for (let a = -N; a <= N; a++) p.push(-N, a, 0, N, a, 0, a, -N, 0, a, N, 0); p.push(0, 0, -N, 0, 0, N);
      return k.add(k.segs(p, 0x9aa3b2, 0.22));
    },
    arrow(color, o = {}) {
      const R = o.shaft || 0.035, HEAD = o.head || 0.26, HR = o.headR || 0.1;
      const mat = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.35, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1, 16).translate(0, 0.5, 0), mat);
      const head = new THREE.Mesh(new THREE.ConeGeometry(HR, HEAD, 24).translate(0, HEAD / 2, 0), mat);
      math.add(shaft, head);
      const a = { mat, shaft, head,
        set(from, to) {
          dirv.copy(to).sub(from); const L = dirv.length(), h = Math.min(HEAD, L);
          if (L > 1e-5) dirv.divideScalar(L); else dirv.set(0, 0, 1);
          qa.setFromUnitVectors(UP, dirv);
          shaft.position.copy(from); shaft.quaternion.copy(qa); shaft.scale.set(1, Math.max(L - h, 1e-4), 1); shaft.visible = a.visible && L - h > 1e-3;
          head.quaternion.copy(qa); head.position.copy(from).addScaledVector(dirv, L - h); head.scale.setScalar(Math.max(h / HEAD, 1e-3)); head.visible = a.visible && L > 1e-3;
        }, visible: true };
      return a;
    },
    // A letter that always faces the viewer; hat draws the unit-vector caret above it.
    label(text, color, o = {}) {
      const wide = o.wide || 1, c = document.createElement('canvas'); c.width = 256 * wide; c.height = 128; const x = c.getContext('2d');
      x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = (o.upright ? '' : 'italic ') + (o.px || 80) + 'px ' + SERIF; x.fillText(text, 128 * wide, 100);
      if (o.hat) { x.strokeStyle = color; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(110, 38); x.lineTo(128, 20); x.lineTo(146, 38); x.stroke(); }
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
      s.scale.set(0.84 * wide * (o.size || 1), 0.42 * (o.size || 1), 1); math.add(s); return s;
    },
    // Lines whose points change every frame: arr holds count points, flush(n) sends the first n to the screen.
    dyn(count, color, opacity = 1, strip = false) {
      const arr = new Float32Array(count * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const obj = new (strip ? THREE.Line : THREE.LineSegments)(g, new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
      obj.frustumCulled = false; math.add(obj);
      return { arr, obj, put(i, v) { arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; }, flush(n) { g.attributes.position.needsUpdate = true; if (n !== undefined) g.setDrawRange(0, n); } };
    },
    // A flat four-cornered sheet, for planes; set(a, b, c, d) takes the corners in order round the edge.
    quad(color, opacity = 0.3) {
      const arr = new Float32Array(18), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); mesh.frustumCulled = false; math.add(mesh);
      const edge = k.dyn(8, color, Math.min(1, opacity * 3));
      return { mesh, edge, set(a, b, c, d) { [a, b, c, a, c, d].forEach((v, i) => { arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; }); g.attributes.position.needsUpdate = true;
        [a, b, b, c, c, d, d, a].forEach((v, i) => edge.put(i, v)); edge.flush(); } };
    },
    // A straight rail for a slider ball: constrain keeps the ball on it, t(v) reads 0 at a and 1 at b.
    rail(a, b) {
      const d = b.clone().sub(a), L2 = d.lengthSq(); math.add(k.segs([a.x, a.y, a.z, b.x, b.y, b.z], 0xffffff, 0.5));
      const t = v => Math.max(0, Math.min(1, v.clone().sub(a).dot(d) / L2));
      return { t, at: u => a.clone().addScaledVector(d, u), constrain: v => { const u = t(v); v.copy(a).addScaledVector(d, u); return v; } };
    },
    // The graph z = f(x, y) over a square, coloured by height, with a faint grid drawn on it.
    surface(f, o = {}) {
      const N = o.n || 44, S = o.half || 2, pos = [], col = [], idx = [], c = new THREE.Color(), lo = new THREE.Color(o.lo || 0x173a5e), mid = new THREE.Color(o.mid || 0x3aa7c4), hi = new THREE.Color(o.hi || 0xf0e6a0);
      let z0 = Infinity, z1 = -Infinity; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const z = f(-S + 2 * S * i / N, -S + 2 * S * j / N); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const x = -S + 2 * S * i / N, y = -S + 2 * S * j / N, z = f(x, y), t = (z - z0) / Math.max(z1 - z0, 1e-9);
        pos.push(x, y, z); if (t < 0.4) c.lerpColors(lo, mid, t / 0.4); else c.lerpColors(mid, hi, (t - 0.4) / 0.6); col.push(c.r, c.g, c.b);
        if (i < N && j < N) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: o.opacity ?? 0.92, depthWrite: (o.opacity ?? 0.92) > 0.6 })); mesh.frustumCulled = false; math.add(mesh);
      const wire = [], m = o.every || 4; for (let a = 0; a <= N; a += m) for (let b = 0; b < N; b++) {
        const u = -S + 2 * S * a / N, v0 = -S + 2 * S * b / N, v1 = -S + 2 * S * (b + 1) / N;
        wire.push(u, v0, f(u, v0) + 0.006, u, v1, f(u, v1) + 0.006, v0, u, f(v0, u) + 0.006, v1, u, f(v1, u) + 0.006);
      }
      mesh.wire = k.segs(wire, 0xffffff, 0.22); math.add(mesh.wire); return mesh;
    },
    // A sheet given by a rule p(u, v, out) for u and v from 0 to 1; set(rule) moves its points, so the sheet can bend.
    param(nu, nv, color, o = {}) {
      const pos = new Float32Array((nu + 1) * (nv + 1) * 3), idx = [], lines = [], v = new V3(), eu = o.everyU || 8, ev = o.everyV || 4;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = j * (nu + 1) + i; if (i < nu && j % ev === 0) lines.push(a, a + 1); if (j < nv && i % eu === 0) lines.push(a, a + nu + 1); }
      const attr = new THREE.BufferAttribute(pos, 3), g = new THREE.BufferGeometry(), gl = new THREE.BufferGeometry(); g.setAttribute('position', attr); g.setIndex(idx); gl.setAttribute('position', attr); gl.setIndex(lines);
      const op = o.opacity ?? 0.8, mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: op > 0.6 })); mesh.frustumCulled = false;
      const wire = new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: o.wire ?? 0.3, depthWrite: false })); wire.frustumCulled = false; math.add(mesh, wire);
      return { mesh, wire, set(rule) { for (let j = 0, n = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, n += 3) { rule(i / nu, j / nv, v); pos[n] = v.x; pos[n + 1] = v.y; pos[n + 2] = v.z; } attr.needsUpdate = true; g.computeVertexNormals(); } };
    },
    // A solid ball that is only drawn, never held.
    ball(color, r = 0.085) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color })); math.add(m); return m; },
    // A surface z = f(x, y) whose shape changes: set(f, colour) moves its points; colour(x, y, z, c) paints each one.
    liveSurface(o = {}) {
      const N = o.n || 36, S = o.half || 2, cx = o.cx || 0, cy = o.cy || 0, pos = new Float32Array((N + 1) * (N + 1) * 3), col = new Float32Array(pos.length), idx = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
      const op = o.opacity ?? 0.85, mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: op > 0.6 })); mesh.frustumCulled = false; math.add(mesh);
      const c = new THREE.Color();
      return { mesh, set(f, colour) {
        for (let j = 0, n = 0; j <= N; j++) for (let i = 0; i <= N; i++, n += 3) {
          const x = cx - S + 2 * S * i / N, y = cy - S + 2 * S * j / N, z = f(x, y); pos[n] = x; pos[n + 1] = y; pos[n + 2] = z;
          colour(x, y, z, c); col[n] = c.r; col[n + 1] = c.g; col[n + 2] = c.b;
        }
        g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
      } };
    },
    // A ball the viewer can take hold of. p is its place in the math frame; constrain(v) may move v.
    handle(p, color, o = {}) {
      const radius = o.radius || 0.15;
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), mat); math.add(mesh);
      const h = { p: p.clone(), color, radius, mat, mesh, held: false, hover: false, constrain: o.constrain || null, onRelease: o.onRelease || null, solid: !!o.solid };
      handles.push(h); return h;
    },
  };

  // ---------- panels and buttons (they ride with the model and turn to face the viewer) ----------
  const buttons = [];
  function makeButton(parent, w, h, x, y, spec) {
    const c = document.createElement('canvas'); c.height = 128; c.width = Math.round(128 * w / h);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    mesh.position.set(x, y, 0); parent.add(mesh);
    const b = Object.assign({ canvas: c, tex, mesh, w, h, hover: false, drawn: null, label: () => '', sub: () => '', show: () => true, active: () => false, act: () => {} }, spec);
    buttons.push(b); return b;
  }
  function drawButton(b) {
    const label = b.label(), sub = b.sub(), on = b.active(), key = [label, sub, b.hover, on].join('|');
    if (b.drawn === key) return; b.drawn = key;
    const x = b.canvas.getContext('2d'), W = b.canvas.width; x.clearRect(0, 0, W, 128); rounded(x, 4, 4, W - 8, 120, 26);
    x.fillStyle = b.hover ? '#29abca' : on ? '#23485a' : 'rgba(24,28,36,0.92)'; x.fill();
    x.lineWidth = 3; x.strokeStyle = b.hover ? '#7fd6ea' : on ? '#29abca' : '#3a414d'; x.stroke();
    x.fillStyle = b.hover ? '#04141a' : '#e8eaee'; x.textBaseline = 'middle';
    // text too wide for its button is set smaller, down to four fifths of its size, so it is never cut off
    const fit = (t, px, weight, least = 0.8) => { let f = px; x.font = weight + f + 'px ' + SANS; while (f > px * least && x.measureText(t).width > W - 56) { f--; x.font = weight + f + 'px ' + SANS; } };
    if (sub) { x.textAlign = 'left'; fit(label, 40, '600 '); x.fillText(label, 30, 46); fit(sub, 25, ''); x.fillStyle = b.hover ? '#0b3340' : '#9aa3b2'; x.fillText(sub, 30, 92); }
    else { x.textAlign = 'center'; fit(label, 44, '600 ', 0.55); x.fillText(label, W / 2, 66); }   // a long plain label shrinks to fit (2026-12-06)
    b.tex.needsUpdate = true;
  }
  // right: the readout for the demo that is open, with the buttons that move between demos above it
  const info = new THREE.Group(); info.position.set(3.4, 0.55, 1.0); stage.add(info);
  const pc = document.createElement('canvas'); pc.width = 768; pc.height = 720; const pctx = pc.getContext('2d');
  const ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace; ptex.anisotropy = 4;
  info.add(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.53), new THREE.MeshBasicMaterial({ map: ptex, transparent: true })));
  const inDemo = () => !isHome();
  makeButton(info, 0.84, 0.28, -0.93, 1.48, { label: () => 'All demos', show: inDemo, act: () => go('') });
  makeButton(info, 0.84, 0.28, 0, 1.48, { label: () => 'Previous', show: inDemo, act: () => go(demos[(demoIdx - 1 + demos.length) % demos.length].id) });
  makeButton(info, 0.84, 0.28, 0.93, 1.48, { label: () => 'Next', show: inDemo, act: () => go(demos[(demoIdx + 1) % demos.length].id) });
  [0, 1].forEach(n => makeButton(info, 0.84, 0.28, -0.93 + n * 0.93, -1.48, {
    label: () => demo.buttons && demo.buttons[n] ? demo.buttons[n].label() : '',
    show: () => inDemo() && !!(demo.buttons && demo.buttons[n]), act: () => { demo.buttons[n].act(); dirty = true; } }));
  makeButton(info, 0.84, 0.28, 0.93, -1.48, { label: () => 'Reset', show: inDemo, act: () => { demo.reset(); if (renderer.xr.isPresenting) placePending = 1; else { homeStage(); homeCamera(); } dirty = true; } });
  makeButton(info, 0.84, 0.28, 0.93, -1.82, { label: () => dim ? 'Show room' : 'Dim room', show: () => inDemo() && isAR, act: () => { dim = !dim; } });
  // left: the chart of the demo that is open, when it has one (an error curve that grows as the demo runs)
  const plot = new THREE.Group(); plot.position.set(-3.4, 0.55, 1.0); stage.add(plot);
  const CW = 768, CH = 600, cc = document.createElement('canvas'); cc.width = CW; cc.height = CH; const cctx = cc.getContext('2d');
  const ctex = new THREE.CanvasTexture(cc); ctex.colorSpace = THREE.SRGBColorSpace; ctex.anisotropy = 4;
  plot.add(new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.7 * CH / CW), new THREE.MeshBasicMaterial({ map: ctex, transparent: true })));
  let chartDrawn = '';
  const hasChart = () => !isHome() && typeof demo.chart === 'function';
  function drawPlot() { if (!hasChart()) return; const c = demo.chart(), key = chartKey(c); if (key === chartDrawn) return; chartDrawn = key; drawChart(cctx, CW, CH, c); ctex.needsUpdate = true; }
  function drawPanel() {
    const x = pctx, W = 768, H = 720; x.clearRect(0, 0, W, H); rounded(x, 4, 4, W - 8, H - 8, 28); x.fillStyle = 'rgba(12,14,18,0.9)'; x.fill();
    x.lineWidth = 2; x.strokeStyle = '#2f3540'; x.stroke(); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = '#e8eaee'; x.font = '600 42px ' + SANS; x.fillText(demos[demoIdx].title, 44, 72);
    demo.draw(x, W, H);
    x.textAlign = 'left'; x.font = '24px ' + SANS; x.fillStyle = '#7f8896'; wrapText(x, demo.hint || '', 44, 650, W - 88, 32);
    ptex.needsUpdate = true; drawPlot();
  }
  // the landing wall: every demo, in columns by subject
  const wall = new THREE.Group(); wall.position.set(0, 0.45, -1.2); stage.add(wall);
  function textPlane(parent, text, w, h, x, y, font, color) {
    const c = document.createElement('canvas'); c.height = 128; c.width = Math.round(128 * w / h); const g = c.getContext('2d');
    g.fillStyle = color; g.font = font; g.textBaseline = 'middle'; g.fillText(text, 14, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(x, y, 0); parent.add(m); return m;
  }
  // The wall opens on the list of subjects, and a subject opens its own page of demos in three columns
  // (2026-12-06, when the library grew past 200 demos and tabs no longer fitted).
  const ORDER = ['Linear algebra', 'Calculus', 'Vector calculus', 'Differential equations', 'Dynamics', 'Complex numbers', 'Geometry', 'Curves and surfaces', 'Topology',
    'Groups and symmetry', 'Category theory', 'Groupoids', 'Number theory', 'Graphs and counting', 'Probability', 'Statistics', 'Optimization', 'Fourier and signals',
    'ML: models', 'ML: training', 'ML: neural networks', 'ML: data and probability', 'ML: evaluation', 'ML: reinforcement learning'];
  const rank = g => { const i = ORDER.indexOf(g); return i < 0 ? ORDER.length : i; };
  const groups = [...new Set(demos.map(d => d.group))].sort((p, q) => rank(p) - rank(q)), RW = 1.95, RH = 0.42, GAP = 0.05, TOP = 1.2, colX = c => (c - 1) * (RW + 0.1);
  const pageOf = d => groups.indexOf(d.group);
  let page = -1;                                           // -1 is the list of subjects; n is the page of groups[n]
  textPlane(wall, 'How the body works', 3.2, 0.5, -1.45, TOP + 1.18, '600 84px ' + SANS, '#e8eaee');
  textPlane(wall, 'Point at a subject and pinch to open it.', 3.2, 0.26, -1.45, TOP + 0.82, '52px ' + SANS, '#9aa3b2').userData.show = () => page < 0;
  textPlane(wall, 'Point at a demo and pinch to open it.', 3.2, 0.26, -1.45, TOP + 0.82, '52px ' + SANS, '#9aa3b2').userData.show = () => page >= 0;
  makeButton(wall, 0.9, 0.3, 2.56, TOP + 1.12, { label: () => dim ? 'Show room' : 'Dim room', show: () => isHome() && isAR, act: () => { dim = !dim; } });
  makeButton(wall, 1.1, 0.3, colX(2) + RW / 2 - 0.55, TOP + 0.4, { id: 'subjects', label: () => 'All subjects', show: () => isHome() && page >= 0, act: () => { page = -1; } });
  groups.forEach((gname, n) => {
    const list = demos.filter(d => d.group === gname);
    makeButton(wall, RW, RH, colX(n % 3), TOP + 0.36 - Math.floor(n / 3) * (RH + GAP), { id: 'subject:' + n, label: () => gname, sub: () => list.length + (list.length === 1 ? ' demo' : ' demos'), show: () => isHome() && page < 0, act: () => { page = n; } });
    textPlane(wall, gname.toUpperCase(), 2 * RW, 0.26, colX(0) + RW / 2, TOP + 0.4, '600 62px ' + SANS, '#7fd6ea').userData.show = () => page === n;
    list.forEach((d, i) => makeButton(wall, RW, RH, colX(i % 3), TOP - 0.02 - Math.floor(i / 3) * (RH + GAP), { id: d.id, label: () => d.title, sub: () => d.blurb, show: () => isHome() && page === n, act: () => go(d.id) }));
  });
  const showHeads = () => wall.children.forEach(m => { if (m.userData.show) m.visible = m.userData.show(); });
  const backdrop = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.84, side: THREE.BackSide, depthWrite: false }));
  backdrop.renderOrder = -10; backdrop.visible = false; scene.add(backdrop);

  // ---------- opening a demo, or the landing screen (index -1) ----------
  function open(i) {
    for (const inp of inputs.concat([mouse])) end(inp, null);
    for (const o of math.children.slice()) { math.remove(o); o.traverse(n => { n.geometry && n.geometry.dispose(); n.isInstancedMesh && n.dispose(); for (const m of [].concat(n.material || [])) { m.map && m.map.dispose(); m.dispose(); } }); }
    handles = []; demoIdx = i; if (i >= 0) page = pageOf(demos[i]); demo = i < 0 ? HOMEDEMO : demos[i].create(k); diag.demo = i < 0 ? 'home' : demos[i].id; dirty = true; touched = false; chartDrawn = '';
    document.title = (i < 0 ? '' : demos[i].title + ' | ') + 'How the body works';
    if ($('demoTitle') && i >= 0) { $('demoTitle').textContent = demos[i].title; $('demoBlurb').textContent = demos[i].blurb; }
    if (!renderer.xr.isPresenting) { homeStage(); homeCamera(); }
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: countBase() + (i < 0 ? '' : '/' + demos[i].id) });
  }
  // The address after # names the open demo, so Back returns to the landing screen.
  function route() { const i = demos.findIndex(d => d.id === location.hash.slice(1)); if (i !== demoIdx || demo === HOMEDEMO && i >= 0) open(i); }
  function go(id) { if (window.__sound && window.__sound.stopAll) window.__sound.stopAll(); if (location.hash.slice(1) !== id) history.pushState(null, '', id ? '#' + id : location.pathname + location.search); route(); }
  window.addEventListener('popstate', route);
  function buildLanding() {                                // the same list as the wall, as rows on the flat page
    const list = $('list'); if (!list) return;
    for (const gname of groups) {
      const sect = document.createElement('section'), h = document.createElement('h2'); h.textContent = gname; sect.appendChild(h); list.appendChild(sect);
      for (const d of demos.filter(d => d.group === gname)) {
        const row = document.createElement('div'); row.className = 'drow';
        const b = document.createElement('button'); b.type = 'button'; b.className = 'name'; b.textContent = d.title; b.dataset.id = d.id; b.addEventListener('click', () => go(d.id));
        const t = document.createElement('span'); t.className = 'desc'; t.textContent = d.blurb; row.append(b, t); sect.appendChild(row);
      }
    }
    if ($('count')) $('count').textContent = demos.length + ' demos in ' + groups.length + ' subjects';
    const find = $('find'); if (find) find.addEventListener('input', () => {          // the box above the list keeps the rows that hold every word typed
      const words = find.value.toLowerCase().split(/\s+/).filter(Boolean);
      for (const sect of list.children) { let any = false; for (const row of sect.querySelectorAll('.drow')) { const text = (sect.firstChild.textContent + ' ' + row.textContent).toLowerCase(), ok = words.every(w => text.includes(w)); row.style.display = ok ? '' : 'none'; any = any || ok; } sect.style.display = any ? '' : 'none'; }
    });
    if ($('back')) $('back').addEventListener('click', () => go(''));
  }

  // ---------- pointers: two tracked hands or controllers, plus the mouse ----------
  const makeInput = i => ({ i, connected: false, tracked: false, fake: false, isHand: false, src: null, grab: new V3(1e6, 1e6, 1e6), rayO: new V3(), rayD: new V3(0, 0, -1),
    mode: null, kind: null, handle: null, near: false, dist: 0, offset: new V3(), hit: null });
  const inputs = [makeInput(0), makeInput(1)], mouse = makeInput(2); mouse.fake = true;
  const t1 = new V3(), t2 = new V3(), t3 = new V3(), inv = new THREE.Matrix4(), head = new V3(), fwd = new V3();
  const handleWorld = (h, out) => math.localToWorld(out.copy(h.p));
  const rayPoint = (inp, d, out) => out.copy(inp.rayD).multiplyScalar(d).add(inp.rayO);
  function pick(inp) {
    const s = stage.scale.x; let best = null;
    for (const h of handles) {                            // a hand close enough to touch a ball
      if (h.held) continue; const d = handleWorld(h, t1).distanceTo(inp.grab), nearR = Math.max(0.055, h.radius * s * 1.8);
      if (d < nearR && (!best || d < best.d)) best = { type: 'handle', h, near: true, d, dist: 0 };
    }
    if (best) return best;
    for (const h of handles) {                            // otherwise the pointing ray
      if (h.held) continue; const c = handleWorld(h, t1), t = t2.copy(c).sub(inp.rayO).dot(inp.rayD); if (t <= 0 || t > 5) continue;
      const miss = rayPoint(inp, t, t3).distanceTo(c);
      if (miss < h.radius * s * 1.5 && (!best || t < best.dist)) best = { type: 'handle', h, near: false, d: miss, dist: t };
    }
    for (const b of buttons) {
      if (!b.mesh.visible) continue; inv.copy(b.mesh.matrixWorld).invert();
      const o = t1.copy(inp.rayO).applyMatrix4(inv), p = rayPoint(inp, 1, t2).applyMatrix4(inv).sub(o);
      if (Math.abs(p.z) < 1e-6) continue; const u = -o.z / p.z; if (u <= 0 || u > 5) continue;
      if (Math.abs(o.x + p.x * u) < b.w / 2 && Math.abs(o.y + p.y * u) < b.h / 2 && (!best || u < best.dist)) best = { type: 'button', b, near: false, d: 0, dist: u };
    }
    return best;
  }
  const base = { pos: new V3(), quat: new Q(), scale: 1, g: [], p: [] }, dq = new Q();
  function rebaseStage() { base.pos.copy(stage.position); base.quat.copy(stage.quaternion); base.scale = stage.scale.x; base.g = inputs.filter(x => x.mode === 'stage'); base.p = base.g.map(x => x.grab.clone()); }
  function updateStage() {
    const g = base.g; if (!g.length) return;
    if (g.length === 1) { stage.position.copy(base.pos).add(g[0].grab).sub(base.p[0]); return; }
    const m0 = t1.copy(base.p[0]).add(base.p[1]).multiplyScalar(0.5), m1 = t2.copy(g[0].grab).add(g[1].grab).multiplyScalar(0.5);
    const l0 = Math.max(base.p[0].distanceTo(base.p[1]), 1e-3), l1 = g[0].grab.distanceTo(g[1].grab);
    const ns = Math.min(1.2, Math.max(0.04, base.scale * l1 / l0)), s = ns / base.scale;
    dq.setFromAxisAngle(Y, Math.atan2(g[1].grab.x - g[0].grab.x, g[1].grab.z - g[0].grab.z) - Math.atan2(base.p[1].x - base.p[0].x, base.p[1].z - base.p[0].z));
    stage.scale.setScalar(ns); stage.quaternion.copy(dq).multiply(base.quat);
    stage.position.copy(base.pos).sub(m0).multiplyScalar(s).applyQuaternion(dq).add(m1);
  }
  function start(inp, kind) {
    if (inp.mode) return; stage.updateMatrixWorld(true);
    if (kind === 'select') {
      const p = pick(inp);
      if (p && p.type === 'handle') {
        inp.mode = 'handle'; inp.kind = kind; inp.handle = p.h; inp.near = p.near; inp.dist = p.dist;
        handleWorld(p.h, inp.offset).sub(p.near ? inp.grab : rayPoint(inp, p.dist, t3)); p.h.held = true; touched = true; dirty = true; return;
      }
      if (p && p.type === 'button') { inp.mode = 'button'; inp.kind = kind; p.b.act(); dirty = true; return; }
    }
    if (inp === mouse) return;                            // the mouse turns the camera instead
    inp.mode = 'stage'; inp.kind = kind; rebaseStage();
  }
  function end(inp, kind) {
    if (!inp.mode || (kind && inp.kind !== kind)) return;
    const was = inp.mode, h = inp.handle; inp.mode = null; inp.kind = null; inp.handle = null;
    if (was === 'handle') { h.held = false; h.onRelease && h.onRelease(h); dirty = true; }
    if (was === 'stage') rebaseStage();
  }
  function dragHandle(inp) {
    const h = inp.handle, w = inp.near ? t1.copy(inp.grab) : rayPoint(inp, inp.dist, t1);
    w.add(inp.offset); math.worldToLocal(w); if (h.constrain) h.constrain(w, h); h.p.copy(w); dirty = true;
  }
  const cursorGeo = new THREE.SphereGeometry(0.008, 12, 8);
  for (const inp of inputs) {
    const ctrl = renderer.xr.getController(inp.i), hand = renderer.xr.getHand(inp.i); scene.add(ctrl, hand); inp.ctrl = ctrl; inp.hand = hand;
    ctrl.addEventListener('connected', e => { inp.src = e.data; inp.connected = true; });
    ctrl.addEventListener('disconnected', () => { inp.src = null; inp.connected = false; inp.tracked = false; end(inp, null); });
    for (const kind of ['select', 'squeeze']) {
      ctrl.addEventListener(kind + 'start', () => { readInput(inp); start(inp, kind); });
      ctrl.addEventListener(kind + 'end', () => end(inp, kind));
    }
    inp.cursor = new THREE.Mesh(cursorGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, -1], 3));
    inp.ray = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
    inp.ray.frustumCulled = false; inp.cursor.visible = inp.ray.visible = false; scene.add(inp.cursor, inp.ray);
  }
  function readInput(inp) {
    if (inp.fake) return; const c = inp.ctrl;
    if (!inp.connected || !c.visible || !renderer.xr.isPresenting) { inp.tracked = false; return; }
    inp.tracked = true; inp.rayO.copy(c.position); inp.rayD.set(0, 0, -1).applyQuaternion(c.quaternion).normalize();
    const j = inp.hand.joints || {}, a = j['index-finger-tip'], b = j['thumb-tip'];
    inp.isHand = !!(inp.src && inp.src.hand && a && b && a.visible !== false);
    if (inp.isHand) inp.grab.copy(a.position).add(b.position).multiplyScalar(0.5); else inp.grab.copy(c.position);
  }
  const ndc = new THREE.Vector2(), caster = new THREE.Raycaster();
  function mouseRay(e) {
    const r = renderer.domElement.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    caster.setFromCamera(ndc, camera); mouse.rayO.copy(caster.ray.origin); mouse.rayD.copy(caster.ray.direction);
  }
  renderer.domElement.addEventListener('pointerdown', e => { if (renderer.xr.isPresenting) return; mouseRay(e); start(mouse, 'select'); if (mouse.mode) controls.enabled = false; });
  window.addEventListener('pointermove', e => { if (!renderer.xr.isPresenting) mouseRay(e); });
  window.addEventListener('pointerup', () => { end(mouse, 'select'); controls.enabled = true; });
  const controls = new OrbitControls(camera, renderer.domElement);
  function homeCamera() { camera.position.set(0.5, 1.5, 1.05); controls.target.set(0.28, 1.08, -0.75); controls.update(); }
  controls.enableDamping = true; controls.minDistance = 0.4; controls.maxDistance = 6; homeCamera();

  // ---------- per-frame ----------
  let lastPanel = 0, last = performance.now();
  function placeInFront() {
    camera.getWorldPosition(head); camera.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1); fwd.normalize();
    stage.position.copy(head).addScaledVector(fwd, 0.8); stage.position.y = Math.max(0.75, head.y - 0.3);
    stage.quaternion.setFromAxisAngle(Y, Math.atan2(-fwd.x, -fwd.z)); stage.scale.setScalar(HOME.scale);
  }
  let drawEvery = 1, frameNo = 0;
  function tick(now, dtOverride) {
    const dt = dtOverride !== undefined ? dtOverride : Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; diag.frames++;
    const presenting = renderer.xr.isPresenting;
    if (presenting && placePending && ++placePending > 3) { placeInFront(); placePending = 0; }
    for (const inp of inputs) readInput(inp);
    updateStage(); stage.updateMatrixWorld(true);
    stage.worldToLocal(camera.getWorldPosition(head));     // the panels turn to face the viewer
    info.rotation.y = Math.atan2(head.x - info.position.x, head.z - info.position.z); info.visible = !isHome(); wall.visible = isHome(); showHeads();
    plot.rotation.y = Math.atan2(head.x - plot.position.x, head.z - plot.position.z); plot.visible = hasChart();
    if ($('landing')) { $('landing').style.display = isHome() && !presenting ? '' : 'none'; $('hud').style.display = isHome() ? 'none' : ''; }
    stage.updateMatrixWorld(true);
    const all = presenting || inputs.some(x => x.fake) ? inputs.concat(presenting ? [] : [mouse]) : [mouse];
    for (const inp of all) if (inp.mode === 'handle') dragHandle(inp);
    demo.update(dt, now / 1000);
    handles.forEach(h => h.hover = false); buttons.forEach(b => { b.hover = false; b.mesh.visible = b.show(); });
    for (const inp of all) {
      inp.hit = null; if (inp.mode || (inp !== mouse && !inp.tracked && !inp.fake)) continue;
      const p = inp.hit = pick(inp); if (p && p.type === 'handle') p.h.hover = true; if (p && p.type === 'button') p.b.hover = true;
    }
    const pulse = touched ? 1 : 1 + 0.1 * Math.sin(performance.now() / 260);
    for (const h of handles) { h.mesh.position.copy(h.p); h.mesh.scale.setScalar(h.held ? 1.25 : h.hover ? 1.35 : pulse); h.mat.opacity = h.solid ? 1 : h.held ? 0.75 : h.hover ? 0.62 : 0.38; }
    renderer.domElement.style.cursor = mouse.hit ? 'pointer' : '';
    buttons.forEach(drawButton);
    for (const inp of inputs) {
      const on = presenting && inp.tracked;
      inp.cursor.visible = on; inp.ray.visible = on && inp.mode !== 'stage' && !(inp.mode === 'handle' && inp.near) && !(inp.hit && inp.hit.near);
      if (!on) continue;
      inp.cursor.position.copy(inp.grab); inp.cursor.material.color.setHex(inp.mode ? 0xffe14d : inp.hit ? 0x7fd6ea : 0xffffff);
      const len = inp.mode === 'handle' ? inp.dist : inp.hit ? inp.hit.dist : 0.35;
      inp.ray.position.copy(inp.rayO); inp.ray.quaternion.copy(inp.ctrl.quaternion); inp.ray.scale.set(1, 1, Math.max(len, 0.01)); inp.ray.material.opacity = inp.hit || inp.mode ? 0.8 : 0.3;
    }
    if (dirty && now - lastPanel > 45) { if (!isHome()) drawPanel(); dirty = false; lastPanel = now; }
    backdrop.visible = isAR && dim; if (backdrop.visible) backdrop.position.copy(camera.getWorldPosition(head));
    if (!presenting) controls.update();
    // The scripted check draws one frame in eight: a software-drawn frame is the slow part of a check of 244 demos.
    if (drawEvery === 1 || frameNo++ % drawEvery === 0) renderer.render(scene, camera); else { scene.updateMatrixWorld(); camera.updateMatrixWorld(); }
  }
  window.addEventListener('resize', () => { if (renderer.xr.isPresenting) return; camera.aspect = window.innerWidth / viewH(); camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, viewH()); placeBelowBar(renderer.domElement); });

  // ---------- entering the headset view ----------
  let xrMode = null;
  const setStatus = t => document.querySelectorAll('.status').forEach(e => { e.textContent = t; });
  (async () => {
    const xr = navigator.xr;
    if (!xr) { diag.xr = 'none'; setStatus('This browser has no headset view. The mouse works here: drag a ball, or drag empty space to look around.'); return; }
    try { if (await xr.isSessionSupported('immersive-ar')) xrMode = 'immersive-ar'; else if (await xr.isSessionSupported('immersive-vr')) xrMode = 'immersive-vr'; } catch (e) { diag.errors.push('xr check: ' + e); }
    diag.xr = xrMode || 'unsupported';
    if (!xrMode) { setStatus('No headset was found. The mouse works here: drag a ball, or drag empty space to look around.'); return; }
    document.querySelectorAll('.enter').forEach(b => { b.disabled = false; });
    setStatus(xrMode === 'immersive-ar' ? 'Headset found. The demos will float in your room.' : 'Headset found. The demos will appear in a dark space.');
  })();
  document.querySelectorAll('.enter').forEach(b => b.addEventListener('click', async () => {
    try { const session = await navigator.xr.requestSession(xrMode, { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking'] }); await renderer.xr.setSession(session); }
    catch (e) { diag.errors.push('enter: ' + e); setStatus('The headset view did not start: ' + e.message); }
  }));
  renderer.xr.addEventListener('sessionstart', () => {
    const s = renderer.xr.getSession(); isAR = !!s.environmentBlendMode && s.environmentBlendMode !== 'opaque';
    diag.session = { mode: xrMode, blend: s.environmentBlendMode || null }; renderer.setClearColor(0x000000, isAR ? 0 : 1); placePending = 1; dirty = true;
  });
  renderer.xr.addEventListener('sessionend', () => {
    isAR = false; diag.session = null; renderer.setClearColor(0x000000, 1); for (const inp of inputs) { end(inp, null); inp.tracked = false; }
    homeStage(); homeCamera(); camera.aspect = window.innerWidth / viewH(); camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, viewH());
  });

  buildLanding(); route();
  renderer.setAnimationLoop(t => tick(t));
  window.__lib = { demos, go, isHome, get page() { return page; }, set page(n) { page = n; }, get demo() { return demo; }, get handles() { return handles; }, stage, camera, controls, wall, plot, chartCanvas: cc, panelCanvas: pc };

  // ---------- scripted check: index.html?test=1 ----------
  if (new URLSearchParams(location.search).has('test')) {
    renderer.setAnimationLoop(null); drawEvery = new URLSearchParams(location.search).get('draw') === 'all' ? 1 : 8;
    const out = {}, near = (a, b, e = 1e-3) => Math.abs(a - b) < e;
    let clock = performance.now();
    const step = (n = 1) => { for (let i = 0; i < n; i++) { clock += 50; tick(clock, 1 / 60); } };
    const [L, R] = inputs; L.fake = R.fake = true;
    const far = new V3(1e6, 1e6, 1e6), eye = new V3(0, 1.45, 0.1);
    const aim = (inp, to) => { inp.rayO.copy(eye); inp.rayD.copy(to).sub(eye).normalize(); inp.grab.copy(far); };
    const idle = inp => { inp.rayO.copy(eye); inp.rayD.set(0, 1, 0); inp.grab.copy(far); };
    const press = label => { const b = buttons.find(b => b.mesh.visible && b.label() === label); if (!b) return false; aim(L, b.mesh.getWorldPosition(new V3())); step(); const h = b.hover; start(L, 'select'); end(L, 'select'); step(2); idle(L); return h; };
    // T.dragTo: a hand takes a ball where it is, carries it to a point of the math frame and lets go.
    const T = { near, step, V3, handles: () => handles,
      dragTo(h, target, release = true) {
        idle(R); L.rayD.set(0, 1, 0); L.grab.copy(handleWorld(h, new V3())); start(L, 'select');
        const ok = L.mode === 'handle' && L.handle === h; L.grab.copy(math.localToWorld(target.clone())); step();
        if (release) end(L, 'select'); return ok;
      },
      release() { end(L, 'select'); }, press(n) { demo.buttons[n].act(); step(); } };
    idle(L); idle(R); go(''); step(2);
    out.landing = isHome() && wall.visible && !info.visible && $('landing').style.display !== 'none' && document.querySelectorAll('#list .name').length === demos.length;
    demos.forEach((d, i) => {
      // the landing wall opens each demo when a ray presses its row
      go(''); page = pageOf(d); step(2); const row = buttons.find(b => b.id === d.id); aim(L, row.mesh.getWorldPosition(new V3())); step();
      out[d.id + '.wall_hover'] = row.hover === true; start(L, 'select'); end(L, 'select'); step(2); idle(L);
      out[d.id + '.opened'] = demoIdx === i && location.hash === '#' + d.id && info.visible && !wall.visible;
      if (handles.length) {                                // a ray from the eye takes the first ball from a distance
        const h = handles[0], before = h.p.clone(); aim(L, handleWorld(h, new V3())); step(); out[d.id + '.ray_hover'] = h.hover === true;
        start(L, 'select'); out[d.id + '.ray_grab'] = L.mode === 'handle' && !L.near; L.rayD.applyAxisAngle(Y, 0.05).normalize(); step();
        out[d.id + '.ray_moved'] = h.p.distanceTo(before) > 0.02; end(L, 'select'); idle(L); demo.reset(); step(2);
      }
      const res = demo.test ? demo.test(T) : {}; for (const key in res) out[d.id + '.' + key] = res[key];
      if (demo.chart) {                                    // the chart panel shows, and every value on it is a number inside the frame
        step(3); const c = demo.chart(), r = chartRange(c), fin = c.series.every(s => s.ys.slice(0, r.count(s)).every(Number.isFinite));
        out[d.id + '.chart'] = plot.visible && !!c.title && c.series.some(s => r.count(s) > 0) && fin && r.ymax > r.ymin && r.xmax >= 1 && chartDrawn === chartKey(c);
      }
      end(L, null); idle(L); demo.reset(); step(2);
    });
    // the wall opens on its subjects; a subject shows only its own demos, and "All subjects" returns to the list
    go(''); step(2); groups.forEach((g, n) => { page = -1; step(); const sb = buttons.find(b => b.id === 'subject:' + n); aim(L, sb.mesh.getWorldPosition(new V3())); step(); start(L, 'select'); end(L, 'select'); step(2); idle(L);
      const shown = page === n && !sb.mesh.visible && demos.every(d => buttons.find(b => b.id === d.id).mesh.visible === (d.group === g));
      out['subject_' + n] = shown && press('All subjects') && page === -1 && sb.mesh.visible; });
    // the box on the flat page keeps only the rows that match
    if ($('find')) { const f = $('find'), rows = [...document.querySelectorAll('#list .drow')], vis = () => rows.filter(r => r.style.display !== 'none' && r.parentNode.style.display !== 'none').length;
      f.value = demos[2].title; f.dispatchEvent(new Event('input')); const some = vis(); f.value = 'zzzz no such demo'; f.dispatchEvent(new Event('input')); const none = vis();
      f.value = ''; f.dispatchEvent(new Event('input')); out.find_box = some >= 1 && some < rows.length && none === 0 && vis() === rows.length; }
    // the buttons above the readout move between demos and back to the landing wall
    go(demos[0].id); step(2); out.next = press('Next') && demoIdx === 1; out.previous = press('Previous') && demoIdx === 0;
    out.all_demos = press('All demos') && isHome() && location.hash === '';
    // the rows of the flat page open a demo, and its "All demos" button returns
    document.querySelector('#list .name[data-id="' + demos[2].id + '"]').click(); step(2); out.page_row = demoIdx === 2 && $('landing').style.display === 'none' && $('hud').style.display !== 'none';
    $('back').click(); step(2); out.page_back = isHome();
    // a pinch on empty space moves the model; two pinches resize and turn it; Reset puts it back
    go(demos[0].id); step(2); idle(L); idle(R); L.grab.set(-0.2, 1.0, -0.3); R.grab.set(0.2, 1.0, -0.3); const p0 = stage.position.clone();
    start(L, 'select'); out.stage_grab = L.mode === 'stage'; L.grab.x += 0.1; step(); out.one_hand_move = near(stage.position.x - p0.x, 0.1) && near(stage.scale.x, HOME.scale);
    start(R, 'squeeze'); L.grab.x -= 0.2; R.grab.x += 0.2; step(); out.two_hand_scale = near(stage.scale.x / HOME.scale, 0.7 / 0.3, 0.01);
    end(L, 'select'); end(R, 'squeeze'); out.released = !L.mode && !R.mode && base.g.length === 0;
    out.reset_home = press('Reset') && stage.position.distanceTo(HOME.pos) < 1e-6 && near(stage.scale.x, HOME.scale);
    // the flat-screen mouse drags the first ball of the first demo
    L.fake = R.fake = false; step(3);
    const hw = handleWorld(handles[0], new V3()).project(camera), rc = renderer.domElement.getBoundingClientRect(), before = handles[0].p.clone();
    const px = (hw.x + 1) / 2 * rc.width + rc.left, py = (1 - hw.y) / 2 * rc.height + rc.top;
    renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', { clientX: px, clientY: py, bubbles: true }));
    out.mouse_grab = mouse.mode === 'handle' && controls.enabled === false;
    window.dispatchEvent(new PointerEvent('pointermove', { clientX: px + 90, clientY: py - 40 })); step();
    out.mouse_moved = handles[0].p.distanceTo(before) > 0.1; window.dispatchEvent(new PointerEvent('pointerup', {})); out.mouse_released = mouse.mode === null && controls.enabled;
    demo.reset(); go(''); step(2);
    out.errors = diag.errors; out.pass = Object.entries(out).every(([key, v]) => typeof v !== 'boolean' || v) && diag.errors.length === 0;
    $('testout').textContent = 'TEST ' + JSON.stringify(out); document.title = out.pass ? 'TEST PASS' : 'TEST FAIL';
  }
}
