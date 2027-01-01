// Takes the finished name from the film as a picture, for computers without a graphics chip: src/assets/name-{wide,high}.webp. What is empty
// in the film is empty here too, and the edges fade out. Needs a built site and a graphics chip. Run it again when the last picture of
// the film changes, and then compare the sizes below with `.poster` in src/components/Opening.astro.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const { base, server } = await serve();
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] });
for (const [name, width, height, above] of [['wide', 2200, 900, 1.05], ['high', 640, 1385, 1.9]]) {
	// Without motion the film draws its last moment only.
	const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
	await page.addInitScript(() => {
		const real = HTMLCanvasElement.prototype.getContext;
		HTMLCanvasElement.prototype.getContext = function (kind, options) {
			return real.call(this, kind, kind === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options);
		};
	});
	await page.goto(base);
	await page.waitForFunction(() => document.documentElement.dataset.film === 'over');
	await page.waitForTimeout(1500);
	const made = await page.evaluate((above) => {
		const canvas = document.querySelector('[data-opening] canvas');
		const word = document.querySelector('[data-word]');
		const size = parseFloat(getComputedStyle(word).fontSize);
		const line = document.querySelector('[data-stand]').getBoundingClientRect().bottom;
		const top = Math.round(line - above * size);
		const sheet = Object.assign(document.createElement('canvas'), { width: innerWidth, height: innerHeight - top });
		const pen = sheet.getContext('2d');
		pen.imageSmoothingQuality = 'high';
		pen.drawImage(canvas, 0, -top, innerWidth, innerHeight);
		pen.globalCompositeOperation = 'destination-in';
		const fade = (x, y, stops) => {
			const light = pen.createLinearGradient(0, 0, x, y);
			for (const [at, much] of stops) light.addColorStop(at, `rgb(0 0 0 / ${much})`);
			pen.fillStyle = light;
			pen.fillRect(0, 0, sheet.width, sheet.height);
		};
		fade(0, sheet.height, [[0, 1], [0.8, 1], [1, 0]]);
		if (innerWidth > 1000) fade(sheet.width, 0, [[0, 0], [0.1, 1], [0.9, 1], [1, 0]]);
		return { data: sheet.toDataURL('image/webp', 0.82), says: `${sheet.width} x ${sheet.height}, letters ${size.toFixed(1)}: width ${(sheet.width / size).toFixed(3)}em, waterline ${above}em below its top` };
	}, above);
	const bytes = Buffer.from(made.data.split(',')[1], 'base64');
	writeFileSync(new URL(`../src/assets/name-${name}.webp`, import.meta.url), bytes);
	console.log(name, made.says, `${bytes.length} bytes`);
	await page.close();
}
await browser.close();
server.close();
