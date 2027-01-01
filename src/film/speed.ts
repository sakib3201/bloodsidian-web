// The fourth scroll scene: one frame of a screen in slow motion. Light runs along the stone at an even pace, and each thing the
// app does fills its channel for as long as it takes. The rows come from the page itself, so nothing is said twice.
import { Stage, clamp, ease } from './stage';

/** How long a screen with 60 pictures a second shows one of them, in milliseconds. */
export const FRAME = 16.7;
/** What `tools/speed.sh` measured on 2027-01-02 with v0.0.2: the middle time of many, the best of three rounds. */
export const MEASURED: [string, number][] = [
	['Search every note', 1.6],
	['Scroll a long note', 1.7],
	['Type in a long note', 1.8],
	['Open a note', 3.3],
];
const [BEGINS, ENDS] = [0.12, 0.92];

export async function playSpeed(root: HTMLElement) {
	const stage = new Stage(root);
	const { pen, ink } = stage;
	let rows: { ms: number; value: HTMLElement; x: number; y: number; w: number; h: number }[] = [];
	const drops = new Float32Array(6 * 12);
	const [boxes, states] = [new Float32Array(24), new Float32Array(18)];

	const arrange = () => {
		const o = root.querySelector('[data-letters]')!.getBoundingClientRect();
		rows = [...root.querySelectorAll<HTMLElement>('[data-ms]')].map((row) => {
			const r = row.querySelector('[data-track]')!.getBoundingClientRect();
			return { ms: Number(row.dataset.ms), value: row.querySelector<HTMLElement>('[data-value]')!, x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
		});
		ink.unit = stage.wide ? 1.15 : 0.9;
	};

	const draw = (p: number) => {
		stage.clear();
		const now = clamp((p - BEGINS) / (ENDS - BEGINS)) * FRAME;
		let count = 0;
		rows.forEach(({ ms, value, x, y, w, h }, i) => {
			boxes.set([x + w / 2, y + h / 2, w / 2, h / 2], i * 4);
			states.set([1, 1, 3], i * 3);
			const done = Math.min(now, ms);
			const thick = h * 0.24;
			const [from, to] = [x + h * 0.5, x + h * 0.5 + (done / FRAME) * (w - h)];
			if (now > 0) drops.set([from, y + h / 2, to, y + h / 2, thick, thick], count++ * 6);
			// While it runs, the front is a drop.
			const runs = now > 0 ? 1 - ease(now, ms, ms + 0.8) : 0;
			if (runs > 0) drops.set([to, y + h / 2, to, y + h / 2, thick * (1 + 0.45 * runs), thick * (1 + 0.45 * runs)], count++ * 6);
			value.style.opacity = String(ease(now, ms - 0.1, ms + 0.5));
		});
		if (!rows.length) return;
		const [a, z] = [rows[0], rows[rows.length - 1]];
		ink.quiet = 0.22;
		ink.draw(drops, count, boxes, states, 1, a.y - 30, z.y + z.h + 30);
		// The light, which needs the whole frame for its way.
		const x = a.x + a.h * 0.5 + (now / FRAME) * (a.w - a.h);
		const line = (y0: number, y1: number, n: number) => Array.from({ length: n }, (_, i): [number, number] => [x + Math.sin(i * 2.4) * 3 + Math.sin(i * 5.1) * 2, y0 + ((y1 - y0) * i) / (n - 1)]);
		const [part, strength] = [ease(p, 0.02, BEGINS), 1 - 0.45 * ease(p, ENDS, 1)];
		// On a phone the names stand between the stones, and nothing may cross them.
		if (stage.wide) stage.crack(line(a.y - 14, z.y + z.h + 14, 16), part, strength);
		else for (const r of rows) stage.crack(line(r.y - 3, r.y + r.h + 3, 6), part, strength);
		pen.globalAlpha = 1;
	};
	await stage.play({ arrange, draw });
}
