const SoundEngine = (() => {
  const STORAGE_KEY = 'cuckoo_micrometer_audio';

  let ctx = null;
  let masterGain = null;
  let clockworkTimer = null;
  let clockworkStep = 0;

  const state = loadSettings();

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          volume: typeof parsed.volume === 'number' ? Math.min(1, Math.max(0, parsed.volume)) : 0.7,
          muted: Boolean(parsed.muted),
        };
      }
    } catch (_) {
      // Ignore storage errors (e.g. private mode)
    }
    return { volume: 0.7, muted: false };
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.connect(ctx.destination);
      applyGain();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyGain() {
    if (!masterGain || !ctx) return;
    const target = state.muted ? 0 : state.volume;
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.015);
  }

  function setVolume(volume) {
    state.volume = Math.min(1, Math.max(0, Number(volume) || 0));
    saveSettings();
    applyGain();
    return state.volume;
  }

  function getVolume() {
    return state.volume;
  }

  function setMuted(muted) {
    state.muted = Boolean(muted);
    saveSettings();
    applyGain();
    return state.muted;
  }

  function toggleMute() {
    return setMuted(!state.muted);
  }

  function isMuted() {
    return state.muted;
  }

  function playClick() {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playCuckoo() {
    const audio = ensureContext();
    if (!audio) return;

    const notes = [
      { freq: 783.99, start: 0, duration: 0.14 },    // G5
      { freq: 659.25, start: 0.17, duration: 0.22 }, // E5
    ];

    const now = audio.currentTime;
    notes.forEach(({ freq, start, duration }) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + start + duration);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.linearRampToValueAtTime(0.3, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });
  }

  function playChord(frequencies, { step = 0.06, duration = 0.45, type = 'triangle', peak = 0.18 } = {}) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    frequencies.forEach((freq, idx) => {
      const start = now + idx * step;
      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  }

  function playDelivery() {
    // Warm C major triad
    playChord([523.25, 659.25, 783.99], { step: 0.055, duration: 0.4, type: 'triangle', peak: 0.2 });
  }

  function playVictory() {
    // Ascending C major 7th arpeggio
    playChord([523.25, 659.25, 783.99, 987.77, 1046.5], {
      step: 0.075,
      duration: 0.65,
      type: 'triangle',
      peak: 0.22,
    });
  }

  function playPressureWarning() {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.16;
      const osc = audio.createOscillator();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, start);
      osc.frequency.linearRampToValueAtTime(220, start + 0.12);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.13);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(start);
      osc.stop(start + 0.14);
    }
  }

  function playClockworkTick() {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const isTock = clockworkStep % 2 === 1;
    clockworkStep += 1;

    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isTock ? 520 : 660, now);
    osc.frequency.exponentialRampToValueAtTime(isTock ? 180 : 240, now + 0.03);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + 0.035);
  }

  function startClockwork(intervalMs = 500) {
    if (clockworkTimer !== null) return;
    playClockworkTick();
    clockworkTimer = setInterval(playClockworkTick, intervalMs);
  }

  function stopClockwork() {
    if (clockworkTimer !== null) {
      clearInterval(clockworkTimer);
      clockworkTimer = null;
    }
  }

  return {
    setVolume,
    getVolume,
    setMuted,
    toggleMute,
    isMuted,
    playClick,
    playCuckoo,
    playDelivery,
    playVictory,
    playPressureWarning,
    playClockworkTick,
    startClockwork,
    stopClockwork,
  };
})();
