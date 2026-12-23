'use strict';

/**
 * Generative background music: a breathy bamboo-flute (dizi-like) voice
 * improvising pentatonic phrases over a soft drone, synthesised with Web Audio.
 */
const Music = (() => {
  const PREF_KEY = 'mahjong-music-v1';
  const BEAT = 60 / 63;            // slow, calm tempo
  const LOOKAHEAD = 0.6;           // seconds scheduled in advance
  const SCALE = [0, 2, 4, 7, 9];   // major pentatonic (gong mode)
  const ROOT = 62;                 // D4; degree 5 = D5
  const LOW = 3, HIGH = 12;        // flute range in scale degrees (A4 … F#6)

  let enabled = readPref();
  let ctx = null, master = null, out = null, noiseBuf = null;
  let timer = 0, nextTime = 0, queue = [], lastPhrase = null;
  let waitingForGesture = false;

  function readPref() {
    try { return localStorage.getItem(PREF_KEY) !== 'off'; } catch { return true; }
  }
  function writePref() {
    try { localStorage.setItem(PREF_KEY, enabled ? 'on' : 'off'); } catch { /* ignore */ }
  }

  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const degFreq = d => {
    const o = Math.floor(d / 5), i = ((d % 5) + 5) % 5;
    return 440 * Math.pow(2, (ROOT + 12 * o + SCALE[i] - 69) / 12);
  };

  /* ---------- Audio graph ---------- */

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Synthetic hall reverb from decaying noise.
    const len = Math.floor(ctx.sampleRate * 3);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    const reverb = ctx.createConvolver();
    reverb.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    out = ctx.createGain();
    out.connect(master);
    out.connect(reverb);
    reverb.connect(wet);
    wet.connect(master);

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const n = noiseBuf.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  }

  /** One flute note with breath noise, vibrato and optional ornaments. */
  function flute(f, t, dur, { grace = false, slide = false } = {}) {
    const peak = 0.32;
    const att = 0.07;
    const sustainEnd = Math.max(t + att + 0.05, t + dur * 0.92);
    const end = sustainEnd + 0.2;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + att);
    env.gain.linearRampToValueAtTime(peak * 0.72, Math.min(t + att + 0.25, sustainEnd));
    env.gain.linearRampToValueAtTime(peak * 0.62, sustainEnd);
    env.gain.linearRampToValueAtTime(0, end);

    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 3800;
    tone.connect(env);
    env.connect(out);

    const partials = [[1, 'sine', 1], [1, 'triangle', 0.14], [2, 'sine', 0.07], [3, 'sine', 0.025]];
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.3;
    const vibDepth = ctx.createGain();
    vibDepth.gain.setValueAtTime(0, t);
    vibDepth.gain.linearRampToValueAtTime(0, t + 0.25);
    vibDepth.gain.linearRampToValueAtTime(f * 0.008, t + Math.min(0.7, dur));
    vib.connect(vibDepth);

    const oscs = partials.map(([mult, type, gain]) => {
      const o = ctx.createOscillator();
      o.type = type;
      const fr = o.frequency;
      if (grace) {                       // quick upper-neighbour flick
        fr.setValueAtTime(f * mult * 1.122, t);
        fr.setValueAtTime(f * mult, t + 0.07);
      } else if (slide) {                // scoop up into the note
        fr.setValueAtTime(f * mult * 0.94, t);
        fr.exponentialRampToValueAtTime(f * mult, t + 0.14);
      } else {
        fr.setValueAtTime(f * mult, t);
      }
      if (mult === 1) vibDepth.connect(fr);
      const g = ctx.createGain();
      g.gain.value = gain;
      o.connect(g);
      g.connect(tone);
      return o;
    });

    // Breath: band-passed noise, strongest at the attack ("chiff").
    const breath = ctx.createBufferSource();
    breath.buffer = noiseBuf;
    breath.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 1.6;
    bp.Q.value = 0.9;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0, t);
    bg.gain.linearRampToValueAtTime(0.22, t + 0.03);
    bg.gain.linearRampToValueAtTime(0.05, t + 0.15);
    bg.gain.linearRampToValueAtTime(0, end);
    breath.connect(bp);
    bp.connect(bg);
    bg.connect(out);

    for (const node of [...oscs, vib, breath]) {
      node.start(t);
      node.stop(end + 0.05);
    }
  }

  /** Soft sustained fifth (D3 + A3) under a phrase. */
  function drone(t, dur) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.05, t + 1.5);
    env.gain.setValueAtTime(0.05, Math.max(t + 1.5, t + dur - 1));
    env.gain.linearRampToValueAtTime(0, t + dur + 1.5);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    lp.connect(env);
    env.connect(out);
    for (const [midi, detune] of [[50, -4], [50, 4], [57, 0]]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
      o.detune.value = detune;
      o.connect(lp);
      o.start(t);
      o.stop(t + dur + 1.6);
    }
  }

  /* ---------- Melody ---------- */

  function newPhrase() {
    const notes = [];
    let deg = pick([5, 7, 8, 10]);
    let beats = 0;
    const length = pick([6, 8, 8]);
    while (beats < length - 2) {
      let dur = pick([0.5, 0.5, 1, 1, 1, 1.5, 2]);
      if (dur === 1.5 && beats + 2 <= length - 2) {
        notes.push({ deg, dur: 1.5, slide: Math.random() < 0.3 });
        deg = clamp(deg + pick([-1, 1]), LOW, HIGH);
        dur = 0.5;
      }
      notes.push({ deg, dur, grace: dur >= 1 && Math.random() < 0.22, slide: Math.random() < 0.1 });
      beats += dur;
      deg = clamp(deg + pick([-2, -1, -1, -1, 1, 1, 1, 2, 0, 3, -3]), LOW, HIGH);
    }
    // Cadence: step towards a stable degree and hold it.
    const goal = pick([5, 5, 8, 10]);
    if (Math.abs(deg - goal) > 1) notes.push({ deg: goal + (deg > goal ? 1 : -1), dur: 1 });
    notes.push({ deg: goal, dur: Math.max(2, length - beats + 1), slide: Math.random() < 0.4 });
    return notes;
  }

  /** Mostly new phrases, sometimes an echo of the previous one with a new ending. */
  function nextPhrase() {
    let phrase;
    if (lastPhrase && Math.random() < 0.35) {
      phrase = lastPhrase.slice(0, -2).map(n => ({ ...n }));
      const fresh = newPhrase();
      phrase.push(...fresh.slice(-2));
    } else {
      phrase = newPhrase();
    }
    lastPhrase = phrase;
    const total = phrase.reduce((s, n) => s + n.dur, 0) * BEAT;
    const rest = { rest: true, dur: pick([1, 2, 2, 3]) };
    return [{ droneFor: total }, ...phrase, rest];
  }

  function tick() {
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      if (!queue.length) queue = nextPhrase();
      const n = queue.shift();
      if (n.droneFor) { drone(nextTime, n.droneFor); continue; }
      const dur = n.dur * BEAT;
      if (!n.rest) flute(degFreq(n.deg), nextTime, dur, n);
      nextTime += dur;
    }
  }

  /* ---------- Control ---------- */

  function start() {
    if (!enabled) return;
    if (!ctx) init();
    ctx.resume();
    if (!timer) {
      queue = [];
      nextTime = ctx.currentTime + 0.3;
      timer = setInterval(tick, 150);
      tick();
    }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);
  }

  function stop() {
    if (!ctx) return;
    clearInterval(timer);
    timer = 0;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.6);
    setTimeout(() => { if (!timer) ctx.suspend(); }, 700);
  }

  // Browsers only allow audio after a user gesture.
  function armGesture() {
    if (waitingForGesture) return;
    waitingForGesture = true;
    const go = () => {
      waitingForGesture = false;
      window.removeEventListener('pointerdown', go, true);
      window.removeEventListener('keydown', go, true);
      if (enabled && !document.hidden) start();
    };
    window.addEventListener('pointerdown', go, true);
    window.addEventListener('keydown', go, true);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (enabled && ctx) start();
  });

  if (enabled) armGesture();

  return {
    get enabled() { return enabled; },
    setEnabled(on) {
      enabled = on;
      writePref();
      if (on) start(); else stop();
    },
  };
})();
