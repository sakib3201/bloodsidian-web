// Records the moving pictures of the READMEs off screen: the homepage into docs/home.gif here, and the app, as it runs in the demo,
// into docs/images/demo.gif of ../bloodsidian. Needs a built site, ffmpeg and a graphics chip: node tools/gifs.mjs [home] [app]
import path from 'node:path';
import { chromium } from 'playwright';
import { hand, recorder } from './record.mjs';
import { serve } from './serve.mjs';

const here = path.resolve(import.meta.dirname, '..');
const wanted = process.argv.slice(2);
const { base, server } = await serve();
const browser = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] });
const record = recorder(browser, base);

if (!wanted.length || wanted.includes('home')) {
	await record('/', () => {}, async (page) => {
		await page.waitForTimeout(9000);
		for (const scene of ['text', 'code', 'veins', 'weight', 'ending']) {
			await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'smooth' }), scene);
			await page.waitForTimeout(scene === 'ending' ? 1700 : 3400);
		}
		const go = await page.locator('[data-go]').boundingBox();
		await page.mouse.move(go.x + 60, go.y + 30);
		await page.mouse.move(go.x + go.width - 60, go.y + 70, { steps: 40 });
		await page.waitForTimeout(700);
	}, path.join(here, 'docs/home.gif'), { rate: 10, wide: 760, colours: 64, dither: true });
}

if (!wanted.length || wanted.includes('app')) {
	await record('/demo/', async (page) => {
		await page.waitForFunction(() => window.demo);
		await hand(page);
		await page.mouse.move(700, 560);
		await page.waitForTimeout(500);
	}, async (page) => {
		const go = (x, y, steps = 24) => page.mouse.move(x, y, { steps });
		const rest = (ms) => page.waitForTimeout(ms);
		const down = async (far) => {
			for (let i = 0; i < 24; i++) {
				await page.mouse.wheel(0, far / 24);
				await rest(16);
			}
			await rest(300);
		};
		await rest(700);
		await go(626, 469);
		await page.mouse.down();
		await go(712, 469, 50);
		await page.mouse.up();
		await rest(1100);
		// The diagram builds itself.
		await down(800);
		await go(1107, 408);
		await page.mouse.click(1107, 408);
		await rest(4200);
		// The code change goes on to its second step.
		await down(1100);
		await go(445, 460);
		await rest(200);
		await page.mouse.click(445, 460);
		await rest(2200);
		await page.locator('[data-press=graph]').click();
		await rest(1800);
	}, path.join(here, '../bloodsidian/docs/images/demo.gif'), { rate: 12, wide: 900, colours: 64, dither: true });
}
await browser.close();
server.close();
