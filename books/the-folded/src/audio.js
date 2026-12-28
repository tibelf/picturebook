import { SEGMENTS } from '../story.js';

export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let breezeGain = null;
  let breezeRunning = false;
  let muted = false;
  let currentAudio = null;
  let activeSegmentId = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 1;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function startBreeze() {
    const c = ensureContext();
    if (!c || breezeRunning) return;
    breezeRunning = true;

    const bufferSize = c.sampleRate * 2;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.025 * white) / 1.025;
      data[i] = last * 1.4;
    }

    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320;
    filter.Q.value = 0.9;

    breezeGain = c.createGain();
    breezeGain.gain.value = 0.045;

    src.connect(filter);
    filter.connect(breezeGain);
    breezeGain.connect(masterGain);
    src.start();
  }

  function playNoiseBurst(duration, freqStart, freqEnd, gainPeak, type = 'bandpass') {
    const c = ensureContext();
    if (!c || muted) return;
    const now = c.currentTime;
    const len = Math.floor(c.sampleRate * duration);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
    }
    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    const g = c.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    src.start(now);
  }

  function playPageRustle() {
    playNoiseBurst(0.35, 950, 420, 0.14);
  }

  function playPaperFlap() {
    playNoiseBurst(0.18, 1300, 680, 0.12);
  }

  function playMechanismUnfold() {
    playNoiseBurst(0.28, 700, 260, 0.16);
    const c = ensureContext();
    if (!c || muted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.16);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  function playWoodKnock() {
    const c = ensureContext();
    if (!c || muted) return;
    const now = c.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.13;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, t);
      osc.frequency.exponentialRampToValueAtTime(72, t + 0.08);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  function playBrassBell(strength = 1) {
    const c = ensureContext();
    if (!c || muted) return;
    const now = c.currentTime;
    const partials = [
      [880, 0.22, 1.8],
      [1318, 0.14, 1.4],
      [1760, 0.1, 1.1],
      [2489, 0.06, 0.7],
    ];
    partials.forEach(([freq, amp, decay]) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(amp * Math.min(1.2, strength), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + decay);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + decay + 0.02);
    });
  }

  function playWrenChirp(doubleChirp = false) {
    const c = ensureContext();
    if (!c || muted) return;
    const now = c.currentTime;
    const count = doubleChirp ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.14;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2100, t);
      osc.frequency.exponentialRampToValueAtTime(2950, t + 0.05);
      osc.frequency.exponentialRampToValueAtTime(2350, t + 0.1);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  }

  function playFoxHop() {
    playNoiseBurst(0.1, 600, 320, 0.08);
  }

  function playLighthouseWind() {
    playNoiseBurst(0.55, 520, 260, 0.1);
  }

  function stopNarration() {
    if (currentAudio) {
      currentAudio.onended = null;
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
    activeSegmentId = null;
  }

  function playSegment(segmentId, onEnded = null) {
    stopNarration();
    const seg = SEGMENTS.find((s) => s.id === segmentId);
    if (!seg) return;

    const inlineMap = window.__INLINE_AUDIO__ || {};
    const src = inlineMap[seg.audio] || seg.audio;
    const audio = new Audio(src);
    audio.muted = muted;
    activeSegmentId = segmentId;
    currentAudio = audio;
    audio.onended = () => {
      if (currentAudio === audio) {
        currentAudio = null;
        activeSegmentId = null;
      }
      if (onEnded) onEnded();
    };
    audio.play().catch(() => {
      // Autoplay blocked or headless without audio device: fail gracefully
    });
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.03);
    }
    if (currentAudio) {
      currentAudio.muted = muted;
    }
    return muted;
  }

  return {
    unlock() {
      ensureContext();
      startBreeze();
    },
    setMuted,
    isMuted: () => muted,
    getActiveSegmentId: () => activeSegmentId,
    playSegment,
    stopNarration,
    playPageRustle,
    playPaperFlap,
    playMechanismUnfold,
    playWoodKnock,
    playBrassBell,
    playWrenChirp,
    playFoxHop,
    playLighthouseWind,
  };
}
