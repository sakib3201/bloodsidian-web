// How much work the homepage is for a computer: processor seconds of the whole browser while the film plays, while nothing happens, while
// a pointer moves over the name, and while somebody scrolls down. Once with the graphics chip, and once without one ("soft"), where the
// browser would have to draw everything with the processor. Needs a built site. node tools/film-speed.mjs [chip|soft|both]. FOLDER=... measures another build, CALM=1 the page without motion.
import { readFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const [which = 'both'] = process.argv.slice(2);
const { base, server } = await serve();

/** Processor seconds of a process and all below it. */
const used = (root) => {
	const all = new Map();
	for (const id of readdirSync('/proc').filter((n) => /^\d+$/.test(n)))
		try {
			const parts = readFileSync(`/proc/${id}/stat`, 'utf8').split(') ')[1].split(' ');
			all.set(Number(id), { above: Number(parts[1]), time: (Number(parts[11]) + Number(parts[12])) / 100 });
		} catch {} // It has ended meanwhile.
	const below = (id) => (all.get(id)?.time ?? 0) + [...all].filter(([, p]) => p.above === id).reduce((sum, [child]) => sum + below(child), 0);
	return below(root);
};

/** Counts the pictures that are drawn. Asking the chip for its times would itself be work. */
const watch = () => {
	const all = (window.work = { frames: 0 });
	for (const name of ['clear']) {
		const real = WebGL2RenderingContext.prototype[name];
		WebGL2RenderingContext.prototype[name] = function (...args) {
			all.frames++;
			return real.apply(this, args);
		};
	}
};

const run = async (kind) => {
	const args = kind === 'chip' ? ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--disable-gpu', '--enable-unsafe-swiftshader'];
	const host = await chromium.launchServer({ channel: 'chromium', args });
	const browser = await chromium.connect(host.wsEndpoint());
	const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' });
	await page.addInitScript(watch);
	const rows = [];
	const during = async (name, act) => {
		const now = async () => [performance.now(), used(host.process().pid), await page.evaluate(() => ({ ...window.work })).catch(() => ({ frames: 0 }))];
		const a = await now();
		await act();
		const b = await now();
		const [seconds, work] = [(b[0] - a[0]) / 1000, b[1] - a[1]];
		const frames = b[2].frames - (a[2]?.frames ?? 0);
		rows.push({ browser: kind, while: name, seconds: +seconds.toFixed(1), 'processor s': +work.toFixed(2), 'of one core %': Math.round((work / seconds) * 100), frames });
	};
	const wait = (ms) => () => page.waitForTimeout(ms);
	await during('the film', async () => {
		await page.goto(base);
		await page.waitForTimeout(9000);
	});
	await during('after it', wait(4500));
	await during('at rest', wait(3000));
	await during('pointer', async () => {
		for (let i = 0; i < 120; i++) {
			await page.mouse.move(720 + 420 * Math.sin(i / 9), 420 + 70 * Math.cos(i / 5));
			await page.waitForTimeout(25);
		}
	});
	await during('scrolling', async () => {
		await page.mouse.move(5, 500);
		const high = await page.evaluate(() => document.documentElement.scrollHeight);
		for (let y = 0; y < high; y += 300) {
			await page.mouse.wheel(0, 300);
			await page.waitForTimeout(700);
		}
	});
	await during('at the end', wait(3000));
	await host.close();
	return rows;
};
// One after the other, or they would take the processor from each other.
const rows = [];
for (const kind of which === 'both' ? ['chip', 'soft'] : [which]) rows.push(...(await run(kind)));
console.table(rows);
server.close();
