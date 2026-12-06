// Walking a cube: the eight corners are the three-bit words, and each edge changes exactly one bit. A walk along
// edges that visits every corner once lists all the words with one bit changing each time: a Gray code. A fourth
// bit adds a second cube inside the first, joined corner to corner, which is the hypercube.
import { THREE, C, css, clampBox, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, OUT = 1.45, IN = 0.6, UP = new V3(0, 1, 0);
export const word = (v, n) => Array.from({ length: n }, (_, i) => v >> i & 1).join('');
export const oneBitApart = (a, b) => { const x = a ^ b; return x !== 0 && (x & (x - 1)) === 0; };
// The usual Gray code, built by reflection: the list for n - 1 bits, then the same list backwards with the new bit set.
export function reflected(n) { let g = [0]; for (let b = 0; b < n; b++) g = g.concat(g.slice().reverse().map(v => v | 1 << b)); return g; }
// How many ways the walk can still visit every corner once, found by trying them all.
export function waysToFinish(n, path) {
  const N = 1 << n, seen = new Array(N).fill(false); path.forEach(v => { seen[v] = true; }); let left = N - path.length, count = 0;
  const go = v => { if (!left) { count++; return; } for (let i = 0; i < n; i++) { const u = v ^ 1 << i; if (seen[u]) continue; seen[u] = true; left--; go(u); seen[u] = false; left++; } };
  go(path[path.length - 1]); return count;
}
export default {
  id: 'gray-code', group: 'Graphs and counting', title: 'Walking a cube', blurb: 'Visit every corner once, changing one bit a step.',
  create(k) {
    const s = { n: 3, path: [0], ways: 0, stuck: false, done: false, loop: false };
    const pos = v => { const h = v & 8 ? IN : OUT; return new V3(v & 1 ? h : -h, v & 2 ? h : -h, v & 4 ? h : -h); }, P = Array.from({ length: 16 }, (_, v) => pos(v));
    const walker = k.handle(P[0], C.yellow, { radius: 0.15, constrain: v => clampBox(v, 1.9) });
    const edges = [3, 4].map(n => { const e = []; for (let a = 0; a < 1 << n; a++) for (let i = 0; i < n; i++) { const b = a ^ 1 << i; if (b > a) e.push(...P[a].toArray(), ...P[b].toArray()); } return k.add(k.segs(e, 0xffffff, 0.45)); });
    const names = [3, 4].map(n => P.slice(0, 1 << n).map((p, v) => { const l = k.label(word(v, n), '#e8eaee', { size: n === 3 ? 0.5 : 0.42, wide: 1.5, upright: true, px: 70 }); l.position.copy(p).multiplyScalar(1 + (v & 8 ? 0.3 : 0.14)).add(new V3(0, 0, 0.1)); return l; }));
    const balls = P.map(p => { const b = k.ball(C.grey, 0.075); b.position.copy(p); return b; }), d = new V3();
    const tubes = []; for (let i = 0; i < 15; i++) tubes.push(k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: C.yellow }))));
    function refresh() {
      const N = 1 << s.n, cur = s.path[s.path.length - 1]; s.ways = waysToFinish(s.n, s.path); s.done = s.path.length === N; s.loop = s.done && oneBitApart(cur, s.path[0]);
      s.stuck = !s.done && !Array.from({ length: s.n }, (_, i) => cur ^ 1 << i).some(u => !s.path.includes(u));
      edges.forEach((e, i) => { e.visible = s.n === i + 3; names[i].forEach(l => { l.visible = s.n === i + 3; }); });
      balls.forEach((b, v) => { b.visible = v < N; b.material.color.setHex(s.path.includes(v) ? C.yellow : C.grey); });
      tubes.forEach((t, i) => { t.visible = i < s.path.length - 1; if (!t.visible) return; const a = P[s.path[i]], b = P[s.path[i + 1]], L = a.distanceTo(b); t.position.copy(a); t.scale.set(1, L, 1); t.quaternion.setFromUnitVectors(UP, d.copy(b).sub(a).divideScalar(L)); });
      k.dirty();
    }
    const begin = n => { s.n = n; s.path = [0]; refresh(); };
    begin(3);
    return {
      hint: 'Carry the yellow ball along an edge to the next corner. Carry it back the way it came to undo a step.',
      buttons: [{ label: () => s.n === 3 ? 'Add a fourth bit' : 'Back to three bits', act: () => begin(s.n === 3 ? 4 : 3) }, { label: () => s.path.length > 1 ? 'Start again' : 'Show a Gray code', act: () => { s.path = s.path.length > 1 ? [0] : reflected(s.n); refresh(); } }],
      s, walker, P,
      update() {
        const cur = s.path[s.path.length - 1]; if (!walker.held) { walker.p.copy(P[cur]); return; }
        let c = -1; for (let v = 0; v < 1 << s.n; v++) if (walker.p.distanceTo(P[v]) < 0.38 && (c < 0 || walker.p.distanceTo(P[v]) < walker.p.distanceTo(P[c]))) c = v;
        if (c < 0 || c === cur) return;
        if (s.path.length > 1 && c === s.path[s.path.length - 2]) s.path.pop(); else if (oneBitApart(c, cur) && !s.path.includes(c)) s.path.push(c); else return;
        refresh();
      },
      draw(x) {
        const N = 1 << s.n, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Corners visited', s.path.length + ' of ' + N, 150, css(C.yellow)); row('Ways to finish from here', s.done ? 'finished' : String(s.ways), 204, css(s.ways ? C.green : C.red));
        x.font = '30px ' + SERIF; x.fillStyle = css(C.yellow); s.path.forEach((v, i) => x.fillText(word(v, s.n), 44 + (i % 8) * (s.n === 3 ? 82 : 86), 262 + 40 * Math.floor(i / 8)));
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, s.done ? 'Every corner once, one bit changed at each step: this list of ' + N + ' words is a Gray code.' + (s.loop ? ' Its last word is one bit from its first, so it closes into a loop.' : ' Its last word is more than one bit from its first, so it does not close into a loop.')
          : s.stuck ? 'Dead end: every corner one bit away has been visited, and ' + (N - s.path.length) + ' are left. Carry the ball back along the path to undo steps.'
          : s.ways === 0 ? 'No walk from here can still reach every corner. Carry the ball back along the path to undo steps.'
          : 'A corner is a word of ' + s.n + ' bits, one for each direction' + (s.n === 4 ? ', and the fourth bit says inner or outer cube' : '') + '. An edge joins two words that differ in one bit. Walk the edges and try to visit all ' + N + ' corners once each.', 44, s.n === 3 ? 330 : 366, 690, 38);
      },
      reset() { begin(3); walker.p.copy(P[0]); },
      test(T) {
        const o = {}, go = v => { T.dragTo(walker, P[v].clone().add(new V3(0.05, -0.04, 0.03))); T.step(); };
        // the same count by another method: for each set of visited corners and each last corner, add up the counts one step later
        const table = n => { const N = 1 << n, f = new Float64Array((1 << N) * N).fill(-1), full = (1 << N) - 1, ways = (mask, v) => { if (mask === full) return 1; const key = mask * N + v; if (f[key] >= 0) return f[key]; let c = 0; for (let i = 0; i < n; i++) { const u = v ^ 1 << i; if (!(mask >> u & 1)) c += ways(mask | 1 << u, u); } return f[key] = c; }; return path => ways(path.reduce((m, v) => m | 1 << v, 0), path[path.length - 1]); };
        const t3 = table(3), t4 = table(4), bits = v => word(v, 4).split('1').length - 1;
        o.eighteen_ways_from_a_corner = s.n === 3 && s.path.join() === '0' && s.ways === t3([0]) && s.ways === 18;
        go(7); o.far_corner_refused = s.path.join() === '0'; go(1); go(3); o.walks_along_edges = s.path.join() === '0,1,3' && s.ways === t3(s.path) && walker.p.distanceTo(P[3]) < 1e-9;
        go(1); o.back_step_undoes = s.path.join() === '0,1' && s.ways === t3([0, 1]); go(3);
        let ok = true; for (const v of [7, 6, 4, 5]) { go(v); if (s.ways !== t3(s.path)) ok = false; } o.dead_end = ok && s.path.join() === '0,1,3,7,6,4,5' && s.stuck && s.ways === 0 && !s.done && tubes.filter(t => t.visible).length === 6;
        T.press(1); T.press(1); const g3 = s.path.slice(); o.gray_code_of_three_bits = s.done && s.loop && g3.every((v, i) => v === (i ^ i >> 1)) && new Set(g3).size === 8 && g3.every((v, i) => i === 0 || bits(v ^ g3[i - 1]) === 1) && s.ways === 1;
        T.press(0); o.fourth_bit = s.n === 4 && s.path.join() === '0' && s.ways === t4([0]) && balls.filter(b => b.visible).length === 16 && edges[1].geometry.attributes.position.count / 2 === 4 * 2 ** 3 && edges[0].geometry.attributes.position.count / 2 === 3 * 2 ** 2;
        go(8); go(9); o.walks_into_the_inner_cube = s.path.join() === '0,8,9' && s.ways === t4(s.path) && T.near(Math.abs(P[9].x), IN);
        T.press(1); T.press(1); const g4 = s.path.slice(); o.gray_code_of_four_bits = s.done && s.loop && g4.length === 16 && new Set(g4).size === 16 && g4.every((v, i) => v === (i ^ i >> 1) && bits(v ^ g4[(i + 1) % 16]) === 1);
        T.press(0); o.back_to_three = s.n === 3 && s.path.length === 1 && balls.filter(b => b.visible).length === 8;
        return o;
      },
    };
  },
};
