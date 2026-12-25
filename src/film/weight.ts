// The scroll scene about size: Obsidian's share is a block of obsidian, Bloodsidian's a drop of blood. Their areas on the
// screen stand in the measured proportion. The places come from the page itself, so nothing is said twice.
import { Stage, ease } from './stage';

/** What `tools/size.sh` measured on 2026-12-25, in megabytes: Bloodsidian, then Obsidian. */
export const MEMORY = [48, 438] as const;
export const DISK = [27, 355] as const;
const [HARD, FALLS, LANDS] = [0.52, 0.4, 0.68];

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
		[stones, small] = [find('stone'), find('drop')];
		ink.unit = stage.wide ? 1.15 : 0.9;
		ink.grain = stage.wide ? 46 : 40;
	};

	const draw = (p: number) => {
		stage.clear();
		let count = 0;
		stones.forEach(({ x, y, r, value, amount }, i) => {
			const from = i * 0.07;
			// It swells as liquid, and hardens from its edges.
			const full = ease(p, 0.03 + from, 0.4 + from);
			const hard = ease(p, 0.26 + from, HARD + from);
			boxes.set([x, y, r, r], i * 4);
			states.set([full, hard, 4 + 26 * (1 - hard)], i * 3);
			value.textContent = `${Math.round(amount * full)} MB`;
		});
		small.forEach(({ x, y, r, value, amount }, i) => {
			const t = Math.min(Math.max((p - FALLS - i * 0.08) / (LANDS - FALLS), 0), 1);
			value.style.opacity = String(ease(p, LANDS - 0.02 + i * 0.08, LANDS + 0.1 + i * 0.08));
			value.textContent = `${amount} MB`;
			const born = ease(p, FALLS - 0.2 + i * 0.08, FALLS + 0.02 + i * 0.08);
			if (born <= 0) return;
			// It gathers level with the top of the block, falls faster and faster, long and thin, and comes to rest as a round drop.
			// So it never crosses the words above.
			const high = 2 * stones[i].r - 2 * r;
			const at = y - high * (1 - t * t);
			const tail = Math.min(r * 2.4 * t, high * t * t) * (1 - ease(t, 0.86, 1));
			const thin = 1 - 0.22 * Math.min(tail / r, 1);
			drops.set([x, at, x, at - Math.max(tail, 0.01), r * thin * born, r * thin * born * (1 - 0.75 * Math.min((2 * tail) / r, 1))], count++ * 6);
		});
		ink.quiet = 1;
		ink.draw(drops, count, boxes, states, 1, 0, stage.height);
	};
	await stage.play({ arrange, draw });
}
