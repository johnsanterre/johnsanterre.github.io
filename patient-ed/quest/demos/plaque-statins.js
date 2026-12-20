// Plaque in an artery. A length of artery lies left to right, cut open along its front and top so the layers of
// its wall show on the cut edges and the blood flows through it like a tunnel. The patient slides a ball through
// the flat page's four steps (a damaged spot, cholesterol collecting, white blood cells clumping into plaque, the
// channel narrowing), and a Statin button shows the same steps with less LDL in the blood and a smaller plaque.
import { THREE, C, css, SANS, SERIF, rng, wrapText } from '../kit.js';
import { say, cue, tick } from '../sound.js';

const V3 = THREE.Vector3, Q = THREE.Quaternion, D = d => d * Math.PI / 180;
// The artery: its axis runs along x at height Z0. Radii, from the blood outward: the lining (inner layer), the
// muscle layer from RM, the outer coat from RA to RO. Plaque grows between the lining and the muscle layer.
const Z0 = 0.25, XL = 1.9, RM = 0.66, TAU = 0.04, RA = 0.86, RO = 1.0;
const PHI0 = D(70), PHI1 = D(330);            // the wall runs from 70 to 330 degrees; the front and top are cut away
// The plaque lies on the back wall, facing the viewer through the opening, and runs out to the right-hand end, so that
// the end of the artery is a cross-section through it: the textbook view of a narrowed channel.
const NU = 78, NV = 96, PC = D(200), PW = D(60), XC = -XL + 2 * XL * 85 / NV, XW = 1.25;   // centre and half widths, on grid points
// Plaque height at the four steps, without and with a statin, in the flat page's proportions (its 7, 30, 105, 205
// and 7, 24, 70, 125, scaled so step 4 without a statin closes most of the channel's radius). Schematic.
const HSTEP = [[7, 7], [30, 24], [105, 70], [205, 125]].map(p => p.map(v => v * 0.42 / 205));
export const plaqueHeight = (stage, statin) => HSTEP[stage][statin ? 1 : 0];
export function bump(phi, x) {
  const a = (phi - PC) / PW, c = (x - XC) / XW; if (Math.abs(a) >= 1 || Math.abs(c) >= 1) return 0;
  return Math.pow(1 - a * a, 1.7) * Math.pow(1 - c * c, 1.5);
}
export const lumenRadius = (x, phi, h) => RM - TAU - h * bump(phi, x);
export const flowFactor = h => 1 - 0.85 * h / (RM - TAU);   // schematic: the narrower the channel, the slower the blood
const STOPS = [-1.2, -0.4, 0.4, 1.2];
export const stageFromX = x => Math.max(0, Math.min(3, Math.round((x + 1.2) / 0.8)));
const P = (x, phi, r, out) => out.set(x, -r * Math.cos(phi), Z0 + r * Math.sin(phi));

const STEPS = [
  'This is an artery, cut open and enlarged. Yellow LDL particles carry cholesterol in the blood. Plaque starts at a spot where the wall is damaged.',
  'Cells come to the damaged spot and send signals. Cholesterol and cell waste collect there. A high LDL level leads to more cholesterol building up.',
  'White blood cells eat the cholesterol and clump together. This is plaque, in the wall of the artery.',
  'Plaque is fat, cholesterol, calcium and other things from the blood. It often starts in childhood and grows with age. As it builds up, the artery narrows and less blood gets through.',
];
const STATIN = 'With a statin: there is less LDL in the blood, and this can slow the formation of plaque. Compare the plaque at steps 3 and 4 with the statin off and on.';
const clipUrl = id => new URL('../audio/plaque-statins/' + id + '.mp3', import.meta.url);
const LDL = 0xfab219, RBC = 0xb3191f, WBC = 0xe6def0, SIGNAL = 0xcdb8ff;

// The blood's sound: soft filtered noise that swells with each beat. Its loudness follows how much blood gets through.
function flowSound(c, out) {
  const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0), R = rng(5);
  for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = n; src.loop = true;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340;
  const g = c.createGain(); g.gain.value = 0.15; src.connect(f); f.connect(g); g.connect(out); src.start();
  let alive = true, next = c.currentTime + 0.1;
  const timer = setInterval(() => { if (!alive) return; while (next < c.currentTime + 0.4) {
    g.gain.setValueAtTime(0.15, next); g.gain.linearRampToValueAtTime(1, next + 0.13); g.gain.exponentialRampToValueAtTime(0.15, next + 0.75); next += 0.9; } }, 80);
  return { stop() { alive = false; clearInterval(timer); src.stop(); } };
}

export default {
  id: 'plaque-statins', group: 'Heart and blood vessels', title: 'Plaque in an artery',
  blurb: 'Watch plaque build up inside an artery wall.',
  create(k) {
    const s = { stage: 0, statin: false, h: HSTEP[0][0], hT: HSTEP[0][0], hDrawn: -1, dmgDrawn: -1, clip: 's1', pending: null, wait: 0, woke: false, cue: null, panelText: '', t: 0 };
    const v = new V3(), w = new V3(), col = new THREE.Color(), q = new Q(), sc = new V3(), M4 = new THREE.Matrix4();

    // ---------- the stage rail, made first so the first handle is the one that matters ----------
    const rail = k.rail(new V3(-1.8, -1.45, -1.2), new V3(1.8, -1.45, -1.2)), uOf = x => (x + 1.8) / 3.6;
    const h = k.handle(rail.at(uOf(STOPS[0])), C.teal, { radius: 0.15, constrain: rail.constrain, onRelease: hh => hh.p.copy(rail.at(uOf(STOPS[s.stage]))) });
    const stopBalls = STOPS.map((x, n) => { const b = k.ball(C.grey, 0.05); b.position.set(x, -1.45, -1.2);
      k.label(String(n + 1), '#e8eaee', { upright: true, size: 0.55 }).position.set(x, -1.45, -1.62); return b; });

    // ---------- the wall: sheets of vertices over a grid, filled by a rule ----------
    function sheet(nu, nv, rgba, cell) {
      const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), cols = new Float32Array(n * (rgba ? 4 : 3)), a = [], b = [];
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const c0 = j * (nu + 1) + i, tri = [c0, c0 + 1, c0 + nu + 2, c0, c0 + nu + 2, c0 + nu + 1]; (cell && cell(i, j) ? b : a).push(...tri); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cols, rgba ? 4 : 3));
      geo.setIndex(a.concat(b)); if (cell) { geo.addGroup(0, a.length, 0); geo.addGroup(a.length, b.length, 1); }
      return { geo, pos, cols, nu, nv, st: rgba ? 4 : 3,
        put(i, j, p, c, alpha = 1) { const m = j * (nu + 1) + i; pos.set([p.x, p.y, p.z], m * 3); cols[m * this.st] = c.r; cols[m * this.st + 1] = c.g; cols[m * this.st + 2] = c.b; if (rgba) cols[m * 4 + 3] = alpha; },
        done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); } };
    }
    const tissue = (o = {}) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide }, o));
    const mesh = (sh, mat) => { const m = new THREE.Mesh(sh.geo, mat); m.frustumCulled = false; return k.add(m); };
    const LINING = new THREE.Color(0xdb8f86), DAMAGE = new THREE.Color(0x7e1f22), FAT = new THREE.Color(0xe7c05a), MUSCLE = new THREE.Color(0xb3444b),
      COAT = new THREE.Color(0xdcbca4), INTIMA = new THREE.Color(0xeab4aa), OUTSIDE = new THREE.Color(0xcf9a86);
    const grain = (a, b) => 1 + 0.05 * Math.sin(a * 37 + b * 3) * Math.sin(b * 23 + a * 5);   // a faint tissue texture
    // the lining, seen from the blood; the cells over the plaque are drawn see-through so the plaque shows inside
    const phiAt = i => PHI0 + (PHI1 - PHI0) * i / NU, xAt = j => -XL + 2 * XL * j / NV;
    const lin = sheet(NU, NV, true, (i, j) => bump((phiAt(i) + phiAt(i + 1)) / 2, (xAt(j) + xAt(j + 1)) / 2) > 0.004);
    mesh(lin, [tissue({ roughness: 0.4 }), tissue({ roughness: 0.35, transparent: true, depthWrite: false })]);
    function fillLining() {
      const dmg = [1, 0.85, 0.35, 0.2][s.stage];
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const phi = phiAt(i), x = xAt(j), b = bump(phi, x), hb = s.h * b;
        col.copy(LINING).multiplyScalar(grain(phi * 4, x * 3)).lerp(FAT, Math.min(1, hb / 0.12) * 0.55);
        const dd = 1.6 * Math.exp(-(((phi - PC) / D(16)) ** 2 + ((x - XC) / 0.28) ** 2)) * dmg * (0.7 + 0.3 * Math.sin(phi * 90) * Math.sin(x * 60));
        col.lerp(DAMAGE, Math.max(0, Math.min(1, dd)));
        lin.put(i, j, P(x, phi, RM - TAU - hb, v), col, b > 0 ? 1 - 0.58 * Math.min(1, hb / 0.06) : 1);
      }
      lin.done();
    }
    // the top of the muscle layer under the plaque, seen through the lining: yellow where the fatty core lies on it
    const MU = 24, MV = 40, mphi = i => PC - PW + 2 * PW * i / MU, mx = j => XC - XW + (XL - XC + XW) * j / MV;
    const med = sheet(MU, MV, false); mesh(med, tissue());
    function fillMedia() { for (let j = 0; j <= MV; j++) for (let i = 0; i <= MU; i++) { const phi = mphi(i), x = mx(j);
      col.copy(MUSCLE).multiplyScalar(grain(phi * 6, x * 5)).lerp(FAT, Math.min(1, s.h * bump(phi, x) / 0.05)); med.put(i, j, P(x, phi, RM, v), col); } med.done(); }
    // the outside of the artery
    const out = sheet(54, 24, false); mesh(out, tissue({ roughness: 0.75 }));
    for (let j = 0; j <= 24; j++) for (let i = 0; i <= 54; i++) { const phi = PHI0 + (PHI1 - PHI0) * i / 54, x = -XL + 2 * XL * j / 24; out.put(i, j, P(x, phi, RO, v), col.copy(OUTSIDE).multiplyScalar(grain(phi * 3, x * 2))); }
    out.done();
    // the cut surfaces: the wall's layers in bands (lining, plaque, muscle, outer coat), with sharp edges between colours
    const BANDS = [INTIMA, INTIMA, FAT, FAT, MUSCLE, MUSCLE, COAT, COAT];
    const radii = (x, phi, hh, r) => { const t = RM - hh * bump(phi, x); r[0] = t - TAU; r[1] = r[2] = t; r[3] = r[4] = RM; r[5] = r[6] = RA; r[7] = RO; return r; };
    const RR = new Array(8);
    // the two long cut edges (one point per step along x) and the two ends (one point per step around)
    const cuts = [[PHI0, null], [PHI1, null], [null, -XL], [null, XL]].map(([phi, x]) => { const sh = sheet(x === null ? NV : NU, 7, false); mesh(sh, tissue({ roughness: 0.75 })); return { sh, phi, x }; });
    function fillCuts() { for (const c of cuts) { for (let j = 0; j <= 7; j++) for (let i = 0; i <= c.sh.nu; i++) { const x = c.x === null ? xAt(i) : c.x, phi = c.x === null ? c.phi : phiAt(i); radii(x, phi, s.h, RR);
      col.copy(BANDS[j]).multiplyScalar(grain(c.x === null ? x * 9 : phi * 9, j)); c.sh.put(i, j, P(x, phi, RR[j], v), col); } c.sh.done(); } }

    // ---------- cells and particles, each kind one instanced mesh ----------
    const inst = (geo, color, n, o = {}) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.5, emissive: o.em ?? 0, metalness: 0 }), n);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; return k.add(m); };
    const lumpy = (r, amp) => { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const f = 1 + amp * Math.sin(7 * v.x + 1) * Math.sin(6 * v.y + 2) * Math.sin(5 * v.z + 3); p.setXYZ(i, v.x * r * f, v.y * r * f, v.z * r * f); }
      g.computeVertexNormals(); return g; };
    // a red blood cell: a disc dimpled on both faces
    const RR0 = 0.07, prof = [];
    const thick = u => 0.5 * Math.sqrt(Math.max(0, 1 - u * u)) * (0.207 + 2.003 * u * u - 1.123 * u ** 4);
    for (let n = 0; n <= 10; n++) { const u = Math.min(0.995, n / 10); prof.push(new THREE.Vector2(u * RR0, thick(u) * RR0 + 0.004)); }
    for (let n = 10; n >= 0; n--) { const u = Math.min(0.995, n / 10); prof.push(new THREE.Vector2(u * RR0, -thick(u) * RR0 - 0.004)); }
    const NR = 70, NL = 14, NW = 2;
    const reds = inst(new THREE.LatheGeometry(prof, 14), RBC, NR, { rough: 0.45 });
    const ldl = inst(new THREE.SphereGeometry(0.035, 12, 9), LDL, NL, { em: 0x4a3000 });
    const whites = inst(lumpy(0.075, 0.1), WBC, NW + 2, { rough: 0.7 });
    const R = rng(11), flow = [];
    for (let i = 0; i < NR + NL + NW; i++) flow.push({ x: -XL + 2 * XL * R(), phi: 2 * Math.PI * R(), rho: Math.sqrt(R()) * 0.93, sp: 0.85 + 0.3 * R(), q: new Q().setFromEuler(new THREE.Euler(R() * 6, R() * 6, R() * 6)), spin: (R() - 0.5) * 3 });
    const cellR = i => i < NR ? RR0 : i < NR + NL ? 0.035 : 0.075;
    // what collects in the wall, placed in plaque coordinates: a across, c along, t from the muscle (0) to the lining (1)
    const pick = (n, a0, a1, c0, c1, t0, t1, seed) => { const r = rng(seed); return Array.from({ length: n }, () => ({ a: a0 + (a1 - a0) * r(), c: c0 + (c1 - c0) * r(), t: t0 + (t1 - t0) * r(), q: new Q().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)) })); };
    const DROPS = pick(16, -0.45, 0.45, -0.5, 0.36, 0.35, 0.65, 21), WASTE = pick(8, -0.4, 0.4, -0.45, 0.36, 0.35, 0.65, 22),
      FOAM = pick(12, -0.45, 0.45, -0.55, 0.36, 0.42, 0.58, 23), CALC = pick(8, -0.35, 0.35, -0.45, 0.3, 0.15, 0.25, 24);
    const drops = inst(new THREE.SphereGeometry(1, 10, 8), 0xf2c230, 16, { rough: 0.3, em: 0x2a1c00 });
    const waste = inst(new THREE.IcosahedronGeometry(1, 0), 0x7d6f5e, 8, { rough: 0.9 });
    const foam = inst(lumpy(1, 0.08), 0xf3e6bd, 12, { rough: 0.75 });
    const foamDrops = inst(new THREE.SphereGeometry(1, 8, 6), 0xf0b52a, 24, { rough: 0.3, em: 0x2a1c00 });
    const calc = inst(new THREE.DodecahedronGeometry(1, 0), 0xf5f2ea, 8, { rough: 0.95 });
    // the signals sent by the cells that come to the damaged spot: rings that spread and fade
    const rings = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 6, 32), new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true, depthWrite: false })); return k.add(m); });
    const ARRIVE = [{ a: -0.12, c: -0.12 }, { a: 0.1, c: 0.13 }];
    const anchor = k.add(new THREE.Object3D()); anchor.position.set(0, 0, Z0);   // where the blood's sound comes from
    const ZN = new V3(0, 0, 1);
    function plaquePoint(a, c, t, out) { const phi = PC + a * PW, x = XC + c * XW, hb = s.h * bump(phi, x); return P(x, phi, RM - t * hb, out); }
    function placeWall(set, list, show, size, extra) {
      set.count = show ? list.length : 0; if (!show) return;
      list.forEach((p, i) => { const phi = PC + p.a * PW, x = XC + p.c * XW, hb = s.h * bump(phi, x), r = Math.min(size, 0.33 * hb);
        plaquePoint(p.a, p.c, p.t, v); sc.setScalar(r); if (extra) extra(sc, i); set.setMatrixAt(i, M4.compose(v, p.q, sc)); if (set === foam) foamAt(i, v, r, phi); });
      set.instanceMatrix.needsUpdate = true;
    }
    function foamAt(i, c, r, phi) {   // two yellow drops of cholesterol inside each clumped white cell, on the side toward the blood
      for (let n = 0; n < 2; n++) { w.set((n ? 0.32 : -0.3) * r, Math.cos(phi) * 0.6 * r, -Math.sin(phi) * 0.6 * r).add(c); sc.setScalar(0.32 * r); foamDrops.setMatrixAt(i * 2 + n, M4.compose(w, q.identity(), sc)); }
    }
    function placeAll(t) {
      placeWall(drops, DROPS, s.stage >= 1, 0.022);
      placeWall(waste, WASTE, s.stage >= 1, 0.018, (sv, i) => sv.set(sv.x * 1.3, sv.y * 0.8, sv.z * (0.7 + 0.1 * (i % 3))));
      placeWall(foam, FOAM, s.stage >= 2, 0.055); foamDrops.count = s.stage >= 2 ? 24 : 0; foamDrops.instanceMatrix.needsUpdate = true;
      placeWall(calc, CALC, s.stage >= 3, 0.04, sv => sv.set(sv.x * 1.2, sv.y * 0.7, sv.z * 0.5));
      ARRIVE.forEach((p, n) => { const phi = PC + p.a * PW, x = XC + p.c * XW, show = s.stage === 1;
        P(x, phi, lumenRadius(x, phi, s.h) - 0.06, v); sc.setScalar(show ? 1 : 0); whites.setMatrixAt(NW + n, M4.compose(v, q.identity(), sc));
        const ring = rings[n], f = (t * 0.7 + n * 0.5) % 1; ring.visible = show; ring.position.copy(v); P(0, phi, 1, w).sub(P(0, phi, 0, sc)); ring.quaternion.setFromUnitVectors(ZN, w);
        ring.scale.setScalar(0.08 + 0.17 * f); ring.material.opacity = 0.95 * (1 - f); });
    }
    function placeFlow(dt, t) {
      const ph = (t % 0.9) / 0.9, beat = ph < 0.15 ? ph / 0.15 : Math.exp(-(ph - 0.15) * 5), speed = 0.5 * flowFactor(s.h) * (0.7 + 0.6 * beat);
      ldl.count = s.statin ? 6 : NL;
      flow.forEach((p, i) => {
        p.x += dt * speed * p.sp * (1 - 0.45 * p.rho * p.rho); if (p.x > XL) p.x -= 2 * XL;
        const cr = cellR(i), r = p.rho * (lumenRadius(p.x, p.phi, s.h) - cr), end = Math.min(1, (XL - Math.abs(p.x)) / 0.2);
        P(p.x, p.phi, r, v); q.setFromAxisAngle(w.set(1, 0, 0), t * p.spin).multiply(p.q); sc.setScalar(Math.max(0, end));
        const [set, n] = i < NR ? [reds, i] : i < NR + NL ? [ldl, i - NR] : [whites, i - NR - NL];
        set.setMatrixAt(n, M4.compose(v, q, sc));
      });
      reds.instanceMatrix.needsUpdate = ldl.instanceMatrix.needsUpdate = whites.instanceMatrix.needsUpdate = true;
    }

    // ---------- labels, each with a thin line to what it names ----------
    const LABELS = [
      { text: 'blood flows this way →', at: [-0.95, -0.55, 2.2], on: st => st.stage <= 2 },
      { text: 'a damaged spot in the wall', at: [0.75, -0.6, 1.85], on: st => st.stage === 0, to: o => P(XC, PC, lumenRadius(XC, PC, s.h), o) },
      { text: 'inner layer of the wall', at: [-1.05, -0.6, 1.5], on: st => st.stage === 0, to: o => P(-1.3, D(175), RM - TAU, o) },
      { text: 'cells sending signals', at: [0.3, -0.6, 1.5], on: st => st.stage === 1, to: o => P(XC + ARRIVE[0].c * XW, PC + ARRIVE[0].a * PW, lumenRadius(XC + ARRIVE[0].c * XW, PC + ARRIVE[0].a * PW, s.h) - 0.06, o) },
      { text: 'cholesterol and cell waste', at: [0.85, -0.6, 1.85], on: st => st.stage === 1, to: o => plaquePoint(DROPS[0].a, DROPS[0].c, DROPS[0].t, o) },
      { text: 'white blood cells, clumped', at: [0.2, -0.6, 1.5], on: st => st.stage === 2, to: o => plaquePoint(FOAM[0].a, FOAM[0].c, FOAM[0].t, o) },
      { text: 'plaque, in the artery wall', at: [0.6, -0.6, 1.85], on: st => st.stage >= 2, to: o => plaquePoint(0.1, 0.25, 0.5, o) },
      { text: 'calcium', at: [1.55, -0.6, 1.5], on: st => st.stage === 3, to: o => plaquePoint(CALC[0].a, CALC[0].c, CALC[0].t, o) },
      { text: 'narrowed: less blood gets through', at: [-0.35, -0.6, 2.2], on: st => st.stage === 3 && !st.statin, to: o => P(XC - 0.3, PC, lumenRadius(XC - 0.3, PC, s.h), o) },
      { text: 'narrowed less than without a statin', at: [-0.35, -0.6, 2.2], on: st => st.stage === 3 && st.statin, to: o => P(XC - 0.3, PC, lumenRadius(XC - 0.3, PC, s.h), o) },
    ].map(L => { const wide = Math.max(1, L.text.length * 60 * 0.52 / 256 + 0.3), sp = k.label(L.text, '#f2f3f5', { upright: true, px: 60, wide, size: 0.9 });
      sp.position.set(...L.at); sp.material.depthTest = false; sp.renderOrder = 5; return Object.assign(L, { sp }); });
    const leaders = k.dyn(LABELS.length * 2, 0xe8eaee, 0.75);
    function placeLabels() { LABELS.forEach((L, n) => { const on = L.on(s); L.sp.visible = on; v.set(L.at[0], L.at[1], L.at[2] - 0.15);
      leaders.put(2 * n, v); leaders.put(2 * n + 1, on && L.to ? L.to(w) : v); }); leaders.flush(); }

    // ---------- the voice and the stages ----------
    function speak(id) { say(clipUrl(id)); s.clip = id; s.pending = null; }
    function wake() { if (s.woke) return; s.woke = true; s.cue = cue('blood-flow', flowSound, { at: anchor, gain: 0.28 * flowFactor(s.h) }); }
    function setStage(n, voice) {
      s.stage = n; s.hT = plaqueHeight(n, s.statin); stopBalls.forEach((b, i) => b.material.color.setHex(i === n ? C.teal : C.grey)); k.dirty();
      if (voice) { s.pending = 's' + (n + 1); s.wait = 0.25; }
    }
    function settle() { s.h = s.hT; }
    function redraw() { if (s.h !== s.hDrawn || s.stage !== s.dmgDrawn) { fillLining(); fillMedia(); fillCuts(); s.hDrawn = s.h; s.dmgDrawn = s.stage; } }
    setStage(0, false); redraw();

    const demo = {
      hint: 'Slide the teal ball through the four steps. Turn the artery to look down it like a tunnel.',
      buttons: [
        { label: () => 'Hear it again', act: () => { wake(); speak(s.clip); } },
        { label: () => s.statin ? 'Statin: on' : 'Statin: off', act: () => { wake(); s.statin = !s.statin; setStage(s.stage, false); speak(s.statin ? 'st' : 's' + (s.stage + 1)); } },
      ],
      update(dt, t) {
        if (h.held && !s.woke) { wake(); speak('s' + (s.stage + 1)); }
        const n = stageFromX(rail.t(h.p) * 3.6 - 1.8); if (n !== s.stage) setStage(n, true);
        if (s.pending) { s.wait -= dt; if (s.wait <= 0) speak(s.pending); }
        const d = s.hT - s.h; s.h = Math.abs(d) < 2e-4 ? s.hT : s.h + d * Math.min(1, dt * 6);
        redraw(); placeAll(t); placeFlow(dt, t); placeLabels();
        if (s.cue) s.cue.gain = 0.28 * flowFactor(s.h);
        tick();
      },
      draw(x) {
        const lines = [];
        x.font = '600 36px ' + SANS; x.fillStyle = css(C.teal); x.fillText('Step ' + (s.stage + 1) + ' of 4', 44, 132);
        x.font = '30px ' + SANS; x.fillStyle = s.statin ? css(LDL) : '#9aa3b2'; x.textAlign = 'right'; x.fillText(s.statin ? 'Statin: on' : 'Statin: off', 724, 132); x.textAlign = 'left';
        x.font = '28px ' + SANS; x.fillStyle = '#e8eaee'; let y = wrapText(x, STEPS[s.stage], 44, 184, 680, 38); lines.push(STEPS[s.stage]);
        if (s.statin) { x.fillStyle = css(LDL); y = wrapText(x, STATIN, 44, y + 14, 680, 38); lines.push(STATIN); }
        const key = [[LDL, 'LDL particle'], [RBC, 'red blood cell'], [WBC, 'white blood cell']];
        x.font = '24px ' + SANS; let kx = 44; for (const [c, name] of key) { x.fillStyle = css(c); x.beginPath(); x.arc(kx + 10, 556, 10, 0, 7); x.fill(); x.fillStyle = '#c3c9d3'; x.fillText(name, kx + 28, 564); kx += 56 + x.measureText(name).width; }
        x.font = '21px ' + SANS; x.fillStyle = '#7f8896'; x.fillText('Educational use only. Not medical advice.', 44, 606);
        s.panelText = lines.join(' ');
      },
      reset() { s.statin = false; h.p.copy(rail.at(uOf(STOPS[0]))); setStage(0, false); s.h = s.hT; s.pending = null; if (s.woke) speak('s1'); else s.clip = 's1'; k.dirty(); },
      test(T) {
        const o = {}, log = window.__sound.log, lastSay = () => { const e = log.filter(e => e.kind === 'say').pop(); return e ? e.id : ''; }, clip = id => 'plaque-statins/' + id + '.mp3';
        // the lining's measured distance from the axis at the plaque's centre, read from the drawn mesh
        const ci = Math.round((PC - PHI0) / (PHI1 - PHI0) * NU), cj = 85, lumen = () => { const p = lin.pos, m = (cj * (NU + 1) + ci) * 3; return Math.hypot(p[m + 1], p[m + 2] - Z0); };
        const inside = () => { let ok = true; for (let i = 0; i < NR; i++) { reds.getMatrixAt(i, M4); v.setFromMatrixPosition(M4); const phi = Math.atan2(v.z - Z0, -v.y), r = Math.hypot(v.y, v.z - Z0); if (r + RR0 > lumenRadius(v.x, phi, s.h) + 1e-6) ok = false; } return ok; };
        T.step(2);
        o.starts_at_step_1 = s.stage === 0 && !s.statin && T.near(lumen(), RM - TAU - HSTEP[0][0], 1e-4) && s.panelText === STEPS[0] && drops.count === 0 && ldl.count === 14;
        s.woke = false; T.dragTo(h, rail.at(uOf(STOPS[0]))); T.step();
        o.first_grab_asks_clip_1 = lastSay() === clip('s1') && log.some(e => e.kind === 'cue' && e.id === 'blood-flow');
        const r = [lumen()], got = [];
        for (let n = 1; n < 4; n++) { T.dragTo(h, rail.at(uOf(STOPS[n]))); T.step(18); got.push(s.stage === n && lastSay() === clip('s' + (n + 1)) && s.panelText === STEPS[n]); settle(); T.step(); r.push(lumen()); }
        o.each_step_asks_its_clip_and_text = got.every(Boolean);
        o.channel_narrows_each_step = r.every((x, i) => i === 0 || x < r[i - 1] - 0.02) && T.near(r[3], RM - TAU - HSTEP[3][0], 1e-3);
        T.dragTo(h, rail.at(uOf(STOPS[1]))); T.step(); whites.getMatrixAt(NW, M4); sc.setFromMatrixScale(M4); const c2 = sc.x > 0.5 && rings[0].visible && drops.count === 16 && foam.count === 0;
        T.dragTo(h, rail.at(uOf(STOPS[2]))); T.step(); const c3 = !rings[0].visible && foam.count === 12 && calc.count === 0;
        T.dragTo(h, rail.at(uOf(STOPS[3]))); T.step(); o.contents_change_by_step = c2 && c3 && calc.count === 8 && foam.count === 12;
        T.dragTo(h, rail.at(0)); T.step(); const lo = s.stage === 0 && T.near(h.p.x, STOPS[0], 1e-3); T.dragTo(h, rail.at(1)); T.step(); o.rail_ends_snap_to_steps_1_and_4 = lo && s.stage === 3 && T.near(h.p.x, STOPS[3], 1e-3);
        T.step(60); o.plaque_grows_to_step_4 = T.near(s.h, HSTEP[3][0], 1e-3);
        reds.getMatrixAt(0, M4); const x0 = v.setFromMatrixPosition(M4).x; T.step(3); reds.getMatrixAt(0, M4); o.blood_moves_and_stays_in_channel = Math.abs(v.setFromMatrixPosition(M4).x - x0) > 1e-3 && inside();
        const slow = flowFactor(s.h);
        T.press(1); T.step(60); const rs = lumen();
        o.statin_less_ldl_smaller_plaque = s.statin && ldl.count === 6 && lastSay() === clip('st') && rs > r[3] + 0.05 && T.near(rs, RM - TAU - HSTEP[3][1], 1e-3) && flowFactor(s.h) > slow && inside();
        T.step(2); o.panel_shows_statin = s.panelText === STEPS[3] + ' ' + STATIN && LABELS[9].sp.visible && !LABELS[8].sp.visible;
        const n0 = log.filter(e => e.kind === 'say').length; T.press(0); o.hear_it_again = lastSay() === clip('st') && log.filter(e => e.kind === 'say').length === n0 + 1;
        T.dragTo(h, rail.at(uOf(STOPS[2]))); T.step(18); T.press(0); o.hear_it_again_after_a_step = lastSay() === clip('s3');
        this.reset(); T.step(2); o.reset_to_step_1 = s.stage === 0 && !s.statin && ldl.count === 14 && T.near(h.p.x, STOPS[0], 1e-3) && T.near(lumen(), RM - TAU - HSTEP[0][0], 1e-4) && lastSay() === clip('s1') && s.panelText === STEPS[0];
        return o;
      },
    };
    return demo;
  },
};
