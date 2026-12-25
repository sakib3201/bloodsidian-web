// Plays the opening once. The page is complete without it: any trouble here just shows the still page.
import { Liquid } from './liquid';
import { loadMotion } from './motion';

/** How many pixels are drawn at most. Slow devices get fewer, step by step. */
const MOST_PIXELS = 1_700_000;

export async function playOpening(root: HTMLElement) {
	const page = document.documentElement;
	const canvas = root.querySelector('canvas')!;
	const words = root.querySelector<HTMLElement>('[data-words]')!;
	const lines = [...words.querySelectorAll<HTMLElement>('[data-line]')];
	const still = matchMedia('(prefers-reduced-motion: reduce)');

	const liquid = new Liquid(canvas);
	const [seek] = await Promise.all([loadMotion('/film.wasm'), document.fonts.load(getComputedStyle(lines[0]).font), document.fonts.ready]);

	let time = 0;
	let pace = 1;
	let last = 0;
	let asked = 0;
	let quality = 1;
	const slow: number[] = [];

	const arrange = () => {
		const { width, height } = root.getBoundingClientRect();
		const box = words.parentElement!.getBoundingClientRect();
		const top = root.getBoundingClientRect().top;
		const rect = new DOMRect(box.left, box.top - top, box.width, box.height);
		liquid.density = Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (width * height))) * quality;
		// The drop is a good size on a wide screen, and on a narrow one its rings still have room.
		const scale = Math.min(height * 0.178, width * 0.36);
		liquid.arrange({ width, height, scale, waterline: rect.bottom, words: rect }, pictureOf(lines, box));
	};
	const show = () => {
		const now = seek(time);
		liquid.draw(now, time);
		root.style.setProperty('--rise', now.rise.toFixed(4));
		root.style.setProperty('--dry', now.dry.toFixed(4));
		root.style.setProperty('--rest', now.rest.toFixed(4));
		return now.done;
	};
	const frame = (ms: number) => {
		asked = 0;
		const gap = last ? ms - last : 16;
		last = ms;
		time += Math.min(gap / 1000, 0.05) * pace;
		// Eight slow frames in a row: draw fewer pixels.
		slow.push(gap);
		if (slow.length >= 8) {
			const usual = slow.toSorted((a, b) => a - b)[4];
			slow.length = 0;
			if (usual > 24 && quality > 0.4) {
				quality *= 0.78;
				arrange();
			}
		}
		if (!show()) next();
		else finish();
	};
	// The last picture stays, so it is drawn with all its pixels.
	const finish = () => {
		if (quality < 1) {
			quality = 1;
			arrange();
			show();
		}
		page.dataset.film = 'over';
	};
	const next = () => (asked ||= requestAnimationFrame(frame));
	const toEnd = () => {
		time = 14;
		show();
		finish();
	};

	arrange();
	page.dataset.film = 'playing';
	new ResizeObserver(() => {
		arrange();
		show();
	}).observe(root);
	// Coming back to the page goes on where it was.
	document.addEventListener('visibilitychange', () => (last = 0));
	canvas.addEventListener('webglcontextlost', () => {
		cancelAnimationFrame(asked);
		delete page.dataset.film;
	});
	// Nobody has to wait: a click, a key or scrolling hurries the film along.
	for (const kind of ['pointerdown', 'wheel', 'touchmove', 'keydown']) addEventListener(kind, () => (pace = 3), { passive: true, once: true });
	still.addEventListener('change', () => still.matches && toEnd());

	// For looking at one moment: /?at=2.4
	const moment = Number(new URLSearchParams(location.search).get('at'));
	if (moment > 0) {
		time = moment;
		show();
	} else if (still.matches) toEnd();
	else next();
}

/** The words as a picture, exactly where the page has them. */
function pictureOf(lines: HTMLElement[], box: DOMRect) {
	const canvas = document.createElement('canvas');
	const density = Math.min(devicePixelRatio, 2);
	canvas.width = Math.max(1, Math.round(box.width * density));
	canvas.height = Math.max(1, Math.round(box.height * density));
	const ink = canvas.getContext('2d')!;
	ink.scale(density, density);
	const style = getComputedStyle(lines[0]);
	ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
	ink.letterSpacing = style.letterSpacing;
	ink.textAlign = 'center';
	ink.textBaseline = 'alphabetic';
	const line = box.height / lines.length;
	const m = ink.measureText('x');
	const baseline = (line + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
	lines.forEach((l, i) => ink.fillText(l.textContent!.trim(), box.width / 2, line * i + baseline));
	return canvas;
}
