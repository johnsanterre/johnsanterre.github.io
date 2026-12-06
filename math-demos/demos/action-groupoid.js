// The action groupoid of a group of turns acting on the four corners of a square plate. Its objects are the
// corners, and every turn g in the group gives one arrow from each corner x to the corner g·x. The arrows from x
// back to x are the turns that fix x, and the corners that x has an arrow to are the ones it can reach.
import { THREE, C, css, clampBox, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, S = 0.95, H = Math.PI / 2, SEG = 16, FRONT = new V3(0, -0.3, 0);
export const CORNER = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(c => new V3(c[0] * S, 0, c[1] * S));
const turn = (x, y, z, a) => new Q().setFromAxisAngle(new V3(x, y, z).normalize(), a);
export const EL = [
  { name: 'e', words: 'leave it', q: new Q() }, { name: 'r', words: 'quarter turn', q: turn(0, 1, 0, H) }, { name: 'r²', words: 'half turn', q: turn(0, 1, 0, 2 * H) }, { name: 'r³', words: 'three-quarter turn', q: turn(0, 1, 0, 3 * H) },
  { name: 'a', words: 'flip about the 1–3 diagonal', q: turn(1, 0, 1, 2 * H) }, { name: 'b', words: 'flip about the 2–4 diagonal', q: turn(-1, 0, 1, 2 * H) }, { name: 'c', words: 'flip about the level axis', q: turn(1, 0, 0, 2 * H) }, { name: 'd', words: 'flip about the upright axis', q: turn(0, 0, 1, 2 * H) }];
// Each turn as a reshuffle of the corners, read off its rotation: the corner at place i goes to place perm[i].
for (const e of EL) e.perm = CORNER.map(c => { const p = c.clone().applyQuaternion(e.q); return CORNER.findIndex(d => d.distanceTo(p) < 1e-6); });
export const act = (g, x) => EL[g].perm[x];
export const mul = (h, g) => { const perm = EL[g].perm.map(i => EL[h].perm[i]); return EL.findIndex(e => e.perm.every((v, i) => v === perm[i])); };   // g first, then h
export const GROUPS = [{ btn: 'All 8 turns', words: 'all eight turns of the plate', el: [0, 1, 2, 3, 4, 5, 6, 7] }, { btn: 'Spins only', words: 'the four spins about the centre', el: [0, 1, 2, 3] },
  { btn: 'Two flips', words: 'the half turn and the two diagonal flips', el: [0, 2, 4, 5] }, { btn: 'One flip', words: 'one diagonal flip, with leaving it alone', el: [0, 4] }];
export const fixers = (G, x) => G.el.filter(g => act(g, x) === x), reach = (G, x) => [...new Set(G.el.map(g => act(g, x)))].sort();
export default {
  id: 'action-groupoid', group: 'Groupoids', title: 'Action groupoid', blurb: 'A group of turns becomes arrows between corners.',
  create(k) {
    const s = { grp: 0, x: 1, g: 1, gx: 0, fix: [], reach: [] }, v = new V3(), u = new V3(), w = new V3(), n = new V3(); let seen = -1;
    const plate = new THREE.Group(), face = c => new THREE.MeshLambertMaterial({ color: c }); k.add(plate);
    plate.add(new THREE.Mesh(new THREE.BoxGeometry(2 * S, 0.08, 2 * S), [face(C.grey), face(C.grey), face(0x4a5261), face(C.teal), face(C.grey), face(C.grey)]));
    [C.red, C.white, 0xff9f43, 0xb38cff].forEach((c, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: c })); b.position.copy(CORNER[i]); plate.add(b); k.label(String(i + 1), '#e8eaee', { size: 0.75, upright: true }).position.copy(CORNER[i]).multiplyScalar(1.42); });
    const rail = k.rail(new V3(-1.7, -1.0, -1.85), new V3(1.7, -1.0, -1.85)), ticks = EL.map(e => k.label(e.name, '#9aa3b2', { size: 0.5, px: 72 }));
    const stopAt = j => rail.at(cur().el.length > 1 ? j / (cur().el.length - 1) : 0.5), cur = () => GROUPS[s.grp], nearest = p => CORNER.reduce((b, c, i) => (c.distanceTo(p) < CORNER[b].distanceTo(p) ? i : b), 0);
    const hx = k.handle(new V3(), C.yellow, { radius: 0.16, constrain: p => clampBox(p, 2), onRelease: h => h.p.copy(CORNER[nearest(h.p)]).add(FRONT) });
    const hg = k.handle(new V3(), C.pink, { constrain: rail.constrain, onRelease: h => h.p.copy(stopAt(Math.round(rail.t(h.p) * (cur().el.length - 1)))) });
    const others = k.dyn(8 * SEG * 2, C.blue, 0.9), loops = k.dyn(8 * SEG * 2, C.green, 1), chosen = k.arrow(C.pink, { shaft: 0.035, head: 0.26, headR: 0.1 });
    const ring = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 32).rotateX(H), new THREE.MeshBasicMaterial({ color: C.pink })));
    const load = (grp, x = s.x) => { s.grp = grp; hx.p.copy(CORNER[x]).add(FRONT); hg.p.copy(stopAt(1)); ticks.forEach((t, i) => { const j = cur().el.indexOf(i); t.visible = j >= 0; if (j >= 0) t.position.copy(stopAt(j)).add(v.set(0, 0, -0.28)); }); k.dirty(); };
    load(0, 1);
    return {
      hint: 'Put the yellow ball on a corner to choose x. Slide the pink ball to choose a turn g, and the plate makes it.',
      buttons: [{ label: () => GROUPS[(s.grp + 1) % GROUPS.length].btn, act: () => load((s.grp + 1) % GROUPS.length) }],
      s, hx, hg, rail, plate, ring, stopAt,
      update(dt) {
        const G = cur(), x = nearest(hx.p), g = G.el[Math.round(rail.t(hg.p) * (G.el.length - 1))], key = s.grp * 64 + x * 8 + g; plate.quaternion.rotateTowards(EL[g].q, dt * 8);
        if (key === seen) return; seen = key; s.x = x; s.g = g; s.gx = act(g, x); s.fix = fixers(G, x); s.reach = reach(G, x); k.dirty();
        // one thin arc for every turn in the group: blue to another corner, green back to x itself
        let no = 0, nl = 0; const A = CORNER[x];
        G.el.forEach((h, j) => { const B = CORNER[act(h, x)];
          if (B !== A) { const lift = 0.35 + 0.9 * (j + 1) / G.el.length; for (let i = 0; i <= SEG; i++) { const t = i / SEG; v.lerpVectors(A, B, t); v.y -= lift * 4 * t * (1 - t); if (i) { others.put(no++, w); others.put(no++, v); } w.copy(v); } }
          else { const r = 0.3 + 0.12 * s.fix.indexOf(h); u.copy(A).normalize(); n.copy(u).setY(1).normalize(); u.setY(-1).normalize(); for (let i = 0; i <= SEG * 2; i++) { const f = Math.PI * i / SEG; v.copy(A).addScaledVector(u, r * (1 - Math.cos(f))).addScaledVector(n, r * Math.sin(f)); if (i) { loops.put(nl++, w); loops.put(nl++, v); } w.copy(v); } } });
        others.flush(no); loops.flush(nl);
        const loop = s.gx === x; ring.visible = loop; ring.position.copy(A).multiplyScalar(1.15).add(v.set(0, -0.12, 0)); chosen.visible = !loop;
        u.copy(CORNER[s.gx]).sub(A).normalize(); chosen.set(v.copy(A).addScaledVector(u, 0.2).setY(-0.14), w.copy(CORNER[s.gx]).addScaledVector(u, -0.2).setY(-0.14));
      },
      draw(x) {
        const G = cur(), g = EL[s.g], row = (label, text, y, col) => { x.font = '36px ' + SERIF; x.fillStyle = col; x.fillText(label, 44, y); x.fillText(text, 470, y); };
        x.font = '36px ' + SERIF; x.fillStyle = css(C.pink); x.fillText('g  =  ' + g.name + ',  ' + g.words, 44, 148);
        x.fillStyle = css(C.yellow); x.fillText('x  =  corner ' + (s.x + 1), 44, 200); x.fillStyle = css(C.pink); x.fillText('g·x  =  corner ' + (s.gx + 1), 400, 200);
        row('Arrows out of x', G.el.length + ' (one per turn)', 264, '#e8eaee'); row('Arrows from x back to x', s.fix.map(h => EL[h].name).join(', '), 314, css(C.green)); row('Corners x reaches', s.reach.map(c => c + 1).join(', '), 364, css(C.blue));
        x.font = '32px ' + SANS; x.fillStyle = '#e8eaee'; x.fillText(s.reach.length + ' reached  ×  ' + s.fix.length + ' back to x  =  ' + G.el.length + ' turns in the group', 44, 420);
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['Group: ' + G.words + '.', 'The objects are the 4 corners. Each turn g gives an', 'arrow from every corner x to g·x: ' + 4 * G.el.length + ' arrows in all.', 'The arrows from x back to x are the turns that fix x.', 'They always form a group: the vertex group at x.'].forEach((l, i) => x.fillText(l, 44, 468 + 36 * i));
      },
      reset() { load(0, 1); },
      test(T) {
        const o = {}, moved = (g, x) => CORNER[x].clone().applyQuaternion(EL[g].q); T.step();
        o.starts_with_a_quarter_turn = s.grp === 0 && s.x === 1 && s.g === 1 && s.gx === act(1, 1) && moved(1, 1).distanceTo(CORNER[s.gx]) < 1e-9 && s.fix.length === 2 && s.reach.length === 4;
        // the rule of an action, checked on the rotations themselves: turning by g and then by h moves a corner where the single turn hg moves it
        let action = true; for (let g = 0; g < 8; g++) for (let h = 0; h < 8; h++) for (let x = 0; x < 4; x++) if (mul(h, g) < 0 || moved(g, x).applyQuaternion(EL[h].q).distanceTo(CORNER[act(mul(h, g), x)]) > 1e-9) action = false;
        o.is_an_action = action && [0, 1, 2, 3].every(x => act(0, x) === x);
        let groups = true, axioms = true, counts = true;
        for (const G of GROUPS) { const E = G.el, arrows = []; for (const g of E) for (let x = 0; x < 4; x++) arrows.push([g, x]);
          for (const g of E) { if (!E.some(h => mul(h, g) === 0)) groups = false; for (const h of E) if (!E.includes(mul(h, g))) groups = false; }
          // an arrow (g, x) runs from x to g·x; (h, y) follows (g, x) only when y is g·x, and the composite is (hg, x)
          const comp = (b, a) => (b[1] === act(a[0], a[1]) ? [mul(b[0], a[0]), a[1]] : null), tgt = a => act(a[0], a[1]), eq = (a, b) => a[0] === b[0] && a[1] === b[1];
          for (const a of arrows) { const back = arrows.find(b => comp(b, a) && eq(comp(b, a), [0, a[1]])); if (!back || !eq(comp(a, back), [0, tgt(a)]) || !eq(comp(a, [0, a[1]]), a) || !eq(comp([0, tgt(a)], a), a)) axioms = false;
            for (const b of arrows) { const ba = comp(b, a); if (ba && tgt(ba) !== tgt(b)) axioms = false; if (ba) for (const c of arrows) if (comp(c, b) && !eq(comp(c, ba), comp(comp(c, b), a))) axioms = false; } }
          // the turns that fix a corner, found from the rotations, and the corners in reach, found by spreading out one step at a time
          let fixedTotal = 0; const pieces = new Set();
          for (let x = 0; x < 4; x++) { const fx = E.filter(g => moved(g, x).distanceTo(CORNER[x]) < 1e-9), seen = [x]; for (let i = 0; i < seen.length; i++) for (const g of E) { const y = CORNER.findIndex(c => c.distanceTo(moved(g, seen[i])) < 1e-9); if (!seen.includes(y)) seen.push(y); }
            fixedTotal += fx.length; pieces.add(seen.sort().join()); if (fx.join() !== fixers(G, x).join() || seen.join() !== reach(G, x).join() || seen.length * fx.length !== E.length) counts = false; }
          if (fixedTotal !== E.length * pieces.size || arrows.length !== 4 * E.length) counts = false; }
        o.each_choice_is_a_group = groups; o.groupoid_axioms_hold = axioms; o.loops_and_reach_match_the_rotations = counts;
        T.dragTo(hx, CORNER[3].clone().add(new V3(0.2, -0.4, 0.15))); T.dragTo(hg, rail.at(5 / 7).add(new V3(0.03, 0.4, 0.3))); T.step(30);
        o.a_flip_that_fixes_x = s.x === 3 && s.g === 5 && s.gx === 3 && ring.visible && hx.p.distanceTo(CORNER[3].clone().add(FRONT)) < 1e-9 && hg.p.distanceTo(rail.at(5 / 7)) < 1e-9 && plate.quaternion.angleTo(EL[5].q) < 1e-6;
        T.press(0); T.step(); o.spins_fix_nothing = s.grp === 1 && s.g === 1 && s.fix.join() === '0' && s.reach.length === 4 && !ring.visible;
        T.press(0); T.step(); const klein = s.fix.map(g => EL[g].name).join() === 'e,b' && s.reach.join() === '1,3'; T.press(0); T.step(); const one = s.fix.join() === '0' && s.reach.join() === '1,3';
        T.dragTo(hx, CORNER[0]); T.step(); o.smaller_groups = klein && one && s.x === 0 && s.fix.join() === '0,4' && s.reach.join() === '0' && s.grp === 3;
        return o;
      },
    };
  },
};
