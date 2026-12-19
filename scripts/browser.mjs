import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';

export async function withDemo(run) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1200, height: 840 } });
    const files = {
      '/demo.html': 'text/html',
      '/demo/style.css': 'text/css',
      '/demo/playground.js': 'text/javascript',
      '/dist/index.js': 'text/javascript',
      '/docs/winter.webp': 'image/webp',
    };
    // Serve only the built library and the actual demo assets, without a network server.
    await page.route('**/*', async route => {
      const path = new URL(route.request().url()).pathname;
      if (!Object.hasOwn(files, path)) return route.abort();
      await route.fulfill({ contentType: files[path], body: await readFile('.' + path) });
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    await page.goto('http://localhost/demo.html');
    await page.locator('#winter').evaluate(image => image.decode());
    if (errors.length) throw errors[0];
    await run(page);
    if (errors.length) throw errors[0];
  } finally {
    await browser.close();
  }
}
