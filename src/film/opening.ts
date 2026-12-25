// Plays the opening once, and then lets visitors touch the word and the liquid. The page is complete without it: any
// trouble here just shows the still page.
import { Letters } from './letters';
import { Liquid } from './liquid';
import { loadMotion, TOUCHES } from './motion';

/** How many pixels are drawn at most. Slow devices get fewer, step by step. */
const MOST_PIXELS = 1_700_000;
/** The camera, as the shader has it: its height above the liquid and its distance. */
const [EYE, FAR] = [1.5, 7.5];
/** How far the app's window stands behind the word, as the shader has it. */
const BEHIND = 1.6;
/** How heavy the word is, from 100 to 900. */
const WEIGHT = 640;
/** From one line of the word to the next, as the style sheet has it. */
const LINE = 0.8;

export async function playOpening(root: HTMLElement) {
	const page = document.documentElement;
	const canvas = root.querySelector('canvas')!;
	const stand = root.querySelector<HTMLElement>('[data-stand]')!;
	const word = root.querySelector<HTMLElement>('[data-word]')!;
	const tagline = new Letters(root.querySelector<HTMLElement>('[data-tagline]')!);
	const picture = root.querySelector<HTMLImageElement>('[data-app] img')!;
	const calm = matchMedia('(prefers-reduced-motion: reduce)');

	const liquid = new Liquid(canvas);
	const { fontFamily } = getComputedStyle(word);
	const [motion] = await Promise.all([loadMotion('/film.wasm'), document.fonts.load(`${WEIGHT} 100px ${fontFamily}`, 'Blodsian')]);

	let [width, height, scale, top, waterline] = [0, 0, 1, 0, 0];
	/** The size of a letter, in units. */
	let em = 0;
	let made = '';
	let time = 0;
	let over = false;
	let pace = 1;
	let last = 0;
	let asked = 0;
	let quality = 1;
	const slow: number[] = [];
	/** The pointer in the window, how fast it moves, and how much it counts: it fades in and out. */
	const hand = { x: 0, y: 0, vx: 0, vy: 0, oldX: 0, oldY: 0, here: false, weight: 0 };
	let turn = 0;
	/** The heartbeat that turns the blood blue has sent out its ring. */
	let beaten = false;

	const arrange = () => {
		const r = root.getBoundingClientRect();
		[width, height, top] = [r.width, r.height, r.top];
		waterline = stand.getBoundingClientRect().bottom - top;
		liquid.density = Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (width * height))) * quality;
		// The drop is a good size on a wide screen, and on a narrow one its rings still have room.
		scale = Math.min(height * 0.178, width * 0.36);
		const size = parseFloat(getComputedStyle(word).fontSize) / scale;
		const lines = [...word.querySelectorAll<HTMLElement>('[data-part]')].map((part) => part.textContent!);
		const two = getComputedStyle(word.querySelector('[data-part]')!).display === 'block';
		const text = two ? lines : [lines.join('')];
		const tall = (0.72 + (text.length - 1) * LINE) * size;
		const pad = 0.3 * size;
		const wide = Math.max(...text.map((line) => lengthOf(line, fontFamily))) * size;
		const box: [number, number, number, number] = [-wide / 2 - pad, -pad, wide + pad * 2, tall + pad * 2];
		liquid.care = width < 700 ? [30, 14] : [40, 22];
		// The window stands farther back, just where the page has its picture.
		const p = picture.getBoundingClientRect();
		const away = (FAR + BEHIND) / FAR;
		const [x0, x1] = [p.left, p.right].map((x) => ((x - width / 2) / scale) * away);
		const [y0, y1] = [p.bottom, p.top].map((y) => EYE + ((waterline + top - y) / scale - EYE) * away);
		liquid.arrange({ width, height, scale, waterline, box, screen: [x0, y0, x1 - x0, y1 - y0], body: size * 0.056 });
		motion.word(...box);
		em = size;
		const wanted = `${text} ${size.toFixed(3)}`;
		if (wanted !== made) {
			made = wanted;
			const { ink, w, h } = pictureOf(text, fontFamily, box, size);
			const shape = motion.shape(ink, w, h, Math.max(1, Math.round(w * 0.0045)));
			const unit = box[2] / w;
			for (let i = 0; i < shape.length; i++) shape[i] *= unit;
			liquid.wear(shape, w, h);
		}
	};

	/** Draws one frame. */
	const show = (seconds: number, seen = true) => {
		hand.weight += ((hand.here ? 1 : 0) - hand.weight) * Math.min(seconds * 8, 1);
		if (seconds > 0) {
			// A little behind the finger, as thick liquid is.
			const soft = Math.min(seconds * 18, 1);
			const limit = (v: number) => Math.max(-9, Math.min(9, v));
			hand.vx += (limit((hand.x - hand.oldX) / scale / seconds) - hand.vx) * soft;
			hand.vy += (limit((hand.oldY - hand.y) / scale / seconds) - hand.vy) * soft;
			[hand.oldX, hand.oldY] = [hand.x, hand.y];
		}
		const [x, y] = [(hand.x - width / 2) / scale, (waterline + top - hand.y) / scale];
		// Liquid gathers under the finger only close to the word.
		const [left, bottom, w, h] = liquid.stage.box;
		const pad = em * 0.3;
		const off = Math.hypot(Math.max(left + pad - x, 0, x - (left + w - pad)), Math.max(bottom + pad - y, 0, y - (bottom + h - pad)));
		const near = over ? hand.weight * Math.exp(-((off / (em * 0.09)) ** 2)) : 0;
		motion.hand(x, y, hand.vx, hand.vy, near);
		liquid.hand = [x, y, near];
		const moves = motion.flow(seconds);
		if (!moves) liquid.touches.forEach((_, i) => i % 3 === 2 && (liquid.touches[i] = 0));
		const now = motion.at(time);
		if (now.turn > 0 && !beaten) {
			beaten = true;
			page.dataset.blood = 'blue';
			if (seconds > 0) {
				liquid.touches.set([0, 0.25, 1], 0);
				motion.touch(0);
				turn = 1;
			}
		}
		// The tagline takes part in the heartbeat: a strong beat and a weak one, from the middle outwards.
		const pulse = (at: number) => {
			const t = now.turn - (Math.abs(at - width / 2) / scale) * 0.13 - 0.08;
			return 0.7 * Math.exp(-(((t - 0.2) / 0.1) ** 2)) + 0.4 * Math.exp(-(((t - 0.55) / 0.12) ** 2));
		};
		const letters = tagline.move(seconds, (at, down) => hand.weight * Math.exp(-(((at - hand.x) ** 2 + (down - hand.y) ** 2) / 70 ** 2)) + pulse(at));
		// The name floats in front of the window: when the pointer moves, they shift against each other.
		const goal = over && hand.here ? ((width / 2 - hand.x) / width) * 0.22 : 0;
		liquid.aside += (goal - liquid.aside) * Math.min(seconds * 4, 1);
		root.style.setProperty('--rest', now.rest.toFixed(4));
		root.style.setProperty('--say', now.say.toFixed(4));
		if (seen) liquid.draw(now, time);
		return { film: !now.done, more: moves || letters || Math.abs(goal - liquid.aside) > 0.002 || Math.abs(hand.weight - (hand.here ? 1 : 0)) > 0.01 || near > 0.01 && Math.hypot(hand.vx, hand.vy) > 0.02 };
	};

	const frame = (ms: number) => {
		asked = 0;
		const gap = last ? ms - last : 16;
		const seconds = Math.min(gap / 1000, 0.05);
		last = ms;
		if (!over) time += seconds * pace;
		// Eight slow frames in a row: draw fewer pixels.
		slow.push(gap);
		if (slow.length >= 8) {
			const usual = slow.toSorted((a, b) => a - b)[4];
			slow.length = 0;
			if (usual > 21 && quality > 0.4) {
				quality *= 0.8;
				arrange();
			}
		}
		const moves = show(seconds);
		if (!moves.film && !over) {
			over = true;
			page.dataset.film = 'over';
		}
		if (!over || moves.more) next();
		else rest();
	};
	const next = () => (asked ||= requestAnimationFrame(frame));
	// Nothing moves: no more frames until somebody touches something. The last picture gets all its pixels.
	const rest = () => {
		last = 0;
		slow.length = 0;
		const reduced = quality;
		if (reduced === 1) return;
		quality = 1;
		arrange();
		show(0);
		// The next movement is drawn as before.
		quality = reduced;
	};
	const wake = () => {
		if (calm.matches || !over || asked) return;
		if (quality < 1) arrange();
		next();
	};
	const toEnd = () => {
		cancelAnimationFrame(asked);
		asked = 0;
		time = 14;
		over = true;
		hand.here = false;
		hand.weight = 0;
		liquid.aside = 0;
		liquid.touches.fill(0);
		tagline.still();
		show(0);
		page.dataset.film = 'over';
	};

	arrange();
	// The picture may come later, and changes when a phone is turned.
	const hang = () => {
		liquid.app(picture);
		arrange();
		if (over && !asked) show(0);
	};
	picture.addEventListener('load', hang);
	if (picture.complete && picture.naturalWidth) hang();
	page.dataset.film = 'playing';
	page.dataset.blood ??= 'red';
	new ResizeObserver(() => {
		arrange();
		tagline.measure();
		show(0);
		wake();
	}).observe(root);
	// Coming back to the page goes on where it was.
	document.addEventListener('visibilitychange', () => (last = 0));
	canvas.addEventListener('webglcontextlost', () => {
		cancelAnimationFrame(asked);
		delete page.dataset.film;
		delete page.dataset.blood;
	});
	// Nobody has to wait: a click, a key or scrolling hurries the film along.
	for (const kind of ['pointerdown', 'wheel', 'touchmove', 'keydown']) addEventListener(kind, () => (pace = 3), { passive: true, once: true });
	calm.addEventListener('change', () => calm.matches && toEnd());

	const follow = (e: PointerEvent) => {
		// Everything was measured before scrolling.
		hand.x = e.clientX;
		hand.y = e.clientY + top - root.getBoundingClientRect().top;
		// Arriving somewhere else is not a movement.
		if (!hand.here) [hand.oldX, hand.oldY, hand.vx, hand.vy] = [hand.x, hand.y, 0, 0];
		hand.here = true;
		wake();
	};
	const leave = () => {
		hand.here = false;
		wake();
	};
	root.addEventListener('pointermove', follow, { passive: true });
	root.addEventListener('pointerleave', leave);
	root.addEventListener('pointercancel', leave);
	root.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && leave());
	root.addEventListener('pointerdown', (e) => {
		if (!over || calm.matches || (e.target as Element).closest('a')) return;
		follow(e);
		// Through the pixel down to the liquid. Above the waterline, the ring starts under the word.
		const x = (hand.x - width / 2) / scale;
		const y = (waterline + top - hand.y) / scale;
		const way = y < 0 ? EYE / (EYE - y) : 1;
		liquid.touches.set([x * way, FAR * (1 - way), 1], turn * 3);
		motion.touch(turn);
		turn = (turn + 1) % TOUCHES;
	});

	// For looking at one moment: /?at=2.4
	const moment = Number(new URLSearchParams(location.search).get('at'));
	if (calm.matches) toEnd();
	else if (moment > 0) {
		time = moment;
		show(0);
	} else next();
}

/** How long the word is, for letters of size 1. */
function lengthOf(text: string, family: string) {
	const ink = document.createElement('canvas').getContext('2d')!;
	ink.font = `${WEIGHT} 200px ${family}`;
	return ink.measureText(text).width / 200;
}

/** The word in white on nothing, from the bottom row up, as the sheet has it. */
function pictureOf(lines: string[], family: string, box: number[], size: number) {
	const canvas = document.createElement('canvas');
	const w = (canvas.width = 1024);
	const h = (canvas.height = Math.round((w * box[3]) / box[2]));
	const ink = canvas.getContext('2d', { willReadFrequently: true })!;
	const unit = w / box[2];
	ink.font = `${WEIGHT} ${size * unit}px ${family}`;
	ink.textAlign = 'center';
	lines.forEach((line, i) => ink.fillText(line, -box[0] * unit, h + (box[1] - (lines.length - 1 - i) * LINE * size) * unit));
	const all = ink.getImageData(0, 0, w, h).data;
	const out = new Uint8Array(w * h);
	for (let row = 0; row < h; row++) for (let x = 0; x < w; x++) out[(h - 1 - row) * w + x] = all[(row * w + x) * 4 + 3];
	return { ink: out, w, h };
}
