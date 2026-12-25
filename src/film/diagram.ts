// The diagram of the first scroll scene: its text, and where the app draws each part of it, wide and narrow. The places are
// measured in the app's own pictures of notes/Architecture/Job queue.md.
export const SOURCE = ['```mermaid', 'flowchart LR', '    API --> Queue', '    Queue --> A[Worker A]', '    Queue --> B[Worker B]', '    A --> Store[(Store)]', '    B --> Store', '    Store --> Webhooks', '```'];

export interface Box {
	label: string;
	x: number;
	y: number;
	w: number;
	h: number;
	/** A store is drawn as a drum. */
	drum?: boolean;
}
export interface Plan {
	width: number;
	height: number;
	boxes: Box[];
	/** From x and y to x and y, where the tip of the arrow is. */
	arrows: [number, number, number, number][];
	/** The app's picture of the note (src/assets/note-*.webp): its size, and where in it the diagram is. */
	note: { w: number; h: number; x: number; y: number };
}

const LABELS = ['API', 'Queue', 'Worker A', 'Worker B', 'Store', 'Webhooks'];
const plan = (width: number, height: number, note: Plan['note'], places: number[][], arrows: Plan['arrows']): Plan => ({
	note,
	width,
	height,
	boxes: places.map(([x, y, w, h], i) => ({ label: LABELS[i], x, y, w, h, drum: i === 4 })),
	arrows,
});
export const WIDE = plan(
	680,
	122,
	{ w: 1200, h: 430, x: 381, y: 229 },
	[[1, 40, 61, 42], [121, 40, 84, 42], [265, 1, 105, 42], [265, 80, 105, 42], [429, 30, 77, 62], [564, 40, 116, 42]],
	[[62, 61, 120, 61], [205, 46, 264, 34], [205, 76, 264, 88], [370, 35, 428, 45], [370, 87, 428, 77], [506, 61, 563, 61]],
);
export const NARROW = plan(
	250,
	467,
	{ w: 548, h: 770, x: 41, y: 259 },
	[[95, 1, 61, 42], [83, 102, 84, 42], [1, 203, 106, 42], [144, 203, 106, 42], [87, 304, 77, 62], [68, 425, 115, 42]],
	[[125, 43, 125, 101], [104, 144, 70, 202], [147, 144, 181, 202], [69, 245, 98, 304], [182, 245, 153, 304], [125, 366, 125, 424]],
);

/** The head of an arrow. */
export function head([x0, y0, x1, y1]: Plan['arrows'][number]) {
	const far = Math.hypot(x1 - x0, y1 - y0);
	const [dx, dy] = [(x1 - x0) / far, (y1 - y0) / far];
	const at = (back: number, side: number) => `${(x1 - dx * back - dy * side).toFixed(1)} ${(y1 - dy * back + dx * side).toFixed(1)}`;
	return `M${at(0, 0)}L${at(10, 4.5)}L${at(10, -4.5)}z`;
}
