// The bridges of Königsberg: four pieces of land and seven bridges. A walk that crosses every bridge exactly once
// exists only when at most two lands have an odd number of bridges (Euler, 1736). The viewer walks the bridges,
// and can take a bridge away or put one back. The map stands upright: map (x, y) is drawn at (x, 0, y).
import { THREE, C, css, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, ZW = 0.32;
export const LAND = [{ name: 'North bank', at: [0.3, 1.6] }, { name: 'South bank', at: [0.3, -1.6] }, { name: 'Island', at: [-0.5, 0] }, { name: 'East land', at: [1.5, 0] }];
// Each bridge: the two lands it joins, then its two ends on the floor. The eighth is not built at the start.
export const BRIDGES = [[0, 2, -0.8, 1.2, -0.8, 0.32], [0, 2, -0.2, 1.2, -0.2, 0.32], [1, 2, -0.8, -1.2, -0.8, -0.32], [1, 2, -0.2, -1.2, -0.2, -0.32], [0, 3, 1.4, 1.2, 1.4, 0.45], [1, 3, 1.4, -1.2, 1.4, -0.45], [2, 3, 0.1, 0, 0.97, 0], [0, 1, -1.7, 1.2, -1.7, -1.2]];
export const landAt = (x, y) => y > 1.2 ? 0 : y < -1.2 ? 1 : ((x + 0.5) / 0.62) ** 2 + (y / 0.38) ** 2 < 1 ? 2 : x > 0.95 && Math.abs(y) < 0.45 ? 3 : -1;
export const degrees = on => LAND.map((_, i) => BRIDGES.reduce((n, b, j) => n + (on[j] && (b[0] === i || b[1] === i) ? 1 : 0), 0));
// Euler's rule: the bridges all hang together, and at most two lands have an odd number of them.
export function eulerRule(on) {
  const deg = degrees(on), odd = deg.filter(d => d % 2).length, root = LAND.map((_, i) => i), find = i => root[i] === i ? i : (root[i] = find(root[i]));
  BRIDGES.forEach((b, j) => { if (on[j]) root[find(b[0])] = find(b[1]); });
  const used = deg.map((d, i) => d ? find(i) : -1).filter(r => r >= 0), joined = used.every(r => r === used[0]);
  return { deg, odd, joined, exists: joined && odd <= 2 };
}
// The same question answered by trying every walk: a full walk as { start, steps: [bridge, land reached] }, or null.
export function searchWalk(on, from = null, crossed = []) {
  const used = BRIDGES.map((_, j) => !on[j] || !!crossed[j]), steps = []; let left = used.filter(u => !u).length;
  const go = cur => { if (!left) return true; for (let j = 0; j < BRIDGES.length; j++) { const [a, b] = BRIDGES[j]; if (used[j] || (a !== cur && b !== cur)) continue; const to = a === cur ? b : a; used[j] = true; left--; steps.push([j, to]); if (go(to)) return true; steps.pop(); used[j] = false; left++; } return false; };
  for (const start of from === null ? [0, 1, 2, 3] : [from]) if (go(start)) return { start, steps };
  return null;
}
const CLASSIC = [true, true, true, true, true, true, true, false];
export default {
  id: 'konigsberg', group: 'Graphs and counting', title: 'Bridges of Königsberg', blurb: 'Cross every bridge once, if the land allows it.',
  create(k) {
    const s = { on: CLASSIC.slice(), crossed: [], cur: 2, n: 0, total: 7, via: -1, blocked: false, rule: null, possible: false, done: false, stuck: false };
    const board = k.add(new THREE.Group()), P = (x, y, h) => new V3(x, -h, y); board.rotation.x = Math.PI / 2;
    board.add(new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: C.blue, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })));
    const slab = (geo, x, y) => { const m = board.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: C.green }))).children.at(-1); m.position.set(x, y, 0.03); return m; };
    const lands = [slab(new THREE.BoxGeometry(4, 0.8, 0.06), 0, 1.6), slab(new THREE.BoxGeometry(4, 0.8, 0.06), 0, -1.6), slab(new THREE.CylinderGeometry(1, 1, 0.06, 40).rotateX(Math.PI / 2).scale(0.62, 0.38, 1), -0.5, 0), slab(new THREE.BoxGeometry(1.05, 0.9, 0.06), 1.475, 0)];
    const home = i => P(LAND[i].at[0], LAND[i].at[1], ZW), mid = BRIDGES.map(b => P((b[2] + b[4]) / 2, (b[3] + b[5]) / 2, 0.12));
    const walker = k.handle(home(2), C.yellow, { radius: 0.13, solid: true, constrain: v => { v.x = Math.max(-1.95, Math.min(1.95, v.x)); v.z = Math.max(-1.95, Math.min(1.95, v.z)); v.y = -ZW; return v; } });
    board.add(k.segs(BRIDGES.flatMap(b => [b[2], b[3], 0.05, b[4], b[5], 0.05]), 0xffffff, 0.35));
    const decks = BRIDGES.map((b, j) => { const m = board.add(new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(b[4] - b[2], b[5] - b[3]) + 0.08, 0.17, 0.05), new THREE.MeshLambertMaterial({ color: 0xe8eaee }))).children.at(-1); m.position.set(mid[j].x, mid[j].z, 0.085); m.rotation.z = Math.atan2(b[5] - b[3], b[4] - b[2]); return m; });
    const toggles = BRIDGES.map((b, j) => k.handle(mid[j], C.white, { radius: 0.085, constrain: v => v.copy(mid[j]), onRelease: () => { s.on[j] = !s.on[j]; fresh(); } }));
    const distTo = (p, b) => { const dx = b[4] - b[2], dy = b[5] - b[3], t = Math.max(0, Math.min(1, ((p.x - b[2]) * dx + (p.z - b[3]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - b[2] - t * dx, p.z - b[3] - t * dy); };
    function refresh() {
      s.rule = eulerRule(s.on); s.total = s.on.filter(Boolean).length; s.done = s.total > 0 && s.n === s.total; s.possible = searchWalk(s.on, s.cur, s.crossed) !== null;
      s.stuck = !s.done && s.n > 0 && !BRIDGES.some((b, j) => s.on[j] && !s.crossed[j] && (b[0] === s.cur || b[1] === s.cur));
      decks.forEach((d, j) => { d.visible = s.on[j]; d.material.color.setHex(s.crossed[j] ? C.yellow : 0xe8eaee); });
      lands.forEach((l, i) => l.material.color.setHex(s.rule.deg[i] % 2 ? C.red : C.green).multiplyScalar(0.75)); k.dirty();
    }
    function fresh() { s.crossed = BRIDGES.map(() => false); s.n = 0; s.via = -1; s.blocked = false; refresh(); }
    fresh();
    return {
      hint: 'Carry the yellow walker along the bridges. Pinch a white ball to remove that bridge or put it back.',
      buttons: [{ label: () => 'New walk', act: fresh }],
      s, walker, toggles, mid,
      update() {
        if (!walker.held) { walker.p.copy(home(s.cur)); s.via = -1; if (s.blocked) { s.blocked = false; k.dirty(); } return; }
        const L = landAt(walker.p.x, walker.p.z), b = BRIDGES[s.via];
        if (L < 0) BRIDGES.forEach((br, j) => { if (s.on[j] && distTo(walker.p, br) < 0.22) s.via = j; });
        else if (L === s.cur) { s.via = -1; s.blocked = false; }
        else if (b && s.on[s.via] && !s.crossed[s.via] && ((b[0] === s.cur && b[1] === L) || (b[1] === s.cur && b[0] === L))) { s.crossed[s.via] = true; s.n++; s.cur = L; s.via = -1; refresh(); }
        else if (s.n === 0) { s.cur = L; s.via = -1; refresh(); }      // before the first bridge, the walker may start on any land
        else s.blocked = true;
        k.dirty();
      },
      draw(x) {
        const r = s.rule, left = s.total - s.n;
        x.font = '40px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Bridges crossed', 44, 150); x.fillText(s.n + ' of ' + s.total, 520, 150);
        x.font = '34px ' + SERIF; LAND.forEach((l, i) => { x.fillStyle = css(r.deg[i] % 2 ? C.red : C.green); x.fillText(l.name + ': ' + r.deg[i], 44 + 340 * (i % 2), 206 + 44 * (i >> 1)); });
        x.font = '40px ' + SERIF; x.fillStyle = css(C.red); x.fillText('Lands with an odd number', 44, 308); x.fillText(String(r.odd), 620, 308);
        x.fillStyle = css(r.exists ? C.green : C.red); x.fillText(r.exists ? 'A full walk exists.' : 'No full walk exists.', 44, 364);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        const why = !r.joined ? 'The bridges are in separate groups, so no single walk can reach them all.'
          : r.odd > 2 ? 'Passing through a land uses two bridges: one in and one out. So only the first and the last land of a walk can have an odd number of bridges, and here ' + r.odd + ' lands are odd.'
          : r.odd === 2 ? 'Two lands are odd. A full walk has to start on one of them and end on the other.' : 'Every land is even. A full walk can start anywhere, and it ends where it began.';
        const now = s.done ? 'Done: every bridge was crossed exactly once.' : s.blocked ? 'No unused bridge leads there from the ' + LAND[s.cur].name + '.'
          : s.stuck ? 'Stuck on the ' + LAND[s.cur].name + ' with ' + left + (left === 1 ? ' bridge' : ' bridges') + ' left. Press New walk.'
          : r.exists && !s.possible ? (s.n ? 'This walk can no longer be finished. Press New walk.' : 'A walk from the ' + LAND[s.cur].name + ' cannot finish. Carry the walker over the water to a red land.') : '';
        const y = wrapText(x, why, 44, 416, 690, 38); if (now) { x.fillStyle = css(s.done ? C.green : C.yellow); wrapText(x, now, 44, y + 6, 690, 38); }
      },
      reset() { s.on = CLASSIC.slice(); s.cur = 2; fresh(); walker.p.copy(home(2)); },
      test(T) {
        const o = {}, all = []; for (let m = 0; m < 256; m++) all.push(BRIDGES.map((_, j) => !!(m >> j & 1)));
        const cross = (j, to) => { T.dragTo(walker, mid[j], false); T.dragTo(walker, home(to)); };
        o.classic_has_no_walk = s.rule.deg.join() === '3,3,5,3' && s.rule.odd === 4 && !s.rule.exists && searchWalk(s.on) === null;
        o.rule_matches_search_for_256_layouts = all.every(on => eulerRule(on).exists === (searchWalk(on) !== null));
        o.degrees_sum_to_twice_the_bridges = all.every(on => degrees(on).reduce((a, b) => a + b, 0) === 2 * on.filter(Boolean).length);
        o.walk_ends_on_the_odd_lands = all.every(on => { const w = searchWalk(on), r = eulerRule(on); if (!w || !w.steps.length) return true; const end = w.steps[w.steps.length - 1][1]; return r.odd === 0 ? end === w.start : r.deg[w.start] % 2 === 1 && r.deg[end] % 2 === 1 && end !== w.start; });
        cross(0, 0); T.step(); o.crosses_a_bridge = s.n === 1 && s.cur === 0 && s.crossed[0] && T.near(walker.p.distanceTo(home(0)), 0);
        cross(0, 2); o.never_twice = s.n === 1 && s.cur === 0; T.dragTo(walker, home(1)); T.step(); o.no_bridge_no_crossing = s.n === 1 && s.cur === 0;
        cross(1, 2); cross(2, 1); cross(5, 3); cross(4, 0); o.stuck_in_the_classic = s.stuck && s.n === 5 && !s.done;
        T.press(0); o.new_walk = s.n === 0 && !s.stuck && s.cur === 0;
        T.dragTo(toggles[1], mid[1].clone()); T.step(); o.one_bridge_fewer = !s.on[1] && s.total === 6 && s.rule.odd === 2 && s.rule.exists && toggles[1].p.distanceTo(mid[1]) < 1e-9;
        const w = searchWalk(s.on); T.dragTo(walker, home(w.start)); T.step(); o.start_moves_over_water = s.cur === w.start && s.n === 0;
        for (const [j, to] of w.steps) cross(j, to); o.full_walk_by_hand = s.done && s.n === 6 && s.crossed.filter(Boolean).length === 6 && s.rule.deg[s.cur] % 2 === 1 && s.cur !== w.start;
        T.dragTo(toggles[7], mid[7].clone()); T.dragTo(toggles[1], mid[1].clone()); T.dragTo(toggles[6], mid[6].clone()); T.step(); o.all_even_closed_walk = s.rule.odd === 0 && s.rule.exists && s.n === 0 && searchWalk(s.on, 3).steps.pop()[1] === 3;
        return o;
      },
    };
  },
};
