// Pascal's triangle from paths on a grid. A path goes from the bottom left corner by steps to the right or up. Every
// path to a corner arrives from the left or from below, so the number of paths is the sum of those two corners'
// numbers. All the paths to the chosen corner are drawn one in front of the other, so the count is a stack.
import { THREE, C, css, wrapText, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, G = 4, CELL = 0.85, O = -1.7, UP = new V3(0, 1, 0);
// Every path to corner (a, b) as a word of R and U steps: first those whose last step is R, then those whose last step is U.
export function paths(a, b) { const out = [], go = (r, u, w) => { if (r === a && u === b) { out.push(w); return; } if (r < a) go(r + 1, u, w + 'R'); if (u < b) go(r, u + 1, w + 'U'); }; go(0, 0, ''); return out.sort((p, q) => p.endsWith('U') - q.endsWith('U')); }
// The number of ways to choose r things from n, by the product formula.
export const choose = (n, r) => { let v = 1; for (let i = 1; i <= r; i++) v = v * (n - r + i) / i; return Math.round(v); };
export default {
  id: 'lattice-paths', group: 'Graphs and counting', title: 'Pascal’s triangle', blurb: 'Count the paths to a corner: each is a sum of two.',
  create(k) {
    const s = { a: 3, b: 2, k: 0, list: [], fromLeft: 0, fromBelow: 0 }, at = (a, b, y = 0) => new V3(O + CELL * a, y, O + CELL * b), grid = [];
    for (let i = 0; i <= G; i++) grid.push(O, 0, O + CELL * i, -O, 0, O + CELL * i, O + CELL * i, 0, O, O + CELL * i, 0, -O);
    k.add(k.segs(grid, 0x9aa3b2, 0.4));
    const pick = k.handle(at(3, 2), C.yellow, { radius: 0.13, constrain: v => { v.x = Math.max(O, Math.min(-O, v.x)); v.z = Math.max(O, Math.min(-O, v.z)); v.y = 0; return v; }, onRelease: h => h.p.copy(at(s.a, s.b)) });
    // the number of paths to every corner, filled in by the sum rule alone
    const count = []; for (let b = 0; b <= G; b++) for (let a = 0; a <= G; a++) count[b * (G + 1) + a] = a === 0 || b === 0 ? 1 : count[b * (G + 1) + a - 1] + count[(b - 1) * (G + 1) + a];
    const labels = count.map((n, i) => { const l = k.label(String(n), '#ffffff', { size: 0.55, upright: true, px: 84 }); l.position.copy(at(i % (G + 1), Math.floor(i / (G + 1)))).add(new V3(-0.2, 0, 0.17)); return l; });
    const MAXP = choose(2 * G - 1, G), blue = k.dyn(MAXP * 2 * G * 2, C.blue), pink = k.dyn(MAXP * 2 * G * 2, C.pink), p = new V3(), q = new V3(), d = new V3();
    const tubes = []; for (let i = 0; i < 2 * G; i++) tubes.push(k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: C.yellow }))));
    let la = -1, lb = -1, lk = -1;
    function rebuild() {
      s.list = paths(s.a, s.b); s.k %= s.list.length; s.fromLeft = s.list.filter(w => w.endsWith('R')).length; s.fromBelow = s.list.filter(w => w.endsWith('U')).length;
      const gap = Math.min(0.07, 1.7 / s.list.length); let nb = 0, np = 0, nt = 0;
      s.list.forEach((w, i) => { let a = 0, b = 0; const y = -(i + 1) * gap, line = w.endsWith('R') ? blue : pink;
        for (const c of w) { p.copy(at(a, b, y)); if (c === 'R') a++; else b++; q.copy(at(a, b, y));
          if (i === s.k) { const t = tubes[nt++]; t.visible = true; t.position.copy(p); t.scale.set(1, CELL, 1); t.quaternion.setFromUnitVectors(UP, d.copy(q).sub(p).normalize()); }
          else if (line === blue) { blue.put(nb++, p); blue.put(nb++, q); } else { pink.put(np++, p); pink.put(np++, q); } } });
      blue.flush(nb); pink.flush(np); for (let i = nt; i < tubes.length; i++) tubes[i].visible = false;
      labels.forEach((l, i) => { const a = i % (G + 1), b = Math.floor(i / (G + 1)); l.material.color.setHex(a === s.a && b === s.b ? C.yellow : a === s.a - 1 && b === s.b ? C.blue : a === s.a && b === s.b - 1 ? C.pink : 0x9aa3b2); });
      k.dirty();
    }
    return {
      hint: 'Slide the yellow ball to any corner of the grid. Next path picks out one path of the stack in yellow.',
      buttons: [{ label: () => 'Next path', act: () => { s.k = (s.k + 1) % s.list.length; } }],
      s, pick, count,
      update() {
        if (pick.held) { s.a = Math.round((pick.p.x - O) / CELL); s.b = Math.round((pick.p.z - O) / CELL); } else pick.p.copy(at(s.a, s.b));
        if (s.a !== la || s.b !== lb) s.k = 0; if (s.a !== la || s.b !== lb || s.k !== lk) { rebuild(); la = s.a; lb = s.b; lk = s.k; }
      },
      draw(x) {
        const N = s.list.length, w = s.list[s.k];
        x.font = '54px ' + SERIF; x.fillStyle = css(C.yellow); x.fillText('Paths to this corner: ' + N, 44, 160);
        x.font = '34px ' + SERIF; x.fillStyle = '#e8eaee'; x.fillText(s.a + ' to the right and ' + s.b + ' up, in any order', 44, 212);
        x.fillStyle = css(C.blue); x.fillText('Last step to the right', 44, 262); x.fillText(String(s.fromLeft), 600, 262);
        x.fillStyle = css(C.pink); x.fillText('Last step up', 44, 304); x.fillText(String(s.fromBelow), 600, 304);
        x.fillStyle = css(C.yellow); x.fillText(w ? 'Path ' + (s.k + 1) + ':  ' + w.split('').join(' ') : 'The path of no steps', 44, 350);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        wrapText(x, s.a && s.b ? 'A path arrives from the corner on the left (blue) or from the corner below (pink). So the number here is the sum of those two numbers, ' + s.fromLeft + ' + ' + s.fromBelow + ' = ' + N + ', which is the rule that builds Pascal’s triangle. It is also the number of ways to choose which ' + s.b + ' of the ' + (s.a + s.b) + ' steps go up.'
          : 'Along the bottom and the left side there is only one path: straight along the edge. Every corner inside the grid is the sum of the corner on its left and the corner below it.', 44, 404, 690, 38);
      },
      reset() { s.a = 3; s.b = 2; s.k = 0; pick.p.copy(at(3, 2)); la = -1; k.dirty(); },
      test(T) {
        const o = {}, fact = n => n < 2 ? 1 : n * fact(n - 1), N = (a, b) => paths(a, b).length, each = f => { for (let a = 0; a <= G; a++) for (let b = 0; b <= G; b++) if (!f(a, b)) return false; return true; };
        T.step(); o.ten_paths_at_the_start = s.list.length === 10 && fact(5) / (fact(3) * fact(2)) === 10 && s.fromLeft === 6 && s.fromBelow === 4 && s.fromLeft === N(2, 2) && s.fromBelow === N(3, 1);
        o.listed_paths_match_the_formula = each((a, b) => N(a, b) === fact(a + b) / (fact(a) * fact(b)) && N(a, b) === choose(a + b, b) && N(a, b) === count[b * (G + 1) + a]);
        o.sum_rule_at_every_corner = each((a, b) => a === 0 || b === 0 ? N(a, b) === 1 : N(a, b) === N(a - 1, b) + N(a, b - 1));
        o.paths_are_different_and_valid = each((a, b) => { const l = paths(a, b); return new Set(l).size === l.length && l.every(w => w.length === a + b && w.split('R').length - 1 === a && w.split('U').length - 1 === b); });
        o.diagonals_double = [0, 1, 2, 3, 4].every(n => { let sum = 0; for (let a = 0; a <= n; a++) sum += N(a, n - a); return sum === 2 ** n; });
        T.press(0); T.press(0); o.next_path = s.k === 2 && s.list[2] !== s.list[0] && tubes.filter(t => t.visible).length === 5; for (let i = 0; i < 8; i++) T.press(0); o.paths_wrap_round = s.k === 0;
        T.dragTo(pick, new V3(1.62, 0.8, 1.75)); T.step(); o.far_corner_has_seventy = s.a === 4 && s.b === 4 && s.list.length === 70 && s.fromLeft === 35 && s.fromBelow === 35 && pick.p.distanceTo(at(4, 4)) < 1e-9 && tubes.every(t => t.visible);
        T.dragTo(pick, new V3(-1.7, 0, 0.85)); T.step(); o.edge_has_one_path = s.a === 0 && s.b === 3 && s.list.length === 1 && s.list[0] === 'UUU' && s.fromLeft === 0;
        T.dragTo(pick, new V3(-9, 0, -9)); T.step(); o.start_corner = s.a === 0 && s.b === 0 && s.list.length === 1 && s.list[0] === '' && tubes.every(t => !t.visible);
        return o;
      },
    };
  },
};
