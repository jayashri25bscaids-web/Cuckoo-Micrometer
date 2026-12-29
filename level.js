const LEVEL_CONFIGS = Object.freeze([
  {
    id: 1,
    name: 'Tutorial: Escapement Awakening',
    targetScore: 100,
    timeLimit: 90,
    deliveriesRequired: 3,
    toleranceMm: 0.75,
    stationaryPendulums: true,
    cuckooWeights: false,
    gearsActive: false,
    pressureRate: 0.75,
    gearSpeed: 0,
    difficulty: 'Tutorial',
  },
  {
    id: 2,
    name: 'Brass Pendulum',
    targetScore: 180,
    timeLimit: 95,
    deliveriesRequired: 4,
    toleranceMm: 0.55,
    stationaryPendulums: false,
    pendulumAmplitude: 0.2,
    cuckooWeights: 1,
    cuckooWeightSpeed: 55,
    gearsActive: false,
    pressureRate: 1.25,
    gearSpeed: 1.0,
    difficulty: 'Normal',
  },
  {
    id: 3,
    name: 'Chime Calibration',
    targetScore: 260,
    timeLimit: 100,
    deliveriesRequired: 5,
    routes: { A: 2, B: 3 },
    toleranceMm: 0.45,
    stationaryPendulums: false,
    pendulumCount: 2,
    pendulumAmplitude: 0.24,
    pendulumFrequency: 1.4,
    cuckooWeights: 1,
    cuckooWeightSpeed: 65,
    gearsActive: true,
    pressureRate: 1.5,
    gearSpeed: 1.45,
    difficulty: 'Moderate',
  },
  {
    id: 4,
    name: 'Mainspring Tension',
    targetScore: 350,
    timeLimit: 105,
    deliveriesRequired: 5,
    routes: { A: 2, B: 2 },
    bridgeMode: 'dual',
    toleranceMm: 0.35,
    stationaryPendulums: false,
    pendulumCount: 2,
    pendulumAmplitude: 0.28,
    pendulumFrequency: 1.6,
    cuckooWeights: 1,
    cuckooWeightSpeed: 75,
    gearsActive: true,
    gearSpeed: 0.75,
    safeWindowRatio: 0.78,
    pressureRate: 1.8,
    difficulty: 'Hard',
  },
  {
    id: 5,
    name: 'Grand Cuckoo Master',
    targetScore: 500,
    timeLimit: 120,
    pressureRate: 2.1,
    gearSpeed: 2.0,
    difficulty: 'Expert',
  },
]);

const LevelProgressManager = (() => {
  const STORAGE_KEY = 'cuckoo_micrometer_progress';

  function createDefaultProgress() {
    return {
      unlockedLevels: [1],
      completedLevels: [],
      bestScores: {},
    };
  }

  let progress = loadProgress();

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlockedLevels: Array.isArray(parsed.unlockedLevels) && parsed.unlockedLevels.length > 0
            ? parsed.unlockedLevels
            : [1],
          completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
          bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
        };
      }
    } catch (_) {
      // Ignore storage errors
    }
    return createDefaultProgress();
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function getLevels() {
    return LEVEL_CONFIGS;
  }

  function getLevelConfig(levelId) {
    return LEVEL_CONFIGS.find((lvl) => lvl.id === levelId) || LEVEL_CONFIGS[0];
  }

  function isUnlocked(levelId) {
    return progress.unlockedLevels.includes(levelId);
  }

  function isCompleted(levelId) {
    return progress.completedLevels.includes(levelId);
  }

  function getBestScore(levelId) {
    return progress.bestScores[levelId] || 0;
  }

  function completeLevel(levelId, score = 0) {
    if (!progress.completedLevels.includes(levelId)) {
      progress.completedLevels.push(levelId);
    }

    const prevBest = progress.bestScores[levelId] || 0;
    if (score > prevBest) {
      progress.bestScores[levelId] = score;
    }

    const nextLevelId = levelId + 1;
    if (nextLevelId <= LEVEL_CONFIGS.length && !progress.unlockedLevels.includes(nextLevelId)) {
      progress.unlockedLevels.push(nextLevelId);
    }

    saveProgress();
    return getProgress();
  }

  function resetProgress() {
    progress = createDefaultProgress();
    saveProgress();
    return getProgress();
  }

  function getProgress() {
    return {
      unlockedLevels: [...progress.unlockedLevels],
      completedLevels: [...progress.completedLevels],
      bestScores: { ...progress.bestScores },
    };
  }

  return {
    getLevels,
    getLevelConfig,
    isUnlocked,
    isCompleted,
    getBestScore,
    completeLevel,
    resetProgress,
    getProgress,
  };
})();
