// Draws moments of a scroll scene into .shots/scene-*.png, on a computer's and a phone's screen. Needs a built site on PORT.
import { chromium, devices } from 'playwright';
const base = `http://localhost:${process.env.PORT ?? 4321}`;
const moments = (process.argv[2] ?? '0,0.1,0.2,0.35,0.5,0.62,0.75,1').split(',');
const browser = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] });
await Promise.all(
	[['wide', { viewport: { width: 1280, height: 800 } }], ['phone', { ...devices['iPhone 13'], defaultBrowserType: undefined }]].map(async ([name, options]) => {
		const page = await browser.newPage(options);
		page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && console.log(name, m.text()));
		page.on('pageerror', (e) => console.log(name, e.message));
		await page.goto(base);
		await page.waitForSelector('[data-scene][data-plays]', { timeout: 15000 });
		for (const at of moments) {
			await page.evaluate((at) => {
				const r = document.querySelector('[data-scene]').getBoundingClientRect();
				scrollTo({ top: scrollY + r.top + at * (r.height - innerHeight), behavior: 'instant' });
			}, Number(at));
			await page.waitForTimeout(700);
			await page.screenshot({ path: `.shots/scene-${name}-${at}.png` });
		}
	}),
);
await browser.close();
