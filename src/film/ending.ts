// What the last button of the homepage does. How it looks is in src/components/Ending.astro.
import { HIGH, WIDE } from './shards';

/** The stone closes when it is first seen, and bursts when it is pressed: light fills the screen, and the demo opens. Also loads the demo's largest file as soon as somebody aims at the button. */
export function openFrom(go: HTMLAnchorElement, flood: HTMLElement) {
	// The light under the shards follows the pointer.
	go.addEventListener('pointermove', (e) => {
		const r = go.getBoundingClientRect();
		go.style.setProperty('--x', `${((e.clientX - r.left) / r.width) * WIDE}px`);
		go.style.setProperty('--y', `${((e.clientY - r.top) / r.height) * HIGH}px`);
	});
	if (!matchMedia('(prefers-reduced-motion: reduce)').matches && go.getBoundingClientRect().top > innerHeight) {
		go.dataset.apart = '';
		const seen = new IntersectionObserver(([{ isIntersecting }]) => {
			if (!isIntersecting) return;
			seen.disconnect();
			go.dataset.closes = '';
			delete go.dataset.apart;
			setTimeout(() => delete go.dataset.closes, 1000);
		}, { threshold: 0.6 });
		seen.observe(go);
	}
	const early = () => {
		if (matchMedia('(max-width: 719px), (max-height: 419px)').matches) return;
		const link = document.createElement('link');
		Object.assign(link, { rel: 'prefetch', href: '/demo/app.wasm' });
		document.head.append(link);
	};
	go.addEventListener('pointerenter', early, { once: true });
	go.addEventListener('focus', early, { once: true });
	go.addEventListener('click', (e) => {
		if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		e.preventDefault();
		const r = go.getBoundingClientRect();
		flood.style.setProperty('--at', `${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
		go.dataset.bursts = '';
		flood.dataset.rises = '';
		setTimeout(() => location.assign(go.href), 460);
	});
	// Coming back, the page may be as it was left.
	addEventListener('pageshow', () => {
		delete flood.dataset.rises;
		delete go.dataset.bursts;
	});
}
