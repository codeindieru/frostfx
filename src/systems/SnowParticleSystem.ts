import type { SnowOptions, IParticleSystem } from '../types.js';
import { DEFAULT_SNOW_OPTIONS, SNOW_PRESETS } from '../constants.js';
import { createField, sampleFlake, type Flake } from '../utils/physics.js';
import { makeSpots, paint } from '../utils/canvas.js';

function configure(current: SnowOptions, changes: Partial<SnowOptions>): SnowOptions {
  const next = { ...current, ...changes };
  if (changes.size !== undefined && changes.maxSize === undefined) {
    next.maxSize = changes.size;
    if (changes.minSize === undefined) next.minSize = Math.min(next.minSize, next.maxSize);
  }
  if (!Number.isSafeInteger(next.particleCount) || next.particleCount < 0) {
    throw new RangeError('particleCount must be a non-negative integer');
  }
  if (!next.colors.length || !next.snowflakeTypes.length) {
    throw new RangeError('colors and snowflakeTypes must be non-empty');
  }
  const numbers = [next.gravity, next.wind, next.speed, next.lifetime, next.minSize,
    next.maxSize, next.pixelRatio ?? 1, next.seed ?? 0];
  if (!numbers.every(Number.isFinite) || next.lifetime <= 0 || next.speed < 0 ||
      next.minSize <= 0 || next.maxSize < next.minSize || (next.pixelRatio ?? 1) <= 0) {
    throw new RangeError('Invalid snow parameters');
  }
  return next;
}

/** Snowfall on a dedicated, transparent 2D canvas. */
export class SnowParticleSystem implements IParticleSystem {
  private options: SnowOptions;
  private field: Flake[] = [];
  private softSpots: CanvasGradient[];
  private readonly randomSeed = Math.random() * 4294967296;
  private animationFrameId: number | null = null;
  private lastFrame: number | null = null;
  private time = 0;

  constructor(private readonly context: CanvasRenderingContext2D,
              options: Partial<SnowOptions> = {}) {
    if (!context) throw new Error('SnowParticleSystem: Canvas context is required');
    this.options = configure(DEFAULT_SNOW_OPTIONS, options);
    this.softSpots = makeSpots(context, this.options.colors);
  }

  public setOptions(options: Partial<SnowOptions>): void {
    const next = configure(this.options, options);
    const prev = this.options;
    if (next.colors !== prev.colors) this.softSpots = makeSpots(this.context, next.colors);
    if (next.seed !== prev.seed) {
      this.field = [];
    } else if (this.field.length && (next.speed !== prev.speed || next.wind !== prev.wind ||
        next.gravity !== prev.gravity || next.blizzardMode !== prev.blizzardMode)) {
      // Changing the velocity must not retroactively move existing flakes.
      const { width, height } = this.context.canvas;
      const ratio = next.pixelRatio ?? 1;
      const t = prev.loop ? this.time % prev.lifetime : this.time;
      for (const flake of this.field) {
        const a = sampleFlake(flake, prev, t, width / ratio, height / ratio);
        const b = sampleFlake(flake, next, t, width / ratio, height / ratio);
        flake.offsetX += a.x - b.x;
        flake.offsetY += a.y - b.y;
        flake.offsetRotation += a.rotation - b.rotation;
      }
    }
    this.options = next;
  }

  public usePreset(name: keyof typeof SNOW_PRESETS): void {
    if (!Object.prototype.hasOwnProperty.call(SNOW_PRESETS, name)) {
      console.warn('Unknown snow preset:', name);
      return;
    }
    this.setOptions(SNOW_PRESETS[name]);
  }

  public setBlizzardMode(enabled: boolean): void {
    this.setOptions({ blizzardMode: enabled });
  }

  /** Render one frame on an external clock, without starting an animation. */
  public renderAt(seconds = this.time): void {
    if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('Invalid time');
    this.time = seconds;
    const count = this.options.particleCount;
    if (this.field.length > count) this.field.length = count;
    if (this.field.length < count) {
      const field = createField(this.options.seed ?? this.randomSeed, count);
      for (let i = this.field.length; i < count; i++) this.field.push(field[i]);
    }
    const t = this.options.loop ? seconds % this.options.lifetime : seconds;
    paint(this.context, this.field, this.options, t, this.softSpots);
  }

  private tick = (now: number): void => {
    if (this.lastFrame !== null) {
      this.time += (now - this.lastFrame) / 1000;
    }
    this.lastFrame = now;
    this.animationFrameId = null;
    this.renderAt();
    this.animationFrameId = requestAnimationFrame(this.tick);
  };

  public start(): void {
    if (this.isRunning()) return;
    this.renderAt();
    this.animationFrameId = requestAnimationFrame(this.tick);
  }

  /** Freeze the current frame. Call start() to resume. */
  public pause(): void {
    if (this.animationFrameId !== null) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = null;
    this.lastFrame = null;
  }

  public stop(): void {
    this.pause();
    this.reset();
  }

  public reset(): void {
    this.field = [];
    this.time = 0;
    this.lastFrame = null;
    const ctx = this.context;
    ctx.save();
    ctx.resetTransform();
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  }

  public getParticleCount(): number {
    return this.field.length;
  }

  public isRunning(): boolean {
    return this.animationFrameId !== null;
  }
}
