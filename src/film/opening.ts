// Plays the opening once, and then lets visitors touch the word and the floor. The page is complete without it: any
// trouble here just shows the still page.
import stone from './floor.webp?url';
import { Letters } from './letters';
import { FADED, Liquid, TOUCHES } from './liquid';
import { type Moment, loadMotion } from './motion';
import { SHORTEST } from './stage';

/** How many pixels are drawn at most. Slow devices get fewer, step by step. */
const MOST_PIXELS = 1_700_000;
/** The camera, as the shader has it: its height above the liquid and its distance. */
const [EYE, FAR] = [1.5, 7.5];
/** How far behind the word the floor ends, as the shader has it: there stands the picture of the app. */
const BEHIND = 1.6;
/** When the splash is over, in seconds. */
const SPLASHED = 3.15;
/** How heavy the word is, from 100 to 900. */
const WEIGHT = 640;
/** From one line of the word to the next, as the style sheet has it. */
const LINE = 0.8;
/** So many seconds after the last movement the light in the cracks stands still. */
const RESTS = 2;
/** Where the film is calm: until the drop gets long, and while the tagline is said and the light fades in. There half as many pictures are
 * enough, and for a browser every picture is work, whatever is on it. The heartbeat between `BEATS` is fast again. In seconds. */
const [HANGS, SAYS] = [0.9, 5];
const BEATS = [6.6, 7.7];
/** So long, in milliseconds, a calm picture waits before it asks for the next one: then every second one is left out. */
const WAITS = 20;

/** The floor as film/floor.mjs worked it out once: that takes far longer than loading it. Its colours are numbers, so nothing may
 * adapt them. */
const loadFloor = async () => {
	const answer = await fetch(stone);
	if (!answer.ok) throw new Error(`the floor could not be loaded: ${answer.status}`);
	return createImageBitmap(await answer.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
};

export async function playOpening(root: HTMLElement) {
	const page = document.documentElement;
	const canvas = root.querySelector('canvas')!;
	const stand = root.querySelector<HTMLElement>('[data-stand]')!;
	const word = root.querySelector<HTMLElement>('[data-word]')!;
	const said = root.querySelector<HTMLElement>('[data-tagline]')!;
	const tagline = new Letters(said);
	const picture = root.querySelector<HTMLElement>('[data-app]')!;
	const pause = root.querySelector<HTMLButtonElement>('[data-pause]')!;
	const calm = matchMedia('(prefers-reduced-motion: reduce)');

	// What has to be fetched is on its way while the graphics programs are made.
	const [early, floor] = [loadMotion(), loadFloor().catch(() => null)];
	early.catch(() => {});
	// A still picture needs neither the drop nor its splash.
	const resting = page.dataset.slow !== undefined;
	const liquid = new Liquid(canvas, resting ? ['floor', 'word', 'splinters'] : undefined);
	const { fontFamily } = getComputedStyle(word);
	const [motion] = await Promise.all([early, document.fonts.load(`${WEIGHT} 100px ${fontFamily}`, 'Blodsian')]);

	let [width, height, scale, top, waterline] = [0, 0, 1, 0, 0];
	/** The size of a letter, in units. */
	let em = 0;
	let made = '';
	let time = 0;
	let over = false;
	let pace = 1;
	let last = 0;
	let asked = 0;
	/** Waits for the next picture where things are calm. */
	let waits = 0;
	let quality = 1;
	const slow: number[] = [];
	/** The pointer in the window, how fast it moves, and how much it counts: it fades in and out. */
	const hand = { x: 0, y: 0, vx: 0, vy: 0, oldX: 0, oldY: 0, here: false, weight: 0 };
	let turn = 0;
	/** The heartbeat that turns the blood blue has sent out its ring. */
	let beaten = false;
	/** How far the picture of the app is moved aside, in pixels: it is farther away, so it moves less. */
	let aside = 0;
	/** Nothing moves but the light in the cracks. */
	let idle = false;
	/** For how many seconds that has been so. */
	let rested = 0;
	/** The visitor wants no motion. */
	let paused = false;
	let seen = true;
	/** This computer is too slow for motion: there is one still picture. */
	let still = page.dataset.slow !== undefined;
	/** The word rests, and the chip has its last shape. */
	let settled = false;
	let now: Moment;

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
		// Blood is liquid and sidian is stone: beside each other, or one above the other.
		const between = (lengthOf(lines[0], fontFamily) - wide / size / 2) * size;
		const split: [number, number, number] = two ? [0, -1, -0.68 * size] : [1, 0, between];
		liquid.care = width < 700 ? 28 : 36;
		picture.style.height = `${waterline - EYE * (1 - FAR / (FAR + BEHIND)) * scale}px`;
		liquid.arrange({ width, height, scale, waterline, box, split, body: size * 0.056 });
		motion.word(...box);
		motion.split(...split);
		em = size;
		const wanted = `${text} ${size.toFixed(3)}`;
		settled = false;
		if (wanted !== made) {
			made = wanted;
			const { ink, w, h } = pictureOf(text, fontFamily, box, size);
			const shape = motion.shape(ink, w, h, Math.max(1, Math.round(w * 0.0045)));
			const unit = box[2] / w;
			for (let i = 0; i < shape.length; i++) shape[i] *= unit;
			liquid.wear(shape, w, h);
		}
	};

	/** Tells the style sheet a number, when it is a new one. */
	const told: Record<string, string> = {};
	const tell = (name: string, value: number, whom: HTMLElement = root) => {
		const text = value.toFixed(3);
		if (told[name] !== text) whom.style.setProperty(name, (told[name] = text));
	};

	/** Draws one frame. */
	const show = (seconds: number) => {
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
		for (let i = 2; i < TOUCHES * 3; i += 3) liquid.touches[i] = Math.min(liquid.touches[i] + seconds, FADED);
		liquid.clock += seconds;
		if (!settled) now = motion.at(time);
		if (now.turn > 0 && !beaten) {
			beaten = true;
			page.dataset.blood = 'blue';
			if (seconds > 0) {
				liquid.touches.set([0, 0.25, 0], 0);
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
		const goal = over && hand.here ? ((width / 2 - hand.x) / width) * 0.12 * scale : 0;
		aside += (goal - aside) * Math.min(seconds * 4, 1);
		tell('--rest', now.rest);
		tell('--say', now.say, said);
		tell('--window', now.window, picture);
		tell('--aside', aside, picture);
		liquid.draw(now, time, !settled);
		settled = over && now.done && !moves && near < 0.01;
		return { film: !now.done, more: moves || letters || Math.abs(goal - aside) > 0.1 || Math.abs(hand.weight - (hand.here ? 1 : 0)) > 0.01 || near > 0.01 && Math.hypot(hand.vx, hand.vy) > 0.02 };
	};

	const frame = (ms: number) => {
		asked = 0;
		const gap = last ? ms - last : 16;
		if (last && gap < SHORTEST) return next();
		let seconds = Math.min(gap / 1000, 0.05);
		if (idle) {
			rested += seconds;
			if (rested > RESTS) return mark();
			// The light slows down before it stands still.
			seconds *= 1 - rested / RESTS;
		}
		last = ms;
		const before = time;
		if (!over) time += seconds * pace;
		// The splash is the hardest to draw. After it there is time for all pixels again.
		if (before < SPLASHED && time >= SPLASHED && quality < 1) {
			quality = 1;
			slow.length = 0;
			arrange();
		}
		slow.push(calmly() ? gap - WAITS : gap);
		// A browser may not say that it has no graphics chip. This shows it.
		if (slow.length === 8 && slow.toSorted((a, b) => a - b)[4] > 90) return giveUp();
		if (slow.length >= 24) {
			const usual = slow.toSorted((a, b) => a - b)[12];
			slow.length = 0;
			// Even the light alone is too much for this device: let it stand still.
			if (idle && usual > 30) return mark();
			// Most of 24 frames were late: draw fewer pixels, but never so few that it looks blurred.
			if (!idle && usual > 21) {
				if (quality > 0.7) {
					quality *= usual > 34 ? 0.7 : 0.88;
					arrange();
				} else if (usual > 48) return giveUp();
			}
		}
		const moves = show(seconds);
		if (!moves.film && !over) {
			over = true;
			page.dataset.film = 'over';
			// What was too much for the film may be easy for the still name.
			quality = 1;
		}
		if (over && !moves.more !== idle) {
			idle = !idle;
			rested = 0;
			slow.length = 0;
			// There is time for all pixels now.
			if (idle) sharpen();
		}
		next();
	};
	const calmly = () => idle || (!over && (time < HANGS || (time > SAYS && !(time > BEATS[0] && time < BEATS[1]))));
	/** Draws no more, until `next`. */
	const halt = () => {
		cancelAnimationFrame(asked);
		clearTimeout(waits);
		asked = waits = 0;
	};
	const next = () => {
		if (seen && !still && !calm.matches && !paused && !asked && !waits) {
			const ask = () => {
				waits = 0;
				asked = requestAnimationFrame(frame);
			};
			if (calmly()) waits = window.setTimeout(ask, WAITS);
			else ask();
		}
		mark();
	};
	/** Says on the button what it does now: stop what moves, or play the film once more. */
	const mark = () => {
		const does = asked || waits ? 'Pause the motion' : 'Play the opening again';
		if (pause.title === does) return;
		pause.title = does;
		pause.setAttribute('aria-label', does);
		pause.toggleAttribute('data-rests', !asked && !waits);
	};
	const sharpen = () => {
		if (liquid.density >= Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (width * height)))) return;
		const reduced = quality;
		quality = 1;
		arrange();
		show(0);
		// The next movement is drawn as before.
		quality = reduced;
	};
	const wake = () => {
		if (still || calm.matches || paused || !over) return;
		rested = 0;
		if (idle) {
			// The pauses of a resting picture are not slowness.
			slow.length = 0;
			last = 0;
			if (quality < 1) arrange();
		}
		idle = false;
		next();
	};
	const toEnd = () => {
		settled = false;
		halt();
		time = 14;
		over = true;
		hand.here = false;
		hand.weight = 0;
		aside = 0;
		liquid.touches.fill(FADED);
		tagline.still();
		show(0);
		page.dataset.film = 'over';
		mark();
	};
	const giveUp = () => {
		still = true;
		page.dataset.slow = '';
		pause.hidden = true;
		toEnd();
	};
	const again = () => {
		settled = false;
		[paused, over, idle, beaten, time, last, pace, rested] = [false, false, false, false, 0, 0, 1, 0];
		page.dataset.film = 'playing';
		page.dataset.blood = 'red';
		next();
	};

	liquid.floor((await floor) ?? motion.cracks(512), 512);
	arrange();
	// It took so long that the words are shown already (Opening.astro). They are not taken away again.
	const late = !page.dataset.film;
	if (!late) {
		page.dataset.film = 'playing';
		page.dataset.blood ??= 'red';
	}
	pause.hidden = still || calm.matches;
	pause.addEventListener('click', () => {
		if (!asked && !waits) return again();
		paused = true;
		toEnd();
	});
	new ResizeObserver(() => {
		arrange();
		tagline.measure();
		show(0);
		wake();
	}).observe(root);
	// Nothing is drawn while it is scrolled away.
	new IntersectionObserver(([entry]) => {
		if (still) return;
		seen = entry.isIntersecting;
		last = 0;
		if (seen && over) next();
	}).observe(root);
	// Coming back to the page goes on where it was.
	document.addEventListener('visibilitychange', () => (last = 0));
	canvas.addEventListener('webglcontextlost', () => {
		halt();
		delete page.dataset.film;
		delete page.dataset.blood;
	});
	// Nobody has to wait: a click, a key or scrolling hurries the film along.
	for (const kind of ['pointerdown', 'wheel', 'touchmove', 'keydown']) addEventListener(kind, () => (pace = 3), { passive: true, once: true });
	calm.addEventListener('change', () => {
		pause.hidden = still || calm.matches;
		if (calm.matches) toEnd();
	});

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
		if (still || !over || calm.matches || paused || (e.target as Element).closest('a, button')) return;
		follow(e);
		const [left, bottom, w, h] = liquid.stage.box;
		const pad = em * 0.25;
		const up = (waterline + top - hand.y) / scale;
		const across = (hand.x - width / 2) / scale;
		if (across > left + pad && across < left + w - pad && up > 0 && up < bottom + h - pad) motion.strike(across, up);
		// Through the pixel down to the floor. Above it, the light starts under the word.
		const x = (hand.x - width / 2) / scale;
		const y = (waterline + top - hand.y) / scale;
		const way = y < 0 ? EYE / (EYE - y) : 1;
		liquid.touches.set([x * way, FAR * (1 - way), 0], turn * 3);
		turn = (turn + 1) % TOUCHES;
	});

	// For looking at one moment: /?at=2.4
	const moment = Number(new URLSearchParams(location.search).get('at'));
	if (still || calm.matches || late) toEnd();
	else if (moment > 0) {
		time = liquid.clock = moment;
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
