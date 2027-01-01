// Uses the demo as a visitor would, off screen, and fails when something does not work. Needs a built site.
//   node tools/demo.mjs [chromium,firefox]
// Pictures go to .shots/. It also prints how long the app and the page need for each picture.
import fs from 'node:fs';
import path from 'node:path';
import * as playwright from 'playwright';
import { serve } from './serve.mjs';

const shots = path.resolve(import.meta.dirname, '../.shots');
fs.mkdirSync(shots, { recursive: true });
const { base, server } = await serve();
let failed = false;
/** Places in the example notes, in a window of 1280 x 800: a link, a box to tick, and a note that is only words. */
const [LINK, TICK, SAMPLE, PLAIN] = [[551, 373], [388, 216], 'Sample project/', '2026-12-14'];
/** On a phone, below the bar: the third note of the tour in the sidebar, once its list is pulled down to the start, and the knob of a slider in it. */
const [SLIDERS, SLIDER] = [206, [183, 475]];

/** Reads the demo with a finger. Only Chromium can pretend to have one. */
async function onPhone(browser, check, problems) {
	const { defaultBrowserType, ...device } = playwright.devices['iPhone 13'];
	const context = await browser.newContext(device);
	const page = await context.newPage();
	page.on('pageerror', (e) => problems.push(`phone: ${e.message}`));
	await page.goto(`${base}/demo/`);
	await page.waitForFunction(() => window.demo, null, { timeout: 30000 });
	const wire = await context.newCDPSession(page);
	const top = await page.locator('[data-app]').evaluate((e) => e.getBoundingClientRect().top);
	const rest = (ms) => page.waitForTimeout(ms);
	const touch = (type, ...at) => wire.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) });
	const drag = async (from, to) => {
		await touch('touchStart', from);
		for (let i = 1; i <= 12; i++) {
			await touch('touchMove', from.map((v, n) => v + ((to[n] - v) * i) / 12));
			await rest(12);
		}
		await touch('touchEnd');
		await rest(1500);
	};
	const picture = async (what) => (await page.screenshot({ path: path.join(shots, `demo-phone-${what}.png`) })).toString('base64');
	const typing = () => page.evaluate(() => document.activeElement?.tagName === 'TEXTAREA');
	await rest(9200);
	const before = await picture('start');
	check(!(await page.getByRole('button', { name: 'New note' }).isVisible()), 'phone: a note can be made, but not written');
	await drag([200, 520], [200, 260]);
	const scrolled = await picture('scrolled');
	check(scrolled !== before, 'phone: a finger does not scroll');
	await page.touchscreen.tap(200, 300);
	await rest(300);
	check(!(await typing()), 'phone: the keyboard comes without being asked');
	// The sidebar lies over the note, and goes when a note is chosen.
	await page.touchscreen.tap(20, top + 18);
	await rest(500);
	await picture('sidebar');
	await page.touchscreen.tap(265, top + 18);
	await rest(300);
	check(await typing(), 'phone: choosing a note by its name brings no keyboard');
	await page.touchscreen.tap(200, top + 560);
	await rest(300);
	check(!(await typing()), 'phone: the keyboard stays after the box is closed');
	await page.touchscreen.tap(20, top + 18);
	await rest(500);
	// The list stands at the open note, which is its last one.
	await drag([120, top + 150], [120, top + 450]);
	await picture('sidebar-start');
	await page.touchscreen.tap(120, top + SLIDERS);
	await rest(700);
	check((await page.title()).startsWith('3 Sliders'), `phone: the sidebar does not open a note: ${await page.title()}`);
	// The number beside the slider must change, and the note must stay where it is.
	const part = async (x, y, width, height) => (await page.screenshot({ clip: { x, y: top + y, width, height } })).toString('base64');
	const seen = async () => [await part(272, SLIDER[1] - 14, 40, 28), await part(0, 60, 340, 180)];
	const [number, heading] = (await picture('note'), await seen());
	await drag([SLIDER[0], top + SLIDER[1]], [SLIDER[0] + 90, top + SLIDER[1] + 6]);
	const [moved, stayed] = (await picture('slider'), await seen());
	check(moved !== number, 'phone: a finger does not move a slider');
	check(stayed === heading, 'phone: a finger on a slider moves the note');
	await page.getByRole('button', { name: 'Search' }).tap();
	await rest(300);
	check(await typing(), 'phone: searching brings no keyboard');
	await page.keyboard.type('worker');
	await rest(400);
	await picture('search');
	const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('bloodsidian-demo') ?? '{}'));
	check(!kept.notes, 'phone: a note was changed');
	await page.getByRole('button', { name: 'Graph' }).tap();
	await rest(900);
	const graph = await picture('graph');
	await touch('touchStart', [150, 350], [240, 350]);
	for (let i = 1; i < 9; i++) await touch('touchMove', [150 - i * 8, 350], [240 + i * 8, 350]);
	await touch('touchEnd');
	await rest(300);
	check((await picture('zoomed')) !== graph, 'phone: two fingers do not zoom the graph');
	await context.close();
}

async function use(name) {
	const problems = [];
	const check = (good, what) => good || problems.push(what);
	const browser = await playwright[name].launch();
	const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...(name === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}) });
	const page = await context.newPage();
	page.on('pageerror', (e) => problems.push(e.message));
	page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
	const open = async () => {
		await page.goto(`${base}/demo/`);
		await page.waitForFunction(() => window.demo, null, { timeout: 30000 });
		await page.waitForTimeout(150);
	};
	const rest = (ms = 250) => page.waitForTimeout(ms);
	const shot = (what) => page.screenshot({ path: path.join(shots, `demo-${name}-${what}.png`) });
	const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('bloodsidian-demo') ?? '{}'));
	const text = async (note) => (await kept()).notes?.find((n) => n.path === note)?.text;
	const title = () => page.title();
	/** Waits until what is kept fits. */
	const until = async (what, fits) => {
		for (let i = 0; i < 40; i++) {
			if (await fits()) return;
			await rest(150);
		}
		problems.push(what);
	};
	const jump = async (note) => {
		await page.keyboard.press('Control+o');
		await page.keyboard.type(note);
		await rest();
		await page.keyboard.press('Enter');
		await rest(400);
		check((await title()).startsWith(note), `${note} does not open: ${await title()}`);
	};
	/** The page's own button. The app may offer one with the same name further down in the page. */
	const press = (button) => page.getByRole('button', { name: button, exact: true }).first().click();

	await open();
	await shot('start');
	check((await title()).startsWith('Start here'), 'the first note is not open');

	// Reading: links, drawings, scripts, changes.
	await jump('5 Links');
	await page.mouse.click(LINK[0], LINK[1]);
	await rest(500);
	check((await title()).startsWith('Job queue'), 'a click on a link does not open its note');
	await shot('diagram');
	await jump('Capacity planner');
	await shot('script');
	await jump('Weekly throughput');
	await shot('chart');
	await jump('Lease patch');
	await shot('change');
	await page.mouse.move(800, 500);
	for (let i = 0; i < 30; i++) {
		await page.mouse.wheel(0, i < 15 ? 60 : -60);
		await rest(16);
	}
	await press('Graph');
	await rest(900);
	await shot('graph');
	await page.keyboard.press('Escape');
	await press('Search');
	await page.keyboard.type('lease');
	await rest(400);
	await shot('search');
	await page.keyboard.press('Escape');
	await page.keyboard.press('Control+Shift+G');
	await rest();
	await shot('git');
	// The app's own button beside the tabs. It stands at the left edge once the sidebar is gone.
	const app = await page.locator('[data-app]').boundingBox();
	await page.mouse.click(app.x + 292 + 20, app.y + 16);
	await until('the sidebar cannot be hidden', async () => (await kept()).saved?.sidebar === false);
	await page.mouse.click(app.x + 20, app.y + 16);
	await until('a hidden sidebar does not come back', async () => (await kept()).saved?.sidebar === true);
	check(!(await kept()).notes, 'reading alone counts as a change');

	// Writing.
	await open();
	await jump('Deploy');
	await page.mouse.click(TICK[0], TICK[1]);
	await until('a tick is not kept', async () => (await text(`${SAMPLE}Runbooks/Deploy.md`))?.includes('- [x] The changelog'));
	await jump(PLAIN);
	await page.mouse.click(700, 230);
	await page.keyboard.press('Control+End');
	await page.keyboard.press('Enter');
	await page.keyboard.type('Written in the browser: é, ß and 1 < 2.');
	await until('typed text is not kept', async () => (await text(`${SAMPLE}Daily/${PLAIN}.md`))?.includes('Written in the browser: é, ß and 1 < 2.'));
	if (name === 'chromium') {
		await page.evaluate(() => navigator.clipboard.writeText(' Pasted text.'));
		await page.keyboard.press('Control+v');
		await until('pasted text is not kept', async () => (await text(`${SAMPLE}Daily/${PLAIN}.md`))?.includes('1 < 2. Pasted text.'));
		await page.keyboard.press('Control+a');
		await page.keyboard.press('Control+c');
		await rest();
		check((await page.evaluate(() => navigator.clipboard.readText())).includes('Pasted text.'), 'copying does not work');
	}
	await page.keyboard.press('Control+End');
	await page.keyboard.type('QQQ');
	await page.keyboard.press('Control+z');
	await until('undo does not work', async () => !(await text(`${SAMPLE}Daily/${PLAIN}.md`))?.includes('QQQ'));
	await shot('typing');
	await page.keyboard.press('Escape');

	// A new note, and a new name with the links that point to it.
	await press('New note');
	await page.keyboard.type('From the web');
	await page.keyboard.press('Enter');
	await until('a new note is not kept', async () => (await text(`${SAMPLE}Daily/From the web.md`)) !== undefined);
	await jump('Leases');
	await page.keyboard.press('Escape');
	await page.keyboard.press('F2');
	await rest();
	await page.keyboard.press('Control+a');
	await page.keyboard.type('Sample project/Architecture/Borrowed jobs');
	await page.keyboard.press('Enter');
	await until('a new name is not kept', async () => (await kept()).notes?.some((n) => n.path === 'Sample project/Architecture/Borrowed jobs.md'));
	await until('links do not follow the new name', async () => (await text(`${SAMPLE}Reviews/Lease patch.md`))?.includes('[[Borrowed jobs]]'));
	await shot('renamed');
	await page.keyboard.press('Delete');
	await rest();
	await page.keyboard.press('Enter');
	await until('a note cannot be deleted', async () => !(await kept()).notes?.some((n) => n.path === 'Sample project/Architecture/Borrowed jobs.md'));

	// What the app learned later: tasks of all notes, a board, a calendar, queries, canvases, other scripts.
	const words = () => page.evaluate(() => document.querySelector('[data-text]').textContent);
	const said = (what, ...wanted) => until(what, async () => ((all) => wanted.every((w) => all.includes(w)))(await words()));
	const places = (what, ...wanted) =>
		until(what, async () => ((all) => wanted.every((w) => all.includes(w)))(await page.evaluate(() => document.querySelector('[data-buttons]').textContent)));
	await jump('8 Queries');
	await said('a query has no answer', 'results: 3', 'Lost weekend jobs', '2026-12-12');
	await shot('queries');
	await jump('7 Tasks');
	await said('the days of the tasks are not filled in', new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10));
	await page.keyboard.press('Control+j');
	await rest(900);
	await shot('tasks');
	await places('the list of all tasks is empty', 'Tidy the logs');
	await page.keyboard.press('Escape');
	await jump('Team board');
	await page.keyboard.press('Control+Shift+E');
	await rest(700);
	await shot('board');
	await page.keyboard.press('Control+Shift+E');
	await rest();
	await page.keyboard.press('Control+p');
	await page.keyboard.type('calendar');
	await rest(300);
	await page.keyboard.press('Enter');
	await rest(500);
	await shot('calendar');
	await page.keyboard.press('Escape');
	await page.keyboard.press('Control+o');
	await page.keyboard.type('Big picture');
	await rest();
	await page.keyboard.press('Enter');
	await places('a canvas does not open', 'Show all');
	await shot('canvas');
	await jump('Every language');
	await rest(500);
	await shot('languages');
	/** Chooses a language: the command in the language that the app speaks now, and the name of the other one. */
	const speak = async (command, language) => {
		await page.keyboard.press('Control+p');
		for (const words of [command, language]) {
			await page.keyboard.type(words);
			await rest(300);
			await page.keyboard.press('Enter');
			await rest(300);
		}
		await rest(400);
	};
	await speak('language', 'বাংলা');
	await shot('bengali');
	await until('the app does not speak Bengali', async () => /[\u0980-\u09ff]/.test(await page.evaluate(() => document.querySelector('[data-buttons]').textContent.replace(/আজ.*?।/g, ''))));
	await speak('ভাষা', 'English');

	// A theme: shown while it is chosen, gone with Escape, kept with Enter, also after coming back.
	const ground = () => page.evaluate(() => { const c = document.querySelector('canvas'); return [...c.getContext('2d').getImageData(c.width - 30, c.height - 30, 1, 1).data.slice(0, 3)].join(); });
	const themes = async (...keys) => {
		await page.keyboard.press('Control+p');
		await page.keyboard.type('choose a theme');
		await rest();
		await page.keyboard.press('Enter');
		await rest();
		for (const key of keys) {
			await page.keyboard.press(key);
			await rest();
		}
	};
	await jump('Make it yours');
	const dark = await ground();
	await themes('ArrowDown');
	await shot('themes');
	check((await ground()) !== dark, 'a theme is not shown while it is chosen');
	await page.keyboard.press('Escape');
	await until('Escape keeps a theme', async () => (await ground()) === dark);
	await themes('ArrowDown', 'Enter');
	await until('a theme is not worn', async () => (await ground()) === '255,255,255');
	await shot('daylight');
	await until('a theme is not kept', async () => (await kept()).look?.includes('Daylight'));
	await open();
	check((await ground()) === '255,255,255', 'a theme is gone after coming back');
	await page.mouse.click(700, 700);
	await page.keyboard.press('Control+Alt+0');
	await until('the default look does not come back', async () => (await ground()) === dark);

	// The keyboard alone: through the page, into the app, and out again.
	await open();
	const holds = () => page.evaluate(() => document.activeElement?.dataset.press ?? document.activeElement?.tagName);
	check((await holds()) === 'BODY', `the demo takes the keyboard by itself: ${await holds()}`);
	for (let i = 0; i < 12 && (await holds()) !== 'TEXTAREA'; i++) await page.keyboard.press('Tab');
	check((await holds()) === 'TEXTAREA', 'Tab does not come into the app');
	check((await page.locator('[data-note]').innerText()).includes('Escape'), 'nobody says how the keyboard gets out of the app');
	await page.keyboard.press('Tab');
	check((await holds()) === 'TEXTAREA', 'Tab does not work inside the app');
	await page.keyboard.press('Escape');
	await page.keyboard.press('Shift+Tab');
	check((await holds()) !== 'TEXTAREA', 'the keyboard is caught in the app');
	await page.mouse.click(700, 700);
	await jump('2026-12-14');
	await said('the open note is not there as text', 'Lost three jobs again');
	for (const width of [320, 360]) {
		await page.setViewportSize({ width, height: 700 });
		await rest(300);
		const out = await page.evaluate(() => [...document.querySelectorAll('header button, header a, canvas')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().right > innerWidth + 0.5).length);
		check(!out, `${out} things are cut off at ${width} pixels`);
		await shot(`narrow-${width}`);
	}
	await page.setViewportSize({ width: 1280, height: 800 });

	// Leaving at once must not lose the last letters.
	await jump('2026-12-16');
	await page.mouse.click(700, 420);
	await page.keyboard.press('Control+End');
	await page.keyboard.type(' last words');
	await open();
	check((await title()).startsWith('2026-12-16'), `the demo does not open where the visitor left: ${await title()}`);
	check((await text(`${SAMPLE}Daily/2026-12-16.md`))?.includes('last words'), 'the last letters are lost on leaving');

	// Starting again.
	await press('Reset');
	await shot('again');
	await press('Keep my notes');
	check(!!(await kept()).notes, 'saying no removes the changes');
	await press('Reset');
	await Promise.all([page.waitForEvent('load'), page.getByRole('dialog').getByRole('button', { name: 'Delete and reset' }).click()]);
	await page.waitForFunction(() => window.demo);
	await rest(300);
	check(!(await kept()).notes && (await title()).startsWith('Start here'), 'starting again does not bring the example notes back');

	// What cannot be read must not keep anybody out.
	await page.evaluate(() => {
		window.demo.again = null;
		addEventListener('pagehide', () => localStorage.setItem('bloodsidian-demo', '{"notes":[{"path":3}]}'));
	});
	await open();
	check((await title()).startsWith('Start here'), 'broken storage keeps the demo closed');

	const middle = (all) => all.sort((a, b) => a - b)[all.length >> 1]?.toFixed(1);
	await open();
	await jump('Lease patch');
	await page.evaluate(() => (window.demo.times.step.length = window.demo.times.paint.length = 0));
	await page.mouse.move(800, 500);
	for (let i = 0; i < 60; i++) {
		await page.mouse.wheel(0, i < 30 ? 40 : -40);
		await rest(16);
	}
	const { step, paint } = await page.evaluate(() => window.demo.times);
	console.log(`${name}: scrolling needs ${middle(step)} ms in the app and ${middle(paint)} ms for drawing (${step.length} pictures)`);

	// The button on the homepage: there, hovered, pressed, and as it was after coming back.
	for (const still of [false, true]) {
		const home = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: still ? 'reduce' : 'no-preference' });
		home.on('pageerror', (e) => problems.push(`homepage: ${e.message}`));
		await home.goto(base);
		await home.locator('[data-scene=ending]').evaluate((e) => scrollTo({ top: scrollY + e.getBoundingClientRect().top, behavior: 'instant' }));
		const go = home.locator('[data-go]');
		await home.waitForFunction(() => +getComputedStyle(document.querySelector('[data-label]')).opacity > 0.99, null, { timeout: 15000 }).catch(() => problems.push('the button has no words'));
		await go.hover({ position: { x: 90, y: 40 } });
		await home.waitForTimeout(500);
		await home.screenshot({ path: path.join(shots, `demo-${name}-button${still ? '-still' : ''}.png`) });
		await go.click();
		await home.waitForFunction(() => window.demo, null, { timeout: 30000 }).catch(() => problems.push('the button does not open the demo'));
		await home.goBack();
		await home.waitForTimeout(300);
		if (await home.evaluate(() => document.querySelector('[data-flood]').dataset.rises !== undefined)) problems.push('the homepage stays flooded');
		await home.close();
	}
	if (name === 'chromium') {
		const line = await browser.newPage({ viewport: { width: 1280, height: 800 } });
		const wire = await line.context().newCDPSession(line);
		await wire.send('Network.enable');
		await wire.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 20e6 / 8, uploadThroughput: 5e6 / 8 });
		const from = Date.now();
		await line.goto(`${base}/demo/`);
		await line.waitForFunction(() => window.demo);
		const took = (Date.now() - from) / 1000;
		console.log(`chromium: opens after ${took.toFixed(1)} s with 20 megabits a second`);
		check(took < 5, 'the demo needs 5 seconds or more to open');
	}

	// Pictures on the homepage open their note, also for somebody who was elsewhere, and the graph.
	await page.goto(`${base}/demo/?note=Job%20queue`);
	await page.waitForFunction(() => window.demo);
	await rest();
	check((await title()).startsWith('Job queue'), `a picture opens the wrong note: ${await title()}`);
	check(!page.url().includes('?'), 'the address keeps the wish');
	await page.goto(`${base}/demo/?show=graph`);
	await page.waitForFunction(() => window.demo);
	await rest(700);
	await shot('wished-graph');

	if (name === 'chromium') await onPhone(browser, check, problems);
	await browser.close();
	for (const p of new Set(problems)) console.error(`${name}: ${p}`);
	if (problems.length) failed = true;
	else console.log(`${name}: ok`);
}
await Promise.all((process.argv[2] ?? 'chromium,firefox').split(',').map((n) => use(n).catch((e) => ((failed = true), console.error(`${n}: ${e.stack}`)))));
server.close();
process.exit(failed ? 1 : 0);
