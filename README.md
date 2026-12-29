# Cuckoo Micrometer

A precision clockwork calibration game built with vanilla HTML5 Canvas, CSS, and JavaScript (no build step required).

## Controls

- **Drag Dial / Scroll Wheel / Arrow Keys / WASD**: Adjust the selected micrometer dial (millimeter readout).
- **Hold `Shift`**: Fine-step precision adjustment.
- **`Tab` / `Shift + Tab`**: Cycle between micrometer stations.
- **Hold `V` (or click Pressure Gauge)**: Vent excess steam pressure.
- **`Esc` / `P`**: Pause / Resume game.
- **`R`**: Restart current level.
- **`M`**: Return to Main Menu.
- **`Enter` / `Space`**: Start game, advance to next level, or retry on Game Over.

## Rules & Mechanics

1. **Calibration**: Align each micrometer dial to its rim target marker within the level's millimeter tolerance (`±0.75 mm` in Level 1 down to `±0.35 mm` in Level 4).
2. **Marble Delivery**: Guide marbles from the upper lofts across calibrated bridges into the emerald goal cups.
3. **Pressure Management**:
   - Pressure rises continuously based on the level's `pressureRate`.
   - **Misaligned Landings**: Landing on an unaligned bridge triggers a `+3` pressure spike.
   - **Delivery Relief**: Delivering a marble relieves `28%` pressure.
   - **Redline**: Reaching `100%` pressure causes Game Over.
4. **Level Progression**:
   - **Level 1 (Tutorial)**: Stationary pendulum, no cuckoo weights, `±0.75 mm` tolerance, 3 deliveries, 90s.
   - **Level 2 (Brass Pendulum)**: Gentle moving pendulum, 1 slow cuckoo weight, `±0.55 mm` tolerance, 4 deliveries, 95s.
   - **Level 3 (Chime Calibration)**: Two slow pendulums, dual routes (`A: 2, B: 3`), `±0.45 mm` tolerance, 5 deliveries, 100s.
   - **Level 4 (Mainspring Tension)**: Slow rotating gears with 78% safe alignment window, dual bridges, dual routes (`A: 2, B: 2`), `±0.35 mm` tolerance, 5 deliveries, 105s.
   - **Level 5 (Grand Cuckoo Master)**: Final restoration challenge.

## File Structure

- `index.html` — Responsive 16:9 (`960×540`) canvas container, glassmorphic overlays, and deferred script tags.
- `style.css` — Layout, glassmorphism, HUD/menu styling, and level selection grid.
- `util.js` — `GameUtils` math, interpolation, distance, angle, and `MM:SS` formatting helpers.
- `audio.js` — `SoundEngine` Web Audio API synthesizer with `localStorage` volume/mute persistence.
- `level.js` — `LEVEL_CONFIGS` and `LevelProgressManager` (`localStorage` unlock/completion/best-score tracking).
- `input.js` — `InputManager` for pointer drag/wheel, repeat-prevented keyboard, `Shift` fine steps, `Tab` cycling, and `V` venting.
- `micrometer.js` — `MicrometerDial` interactive dial, rim target dot, lead screw, and digital `mm` readout.
- `bridge.js` — `BridgeManager` for single, dual, and interconnected bridges with safe-window timing bar.
- `pendulum.js` — `PendulumManager` for stationary/harmonic pendulums, trails, and marble collisions.
- `cuckooWeight.js` — `CuckooWeightManager` for cyclic vertical weights, bridge obstruction, and marble deflection.
- `marble.js` — `MarbleManager` for gravity, rolling, trails, loft spawning, and world collisions.
- `pressure.js` — `PressureGauge` with safe/warning/critical zones, needle jitter, venting, and redline failure.
- `environment.js` — `GameEnvironment` for level-themed backdrops, platforms, lofts, goal cups, and rotating gears.
- `game.js` — `Game` state machine, DPR-aware `requestAnimationFrame` loop, HUD, overlays, and restoration sequence.
