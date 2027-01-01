// Gets the scroll scenes ready. It is small and always loaded; the film itself (stage.ts and the scenes) only comes when one of them will play.

/** The scene that plays now. Others wait with their preparations, which could make it stop for a moment. */
export const now: { playing: object | null } = { playing: null };

/** When scenes do not play: nobody wants motion, or a phone lies on its side, where words and picture do not fit at once. */
export const STILL = '(prefers-reduced-motion: reduce), (max-height: 30rem)';

/** The computer has no graphics chip, or the opening was too much for it. */
const tooSlow = () => document.documentElement.dataset.slow !== undefined;

const quiet = async () => {
	while (now.playing || (['waiting', 'playing'].includes(document.documentElement.dataset.film ?? '') && scrollY < 40)) await new Promise((on) => setTimeout(on, 100));
};

/** Scenes get ready one after the other, the nearest one first, and never while something plays. */
const waiting: { root: HTMLElement; start: (root: HTMLElement) => Promise<void> }[] = [];
let busy = false;
const far = ({ root }: { root: HTMLElement }) => {
	const r = root.getBoundingClientRect();
	return Math.abs(r.top + r.height / 2 - innerHeight / 2);
};
const work = async () => {
	if (busy) return;
	busy = true;
	while (waiting.length) {
		await quiet();
		const { root, start } = waiting.sort((a, b) => far(b) - far(a)).pop()!;
		if (tooSlow()) {
			delete root.dataset.plays;
			continue;
		}
		await start(root).catch((why) => {
			delete root.dataset.plays;
			console.warn('The scene cannot play:', why);
		});
	}
	busy = false;
};

/** Gets a scene ready shortly before it is seen. Whatever fails, the still version stays. */
export function prepare(name: string, start: (root: HTMLElement) => Promise<void>) {
	const root = document.querySelector<HTMLElement>(`[data-scene=${name}]`);
	if (!root || matchMedia(STILL).matches || tooSlow()) return;
	// Its room is taken at once, so that the page does not jump later.
	root.dataset.plays = '';
	const near = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			near.disconnect();
			waiting.push({ root, start });
			// First all that came into reach together, so that the nearest of them can be chosen.
			setTimeout(work);
		},
		{ rootMargin: '250%' },
	);
	near.observe(root);
}
