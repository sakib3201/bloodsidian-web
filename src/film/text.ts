// The first scroll scene. How far the page is scrolled decides everything, so it runs backwards as well: light comes down into
// the text of a diagram, the words go to their boxes, and all other signs melt and run together. The boxes harden into
// obsidian, the arrows stay liquid, and then the diagram moves to its place in the app.
import { NARROW, SOURCE, WIDE, head, type Plan } from './diagram';
import { Ink } from './ink';
import { loadInk } from './motion';

/** When the light reaches the text, when the boxes harden, and when the diagram moves into the app. */
const HITS = 0.1;
const [HARDENS, HARD] = [0.6, 0.72];
const [LEAVES, LANDS] = [0.8, 0.92];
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
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number, from: number, to: number) => {
	const x = clamp((v - from) / (to - from));
	return x * x * (3 - 2 * x);
};
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(' ')})`;
const [TEXT, BLUE, SIGN] = [[232, 232, 234], [107, 147, 255], [195, 195, 203]];

export async function playText(root: HTMLElement) {
	const art = root.querySelector<HTMLElement>('[data-art]')!;
	const canvas = root.querySelector<HTMLCanvasElement>('[data-letters]')!;
	const pen = canvas.getContext('2d')!;
	const styles = getComputedStyle(document.documentElement);
	const [sans, mono] = ['--font', '--font-code'].map((name) => styles.getPropertyValue(name));
	const [move] = await Promise.all([loadInk(), document.fonts.load(`400 16px ${mono}`, SOURCE.join('')), document.fonts.load(`400 16px ${sans}`, 'APIQueueWorkBStbhs')]);
	const ink = new Ink(root.querySelector<HTMLCanvasElement>('[data-ink]')!);
	root.dataset.plays = '';

	let [width, height, density] = [0, 0, 1];
	let plan = WIDE;
	let letters: Letter[] = [];
	let ways = new Float32Array();
	/** When each box and each arrow begins and ends to fill. */
	let fills: { from: number; to: number }[] = [];
	let panel = { x: 0, y: 0, w: 0, h: 0 };
	/** Where the diagram is and how large, on the stage and in the app, and the size of the signs of the text. */
	let stage = { x: 0, y: 0, zoom: 1 };
	let home = { x: 0, y: 0, zoom: 1 };
	let size = 16;
	let note: HTMLElement;
	/** What of the app's picture is hidden while only the diagram is there: from above, right, below and left, in pixels. */
	let hidden = [0, 0, 0, 0];
	/** The way of the light, from the top of the stage into the text. */
	let bolt: [number, number][] = [];
	const drops = new Float32Array(6 * 200);
	const [boxes, states] = [new Float32Array(24), new Float32Array(18)];

	const arrange = () => {
		const r = canvas.getBoundingClientRect();
		const a = art.getBoundingClientRect();
		[width, height] = [r.width, r.height];
		density = Math.min(devicePixelRatio, 2);
		canvas.width = Math.round(width * density);
		canvas.height = Math.round(height * density);
		ink.arrange(width, height, Math.min(density, Math.sqrt(1_700_000 / (width * height))));
		const [ax, ay] = [a.left - r.left, a.top - r.top];
		plan = innerWidth >= 768 ? WIDE : NARROW;
		const zoom = Math.min(a.width / plan.width, (a.height - 12) / plan.height, 1.75);
		stage = { zoom, x: ax + (a.width - plan.width * zoom) / 2, y: ay + (a.height - plan.height * zoom) * (plan === WIDE ? 0.42 : 0.5) };

		const { w, h, x, y } = plan.note;
		const small = Math.min(a.width / w, a.height / h, 1);
		const [nx, ny] = [(a.width - w * small) / 2, (a.height - h * small) * (plan === WIDE ? 0.42 : 0.5)];
		note = art.querySelector<HTMLElement>(`[data-note=${plan === WIDE ? 'wide' : 'narrow'}]`)!;
		Object.assign(note.style, { width: `${w * small}px`, transform: `translate(${nx}px, ${ny}px)` });
		home = { zoom: small, x: ax + nx + x * small, y: ay + ny + y * small };
		hidden = [y, w - x - plan.width, h - y - plan.height, x].map((v) => (v - 4) * small);

		// The text, as the app shows it.
		const longest = Math.max(...SOURCE.map((line) => line.length));
		const pad = 1.4;
		pen.font = `400 100px ${mono}`;
		const step = pen.measureText('0').width / 100;
		size = Math.min(plan === WIDE ? 23 : 16, a.width / (longest * step + pad * 2), a.height / (SOURCE.length * 1.62 + pad * 1.6));
		const line = size * 1.62;
		panel = { x: 0, y: 0, w: plan === WIDE ? size * 24 : a.width, h: line * SOURCE.length + size * pad * 1.6 };
		panel.x = ax + (a.width - panel.w) / 2;
		panel.y = ay + (a.height - panel.h) * (plan === WIDE ? 0.42 : 0.5);
		const hit = { x: panel.x + panel.w * 0.93, y: panel.y };
		// Jagged, but always the same. It comes down beside the heading.
		const [start, wild] = [plan === WIDE ? Math.min(hit.x + 270, width - 50) : width - 14, plan === WIDE ? 1 : 0.3];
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
			ways.set([l.x, l.y, stage.x + tx * zoom, stage.y + ty * zoom, l.start, kind === 'word' ? 0.05 : ((i % 5) - 2) * 0.06], i * 6);
		});
		fills = arrivals.map((all) => ({ from: Math.min(...all) + WAY * 0.72, to: Math.max(...all) + WAY + 0.03 }));
	};

	const draw = (p: number) => {
		pen.setTransform(density, 0, 0, density, 0, 0);
		pen.clearRect(0, 0, width, height);
		pen.lineCap = pen.lineJoin = 'round';
		pen.textAlign = 'center';
		pen.textBaseline = 'middle';

		// The ground of the text goes when its last letters go.
		pen.globalAlpha = 1 - ease(p, 0.26, 0.42);
		pen.fillStyle = '#17171a';
		pen.beginPath();
		pen.roundRect(panel.x, panel.y, panel.w, panel.h, 8);
		pen.fill();
		pen.globalAlpha = 1;

		// Light runs down a crack, and spreads in the text.
		const down = clamp(p / HITS);
		const lit = (p - HITS) / 0.1;
		const fades = 1 - ease(p, HITS + 0.02, HITS + 0.14);
		if (down > 0 && fades > 0) {
			const path = new Path2D();
			bolt.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
			const long = bolt.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - bolt[i - 1][0], y - bolt[i - 1][1]) : 0), 0);
			pen.setLineDash([long * down, long + 9]);
			for (const [wide, colour] of [[16, 'rgb(40 90 255 / 0.10)'], [7, 'rgb(60 110 255 / 0.28)'], [2.6, '#4a7bff'], [1, '#dfe8ff']] as const) {
				pen.globalAlpha = fades;
				pen.lineWidth = wide;
				pen.strokeStyle = colour;
				pen.stroke(path);
			}
			pen.globalAlpha = 1;
			pen.setLineDash([]);
		}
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
		const gone = ease(p, LEAVES, LANDS);
		const between = (a: number, b: number) => a + (b - a) * gone;
		const [left, top, zoom] = [between(stage.x, home.x), between(stage.y, home.y), stage.zoom * (home.zoom / stage.zoom) ** gone];
		const open = ease(p, LANDS - 0.03, 0.985);
		const cold = ease(p, LANDS - 0.02, LANDS + 0.02);
		note.style.opacity = String(cold);
		note.style.clipPath = `inset(${hidden.map((v) => `${(v * (1 - open)).toFixed(1)}px`).join(' ')} round ${10 + 6 * (1 - open)}px)`;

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
		ink.draw(drops, count, boxes, states, 1 - cold, Math.max(Math.min(panel.y, stage.y) - 70, 0), Math.min(Math.max(panel.y + panel.h, stage.y + plan.height * stage.zoom) + 70, height));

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
				const big = size + (16 * stage.zoom - size) * over;
				const [sx, sy] = [left + ((x - stage.x) / stage.zoom) * zoom, top + ((y - stage.y) / stage.zoom) * zoom];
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

	// The picture follows the page a little softly, so that the steps of a mouse wheel do not show.
	let [shown, asked, last, seen] = [-1, 0, 0, false];
	const wanted = () => {
		const r = root.getBoundingClientRect();
		return clamp(-r.top / (r.height - innerHeight));
	};
	const frame = (ms: number) => {
		asked = 0;
		if (!seen || root.dataset.plays === undefined) return;
		const goal = wanted();
		const gap = last ? ms - last : 16;
		// Nothing scrolls: only the light in the cracks moves, and it needs every second frame.
		const rests = shown === goal;
		if (rests && gap < 30) return next();
		last = ms;
		const seconds = Math.min(gap / 1000, 0.05);
		ink.clock += seconds;
		shown = shown < 0 || Math.abs(goal - shown) < 0.0004 ? goal : shown + (goal - shown) * (1 - Math.exp(-seconds * 14));
		draw(shown);
		// Before the first drop and after the last one there is no light: then nothing is drawn at all.
		if (shown !== goal || (shown > 0.15 && shown < LANDS + 0.02)) next();
		else last = 0;
	};
	const next = () => (asked ||= requestAnimationFrame(frame));
	new ResizeObserver(() => {
		arrange();
		draw(Math.max(shown, 0));
		next();
	}).observe(canvas);
	new IntersectionObserver(([entry]) => {
		seen = entry.isIntersecting;
		last = 0;
		next();
	}).observe(root);
	addEventListener('scroll', () => seen && next(), { passive: true });
	matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
		if (e.matches) {
			delete root.dataset.plays;
			note.removeAttribute('style');
		} else {
			root.dataset.plays = '';
			next();
		}
	});
}
