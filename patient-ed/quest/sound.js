// Sound for the patient demos: one narration voice at a time, and simple cues (a heartbeat, a breath) that can sit
// at a point in the model so they grow louder as the viewer turns toward it. Every demo imports this instead of
// making its own AudioContext, so changing demos stops everything that was playing.
//
// In the scripted check (?test=1) no sound is made at all: say() and cue() only record what was asked for in
// window.__sound.log, so a demo's test can check that the right clip was asked for at the right stage.
const TEST = /[?&]test=1/.test(location.search);
let ctx = null, voice = null, voiceSrc = null, master = null;
const cues = new Set();
const log = [];
window.__sound = { log, get playing() { return voice ? voice.dataset.clip : null; } };

export function audioContext() {
  if (TEST) return null;
  if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Play one narration clip, stopping any clip already playing. url: new URL('../audio/<slug>/<id>.mp3', import.meta.url).
export function say(url) {
  const id = String(url).split('/').slice(-2).join('/');
  log.push({ kind: 'say', id, t: performance.now() });
  stopVoice();
  if (TEST) return;
  const c = audioContext();
  voice = new Audio(String(url)); voice.dataset.clip = id; voice.crossOrigin = 'anonymous';
  voiceSrc = c.createMediaElementSource(voice); voiceSrc.connect(master);
  voice.play().catch(() => {});
}
export function stopVoice() { if (voice) { voice.pause(); voice.src = ''; voice = null; } if (voiceSrc) { voiceSrc.disconnect(); voiceSrc = null; } }

// A repeating or one-off cue built by the demo. make(ctx, out) connects its nodes to `out` and returns
// { stop() }. at: an Object3D whose world position the sound comes from (null for a sound from no place).
// gain: 0 to 1, kept below the voice (the voice plays at 1; keep cues at or under 0.35).
export function cue(name, make, { at = null, gain = 0.25 } = {}) {
  log.push({ kind: 'cue', id: name, t: performance.now() });
  if (TEST) return { stop() {}, set gain(v) {} };
  const c = audioContext();
  const g = c.createGain(); g.gain.value = gain;
  let panner = null;
  if (at) { panner = c.createPanner(); panner.panningModel = 'HRTF'; panner.distanceModel = 'inverse'; panner.refDistance = 0.4; g.connect(panner); panner.connect(master); }
  else g.connect(master);
  const inner = make(c, g);
  const handle = { name, at, panner, g, stop() { try { inner.stop(); } catch (e) {} g.disconnect(); if (panner) panner.disconnect(); cues.delete(handle); }, set gain(v) { g.gain.value = v; } };
  cues.add(handle);
  return handle;
}

// Call once a frame from the demo's update() so placed cues follow the model and the viewer's head.
const _p = { x: 0, y: 0, z: 0 };
export function tick() {
  if (!ctx || TEST) return;
  const lib = window.__lib; if (!lib || !lib.camera) return;
  const cam = lib.camera, L = ctx.listener;
  cam.updateMatrixWorld();
  const e = cam.matrixWorld.elements;          // position, forward (−z) and up (+y) of the head in the world
  setL(L, e[12], e[13], e[14], -e[8], -e[9], -e[10], e[4], e[5], e[6]);
  for (const h of cues) if (h.panner && h.at) {
    h.at.updateMatrixWorld(); const m = h.at.matrixWorld.elements; _p.x = m[12]; _p.y = m[13]; _p.z = m[14];
    if (h.panner.positionX) { h.panner.positionX.value = _p.x; h.panner.positionY.value = _p.y; h.panner.positionZ.value = _p.z; }
    else h.panner.setPosition(_p.x, _p.y, _p.z);
  }
}
function setL(L, x, y, z, fx, fy, fz, ux, uy, uz) {
  if (L.positionX) { L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz; L.upX.value = ux; L.upY.value = uy; L.upZ.value = uz; }
  else { L.setPosition(x, y, z); L.setOrientation(fx, fy, fz, ux, uy, uz); }
}

export function stopAll() { stopVoice(); for (const h of [...cues]) h.stop(); }
// Leaving a demo (the address after # changes) silences it.
window.addEventListener('hashchange', stopAll);
window.addEventListener('popstate', stopAll);
window.__sound.stopAll = stopAll;   // the kit's go() calls this, because pushState fires no hashchange

// Two cues most demos can use. Each returns a maker for cue().
// A heartbeat: two soft low thumps per beat. interval is the seconds between beats, or a function read at each
// beat, so an irregular rhythm is a function that returns a different interval each time.
export function heartbeat(interval) {
  return (c, out) => {
    let alive = true, next = c.currentTime + 0.1;
    const thump = (t, f, v) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2); };
    const timer = setInterval(() => { if (!alive) return; while (next < c.currentTime + 0.3) { thump(next, 55, 1); thump(next + 0.13, 48, 0.7); next += Math.max(0.25, typeof interval === 'function' ? interval() : interval); } }, 50);
    return { stop() { alive = false; clearInterval(timer); } };
  };
}
// A breath: filtered noise that swells in and out. seconds: one full breath; outShare: the out-breath's share of it (0.5 is even).
export function breath(seconds = 4, outShare = 0.5) {
  return (c, out) => {
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = n; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.7;
    const g = c.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(out); src.start();
    let alive = true, next = c.currentTime + 0.1;
    const timer = setInterval(() => { if (!alive) return; while (next < c.currentTime + 0.5) {
      const tin = seconds * (1 - outShare), tout = seconds * outShare;
      g.gain.setValueAtTime(0, next); g.gain.linearRampToValueAtTime(0.6, next + tin * 0.8); g.gain.linearRampToValueAtTime(0.05, next + tin);
      g.gain.linearRampToValueAtTime(0.45, next + tin + tout * 0.2); g.gain.linearRampToValueAtTime(0, next + seconds); next += seconds; } }, 100);
    return { stop() { alive = false; clearInterval(timer); src.stop(); } };
  };
}
