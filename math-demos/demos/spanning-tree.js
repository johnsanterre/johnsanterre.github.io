// Minimum spanning tree: the shortest set of links that joins every node. Kruskal's method takes the links from the
// shortest up and keeps each one unless its two ends are already joined, because then it would only close a loop.
// Any two nodes may be linked, and a link's length is its length in space. Move a node and the tree rebuilds.
import { THREE, C, css, fmt, clampBox, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, NAMES = 'ABCDEFG', UP = new V3(0, 1, 0);
const START = [[-1.6, -0.6, 0.1], [-1.2, 0.8, 1.4], [-0.5, -0.9, -0.8], [-0.1, 0.9, 0.5], [0.7, -0.9, 1.5], [1.7, 0.2, -0.4], [1.0, 0.7, 0.4]];
// Kruskal: every pair as a link, sorted by length, each with its verdict. doneAt is how many had to be looked at.
export function kruskal(P) {
  const n = P.length, root = P.map((_, i) => i), find = i => root[i] === i ? i : (root[i] = find(root[i])), list = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) list.push({ i, j, w: P[i].distanceTo(P[j]), kept: false });
  list.sort((a, b) => a.w - b.w); let total = 0, kept = 0, doneAt = 0;
  list.forEach((e, q) => { const a = find(e.i), b = find(e.j); if (a !== b) { root[a] = b; e.kept = true; total += e.w; if (++kept === n - 1) doneAt = q + 1; } });
  return { list, total, doneAt };
}
export default {
  id: 'spanning-tree', group: 'Graphs and counting', title: 'Minimum spanning tree', blurb: 'The shortest set of links that joins every node.',
  create(k) {
    k.refGrid(2);
    const n = START.length, M = n * (n - 1) / 2, s = { m: Infinity, r: null, total: 0, kept: 0, down: 0 };
    const hs = START.map(p => k.handle(new V3(...p), C.blue, { radius: 0.15, constrain: v => clampBox(v, 1.9) })), P = hs.map(h => h.p);
    const cores = hs.map(() => k.ball(C.blue, 0.09)), labels = hs.map((h, i) => k.label(NAMES[i], '#e8eaee', { size: 0.62, upright: true }));
    const faint = k.dyn(2 * M, C.grey, 0.3), red = k.dyn(2 * M, C.red, 0.85), next = k.dyn(2, C.white), d = new V3();
    const tubes = []; for (let i = 0; i < n - 1; i++) tubes.push(k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: C.yellow }))));
    const name = e => NAMES[e.i] + '–' + NAMES[e.j] + ' (' + fmt(e.w) + ')';
    return {
      hint: 'Grab any blue node and move it. Step by step shows the links being taken from the shortest up.',
      buttons: [{ label: () => s.m >= s.r.doneAt ? 'Step by step' : 'Next link', act: () => { s.m = s.m >= s.r.doneAt ? 0 : s.m + 1; } }, { label: () => 'Finish', act: () => { s.m = Infinity; } }],
      s, hs,
      update() {
        const r = s.r = kruskal(P), live = s.m >= r.doneAt; let nf = 0, nr = 0, nt = 0; s.total = 0; s.kept = 0; s.down = 0;
        r.list.forEach((e, q) => {
          const seen = q < Math.min(s.m, r.doneAt);
          if (seen && e.kept) { const t = tubes[nt++]; d.copy(P[e.j]).sub(P[e.i]); t.visible = true; t.position.copy(P[e.i]); t.scale.set(1, e.w, 1); t.quaternion.setFromUnitVectors(UP, d.divideScalar(e.w || 1)); s.total += e.w; s.kept++; }
          else if (!live && q === s.m) { next.put(0, P[e.i]); next.put(1, P[e.j]); }                     // white: the shortest link not yet looked at
          else if (seen && !live) { red.put(nr++, P[e.i]); red.put(nr++, P[e.j]); s.down++; }            // red: looked at and turned down
          else { if (seen) s.down++; faint.put(nf++, P[e.i]); faint.put(nf++, P[e.j]); }
        });
        for (let i = nt; i < tubes.length; i++) tubes[i].visible = false; faint.flush(nf); red.flush(nr); next.flush(live ? 0 : 2);
        hs.forEach((h, i) => { cores[i].position.copy(h.p); labels[i].position.set(h.p.x, h.p.y, h.p.z + 0.3); }); k.dirty();
      },
      draw(x) {
        const r = s.r, live = s.m >= r.doneAt, row = (label, text, y, col = '#e8eaee') => { x.font = '38px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 500, y); };
        row('Length of the tree', fmt(s.total), 150, css(C.yellow)); row('Links kept', s.kept + ' of ' + (n - 1), 204, css(C.yellow)); row('Links turned down', String(s.down), 258, css(C.red));
        x.font = '30px ' + SANS;
        if (!live) { const last = r.list[s.m - 1], e = r.list[s.m];
          if (last) { x.fillStyle = css(last.kept ? C.yellow : C.red); x.fillText(name(last) + (last.kept ? ' was kept.' : ' was turned down: it closes a loop.'), 44, 318); }
          x.fillStyle = '#e8eaee'; x.fillText('Shortest link not yet looked at: ' + name(e), 44, 360); }
        else { x.fillStyle = css(C.green); x.fillText('Every node is joined, so the tree is finished.', 44, 318); }
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, 'Take the links from the shortest up. Keep a link unless its two ends are already joined, because then it would only close a loop whose other links are all shorter. There are ' + (n ** (n - 2)).toLocaleString('en-US') + ' trees that join these ' + n + ' nodes, and none is shorter than this one.', 44, 424, 690, 38);
      },
      reset() { START.forEach((p, i) => hs[i].p.set(...p)); s.m = Infinity; k.dirty(); },
      test(T) {
        const o = {}, len = (i, j) => P[i].distanceTo(P[j]), keptLinks = () => s.r.list.filter((e, q) => e.kept && q < Math.min(s.m, s.r.doneAt));
        // every spanning tree, one for each list of n - 2 node numbers (a Prüfer code), and the shortest of them
        const everyTree = () => { let best = Infinity; const seen = new Set(), seq = new Array(n - 2).fill(0);
          for (let c = 0; c < n ** (n - 2); c++) { let v = c; for (let i = 0; i < n - 2; i++) { seq[i] = v % n; v = (v - seq[i]) / n; } const deg = new Array(n).fill(1), ed = []; for (const q of seq) deg[q]++;
            let sum = 0; for (const q of seq) { const leaf = deg.indexOf(1); ed.push(Math.min(leaf, q) * n + Math.max(leaf, q)); sum += len(leaf, q); deg[leaf]--; deg[q]--; } const a = deg.indexOf(1), b = deg.lastIndexOf(1); ed.push(a * n + b); sum += len(a, b);
            seen.add(ed.sort((p, q) => p - q).join()); best = Math.min(best, sum); } return { best, count: seen.size }; };
        // Prim's method: grow one tree from node 0 by its shortest link to a new node
        const prim = () => { const inT = [0]; let sum = 0; while (inT.length < n) { let b = null; for (const i of inT) for (let j = 0; j < n; j++) if (!inT.includes(j) && (!b || len(i, j) < b[0])) b = [len(i, j), j]; sum += b[0]; inT.push(b[1]); } return sum; };
        const reach = links => { const got = new Set([0]); for (let pass = 0; pass < n; pass++) for (const e of links) { if (got.has(e.i)) got.add(e.j); if (got.has(e.j)) got.add(e.i); } return got.size; };
        // the tree route between two nodes, for the loop rule: a turned-down link is at least as long as every link of the loop it would close
        const route = (a, b, links, from = -1) => { if (a === b) return []; for (const e of links) { const v = e.i === a ? e.j : e.j === a ? e.i : -1; if (v < 0 || v === from) continue; const rest = route(v, b, links, a); if (rest) return [e.w].concat(rest); } return null; };
        T.step(); let all = everyTree(); o.shortest_of_every_tree = all.count === n ** (n - 2) && T.near(s.total, all.best, 1e-9) && T.near(s.total, prim(), 1e-9);
        o.joins_every_node_with_six_links = s.kept === n - 1 && reach(keptLinks()) === n && tubes.every(t => t.visible);
        T.dragTo(hs[2], new V3(1.7, 1.7, 1.7)); T.dragTo(hs[5], new V3(-0.4, 0.1, 0.3)); T.dragTo(hs[0], new V3(9, -9, 0)); T.step(); all = everyTree();
        o.rebuilds_when_nodes_move = T.near(s.total, all.best, 1e-9) && T.near(s.total, prim(), 1e-9) && T.near(hs[0].p.x, 1.9) && T.near(hs[0].p.y, -1.9);
        o.turned_down_links_close_loops = s.r.list.filter(e => !e.kept).every(e => route(e.i, e.j, keptLinks()).every(w => w <= e.w + 1e-12));
        T.press(0); o.step_mode_starts_empty = s.m === 0 && s.kept === 0 && s.total === 0 && tubes.every(t => !t.visible);
        let ok = true, lastW = 0; while (s.m < s.r.doneAt) { const e = s.r.list[s.m], joined = route(e.i, e.j, keptLinks()) !== null; if (e.w < lastW || e.kept === joined) ok = false; lastW = e.w; T.press(0); }
        o.each_step_takes_the_shortest_left = ok && T.near(s.r.list[0].w, Math.min(...P.flatMap((p, i) => P.slice(i + 1).map(q => p.distanceTo(q)))), 1e-12) && s.r.list[0].kept;
        o.steps_end_at_the_same_tree = s.kept === n - 1 && T.near(s.total, all.best, 1e-9) && s.kept + s.down === s.r.doneAt;
        T.press(0); T.press(0); T.press(1); o.finish = s.m === Infinity && s.kept === n - 1 && T.near(s.total, all.best, 1e-9);
        return o;
      },
    };
  },
};
