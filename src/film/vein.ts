// The lower edge of a header is a crack in obsidian, and blood runs along it. From the crack a fissure leads up to every link.
const NS = 'http://www.w3.org/2000/svg';
const [STEP, BELOW] = [23, 9];

/** `reach` tells how far the blood should come, in pixels. It is asked after every scroll, and when `ask` is called. */
export function vein(bar: HTMLElement, reach: () => number) {
	const calm = matchMedia('(prefers-reduced-motion: reduce)');
	// Without a graphics chip every picture of a movement is work for the processor, so the blood is there at once.
	const slow = document.documentElement.dataset.slow !== undefined;
	const make = (name: string, kind: string, into: Element) => {
		const e = document.createElementNS(NS, name);
		e.setAttribute('class', kind);
		into.append(e);
		return e;
	};
	const svg = document.createElementNS(NS, 'svg');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('class', 'vein');
	const [stone, crack] = [make('path', 'stone', svg), make('path', 'crack', svg)];
	const blood = make('path', 'blood', svg) as SVGPathElement;
	const drop = make('circle', 'drop', svg);
	drop.setAttribute('r', '3.2');
	const links = [...bar.querySelectorAll<HTMLElement>('a, button')];
	const fissures = links.map((link) => {
		const f = make('path', 'fissure', svg);
		f.setAttribute('pathLength', '1');
		const lit = (on: boolean) => () => f.classList.toggle('lit', on || link.matches(':focus-visible'));
		link.addEventListener('pointerenter', lit(true));
		link.addEventListener('pointerleave', lit(false));
		link.addEventListener('focus', lit(false));
		link.addEventListener('blur', () => f.classList.remove('lit'));
		return f;
	});
	bar.prepend(svg);

	let points: [number, number][] = [];
	const height = (x: number) => {
		const i = Math.min(Math.max(Math.ceil(x / STEP), 1), points.length - 1);
		const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]];
		return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
	};
	let [at, asked] = [0, 0];
	const show = () => {
		blood.style.clipPath = `inset(-9px calc(100% - ${at.toFixed(1)}px) -9px -9px)`;
		drop.setAttribute('cx', at.toFixed(1));
		drop.setAttribute('cy', height(at).toFixed(1));
		drop.classList.toggle('dry', at < 3);
		links.forEach((link, i) => link.classList.toggle('reached', at >= middles[i] - 6));
	};
	let middles: number[] = [];
	const flow = () => {
		asked = 0;
		const to = reach();
		at = calm.matches || slow || Math.abs(to - at) < 0.4 ? to : at + (to - at) * 0.16;
		show();
		if (at !== to) ask();
	};
	const ask = () => void (asked ||= requestAnimationFrame(flow));
	const arrange = () => {
		const r = bar.getBoundingClientRect();
		const low = r.height;
		points = Array.from({ length: Math.ceil(r.width / STEP) + 2 }, (_, i) => {
			const any = Math.sin(i * 127.1 + 3.7) * 43758.5453;
			return [i * STEP, low - 1 + (any - Math.floor(any) - 0.35) * BELOW * (i % 3 ? 0.55 : 1)];
		});
		const line = points.map(([x, y]) => `${x},${y.toFixed(1)}`).join(' L');
		svg.setAttribute('viewBox', `0 0 ${r.width} ${low + BELOW}`);
		svg.style.height = `${low + BELOW}px`;
		stone.setAttribute('d', `M0,0 L${line} V0 Z`);
		crack.setAttribute('d', `M${line}`);
		blood.setAttribute('d', `M${line}`);
		// The clip counts from the box of the svg, not of the line.
		blood.style.setProperty('transform-box', 'view-box');
		middles = links.map((link) => {
			const l = link.getBoundingClientRect();
			return l.width ? l.left - r.left + l.width / 2 : Infinity;
		});
		links.forEach((link, i) => {
			const [x, l] = [middles[i], link.getBoundingClientRect()];
			if (x === Infinity) return fissures[i].setAttribute('d', '');
			// Up to just under the words, with two short side cracks.
			const y = height(x), up = Math.max(Math.min(y - (l.bottom - r.top - parseFloat(getComputedStyle(link).paddingBottom) + 1), 15), 6);
			fissures[i].setAttribute('d', `M${x},${y} l-3,${-up * 0.4} l5,${-up * 0.25} l-3,${-up * 0.35} M${x},${y} L${x - 15},${height(x - 15)} l-6,${-up * 0.45} M${x},${y} L${x + 12},${height(x + 12)} l7,${-up * 0.55}`);
		});
		ask();
	};
	new ResizeObserver(arrange).observe(bar);
	document.fonts.ready.then(arrange);
	addEventListener('scroll', ask, { passive: true });
	arrange();
	return { ask, middle: (link: HTMLElement) => middles[links.indexOf(link)] };
}
