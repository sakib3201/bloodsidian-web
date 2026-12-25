// Letters that fill with blood: heavier and bluer near the pointer and where a ring passes.
const REST = 400;
const FULL = 900;

interface Letter {
	node: HTMLElement;
	/** From 0, at rest, to 1, full; and how fast it changes. */
	fill: number;
	speed: number;
	lift: number;
	/** The middle, in pixels of the window. */
	x: number;
	y: number;
}

export class Letters {
	private all: Letter[];

	constructor(private root: HTMLElement, private inLiquid: boolean) {
		this.all = [...root.querySelectorAll<HTMLElement>('[data-letter]')].map((node) => ({ node, fill: 0, speed: 0, lift: 0, x: 0, y: 0 }));
	}

	/** Where the letters are. Call it after the page's layout changed. */
	measure() {
		const boxes = this.all.map((l) => l.node.getBoundingClientRect());
		this.all.forEach((l, i) => {
			l.x = boxes[i].left + boxes[i].width / 2;
			l.y = boxes[i].top + boxes[i].height / 2;
		});
	}

	/** Moves every letter towards how full `wish` wants it. True while something moves. */
	move(seconds: number, dry: number, wish: (x: number, y: number) => { fill: number; lift: number }) {
		let moves = false;
		for (const l of this.all) {
			const want = wish(l.x, l.y);
			// A soft spring without any swinging, in small steps so that slow frames cannot upset it.
			for (let left = seconds; left > 0; left -= 1 / 120) {
				const step = Math.min(left, 1 / 120);
				l.speed += (120 * (Math.min(want.fill, 1) - l.fill) - 21 * l.speed) * step;
				l.fill += l.speed * step;
			}
			if (Math.abs(l.speed) > 0.004 || Math.abs(want.fill - l.fill) > 0.004) moves = true;
			l.lift = want.lift;
			this.wear(l, dry);
		}
		return moves;
	}

	/** Shows the letters at once as they are at rest, with some of the liquid still on them. */
	still(dry: number) {
		for (const l of this.all) {
			l.fill = l.speed = l.lift = 0;
			this.wear(l, dry);
		}
	}

	private wear(l: Letter, dry: number) {
		const fill = Math.max(0, Math.min(l.fill, 1));
		const style = l.node.style;
		style.fontWeight = String(Math.round(REST + (FULL - REST) * fill));
		style.color = `color-mix(in oklab, var(--blue) ${Math.round(100 * Math.max(fill, 1 - dry))}%, var(--text))`;
		if (this.inLiquid) style.top = `${(-l.lift).toFixed(1)}px`;
	}

	/** Draws the letters as the page shows them into a picture of `box`, whose lower edge they stand on. */
	picture(canvas: HTMLCanvasElement, box: DOMRect) {
		// One pixel for each of the page is enough for a blurred reflection.
		const [w, h] = [Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height))];
		if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
		const ink = canvas.getContext('2d', { willReadFrequently: false })!;
		ink.clearRect(0, 0, w, h);
		const { fontSize, fontFamily } = getComputedStyle(this.root);
		for (const l of this.all) {
			const { color, fontWeight } = getComputedStyle(l.node);
			ink.font = `${fontWeight} ${fontSize} ${fontFamily}`;
			ink.fillStyle = color;
			ink.fillText(l.node.textContent!, l.node.getBoundingClientRect().left - box.left, h - l.lift);
		}
	}
}
