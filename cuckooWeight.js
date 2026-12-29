const CuckooWeightManager = (() => {
  function create(options = {}) {
    const state = {
      x: options.x ?? 480,
      y: options.y ?? 160,
      width: options.width ?? 36,
      height: options.height ?? 64,
      minY: options.minY ?? 110,
      maxY: options.maxY ?? 370,
      speed: options.speed ?? 90,
      direction: options.direction ?? 1, // 1 = down, -1 = up
    };

    function getBounds() {
      return {
        x: state.x - state.width / 2,
        y: state.y - state.height / 2,
        width: state.width,
        height: state.height,
      };
    }

    function update(dt) {
      state.y += state.speed * state.direction * dt;
      if (state.y >= state.maxY) {
        state.y = state.maxY;
        state.direction = -1;
      } else if (state.y <= state.minY) {
        state.y = state.minY;
        state.direction = 1;
      }
    }

    function isObstructingBridge(bridgeRect) {
      const b = getBounds();
      return (
        b.x < bridgeRect.x + bridgeRect.width &&
        b.x + b.width > bridgeRect.x &&
        b.y < bridgeRect.y + bridgeRect.height &&
        b.y + b.height > bridgeRect.y
      );
    }

    function checkMarbleDeflection(marble) {
      const b = getBounds();
      const mx = marble.x ?? 0;
      const my = marble.y ?? 0;
      const mr = marble.radius ?? 10;

      const closestX = Math.max(b.x, Math.min(mx, b.x + b.width));
      const closestY = Math.max(b.y, Math.min(my, b.y + b.height));

      const dx = mx - closestX;
      const dy = my - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq > mr * mr) return false;

      // Deflect marble velocity along collision normal
      if (Math.abs(dx) > Math.abs(dy)) {
        marble.vx = -(marble.vx ?? 0) * 0.85 + Math.sign(dx || 1) * 40;
      } else {
        marble.vy = -(marble.vy ?? 0) * 0.85 + state.direction * state.speed * 0.5;
      }
      return true;
    }

    function render(ctx) {
      const b = getBounds();
      ctx.save();

      // Chain above weight
      ctx.beginPath();
      ctx.moveTo(state.x, 0);
      ctx.lineTo(state.x, b.y);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.stroke();
      ctx.setLineDash([]);

      // Weight body
      ctx.fillStyle = 'rgba(180, 83, 9, 0.85)';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.fillRect(b.x, b.y, b.width, b.height);
      ctx.strokeRect(b.x, b.y, b.width, b.height);

      // Directional arrow
      const arrowY = state.y + state.direction * 10;
      ctx.beginPath();
      ctx.moveTo(state.x, state.y - state.direction * 10);
      ctx.lineTo(state.x, arrowY);
      ctx.moveTo(state.x - 6, arrowY - state.direction * 6);
      ctx.lineTo(state.x, arrowY);
      ctx.lineTo(state.x + 6, arrowY - state.direction * 6);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fef3c7';
      ctx.stroke();

      ctx.restore();
    }

    return {
      state,
      getBounds,
      update,
      isObstructingBridge,
      checkMarbleDeflection,
      render,
    };
  }

  return { create };
})();
