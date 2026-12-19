# FrostFX

Layered snowfall for Canvas 2D. Small distant flakes drift behind rotating crystals and soft, out-of-focus snow. Built with TypeScript and no runtime dependencies.

![FrostFX rendering snow over a moonlit mountain cabin](./docs/snowfall.gif)

The snow in this loop comes from the **Regular** preset in [the playground](./demo.html). The cabin is a separate, static illustration. Toggle **Scenery** in the playground to see the particles alone.

## Try it locally

Use Node.js 22 and npm. From the repository root, run

```sh
npm ci
npm run demo
```

Open [localhost:8080/demo.html](http://127.0.0.1:8080/demo.html) and switch between light snow, regular snowfall and a blizzard. Adjust the wind in either direction, change the speed, or pause on a frame. The playground starts paused when the browser requests reduced motion.

## Add snow to a page

This README describes the source branch. The published `frostfx@1.0.0` predates the new renderer. Run `npm run build` and copy `dist/index.js` alongside your HTML to try this version without a bundler.

```html
<style>
  body { background: #102037; }
  #snow { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; }
</style>
<canvas id="snow" aria-hidden="true"></canvas>
<script type="module">
  import { ParticleSystem } from './index.js';

  const canvas = document.querySelector('#snow');
  const snow = new ParticleSystem(canvas.getContext('2d'));
  snow.usePreset('regular');

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * pixelRatio);
    canvas.height = Math.round(canvas.clientHeight * pixelRatio);
    snow.setOptions({ pixelRatio });
  }

  resize();
  window.addEventListener('resize', resize);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const syncMotion = () => motion.matches ? snow.stop() : snow.start();
  motion.addEventListener('change', syncMotion);
  syncMotion();
</script>
```

Use a dedicated transparent canvas. FrostFX clears it on every frame. When unmounting a component, call `snow.stop()` and remove your event listeners.

For a local npm installation, run `npm pack` in this repository and install the resulting tarball in the consuming project. Both ES modules and CommonJS are supported.

```js
import { ParticleSystem, SNOW_PRESETS } from 'frostfx';

const snow = new ParticleSystem(ctx, { ...SNOW_PRESETS.light, wind: -0.12 });
snow.start();
```

## Controls

| Method | Effect |
| --- | --- |
| `usePreset('light' \| 'regular' \| 'blizzard')` | Apply a full set of weather parameters. |
| `setOptions({ wind: -0.2, speed: 1.5 })` | Update selected options. Negative wind blows left. |
| `setBlizzardMode(true)` | Enable stronger gusts and motion streaks. Use the blizzard preset for its density and wind as well. |
| `start()` / `pause()` | Play or freeze the current frame. Repeated starts are safe. |
| `stop()` / `reset()` | Clear the canvas and rewind. Only `stop()` cancels playback. |
| `renderAt(seconds)` | Draw a frame using your own clock. Omit the argument to redraw the current time. |
| `getParticleCount()` / `isRunning()` | Read the current field size and playback state. |

### Options

The constructor and `setOptions()` accept a partial `SnowOptions` object.

| Option | Default | Meaning |
| --- | --- | --- |
| `particleCount` | `360` | Number of particles across all depth layers, including fading flakes. |
| `wind`, `gravity` | `0.08`, `0.1` | Horizontal drift and vertical pull. |
| `speed` | `1` | Motion multiplier. Use `pause()` to freeze time. |
| `minSize`, `maxSize` | `0.55`, `5` | Base radius range in CSS pixels. Crystals and blurred discs extend beyond it. |
| `size` | `5` | Shorthand for `maxSize` when no explicit maximum is provided. |
| `colors` | Three near-whites | Non-empty array of CSS colors, including RGBA. |
| `snowflakeTypes` | `['circle', 'flake']` | Shapes in focus. Small distant flakes simplify to dots in mixed mode. |
| `depthOfField` | `true` | Soften flakes close to the camera. |
| `blizzardMode` | `false` | Switch to wind-driven streaks. |
| `pixelRatio` | `1` | Canvas pixels per CSS pixel. Match your backing-store scale. |
| `seed` | Random | Use a fixed integer for a repeatable layout. |
| `lifetime` | `12` | Seconds per particle life, with staggered fade-in and fade-out. |
| `loop` | `false` | Repeat the same field every `lifetime` seconds. |

### Game loops and recordings

Skip `start()` when using an external clock. Given a fixed canvas size and settings, each frame depends on elapsed seconds, regardless of how many frames have been drawn.

```js
const snow = new ParticleSystem(ctx, { seed: 2026, lifetime: 6, loop: true });
snow.renderAt(1.5); // seconds
```

## Contributing

Run the following commands after `npm ci`.

```sh
npx playwright install chromium
npm test
npm run preview
```

The tests exercise the packaged entry points, the demo and the Canvas renderer in Chromium. `npm run preview` rebuilds the package and records the actual playground at 864 × 360 and 25 fps. It checks that the frame at six seconds matches the first pixel for pixel, then writes 150 frames to `docs/snowfall.gif`. Regenerate the GIF when the visual output changes.

For visual issues, include a screenshot or recording, the browser, canvas dimensions, pixel ratio and the options used. A fixed seed makes motion bugs easier to reproduce.

## License

[MIT](./LICENSE)
