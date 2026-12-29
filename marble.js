const MarbleManager = (() => {
  const GRAVITY = 520;
  const MAX_TRAIL = 10;

  function createMarble(x, y, options = {}) {
    return {
      x,
      y,
      vx: options.vx ?? 45,
      vy: options.vy ?? 0,
      radius: options.radius ?? 11,
      angle: 0,
      delivered: false,
      active: true,
      trail: [],
    };
  }

  function create() {
    const marbles = [];

    function clear() {
      marbles.length = 0;
    }

    function spawnSingle(x = 140, y = 90) {
      clear();
      marbles.push(createMarble(x, y));
      return marbles;
    }

    function spawnDual(x1 = 140, y1 = 90, x2 = 220, y2 = 90) {
      clear();
      marbles.push(createMarble(x1, y1), createMarble(x2, y2));
      return marbles;
    }

    function resolveRectCollision(marble, rect, restitution = 0.35) {
      const closestX = Math.max(rect.x, Math.min(marble.x, rect.x + rect.width));
      const closestY = Math.max(rect.y, Math.min(marble.y, rect.y + rect.height));
      const dx = marble.x - closestX;
      const dy = marble.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= marble.radius * marble.radius) return false;

      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = marble.radius - dist;

      marble.x += nx * overlap;
      marble.y += ny * overlap;

      const dot = marble.vx * nx + marble.vy * ny;
      if (dot < 0) {
        marble.vx -= (1 + restitution) * dot * nx;
        marble.vy -= (1 + restitution) * dot * ny;
      }
      return true;
    }

    function checkGearCollision(marble, gear) {
      const dx = marble.x - gear.x;
      const dy = marble.y - gear.y;
      const minDist = marble.radius + gear.radius;
      const distSq = dx * dx + dy * dy;

      if (distSq >= minDist * minDist) return false;

      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;

      marble.x += nx * overlap;
      marble.y += ny * overlap;

      const dot = marble.vx * nx + marble.vy * ny;
      if (dot < 0) {
        marble.vx -= 1.5 * dot * nx;
        marble.vy -= 1.5 * dot * ny;
      }
      return true;
    }

    function checkGoalCup(marble, cup) {
      if (marble.delivered) return false;
      const dx = marble.x - cup.x;
      const dy = marble.y - cup.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= (cup.radius ?? 22)) {
        marble.delivered = true;
        marble.active = false;
        marble.vx = 0;
        marble.vy = 0;
        return true;
      }
      return false;
    }

    function update(dt, world = {}) {
      const {
        platforms = [],
        bridges = [],
        pendulums = [],
        weights = [],
        gears = [],
        goalCups = [],
        onDeliver = null,
        onMisalignedLanding = null,
      } = world;

      marbles.forEach((m) => {
        if (!m.active) return;

        // Gravity & integration
        m.vy += GRAVITY * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.angle += (m.vx * dt) / m.radius;

        // Trail
        m.trail.push({ x: m.x, y: m.y });
        if (m.trail.length > MAX_TRAIL) {
          m.trail.shift();
        }

        // Platform & bridge collisions
        platforms.forEach((rect) => resolveRectCollision(m, rect, 0.3));
        bridges.forEach((rect) => {
          if (resolveRectCollision(m, rect, 0.25) && rect.aligned === false && typeof onMisalignedLanding === 'function') {
            onMisalignedLanding(m, rect);
          }
        });

        // Pendulum collisions
        pendulums.forEach((p) => {
          if (p.checkCircleCollision && p.checkCircleCollision(m)) {
            const dx = m.x - p.state.bobX;
            const dy = m.y - p.state.bobY;
            const dist = Math.hypot(dx, dy) || 1;
            m.vx = (dx / dist) * 160;
            m.vy = (dy / dist) * 160;
          }
        });

        // Cuckoo weight deflection
        weights.forEach((w) => {
          if (w.checkMarbleDeflection) {
            w.checkMarbleDeflection(m);
          }
        });

        // Gear collisions
        gears.forEach((g) => checkGearCollision(m, g));

        // Emerald goal cups
        goalCups.forEach((cup) => {
          if (checkGoalCup(m, cup) && typeof onDeliver === 'function') {
            onDeliver(m, cup);
          }
        });
      });
    }

    function render(ctx) {
      ctx.save();
      marbles.forEach((m) => {
        if (!m.active && !m.delivered) return;

        // Motion trail
        for (let i = 0; i < m.trail.length; i++) {
          const pt = m.trail[i];
          const alpha = ((i + 1) / m.trail.length) * 0.28;
          const r = m.radius * (0.4 + 0.5 * ((i + 1) / m.trail.length));
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
          ctx.fill();
        }

        // Marble body
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle);

        ctx.beginPath();
        ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
        ctx.fillStyle = m.delivered ? '#10b981' : '#38bdf8';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#e0f2fe';
        ctx.stroke();

        // Rolling highlight
        ctx.beginPath();
        ctx.arc(-m.radius * 0.3, -m.radius * 0.3, m.radius * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.fill();

        ctx.restore();
      });
      ctx.restore();
    }

    return {
      marbles,
      clear,
      spawnSingle,
      spawnDual,
      update,
      render,
    };
  }

  return { create };
})();
