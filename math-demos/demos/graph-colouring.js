// Colouring a map: regions that share a border must differ in colour. The map is drawn on a dome: a middle, a ring
// of five regions round it and five more outside. Three colours always leave a clash on this map; four are enough,
// as the four colour theorem says they are for every flat map. The viewer carries paint to the regions.
import { THREE, C, css, clampBox, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, R = 1.5, TILT = 1.25, X = new V3(1, 0, 0), D = Math.PI / 180, PAINT = [C.yellow, C.blue, C.green, C.pink];
export const N = 11;
// Region 0 is the middle, 1 to 5 the inner ring, 6 to 10 the outer ring. SPAN gives each region's range of angles in
// degrees (from the pole, then round the pole). Each border: its two regions, then the span of angles it runs along.
export const SPAN = [[0, 26, 0, 360]], BORDERS = [];
for (let i = 0; i < 5; i++) SPAN.push([26, 58, 72 * i, 72 * i + 72]);
for (let i = 0; i < 5; i++) SPAN.push([58, 90, 72 * i - 36, 72 * i + 36]);
for (let i = 0; i < 5; i++) BORDERS.push([0, 1 + i, 26, 26, 72 * i, 72 * i + 72], [1 + i, 1 + (i + 1) % 5, 26, 58, 72 * i + 72, 72 * i + 72], [6 + i, 6 + (i + 1) % 5, 58, 90, 72 * i + 36, 72 * i + 36], [1 + i, 6 + i, 58, 58, 72 * i, 72 * i + 36], [1 + i, 6 + (i + 1) % 5, 58, 58, 72 * i + 36, 72 * i + 72]);
export const regionAt = (th, ph) => { const p = ((ph / D) % 360 + 360) % 360, t = th / D; return t < 26 ? 0 : t < 58 ? 1 + Math.floor(p / 72) % 5 : 6 + Math.round(p / 72) % 5; };
export const clashes = col => BORDERS.reduce((n, b) => n + (col[b[0]] === col[b[1]] ? 1 : 0), 0);
// Every way of painting with nc colours, tried one by one: the fewest clashes, one painting with that few, and how many have none.
export function tryAll(nc) { const col = new Array(N).fill(0); let min = 99, best = null, proper = 0; for (let m = 0, M = nc ** N; m < M; m++) { let v = m; for (let i = 0; i < N; i++) { col[i] = v % nc; v = (v - col[i]) / nc; } const c = clashes(col); if (c < min) { min = c; best = col.slice(); } if (!c) proper++; } return { min, best, proper }; }
// The same count found another way: paint one region at a time and back up at the first clash. first receives one clash-free painting.
export function countProper(nc, first = null) { const col = new Array(N).fill(-1); let count = 0; const go = i => { if (i === N) { count++; if (first && !first.length) first.push(...col); return; } for (let c = 0; c < nc; c++) if (BORDERS.every(b => (b[0] !== i || col[b[1]] !== c) && (b[1] !== i || col[b[0]] !== c))) { col[i] = c; go(i + 1); col[i] = -1; } }; go(0); return count; }
export const BEST3 = tryAll(3), FOUR = [], WAYS4 = countProper(4, FOUR);
export default {
  id: 'graph-colouring', group: 'Graphs and counting', title: 'Colouring a map', blurb: 'Three colours fail on this map; four succeed.',
  create(k) {
    const s = { col: BEST3.best.slice(), clash: 0, used: 0, hover: -1 };
    const sph = (t, p, r = R) => new V3(r * Math.sin(t * D) * Math.cos(p * D), r * Math.sin(t * D) * Math.sin(p * D), r * Math.cos(t * D)).applyAxisAngle(X, TILT);
    const centre = i => sph(i ? (SPAN[i][0] + SPAN[i][1]) / 2 : 0, (SPAN[i][2] + SPAN[i][3]) / 2), along = (b, u, r) => sph(b[2] + (b[3] - b[2]) * u, b[4] + (b[5] - b[4]) * u, r);
    const mats = SPAN.map(([t0, t1, p0, p1]) => {
      const n = 14, pos = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { pos.push(...sph(t0 + (t1 - t0) * j / n, p0 + (p1 - p0) * i / n).toArray()); if (i < n && j < n) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.MeshLambertMaterial({ color: C.grey, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide }); k.add(new THREE.Mesh(g, m)); return m; });
    const lines = []; for (const b of BORDERS.concat([[0, 0, 90, 90, 0, 360]])) for (let i = 0, n = b[5] - b[4] > 100 ? 60 : 10; i < n; i++) lines.push(...along(b, i / n, R + 0.012).toArray(), ...along(b, (i + 1) / n, R + 0.012).toArray());
    k.add(k.segs(lines, 0xffffff, 0.9));
    const HOME = PAINT.map((c, i) => new V3(-1.2 + 0.8 * i, -1.3, -1.75));
    // The region a paint ball is over: straight in from the ball to the dome, or -1 when it is away from the dome.
    const target = p => { const l = p.clone().applyAxisAngle(X, -TILT), rad = l.length(); return Math.abs(rad - R) > 0.4 || l.z < -0.15 ? -1 : regionAt(Math.acos(Math.max(-1, Math.min(1, l.z / rad))), Math.atan2(l.y, l.x)); };
    const pots = PAINT.map((c, i) => k.handle(HOME[i], c, { radius: 0.14, solid: true, constrain: v => clampBox(v, 2), onRelease: h => { const r = target(h.p); if (r >= 0) { s.col[r] = i; refresh(); } h.p.copy(HOME[i]); } }));
    const marks = BORDERS.map(b => { const m = k.ball(C.red, 0.075); m.position.copy(along(b, 0.5, R + 0.03)); return m; }), red = k.dyn(BORDERS.length * 20, C.red);
    function refresh() {
      s.clash = clashes(s.col); s.used = new Set(s.col).size; mats.forEach((m, i) => m.color.setHex(PAINT[s.col[i]])); let n = 0;
      BORDERS.forEach((b, j) => { const bad = s.col[b[0]] === s.col[b[1]]; marks[j].visible = bad; if (bad) for (let i = 0; i < 10; i++) { red.put(n++, along(b, i / 10, R + 0.03)); red.put(n++, along(b, (i + 1) / 10, R + 0.03)); } }); red.flush(n); k.dirty();
    }
    refresh();
    return {
      hint: 'Carry a ball of paint onto a region and let go. Red marks a border with the same colour on both sides.',
      buttons: [{ label: () => 'Four colours', act: () => { s.col = FOUR.slice(); refresh(); } }, { label: () => 'Three colours', act: () => { s.col = BEST3.best.slice(); refresh(); } }],
      s, pots, HOME, centre,
      update() {
        let hover = -1; pots.forEach((h, i) => { if (h.held) hover = target(h.p); else h.p.copy(HOME[i]); });
        if (hover !== s.hover) { s.hover = hover; mats.forEach((m, i) => { m.emissiveIntensity = i === hover ? 0.35 : 0; }); k.dirty(); }
      },
      draw(x) {
        const row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 600, y); };
        row('Clashing borders', String(s.clash), 150, css(s.clash ? C.red : C.green)); row('Colours on the map', String(s.used), 204);
        row('Clash-free ways with 3 colours', String(BEST3.proper), 258); row('Clash-free ways with 4 colours', String(WAYS4), 312);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const y = wrapText(x, s.clash === 0 ? 'No border has the same colour on both sides, and it took ' + s.used + ' colours. The four colour theorem says four are enough for every map drawn on a flat sheet or a globe.'
          : s.used <= 3 ? 'All ' + (3 ** N).toLocaleString('en-US') + ' ways of painting this map with three colours were tried, and the best leaves ' + BEST3.min + (BEST3.min === 1 ? ' clash.' : ' clashes.') + ' Try to do better, then bring in the fourth colour.'
          : 'A red mark sits on each border whose two sides match. Repaint one side of it.', 44, 376, 690, 38);
        wrapText(x, 'Why three fail: the ring of five round the middle needs three colours by itself, because five is odd. The middle touches all five, so it needs a fourth.', 44, y + 12, 690, 38);
      },
      reset() { s.col = BEST3.best.slice(); refresh(); },
      test(T) {
        const o = {}, key = b => Math.min(b[0], b[1]) + '-' + Math.max(b[0], b[1]);
        o.starts_at_the_best_three_can_do = s.clash === BEST3.min && s.clash >= 1 && s.used === 3 && s.clash === BORDERS.filter(b => s.col[b[0]] === s.col[b[1]]).length && marks.filter(m => m.visible).length === s.clash;
        o.three_colours_never_work = BEST3.proper === 0 && countProper(3) === 0;
        // every painting with four colours, counted like a mileometer and dropped at its first clash
        const everyFour = () => { const c = new Array(N).fill(0); let good = 0; for (;;) { if (!BORDERS.some(b => c[b[0]] === c[b[1]])) good++; let i = 0; while (i < N && ++c[i] === 4) c[i++] = 0; if (i === N) return good; } };
        o.four_colours_work = WAYS4 > 0 && everyFour() === WAYS4 && clashes(FOUR) === 0 && new Set(FOUR).size === 4;
        // the ring of five alone: its clash-free paintings counted one by one against the formula (q - 1)^5 - (q - 1), and with 3 colours each uses all 3
        const ring = q => { let n = 0, all = true; for (let m = 0; m < q ** 5; m++) { const c = [0, 1, 2, 3, 4].map(i => Math.floor(m / q ** i) % q); if (c.every((v, i) => v !== c[(i + 1) % 5])) { n++; if (new Set(c).size < q) all = false; } } return { n, all }; };
        o.ring_of_five_needs_three = ring(2).n === 0 && ring(3).n === 2 ** 5 - 2 && ring(3).all && ring(4).n === 3 ** 5 - 3;
        const seen = new Set(); for (let t = 1; t < 90; t += 0.5) for (let p = 0.25; p < 360; p += 0.5) { const a = regionAt(t * D, p * D); for (const b of [regionAt((t + 0.5) * D, p * D), regionAt(t * D, (p + 0.5) * D)]) if (a !== b) seen.add(key([a, b])); }
        o.borders_match_the_picture = seen.size === 25 && BORDERS.length === 25 && BORDERS.every(b => seen.has(key(b))) && SPAN.every((_, i) => target(centre(i)) === i);
        const e = BORDERS.find(b => s.col[b[0]] === s.col[b[1]]), r = e[1]; T.dragTo(pots[3], centre(r), false); o.region_lights_up = s.hover === r && s.col[r] !== 3;
        T.release(); T.step(); o.a_new_colour_removes_a_clash = s.col[r] === 3 && s.clash < BEST3.min && s.clash === BORDERS.filter(b => s.col[b[0]] === s.col[b[1]]).length && s.used === 4 && pots[3].p.distanceTo(HOME[3]) < 1e-9 && s.hover === -1;
        SPAN.forEach((_, i) => { if (s.col[i] !== FOUR[i]) T.dragTo(pots[FOUR[i]], centre(i)); }); T.step(); o.painted_by_hand_with_four = s.col.join() === FOUR.join() && s.clash === 0 && s.used === 4;
        const before = s.col.join(); T.dragTo(pots[0], new V3(1.9, -1.9, 1.9)); T.step(); o.paint_dropped_off_the_map_does_nothing = s.col.join() === before && pots[0].p.distanceTo(HOME[0]) < 1e-9;
        T.press(1); o.three_button = s.clash === BEST3.min && s.used === 3; T.press(0); o.four_button = s.clash === 0 && s.used === 4 && marks.every(m => !m.visible);
        return o;
      },
    };
  },
};
