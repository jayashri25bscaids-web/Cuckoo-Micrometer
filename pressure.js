const PressureGauge = (() => {
  const MAX_PRESSURE = 100;
  const DELIVERY_RELIEF = 28;
  const BASE_RISE_RATE = 4.2;
  const VENT_RATE = 24;

  function create(options = {}) {
    const state = {
      x: options.x ?? 860,
      y: options.y ?? 430,
      radius: options.radius ?? 56,
      pressure: 0,
      isVenting: false,
      redlined: false,
      time: 0,
    };

    function getZone() {
      if (state.pressure >= 85) return 'critical';
      if (state.pressure >= 60) return 'warning';
      return 'safe';
    }

    function getZoneColor() {
      const zone = getZone();
      if (zone === 'critical') return '#ef4444';
      if (zone === 'warning') return '#f59e0b';
      return '#22c55e';
    }

    function setVenting(venting) {
      state.isVenting = Boolean(venting);
    }

    function applyDeliveryRelief() {
      state.pressure = Math.max(0, state.pressure - DELIVERY_RELIEF);
      return state.pressure;
    }

    function addPressure(amount = 3) {
      if (state.redlined) return state.pressure;
      state.pressure = Math.min(MAX_PRESSURE, state.pressure + amount);
      return state.pressure;
    }

    function reset() {
      state.pressure = 0;
      state.isVenting = false;
      state.redlined = false;
    }

    function hitTest(px, py) {
      const dist = typeof GameUtils !== 'undefined'
        ? GameUtils.distance(px, py, state.x, state.y)
        : Math.hypot(px - state.x, py - state.y);
      return dist <= state.radius + 10;
    }

    function update(dt, { pressureRate = 1.0, onRedline = null } = {}) {
      if (state.redlined) return;
      state.time += dt;

      if (state.isVenting) {
        state.pressure = Math.max(0, state.pressure - VENT_RATE * dt);
      } else {
        state.pressure = Math.min(MAX_PRESSURE, state.pressure + BASE_RISE_RATE * pressureRate * dt);
      }

      if (state.pressure >= MAX_PRESSURE && !state.redlined) {
        state.redlined = true;
        if (typeof onRedline === 'function') {
          onRedline();
        }
      }
    }

    function render(ctx) {
      const { x, y, radius, pressure } = state;
      const startAngle = Math.PI * 0.75;
      const endAngle = Math.PI * 2.25;
      const totalArc = endAngle - startAngle;

      ctx.save();

      // Gauge background
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.stroke();

      // Zone arcs: Safe (0-60%), Warning (60-85%), Critical (85-100%)
      const zones = [
        { from: 0, to: 0.6, color: 'rgba(34, 197, 94, 0.45)' },
        { from: 0.6, to: 0.85, color: 'rgba(245, 158, 11, 0.55)' },
        { from: 0.85, to: 1.0, color: 'rgba(239, 68, 68, 0.65)' },
      ];

      zones.forEach((z) => {
        ctx.beginPath();
        ctx.arc(x, y, radius - 8, startAngle + z.from * totalArc, startAngle + z.to * totalArc);
        ctx.lineWidth = 8;
        ctx.strokeStyle = z.color;
        ctx.stroke();
      });

      // Needle with jitter in warning/critical zones
      const ratio = pressure / MAX_PRESSURE;
      const zone = getZone();
      const jitterMag = zone === 'critical' ? 0.06 : zone === 'warning' ? 0.025 : 0;
      const jitter = jitterMag * Math.sin(state.time * 48);
      const needleAngle = startAngle + ratio * totalArc + jitter;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + Math.cos(needleAngle) * (radius - 12),
        y + Math.sin(needleAngle) * (radius - 12)
      );
      ctx.lineWidth = 3;
      ctx.strokeStyle = getZoneColor();
      ctx.stroke();

      // Center cap
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();

      // Percentage readout
      ctx.fillStyle = getZoneColor();
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(pressure)}%`, x, y + radius * 0.48);

      ctx.restore();
    }

    return {
      state,
      getZone,
      setVenting,
      applyDeliveryRelief,
      addPressure,
      reset,
      hitTest,
      update,
      render,
    };
  }

  return { create };
})();
