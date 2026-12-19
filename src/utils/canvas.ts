import type { SnowOptions } from '../types.js';
import { type Flake, sampleFlake } from './physics.js';

const TAU = 2 * Math.PI;

function crystal(ctx: CanvasRenderingContext2D, radius: number, tilt: number) {
  ctx.rotate(tilt);
  ctx.scale(0.78 + 0.22 * Math.cos(tilt * 2), 1);
  ctx.lineWidth = Math.max(0.75, radius * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let ray = 0; ray < 6; ray++) {
    ctx.moveTo(0, 0);
    ctx.lineTo(0, radius);
    ctx.moveTo(-radius * 0.25, radius * 0.77);
    ctx.lineTo(0, radius * 0.52);
    ctx.lineTo(radius * 0.25, radius * 0.77);
    ctx.rotate(TAU / 6);
  }
  ctx.stroke();
}

export function makeSpots(ctx: CanvasRenderingContext2D, colors: string[]) {
  // Canvas validates CSS colors here, before any changes to the current frame.
  return colors.map(color => {
    const spot = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    spot.addColorStop(0, color);
    spot.addColorStop(0.32, color);
    spot.addColorStop(1, 'transparent');
    return spot;
  });
}

export function paint(ctx: CanvasRenderingContext2D, field: Flake[], options: SnowOptions,
                      time: number, softSpots: CanvasGradient[]) {
  const ratio = options.pixelRatio ?? 1;
  const width = ctx.canvas.width / ratio;
  const height = ctx.canvas.height / ratio;
  const { colors, snowflakeTypes, minSize, maxSize } = options;
  ctx.save();
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  for (const flake of field) {
    const { x, y, rotation, alpha, trailX, trailY } = sampleFlake(flake, options, time, width, height);
    const tint = Math.floor(flake.tint * colors.length);
    const color = colors[tint];
    const type = snowflakeTypes[Math.floor(flake.shape * snowflakeTypes.length)];
    const size = minSize + (maxSize - minSize) * flake.depth ** 1.6;
    const radius = Math.max(minSize, Math.min(maxSize, size * flake.scale));
    ctx.globalAlpha = alpha;
    if (options.depthOfField && flake.depth > 0.86) {
      // Soft discs in the near field. Reuse gradients in local coordinates.
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(radius * 2.15, radius * 2.15);
      ctx.globalAlpha *= 0.5;
      ctx.fillStyle = softSpots[tint];
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    } else if (options.blizzardMode) {
      // Approximate the distance covered during a short camera exposure.
      ctx.strokeStyle = color;
      ctx.globalAlpha *= 0.82;
      ctx.lineWidth = radius * 1.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - trailX * options.speed / 52, y - trailY * options.speed / 52);
      ctx.stroke();
    } else if (type === 'flake' && (radius >= 2.15 || snowflakeTypes.length === 1)) {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = color;
      crystal(ctx, radius * 1.65, rotation);
      ctx.restore();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}
