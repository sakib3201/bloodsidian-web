// Letters that fill with blood: heavier and bluer near the pointer.
const REST = 400;
const FULL = 900;

interface Letter {
	node: HTMLElement;
	/** From 0, at rest, to 1, full; and how fast it changes. */
	fill: number;
	/** What the page shows now, in hundredths: a letter is only dressed anew when that changes. */
	worn: number;
	speed: number;
	/** The middle, in pixels of the window. */
	x: number;
	y: number;
}

export class Letters {
	private all: Letter[];

	constructor(root: HTMLElement) {
		this.all = [...root.querySelectorAll<HTMLElement>('[data-letter]')].map((node) => ({ node, fill: 0, worn: -1, speed: 0, x: 0, y: 0 }));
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
	move(seconds: number, wish: (x: number, y: number) => number) {
		let moves = false;
		for (const l of this.all) {
			const want = wish(l.x, l.y);
			// A soft spring without any swinging, in small steps so that slow frames cannot upset it.
			for (let left = seconds; left > 0; left -= 1 / 120) {
				const step = Math.min(left, 1 / 120);
				l.speed += (120 * (Math.min(want, 1) - l.fill) - 21 * l.speed) * step;
				l.fill += l.speed * step;
			}
			if (Math.abs(l.speed) > 0.004 || Math.abs(want - l.fill) > 0.004) moves = true;
			this.wear(l);
		}
		return moves;
	}

	/** Shows the letters at once as they are at rest. */
	still() {
		for (const l of this.all) {
			l.fill = l.speed = 0;
			this.wear(l);
		}
	}

	private wear(l: Letter) {
		const fill = Math.round(Math.max(0, Math.min(l.fill, 1)) * 100) / 100;
		if (fill === l.worn) return;
		l.worn = fill;
		const style = l.node.style;
		style.fontWeight = String(Math.round(REST + (FULL - REST) * fill));
		style.color = `color-mix(in oklab, var(--blue) ${Math.round(100 * fill)}%, var(--text))`;
	}
}
