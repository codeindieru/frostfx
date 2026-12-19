import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { ParticleSystem, SnowParticleSystem, SNOW_PRESETS } from 'frostfx';
import { withDemo } from '../scripts/browser.mjs';

test('both package entry points expose the original constructors', () => {
  const cjs = createRequire(import.meta.url)('frostfx');
  assert.equal(ParticleSystem, SnowParticleSystem);
  assert.equal(cjs.ParticleSystem, cjs.SnowParticleSystem);
  assert.deepEqual(cjs.SNOW_PRESETS, SNOW_PRESETS);
});

test('the compiled browser demo and Canvas API', async t => {
  await withDemo(async page => {
    await t.test('reduced motion, playback, presets and a narrow screen', async () => {
      const play = page.locator('#play');
      assert.equal(await play.textContent(), 'Play');
      await play.click();
      assert.equal(await play.textContent(), 'Pause');
      await play.click();
      for (const [name, preset] of Object.entries(SNOW_PRESETS)) {
        await page.locator('[data-preset=' + name + ']').click();
        assert.equal(await page.locator('#particleCount').inputValue(), String(preset.particleCount));
      }
      await page.locator('#background').click();
      assert.equal(await page.locator('#winter').isVisible(), false);
      await page.setViewportSize({ width: 360, height: 800 });
      await page.waitForFunction(() => document.querySelector('#snow').width <= 360);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= 360));
    });

    await t.test('real crystals fill the canvas, repeat and clear', async () => {
      const results = await page.evaluate(async () => {
        const { ParticleSystem } = await import('./dist/index.js');
        const canvas = document.createElement('canvas');
        canvas.width = 800;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const snow = new ParticleSystem(ctx, {
          seed: 42, loop: true, lifetime: 6, snowflakeTypes: ['flake'],
          depthOfField: false, colors: ['rgba(220, 235, 255, .8)'],
        });
        const visible = (y, h) => ctx.getImageData(0, y, 800, h).data.some(x => x > 0);
        const snapshot = () => canvas.toDataURL();
        snow.renderAt(0);
        const first = snapshot();
        const coverage = [0, 360, 720].every(y => visible(y, 360));
        snow.renderAt(1.5);
        const moved = snapshot() !== first;
        snow.renderAt(6);
        const seamless = snapshot() === first;
        snow.setOptions({ particleCount: 0 });
        snow.renderAt();
        const empty = !visible(0, 1080);
        snow.setOptions({ particleCount: 12 });
        snow.start();
        snow.start();
        const running = snow.isRunning() && snow.getParticleCount() === 12;
        snow.pause();
        const paused = !snow.isRunning() && visible(0, 1080);
        snow.stop();
        const cleared = snow.getParticleCount() === 0 && !visible(0, 1080);
        return { coverage, moved, seamless, empty, running, paused, cleared };
      });
      for (const [key, value] of Object.entries(results)) assert(value, key);
    });

    await t.test('stable timing, live updates and invalid input', async () => {
      const checks = await page.evaluate(async () => {
        const { ParticleSystem } = await import('./dist/index.js');
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        const snow = new ParticleSystem(ctx, { seed: 3, particleCount: 60, pixelRatio: 2 });
        const frame = () => canvas.toDataURL();
        const afterOneSecond = fps => {
          for (let i = 0; i <= fps; i++) snow.renderAt(i / fps);
          return frame();
        };
        const stable = afterOneSecond(60) === afterOneSecond(120);
        const before = frame();
        snow.setOptions({ wind: -0.5, speed: 2 });
        snow.renderAt();
        const continuous = before === frame();
        const invalid = [{ colors: [] }, { colors: ['?'] }, { particleCount: -1 }, { lifetime: 0 }];
        const rejected = invalid.every(options => {
          try { snow.setOptions(options); } catch { return true; }
          return false;
        });
        snow.renderAt(2);
        return { stable, continuous, rejected, alive: before !== frame() };
      });
      for (const [key, value] of Object.entries(checks)) assert(value, key);
    });
  });
});
