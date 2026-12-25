// Opens every built page off screen at three widths. Fails on errors, broken links and pages that scroll sideways.
// Pictures go to .shots/. Run it with `npm run check`, which builds first.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { fileFor, root, serve } from './serve.mjs';

const shots = path.resolve(import.meta.dirname, '../.shots');
const { base, server } = await serve();
const pages = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('index.html')).map((f) => '/' + f.slice(0, -'index.html'.length));
fs.mkdirSync(shots, { recursive: true });
const problems = [];
const browser = await chromium.launch();
await Promise.all(
	[390, 820, 1440].map(async (width) => {
		const page = await browser.newPage({ viewport: { width, height: 900 } });
		let at = '';
		page.on('pageerror', (e) => problems.push(`${at} at ${width}: ${e.message}`));
		page.on('console', (m) => m.type() === 'error' && problems.push(`${at} at ${width}: ${m.text()}`));
		for (at of pages) {
			await page.goto(base + at, { waitUntil: 'networkidle' });
			const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
			if (over > 0) problems.push(`${at} at ${width}: ${over} pixels too wide`);
			const links = await page.$$eval('a[href]', (all) => all.map((a) => a.href));
			for (const link of links) if (link.startsWith(base) && !fileFor(link)) problems.push(`${at}: broken link ${link.slice(base.length)}`);
			await page.screenshot({ path: path.join(shots, `${at.replaceAll('/', '_')}${width}.png`) });
		}
	}),
);
await browser.close();
server.close();
if (problems.length) {
	console.error([...new Set(problems)].join('\n'));
	process.exit(1);
}
console.log(`ok: ${pages.length} pages at 3 widths`);
