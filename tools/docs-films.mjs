// Records the moving pictures of the documentation from the demo, off screen, into public/films/: NAME.gif, and NAME.webp with its last
// picture. Needs a built site and ffmpeg: node tools/docs-films.mjs [NAME...]
// The places that are clicked belong to the notes in demo/notes/. After changing one of those, look at its film again.
import path from 'node:path';
import { chromium } from 'playwright';
import { hand, recorder } from './record.mjs';
import { serve } from './serve.mjs';

const out = path.resolve(import.meta.dirname, '../public/films');
/** The note without the sidebar and the page's own bar, or the whole app. */
const [NOTE, ALL] = [[292, 58, 708, 622], [0, 58, 1000, 622]];

/** What a visitor can do on a page. */
const visitor = (page) => {
	const rest = (ms) => page.waitForTimeout(ms);
	const go = (x, y, steps = 22) => page.mouse.move(x, y, { steps });
	const key = async (name, ms = 350) => (await page.keyboard.press(name), await rest(ms));
	const type = (text, delay = 55) => page.keyboard.type(text, { delay });
	return {
		rest, go, key, type,
		click: async (x, y, ms = 350) => (await go(x, y), await rest(120), await page.mouse.click(x, y), await rest(ms)),
		drag: async (from, to, steps = 36) => (await go(...from), await page.mouse.down(), await rest(120), await go(...to, steps), await rest(200), await page.mouse.up()),
		wheel: async (far, n = 24) => {
			for (let i = 0; i < n; i++) (await page.mouse.wheel(0, far / n), await rest(16));
			await rest(250);
		},
		command: async (words) => (await key('Control+p', 300), await type(words), await rest(500), await key('Enter', 500)),
	};
};

/** Each film: its part of the picture, the note it starts in, what happens before it, and what it shows. */
const films = {
	find: [ALL, 'Start here', null, async ({ rest, key, type }) => {
		await rest(500);
		await key('Control+Shift+F', 400);
		await type('lease', 130);
		await rest(900);
		for (let i = 0; i < 3; i++) await key('ArrowDown', 260);
		await rest(300);
		await key('Enter', 1400);
	}],
	graph: [ALL, 'Job queue', null, async ({ rest, key, go }) => {
		await rest(500);
		await key('Control+g', 1800);
		await go(560, 330, 40);
		await rest(700);
		await key('Tab', 2200);
	}],
	slides: [NOTE, '6 Slides', null, async ({ rest, click, go, key }) => {
		await rest(700);
		await click(863, 73, 300);
		await go(960, 640);
		await rest(700);
		for (let i = 0; i < 4; i++) await key('ArrowRight', 1100);
	}],
	write: [NOTE, 'Start here', async (v, page) => {
		await page.getByRole('button', { name: 'New note', exact: true }).first().click();
		await v.type('Plan for spring', 0);
		await v.key('Enter', 700);
		await v.go(960, 640);
	}, async ({ rest, key, type }) => {
		await type('# Plan for spring');
		await key('Enter');
		await type('Ask **Ada** about the *old* shed.');
		await key('Enter', 200);
		await key('Enter', 500);
		await type('/', 0);
		await rest(900);
		await type('tab', 160);
		await rest(700);
		await key('Enter', 700);
		for (const word of ['Job', 'Who', 'Paint', 'Ada']) {
			await type(word, 90);
			if (word !== 'Ada') await key('Tab', 250);
		}
		await rest(300);
		await key('Escape', 1300);
	}],
	tasks: [ALL, '7 Tasks, days and boards', null, async ({ rest, click, key }) => {
		await rest(500);
		await click(387, 329, 1500);
		await key('Control+j', 1300);
		await key('ArrowDown', 300);
		await key('Control+Enter', 1500);
	}],
	calendar: [ALL, '2026-12-15', null, async ({ rest, command, key }) => {
		await rest(400);
		await command('calendar');
		await rest(900);
		await key('ArrowLeft', 400);
		await key('ArrowLeft', 400);
		await rest(900);
	}],
	board: [ALL, 'Team board', null, async ({ rest, key, drag }) => {
		await rest(700);
		await key('Control+Shift+E', 1100);
		await drag([230, 225], [470, 270]);
		await rest(900);
		await drag([500, 203], [770, 320]);
		await rest(1300);
	}],
	query: [NOTE, '8 Queries and bases', null, async ({ rest, click }) => {
		await rest(700);
		await click(740, 380, 1800);
		await click(740, 205, 1500);
	}],
	diagram: [NOTE, 'Start here', async (v) => (await v.go(900, 500), await v.wheel(860)), async ({ rest, click, go }) => {
		await rest(400);
		await click(680, 383, 300);
		await go(900, 560);
		await rest(4300);
	}],
	chart: [NOTE, '2 Charts and formulas', async (v) => (await v.go(900, 500), await v.wheel(420)), async ({ rest, click, key, type }) => {
		await rest(500);
		await click(499, 205, 500);
		for (let i = 0; i < 4; i++) await key('Backspace', 110);
		await type('400', 260);
		await rest(900);
		await click(900, 640, 1300);
	}],
	script: [NOTE, '3 Sliders and scripts', null, async ({ rest, click, drag }) => {
		await rest(400);
		await drag([612, 501], [690, 501], 44);
		await rest(500);
		await click(833, 421, 900);
		await click(600, 421, 900);
		await drag([640, 460], [760, 460], 40);
		await rest(900);
	}],
	code: [NOTE, '4 Code changes', async (v) => (await v.go(900, 600), await v.wheel(560)), async ({ rest, click, go }) => {
		await rest(500);
		await click(444, 380, 200);
		await go(900, 600);
		await rest(6500);
	}],
	canvas: [ALL, 'Start here', async (v) => (await v.key('Control+o'), await v.type('Big picture', 0), await v.rest(500), await v.key('Enter', 900)), async ({ rest, go, wheel, drag, key }) => {
		await go(560, 340);
		await wheel(-420, 30);
		await drag([620, 400], [300, 330], 40);
		await rest(500);
		await key('0', 1300);
	}],
	themes: [ALL, 'Make it yours', null, async ({ rest, command, key }) => {
		await rest(500);
		await command('choose a th');
		for (let i = 0; i < 4; i++) await key('ArrowDown', 950);
		await key('ArrowUp', 300);
		await key('ArrowUp', 800);
		await key('Enter', 1500);
	}],
	bengali: [ALL, 'Every language', null, async ({ rest, command, key, type }) => {
		await rest(500);
		await command('language');
		await rest(900);
		await type('বাংলা');
		await rest(400);
		await key('Enter', 1000);
		await key('Control+p', 1700);
	}],
};

const wanted = process.argv.slice(2);
for (const name of wanted) if (!films[name]) throw Error(`There is no film ${name}. There are: ${Object.keys(films).join(', ')}`);
const { base, server } = await serve();
const browser = await chromium.launch();
const record = recorder(browser, base);
const list = Object.entries(films).filter(([name]) => !wanted.length || wanted.includes(name));
// A few at a time, so that none of them stutters.
await Promise.all(
	[0, 1, 2].map(async () => {
		for (let next = list.shift(); next; next = list.shift()) {
			const [name, [cut, note, before, act]] = next;
			const ready = async (page) => {
				await page.waitForFunction(() => window.demo);
				await hand(page);
				// How to leave the app with the keyboard, and the edge that says where it is, are for visitors of the page.
				await page.addStyleTag({ content: '[data-note], main::after { display: none !important } main, canvas { outline: none !important; box-shadow: none !important }' });
				await page.waitForTimeout(500);
				// Somebody who clicks has the keyboard in the app. Here nothing is hit.
				await page.evaluate(() => document.querySelector('[data-keys]').focus());
				await page.mouse.move(960, 640);
				if (before) await before(visitor(page), page);
				await page.waitForTimeout(300);
			};
			await record(`/demo/?note=${encodeURIComponent(note)}`, ready, (page) => act(visitor(page), page), path.join(out, `${name}.gif`), { rate: 12, colours: name === 'themes' ? 256 : 96, cut, wide: cut === ALL ? 880 : undefined, once: true, size: { width: 1000, height: 680 } });
		}
	}),
);
await browser.close();
server.close();
