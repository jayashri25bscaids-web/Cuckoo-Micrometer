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
    score: 0,
  };

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTimestamp = 0;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setState(nextState) {
    if (!Object.values(STATES).includes(nextState)) return;
    if (state.current === nextState) return;
    state.previous = state.current;
    state.current = nextState;
  }

  function getState() {
    return state.current;
  }

  function update(dt) {
    if (state.current === STATES.PLAYING) {
      state.elapsed += dt;
    }
  }

  function render() {
    if (!ctx) return;

    ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Background
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // State indicator
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`State: ${state.current.toUpperCase()}`, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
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

  function init(canvasId = 'stage') {
    canvas = document.getElementById(canvasId);
    if (!canvas) return false;

    ctx = canvas.getContext('2d');
    if (!ctx) return false;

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
