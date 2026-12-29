const BridgeManager = (() => {
  const MODES = Object.freeze({
    SINGLE: 'single',
    DUAL: 'dual',
    INTERCONNECTED: 'interconnected',
  });

  function create(mode = MODES.SINGLE, options = {}) {
    const nodes = [];
    const links = [];

    const safeWindow = {
      active: false,
      phase: 0,
      speed: options.gearSpeed ?? 1.0,
      windowStart: 0.35,
      windowEnd: 0.65,
    };

    if (mode === MODES.SINGLE) {
      nodes.push(
        MicrometerDial.create({
          x: 260,
          y: 270,
          radius: 85,
          targetMm: options.targets?.[0] ?? 12.5,
        })
      );
    } else if (mode === MODES.DUAL) {
      nodes.push(
        MicrometerDial.create({
          x: 210,
          y: 270,
          radius: 75,
          targetMm: options.targets?.[0] ?? 10.0,
        }),
        MicrometerDial.create({
          x: 540,
          y: 270,
          radius: 75,
          targetMm: options.targets?.[1] ?? 17.5,
        })
      );
    } else {
      // Interconnected 3-node bridge
      nodes.push(
        MicrometerDial.create({
          x: 185,
          y: 270,
          radius: 68,
          targetMm: options.targets?.[0] ?? 8.5,
        }),
        MicrometerDial.create({
          x: 425,
          y: 210,
          radius: 68,
          targetMm: options.targets?.[1] ?? 14.0,
        }),
        MicrometerDial.create({
          x: 665,
          y: 270,
          radius: 68,
          targetMm: options.targets?.[2] ?? 20.0,
        })
      );
      links.push([0, 1, 0.35], [1, 2, 0.35]);
    }

    function applyInterconnection(sourceIndex, prevValue) {
      if (mode !== MODES.INTERCONNECTED) return;
      const delta = nodes[sourceIndex].state.valueMm - prevValue;
      if (delta === 0) return;

      links.forEach(([a, b, ratio]) => {
        if (a === sourceIndex) {
          nodes[b].adjustBy(delta * ratio);
        } else if (b === sourceIndex) {
          nodes[a].adjustBy(delta * ratio);
        }
      });
    }

    function adjustNode(index, deltaMm) {
      const node = nodes[index];
      if (!node) return;
      const prev = node.state.valueMm;
      node.adjustBy(deltaMm);
      applyInterconnection(index, prev);
    }

    function areAllAligned() {
      return nodes.length > 0 && nodes.every((node) => node.isAligned());
    }

    function isInSafeWindow() {
      if (!safeWindow.active) return true;
      return safeWindow.phase >= safeWindow.windowStart && safeWindow.phase <= safeWindow.windowEnd;
    }

    function update(dt, gearsActive = false) {
      safeWindow.active = Boolean(gearsActive);
      if (safeWindow.active) {
        safeWindow.phase = (safeWindow.phase + dt * 0.45 * safeWindow.speed) % 1;
      }
    }

    function renderBridgeLinks(ctx) {
      if (nodes.length < 2) return;
      ctx.save();
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i].state;
        const b = nodes[i + 1].state;
        const bothAligned = nodes[i].isAligned() && nodes[i + 1].isAligned();

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineWidth = mode === MODES.INTERCONNECTED ? 6 : 4;
        ctx.strokeStyle = bothAligned
          ? 'rgba(34, 197, 94, 0.65)'
          : 'rgba(148, 163, 184, 0.3)';
        ctx.stroke();
      }
      ctx.restore();
    }

    function renderSafeWindowBar(ctx) {
      if (!safeWindow.active) return;

      const barW = 320;
      const barH = 14;
      const barX = (960 - barW) / 2;
      const barY = 44;

      ctx.save();

      // Bar background
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeRect(barX, barY, barW, barH);

      // Green safe-window zone
      const winX = barX + safeWindow.windowStart * barW;
      const winW = (safeWindow.windowEnd - safeWindow.windowStart) * barW;
      ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
      ctx.fillRect(winX, barY + 1, winW, barH - 2);

      // Moving timing marker
      const markerX = barX + safeWindow.phase * barW;
      ctx.fillStyle = isInSafeWindow() ? '#4ade80' : '#f59e0b';
      ctx.fillRect(markerX - 2, barY - 3, 4, barH + 6);

      ctx.restore();
    }

    function render(ctx) {
      renderBridgeLinks(ctx);
      nodes.forEach((node) => node.render(ctx));
      renderSafeWindowBar(ctx);
    }

    return {
      mode,
      nodes,
      safeWindow,
      adjustNode,
      areAllAligned,
      isInSafeWindow,
      update,
      render,
    };
  }

  return {
    MODES,
    create,
  };
})();
