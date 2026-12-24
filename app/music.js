'use strict';

/**
 * Generative background music: a breathy bamboo-flute (dizi-like) voice
 * improvising pentatonic phrases over a soft drone, synthesised with Web Audio.
 */
const Music = (() => {
  const PREF_KEY = 'mahjong-music-v1';
  const VOLUME_KEY = 'mahjong-music-volume-v1';
  const MAX_GAIN = 0.6;            // music level at 100 % volume
  const BEAT = 60 / 63;            // slow, calm tempo
  const LOOKAHEAD = 0.6;           // seconds scheduled in advance
  const SCALE = [0, 2, 4, 7, 9];   // major pentatonic (gong mode)
  const ROOT = 62;                 // D4; degree 5 = D5
  const LOW = 3, HIGH = 12;        // flute range in scale degrees (A4 … F#6)

  let enabled = readPref();
  let volume = readVolume();       // 0 … 1
  let ctx = null, master = null, out = null, sfx = null, noiseBuf = null;
  let timer = 0, nextTime = 0, queue = [], lastPhrase = null;
  let waitingForGesture = false;

  function readPref() {
    try { return localStorage.getItem(PREF_KEY) !== 'off'; } catch { return true; }
  }
  function writePref() {
    try { localStorage.setItem(PREF_KEY, enabled ? 'on' : 'off'); } catch { /* ignore */ }
  }
  function readVolume() {
    try {
      const v = parseFloat(localStorage.getItem(VOLUME_KEY));
      return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.8;
    } catch { return 0.8; }
  }
  const musicGain = () => MAX_GAIN * volume;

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
    ctx.onstatechange = () => {
      if (ctx.state === 'running') disarmGesture();
      // Blocked autoplay or an iOS interruption: resume on the next tap.
      else if (enabled && timer && !document.hidden) armGesture();
    };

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

    // Sound effects bypass the music fades; a little goes to the reverb.
    sfx = ctx.createGain();
    sfx.gain.value = 0.7;
    sfx.connect(ctx.destination);
    const sfxSend = ctx.createGain();
    sfxSend.gain.value = 0.25;
    sfx.connect(sfxSend);
    sfxSend.connect(reverb);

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

  /* ---------- Sound effects ---------- */

  /** Band-passed noise burst with a fast decay. */
  function noiseHit(t, { freq, q, peak, attack, decay, sweepTo }) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = q;
    bp.frequency.setValueAtTime(freq, t);
    if (sweepTo) bp.frequency.exponentialRampToValueAtTime(sweepTo, t + attack + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfx);
    src.start(t, Math.random() * 1.5);
    src.stop(t + attack + decay + 0.02);
  }

  /** Short woody "clack" of two stones knocking together. */
  function clack(t, pitch, level) {
    noiseHit(t, { freq: 2600 * pitch, q: 6, peak: 0.5 * level, attack: 0.002, decay: 0.035 });
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(1150 * pitch, t);
    body.frequency.exponentialRampToValueAtTime(900 * pitch, t + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16 * level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    body.connect(g);
    g.connect(sfx);
    body.start(t);
    body.stop(t + 0.07);
  }

  /** Two stones sliding across the table and clicking together. */
  function stonesMatched() {
    const t = ctx.currentTime + 0.01;
    const pitch = 0.92 + Math.random() * 0.16;
    const slide = 0.09 + Math.random() * 0.04;
    noiseHit(t, { freq: 1800 * pitch, q: 0.9, peak: 0.09, attack: 0.03, decay: slide, sweepTo: 900 * pitch });
    clack(t + slide, pitch, 1);
    clack(t + slide + 0.045 + Math.random() * 0.02, pitch * 1.06, 0.55);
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

  // Events that count as a user activation on all platforms. Note that
  // `pointerdown` from a touch does NOT unlock audio on iOS/WebKit.
  const GESTURE_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'];

  function onGesture() {
    disarmGesture();
    start();
  }

  function armGesture() {
    if (waitingForGesture) return;
    waitingForGesture = true;
    for (const ev of GESTURE_EVENTS) window.addEventListener(ev, onGesture, true);
  }

  function disarmGesture() {
    if (!waitingForGesture) return;
    waitingForGesture = false;
    for (const ev of GESTURE_EVENTS) window.removeEventListener(ev, onGesture, true);
  }

  /** Starts (or resumes) playback; safe to call repeatedly. */
  function start() {
    if (!enabled || document.hidden) return;
    if (!ctx) init();

    // iOS: play as media so the ring/silent switch doesn't mute the music.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* unsupported */ }

    if (ctx.state !== 'running') {
      // Inside a gesture this unlocks audio (the silent buffer helps older iOS).
      // Outside one, browsers may refuse; then we wait for the first tap.
      const unlock = ctx.createBufferSource();
      unlock.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      unlock.connect(ctx.destination);
      unlock.start(0);
      ctx.resume().catch(() => {});
      armGesture();
    }

    if (!timer) {
      queue = [];
      nextTime = ctx.currentTime + 0.3;
      timer = setInterval(tick, 150);
      tick();
    }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(musicGain(), ctx.currentTime + 1.5);
  }

  /** Stops playback: fades out, or cuts off at once (used when backgrounded). */
  function stop(immediate = false) {
    if (!ctx) return;
    clearInterval(timer);
    timer = 0;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    if (immediate) {
      master.gain.setValueAtTime(0, now);
      ctx.suspend();
      return;
    }
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.6);
    setTimeout(() => { if (!timer) ctx.suspend(); }, 700);
  }

  // Silence the music whenever the app leaves the foreground, resume on return.
  function onHide() {
    disarmGesture();
    stop(true);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onHide();
    else start();
  });
  window.addEventListener('pagehide', onHide);
  window.addEventListener('pageshow', e => { if (e.persisted) start(); });

  // Try to play right away; if autoplay is blocked, start() arms the first tap.
  start();

  return {
    get enabled() { return enabled; },
    get volume() { return volume; },
    /** Sets the music volume (0 … 1); applied smoothly while playing. */
    setVolume(v) {
      volume = Math.max(0, Math.min(1, v));
      try { localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* ignore */ }
      if (ctx && timer) {
        const now = ctx.currentTime;
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(master.gain.value, now);
        master.gain.setTargetAtTime(musicGain(), now, 0.05);
      }
    },
    /**
     * Soft clicks of stones being placed, at the given offsets in seconds
     * (silent when sound is switched off).
     */
    dealt(offsets) {
      if (!enabled || document.hidden || !offsets.length) return;
      if (!ctx) start();
      if (!ctx) return;
      const t0 = ctx.currentTime + 0.02;
      const last = offsets[offsets.length - 1] || 1;
      offsets.forEach(o => {
        const progress = o / last; // pitch rises slightly as the stack grows
        clack(t0 + o, 0.86 + progress * 0.14 + Math.random() * 0.1, 0.2 + Math.random() * 0.12);
      });
    },
    /** Plays the "stones matched" effect (silent when sound is switched off). */
    matched() {
      if (!enabled || document.hidden) return;
      if (!ctx) start();
      if (ctx) stonesMatched();
    },
    setEnabled(on) {
      enabled = on;
      writePref();
      if (on) start();
      else { disarmGesture(); stop(); }
    },
  };
})();
