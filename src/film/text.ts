// The first scroll scene: light comes down into
// the text of a diagram, the words go to their boxes, and all other signs melt and run together. The boxes harden into
// obsidian, the arrows stay liquid, and then the diagram moves to its place in the app.
import { NARROW, SOURCE, WIDE, head } from './diagram';
import { loadInk } from './motion';
import { BLUE, SIGN, Stage, TEXT, clamp, ease, mix } from './stage';

/** When the light reaches the text, and when the boxes harden. */
const HITS = 0.1;
const [HARDENS, HARD] = [0.6, 0.72];
/** The same as WAY in ink.blood. */
const WAY = 0.27;

/** Where the signs of each line of the text go: into box or arrow number so and so. The words in quotes keep their shape. */
type Goal = ['box' | 'arrow' | 'word', number];
const GOALS: [string, Goal][][] = [
	[['```mermaid', ['box', 0]]],
	[['flowchart LR', ['box', 0]]],
	[['API', ['word', 0]], ['-->', ['arrow', 0]], ['Queue', ['word', 1]]],
	[['Queue', ['box', 1]], ['-->', ['arrow', 1]], ['A[', ['box', 2]], ['Worker A', ['word', 2]], [']', ['box', 2]]],
	[['Queue', ['box', 1]], ['-->', ['arrow', 2]], ['B[', ['box', 3]], ['Worker B', ['word', 3]], [']', ['box', 3]]],
	[['A', ['box', 2]], ['-->', ['arrow', 3]], ['Store[(', ['box', 4]], ['Store', ['word', 4]], [')]', ['box', 4]]],
	[['B', ['box', 3]], ['-->', ['arrow', 4]], ['Store', ['box', 4]]],
	[['Store', ['box', 5]], ['-->', ['arrow', 5]], ['Webhooks', ['word', 5]]],
	[['```', ['box', 5]]],
];

interface Letter {
	sign: string;
	x: number;
	y: number;
	start: number;
	/** The width of the sign when it belongs to a word that keeps its shape. */
	word: boolean;
}
export async function playText(root: HTMLElement) {
	const stage = new Stage(root);
	const { pen, ink, sans, mono } = stage;
	const [move] = await Promise.all([loadInk(), document.fonts.load(`400 16px ${mono}`, SOURCE.join('')), document.fonts.load(`400 16px ${sans}`, 'APIQueueWorkBStbhs')]);
	let plan = WIDE;
	let letters: Letter[] = [];
	let ways = new Float32Array();
	/** When each box and each arrow begins and ends to fill. */
	let fills: { from: number; to: number }[] = [];
	let panel = { x: 0, y: 0, w: 0, h: 0 };
	/** The size of the signs of the text. */
	let size = 16;
	/** The way of the light, from the top of the stage into the text. */
	let bolt: [number, number][] = [];
	const drops = new Float32Array(6 * 200);
	const [boxes, states] = [new Float32Array(24), new Float32Array(18)];

	const arrange = () => {
		const { area, width, wide } = stage;
		plan = wide ? WIDE : NARROW;
		stage.first = stage.fit(plan.width, plan.height + 12, 1.75);
		const { zoom } = stage.first;
		stage.place(plan.note, { x: plan.note.x, y: plan.note.y, w: plan.width, h: plan.height });

		// The text, as the app shows it.
		const longest = Math.max(...SOURCE.map((line) => line.length));
		const pad = 1.4;
		pen.font = `400 100px ${mono}`;
		const step = pen.measureText('0').width / 100;
		size = Math.min(wide ? 23 : 16, area.w / (longest * step + pad * 2), area.h / (SOURCE.length * 1.62 + pad * 1.6));
		const line = size * 1.62;
		panel = { x: 0, y: 0, w: wide ? size * 24 : area.w, h: line * SOURCE.length + size * pad * 1.6 };
		panel.x = area.x + (area.w - panel.w) / 2;
		panel.y = area.y + (area.h - panel.h) * (wide ? 0.42 : 0.5);
		const hit = { x: panel.x + panel.w * 0.93, y: panel.y };
		// Jagged, but always the same. It comes down beside the heading.
		const [start, wild] = [wide ? Math.min(hit.x + 270, width - 50) : width - 14, wide ? 1 : 0.3];
		bolt = Array.from({ length: 14 }, (_, i) => {
			const t = i / 13;
			const bow = t ** 5;
			return [start + (hit.x - start) * bow + (i === 13 ? 0 : (Math.sin(i * 2.4 + 0.6) * 20 + Math.sin(i * 5.1) * 12) * wild), (hit.y + 2) * t];
		});

		letters = [];
		const goals: { goal: Goal; at: number; of: number }[] = [];
		SOURCE.forEach((text, row) => {
			let from = 0;
			for (const [part, goal] of GOALS[row]) {
				const at = text.indexOf(part, from);
				from = at + part.length;
				[...part].forEach((sign, i) => {
					if (sign === ' ') return;
					letters.push({ sign, x: panel.x + size * pad + (at + i + 0.5) * step * size, y: panel.y + size * pad * 0.8 + (row + 0.5) * line, start: 0, word: goal[0] === 'word' });
					goals.push({ goal, at: i, of: part.length });
				});
			}
		});
		// The melting spreads from where the light hits. The letters of a word leave nearly together.
		const reach = Math.hypot(panel.w, panel.h);
		let first = letters[0];
		letters.forEach((l, i) => {
			if (goals[i].at === 0) first = l;
			const near = l.word ? first : l;
			l.start = 0.2 + 0.17 * (Math.hypot(near.x - hit.x, near.y - hit.y) / reach);
		});

		const arrivals: number[][] = [...plan.boxes, ...plan.arrows].map(() => []);
		ways = new Float32Array(letters.length * 6);
		pen.font = `400 16px ${sans}`;
		letters.forEach((l, i) => {
			const { goal: [kind, n], at } = goals[i];
			let [tx, ty] = [0, 0];
			if (kind === 'arrow') {
				const [x0, y0, x1, y1] = plan.arrows[n];
				const t = (at + 0.5) / 3;
				[tx, ty] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
				arrivals[plan.boxes.length + n].push(l.start);
			} else {
				const { label, x, y, w, h } = plan.boxes[n];
				[tx, ty] = [x + w / 2, y + h / 2];
				if (kind === 'word') tx += pen.measureText(label.slice(0, at)).width + pen.measureText(label[at]).width / 2 - pen.measureText(label).width / 2;
				else tx += w * 0.3 * Math.sin(i * 2.4), (ty += h * 0.25 * Math.cos(i * 1.7));
				arrivals[n].push(l.start);
			}
			ways.set([l.x, l.y, stage.first.x + tx * zoom, stage.first.y + ty * zoom, l.start, kind === 'word' ? 0.05 : ((i % 5) - 2) * 0.06], i * 6);
		});
		fills = arrivals.map((all) => ({ from: Math.min(...all) + WAY * 0.72, to: Math.max(...all) + WAY + 0.03 }));
	};

	const draw = (p: number) => {
		stage.clear();
		pen.textAlign = 'center';

		// The ground of the text goes when its last letters go.
		pen.globalAlpha = 1 - ease(p, 0.26, 0.42);
		pen.fillStyle = '#17171a';
		pen.beginPath();
		pen.roundRect(panel.x, panel.y, panel.w, panel.h, 8);
		pen.fill();
		pen.globalAlpha = 1;

		// Light runs down a crack, and spreads in the text.
		const lit = (p - HITS) / 0.1;
		stage.crack(bolt, clamp(p / HITS), 1 - ease(p, HITS + 0.02, HITS + 0.14));
		const [hx, hy] = bolt[bolt.length - 1];
		const reach = Math.hypot(panel.w, panel.h);
		if (lit > 0 && lit < 1.6) {
			const glow = pen.createRadialGradient(hx, hy, 0, hx, hy, Math.max(reach * lit * 0.8, 1));
			glow.addColorStop(0, 'rgb(107 147 255 / 0)');
			glow.addColorStop(0.75, `rgb(107 147 255 / ${0.22 * clamp(1.6 - lit)})`);
			glow.addColorStop(1, 'rgb(107 147 255 / 0)');
			pen.fillStyle = glow;
			pen.beginPath();
			pen.roundRect(panel.x, panel.y, panel.w, panel.h, 8);
			pen.fill();
		}

		// The diagram moves from the stage to its place in the app, whose window opens around it.
		const { x: left, y: top, zoom, gone, cold } = stage.land(p);
		const first = stage.first;

		// Boxes and arrows fill with what arrives.
		let count = 0;
		plan.boxes.forEach(({ x, y, w, h, drum }, i) => {
			boxes.set([left + (x + w / 2) * zoom, top + (y + h / 2) * zoom, (w / 2) * zoom, (h / 2) * zoom], i * 4);
			const full = ease(p, fills[i].from, fills[i].to);
			// Liquid is round, stone has corners.
			const hard = ease(p, HARDENS + i * 0.006, HARD + i * 0.006);
			states.set([full, hard, ((drum ? 13 : 3) + 11 * (1 - hard)) * zoom], i * 3);
		});
		plan.arrows.forEach(([x0, y0, x1, y1], i) => {
			const { from, to } = fills[plan.boxes.length + i];
			const full = ease(p, from, to);
			if (full <= 0) return;
			const long = Math.hypot(x1 - x0, y1 - y0);
			const end = Math.max(1 - 7 / long, 0) * full;
			const thick = 2.1 * zoom * (0.4 + 0.6 * full);
			drops.set([left + x0 * zoom, top + y0 * zoom, left + (x0 + (x1 - x0) * end) * zoom, top + (y0 + (y1 - y0) * end) * zoom, thick, thick], count++ * 6);
		});

		const now = move(p, ways);
		letters.forEach((l, i) => {
			if (l.word) return;
			const [x, y, tailX, tailY, hot] = now.subarray(i * 5, i * 5 + 5);
			if (hot < 0.05) return;
			const r = size * 0.36 * hot;
			drops.set([x, y, x + (tailX - x) * 0.45, y + (tailY - y) * 0.45, r, r * 0.7], count++ * 6);
		});
		ink.unit = zoom;
		ink.draw(drops, count, boxes, states, 1 - cold, Math.min(panel.y, first.y) - 70, Math.max(panel.y + panel.h, first.y + plan.height * first.zoom) + 70);

		// The tips of the arrows are small splinters.
		if (cold < 1) {
			pen.save();
			pen.translate(left, top);
			pen.scale(zoom, zoom);
			plan.arrows.forEach((a, i) => {
				const { to } = fills[plan.boxes.length + i];
				pen.globalAlpha = ease(p, to - 0.02, to + 0.02) * (1 - cold);
				pen.fillStyle = '#a9c0ff';
				pen.fill(new Path2D(head(a)));
			});
			pen.restore();
			pen.globalAlpha = 1;
		}

		letters.forEach((l, i) => {
			const [x, y, , , hot] = now.subarray(i * 5, i * 5 + 5);
			const blue = ease(lit - Math.hypot(l.x - hx, l.y - hy) / reach, 0, 0.35);
			if (!l.word) {
				// Melting, it goes over into its drop.
				if (p >= l.start + WAY * 0.5 || hot >= 1) return;
				pen.globalAlpha = 1 - hot;
				pen.fillStyle = mix(SIGN, BLUE, blue);
				pen.font = `400 ${size}px ${mono}`;
				pen.fillText(l.sign, x, y);
			} else if (cold < 1) {
				// A word keeps its letters, and only changes from the font of code to that of notes.
				const over = ease(p, l.start + WAY * 0.38, l.start + WAY * 0.6);
				const big = size + (16 * first.zoom - size) * over;
				const [sx, sy] = [left + ((x - first.x) / first.zoom) * zoom, top + ((y - first.y) / first.zoom) * zoom];
				const [px, py, em] = gone > 0 ? [sx, sy, 16 * zoom] : [x, y, big];
				pen.fillStyle = mix(TEXT, BLUE, blue * (1 - ease(p, l.start + WAY * 0.15, l.start + WAY * 0.5)));
				if (over < 1) {
					pen.globalAlpha = 1 - over;
					pen.font = `400 ${em}px ${mono}`;
					pen.fillText(l.sign, px, py);
				}
				if (over > 0) {
					pen.globalAlpha = over * (1 - cold);
					pen.font = `${gone > 0 ? 400 : 500} ${em}px ${sans}`;
					pen.fillText(l.sign, px, py);
				}
			}
			pen.globalAlpha = 1;
		});
	};

	await stage.play({ arrange, draw });
}
