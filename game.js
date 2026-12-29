const Game = (() => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;
  const MAX_DELTA = 0.05;

  const STATES = Object.freeze({
    MENU: 'menu',
    INSTRUCTIONS: 'instructions',
    LEVEL_SELECT: 'level_select',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVEL_COMPLETE: 'level_complete',
    RESTORATION: 'restoration',
    GAME_OVER: 'game_over',
  });

  const state = {
    current: STATES.MENU,
    previous: null,
    level: 1,
    elapsed: 0,
    backdropTime: 0,
    score: 0,
    deliveries: 0,
    deliveriesRequired: 3,
    timeLimit: 90,
    calibrated: false,
    pressure: 0,
    pressureZone: 'safe',
    restorationTime: 0,
    restorationDuration: 4.5,
  };

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTimestamp = 0;
  let menuPanel = null;
  let levelSelectPanel = null;
  let levelGridEl = null;
  let instructionsPanel = null;
  let pausePanel = null;
  let gameoverPanel = null;
  let gameoverScoreEl = null;
  let gameoverLevelEl = null;
  let gameoverTimeEl = null;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function syncMenuVisibility() {
    if (menuPanel) menuPanel.classList.toggle('hidden', state.current !== STATES.MENU);
    if (levelSelectPanel) levelSelectPanel.classList.toggle('hidden', state.current !== STATES.LEVEL_SELECT);
    if (instructionsPanel) instructionsPanel.classList.toggle('hidden', state.current !== STATES.INSTRUCTIONS);
    if (pausePanel) pausePanel.classList.toggle('hidden', state.current !== STATES.PAUSED);
    if (gameoverPanel) gameoverPanel.classList.toggle('hidden', state.current !== STATES.GAME_OVER);
  }

  function renderLevelGrid() {
    if (!levelGridEl || typeof LevelProgressManager === 'undefined') return;
    const levels = LevelProgressManager.getLevels();
    levelGridEl.innerHTML = '';

    levels.forEach((lvl) => {
      const unlocked = LevelProgressManager.isUnlocked(lvl.id);
      const completed = LevelProgressManager.isCompleted(lvl.id);
      const best = LevelProgressManager.getBestScore(lvl.id);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card${completed ? ' completed' : ''}`;
      card.disabled = !unlocked;

      const statusText = !unlocked ? 'Locked' : completed ? `Done • Best: ${best}` : `Unlocked • Best: ${best}`;
      card.innerHTML = `
        <span class="level-card-title">${lvl.id}. ${lvl.name}</span>
        <span class="level-card-meta">${lvl.difficulty} • ${statusText}</span>
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          if (typeof SoundEngine !== 'undefined') SoundEngine.playClick();
          state.level = lvl.id;
          state.deliveriesRequired = lvl.deliveriesRequired ?? 3;
          state.timeLimit = lvl.timeLimit ?? 90;
          restartLevel();
        });
      }

      levelGridEl.appendChild(card);
    });
  }

  function updateGameOverStats() {
    if (gameoverScoreEl) gameoverScoreEl.textContent = String(state.score);
    if (gameoverLevelEl) gameoverLevelEl.textContent = String(state.level);
    if (gameoverTimeEl) {
      gameoverTimeEl.textContent =
        typeof GameUtils !== 'undefined' ? GameUtils.formatTime(state.elapsed) : `${Math.floor(state.elapsed)}s`;
    }
  }

  function restartLevel() {
    state.elapsed = 0;
    state.score = 0;
    setState(STATES.PLAYING);
  }

  function setState(nextState) {
    if (!Object.values(STATES).includes(nextState)) return;
    if (state.current === nextState) return;
    state.previous = state.current;
    state.current = nextState;
    if (nextState === STATES.GAME_OVER) {
      updateGameOverStats();
    }
    syncMenuVisibility();
  }

  function getState() {
    return state.current;
  }

  function updateRestoration(dt) {
    state.restorationTime += dt;
    if (state.restorationTime >= state.restorationDuration) {
      state.restorationTime = 0;
      setState(STATES.LEVEL_COMPLETE);
    }
  }

  function startRestoration() {
    state.restorationTime = 0;
    if (typeof SoundEngine !== 'undefined') {
      SoundEngine.playVictory();
    }
    setState(STATES.RESTORATION);
  }

  function completeCurrentLevel() {
    if (typeof LevelProgressManager !== 'undefined') {
      LevelProgressManager.completeLevel(state.level, state.score);
    }
    if (state.level >= 5) {
      startRestoration();
    } else {
      if (typeof SoundEngine !== 'undefined') {
        SoundEngine.playDelivery();
      }
      setState(STATES.LEVEL_COMPLETE);
    }
  }

  function update(dt) {
    state.backdropTime += dt;
    if (state.current === STATES.PLAYING) {
      state.elapsed += dt;
    } else if (state.current === STATES.RESTORATION) {
      updateRestoration(dt);
    }
  }

  function drawGear(cx, cy, radius, teeth, angle, fillStyle, strokeStyle) {
    const toothDepth = radius * 0.16;
    const innerR = radius - toothDepth;
    const step = (Math.PI * 2) / teeth;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.45;
      const a3 = a0 + step * 0.67;

      ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = strokeStyle;
    ctx.stroke();

    // Inner hub
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
    ctx.fillStyle = '#0b1120';
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawPendulum(pivotX, pivotY, length, time) {
    const swingAngle = Math.sin(time * 2.2) * 0.32;
    const bobX = pivotX + Math.sin(swingAngle) * length;
    const bobY = pivotY + Math.cos(swingAngle) * length;

    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(bobX, bobY, 24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
    ctx.stroke();
    ctx.restore();
  }

  function drawClockFace(cx, cy, radius, time) {
    ctx.save();
    ctx.translate(cx, cy);

    // Outer dial
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.stroke();

    // Hour ticks
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const r1 = radius * 0.82;
      const r2 = radius * 0.92;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
      ctx.stroke();
    }

    // Animated hands
    const secondAngle = time * 1.5 - Math.PI / 2;
    const minuteAngle = time * 0.12 - Math.PI / 2;
    const hourAngle = time * 0.02 - Math.PI / 2;

    // Hour hand
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(hourAngle) * radius * 0.5, Math.sin(hourAngle) * radius * 0.5);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f8fafc';
    ctx.stroke();

    // Minute hand
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(minuteAngle) * radius * 0.72, Math.sin(minuteAngle) * radius * 0.72);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    // Second hand
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(secondAngle) * radius * 0.8, Math.sin(secondAngle) * radius * 0.8);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#f59e0b';
    ctx.stroke();

    // Center pin
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();

    ctx.restore();
  }

  function renderBackdrop() {
    const t = state.backdropTime;
    // Rotating interlocking gears
    drawGear(170, 150, 82, 14, t * 0.35, 'rgba(30, 41, 59, 0.85)', 'rgba(148, 163, 184, 0.35)');
    drawGear(285, 235, 58, 10, -t * 0.49 + 0.2, 'rgba(30, 41, 59, 0.85)', 'rgba(245, 158, 11, 0.35)');
    drawGear(790, 390, 95, 16, -t * 0.28, 'rgba(30, 41, 59, 0.85)', 'rgba(148, 163, 184, 0.3)');
    drawGear(675, 310, 52, 9, t * 0.5 + 0.4, 'rgba(30, 41, 59, 0.85)', 'rgba(245, 158, 11, 0.3)');

    // Swinging pendulum
    drawPendulum(LOGICAL_WIDTH / 2, 270, 200, t);

    // Animated clock face
    drawClockFace(760, 155, 88, t);
  }

  function renderHUD() {
    ctx.save();

    // Top HUD bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(16, 12, LOGICAL_WIDTH - 32, 38);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 12, LOGICAL_WIDTH - 32, 38);

    // Progress pips
    const pipStartX = 32;
    const pipY = 31;
    for (let i = 0; i < state.deliveriesRequired; i++) {
      ctx.beginPath();
      ctx.arc(pipStartX + i * 18, pipY, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = i < state.deliveries ? '#10b981' : 'rgba(148, 163, 184, 0.3)';
      ctx.fill();
    }

    // Score
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Score: ${state.score}`, 160, 31);

    // Timer
    const remaining = Math.max(0, state.timeLimit - state.elapsed);
    const timeText = typeof GameUtils !== 'undefined' ? GameUtils.formatTime(remaining) : `${Math.ceil(remaining)}s`;
    ctx.textAlign = 'center';
    ctx.fillText(`Time: ${timeText}`, LOGICAL_WIDTH / 2, 31);

    // Calibration status
    ctx.fillStyle = state.calibrated ? '#4ade80' : '#fbbf24';
    ctx.textAlign = 'right';
    ctx.fillText(state.calibrated ? 'Calibrated' : 'Adjusting', LOGICAL_WIDTH - 170, 31);

    // Pressure zone
    const zoneColor = state.pressureZone === 'critical'
      ? '#ef4444'
      : state.pressureZone === 'warning'
        ? '#f59e0b'
        : '#22c55e';
    ctx.fillStyle = zoneColor;
    ctx.fillText(`Pressure: ${state.pressureZone.toUpperCase()} (${Math.round(state.pressure)}%)`, LOGICAL_WIDTH - 28, 31);

    // Contextual hint bar
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(16, LOGICAL_HEIGHT - 34, LOGICAL_WIDTH - 32, 24);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.font = '500 11.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'Drag Dial / Scroll / Arrows: Adjust  •  Shift: Fine Step  •  Tab: Cycle Station  •  Hold V: Vent Pressure  •  Esc: Pause',
      LOGICAL_WIDTH / 2,
      LOGICAL_HEIGHT - 22
    );

    ctx.restore();
  }

  function render() {
    if (!ctx) return;

    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Background
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    renderBackdrop();

    if (state.current === STATES.PLAYING || state.current === STATES.PAUSED) {
      renderHUD();
    } else if (state.current === STATES.RESTORATION) {
      const progress = Math.min(1, state.restorationTime / state.restorationDuration);
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MASTER CLOCK RESTORED!', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 20);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillText(`Synchronizing Grand Cuckoo... ${Math.round(progress * 100)}%`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 18);
      ctx.restore();
    } else if (state.current === STATES.LEVEL_COMPLETE) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.fillStyle = '#4ade80';
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Level ${state.level} Complete!`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 - 18);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 14px system-ui, sans-serif';
      ctx.fillText('Press Enter / Space for Next Level  •  M for Menu', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2 + 18);
      ctx.restore();
    } else if (state.current !== STATES.MENU && state.current !== STATES.LEVEL_SELECT) {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.font = '600 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`State: ${state.current.toUpperCase()}`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
    }
  }

  function loop(timestamp) {
    if (!lastTimestamp) {
      lastTimestamp = timestamp;
    }

    const rawDelta = (timestamp - lastTimestamp) / 1000;
    const dt = Math.min(Math.max(rawDelta, 0), MAX_DELTA);
    lastTimestamp = timestamp;

    update(dt);
    render();

    rafId = requestAnimationFrame(loop);
  }

  function bindMenuControls() {
    menuPanel = document.getElementById('menu-panel');
    levelSelectPanel = document.getElementById('level-select-panel');
    levelGridEl = document.getElementById('level-grid');
    instructionsPanel = document.getElementById('instructions-panel');
    pausePanel = document.getElementById('pause-panel');
    gameoverPanel = document.getElementById('gameover-panel');
    gameoverScoreEl = document.getElementById('gameover-score');
    gameoverLevelEl = document.getElementById('gameover-level');
    gameoverTimeEl = document.getElementById('gameover-time');

    const playBtn = document.getElementById('btn-play');
    const levelsBtn = document.getElementById('btn-levels');
    const levelsBackBtn = document.getElementById('btn-levels-back');
    const instructionsBtn = document.getElementById('btn-instructions');
    const instructionsBackBtn = document.getElementById('btn-instructions-back');
    const pauseResumeBtn = document.getElementById('btn-pause-resume');
    const pauseRestartBtn = document.getElementById('btn-pause-restart');
    const pauseMenuBtn = document.getElementById('btn-pause-menu');
    const gameoverRetryBtn = document.getElementById('btn-gameover-retry');
    const gameoverMenuBtn = document.getElementById('btn-gameover-menu');
    const soundToggleBtn = document.getElementById('btn-sound-toggle');
    const volumeSlider = document.getElementById('volume-slider');

    const updateSoundUI = () => {
      if (typeof SoundEngine === 'undefined') return;
      if (soundToggleBtn) {
        soundToggleBtn.textContent = SoundEngine.isMuted() ? 'Sound: Off' : 'Sound: On';
      }
      if (volumeSlider) {
        volumeSlider.value = String(SoundEngine.getVolume());
      }
    };

    const clickSound = () => {
      if (typeof SoundEngine !== 'undefined') {
        SoundEngine.playClick();
      }
    };

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        clickSound();
        setState(STATES.PLAYING);
      });
    }

    if (levelsBtn) {
      levelsBtn.addEventListener('click', () => {
        clickSound();
        renderLevelGrid();
        setState(STATES.LEVEL_SELECT);
      });
    }

    if (levelsBackBtn) {
      levelsBackBtn.addEventListener('click', () => {
        clickSound();
        setState(STATES.MENU);
      });
    }

    if (instructionsBtn) {
      instructionsBtn.addEventListener('click', () => {
        clickSound();
        setState(STATES.INSTRUCTIONS);
      });
    }

    if (instructionsBackBtn) {
      instructionsBackBtn.addEventListener('click', () => {
        clickSound();
        setState(STATES.MENU);
      });
    }

    if (pauseResumeBtn) {
      pauseResumeBtn.addEventListener('click', () => {
        clickSound();
        setState(STATES.PLAYING);
      });
    }

    if (pauseRestartBtn) {
      pauseRestartBtn.addEventListener('click', () => {
        clickSound();
        restartLevel();
      });
    }

    if (pauseMenuBtn) {
      pauseMenuBtn.addEventListener('click', () => {
        clickSound();
        setState(STATES.MENU);
      });
    }

    if (gameoverRetryBtn) {
      gameoverRetryBtn.addEventListener('click', () => {
        clickSound();
        restartLevel();
      });
    }

    if (gameoverMenuBtn) {
      gameoverMenuBtn.addEventListener('click', () => {
        clickSound();
        setState(STATES.MENU);
      });
    }

    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();

      if (e.key === 'Escape' || key === 'p') {
        if (state.current === STATES.PLAYING) {
          clickSound();
          setState(STATES.PAUSED);
        } else if (state.current === STATES.PAUSED) {
          clickSound();
          setState(STATES.PLAYING);
        }
        return;
      }

      if (key === 'r' && (state.current === STATES.PLAYING || state.current === STATES.PAUSED || state.current === STATES.GAME_OVER)) {
        clickSound();
        restartLevel();
        return;
      }

      if (key === 'm' && state.current !== STATES.MENU) {
        clickSound();
        setState(STATES.MENU);
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        if (state.current === STATES.MENU) {
          e.preventDefault();
          clickSound();
          setState(STATES.PLAYING);
        } else if (state.current === STATES.LEVEL_COMPLETE) {
          e.preventDefault();
          clickSound();
          const nextLevel = state.level < 5 ? state.level + 1 : 1;
          state.level = nextLevel;
          restartLevel();
        } else if (state.current === STATES.GAME_OVER) {
          e.preventDefault();
          clickSound();
          restartLevel();
        }
      }
    });

    if (soundToggleBtn && typeof SoundEngine !== 'undefined') {
      soundToggleBtn.addEventListener('click', () => {
        SoundEngine.toggleMute();
        clickSound();
        updateSoundUI();
      });
    }

    if (volumeSlider && typeof SoundEngine !== 'undefined') {
      volumeSlider.addEventListener('input', (e) => {
        SoundEngine.setVolume(parseFloat(e.target.value));
      });
    }

    updateSoundUI();
    syncMenuVisibility();
  }

  function init(canvasId = 'stage') {
    canvas = document.getElementById(canvasId);
    if (!canvas) return false;

    ctx = canvas.getContext('2d');
    if (!ctx) return false;

    bindMenuControls();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    if (rafId !== null) {
      cancelAnimationFrame(rafId);
    }
    lastTimestamp = 0;
    rafId = requestAnimationFrame(loop);
    return true;
  }

  function destroy() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener('resize', resizeCanvas);
  }

  return {
    STATES,
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    state,
    init,
    destroy,
    setState,
    getState,
    resizeCanvas,
  };
})();

window.addEventListener('DOMContentLoaded', () => {
  Game.init();
});
