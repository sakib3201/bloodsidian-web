// The last scroll scene: the liquid runs in through cracks from all sides, gathers, and becomes the button that opens the
// demo. The button is a normal link; the liquid is only drawn behind its words. Under the pointer it swells a little.
import { Stage, clamp, ease } from './stage';

type Point = [number, number];
/** When the last stream has arrived, when the drop has become a button, and when its words are there. */
const [ARRIVED, SHAPED, SAID] = [0.5, 0.8, 0.95];
/** How long the pieces of a stream are, in pixels, and into how many a crack is cut. The liquid follows a fine line, the light in the crack behind it a coarse one, which has corners. */
const [PIECE, CORNERS] = [13, 24];
/** Where the streams begin: at which side, how far above or below the button in parts of the free room there, how thick
 * they are, and when they start. They stay away from the words. */
const SPRINGS: [number, number, number, number][] = [
	[-1, -0.9, 1, 0], [1, -0.7, 0.9, 0.03], [-1, 0.1, 0.7, 0.08], [1, 0.25, 0.75, 0.06], [-1, 1, 0.85, 0.04], [1, 1, 1, 0.01],
];

export async function playEnding(root: HTMLElement) {
	const stage = new Stage(root);
	const { ink, pen } = stage;
	const go = root.querySelector<HTMLAnchorElement>('[data-go]')!;
	const words = root.querySelectorAll<HTMLElement>('[data-label], [data-more]');
	const drops = new Float32Array(6 * 2048);
	const [boxes, states] = [new Float32Array(24), new Float32Array(18)];
	let button = { x: 0, y: 0, w: 1, h: 1 };
	let ways: Point[][] = [];
	let cracks: Point[][] = [];
	let shown = 0;
	/** The pointer over the button, and how much the liquid follows it. */
	const hand = { x: 0, y: 0, now: 0, wish: 0 };

	const arrange = () => {
		const o = root.querySelector('[data-letters]')!.getBoundingClientRect();
		const r = go.getBoundingClientRect();
		button = { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, w: r.width, h: r.height };
		// Above the button there is room up to the words, below it as much as the screen has.
		const above = button.y - (root.querySelector('p')!.getBoundingClientRect().bottom - o.top) - 24;
		const below = stage.height - button.y;
		const line = (n: number, given?: number) => {
			const [side, part] = SPRINGS[n];
			const [x0, y0] = [side < 0 ? -20 : stage.width + 20, button.y + part * (part < 0 ? above : below)];
			const [dx, dy] = [button.x - x0, button.y - y0];
			const long = Math.hypot(dx, dy);
			const pieces = given ?? Math.round(long / PIECE);
			return Array.from({ length: pieces + 1 }, (_, i): Point => {
				const t = i / pieces;
				const swing = (Math.sin(t * 27 + n * 2.3) * 0.25 + Math.sin(t * 13 + n * 5.1)) * Math.min(long * 0.03, 15) * Math.sin(t * Math.PI);
				return [x0 + dx * t - (dy / long) * swing, y0 + dy * t + (dx / long) * swing];
			});
		};
		ways = SPRINGS.map((_, n) => line(n));
		cracks = SPRINGS.map((_, n) => line(n, CORNERS));
	};

	const draw = (p: number) => {
		shown = p;
		stage.clear();
		const { x, y, w, h } = button;
		let count = 0;
		const drop = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number) => drops.set([x0, y0, x1, y1, r0, r1], count++ * 6);
		const thick = stage.wide ? 7 : 5;
		const heads = SPRINGS.map(([, , , start]) => ease(p, start, ARRIVED - 0.1 + start * 0.8));
		const arrived = heads.reduce((all, v) => all + clamp((v - 0.84) / 0.16), 0) / heads.length;
		// The pool, then the button. Both hold the same liquid, so it gets flatter as it gets wider.
		const wider = ease(p, ARRIVED - 0.02, SHAPED);
		const round = Math.min(h * 0.86, w / 2);
		const r = (round + (h / 2 - round) * wider) * Math.sqrt(arrived) * (1 + 0.05 * hand.now);
		const half = (w / 2 - h / 2) * wider;
		const isInside = ([px, py]: Point) => Math.hypot(Math.max(Math.abs(px - x) - half, 0), py - y) < r - thick * 1.5;

		// Light stays in the cracks for a while, but never over the liquid.
		pen.save();
		const around = new Path2D();
		around.rect(0, 0, stage.width, stage.height);
		if (r > 1) around.roundRect(x - half - r, y - r, (half + r) * 2, r * 2, r);
		pen.clip(around, 'evenodd');
		cracks.forEach((way, n) => stage.crack(way, heads[n], 0.7 * (1 - ease(p, ARRIVED + 0.05, SHAPED))));
		pen.restore();

		const fronts: [Point, number][] = [];
		ways.forEach((way, n) => {
			const [, , wide, start] = SPRINGS[n];
			const all = way.length - 1;
			const head = heads[n] * all;
			const tail = ease(p, start + 0.2, ARRIVED + 0.06 + start * 0.5) * all;
			const width = (t: number) => thick * wide * (0.3 + 0.7 * clamp((t - tail) / (all * 0.35)));
			for (let i = Math.floor(tail); i < head && i < all; i++) {
				const [from, to] = [Math.max(tail, i), Math.min(head, i + 1)];
				const [a, b] = [way[i], way[i + 1]];
				if (isInside(a)) break;
				const at = (t: number): Point => [a[0] + (b[0] - a[0]) * (t - i), a[1] + (b[1] - a[1]) * (t - i)];
				drop(...at(from), ...at(to), width(from), width(to));
				if (i + 1 >= head && head < all) fronts.push([at(to), width(to) * 1.3]);
			}
		});
		ink.joined = count;
		for (const [at, wide] of fronts) drop(...at, ...at, wide, wide);
		if (r > 1) drop(x - half, y, x + half, y, r, r);
		// A large drop is as round as a small one, so its slopes are measured over more pixels.
		const small = stage.wide ? 1.2 : 0.95;
		ink.unit = small + ((h / 2) * 0.075 - small) * ease(p, ARRIVED - 0.05, SHAPED - 0.1);
		if (hand.now > 0.01) {
			// A soft swelling under the pointer, never far outside the edge.
			const hx = Math.max(-half, Math.min(half, hand.x - x));
			const hy = Math.max(-h * 0.24, Math.min(h * 0.24, hand.y - y));
			drop(x + hx, y + hy, x + hx, y + hy, h * 0.27 * hand.now, h * 0.27 * hand.now);
		}
		ink.draw(drops, count, boxes, states, 1, 0, stage.height);
		for (const e of words) e.style.opacity = String(ease(p, SHAPED - 0.06, SAID));
	};

	// It follows the pointer only while there is something to follow.
	let [asked, last] = [0, 0];
	const follow = (ms: number) => {
		const seconds = last ? Math.min((ms - last) / 1000, 0.05) : 0;
		last = ms;
		hand.now += (hand.wish - hand.now) * (1 - Math.exp(-seconds * 9));
		if (Math.abs(hand.wish - hand.now) < 0.004) hand.now = hand.wish;
		const plays = root.dataset.plays !== undefined && shown >= 1;
		if (plays) draw(shown);
		asked = hand.now !== hand.wish && plays ? requestAnimationFrame(follow) : 0;
		if (!asked) last = 0;
	};
	const touch = (e: PointerEvent, wish: number) => {
		if (e.pointerType === 'touch') return;
		const o = root.querySelector('[data-letters]')!.getBoundingClientRect();
		if (wish) [hand.x, hand.y] = [e.clientX - o.left, e.clientY - o.top];
		hand.wish = wish;
		asked ||= requestAnimationFrame(follow);
	};
	go.addEventListener('pointerenter', (e) => touch(e, 1));
	go.addEventListener('pointermove', (e) => touch(e, 1));
	go.addEventListener('pointerleave', (e) => touch(e, 0));
	// For the keyboard it swells in the middle.
	const reach = (wish: number) => {
		[hand.x, hand.y, hand.wish] = [button.x, button.y, wish];
		asked ||= requestAnimationFrame(follow);
	};
	go.addEventListener('focus', () => go.matches(':focus-visible') && reach(1));
	go.addEventListener('blur', () => reach(0));

	await stage.play({ arrange, draw });
}

/** The liquid fills the screen, and the demo opens. Also loads the demo's largest file as soon as somebody aims at the button. */
export function openFrom(go: HTMLAnchorElement, flood: HTMLElement) {
	const early = () => {
		if (matchMedia('(max-width: 719px), (max-height: 419px)').matches) return;
		const link = document.createElement('link');
		Object.assign(link, { rel: 'prefetch', href: '/demo/app.wasm' });
		document.head.append(link);
	};
	go.addEventListener('pointerenter', early, { once: true });
	go.addEventListener('focus', early, { once: true });
	go.addEventListener('click', (e) => {
		if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		e.preventDefault();
		const r = go.getBoundingClientRect();
		flood.style.setProperty('--at', `${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
		flood.dataset.rises = '';
		setTimeout(() => location.assign(go.href), 460);
	});
	// Coming back, the page may be as it was left.
	addEventListener('pageshow', () => delete flood.dataset.rises);
}
