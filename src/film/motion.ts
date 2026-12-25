// Talks to film/film/film.blood, compiled to WebAssembly.

interface Exports {
	memory: WebAssembly.Memory;
	__wasm_call_ctors(): void;
	blood_alloc(bytes: number, align: number): number;
	blood_free(at: number, bytes: number): void;
	film_open(): bigint;
	film_seek(film: bigint, seconds: number): number;
	film_values(film: bigint, at: number, length: number): number;
	film_flow(film: bigint, seconds: number): number;
	film_word(film: bigint, left: number, bottom: number, width: number, height: number): number;
	film_split(film: bigint, across: number, upward: number, from: number): number;
	film_strike(film: bigint, x: number, y: number): number;
	film_hand(film: bigint, x: number, y: number, vx: number, vy: number, weight: number): number;
	film_sheet(film: bigint, at: number, length: number): number;
	film_cracks(size: number, at: number, length: number): number;
	film_ink(p: number, from: number, fromLength: number, to: number, toLength: number): number;
	film_shape(ink: number, inkLength: number, width: number, height: number, soft: number, at: number, length: number): number;
}

/** These repeat constants of film.blood. */
export const LANDS = 2.16;
export const COLS = 72;
export const ROWS = 24;

export interface Moment {
	radius: number;
	y: number;
	stretch: number;
	thread: number;
	threadTop: number;
	light: number;
	rise: number;
	crown: [number, number, number, number];
	beads: number;
	rest: number;
	/** How far the app's window has come up, and how much of the tagline is said. */
	window: number;
	say: number;
	/** Seconds since the red blood began to turn blue, below zero before. */
	turn: number;
	done: boolean;
	/** For each place of the word's sheet: pushed right, pushed up, how molten, how far below the climbing front. */
	sheet: Float32Array;
}

export interface Motion {
	at(seconds: number): Moment;
	/** Lets the word go on moving. False when it rests. */
	flow(seconds: number): boolean;
	/** Where the word is, in units. */
	word(left: number, bottom: number, width: number, height: number): void;
	/** The part of the word that is stone. */
	split(across: number, upward: number, from: number): void;
	/** A blow on the word: stone breaks, liquid is pushed away. */
	strike(x: number, y: number): void;
	hand(x: number, y: number, vx: number, vy: number, weight: number): void;
	/** The cracked stone of the floor, four bytes for each place. */
	cracks(size: number): Uint8Array;
	/** From a picture of the word to distances from its edge, in pixels: sharp and soft by turns. */
	shape(ink: Uint8Array, width: number, height: number, soft: number): Float32Array;
}

let loading: Promise<Exports> | undefined;
/** All scenes use the same program. */
const load = () =>
	(loading ??= (async () => {
		const answer = await fetch('/film.wasm');
		if (!answer.ok) throw new Error(`the film's motion could not be loaded: ${answer.status}`);
		const { instance } = await WebAssembly.instantiate(await answer.arrayBuffer(), {});
		const blood = instance.exports as unknown as Exports;
		blood.__wasm_call_ctors();
		return blood;
	})());

/** Moves melted letters. For each, six numbers go in: from x and y, to x and y, when it starts, and how its way bends. Five
 * come out: x and y, x and y a moment before, and how liquid it is. */
export async function loadInk() {
	const blood = await load();
	let [from, to, size] = [0, 0, 0];
	return (p: number, letters: Float32Array) => {
		const n = letters.length / 6;
		if (size !== n) {
			if (size) blood.blood_free(from, size * 24), blood.blood_free(to, size * 20);
			[from, to, size] = [blood.blood_alloc(n * 24, 4), blood.blood_alloc(n * 20, 4), n];
		}
		new Float32Array(blood.memory.buffer, from, n * 6).set(letters);
		if (!blood.film_ink(p, from, n * 6, to, n * 5)) throw new Error('the letters stopped');
		return new Float32Array(blood.memory.buffer, to, n * 5);
	};
}

export async function loadMotion(): Promise<Motion> {
	const blood = await load();
	const film = blood.film_open();
	const values = blood.blood_alloc(68, 4);
	const cells = COLS * ROWS * 4;
	const sheet = blood.blood_alloc(cells * 4, 4);
	const at = (seconds: number) => {
		if (!blood.film_seek(film, seconds) || !blood.film_values(film, values, 17) || !blood.film_sheet(film, sheet, cells)) {
			throw new Error('the film stopped');
		}
		// The memory can move when it grows, so look at it anew each time.
		const v = new Float32Array(blood.memory.buffer, values, 17);
		return {
			radius: v[0], y: v[1], stretch: v[2], thread: v[3], threadTop: v[4],
			light: v[5], crown: [v[6], v[7], v[8], v[9]] as Moment['crown'], beads: v[10],
			rise: v[11], rest: v[12], window: v[13], say: v[14], turn: v[15], done: v[16] > 0,
			sheet: new Float32Array(blood.memory.buffer, sheet, cells),
		};
	};
	const shape: Motion['shape'] = (ink, width, height, soft) => {
		const from = blood.blood_alloc(ink.length, 4);
		const to = blood.blood_alloc(ink.length * 8, 4);
		new Uint8Array(blood.memory.buffer, from, ink.length).set(ink);
		const done = blood.film_shape(from, ink.length, width, height, soft, to, ink.length * 2);
		const out = new Float32Array(blood.memory.buffer, to, ink.length * 2).slice();
		blood.blood_free(from, ink.length);
		blood.blood_free(to, ink.length * 8);
		if (!done) throw new Error('the word has no shape');
		return out;
	};
	const cracks = (size: number) => {
		const to = blood.blood_alloc(size * size * 4, 4);
		const done = blood.film_cracks(size, to, size * size * 4);
		const out = new Uint8Array(blood.memory.buffer, to, size * size * 4).slice();
		blood.blood_free(to, size * size * 4);
		if (!done) throw new Error('the floor has no cracks');
		return out;
	};
	return {
		at,
		shape,
		cracks,
		flow: (seconds) => blood.film_flow(film, seconds) !== 0,
		word: (...where) => blood.film_word(film, ...where),
		split: (...where) => blood.film_split(film, ...where),
		strike: (...where) => blood.film_strike(film, ...where),
		hand: (...where) => blood.film_hand(film, ...where),
	};
}
