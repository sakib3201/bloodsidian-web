// The stone of the last button, broken into shards. It is worked out once, while the site is built.
export const [WIDE, HIGH] = [440, 96];
type Point = [number, number];
export interface Shard {
	points: string;
	/** The way it goes when the stone opens, in pixels, and how far it turns, in degrees. */
	x: number;
	y: number;
	turn: number;
	tone: string;
}

const any = (n: number) => {
	const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
	return v - Math.floor(v);
};
const text = (all: Point[]) => all.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** The middle piece is whole, because the words stand on it: no light may cross them. */
const MIDDLE: Point[] = [[74, 25], [128, 15], [207, 20], [291, 13], [358, 22], [381, 47], [362, 73], [296, 83], [214, 77], [139, 84], [81, 74], [60, 50]];
const RIM: Point[] = [[30, 5], [112, 1], [196, 4], [300, 0], [398, 4], [438, 42], [409, 91], [306, 95], [221, 92], [127, 96], [26, 90], [2, 47]];

export const middle = text(MIDDLE);
export const facets = [[MIDDLE[0], MIDDLE[1], MIDDLE[2], [150, 47], MIDDLE[11]], [MIDDLE[3], MIDDLE[4], MIDDLE[5], [318, 50]], [MIDDLE[7], MIDDLE[8], MIDDLE[9], [250, 58]]].map((f) => text(f as Point[]));

export const shards: Shard[] = RIM.flatMap((a, i) => {
	const next = (i + 1) % RIM.length;
	const [b, c, d] = [RIM[next], MIDDLE[next], MIDDLE[i]];
	// Every piece between rim and middle breaks once more, one way or the other.
	const halves: Point[][] = any(i) > 0.45 ? [[a, b, d], [b, c, d]] : [[a, b, c], [a, c, d]];
	return halves.map((points, k) => {
		const mid = [0, 1].map((n) => points.reduce((all, p) => all + p[n], 0) / points.length);
		const out = [(mid[0] - WIDE / 2) / (WIDE / 2), (mid[1] - HIGH / 2) / (HIGH / 2)];
		const long = Math.hypot(out[0], out[1]);
		const far = 5 + 5 * any(i * 3 + k);
		// Lit from the upper left, like everything on this page.
		const lit = Math.max(0, 0.5 - out[0] * 0.25 - out[1] * 0.35 + (any(i * 7 + k) - 0.5) * 0.7);
		return { points: text(points), x: (out[0] / long) * far, y: (out[1] / long) * far, turn: (any(i * 5 + k) - 0.5) * 9, tone: `rgb(${(12 + 34 * lit).toFixed(0)} ${(14 + 42 * lit).toFixed(0)} ${(22 + 72 * lit).toFixed(0)})` };
	});
});
