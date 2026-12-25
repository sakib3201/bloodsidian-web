// Draws moments of the opening into .shots/film-*.png, on a computer's and a phone's screen. Needs a built site on PORT.
import { chromium, devices } from 'playwright';
const base = `http://localhost:${process.env.PORT ?? 4321}`;
const moments = (process.argv[2] ?? '0.9,1.6,2.05,2.3,2.6,3.0,3.5,9').split(',');
const browser = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] });
await Promise.all(
	[['wide', { viewport: { width: 1280, height: 800 } }], ['phone', { ...devices['iPhone 13'], defaultBrowserType: undefined }]].map(async ([name, options]) => {
		const page = await browser.newPage(options);
		page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && console.log(name, m.text()));
		page.on('pageerror', (e) => console.log(name, e.message));
		for (const at of moments) {
			await page.goto(`${base}/?at=${at}`);
			await page.waitForSelector('[data-film=playing]', { state: 'attached', timeout: 15000 }).catch(() => console.log(name, at, 'does not play'));
			await page.screenshot({ path: `.shots/film-${name}-${at}.png` });
		}
	}),
);
await browser.close();
