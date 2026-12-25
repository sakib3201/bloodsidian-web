// The third scroll scene: blood runs from one note along its links into all others, and what it leaves behind is the graph
// that the app draws.
import { LINKS, NARROW, NOTES, WIDE } from './graph';
import { MUTED, Stage, TEXT, clamp, ease, mix } from './stage';

/** How long the blood needs from one note to the next, and when it starts. */
const [STEP, BEGINS] = [0.17, 0.07];
/** Each vein is drawn in so many straight pieces. */
const PIECES = 14;

/** How many links each note is away from the first one. */
const far = NOTES.map(() => Infinity);
far[0] = 0;
for (let d = 0; d < 9; d++) for (const [a, b] of LINKS) {
	if (far[a] === d) far[b] = Math.min(far[b], d + 1);
	if (far[b] === d) far[a] = Math.min(far[a], d + 1);
}
const many = NOTES.map((_, i) => LINKS.filter((l) => l.includes(i)).length);

export async function playVeins(root: HTMLElement) {
	const stage = new Stage(root);
	const { pen, ink, sans } = stage;
	await document.fonts.load(`400 13px ${sans}`, NOTES.join(''));
	let plan = WIDE;
	/** The part of the app's picture that the graph fills. */
	let part = { x: 0, y: 0, w: 0, h: 0 };
	const drops = new Float32Array(6 * (LINKS.length * (PIECES + 1) + NOTES.length));
	const none = [new Float32Array(24), new Float32Array(18)];

	const arrange = () => {
		plan = stage.wide ? WIDE : NARROW;
		const [xs, ys] = [0, 1].map((k) => plan.places.map((at) => at[k]));
		const [x, y] = [Math.min(...xs) - 16, Math.min(...ys) - 16];
		part = { x, y, w: Math.max(...xs) + (stage.wide ? 90 : 60) - x, h: Math.max(...ys) + 16 - y };
		stage.first = stage.fit(part.w, part.h, 1.5);
		stage.place(plan.note, part);
	};

	const draw = (p: number) => {
		stage.clear();
		const { x: left, y: top, zoom, cold } = stage.land(p);
		const at = plan.places.map(([x, y]) => [left + (x - part.x) * zoom, top + (y - part.y) * zoom]);
		// Living veins are not straight. They become so when the app takes over.
		const alive = 1 - ease(p, 0.66, 0.86);
		let count = 0;
		const add = (...six: number[]) => drops.set(six, count++ * 6);
		LINKS.forEach(([one, two], n) => {
			const [a, b] = far[one] <= far[two] ? [one, two] : [two, one];
			const from = BEGINS + far[a] * STEP + (n % 4) * 0.008;
			const full = ease(p, from, from + STEP);
			if (full <= 0) return;
			const [[ax, ay], [bx, by]] = [at[a], at[b]];
			const bow = (n % 2 ? 1 : -1) * (0.05 + (n % 3) * 0.025) * alive;
			const point = (t: number) => {
				const side = Math.sin(t * Math.PI) * bow + Math.sin(t * Math.PI * 3 + n) * Math.sin(t * Math.PI) * 0.018 * alive;
				return [ax + (bx - ax) * t - (by - ay) * side, ay + (by - ay) * t + (bx - ax) * side];
			};
			// Thick near the heart, thin far from it, and a beat runs along.
			const thick = (t: number) => {
				const beat = Math.exp(-(((t - (p - from - STEP * 0.6) / (STEP * 1.1)) * 5) ** 2));
				return zoom * ((3.5 - 0.65 * Math.min(far[a] + t, 3)) * (0.45 + 0.55 * alive) + 2.2 * beat * alive);
			};
			for (let i = 0; i < PIECES; i++) {
				const [t0, t1] = [(i / PIECES) * full, ((i + 1) / PIECES) * full];
				const [[x0, y0], [x1, y1]] = [point(t0), point(t1)];
				add(x0, y0, x1, y1, thick(t0), -thick(t1));
			}
			if (full < 1) {
				const [x, y] = point(full);
				add(x, y, x, y, 5 * zoom, 5 * zoom);
			}
		});
		at.forEach(([x, y], i) => {
			const from = BEGINS + far[i] * STEP - 0.04;
			const full = i ? ease(p, from, from + 0.09) : 1;
			if (full <= 0) return;
			// A note swells when the blood arrives.
			const swell = 1 + 0.5 * Math.sin(Math.PI * clamp((p - from) / 0.16));
			const calm = i ? 6.5 + Math.min(many[i], 8) * 0.35 : 12;
			const r = (calm + (i ? 2.5 : 4) * alive) * swell * full * zoom * 0.92;
			add(x, y, x, y, r, r);
		});
		ink.unit = zoom;
		const { first } = stage;
		ink.draw(drops, count, none[0], none[1], 1 - cold, first.y - 50, first.y + part.h * first.zoom + 50);

		pen.textAlign = 'left';
		pen.font = `400 ${13 * zoom}px ${sans}`;
		at.forEach(([x, y], i) => {
			if (plan.silent.includes(NOTES[i])) return;
			const from = BEGINS + far[i] * STEP;
			const said = i ? ease(p, from, from + 0.1) : 1;
			pen.globalAlpha = said * (1 - cold);
			pen.lineWidth = 4 * zoom;
			pen.strokeStyle = `rgb(15 15 17 / ${0.75 * alive})`;
			const near = (i ? 12 + 4 * alive : 16 + 6 * alive) * zoom;
			pen.strokeText(NOTES[i], x + near, y);
			pen.fillStyle = mix(MUTED, TEXT, alive);
			pen.fillText(NOTES[i], x + near, y);
		});
		pen.globalAlpha = 1;
	};
	await stage.play({ arrange, draw });
}
