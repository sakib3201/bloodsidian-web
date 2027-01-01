// Records what happens on a page into a GIF, off screen. For tools/gifs.mjs and tools/docs-films.mjs. Needs ffmpeg.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

/** Pictures of a page hold no pointer, so one is drawn. */
export const hand = (page) =>
	page.evaluate(() => {
		const hand = document.createElement('div');
		hand.style.cssText = 'position:fixed;z-index:99;left:0;top:0;width:22px;height:22px;pointer-events:none;background:#fff;filter:drop-shadow(0 1px 2px #000);clip-path:polygon(0 0,0 80%,24% 62%,40% 100%,54% 94%,39% 57%,68% 57%)';
		document.body.append(hand);
		addEventListener('pointermove', (e) => (hand.style.translate = `${e.clientX}px ${e.clientY}px`), true);
	});

/**
 * `record(url, ready, act, out, look)` opens a page, records what `act` does, and writes it with so many pictures a second and so many
 * colours. `cut` is a part of the page as [x, y, width, height]. With `once` the film stops at its end, and that last picture is
 * written beside it as WebP.
 */
export const recorder = (browser, base) => async (url, ready, act, out, { rate, wide, colours, dither = false, cut, once = false, size = { width: 1280, height: 800 } }) => {
	const page = await browser.newPage({ viewport: size });
	await page.goto(base + url);
	await ready(page);
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'gif-'));
	const wire = await page.context().newCDPSession(page);
	const shots = [];
	wire.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
		const file = path.join(folder, `${shots.length}.${dither ? 'jpg' : 'png'}`);
		fs.writeFileSync(file, Buffer.from(data, 'base64'));
		shots.push({ file, at: metadata.timestamp });
		wire.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
	});
	await wire.send('Page.startScreencast', dither ? { format: 'jpeg', quality: 95 } : { format: 'png' });
	await act(page);
	await wire.send('Page.stopScreencast');
	await page.close();
	const list = shots.map(({ file, at }, i) => `file '${file}'\nduration ${((shots[i + 1]?.at ?? at + 1.2) - at).toFixed(4)}`).join('\n');
	fs.writeFileSync(path.join(folder, 'list'), `${list}\nfile '${shots.at(-1).file}'\n`);
	fs.mkdirSync(path.dirname(out), { recursive: true });
	const part = [cut && `crop=${cut[2]}:${cut[3]}:${cut[0]}:${cut[1]}`, wide && `scale=${wide}:-1:flags=lanczos`].filter(Boolean).join(',');
	const uses = dither ? 'dither=bayer:bayer_scale=4' : 'dither=none';
	const look = `fps=${rate}${part && ',' + part},split[a][b];[a]palettegen=max_colors=${colours}:stats_mode=diff[p];[b][p]paletteuse=${uses}:diff_mode=rectangle`;
	await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(folder, 'list'), '-vf', look, '-loop', once ? '-1' : '0', out]);
	if (once) await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', shots.at(-1).file, ...(part ? ['-vf', part] : []), '-c:v', 'libwebp', '-quality', '88', out.replace(/\.gif$/, '.webp')]);
	fs.rmSync(folder, { recursive: true });
	console.log(`${path.basename(out)}: ${shots.length} pictures, ${(shots.at(-1).at - shots[0].at).toFixed(1)} s, ${(fs.statSync(out).size / 1e6).toFixed(2)} MB`);
};
