// The second scroll scene: the old lines of a code change melt and become the new ones, then the stone they are written on
// breaks open, and in the crack lies the comment that says why. The places are those of the app's own picture of
// notes/Architecture/Leases.md (src/assets/code-*.webp).
import { loadInk } from './motion';
import { BLUE, MUTED, Stage, TEXT, ease, mix } from './stage';

const [HEAD, ROW, CODE_X] = [135, 24, 86];
/** The stone grows by this for the new lines. */
const NEW = 72;
const LAST = 35;
const OLD = ['job.run()', 'queue.done(job)'];
const MADE = ['with lease(job, seconds=30):', '    job.run()', '    queue.done(job)'];
const WIDE = { note: { w: 1200, h: 500 }, part: { x: 380, y: 197, w: 732, h: 278 }, gap: 36, why: ['A worker that dies gives the job back when its lease ends.'] };
const NARROW = { note: { w: 548, h: 560 }, part: { x: 40, y: 227, w: 468, h: 301 }, gap: 59, why: ['A worker that dies gives the job back when its lease', 'ends.'] };
const STEP = 9;
/** The same as WAY in ink.blood. */
const WAY = 0.27;
const [CRACKS, OPENS, OPEN] = [0.42, 0.52, 0.66];
const GREEN = [150, 205, 170];
/** The same line as in ink.frag.glsl. */
const jag = (x: number) => Math.sin(x * 0.045) + 0.7 * Math.sin(x * 0.11 + 1.3) + 0.5 * (Math.abs((x * 0.037 - Math.floor(x * 0.037)) * 4 - 2) - 1);

export async function playCode(root: HTMLElement) {
	const stage = new Stage(root);
	const { pen, ink, sans, mono } = stage;
	const [move] = await Promise.all([loadInk(), document.fonts.load(`400 15px ${mono}`, MADE.join('')), document.fonts.load(`400 16px ${sans}`, WIDE.why[0])]);
	let plan = WIDE;
	let ways = new Float32Array();
	let signs: { sign: string; x: number; y: number; start: number; row: number }[] = [];
	const drops = new Float32Array(6 * 100);
	const [boxes, states] = [new Float32Array(24), new Float32Array(18)];

	const arrange = () => {
		plan = stage.wide ? WIDE : NARROW;
		const { w, h } = plan.part;
		stage.first = stage.fit(w, h, 1.45);
		stage.place(plan.note, plan.part);
		const from = OLD.flatMap((text, row) => [...text].map((_, i) => [CODE_X + (i + 0.5) * STEP, 99 + row * ROW]));
		signs = MADE.flatMap((text, row) => [...text].map((sign, i) => ({ sign, x: CODE_X + (i + 0.5) * STEP, y: 147 + row * ROW, start: 0.08 + i * 0.0035 + row * 0.012, row }))).filter((s) => s.sign !== ' ');
		ways = new Float32Array(signs.flatMap((s, i) => [...from[(i * 7) % from.length], s.x, s.y, s.start, ((i % 5) - 2) * 0.09]));
	};

	const draw = (p: number) => {
		stage.clear();
		const { w, h } = plan.part;
		const { x: left, y: top, zoom, gone, cold } = stage.land(p);
		const grown = NEW * ease(p, 0.1, 0.32);
		const open = ease(p, OPENS, OPEN);
		const upper = HEAD + grown;
		const lower = upper + plan.gap * open;
		// It stays in the middle while it grows.
		const y0 = (h - lower - LAST) / 2;
		const rough = 3.2 * ease(p, CRACKS - 0.02, CRACKS) * (1 - gone);

		const box = (i: number, y: number, tall: number) => {
			boxes.set([left + (w / 2) * zoom, top + (y0 + y + tall / 2) * zoom, (w / 2) * zoom, (tall / 2) * zoom], i * 4);
			states.set([1, 1, (rough > 0 ? 1 : 3) * zoom], i * 3);
		};
		// One stone, until it cracks.
		const whole = p < CRACKS;
		box(0, 0, whole ? upper + LAST : upper);
		box(1, lower, LAST);
		if (whole) states.fill(0, 3, 6);
		const middle = top + (y0 + (upper + lower) / 2) * zoom;
		ink.unit = zoom;
		ink.quiet = 0.10;
		ink.grain = 74;
		ink.crack = [left, middle, rough * zoom, (24 + (lower - upper) / 2) * zoom];

		const now = move(p, ways);
		let count = 0;
		signs.forEach((_, i) => {
			const [x, y, tailX, tailY, hot] = now.subarray(i * 5, i * 5 + 5);
			if (hot < 0.05) return;
			const r = 5 * hot * zoom;
			drops.set([left + x * zoom, top + (y0 + y) * zoom, left + (x + (tailX - x) * 0.5) * zoom, top + (y0 + y + (tailY - y) * 0.5) * zoom, r, r * 0.7], count++ * 6);
		});
		const { first } = stage;
		ink.draw(drops, count, boxes, states, 1 - cold, first.y - 60, first.y + h * first.zoom + 60);
		if (cold >= 1) return;

		pen.save();
		pen.translate(left, top + y0 * zoom);
		pen.scale(zoom, zoom);
		const shown = 1 - cold;
		const write = (text: string, x: number, y: number, font: string, colour: number[], alpha = 1) => {
			pen.globalAlpha = alpha * shown;
			pen.font = font;
			pen.fillStyle = mix(colour, colour, 0);
			pen.fillText(text, x, y);
		};
		const [code, small] = [`400 15px ${mono}`, `400 12px ${mono}`];
		// Behind the lines, what goes is red and what comes is green, as everywhere.
		const changed = ease(p, 0.06, 0.16);
		const came = ease(p, 0.26, 0.44);
		pen.globalAlpha = shown * changed;
		pen.fillStyle = 'rgb(200 40 45 / 0.20)';
		pen.fillRect(2, 87, w - 4, 48);
		pen.globalAlpha = shown * came;
		pen.fillStyle = 'rgb(30 160 80 / 0.17)';
		pen.fillRect(2, 135, w - 4, Math.max(grown - 3, 0));

		pen.textAlign = 'left';
		write('queue/worker.py', 12, 18, `600 13px ${sans}`, TEXT);
		write('+3 −2', 130, 18, `400 13px ${sans}`, MUTED, came);
		write('... def run(job)', 12, 49, `400 16px ${sans}`, MUTED);
		const numbers = (old: number | null, made: number | null, y: number, alpha = 1) => {
			if (old) write(String(old), 11, y, small, MUTED, alpha);
			if (made) write(String(made), 43, y, small, MUTED, alpha);
		};
		numbers(12, 12, 76);
		write('job = queue.take()', CODE_X, 76, code, TEXT);
		OLD.forEach((text, i) => {
			numbers(13 + i, null, 100 + i * ROW);
			write('-', 69, 100 + i * ROW, code, [240, 100, 105], changed);
			write(text, CODE_X, 100 + i * ROW, code, TEXT, 1 - 0.25 * changed);
		});
		MADE.forEach((_, i) => {
			numbers(null, 13 + i, 148 + i * ROW, came);
			write('+', 69, 148 + i * ROW, code, GREEN, came);
		});
		pen.textAlign = 'center';
		for (const s of signs) {
			const there = ease(p, s.start + WAY * 0.8, s.start + WAY * 1.05);
			if (there <= 0) continue;
			const own = s.row === 0 && s.x < CODE_X + 4 * STEP ? BLUE : TEXT;
			pen.globalAlpha = there * shown;
			pen.font = code;
			pen.fillStyle = mix(BLUE, own, ease(p, s.start + WAY, s.start + WAY + 0.12));
			pen.fillText(s.sign, s.x, s.y + 1);
		}
		pen.textAlign = 'left';
		numbers(15, came > 0.5 ? 16 : 13, lower + 16);
		write('metrics.count(', CODE_X, lower + 16, code, TEXT);
		write('"jobs.done"', CODE_X + 14 * STEP, lower + 16, code, [214, 206, 130]);
		write(')', CODE_X + 25 * STEP, lower + 16, code, TEXT);

		// The comment glows in the crack, and cools down to be read.
		const said = ease(p, OPENS + 0.04, OPEN);
		if (said > 0) {
			const cool = ease(p, OPEN, 0.8);
			pen.shadowColor = `rgb(80 130 255 / ${0.9 * (1 - cool)})`;
			pen.shadowBlur = 16 * zoom * stage.density;
			plan.why.forEach((line, i) => write(line, 54, upper + 20 * open + i * 23, `400 16px ${sans}`, [205 + 27 * cool, 220 + 12 * cool, 255 - 21 * cool], said));
			pen.shadowBlur = 0;
			pen.globalAlpha = said * shown * cool;
			pen.fillStyle = mix(BLUE, BLUE, 0);
			pen.fillRect(44, upper + 3, 2, plan.gap * open - 3);
		}
		// Light runs along the crack before it opens, and stays at both edges for a while.
		const line = (y: number): [number, number][] => Array.from({ length: Math.ceil(w / 6) + 1 }, (_, i) => [Math.min(i * 6, w), y + rough * jag(Math.min(i * 6, w)) * (24 / (24 + (lower - upper) / 2))]);
		const lit = shown * (1 - ease(p, 0.68, 0.82));
		stage.crack(line(upper), ease(p, CRACKS, OPENS), lit);
		if (open > 0) stage.crack(line(lower), 1, lit);
		pen.restore();
		pen.globalAlpha = 1;
	};
	await stage.play({ arrange, draw });
}
