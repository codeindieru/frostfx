import { writeFile } from 'node:fs/promises';
import { withDemo } from './browser.mjs';

await withDemo(async page => {
  await page.route('**/gifenc.js', route => route.fulfill({
    path: 'node_modules/gifenc/dist/gifenc.esm.js', contentType: 'text/javascript',
  }));
  await page.addStyleTag({ content: '#scene { width: 864px; height: 360px }' });
  await page.waitForFunction(() => document.querySelector('#snow').width === 864);

  // Encode next to the canvas. Only the finished GIF crosses the browser boundary.
  const { dataURL, frames } = await page.evaluate(async () => {
    const { snow, duration } = await import('./demo/playground.js');
    const { GIFEncoder, quantize } = await import('./gifenc.js');
    const canvas = document.querySelector('#snow');
    const { width, height } = canvas;
    const fps = 25;
    const frames = duration * fps;
    const gif = GIFEncoder();
    const previous = new Uint8Array(width * height);
    const surface = new OffscreenCanvas(width, height);
    const ctx = surface.getContext('2d', { willReadFrequently: true });
    const backdrop = await createImageBitmap(document.querySelector('#winter'), {
      resizeWidth: width, resizeHeight: height, resizeQuality: 'high',
    });

    // Diffuse the backdrop's quantization error once. Repeating the same
    // correction under the moving snow avoids noise flickering between frames.
    const corrections = new Int8Array(width * height * 3);
    const lookup = new Uint8Array(1 << 24);
    const clamp = value => Math.max(0, Math.min(255, value));
    function findColor(r, g, b) {
      const key = (r << 16) | (g << 8) | b;
      if (lookup[key]) return lookup[key] - 1;
      let best = Infinity;
      let index = 0;
      for (let i = 0; i < palette.length - 1; i++) {
        const color = palette[i];
        const d = (r - color[0]) ** 2 + (g - color[1]) ** 2 + (b - color[2]) ** 2;
        if (d < best) {
          index = i;
          best = d;
        }
      }
      lookup[key] = index + 1;
      return index;
    }

    function dither(background) {
      const stride = 3 * width;
      const errors = new Float32Array(stride * (height + 1));
      for (let i = 0, j = 0, k = 0; i < previous.length; i++, j += 4, k += 3) {
        const rgb = [];
        for (let c = 0; c < 3; c++) {
          corrections[k + c] = Math.round(Math.max(-10, Math.min(10, errors[k + c])));
          rgb.push(clamp(background[j + c] + corrections[k + c]));
        }
        const color = palette[findColor(...rgb)];
        for (let c = 0; c < 3; c++) {
          const value = (rgb[c] - color[c]) / 16;
          const p = k + c;
          if (i % width !== width - 1) {
            errors[p + 3] += value * 7;
            errors[p + stride + 3] += value;
          }
          if (i % width) errors[p + stride - 3] += value * 3;
          errors[p + stride] += value * 5;
        }
      }
    }

    let palette, first;
    ctx.drawImage(backdrop, 0, 0);
    const background = ctx.getImageData(0, 0, width, height).data;
    for (let frame = 0; frame <= frames; frame++) {
      snow.renderAt(frame / fps);
      ctx.drawImage(backdrop, 0, 0);
      ctx.drawImage(canvas, 0, 0);
      const rgba = ctx.getImageData(0, 0, width, height).data;
      if (frame === 0) {
        first = rgba;
        palette = quantize(rgba, 255, { format: 'rgb565' });
        palette.push([0, 0, 0]); // reserved for unchanged pixels
        dither(background);
      }
      if (frame === frames) {
        if (!first.every((v, i) => v === rgba[i])) throw Error('Loop mismatch');
        break; // no duplicate frame at the seam
      }
      const pixels = new Uint8Array(previous.length);
      const transparentIndex = palette.length - 1;
      for (let i = 0, j = 0; i < pixels.length; i++, j += 4) {
        const k = i * 3;
        const color = findColor(clamp(rgba[j] + corrections[k]),
          clamp(rgba[j + 1] + corrections[k + 1]), clamp(rgba[j + 2] + corrections[k + 2]));
        pixels[i] = frame && previous[i] === color ? transparentIndex : color;
        previous[i] = color;
      }
      gif.writeFrame(pixels, width, height, {
        palette: frame ? undefined : palette,
        delay: 1000 / fps, repeat: 0, dispose: 1,
        transparent: frame > 0, transparentIndex,
      });
    }
    gif.finish();
    const reader = new FileReader();
    const dataURL = await new Promise((resolve, reject) => {
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(new Blob([gif.bytes()], { type: 'image/gif' }));
    });
    return { dataURL, frames };
  });

  const bytes = Buffer.from(dataURL.split(',')[1], 'base64');
  await writeFile('docs/snowfall.gif', bytes);
  console.log(frames, 'frames, seamless loop,', bytes.length, 'bytes');
});
