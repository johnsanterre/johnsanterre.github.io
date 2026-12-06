// Frieze patterns: one motif repeated along a strip. Four switches add an upright mirror, a mirror along the
// middle, a glide (half a step along, then flipped over) and a half turn. Every copy of the motif is the motif
// moved by one symmetry of the pattern. The sixteen switch settings give only seven different patterns: the
// seven frieze groups.
import { THREE, C, css, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ZC = 1.15, HH = 0.55, TIP0 = [0.38, 0.2], MAXT = 64;
// A symmetry is [sx, sy, t]: the point (x, z) goes to (sx x + t, sy z), with z measured from the middle line and t
// counted in steps of the strip. Slides by whole steps are always present, so t is kept between 0 and 1.
export const GENS = [[-1, 1, 0], [1, -1, 0], [1, -1, 0.5], [-1, -1, 0]];
export function closure(on) { const list = [[1, 1, 0]], seen = new Set([list[0].join()]); for (let i = 0; i < list.length; i++) GENS.forEach((g, j) => { if (!on[j]) return; const a = list[i], e = [g[0] * a[0], g[1] * a[1], (((g[0] * a[2] + g[2]) % 1) + 1) % 1]; if (!seen.has(e.join())) { seen.add(e.join()); list.push(e); } }); return list; }
export function features(list) { const has = (sx, sy, t) => list.some(e => e[0] === sx && e[1] === sy && (t === undefined || e[2] === t)); return { V: has(-1, 1), H: has(1, -1, 0), G: has(1, -1, 0.5), R: has(-1, -1), half: has(1, 1, 0.5) }; }
export const nameOf = f => f.V && f.H ? ['p2mm', 'spinning jump'] : f.H ? ['p11m', 'jump'] : f.V && f.G ? ['p2mg', 'spinning sidle'] : f.V ? ['p1m1', 'sidle'] : f.R ? ['p2', 'spinning hop'] : f.G ? ['p11g', 'step'] : ['p1', 'hop'];
export const PRESETS = [[0, 0, 0, 0], [0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 1], [1, 0, 1, 0], [0, 1, 0, 0], [1, 1, 0, 0]];
const SW = [{ name: 'upright mirror', all: 'upright mirrors', color: C.blue }, { name: 'middle mirror', all: 'the middle mirror', color: C.pink }, { name: 'glide', all: 'glides', color: C.pink }, { name: 'half turn', all: 'half turns', color: C.green }];
export default {
  id: 'frieze-patterns', group: 'Groups and symmetry', title: 'Frieze patterns', blurb: 'Four switches, seven patterns along a strip.',
  create(k) {
    k.refGrid(2);
    const s = { on: [], list: [], feat: {}, name: [], count: 0, preset: 2 }, P = (x, y, z) => new V3(x, y, z), clamp = (c, lo, hi) => Math.max(lo, Math.min(hi, c));
    k.add(k.segs([-2, 0, ZC + HH, 2, 0, ZC + HH, -2, 0, ZC - HH, 2, 0, ZC - HH], 0xffffff, 0.5));
    const h = k.handle(P(TIP0[0], 0, ZC + TIP0[1]), C.yellow, { radius: 0.1, constrain: w => w.set(clamp(w.x, 0.05, 0.45), 0, clamp(w.z, ZC + 0.05, ZC + HH - 0.05)) });
    const rails = SW.map((_, i) => k.rail(P(-1.75 + i, -1.5, 0.1), P(-1.25 + i, -1.5, 0.1)));
    const sw = rails.map((r, i) => k.handle(r.at(PRESETS[2][i]), SW[i].color, { radius: 0.11, constrain: r.constrain, onRelease: hh => hh.p.copy(r.at(r.t(hh.p) > 0.5 ? 1 : 0)) }));
    SW.forEach((w, i) => k.label(w.name, css(w.color), { size: 0.5, wide: 3, px: 60, upright: true }).position.set(-1.5 + i, -1.5, 0.45));
    // the motif and its copies: one triangle each, coloured by the kind of symmetry that made it
    const pos = new Float32Array(MAXT * 9), col = new Float32Array(MAXT * 9), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = k.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); mesh.frustumCulled = false;
    const tint = [C.yellow, 0xe8eaee, C.blue, C.pink, C.green].map(c => new THREE.Color(c)), M = [[0.08, 0.1], [0.08, 0.42], [0, 0]];
    // what the pattern contains, drawn in depth: mirror sheets that cut through the strip, and pins for the half turns
    const sheets = []; for (let i = 0; i < 17; i++) sheets.push(k.quad(C.blue, 0.16));
    const middle = k.quad(C.pink, 0.2); middle.set(P(-2, -0.3, ZC), P(2, -0.3, ZC), P(2, 0.3, ZC), P(-2, 0.3, ZC));
    const dashes = []; for (let i = 0; i < 20; i++) dashes.push(-2 + 0.2 * i, -0.02, ZC, -1.9 + 0.2 * i, -0.02, ZC); const dash = k.add(k.segs(dashes, C.pink, 1));
    const pins = k.dyn(34, C.green, 1), knobs = sheets.map(() => k.ball(C.green, 0.045));
    const places = sy => { const out = []; for (const e of s.list) if (e[0] === -1 && e[1] === sy) for (let m = -8; m <= 8; m++) if (Math.abs((e[2] + m) / 2) <= 2) out.push((e[2] + m) / 2); return out; };
    function mark() {
      const mv = places(1), rc = places(-1), lo = ZC - HH - 0.08, hi = ZC + HH + 0.08;
      sheets.forEach((q, i) => { q.mesh.visible = q.edge.obj.visible = i < mv.length; if (i < mv.length) q.set(P(mv[i], -0.3, lo), P(mv[i], 0.3, lo), P(mv[i], 0.3, hi), P(mv[i], -0.3, hi)); });
      middle.mesh.visible = middle.edge.obj.visible = s.feat.H; dash.visible = s.feat.G && !s.feat.H;
      knobs.forEach((b, i) => { b.visible = i < rc.length; if (i < rc.length) { b.position.set(rc[i], -0.35, ZC); pins.put(2 * i, b.position); pins.put(2 * i + 1, P(rc[i], 0.35, ZC)); } }); pins.flush(2 * rc.length);
    }
    const setSwitches = on => sw.forEach((hh, i) => hh.p.copy(rails[i].at(on[i])));
    return {
      hint: 'Drag the yellow corner of the motif. Slide a switch on the floor to the right to turn that symmetry on.',
      buttons: [{ label: () => 'Next pattern', act: () => { s.preset = (s.preset + 1) % PRESETS.length; setSwitches(PRESETS[s.preset]); } }],
      s, h, sw, rails, pos, setSwitches,
      update() {
        const on = sw.map((hh, i) => rails[i].t(hh.p) > 0.5 ? 1 : 0); if (on.join() !== s.on.join()) { s.on = on; s.list = closure(on); s.feat = features(s.list); s.name = nameOf(s.feat); mark(); }
        M[2][0] = h.p.x; M[2][1] = h.p.z - ZC; let n = 0; const cx = (M[0][0] + M[1][0] + M[2][0]) / 3;
        for (const e of s.list) for (let sh = -3; sh <= 3; sh++) {
          const c = e[0] * cx + e[2] + sh; if (c < -2 || c > 2 || n >= MAXT) continue;
          const t = tint[e[0] === 1 && e[1] === 1 ? (e[2] === 0 && sh === 0 ? 0 : 1) : e[1] === 1 ? 2 : e[0] === 1 ? 3 : 4];
          for (let j = 0; j < 3; j++) { const a = 9 * n + 3 * j; pos[a] = e[0] * M[j][0] + e[2] + sh; pos[a + 1] = -0.01; pos[a + 2] = ZC + e[1] * M[j][1]; col[a] = t.r; col[a + 1] = t.g; col[a + 2] = t.b; } n++;
        }
        s.count = n; geo.setDrawRange(0, 3 * n); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; k.dirty();
      },
      draw(x) {
        const f = s.feat; x.font = '44px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(s.name[0] + ',  the “' + s.name[1] + '”', 44, 152);
        const rows = [['slides along the strip' + (f.half ? ', by half steps too' : ''), '#e8eaee']]; if (f.V) rows.push(['upright mirrors (blue sheets)', css(C.blue)]); if (f.H) rows.push(['a mirror along the middle (pink sheet)', css(C.pink)]);
        if (f.G && !f.H) rows.push(['glides: half a step along, then flipped over', css(C.pink)]); if (f.R) rows.push(['half turns about the green pins', css(C.green)]);
        x.font = '32px ' + SERIF; rows.forEach((r, i) => { x.fillStyle = r[1]; x.fillText(r[0], 44, 208 + 42 * i); });
        const forced = SW.filter((w, i) => !s.on[i] && [f.V, f.H, f.G && !f.H, f.R][i]).map(w => w.all).concat(f.half ? ['slides by half a step'] : []);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The yellow corner shapes one motif. Each copy follows', 'by its own rule: white copies slide, blue ones are', 'mirrored, pink ones flipped over, green ones turned.', 'Along a strip only seven patterns of symmetry exist.'].forEach((l, i) => x.fillText(l, 44, 408 + 38 * i));
        if (forced.length) { x.fillStyle = css(C.yellow); wrapText(x, 'These switches also bring: ' + forced.join(', ') + '.', 44, 570, 680, 36); }
      },
      reset() { s.preset = 2; setSwitches(PRESETS[2]); h.p.set(TIP0[0], 0, ZC + TIP0[1]); k.dirty(); },
      test(T) {
        const o = {}; T.step();
        // Read the picture itself: every drawn triangle as three corners, and ask which moves of the plane send the picture to itself.
        const tris = () => { const out = []; for (let i = 0; i < s.count; i++) out.push([0, 1, 2].map(j => [pos[9 * i + 3 * j], pos[9 * i + 3 * j + 2] - ZC])); return out; };
        const tkey = t => t.map(p => p.map(c => (Math.round(c * 1e4) / 1e4 + 0).toFixed(4)).join(':')).sort().join('|');
        const sym = f => { const all = tris(), keys = new Set(all.map(tkey)), inner = all.filter(t => t.every(p => Math.abs(p[0]) < 0.95)); return inner.length > 0 && inner.every(t => keys.has(tkey(t.map(f)))); };
        const C4 = [0, 0.125, 0.25, 0.375], seen = () => ({ V: C4.some(c => sym(([x, z]) => [2 * c - x, z])), H: sym(([x, z]) => [x, -z]), G: sym(([x, z]) => [x + 0.5, -z]), R: C4.some(c => sym(([x, z]) => [2 * c - x, -z])), half: sym(([x, z]) => [x + 0.5, z]) });
        const agrees = () => { const a = seen(); return ['V', 'H', 'G', 'R', 'half'].every(key => a[key] === s.feat[key]) && sym(([x, z]) => [x + 1, z]) && s.count === 4 * s.list.length; };
        o.starts_as_sidle = s.name[0] === 'p1m1' && s.on.join() === '1,0,0,0' && agrees() && s.list.length === 2;
        let ok = true; const names = new Map(); for (let n = 0; n < 16; n++) { const on = [0, 1, 2, 3].map(i => n >> i & 1); setSwitches(on); T.step(); if (!agrees() || s.on.join() !== on.join()) ok = false; const f = seen(); names.set([f.V, f.H, f.G && !f.H, f.R].join(), (names.get([f.V, f.H, f.G && !f.H, f.R].join()) || new Set()).add(s.name[0])); }
        o.picture_has_the_named_symmetries_for_all_16 = ok; o.sixteen_settings_seven_groups = names.size === 7 && [...names.values()].every(v => v.size === 1) && new Set([...names.values()].map(v => [...v][0])).size === 7;
        setSwitches([1, 0, 1, 0]); T.step(); o.mirror_and_glide_force_half_turns = s.name[0] === 'p2mg' && s.feat.R && seen().R && !seen().H && s.list.length === 4;
        setSwitches([0, 1, 1, 0]); T.step(); o.mirror_and_glide_along_halve_the_step = s.feat.half && seen().half && s.name[0] === 'p11m';
        const got = []; setSwitches(PRESETS[2]); s.preset = 2; for (let i = 0; i < PRESETS.length; i++) { T.press(0); T.step(); got.push(s.name[0]); if (!agrees()) ok = false; } o.button_visits_all_seven = ok && new Set(got).size === 7 && got[got.length - 1] === 'p1m1';
        T.dragTo(sw[3], rails[3].at(0.8)); T.step(); o.switch_slides_on = s.on.join() === '1,0,0,1' && sw[3].p.distanceTo(rails[3].at(1)) < 1e-9 && s.name[0] === 'p2mm' && agrees();
        T.dragTo(h, new V3(0.9, 0.7, ZC + 0.31), false); o.corner_stays_in_its_cell = T.near(h.p.x, 0.45) && h.p.y === 0 && T.near(h.p.z, ZC + 0.31); T.release(); T.dragTo(h, new V3(0.21, 0, ZC + 0.33)); T.step(); o.reshaped_motif_keeps_the_symmetry = agrees() && tris().some(t => Math.abs(t[2][0] - 0.21) < 1e-6 && Math.abs(t[2][1] - 0.33) < 1e-6);
        return o;
      },
    };
  },
};
