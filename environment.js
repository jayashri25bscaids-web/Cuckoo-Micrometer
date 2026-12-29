const GameEnvironment = (() => {
  const LEVEL_THEMES = [
    { bg: '#0b1120', accent: '#f59e0b' },
    { bg: '#0c1629', accent: '#38bdf8' },
    { bg: '#131129', accent: '#a78bfa' },
    { bg: '#1a121b', accent: '#fb7185' },
    { bg: '#0a1915', accent: '#34d399' },
  ];

  function create(levelId = 1) {
    const theme = LEVEL_THEMES[(levelId - 1) % LEVEL_THEMES.length];

    const platforms = [
      { x: 60, y: 150, width: 160, height: 14 },
      { x: 740, y: 380, width: 160, height: 14 },
      { x: 40, y: 495, width: 880, height: 18 },
    ];

    const lofts = levelId >= 3
      ? [{ x: 140, y: 60 }, { x: 220, y: 60 }]
      : [{ x: 140, y: 60 }];

    const goalCups = [
      { x: 820, y: 356, radius: 24 },
    ];

    const gears = levelId >= 2
      ? [
          { x: 380, y: 380, radius: 42, teeth: 10, angle: 0, speed: 0.9 * (1 + levelId * 0.1) },
          { x: 590, y: 395, radius: 36, teeth: 9, angle: 0.3, speed: -1.1 * (1 + levelId * 0.1) },
        ]
      : [];

    function update(dt) {
      gears.forEach((g) => {
        g.angle += g.speed * dt;
      });
    }

    function renderGear(ctx, gear) {
      const { x, y, radius, teeth, angle } = gear;
      const innerR = radius * 0.82;
      const step = (Math.PI * 2) / teeth;

      ctx.save();
      ctx.translate(x, y);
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
      ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = theme.accent;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = theme.bg;
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    function render(ctx) {
      ctx.save();

      // Level-themed backdrop
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, 960, 540);

      // Upper marble lofts
      lofts.forEach((loft) => {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 2;
        ctx.fillRect(loft.x - 22, loft.y - 26, 44, 28);
        ctx.strokeRect(loft.x - 22, loft.y - 26, 44, 28);
      });

      // Static platforms
      platforms.forEach((p) => {
        ctx.fillStyle = 'rgba(51, 65, 85, 0.9)';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.strokeRect(p.x, p.y, p.width, p.height);
      });

      // Rotating gears
      gears.forEach((g) => renderGear(ctx, g));

      // Emerald goal cups
      goalCups.forEach((cup) => {
        ctx.beginPath();
        ctx.arc(cup.x, cup.y, cup.radius, 0, Math.PI, false);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#10b981';
        ctx.stroke();
      });

      ctx.restore();
    }

    return {
      theme,
      platforms,
      lofts,
      goalCups,
      gears,
      update,
      render,
    };
  }

  return { create };
})();
