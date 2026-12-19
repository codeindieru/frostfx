/**
 * FrostFX - Library for creating snow effects
 * @packageDocumentation
 */

// Export main types
export * from './types.js';

// Export constants and presets
export * from './constants.js';

// Export main particle system class
export { SnowParticleSystem as ParticleSystem } from './systems/SnowParticleSystem.js';

// Backward compatibility with the old name
export { SnowParticleSystem } from './systems/SnowParticleSystem.js';
