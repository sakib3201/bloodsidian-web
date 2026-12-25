// Plays the opening once, and then lets visitors touch the letters and the liquid. The page is complete without it: any
// trouble here just shows the still page.
import { Letters } from './letters';
import { Liquid } from './liquid';
import { loadMotion, POINTS, REACH, TOUCHES, type Moment } from './motion';

/** How many pixels are drawn at most. Slow devices get fewer, step by step. */
const MOST_PIXELS = 1_700_000;
/** The camera, as the shader has it: its height above the liquid and its distance. */
const [EYE, FAR] = [1.5, 7.5];

export async function playOpening(root: HTMLElement) {
	const page = document.documentElement;
	const canvas = root.querySelector('canvas')!;
	const stand = root.querySelector<HTMLElement>('[data-stand]')!;
	const word = root.querySelector<HTMLElement>('[data-word]')!;
	const letters = new Letters(word, true);
	const tagline = new Letters(root.querySelector<HTMLElement>('[data-tagline]')!, false);
	const calm = matchMedia('(prefers-reduced-motion: reduce)');

	const liquid = new Liquid(canvas);
	const { fontSize, fontFamily } = getComputedStyle(word);
	const [motion] = await Promise.all([loadMotion('/film.wasm'), document.fonts.load(`400 ${fontSize} ${fontFamily}`, 'Blodsian')]);

	const picture = document.createElement('canvas');
	let box = new DOMRect();
	let [width, height, scale, top] = [0, 0, 1, 0];
	let time = 0;
	let over = false;
	let pace = 1;
	let last = 0;
	let asked = 0;
	let quality = 1;
	const slow: number[] = [];
	/** The pointer in the window, and how much it counts: it fades in and out. */
	const hand = { x: 0, y: 0, here: false, weight: 0 };
	let turn = 0;
	/** Seconds since the one heartbeat after the film. */
	let beat = -1.6;

	const arrange = () => {
		const r = root.getBoundingClientRect();
		[width, height, top] = [r.width, r.height, r.top];
		const b = stand.getBoundingClientRect();
		box = new DOMRect(b.left, b.top, b.width, b.height);
		liquid.density = Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (width * height))) * quality;
		// The drop is a good size on a wide screen, and on a narrow one its rings still have room.
		scale = Math.min(height * 0.178, width * 0.36);
		liquid.arrange({ width, height, scale, waterline: box.bottom - top, words: new DOMRect(box.left, box.top - top, box.width, box.height) });
	};
	const reflect = () => {
		letters.picture(picture, box);
		liquid.reflect(picture);
	};

	/** Finds the letters where they stand, also while they are still below the surface. */
	const measure = () => {
		root.style.setProperty('--rise', '1');
		letters.measure();
		tagline.measure();
	};

	/** How high the liquid stands on the line where the letters are, at a place in the window. */
	const heightAt = (now: Moment, x: number) => {
		const at = (x - width / 2) / scale;
		let sum = 0;
		for (let row = 0; row <= TOUCHES; row++) {
			const t = liquid.touches.subarray((row - 1) * 3, row * 3);
			if (row && !t[2]) continue;
			const far = row ? Math.hypot(at - t[0], t[1]) : Math.abs(at);
			const i = Math.floor((far / REACH) * POINTS);
			if (i < POINTS) sum += now.waves[(row * POINTS + i) * 2];
		}
		return sum;
	};

	/** Draws one frame. True while something moves. */
	const show = (seconds: number, seen = true) => {
		const rings = motion.flow(seconds);
		if (!rings) for (let i = 0; i < TOUCHES; i++) liquid.touches[i * 3 + 2] = 0;
		const now = motion.at(time);
		hand.weight += ((hand.here ? 1 : 0) - hand.weight) * Math.min(seconds * 9, 1);
		if (over) beat += seconds;
		const near = (x: number, y: number, reach: number) => hand.weight * Math.exp(-(((x - hand.x) ** 2 + (y - hand.y) ** 2) / reach ** 2));
		// Two beats, a strong and a weak one, that run from the middle outwards.
		const pulse = (x: number) => {
			const t = beat - Math.abs(x - width / 2) / width / 2;
			return 0.85 * Math.exp(-(((t - 0.2) / 0.09) ** 2)) + 0.5 * Math.exp(-(((t - 0.52) / 0.1) ** 2));
		};
		const [large, small] = [box.height * 0.62, Math.max(box.height * 0.3, 60)];
		const a = letters.move(seconds, now.dry, (x, y) => {
			const h = now.rise > 0.5 ? heightAt(now, x) : 0;
			return { fill: near(x, y, large) + Math.min(Math.abs(h) * 9, 0.9) + pulse(x), lift: Math.max(h, -0.05) * scale * 0.8 };
		});
		const b = tagline.move(seconds, 1, (x, y) => ({ fill: near(x, y, small) + pulse(x) * 0.6, lift: 0 }));
		root.style.setProperty('--rise', now.rise.toFixed(4));
		root.style.setProperty('--rest', now.rest.toFixed(4));
		if (seen) {
			reflect();
			liquid.draw(now, time);
		}
		return { film: !now.done, more: rings || a || b || (over && beat < 1.6) || Math.abs(hand.weight - (hand.here ? 1 : 0)) > 0.01 };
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
			if (usual > 24 && quality > 0.4) {
				quality *= 0.78;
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
		beat = 9;
		liquid.touches.fill(0);
		letters.still(1);
		tagline.still(1);
		show(0);
		page.dataset.film = 'over';
	};

	arrange();
	page.dataset.film = 'playing';
	new ResizeObserver(() => {
		arrange();
		measure();
		show(0);
		wake();
	}).observe(root);
	// Coming back to the page goes on where it was.
	document.addEventListener('visibilitychange', () => (last = 0));
	canvas.addEventListener('webglcontextlost', () => {
		cancelAnimationFrame(asked);
		delete page.dataset.film;
	});
	// Nobody has to wait: a click, a key or scrolling hurries the film along.
	for (const kind of ['pointerdown', 'wheel', 'touchmove', 'keydown']) addEventListener(kind, () => (pace = 3), { passive: true, once: true });
	calm.addEventListener('change', () => calm.matches && toEnd());

	const follow = (e: PointerEvent) => {
		hand.x = e.clientX;
		hand.y = e.clientY + scrollOffset();
		hand.here = true;
		wake();
	};
	// The letters were measured before scrolling.
	const scrollOffset = () => top - root.getBoundingClientRect().top;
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
		// Through the pixel down to the liquid. Above the waterline, the ring starts under the letters.
		const x = (hand.x - width / 2) / scale;
		const y = (box.bottom - hand.y) / scale;
		const way = y < 0 ? EYE / (EYE - y) : 1;
		liquid.touches.set([x * way, FAR * (1 - way), 1], turn * 3);
		motion.touch(turn);
		turn = (turn + 1) % TOUCHES;
	});

	// For looking at one moment: /?at=2.4
	const moment = Number(new URLSearchParams(location.search).get('at'));
	if (calm.matches) toEnd();
	else if (moment > 0) {
		// The letters need to live through it too.
		for (time = 0; time < moment; time += 1 / 30) show(1 / 30, false);
		time = moment;
		show(0);
	} else next();
}
