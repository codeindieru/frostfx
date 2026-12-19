import type { SnowOptions } from './types.js';

export const DEFAULT_SNOW_OPTIONS: SnowOptions = {
  particleCount: 360,
  gravity: 0.1,
  wind: 0.08,
  lifetime: 12,
  size: 5,
  minSize: 0.55,
  maxSize: 5,
  speed: 1,
  colors: ['#ffffff', '#f3f9ff', '#e4f2ff'],
  snowflakeTypes: ['circle', 'flake'],
  blizzardMode: false,
  depthOfField: true,
};

export const SNOW_PRESETS = {
  light: {
    ...DEFAULT_SNOW_OPTIONS,
    particleCount: 155, speed: 0.68, wind: 0.025, size: 3.2, maxSize: 3.2,
    snowflakeTypes: ['circle'],
  },
  regular: { ...DEFAULT_SNOW_OPTIONS },
  blizzard: {
    ...DEFAULT_SNOW_OPTIONS,
    particleCount: 780, speed: 1.65, wind: 0.42, size: 4, maxSize: 4,
    blizzardMode: true,
  },
} satisfies Record<string, SnowOptions>;

/**
 * @deprecated Legacy per-frame constants kept for existing imports.
 */
export const SNOW_PHYSICS = {
  WIND_CHANGE_RATE: 0.02,
  WIND_CHANGE_INTERVAL: 100,
  WIND_MULTIPLIER_BLIZZARD: 2,
  LIFETIME_DECREASE_RATE: 0.02,
  ROTATION_SPEED: 0.01,
  WAVE_AMPLITUDE: 0.1,
  WAVE_FREQUENCY: 0.01
};
