// The scroll scene about size: Obsidian's share is a stone in its own purple. Bloodsidian's is a drop of blood that lands and
// hardens into a small rock with blue light in its cracks. Their areas on the screen stand in the measured proportion. The places come from the page itself, so nothing is said twice.
import { Stage, ease } from './stage';

/** What `tools/size.sh` measured on 2027-01-02 with v0.0.2, in megabytes: Bloodsidian, then Obsidian. */
export const MEMORY = [52, 439] as const;
export const DISK = [31, 355] as const;
const [HARD, FALLS, LANDS, SET] = [0.5, 0.28, 0.54, 0.84];

export async function playWeight(root: HTMLElement) {
	const stage = new Stage(root);
	const { ink } = stage;
	const drops = new Float32Array(6 * 8);
	const [boxes, states] = [new Float32Array(24), new Float32Array(18)];
	type Thing = { x: number; y: number; r: number; value: HTMLElement; amount: number };
	let stones: Thing[] = [];
	let small: Thing[] = [];

	const arrange = () => {
		const o = root.querySelector('[data-letters]')!.getBoundingClientRect();
		const find = (name: string) =>
			[...root.querySelectorAll<HTMLElement>(`[data-${name}]`)].map((e): Thing => {
				const r = e.getBoundingClientRect();
				const value = e.closest('div')!.querySelector<HTMLElement>('[data-value]')!;
				return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, r: r.width / 2, value, amount: Number(value.dataset.value) };
			});
		[stones, small] = [find('stone'), find('pebble')];
		ink.unit = stage.wide ? 1.15 : 0.9;
		ink.grain = stage.wide ? 24 : 17;
		ink.gems.set([1, 1, -1, -1]);
	};

	/** Only a new number is work for the page. */
	const say = (value: HTMLElement, words: string) => {
		if (value.textContent !== words) value.textContent = words;
	};
	const draw = (p: number) => {
		let count = 0;
		stones.forEach(({ x, y, r, value, amount }, i) => {
			const from = i * 0.07;
			// It swells as liquid, and hardens from its edges.
			const full = ease(p, 0.03 + from, 0.4 + from);
			const hard = ease(p, 0.26 + from, HARD + from);
			boxes.set([x, y, r, r], i * 4);
			states.set([full, hard, 4 + 26 * (1 - hard)], i * 3);
			say(value, `${Math.round(amount * full)} MB`);
		});
		small.forEach(({ x, y, r, value, amount }, i) => {
			const late = i * 0.08;
			const t = Math.min(Math.max((p - FALLS - late) / (LANDS - FALLS), 0), 1);
			value.style.opacity = String(ease(p, LANDS + late, LANDS + 0.12 + late));
			say(value, `${amount} MB`);
			// Where it lands it spreads to its square, and then it turns to rock.
			const spread = ease(p, LANDS - 0.02 + late, LANDS + 0.13 + late);
			const hard = ease(p, LANDS + 0.08 + late, SET + late);
			boxes.set([x, y, r, r], (2 + i) * 4);
			states.set([spread, hard, 4 + (r - 4) * (1 - ease(p, LANDS + 0.04 + late, SET - 0.06 + late))], (2 + i) * 3);
			const born = ease(p, FALLS - 0.2 + late, FALLS + 0.02 + late) * (1 - spread);
			if (born <= 0.01) return;
			// It gathers level with the top of the block and falls faster and faster, long and thin. So it never crosses the words above.
			const size = r * 0.8;
			const high = 2 * stones[i].r - 2 * r;
			const at = y - high * (1 - t * t);
			const tail = Math.min(size * 2.4 * t, high * t * t) * (1 - ease(t, 0.86, 1));
			const thin = 1 - 0.22 * Math.min(tail / size, 1);
			drops.set([x, at, x, at - Math.max(tail, 0.01), size * thin * born, size * thin * born * (1 - 0.75 * Math.min((2 * tail) / size, 1))], count++ * 6);
		});
		ink.quiet = 1;
		ink.draw(drops, count, boxes, states, 1, 0, stage.height);
	};
	await stage.play({ arrange, draw });
}
