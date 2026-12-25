// Records the moving pictures of the READMEs off screen: the homepage into docs/home.gif here, and the app, as it runs in the demo,
// into docs/images/demo.gif of ../bloodsidian. Needs a built site, ffmpeg and a graphics chip: node tools/gifs.mjs [home] [app]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const here = path.resolve(import.meta.dirname, '..');
const wanted = process.argv.slice(2);
const { base, server } = await serve();
const browser = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] });

/** Records what `act` does, and writes it with so many pictures a second and so many colours. */
async function record(url, ready, act, out, { rate, wide, colours }) {
	const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
	await page.goto(base + url);
	await ready(page);
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'gif-'));
	const wire = await page.context().newCDPSession(page);
	const shots = [];
	wire.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
		const file = path.join(folder, `${shots.length}.jpg`);
		fs.writeFileSync(file, Buffer.from(data, 'base64'));
		shots.push({ file, at: metadata.timestamp });
		wire.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
	});
	await wire.send('Page.startScreencast', { format: 'jpeg', quality: 95 });
	await act(page);
	await wire.send('Page.stopScreencast');
	await page.close();
	const list = shots.map(({ file, at }, i) => `file '${file}'\nduration ${((shots[i + 1]?.at ?? at + 1.2) - at).toFixed(4)}`).join('\n');
	fs.writeFileSync(path.join(folder, 'list'), `${list}\nfile '${shots.at(-1).file}'\n`);
	fs.mkdirSync(path.dirname(out), { recursive: true });
	const look = `fps=${rate},scale=${wide}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=${colours}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
	execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(folder, 'list'), '-vf', look, out]);
	fs.rmSync(folder, { recursive: true });
	console.log(`${out}: ${shots.length} pictures, ${(shots.at(-1).at - shots[0].at).toFixed(1)} s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}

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
	}, path.join(here, 'docs/home.gif'), { rate: 10, wide: 760, colours: 64 });
}

if (!wanted.length || wanted.includes('app')) {
	await record('/demo/', async (page) => {
		await page.waitForFunction(() => window.demo);
		// Pictures of the page hold no pointer, so one is drawn.
		await page.evaluate(() => {
			const hand = document.createElement('div');
			hand.style.cssText = 'position:fixed;z-index:99;left:0;top:0;width:22px;height:22px;pointer-events:none;background:#fff;filter:drop-shadow(0 1px 2px #000);clip-path:polygon(0 0,0 80%,24% 62%,40% 100%,54% 94%,39% 57%,68% 57%)';
			document.body.append(hand);
			addEventListener('pointermove', (e) => (hand.style.translate = `${e.clientX}px ${e.clientY}px`), true);
		});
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
	}, path.join(here, '../bloodsidian/docs/images/demo.gif'), { rate: 12, wide: 900, colours: 64 });
}
await browser.close();
server.close();
