const PendulumManager = (() => {
  const MAX_TRAIL = 12;

  function create(options = {}) {
    const state = {
      pivotX: options.pivotX ?? 480,
      pivotY: options.pivotY ?? 60,
      length: options.length ?? 220,
      bobRadius: options.bobRadius ?? 22,
      amplitude: options.amplitude ?? 0,
      frequency: options.frequency ?? 1.8,
      phase: options.phase ?? 0,
      time: 0,
      angle: 0,
      bobX: options.pivotX ?? 480,
      bobY: (options.pivotY ?? 60) + (options.length ?? 220),
      trail: [],
    };

    function updateBobPosition() {
      state.bobX = state.pivotX + Math.sin(state.angle) * state.length;
      state.bobY = state.pivotY + Math.cos(state.angle) * state.length;
    }

    function update(dt) {
      state.time += dt;
      state.angle = state.amplitude * Math.sin(state.time * state.frequency + state.phase);
      updateBobPosition();

      if (state.amplitude > 0) {
        state.trail.push({ x: state.bobX, y: state.bobY });
        if (state.trail.length > MAX_TRAIL) {
          state.trail.shift();
        }
      } else {
        state.trail.length = 0;
      }
    }

    function checkCircleCollision(circle) {
      const cx = circle.x ?? 0;
      const cy = circle.y ?? 0;
      const cr = circle.radius ?? 10;
      const dist = typeof GameUtils !== 'undefined'
        ? GameUtils.distance(cx, cy, state.bobX, state.bobY)
        : Math.hypot(cx - state.bobX, cy - state.bobY);
      return dist <= cr + state.bobRadius;
    }

    function checkRectCollision(rect) {
      const rx = rect.x ?? 0;
      const ry = rect.y ?? 0;
      const rw = rect.width ?? 0;
      const rh = rect.height ?? 0;

      const closestX = Math.max(rx, Math.min(state.bobX, rx + rw));
      const closestY = Math.max(ry, Math.min(state.bobY, ry + rh));

      const dx = state.bobX - closestX;
      const dy = state.bobY - closestY;
      return dx * dx + dy * dy <= state.bobRadius * state.bobRadius;
    }

    function render(ctx) {
      ctx.save();

      // Motion trail
      for (let i = 0; i < state.trail.length; i++) {
        const pt = state.trail[i];
        const alpha = ((i + 1) / state.trail.length) * 0.25;
        const r = state.bobRadius * (0.45 + 0.5 * ((i + 1) / state.trail.length));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 158, 11, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Pendulum rod
      ctx.beginPath();
      ctx.moveTo(state.pivotX, state.pivotY);
      ctx.lineTo(state.bobX, state.bobY);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.75)';
      ctx.stroke();

      // Pivot mount
      ctx.beginPath();
      ctx.arc(state.pivotX, state.pivotY, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();

      // Pendulum bob
      ctx.beginPath();
      ctx.arc(state.bobX, state.bobY, state.bobRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fbbf24';
      ctx.stroke();

      ctx.restore();
    }

    updateBobPosition();

    return {
      state,
      update,
      render,
      checkCircleCollision,
      checkRectCollision,
    };
  }

  function createForLevel(levelId = 1) {
    if (levelId <= 1) {
      return [create({ pivotX: 480, pivotY: 50, length: 210, amplitude: 0 })];
    }
    const amplitude = Math.min(0.45, 0.18 + (levelId - 2) * 0.07);
    const frequency = 1.5 + (levelId - 2) * 0.25;
    return [create({ pivotX: 480, pivotY: 50, length: 210, amplitude, frequency })];
  }

  return {
    create,
    createForLevel,
  };
})();
