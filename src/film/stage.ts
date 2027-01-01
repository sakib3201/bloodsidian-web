// What all scroll scenes share: two canvases over the still version, a picture of the real app that the scene ends in, and
// the clock. A scene plays by itself when it comes into view, takes two seconds, and then rests without any work. When it
// has left the view it is ready to play again.
import { Ink } from './ink';

const SECONDS = 2;
/** Screens that show 120 or more pictures a second get every second one: nobody sees the difference, and it is half the work. In milliseconds. */
export const SHORTEST = 9.5;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (v: number, from: number, to: number) => {
	const x = clamp((v - from) / (to - from));
	return x * x * (3 - 2 * x);
};
export const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`;
export const [TEXT, BLUE, SIGN, MUTED] = [[232, 232, 234], [107, 147, 255], [195, 195, 203], [154, 154, 163]];
/** When what was drawn moves to its place in the app, and when it is there. */
export const [LEAVES, LANDS] = [0.8, 0.92];

/** The scene that plays now. Others wait with their preparations, which could make it stop for a moment. */
let playing: Stage | null = null;

export interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}
interface Place {
	x: number;
	y: number;
	zoom: number;
}
export interface Scene {
	arrange(): void;
	/** Draws a moment, from 0 to 1. */
	draw(p: number): void;
}

export class Stage {
	readonly pen: CanvasRenderingContext2D;
	readonly ink: Ink;
	readonly sans: string;
	readonly mono: string;
	width = 0;
	height = 0;
	density = 1;
	wide = true;
	/** Where there is room for the picture. */
	area: Rect = { x: 0, y: 0, w: 0, h: 0 };
	/** Where the drawn things are and how large, before they move into the app. */
	first: Place = { x: 0, y: 0, zoom: 1 };
	private home: Place = this.first;
	private art: HTMLElement;
	private canvas: HTMLCanvasElement;
	private note?: HTMLElement;
	private hidden = [0, 0, 0, 0];

	constructor(readonly root: HTMLElement) {
		this.art = root.querySelector<HTMLElement>('[data-art]')!;
		this.canvas = root.querySelector<HTMLCanvasElement>('[data-letters]')!;
		this.pen = this.canvas.getContext('2d')!;
		this.ink = new Ink(root.querySelector<HTMLCanvasElement>('[data-ink]')!);
		const styles = getComputedStyle(document.documentElement);
		this.sans = styles.getPropertyValue('--font');
		this.mono = styles.getPropertyValue('--font-code');
	}

	private measure() {
		const r = this.canvas.getBoundingClientRect();
		const a = this.art.getBoundingClientRect();
		[this.width, this.height] = [r.width, r.height];
		this.density = Math.min(devicePixelRatio, 2);
		this.canvas.width = Math.round(r.width * this.density);
		this.canvas.height = Math.round(r.height * this.density);
		this.ink.arrange(r.width, r.height, Math.min(this.density, Math.sqrt(1_700_000 / (r.width * r.height))));
		this.area = { x: a.left - r.left, y: a.top - r.top, w: a.width, h: a.height };
		this.wide = innerWidth >= 768;
	}

	/** Puts something of this size into the free room. */
	fit(w: number, h: number, most: number): Place {
		const { area } = this;
		const zoom = Math.min(area.w / w, area.h / h, most);
		return { zoom, x: area.x + (area.w - w * zoom) / 2, y: area.y + (area.h - h * zoom) * (this.wide ? 0.42 : 0.5) };
	}

	/** `size` is that of the app's picture, `part` where in it the drawn thing is. */
	place(size: { w: number; h: number }, part: Rect) {
		const at = this.fit(size.w, size.h, 1);
		this.note = this.art.querySelector<HTMLElement>(`[data-note=${this.wide ? 'wide' : 'narrow'}]`)!;
		Object.assign(this.note.style, { width: `${size.w * at.zoom}px`, transform: `translate(${at.x - this.area.x}px, ${at.y - this.area.y}px)` });
		this.home = { zoom: at.zoom, x: at.x + part.x * at.zoom, y: at.y + part.y * at.zoom };
		this.hidden = [part.y, size.w - part.x - part.w, size.h - part.y - part.h, part.x].map((v) => Math.max(v - 4, 0) * at.zoom);
	}

	/** Where the drawn things are now, and how far they have gone over into the app's picture, whose window opens around them. */
	land(p: number) {
		const gone = ease(p, LEAVES, LANDS);
		const { first, home } = this;
		const open = ease(p, LANDS - 0.03, 0.985);
		const cold = ease(p, LANDS - 0.02, LANDS + 0.02);
		if (this.note) {
			this.note.style.opacity = String(cold);
			this.note.style.clipPath = `inset(${this.hidden.map((v) => `${(v * (1 - open)).toFixed(1)}px`).join(' ')} round ${10 + 6 * (1 - open)}px)`;
		}
		return { x: first.x + (home.x - first.x) * gone, y: first.y + (home.y - first.y) * gone, zoom: first.zoom * (home.zoom / first.zoom) ** gone, gone, cold };
	}

	clear() {
		const { pen } = this;
		pen.setTransform(this.density, 0, 0, this.density, 0, 0);
		pen.clearRect(0, 0, this.width, this.height);
		pen.globalAlpha = 1;
		pen.lineCap = pen.lineJoin = 'round';
		pen.textBaseline = 'middle';
	}

	/** Draws the first part of a crack, with light in it. */
	crack(points: [number, number][], part: number, strength: number) {
		if (part <= 0 || strength <= 0) return;
		const { pen } = this;
		const path = new Path2D();
		let long = 0;
		points.forEach(([x, y], i) => {
			if (i) path.lineTo(x, y), (long += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]));
			else path.moveTo(x, y);
		});
		pen.save();
		pen.globalAlpha = strength;
		pen.setLineDash([long * part, long + 9]);
		for (const [wide, colour] of [[16, 'rgb(40 90 255 / 0.10)'], [7, 'rgb(60 110 255 / 0.28)'], [2.6, '#4a7bff'], [1, '#dfe8ff']] as const) {
			pen.lineWidth = wide;
			pen.strokeStyle = colour;
			pen.stroke(path);
		}
		pen.restore();
	}

	async play(scene: Scene) {
		await this.ink.ready;
		// For looking at one moment: /?scene=0.4
		const held = new URLSearchParams(location.search).get('scene');
		// A rehearsal out of sight: what the graphics chip meets for the first time makes it stop for a moment.
		this.measure();
		scene.arrange();
		for (const p of held === null && this.canvas.getBoundingClientRect().top > innerHeight ? [0.3, 0.45, 0.6, 0.7, 0.88] : []) {
			scene.draw(p);
			await new Promise((on) => requestAnimationFrame(on));
		}
		scene.draw(0);
		let [at, last, asked, plays] = [held === null ? 0 : clamp(Number(held)), 0, 0, false];
		const { root, ink } = this;
		let late = 0;
		const frame = (ms: number) => {
			asked = 0;
			if (!plays || root.dataset.plays === undefined) return;
			if (last && ms - last < SHORTEST) return next();
			// Where pictures take this long there is no film to see: then only its end counts.
			if (last && ms - last > 250 && ++late > 2) at = 1;
			const seconds = last ? Math.min((ms - last) / 1000, 0.1) : 0;
			last = ms;
			ink.clock += seconds;
			at = Math.min(at + seconds / SECONDS, 1);
			scene.draw(at);
			playing = at < 1 ? this : null;
			if (at < 1) next();
		};
		const next = () => (asked ||= requestAnimationFrame(frame));
		new ResizeObserver(() => {
			if (root.dataset.plays === undefined) return;
			this.measure();
			scene.arrange();
			scene.draw(at);
		}).observe(this.canvas);
		new IntersectionObserver(
			([{ isIntersecting, intersectionRatio, intersectionRect }]) => {
				if (held !== null) return;
				if (!isIntersecting) {
					[plays, at, last, late] = [false, 0, 0, 0];
					if (playing === this) playing = null;
					scene.draw(0);
				} else if (!plays && (intersectionRatio >= 0.55 || intersectionRect.height >= innerHeight * 0.6)) {
					// On a low screen a scene can be higher than the window.
					[plays, last] = [true, 0];
					next();
				}
			},
			{ threshold: [0, 0.2, 0.3, 0.4, 0.55, 0.7] },
		).observe(this.canvas);
		// Whoever comes to the picture with the keyboard must see it at once.
		root.addEventListener('focusin', () => {
			if (held !== null || root.dataset.plays === undefined) return;
			[plays, at] = [true, 1];
			if (playing === this) playing = null;
			scene.draw(1);
		});
		matchMedia(STILL).addEventListener('change', (e) => {
			if (e.matches) {
				delete root.dataset.plays;
				this.note?.removeAttribute('style');
			} else root.dataset.plays = '';
		});
	}
}

/** When scenes do not play: nobody wants motion, or a phone lies on its side, where words and picture do not fit at once. */
const STILL = '(prefers-reduced-motion: reduce), (max-height: 30rem)';

/** The computer has no graphics chip, or the opening was too much for it. */
const tooSlow = () => document.documentElement.dataset.slow !== undefined;

const quiet = async () => {
	while (playing || (['waiting', 'playing'].includes(document.documentElement.dataset.film ?? '') && scrollY < 40)) await new Promise((on) => setTimeout(on, 100));
};

/** Scenes get ready one after the other, the nearest one first, and never while something plays. */
const waiting: { root: HTMLElement; start: (root: HTMLElement) => Promise<void> }[] = [];
let busy = false;
const far = ({ root }: { root: HTMLElement }) => {
	const r = root.getBoundingClientRect();
	return Math.abs(r.top + r.height / 2 - innerHeight / 2);
};
const work = async () => {
	if (busy) return;
	busy = true;
	while (waiting.length) {
		await quiet();
		const { root, start } = waiting.sort((a, b) => far(b) - far(a)).pop()!;
		if (tooSlow()) {
			delete root.dataset.plays;
			continue;
		}
		await start(root).catch((why) => {
			delete root.dataset.plays;
			console.warn('The scene cannot play:', why);
		});
	}
	busy = false;
};

/** Gets a scene ready shortly before it is seen. Whatever fails, the still version stays. */
export function prepare(name: string, start: (root: HTMLElement) => Promise<void>) {
	const root = document.querySelector<HTMLElement>(`[data-scene=${name}]`);
	if (!root || matchMedia(STILL).matches || tooSlow()) return;
	// Its room is taken at once, so that the page does not jump later.
	root.dataset.plays = '';
	const near = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			near.disconnect();
			waiting.push({ root, start });
			// First all that came into reach together, so that the nearest of them can be chosen.
			setTimeout(work);
		},
		{ rootMargin: '250%' },
	);
	near.observe(root);
}
