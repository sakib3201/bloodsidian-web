// Draws moments of the scroll scenes into .shots/NAME-{wide,phone}-*.png. Needs a built site on PORT.
//   node tools/scene-shots.mjs 0,0.4,1 [text,code,veins,speed,weight,ending]
import { chromium, devices } from 'playwright';
const base = `http://localhost:${process.env.PORT ?? 4321}`;
const moments = (process.argv[2] ?? '0,0.2,0.35,0.5,0.75,1').split(',');
const names = (process.argv[3] ?? 'text,code,veins,speed,weight,ending').split(',');
const browser = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] });
await Promise.all(
	[['wide', { viewport: { width: 1280, height: 800 } }], ['phone', { ...devices['iPhone 13'], defaultBrowserType: undefined }]].map(async ([size, options]) => {
		const page = await browser.newPage(options);
		page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall') && console.log(size, m.text()));
		page.on('pageerror', (e) => console.log(size, e.message));
		for (const at of moments) {
			await page.goto(`${base}/?scene=${at}`);
			for (const name of names) {
				await page.locator(`[data-scene=${name}]`).evaluate((e) => scrollTo({ top: scrollY + e.getBoundingClientRect().top, behavior: 'instant' }));
				await page.waitForTimeout(450);
				await page.screenshot({ path: `.shots/${name}-${size}-${at}.png` });
			}
		}
	}),
);
await browser.close();
