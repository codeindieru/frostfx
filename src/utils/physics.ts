import type { SnowOptions } from '../types.js';

const TAU = Math.PI * 2;

export function createField(seed: number, count: number) {
  // A local PRNG keeps a layout reproducible without changing Math.random.
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  return Array.from({ length: count }, () => {
    const depth = random() ** 2;
    return {
      x: random(), y: random(), depth, birth: random(),
      offsetX: 0, offsetY: 0, offsetRotation: 0,
      phase: random() * TAU, spin: random() * 1.8 - 0.9,
      drift: random() - 0.5, fall: 0.75 + random() * 0.55,
      scale: 0.75 + random() * 0.5, shape: random(), tint: random(),
    };
  });
}

export type Flake = ReturnType<typeof createField>[number];

function wrap(value: number, span: number) {
  // Wrap only once the entire flake has left the canvas.
  const margin = 24;
  const period = span + margin * 2;
  return value - Math.floor((value + margin) / period) * period;
}

function smooth(value: number) {
  const x = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}

// Sample trajectories in seconds, so skipping frames never changes the path.
// Each flake is reborn at zero opacity, staggered across the whole field.
export function sampleFlake(flake: Flake, options: SnowOptions, time: number,
                            width: number, height: number) {
  const { lifetime, speed, wind, blizzardMode } = options;
  const { depth, phase, drift } = flake;
  const elapsed = time + flake.birth * lifetime;
  const cycle = Math.floor(elapsed / lifetime);
  const age = elapsed - cycle * lifetime;
  const shift = options.loop ? 0 : cycle;
  const fade = Math.min(0.65, lifetime * 0.15);
  const visibility = smooth(Math.min(age, lifetime - age) / fade);

  // The field shares a gust, with a delayed response across the screen.
  // Whole harmonics make the gust periodic for fixed-duration recordings.
  const front = time * TAU / lifetime - flake.x * 1.9 - flake.y * 0.6;
  const gust = Math.sin(front) + 0.27 * Math.sin(front * 2 + 0.8);
  const swing = age * (1.35 + drift * 0.8) + phase;
  const flutter = Math.sin(swing) + 0.22 * Math.sin(2.4 * swing + phase);
  const parallax = 0.38 + depth * 1.45;
  const vx = (wind * (blizzardMode ? 330 : 225) + drift * 22) * parallax;
  const vy = (52 + 100 * options.gravity) * flake.fall * parallax;
  const gustSize = blizzardMode ? 52 : 11 + 22 * Math.abs(wind);
  const dx = vx * age + parallax * (gustSize * gust + flutter * (blizzardMode ? 3 : 8));
  const lift = blizzardMode ? 14 : 3.5;
  const dy = vy * age + parallax * (lift * Math.sin(swing * 1.7) + gust * 3);
  const x = wrap((flake.x + shift * (0.53 + drift)) * width + dx * speed + flake.offsetX, width);
  const y = wrap((flake.y + shift * 0.618) * height + dy * speed + flake.offsetY, height);
  const rotation = phase + flake.spin * age * speed + flake.offsetRotation;
  const alpha = visibility * (0.58 + 0.42 * Math.sin(depth * 2.3))
    * (0.91 + 0.09 * Math.cos(2 * rotation));
  // The streaks follow the local gust and upward eddies in a blizzard.
  const gustVelocity = (Math.cos(front) + 0.54 * Math.cos(front * 2 + 0.8)) * TAU / lifetime;
  const trailX = vx + parallax * gustSize * gustVelocity;
  const trailY = vy + parallax * lift * 1.7 * (1.35 + drift * 0.8) * Math.cos(swing * 1.7);
  return { x, y, rotation, alpha, trailX, trailY };
}
