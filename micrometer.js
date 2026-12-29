const MicrometerDial = (() => {
  const DEFAULT_MIN_MM = 0;
  const DEFAULT_MAX_MM = 25;
  const MM_PER_REV = 5;

  function create(options = {}) {
    const state = {
      x: options.x ?? 220,
      y: options.y ?? 270,
      radius: options.radius ?? 95,
      minMm: options.minMm ?? DEFAULT_MIN_MM,
      maxMm: options.maxMm ?? DEFAULT_MAX_MM,
      valueMm: options.valueMm ?? 0,
      targetMm: options.targetMm ?? 12.5,
      toleranceMm: options.toleranceMm ?? 0.25,
      isDragging: false,
      lastAngle: 0,
      isHovered: false,
      isSelected: false,
    };

    function clampMm(mm) {
      if (typeof GameUtils !== 'undefined') {
        return GameUtils.clamp(mm, state.minMm, state.maxMm);
      }
      return Math.min(Math.max(mm, state.minMm), state.maxMm);
    }

    function valueToAngle(mm) {
      return ((mm / MM_PER_REV) * Math.PI * 2) - Math.PI / 2;
    }

    function setValue(mm) {
      state.valueMm = clampMm(mm);
      return state.valueMm;
    }

    function setTarget(mm) {
      state.targetMm = clampMm(mm);
      return state.targetMm;
    }

    function adjustBy(deltaMm) {
      return setValue(state.valueMm + deltaMm);
    }

    function isAligned() {
      return Math.abs(state.valueMm - state.targetMm) <= state.toleranceMm;
    }

    function hitTest(px, py) {
      const dist = typeof GameUtils !== 'undefined'
        ? GameUtils.distance(px, py, state.x, state.y)
        : Math.hypot(px - state.x, py - state.y);
      return dist <= state.radius + 14;
    }

    function startDrag(px, py) {
      state.isDragging = true;
      state.lastAngle = Math.atan2(py - state.y, px - state.x);
    }

    function dragTo(px, py, fine = false) {
      if (!state.isDragging) return;
      const angle = Math.atan2(py - state.y, px - state.x);
      let deltaAngle = angle - state.lastAngle;

      // Wrap-around handling for smooth clockwise/anticlockwise rotation
      if (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2;
      if (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2;

      state.lastAngle = angle;
      const sensitivity = fine ? 0.25 : 1.0;
      const deltaMm = (deltaAngle / (Math.PI * 2)) * MM_PER_REV * sensitivity;
      adjustBy(deltaMm);
    }

    function endDrag() {
      state.isDragging = false;
    }

    function handleWheel(direction, fine = false) {
      const step = fine ? 0.05 : 0.25;
      adjustBy(-direction * step);
    }

    function handleKeyStep(dx, dy, fine = false) {
      const step = fine ? 0.05 : 0.25;
      const delta = dx !== 0 ? dx : -dy;
      adjustBy(delta * step);
    }

    function render(ctx) {
      const { x, y, radius, valueMm, targetMm, isSelected, isHovered } = state;
      const currentAngle = valueToAngle(valueMm);
      const targetAngle = valueToAngle(targetMm);
      const aligned = isAligned();

      ctx.save();

      // Lead screw connector extending rightwards from the dial hub
      const screwTravel = (valueMm / state.maxMm) * 48;
      const screwY = y;
      const screwStartX = x + radius * 0.65;
      const screwLength = 75 + screwTravel;

      ctx.fillStyle = '#334155';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 2;
      ctx.fillRect(screwStartX, screwY - 9, screwLength, 18);
      ctx.strokeRect(screwStartX, screwY - 9, screwLength, 18);

      // Lead screw threads
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      ctx.lineWidth = 1.5;
      for (let tx = screwStartX + 8; tx < screwStartX + screwLength - 6; tx += 8) {
        ctx.beginPath();
        ctx.moveTo(tx, screwY - 8);
        ctx.lineTo(tx - 3, screwY + 8);
        ctx.stroke();
      }

      // Outer dial ring
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.lineWidth = isSelected ? 3.5 : isHovered ? 2.5 : 2;
      ctx.strokeStyle = aligned
        ? '#22c55e'
        : isSelected
          ? '#f59e0b'
          : isHovered
            ? 'rgba(248, 250, 252, 0.65)'
            : 'rgba(148, 163, 184, 0.4)';
      ctx.stroke();

      // Graduated rim ticks
      const tickCount = 50;
      for (let i = 0; i < tickCount; i++) {
        const a = (i / tickCount) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 5 === 0;
        const rInner = radius * (isMajor ? 0.78 : 0.86);
        const rOuter = radius * 0.94;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * rInner, y + Math.sin(a) * rInner);
        ctx.lineTo(x + Math.cos(a) * rOuter, y + Math.sin(a) * rOuter);
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.strokeStyle = isMajor ? 'rgba(248, 250, 252, 0.75)' : 'rgba(148, 163, 184, 0.4)';
        ctx.stroke();
      }

      // Rim target marker dot
      const targetDotX = x + Math.cos(targetAngle) * (radius - 6);
      const targetDotY = y + Math.sin(targetAngle) * (radius - 6);
      ctx.beginPath();
      ctx.arc(targetDotX, targetDotY, 6, 0, Math.PI * 2);
      ctx.fillStyle = aligned ? '#22c55e' : '#f59e0b';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Dial pointer needle
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(
        x + Math.cos(currentAngle) * (radius * 0.72),
        y + Math.sin(currentAngle) * (radius * 0.72)
      );
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#f8fafc';
      ctx.stroke();

      // Center hub
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();

      // Digital millimeter readout
      const readoutW = 104;
      const readoutH = 28;
      const readoutX = x - readoutW / 2;
      const readoutY = y + radius + 16;

      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.strokeStyle = aligned ? '#22c55e' : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(readoutX, readoutY, readoutW, readoutH);
      ctx.strokeRect(readoutX, readoutY, readoutW, readoutH);

      ctx.fillStyle = aligned ? '#4ade80' : '#f8fafc';
      ctx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${valueMm.toFixed(2)} mm`, x, readoutY + readoutH / 2);

      ctx.restore();
    }

    return {
      state,
      setValue,
      setTarget,
      adjustBy,
      isAligned,
      hitTest,
      startDrag,
      dragTo,
      endDrag,
      handleWheel,
      handleKeyStep,
      render,
    };
  }

  return { create };
})();
