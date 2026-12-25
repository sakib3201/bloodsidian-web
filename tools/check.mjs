// Opens every built page off screen at three widths. Fails on errors, broken links and pages that scroll sideways.
// Pictures go to .shots/. Run it with `npm run check`, which builds first.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve(import.meta.dirname, '../dist');
const shots = path.resolve(import.meta.dirname, '../.shots');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };

const fileFor = (url) => {
	const file = path.join(root, decodeURIComponent(new URL(url, 'http://x').pathname));
	if (file !== root && !file.startsWith(root + path.sep)) return null;
	const at = fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, 'index.html') : file;
	return fs.existsSync(at) ? at : null;
};
const server = http.createServer((q, r) => {
	const file = fileFor(q.url);
	if (!file) return r.writeHead(404).end();
	r.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://localhost:${server.address().port}`;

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
