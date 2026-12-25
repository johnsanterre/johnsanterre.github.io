// Kidney stones: a kidney cut open, the ureter opened along its front and the bladder below it, held in the hands. The
// yellow ball carries a stone along the route: crystals gather into a stone in one of the kidney's cups, a small stone
// rides the squeezing ureter down, a larger one sticks and the urine backs up above it, and a small one passes the flap
// into the bladder and leaves by the urethra. A small see-through body shows where this is and where pain may be felt.
// Stages, names and sentences follow patient-ed/kidney-stones/. The kidney's shape and colors are kidney-filter.js's.
import { THREE, C, css, rng, wrapText, SANS } from '../kit.js';
import { say, cue, tick, stopAll } from '../sound.js';
const V3 = THREE.Vector3, PI = Math.PI;
const clip = n => new URL('../audio/kidney-stones/s' + (n + 1) + '.mp3', import.meta.url);

export const STAGES = [
  { name: 'A stone forms in the kidney', short: 'Forms', secs: 11, steps: [
    'The kidneys sit just below the rib cage, one on each side of the spine. They filter the blood and make urine.',
    'Inside each kidney, urine drips into small cups (calyces), gathers in a funnel (the renal pelvis) and flows on into the ureter.',
    'When urine holds high levels of certain minerals, they can clump into crystals, and crystals can stick together into a stone.',
    'A stone can be as small as a grain of sand or as large as a pea. Small stones often cause no symptoms.'] },
  { name: 'A small stone moves down the ureter', short: 'Moves', secs: 16, steps: [
    'A stone can leave the kidney and travel down the ureter, a small tube about 25 cm long that carries urine to the bladder.',
    'The ureter has a muscle layer in its wall. It squeezes in waves that push the urine down.',
    'A small stone may pass all the way through on its own, with little or no pain.'] },
  { name: 'A larger stone gets stuck', short: 'Gets stuck', secs: 13, steps: [
    'A larger stone may get stuck along the way.',
    'A stuck stone can block the flow of urine, so the urine is held back above it.',
    'This can cause severe pain or bleeding. The pain usually starts in the side or the lower back and may spread to the groin.',
    'The pain may come and go in waves.'] },
  { name: 'The stone passes', short: 'Passes', secs: 13, steps: [
    'Where each ureter opens into the bladder, a small flap lets urine in and keeps it from flowing back up.',
    'From the bladder, a stone can leave the body in the urine, through the urethra.',
    'Small stones may pass without being noticed. Passing a stone can take a few weeks.',
    'A lab can test a passed stone to find out what it is made of.'] },
];
export const stageOf = t => Math.max(0, Math.min(3, Math.floor(t * 4)));
const Q0 = 0.06, Q1 = 0.95, T0 = 0.11;               // where a stage's own motion starts and ends in its quarter of the rail; the ball's first place
export const SMALL = 0.075, LARGE = 0.125;            // drawn stone sizes, chosen to be seen (no source gives a size limit)
const clamp = q => Math.max(0, Math.min(1, q)), ease = q => { q = clamp(q); return q * q * (3 - 2 * q); };

// ---- the hollow route. K: the kidney's centre. Cups and necks lie in the plane of the cut (y = 0). ----
const K = new V3(-1.15, 0, 0.95), KS = 0.85, FUN = [0.1, 0];
const CUPS = [[0.06, 0.6], [-0.24, 0.4], [-0.34, 0.02], [-0.24, -0.38], [0.06, -0.62]], CUPR = 0.15, NECK = 0.093, FUNR = 0.18;
const RU = 0.1, WALL = 0.042, BX = 0.45, BZ = -0.95, BRX = 0.46, BRZ = 0.38, UR = 0.1, UEND = -1.72;
const inK = (x, z, y = 0) => new V3(K.x + x, y, K.z + z);
const ROUTE = new THREE.CatmullRomCurve3([inK(0.06, 0.57), inK(0.045, 0.3), inK(0.12, 0), inK(0.36, -0.03), inK(0.6, -0.13, 0.02), inK(0.77, -0.38, 0.08), new V3(-0.35, 0.16, 0.25), new V3(-0.37, 0.2, -0.05), new V3(-0.36, 0.18, -0.4),
  new V3(-0.28, 0.08, -0.77), new V3(-0.12, 0.01, -1.0), new V3(0.03, 0, -1.08), new V3(0.17, 0, -1.11), new V3(0.34, 0, -1.19), new V3(BX, 0, -1.33), new V3(BX, 0, -1.48), new V3(BX, 0, UEND + 0.08)], false, 'centripetal');
ROUTE.arcLengthDivisions = 800; const LEN = ROUTE.getLength();
const nearS = p => { let b = 0, d = 1e9; const q = new V3(); for (let i = 0; i <= 1200; i++) { const e = ROUTE.getPointAt(i / 1200, q).distanceToSquared(p); if (e < d) { d = e; b = i / 1200 * LEN; } } return b; };
const at = (s, out) => ROUTE.getPointAt(clamp(s / LEN), out);
const S_FUN = nearS(inK(0.12, 0)), S_U0 = nearS(inK(0.36, -0.03)), S_U1 = nearS(new V3(0.05, 0, -1.083)), S_STICK = nearS(new V3(-0.36, 0.19, 0.08)), S_LOW = S_U1 - 0.34;
// A bean: the unit sphere pressed into a kidney's shape, with the notch (hilum) on the +x side (kidney-filter.js).
function bean(v) { const x = v.x, y = v.y, z = v.z, notch = 0.36 * Math.max(0, x) ** 2 * Math.exp(-z * z / 0.16); return v.set(0.78 * x + 0.1 * z * z - notch, 0.42 * y * (1 - 0.2 * z * z), 1.2 * z); }
// urine trickling, soft and slow, heard at the kidney's funnel while urine flows; it stops when the ureter is blocked
function trickle() {
  return (c, out) => {
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0), r = rng(5); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); src.buffer = n; src.loop = true;
    f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 2.2; g.gain.value = 0.5; lfo.frequency.value = 0.55; lg.gain.value = 0.3;
    lfo.connect(lg); lg.connect(g.gain); src.connect(f); f.connect(g); g.connect(out); src.start(); lfo.start();
    return { stop() { src.stop(); lfo.stop(); g.disconnect(); } };
  };
}

export default {
  id: 'kidney-stones', group: 'Kidneys', title: 'Kidney stones', blurb: 'Follow a stone from the kidney down to the bladder.',
  create(k) {
    const std = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }, o));
    const glass = (color, opacity) => std(color, { transparent: true, opacity, depthWrite: false, roughness: 0.25 });
    const add = (g, m, parent = k.math) => { const x = new THREE.Mesh(g, m); parent.add(x); return x; };
    const geo = (pos, idx, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    // drop the triangles of a wall that lie across the route, so a stone and the urine have a real opening to pass
    const centres = []; for (let i = 0; i <= 300; i++) centres.push(ROUTE.getPointAt(i / 300));
    function pierce(g, r) { const p = g.attributes.position, ix = g.index.array, keep = [], c = new V3(), v = new V3(); for (let i = 0; i < ix.length; i += 3) { c.set(0, 0, 0); for (let j = 0; j < 3; j++) c.add(v.fromBufferAttribute(p, ix[i + j])); c.divideScalar(3); if (!centres.some(q => q.distanceTo(c) < r)) keep.push(ix[i], ix[i + 1], ix[i + 2]); } g.setIndex(keep); g.computeVertexNormals(); return g; }

    // ---------- the kidney: its back half, and one cut face hollowed into the cups and the funnel ----------
    const skinG = new THREE.SphereGeometry(1, 64, 22, 0, 2 * PI, 0, PI / 2); { const p = skinG.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { bean(v.fromBufferAttribute(p, i)).multiplyScalar(KS).add(K); p.setXYZ(i, v.x, v.y, v.z); } }
    const skin = add(pierce(skinG, 0.16), std(0x9b4a3c, { roughness: 0.42 }));
    // every hollow as balls strung along the cups' necks: [x, z, radius] in the kidney's own frame
    const holes = []; CUPS.forEach(([x, z], j) => { const c = j ? new THREE.CatmullRomCurve3([new V3(x, 0, z), new V3((x + FUN[0]) / 2, 0, z * 0.5), new V3(FUN[0], 0, FUN[1])]) : null, p = new V3();
      for (let i = 0; i <= 30; i++) { if (j) c.getPointAt(i / 30, p); else at(S_FUN * i / 30, p).sub(K); holes.push([p.x, p.z, i < 1 ? CUPR : Math.max(NECK, FUNR - 0.6 * Math.hypot(p.x - 0.1, p.z))]); } holes.push([x, z, CUPR]); });
    { const p = new V3(); for (let i = 0; i <= 30; i++) { const f = i / 30; at(S_FUN + (S_U0 + 0.1 - S_FUN) * f, p).sub(K); holes.push([p.x, p.z, FUNR - (FUNR - 0.142) * f]); } }
    const depth = (x, z) => { let d = 0; for (const [a, b, r] of holes) { const e = r * r - (x - a) ** 2 - (z - b) ** 2; if (e > d) d = e; } return Math.sqrt(d); };
    const TW = 1.5, TH = 2.2, OUT = [], v0 = new V3(); for (let i = 0; i < 180; i++) { bean(v0.set(Math.cos(2 * PI * i / 180), 0, Math.sin(2 * PI * i / 180))).multiplyScalar(KS); OUT.push([v0.x, v0.z]); }
    const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.translate(w / 2, h / 2); x.scale(w / TW, -h / TH); f(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const dots = (x, grow, col) => { x.fillStyle = col; for (const [a, b, r] of holes) { x.beginPath(); x.arc(a, b, r + grow, 0, 7); x.fill(); } };
    const rnd = rng(31), PYR = CUPS.map(([x, z]) => Math.atan2(z - FUN[1], x - FUN[0] - 0.02));
    const edge = a => { let b = OUT[0], bd = -2; for (const p of OUT) { const q = [p[0] * 0.8 - FUN[0], p[1] * 0.83 - FUN[1]], c = (q[0] * Math.cos(a) + q[1] * Math.sin(a)) / Math.hypot(...q); if (c > bd) { bd = c; b = [q[0] + FUN[0], q[1] + FUN[1]]; } } return b; };
    const faceTex = paint(768, 1126, x => {
      x.fillStyle = '#b2574a'; x.fillRect(-1, -1.2, 2, 2.4);
      for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(140,52,44,0.35)' : 'rgba(214,132,112,0.3)'; x.beginPath(); x.arc((rnd() - 0.5) * TW, (rnd() - 0.5) * TH, 0.004 + 0.006 * rnd(), 0, 7); x.fill(); }
      CUPS.forEach(([cx, cz], j) => { const a = PYR[j], base = []; for (let e = -0.33; e <= 0.331; e += 0.03) base.push(edge(a + e));
        x.fillStyle = '#6e2629'; x.beginPath(); x.moveTo(cx, cz); base.forEach(p => x.lineTo(...p)); x.fill();
        x.lineWidth = 0.006; for (let e = -0.31; e <= 0.311; e += 0.045) { x.strokeStyle = 'rgba(190,96,84,0.6)'; x.beginPath(); x.moveTo(cx, cz); x.lineTo(...edge(a + e)); x.stroke(); } });
      dots(x, 0.035, '#e9cf8e'); dots(x, 0.012, '#f0e2cc'); dots(x, 0, '#e2ab98'); });
    const fp = [], fu = [], fi = [], NA = 180, NR = 76, fc = [-0.08, 0];
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const o = OUT[i % NA], f = j / NR, x = fc[0] + (o[0] - fc[0]) * f, z = fc[1] + (o[1] - fc[1]) * f; fp.push(K.x + x, depth(x, z), K.z + z); fu.push(x / TW + 0.5, z / TH + 0.5); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; fi.push(a, b, a + 1, a + 1, b, b + 1); }
    const face = add(geo(fp, fi, fu), std(0xffffff, { map: faceTex, roughness: 0.7 }));
    // the tip of each pyramid, rounded, reaching a little way into its cup: urine drips from here (set just behind the cut, so only the part in the cup shows)
    const tips = CUPS.map(([x, z], j) => { const a = PYR[j], m = add(new THREE.SphereGeometry(0.05, 16, 12).scale(2, 0.8, 1).rotateY(-a), std(0x742a2c)); m.position.set(K.x + x + 0.17 * Math.cos(a), 0.046, K.z + z + 0.18 * Math.sin(a)); return m; });
    // urine in the kidney: a thin film that is always there, and the urine held back, which rises when the ureter is blocked
    const wet = paint(512, 750, x => { x.beginPath(); OUT.forEach(p => x.lineTo(...p)); x.clip(); dots(x, -0.004, '#ffffff'); });
    const film = (color, opacity, y) => { const g = new THREE.PlaneGeometry(TW, TH).rotateX(PI / 2), m = add(g, new THREE.MeshBasicMaterial({ map: wet, color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); m.position.set(K.x, y, K.z); return m; };
    film(0xf0cf72, 0.3, 0.03); const held = film(0xe09a24, 0.9, 0.012);
    const Z0 = -0.8, Z1 = 0.78, setLevel = z => { const p = held.geometry.attributes.position, u = held.geometry.attributes.uv; held.visible = z > Z0 + 0.01; for (let i = 0; i < 2; i++) { p.setZ(i, z); u.setY(i, z / TH + 0.5); } p.needsUpdate = u.needsUpdate = true; };

    // ---------- the ureter: opened along its front, its wall moving every frame ----------
    const NU = 110, SU = i => S_U0 - 0.02 + (S_U1 - S_U0 + 0.03) * i / NU, UP = [], UN = [], UB = [];
    for (let i = 0; i <= NU; i++) { const u = SU(i) / LEN, T = ROUTE.getTangentAt(u), B = new V3(0, 1, 0).addScaledVector(T, -T.y).normalize(); UP.push(ROUTE.getPointAt(u)); UB.push(B); UN.push(B.clone().cross(T).normalize()); }
    const rad = new Float32Array(NU + 1), sheets = [], arcs = (n, a0, a1, f) => { const c = []; for (let i = 0; i <= n; i++) c.push([a0 + (a1 - a0) * i / n, f]); return c; };
    // a sheet along the ureter: columns [angle round the tube, share of the wall's thickness]; flat ones face the viewer
    function sheet(cols, mat, o = {}) {
      const n = cols.length, idx = [], g = new THREE.BufferGeometry(), pos = new Float32Array(n * (NU + 1) * 3), nor = new Float32Array(pos.length);
      for (let i = 0; i < NU; i++) for (let j = 0; j < n - 1; j += o.pairs ? 2 : 1) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
      const m = add(g, mat); m.frustumCulled = false; const s = { m, pos, nor, cs: cols.map(c => Math.cos(c[0])), sn: cols.map(c => Math.sin(c[0])), f: cols.map(c => c[1]), n, flat: !!o.pairs || !!o.flat, lift: o.lift || 0, scale: o.scale || 1 }; sheets.push(s); return s;
    }
    const lumen = sheet(arcs(12, 0, PI, 0), std(0xe2ab98)), coat = sheet(arcs(12, 0, PI, 1), std(0xd9be8f));
    sheet([[0, 0], [0, 1], [PI, 0], [PI, 1]], std(0xf0dcc0), { pairs: true });                             // the cut edges of the wall, pale
    sheet([[0, 0.22], [0, 0.82], [PI, 0.22], [PI, 0.82]], std(0xb8443c), { pairs: true, lift: -0.004 });   // and the muscle layer in them, red
    sheet(arcs(10, PI, 2 * PI, 0.5), glass(0xffe9dc, 0.13));                                                // the front, see-through
    const liquid = sheet([[0, 0], [PI / 2, 0], [PI, 0]], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), { flat: true, scale: 0.97 });
    liquid.sn[1] = 0; liquid.cs[1] = 0; const lcol = new Float32Array((NU + 1) * 12); liquid.m.geometry.setAttribute('color', new THREE.BufferAttribute(lcol, 4));
    const PALEC = new THREE.Color(0xf0cf72), DARKC = new THREE.Color(0xe09a24);

    // ---------- the bladder and the urethra: a wall with thickness, cut open in front ----------
    const inner = [], outerP = []; for (let i = 0; i <= 26; i++) { const a = PI / 2 - i / 26 * (PI / 2 + 0.98), r = Math.cos(a), z = Math.sin(a); inner.push([BRX * r, BZ + BRZ * z]); outerP.push([(BRX + 0.07) * r, BZ + (BRZ + 0.07) * z]); }
    for (const [r, z] of [[0.19, -0.37], [0.13, -0.42], [UR, -0.48], [UR, -0.62], [UR, UEND - BZ]]) { inner.push([r, BZ + z]); outerP.push([r + 0.065, BZ + z - (z > -0.45 ? 0.045 : 0)]); }
    function lathe(prof, a0, a1, mat, hole) { const n = prof.length, pos = [], idx = [], M = 40; for (let j = 0; j <= M; j++) { const a = a0 + (a1 - a0) * j / M; for (const [r, z] of prof) pos.push(BX + r * Math.cos(a), 0.85 * r * Math.sin(a), z); } for (let j = 0; j < M; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = geo(pos, idx); return add(hole ? pierce(g, hole) : g, mat); }
    // finer rings where the ureter comes in, so its opening is round
    const fine = p => { const o = []; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < 3; j++) o.push([p[i][0] + (p[i + 1][0] - p[i][0]) * j / 3, p[i][1] + (p[i + 1][1] - p[i][1]) * j / 3]); o.push(p[p.length - 1]); return o; };
    const IN = fine(inner), OU = fine(outerP);
    // only the wall the ureter crosses is pierced: the urethra's own wall must stay whole
    const upper = p => p.filter(q => q[1] > BZ - 0.36), lower = p => p.filter(q => q[1] <= BZ - 0.33);
    const liningM = std(0xe0a193), wallM = std(0xc4766a), walls = [lathe(upper(IN), 0, PI, liningM, 0.112), lathe(lower(IN), 0, PI, liningM), lathe(upper(OU), 0, PI, wallM, 0.15), lathe(lower(OU), 0, PI, wallM)];
    lathe(OU, PI, 2 * PI, glass(0xffe0d2, 0.1));
    { const pos = [], idx = [], c = new V3(); for (const sx of [1, -1]) for (let i = 0; i < IN.length; i++) { pos.push(BX + sx * IN[i][0], 0, IN[i][1], BX + sx * OU[i][0], 0, OU[i][1]); if (!i) continue; const n = pos.length / 3 - 4; c.set(BX + sx * (IN[i][0] + OU[i][0]) / 2, 0, IN[i][1]);
        if (sx < 0 && IN[i][1] > BZ - 0.36 && centres.some(q => q.distanceTo(c) < 0.115)) continue; idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); } add(geo(pos, idx), std(0xb8443c, { roughness: 0.75 })); }
    const LEVEL = BZ + 0.02, pool = IN.filter(q => q[1] <= LEVEL).map(([r, z]) => [r * 0.985, z]), rTop = pool[0][0];
    const amber = std(0xe8b445, { transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.2 });
    { const pos = [], idx = []; pool.forEach(([r, z], i) => { pos.push(BX - r, 0.004, z, BX + r, 0.004, z); if (i) { const n = 2 * i; idx.push(n - 2, n - 1, n, n, n - 1, n + 1); } }); add(geo(pos, idx), amber); }
    const cap = add(new THREE.CircleGeometry(rTop, 32, 0, PI).scale(1, 0.85, 1), amber); cap.position.set(BX, 0, pool[0][1]);
    // the flap over the ureter's opening, hung from its upper edge inside the bladder
    const flap = k.add(new THREE.Group()); flap.position.set(0.055, 0, -0.955);
    { const sh = new THREE.Shape(); sh.moveTo(0, 0.02); sh.lineTo(0.12, 0.02); sh.bezierCurveTo(0.13, -0.12, 0.09, -0.23, 0, -0.235); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 14 }); g.applyMatrix4(new THREE.Matrix4().makeBasis(new V3(0, 1, 0), new V3(0, 0, 1), new V3(1, 0, 0))); add(g, std(0xf3b6a4), flap); }

    // ---------- the stone, its crystals, and drops of urine ----------
    const stoneG = new THREE.IcosahedronGeometry(1, 3); { const p = stoneG.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const r = 0.86 + 0.07 * Math.sin(5 * v.x + 3 * v.z) * Math.cos(6 * v.y) + 0.07 * Math.sin(13 * v.x + 1) * Math.sin(12 * v.y + 2) * Math.cos(11 * v.z); v.multiplyScalar(Math.min(1, r)); p.setXYZ(i, v.x, v.y, v.z); } stoneG.computeVertexNormals(); }
    const stone = add(stoneG, std(0x9c6420, { flatShading: true, roughness: 0.85, emissive: 0x241404 }));
    const NC = 60, crys = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), std(0xf6dc8c, { flatShading: true, roughness: 0.3, emissive: 0x6a4a10 }), NC); crys.frustumCulled = false; k.add(crys);
    const cr = []; for (let i = 0; i < NC; i++) { const p = new V3(); do p.set(2 * rnd() - 1, 2 * rnd() - 1, 2 * rnd() - 1); while (p.length() > 0.95); cr.push({ p: p.multiply(new V3(0.115, 0.07, 0.085)).add(new V3(0, -0.01, -0.025)), r: 0.013 + 0.01 * rnd(), a: rnd() * 6, when: rnd() }); }
    const ND = 90, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.017, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd86a }), ND); drops.frustumCulled = false; k.add(drops);
    const inlets = CUPS.map(([x, z], j) => j ? new THREE.CatmullRomCurve3([new V3(K.x + x + 0.1 * Math.cos(PYR[j]), 0, K.z + z + 0.1 * Math.sin(PYR[j])), inK(x, z), inK((x + FUN[0]) / 2, z * 0.5), inK(FUN[0], FUN[1]), inK(0.15, -0.01)]) : new THREE.CatmullRomCurve3([inK(0.06, 0.69), at(0.05, new V3()), at(S_FUN * 0.4, new V3()), at(S_FUN * 0.75, new V3()), inK(0.15, -0.01)]));
    const inLen = inlets.map(c => c.getLength()), S_IN = nearS(inK(0.15, -0.01));
    const dr = []; for (let i = 0; i < ND; i++) { const j = i % 5; dr.push({ j, s: S_IN - inLen[j] + rnd() * (LEN + inLen[j] - S_IN), y: rnd() * 2 - 1, n: rnd() * 2 - 1, trickle: i % 6 === 0 }); }

    // ---------- the small body: where this is, and where pain may be felt ----------
    const body = k.add(new THREE.Group()); body.position.set(1.42, 0.1, 1.12); body.scale.setScalar(1.12);
    { const prof = [[0.3, -0.5], [0.355, -0.42], [0.35, -0.3], [0.3, -0.1], [0.285, 0.05], [0.31, 0.25], [0.345, 0.45], [0.35, 0.62]].map(p => new THREE.Vector2(...p));
      const sk = glass(0xf0c0a4, 0.2); add(new THREE.LatheGeometry(prof, 40).rotateX(PI / 2).scale(1, 0.62, 1), sk, body);
      for (const s of [1, -1]) add(new THREE.CylinderGeometry(0.17, 0.13, 0.34, 24, 1, true).rotateX(PI / 2), sk, body).position.set(s * 0.17, 0, -0.65);
      const bone = std(0xf0e6cf), sp = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.075, 12).rotateX(PI / 2), bone, 10), m = new THREE.Matrix4(); for (let i = 0; i < 10; i++) sp.setMatrixAt(i, m.makeTranslation(0, 0.1, 0.58 - 0.098 * i)); body.add(sp);
      for (let i = 0; i < 3; i++) for (const s of [1, -1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(s * 0.03, 0.13, 0.52 - 0.11 * i), new V3(s * 0.2, 0.14, 0.5 - 0.11 * i), new V3(s * 0.3, 0.02, 0.44 - 0.11 * i), new V3(s * (0.24 - 0.03 * i), -0.12, 0.38 - 0.1 * i)]), 20, 0.011, 6), bone, body);
      const kg = new THREE.SphereGeometry(1, 24, 16); { const p = kg.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { bean(v.fromBufferAttribute(p, i)).multiplyScalar(0.115); p.setXYZ(i, v.x, v.y, v.z); } kg.computeVertexNormals(); }
      const km = std(0xb5503f), um = std(0xe3c58f); add(kg, km, body).position.set(-0.155, 0.05, 0.1); const o = add(kg, km, body); o.position.set(0.155, 0.05, 0.13); o.rotation.z = PI;
      for (const s of [1, -1]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(miniPts(s)), 24, 0.011, 6), um, body);
      add(new THREE.SphereGeometry(0.075, 20, 14).scale(1.1, 0.9, 0.85), std(0xd98a7a), body).position.set(0, -0.02, -0.38); }
    function miniPts(s) { return [new V3(s * 0.1, 0.05, s > 0 ? 0.13 : 0.1), new V3(s * 0.075, 0.06, -0.02), new V3(s * 0.085, 0.05, -0.2), new V3(s * 0.05, 0, -0.37)]; }
    const mini = new THREE.CatmullRomCurve3([new V3(-0.15, 0.03, 0.17)].concat(miniPts(-1), [new V3(0, -0.02, -0.4), new V3(0, -0.03, -0.52)]));
    const mark = add(new THREE.SphereGeometry(0.032, 14, 10), new THREE.MeshBasicMaterial({ color: C.yellow, depthTest: false }), body); mark.renderOrder = 5;
    // the painful side and lower back, then down toward the groin, on the side of the stone
    const pain = [[-0.2, 0.0, 0.02, 0.115, 0], [-0.13, 0.17, -0.02, 0.11, 0], [-0.22, -0.09, -0.16, 0.09, 1], [-0.18, -0.15, -0.31, 0.09, 1], [-0.13, -0.16, -0.44, 0.085, 1]].map(([x, y, z, r, late]) => { const m = add(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: 0, depthWrite: false }), body); m.position.set(x, y, z); return { m, late }; });

    // ---------- names ----------
    const name = (text, x, z, to, o = {}) => { const l = k.label(text, o.color || '#e8eaee', { upright: true, px: 58, wide: Math.max(1, text.length * 0.125 + 0.2), size: 0.62 }); l.position.set(x, -0.3, z); const g = [l];
      if (to) { const up = to.z > z ? 0.09 : -0.09, side = o.side || 0; g.push(k.add(k.segs([x + side, -0.3, z + (side ? 0.01 : up), to.x, to.y, to.z], o.color ? C.yellow : 0xffffff, 0.8))); } if (o.st !== undefined) staged.push({ st: o.st, g }); return l; };
    const staged = [], Y = css(C.yellow), HOT = '#ff9a86';
    name('kidney', -1.55, 2.14, new V3(-1.35, 0, 1.86)); name('funnel (renal pelvis)', -0.02, 1.32, inK(0.2, 0.02)); name('ureter', -1.15, -0.62, new V3(-0.4, 0.1, -0.52), { side: 0.24 });
    name('bladder', 1.38, -0.8, new V3(0.94, 0, -0.9), { side: -0.27 }); name('urethra', 1.2, -1.55, new V3(0.58, 0, -1.55), { side: -0.27 }); name('in the body', 1.42, 2.02);
    name('cup (calyx)', -0.25, 1.78, inK(0.14, 0.62), { side: -0.36 }); name('a stone forms here', -2.1, 1.66, inK(-0.02, 0.57), { st: 0, color: Y, side: 0.48 });
    name('muscle squeezes', 0.42, 0.18, new V3(-0.24, 0.18, 0.05), { st: 1, color: Y, side: -0.52 });
    name('urine held back', 0.42, 0.52, new V3(-0.3, 0.08, 0.42), { st: 2, color: Y, side: -0.5 }); name('larger stone, stuck', -1.4, -0.22, new V3(-0.46, 0.15, 0.07), { st: 2, color: Y, side: 0.55 }); name('little gets past', 0.34, -0.28, new V3(-0.3, 0.18, -0.25), { st: 2, color: Y, side: -0.46 });
    name('pain may be felt here', 1.4, 0.12, null, { st: 2, color: HOT }); name('flap over the opening', 0.72, -0.2, new V3(0.09, 0, -0.98), { st: 3, color: Y, side: -0.62 });

    // ---------- the rail: four quarters, one for each stage ----------
    const rail = k.rail(new V3(-1.6, -1.15, -1.92), new V3(1.6, -1.15, -1.92)), marks = [];
    for (let i = 0; i <= 4; i++) { const p = rail.at(i / 4); marks.push(p.x, p.y, p.z - 0.07, p.x, p.y, p.z + 0.07); } k.add(k.segs(marks, 0xffffff, 0.7));
    const railNames = STAGES.map((S, i) => { const l = k.label(S.short, Y, { upright: true, px: 60, wide: 1.7, size: 0.6 }); l.position.copy(rail.at((i + 0.5) / 4)).add(new V3(0, 0, -0.24)); return l; });
    const s = { stage: 0, q: 0, spoken: -1, started: false, since: 0, clock: 0, wave: 0, fade: 1, s: 0, r: 0, hold: 0, level: Z0, open: 0, title: '', lastY: 0, cueH: null, slide: false };
    const h = k.handle(rail.at(T0), C.yellow, { radius: 0.13, constrain: rail.constrain, onRelease: () => { s.slide = true; lock(); } });
    const mtx = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), pp = new V3(), vv = new V3(), cc = new THREE.Color(), WAVE = 0.85;
    const goTo = (st, q = Q0) => { h.p.copy(rail.at((st + q) / 4)); s.slide = true; };
    // the ureter's hollow radius at place x: urine held back widens it, waves squeeze it, and it never closes on the stone
    function radius(x) {
      const top = 0.036 * ease(1 - (x - S_U0) / 0.3), back = s.stage === 2 && x < s.s ? s.hold * ease((x - s.fill) / 0.12) * ease((s.s - x) / 0.3) * ease((x - S_U0) / 0.22) : 0, base = RU + top + 0.095 * back;
      const c = (((x - s.wave) / WAVE) % 1 + 1) % 1, d = Math.min(c, 1 - c) * WAVE, shut = Math.exp(-d * d / 0.0085) * (1 - 0.6 * back) * ease((x - S_U0) / 0.3);
      let r = base * (1 - 0.66 * shut); const off = Math.abs(x - s.s), grip = s.r * 1.07 * ease(1 - (off - s.r * 1.25) / (s.r * 1.1)); if (grip > r) r = grip; return r;
    }
    // set the wave so that a squeeze sits just behind the stone and carries it along
    function lock() { place(); if (s.stage === 1 || s.stage === 3) s.wave = s.s - s.r - 0.12; }
    // Everything drawn follows from the ball's place on the rail and the clock.
    function place() {
      const t = rail.t(h.p); s.stage = stageOf(t); s.q = clamp(t * 4 - s.stage); const p = clamp((s.q - Q0) / (Q1 - Q0)), st = s.stage;
      s.hold = st === 2 ? ease((p - 0.25) / 0.3) : 0; const grow = st === 0 ? ease((p - 0.5) / 0.45) : 1;
      s.s = st === 0 ? 0 : st === 1 ? S_LOW * p : st === 2 ? S_FUN + (S_STICK - S_FUN) * ease(p / 0.25) : S_LOW + (LEN - S_LOW) * p; s.r = (st === 2 ? LARGE : SMALL) * grow * s.fade;
      s.fill = S_STICK - (S_STICK - S_U0 + 0.15) * s.hold; s.level = st === 2 ? Z0 + (Z1 - Z0) * ease((p - 0.5) / 0.45) : Z0; setLevel(s.level);
      at(s.s, stone.position); stone.scale.setScalar(Math.max(1e-4, s.r)); stone.visible = s.r > 0.004; stone.rotation.set(s.s * 2.2, s.s * 0.8, 0);
      const cup = at(0, vv); for (let i = 0; i < NC; i++) { const c = cr[i], show = st === 0 ? ease((p * 3 - c.when * 0.9) / 0.3) : 0, g = ease((p - 0.38 - 0.3 * c.when) / 0.25), w = 1 - g; pp.copy(c.p).multiplyScalar(1 - 0.75 * g); pp.x += 0.008 * w * Math.sin(s.clock * 0.9 + c.a); pp.z += 0.008 * w * Math.cos(s.clock * 0.7 + 2 * c.a); pp.add(cup);
        const z = Math.max(1e-5, c.r * show * (grow > 0.98 ? 0 : 1)); quat.setFromEuler(eul.set(c.a, c.a * 2, s.clock * 0.3 * w)); mtx.makeRotationFromQuaternion(quat); mtx.scale(cc3.set(z, z, z)); mtx.setPosition(pp); crys.setMatrixAt(i, mtx); } crys.instanceMatrix.needsUpdate = true;
      wall();
      const near = st === 3 ? ease(1 - Math.abs(s.s - S_U1 - 0.03) / 0.34 + 0.35) : 0, c = ((S_U1 - s.wave) / WAVE % 1 + 1) % 1, puff = 0.32 * Math.exp(-((c - 0.22) ** 2) / 0.012); s.open = Math.max(near, puff); flap.rotation.y = 0.14 - 1.62 * s.open;
      const mu = st === 0 ? 0 : s.s < S_U1 ? 0.12 + 0.63 * s.s / S_U1 : 0.75 + 0.25 * (s.s - S_U1) / (LEN - S_U1); mini.getPoint(mu, mark.position);
      const beat = 0.76 + 0.24 * Math.sin(s.clock * 1.5); pain.forEach(({ m, late }) => { m.material.opacity = 0.62 * beat * (st === 2 ? ease((p - (late ? 0.65 : 0.35)) / 0.25) : 0); m.visible = m.material.opacity > 0.01; });
    }
    const cc3 = new V3();
    function wall() {
      for (let i = 0; i <= NU; i++) rad[i] = radius(SU(i));
      for (const S of sheets) { const { pos, nor, cs, sn, f, n } = S; for (let i = 0, a = 0; i <= NU; i++) { const P = UP[i], N = UN[i], B = UB[i], r = rad[i], w = WALL + 0.3 * Math.max(0, RU - r);
          for (let j = 0; j < n; j++, a += 3) { const q = (r + w * f[j]) * S.scale, x = cs[j] * q, y = sn[j] * q + S.lift; pos[a] = P.x + N.x * x + B.x * y; pos[a + 1] = P.y + N.y * x + B.y * y; pos[a + 2] = P.z + N.z * x + B.z * y;
            const nx = S.flat ? 0 : cs[j], ny = S.flat ? -1 : sn[j]; nor[a] = N.x * nx + B.x * ny; nor[a + 1] = N.y * nx + B.y * ny; nor[a + 2] = N.z * nx + B.z * ny; } }
        S.m.geometry.attributes.position.needsUpdate = true; S.m.geometry.attributes.normal.needsUpdate = true; }
      const blocked = s.stage === 2; for (let i = 0, a = 0; i <= NU; i++) { const x = SU(i), up = blocked && x < s.s ? s.hold * ease((x - s.fill) / 0.12) : 0; cc.copy(PALEC).lerp(DARKC, up); const al = blocked && x > s.s ? 0.45 - 0.33 * s.hold : 0.45 + 0.5 * up; for (let j = 0; j < 3; j++) { lcol[a++] = cc.r; lcol[a++] = cc.g; lcol[a++] = cc.b; lcol[a++] = al; } }
      liquid.m.geometry.attributes.color.needsUpdate = true;
    }
    function flow(dt) {
      const slow = 1 - 0.85 * s.hold; let past = 0;
      for (let i = 0; i < ND; i++) { const d = dr[i], before = d.s, blocked = s.stage === 2 && s.hold > 0.3; d.s += dt * 0.2 * (blocked && d.s < s.s ? slow : 1);
        if (blocked && before < s.s - s.r && d.s >= s.s - s.r && !d.trickle) d.s = S_IN - inLen[d.j];
        const end = s.stage === 3 && s.s > S_U1 + 0.45 ? LEN : S_U1 + 0.3; if (d.s > end) d.s = S_IN - inLen[d.j];
        let r = 0.05, z = 1; if (d.s < S_IN) inlets[d.j].getPointAt(clamp((d.s - S_IN + inLen[d.j]) / inLen[d.j]), pp); else at(d.s, pp);
        if (d.s > S_U0 && d.s < S_U1) { const n = Math.min(NU, Math.max(0, Math.round((d.s - SU(0)) / (SU(NU) - SU(0)) * NU))); r = rad[n] * 0.62; pp.addScaledVector(UN[n], d.n * r).addScaledVector(UB[n], d.y * r * 0.7); if (r < 0.03) z = 0.6; } else { pp.x += d.n * r; pp.y += d.y * r * 0.7; }
        if (blocked && d.s > s.s && d.s < S_U1) { if (d.trickle) past++; else z = 0; }
        if (pp.distanceTo(stone.position) < s.r + 0.012) z = 0; mtx.makeScale(z || 1e-5, z || 1e-5, z || 1e-5); mtx.setPosition(pp); drops.setMatrixAt(i, mtx); }
      drops.instanceMatrix.needsUpdate = true; s.past = past;
    }
    function names() { staged.forEach(({ st, g }) => g.forEach(o => { o.visible = st === s.stage; })); railNames.forEach((l, i) => { l.material.opacity = i === s.stage ? 1 : 0.4; }); }
    const wet2 = () => s.started && s.stage !== 2;
    function syncCue() { if (wet2() && !s.cueH) s.cueH = cue('urine-trickle', trickle(), { at: tips[2], gain: 0.1 }); if (!wet2() && s.cueH) { s.cueH.stop(); s.cueH = null; } }
    function speak() { s.started = true; s.spoken = s.stage; say(clip(s.stage)); syncCue(); }
    const api = {
      hint: 'Grab the yellow ball and slide it along to move the stone. Let go, and the stone carries on.',
      buttons: [{ label: () => 'Hear it again', act: () => { goTo(s.stage); lock(); speak(); } },
                { label: () => 'Next stage', act: () => { goTo((s.stage + 1) % 4); s.fade = 0; lock(); s.last = s.stage; speak(); names(); k.dirty(); } }],
      s, h, rail,
      update(dt) {
        s.clock += dt; s.fade = Math.min(1, s.fade + dt / 0.5); if (h.held && !s.started) { s.started = true; syncCue(); }
        const speed = 1 / STAGES[s.stage].secs; s.wave += dt * (s.stage === 3 ? LEN - S_LOW : S_LOW) * (s.stage === 3 ? 1 / STAGES[3].secs : 1 / STAGES[1].secs) / (Q1 - Q0);
        if (s.started && s.slide && !h.held && s.q < Q1) h.p.copy(rail.at((s.stage + Math.min(Q1, s.q + dt * speed)) / 4));
        place();
        if (s.stage !== s.last) { s.last = s.stage; s.since = s.clock; s.fade = 0; place(); syncCue(); k.dirty(); names(); }
        if (s.started && s.spoken !== s.stage && (!h.held || s.clock - s.since > 0.6)) speak();
        flow(Math.min(dt, 0.05)); tick();
      },
      draw(x, W) {
        const S = STAGES[s.stage]; s.title = S.name;
        x.font = '600 32px ' + SANS; x.fillStyle = Y; x.fillText(S.name, 44, 130);
        x.font = '22px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#7f8896'; x.fillText('Stage ' + ['one', 'two', 'three', 'four'][s.stage] + ' of four', W - 44, 72); x.textAlign = 'left';
        x.font = '26px ' + SANS; let y = 180;
        S.steps.forEach((t, i) => { x.fillStyle = '#7f8896'; x.fillText((i + 1) + '.', 44, y); x.fillStyle = '#c3c9d3'; y = wrapText(x, t, 78, y, W - 122, 32) + 6; });
        s.lastY = y; x.font = '20px ' + SANS; x.fillStyle = '#8b94a3'; x.fillText('Schematic, not to scale. Educational use only. Not medical advice.', 44, 616);
      },
      reset() { stopAll(); s.cueH = null; h.p.copy(rail.at(T0)); Object.assign(s, { stage: 0, last: 0, spoken: -1, started: false, slide: false, fade: 1, since: s.clock }); place(); flow(0); names(); k.dirty(); },
      // The stone against the walls as drawn: the least gap between it and any wall point, and whether its centre line place holds it.
      check() {
        if (!s.pts) { s.pts = []; for (const m of [face, skin, ...tips, ...walls]) { m.updateMatrix(); const g = m.geometry, seen = new Set(g.index.array); for (const i of seen) s.pts.push(new V3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(m.matrix)); } }
        const c = stone.position, r = stone.scale.x; let gap = 1e9; for (const p of s.pts) gap = Math.min(gap, p.distanceTo(c)); const L = lumen.pos; for (let i = 0; i < L.length; i += 3) gap = Math.min(gap, Math.hypot(L[i] - c.x, L[i + 1] - c.y, L[i + 2] - c.z));
        const f = flap.children[0], fp = f.geometry.attributes.position; flap.updateMatrix(); for (let i = 0; i < fp.count; i++) gap = Math.min(gap, pp.fromBufferAttribute(fp, i).applyMatrix4(flap.matrix).distanceTo(c));
        // inside: the kidney's hollow at this depth, or the ureter's lumen, or the bladder and urethra's profile
        const inKid = depth(c.x - K.x, c.z - K.z) >= r, bl = c.z > UEND && c.z < BZ + BRZ && IN.some((q, i) => i && IN[i - 1][1] >= c.z && q[1] <= c.z && Math.abs(c.x - BX) + r <= Math.max(q[0], IN[i - 1][0]) + 0.004);
        let inU = s.s > SU(NU) - 0.02 && s.s < SU(NU) + 0.1 && Math.hypot(c.y, c.z + 1.09) + r <= 0.112;   // the opening through the bladder's wall
         for (let i = 0; i <= NU; i++) if (UP[i].distanceTo(c) < 0.02 && rad[i] >= r) inU = true; return { gap: gap - r, where: inKid ? 'kidney' : inU ? 'ureter' : bl ? 'bladder' : 'OUTSIDE' };
      },
      test(T) {
        const o = {}, log = window.__sound.log, said = () => { for (let i = log.length - 1; i >= 0; i--) if (log[i].kind === 'say') return log[i].id; return ''; }, id = n => 'kidney-stones/s' + n + '.mp3';
        const says = n => log.filter(e => e.kind === 'say' && e.id === id(n)).length, run = n => { for (let i = 0; i < n; i++) api.update(0.1); T.step(2); }, shown = n => s.title === STAGES[n].name && s.lastY < 600;
        const crystals = () => { let a = 0; for (let i = 0; i < NC; i++) { crys.getMatrixAt(i, mtx); a += mtx.getMaxScaleOnAxis() > 0.005 ? 1 : 0; } return a; }, wide = x => rad[Math.round((x - SU(0)) / (SU(NU) - SU(0)) * NU)];
        const pull = (st, q) => T.dragTo(h, rail.at((st + q) / 4)), S1 = S_STICK - 0.3;
        T.step(2); o.starts_with_loose_crystals = s.stage === 0 && !s.started && crystals() > 30 && !stone.visible && shown(0);
        pull(0, 0.4); T.step(2); o.grab_says_s1 = said() === id(1) && s.stage === 0;
        run(130); o.crystals_become_a_stone = s.stage === 0 && T.near(stone.scale.x, SMALL) && crystals() === 0 && api.check().where === 'kidney';
        pull(1, 0.1); T.step(3); const z1 = stone.position.z, r1 = Math.min(...rad), r2 = Math.max(...rad); o.moves_says_s2 = s.stage === 1 && said() === id(2) && shown(1); o.waves_squeeze_the_wall = r1 < 0.5 * RU && r2 > 0.95 * RU;
        run(60); const z2 = stone.position.z; run(110); const z3 = stone.position.z; o.stone_travels_down_the_ureter = z2 < z1 - 0.3 && z3 < z2 - 0.5 && api.check().where === 'ureter' && T.near(s.s, S_LOW, 0.02);
        pull(2, 0.3); T.step(2); const lv = s.level; run(150); const a = stone.position.clone(), above = wide(S1); let least = 1; for (let i = 0; i < 40; i++) { api.update(0.1); least = Math.min(least, stone.position.distanceTo(a) < 1e-6 ? 1 : 0); }
        o.larger_stone_stays_put = s.stage === 2 && least === 1 && T.near(stone.scale.x, LARGE) && said() === id(3) && shown(2); o.urine_backs_up = s.level > lv + 1 && held.visible && above > 1.05 * RU && Math.max(...rad) > 1.6 * RU && lcol[3 + 12 * 20] > 0.9 && lcol[3 + 12 * 90] < 0.2;
        o.pain_shown_only_when_stuck = pain.some(p => p.m.visible);
        pull(3, 0.1); T.step(3); o.passes_says_s4 = s.stage === 3 && said() === id(4) && shown(3) && !held.visible; o.pain_shown_only_when_stuck = o.pain_shown_only_when_stuck && !pain.some(p => p.m.visible);
        let widest = 0, inBl = false; for (let i = 0; i < 150; i++) { api.update(0.1); widest = Math.max(widest, s.open); if (api.check().where === 'bladder') inBl = true; } o.flap_opens_and_stone_leaves = widest > 0.95 && inBl && s.open < 0.5 && stone.position.z < -1.6;
        // every place on the rail, at many moments of the wave: the drawn stone touches no wall and is inside one of the hollows
        let gap = 1, out = 0, n = 0; const seen = new Set(); s.fade = 1; for (let i = 0; i < 400; i++) { h.p.copy(rail.at(i / 399)); s.wave += 0.137; s.clock += 0.07; place(); const c = api.check(); n++; gap = Math.min(gap, c.gap); if (c.where === 'OUTSIDE') { out++; s.bad = i; } seen.add(c.where); }
        s.gap = gap; s.out = out; window.__stone = { gap, out, n, bad: s.bad }; o.stone_always_inside = out === 0 && gap > -0.004 && seen.size === 3;
        pull(3, 0.5); T.step(2); const b = says(4); T.press(0); o.hear_again_replays = says(4) === b + 1 && s.q < 0.1 && s.stage === 3; T.press(1); T.step(2); o.next_wraps_to_first = s.stage === 0 && said() === id(1);
        T.press(1); T.step(2); o.next_reaches_moves = s.stage === 1 && said() === id(2); api.reset(); T.step(2); o.reset_returns = s.stage === 0 && !s.started && T.near(rail.t(h.p), T0) && crystals() > 30 && shown(0) && !held.visible;
        return o;
      },
    };
    api.reset(); return api;
  },
};
