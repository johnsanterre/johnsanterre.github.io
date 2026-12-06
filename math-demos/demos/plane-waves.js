// Waves in two dimensions: the surface is the sum of three plane waves. Each wave has a ball over the frequency
// plane below. The ball's direction from the centre is the way the wave runs, its distance out sets how close
// the crests are, and its height above the plane is the height of the wave.
import { THREE, C, css, fmt, SANS, SERIF } from '../kit.js';
const V3 = THREE.Vector3, PI = Math.PI, ZF = -1.5, Z0 = 1, AMP = 0.3, LIM = 1.8, NS = 44, COLS = [C.yellow, C.pink, C.blue], START = [[1, 0, 0.8], [0.3, 1.3, 0.55], [-0.9, -0.7, 0.3]];
// A ball at (x, y), at height z over the frequency plane, is the wave amp·cos(π(x·X + y·Y)): |(x, y)| / 2 crests per unit length.
export const waveOf = p => ({ fx: p.x, fy: p.y, amp: AMP * (p.z - ZF), dir: Math.atan2(p.y, p.x) * 180 / PI, spacing: 2 / Math.hypot(p.x, p.y) });
export const height = (ws, X, Y) => ws.reduce((a, w) => a + w.amp * Math.cos(PI * (w.fx * X + w.fy * Y)), 0);
export default {
  id: 'plane-waves', group: 'Fourier and signals', title: 'Waves in two dimensions', blurb: 'Build a surface from three plane waves.',
  create(k) {
    const s = { waves: [] }, v = new V3(), lo = new THREE.Color(0x173a5e), mid = new THREE.Color(0x3aa7c4), hi = new THREE.Color(0xf0e6a0);
    const inBox = u => { u.x = Math.max(-LIM, Math.min(LIM, u.x)); u.y = Math.max(-LIM, Math.min(LIM, u.y)); u.z = Math.max(ZF, Math.min(ZF + 1, u.z)); return u; };
    const hs = START.map((p, i) => k.handle(new V3(p[0], p[1], ZF + p[2]), COLS[i], { radius: 0.13, constrain: inBox }));
    // the frequency plane: rings at 0.5, 1 and 1.5 from the centre, where the crests are 4, 2 and 1.33 apart
    const plane = [-LIM, 0, ZF, LIM, 0, ZF, 0, -LIM, ZF, 0, LIM, ZF]; for (const r of [0.5, 1, 1.5]) for (let i = 0; i < 48; i++) { const a = 2 * PI * i / 48, b = 2 * PI * (i + 1) / 48; plane.push(r * Math.cos(a), r * Math.sin(a), ZF, r * Math.cos(b), r * Math.sin(b), ZF); }
    k.add(k.segs(plane, 0x9aa3b2, 0.4)); k.label('frequency plane', '#9aa3b2', { size: 0.5, wide: 3, upright: true }).position.set(0, -LIM, ZF - 0.22);
    const surf = k.liveSurface({ n: NS, half: LIM, opacity: 0.92 }), stems = hs.map((h, i) => k.dyn(4, COLS[i], 1)); let drawn = '';
    return {
      hint: 'Grab a ball below the surface. Move it round the centre, outward, and up or down.',
      s, hs,
      update() {
        const key = hs.map(h => h.p.x.toFixed(4) + h.p.y.toFixed(4) + h.p.z.toFixed(4)).join(); if (key === drawn) return; drawn = key;
        s.waves = hs.map(h => waveOf(h.p)); const top = Math.max(0.05, s.waves.reduce((a, w) => a + w.amp, 0));
        surf.set((X, Y) => Z0 + height(s.waves, X, Y), (X, Y, z, c) => { const t = 0.5 + 0.5 * (z - Z0) / top; if (t < 0.5) c.lerpColors(lo, mid, t / 0.5); else c.lerpColors(mid, hi, (t - 0.5) / 0.5); });
        hs.forEach((h, i) => { const d = stems[i]; d.put(0, v.set(0, 0, ZF)); d.put(1, v.set(h.p.x, h.p.y, ZF)); d.put(2, v); d.put(3, h.p); d.flush(); }); k.dirty();
      },
      draw(x) {
        x.font = '28px ' + SANS; x.fillStyle = '#9aa3b2'; ['Runs toward', 'Crests apart', 'Height'].forEach((t, i) => x.fillText(t, 230 + 185 * i, 140));
        s.waves.forEach((w, i) => { const y = 194 + 54 * i, flat = Math.hypot(w.fx, w.fy) < 0.05; x.font = '36px ' + SERIF; x.fillStyle = css(COLS[i]); x.fillText('Wave ' + (i + 1), 44, y);
          x.fillText(flat ? 'nowhere' : Math.round(w.dir) + '°', 230, y); x.fillText(flat ? 'no crests' : fmt(w.spacing), 415, y); x.fillText(fmt(w.amp), 600, y); });
        x.font = '28px ' + SANS; x.fillStyle = '#c3c9d3';
        ['The surface is the three waves added together.', 'Each ball is one wave. Its direction from the centre', 'of the lower plane is the way the wave runs. The', 'farther out the ball, the closer the crests. The', 'higher the ball, the taller the wave.',
          'Enough such waves can build any smooth surface:', 'that is the Fourier transform in two dimensions.'].forEach((l, i) => x.fillText(l, 44, 372 + 36 * i));
      },
      reset() { START.forEach((p, i) => hs[i].p.set(p[0], p[1], ZF + p[2])); k.dirty(); },
      test(T) {
        const o = {}, pos = surf.mesh.geometry.attributes.position.array, at = (i, j) => { const n = 3 * (j * (NS + 1) + i); return [pos[n], pos[n + 1], pos[n + 2]]; };
        const direct = (X, Y) => hs.reduce((a, h) => a + AMP * (h.p.z - ZF) * Math.cos(PI * (h.p.x * X + h.p.y * Y)), 0);
        T.step(); const [X, Y, Z] = at(31, 9); o.surface_is_the_sum = T.near(Z, Z0 + direct(X, Y), 1e-5) && Math.abs(X) > 0.1 && T.near(at(NS / 2, NS / 2)[2], Z0 + START.reduce((a, p) => a + AMP * p[2], 0), 1e-5);
        T.dragTo(hs[1], new V3(0.3, 1.3, -9)); T.dragTo(hs[2], new V3(-0.9, -0.7, -9)); T.step(); o.ball_on_the_plane_is_no_wave = s.waves[1].amp === 0 && s.waves[2].amp === 0 && T.near(hs[1].p.z, ZF) && T.near(at(31, 9)[2], Z0 + AMP * 0.8 * Math.cos(PI * at(31, 9)[0]), 1e-5);
        T.dragTo(hs[0], new V3(0.6, 0.8, ZF + 0.5)); T.step(); const L = s.waves[0].spacing, ux = 0.6, uy = 0.8, here = height(s.waves, 0.2, -0.4);   // |(0.6, 0.8)| = 1, so the crests are 2 apart
        o.crests_are_straight_lines = T.near(L, 2, 1e-9) && [0.3, -0.7, 1.1].every(d => T.near(height(s.waves, 0.2 - uy * d, -0.4 + ux * d), here, 1e-9)) && !T.near(height(s.waves, 0.2 + ux * 0.3, -0.4 + uy * 0.3), here, 0.01);
        o.repeats_after_one_spacing = T.near(height(s.waves, 0.2 + ux * L, -0.4 + uy * L), here, 1e-9) && T.near(s.waves[0].dir, Math.atan2(0.8, 0.6) * 180 / PI, 1e-9) && T.near(s.waves[0].amp, AMP * 0.5, 1e-9);
        // the distance from one crest to the next along the wave's direction, found by walking out from the centre
        let d = 0.05; const along = e => height(s.waves, ux * e, uy * e); while (d < 4 && !(along(d) > along(d - 0.001) && along(d) >= along(d + 0.001))) d += 0.001; o.spacing_found_by_walking = T.near(d, L, 2e-3);
        const before = at(31, 9)[2]; T.dragTo(hs[0], new V3(-0.6, -0.8, ZF + 0.5)); T.step(); o.opposite_ball_is_the_same_wave = T.near(at(31, 9)[2], before, 1e-6) && Math.abs(before - Z0) > 0.01;
        T.dragTo(hs[0], new V3(9, -9, 9)); T.step(); o.kept_in_the_box = T.near(hs[0].p.x, LIM) && T.near(hs[0].p.y, -LIM) && T.near(hs[0].p.z, ZF + 1) && T.near(s.waves[0].amp, AMP, 1e-9);
        return o;
      },
    };
  },
};
