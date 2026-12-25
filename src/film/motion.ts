// Talks to film/film/film.blood, compiled to WebAssembly.

interface Exports {
	memory: WebAssembly.Memory;
	__wasm_call_ctors(): void;
	blood_alloc(bytes: number, align: number): number;
	film_open(): bigint;
	film_seek(film: bigint, seconds: number): number;
	film_values(film: bigint, at: number, length: number): number;
	film_waves(film: bigint, at: number, length: number): number;
}

/** These three repeat constants of film.blood. */
export const POINTS = 256;
export const REACH = 7;
export const LANDS = 2.16;

export interface Moment {
	radius: number;
	y: number;
	stretch: number;
	thread: number;
	threadTop: number;
	light: number;
	rise: number;
	dry: number;
	rest: number;
	done: boolean;
	waves: Float32Array;
}

export async function loadMotion(url: string): Promise<(seconds: number) => Moment> {
	const answer = await fetch(url);
	if (!answer.ok) throw new Error(`the film's motion could not be loaded: ${answer.status}`);
	const { instance } = await WebAssembly.instantiate(await answer.arrayBuffer(), {});
	const blood = instance.exports as unknown as Exports;
	blood.__wasm_call_ctors();
	const film = blood.film_open();
	const values = blood.blood_alloc(40, 4);
	const waves = blood.blood_alloc(POINTS * 8, 4);
	return (seconds) => {
		if (!blood.film_seek(film, seconds) || !blood.film_values(film, values, 10) || !blood.film_waves(film, waves, POINTS * 2)) {
			throw new Error('the film stopped');
		}
		// The memory can move when it grows, so look at it anew each time.
		const v = new Float32Array(blood.memory.buffer, values, 10);
		return {
			radius: v[0], y: v[1], stretch: v[2], thread: v[3], threadTop: v[4],
			light: v[5], rise: v[6], dry: v[7], rest: v[8], done: v[9] > 0,
			waves: new Float32Array(blood.memory.buffer, waves, POINTS * 2),
		};
	};
}
