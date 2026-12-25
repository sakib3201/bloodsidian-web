// The app in the page: opens it, tells it what the visitor does, and does for it what only a page can do.
import { EV } from './blood/abi.js';
import { openWindow } from './blood/window.js';
import { forget, keep, kept, onOther, type Vault } from './keep';
import { Painter, loadFonts, type Frame } from './paint';

const FOLDER = '/demo/';
/** What `news` answers and what `tell` can be asked for, in the app's web/in_browser.blood. */
const NEWS = { vault: 1, link: 2, copied: 4, place: 8, hand: 16, graph: 32, asks: 64 };
const TELL = { vault: 0, link: 1, copied: 2, title: 3 };
/** After the last touch the app is asked a few times more, because it saves and tidies up after a pause. */
const [ASK_EVERY, ASK_FOR] = [250, 6000];

const CODES: Record<string, number> = {
	Tab: 9, Enter: 13, Escape: 27, Backspace: 127, ArrowUp: 0xf700, ArrowDown: 0xf701, ArrowLeft: 0xf702, ArrowRight: 0xf703,
	F2: 0xf705, Delete: 0xf728, Home: 0xf729, End: 0xf72b, PageUp: 0xf72c, PageDown: 0xf72d,
};
const [CTRL, SHIFT, ALT, AGAIN] = [1, 2, 4, 16];
/** The page's buttons press the app's own keys. A browser keeps Ctrl+N for itself, so that one works only from here. */
export const PRESS = { note: ['n', CTRL], find: ['f', CTRL | SHIFT], graph: ['g', CTRL] } as const;
const mods = (e: KeyboardEvent | MouseEvent) => (e.metaKey || e.ctrlKey ? CTRL : 0) | (e.shiftKey ? SHIFT : 0) | (e.altKey ? ALT : 0);
/** Keys that stay with the browser: reload, tabs, the address, zoom and its tools. */
const isBrowsers = (e: KeyboardEvent) => {
	const key = e.key.toLowerCase();
	return (e.ctrlKey || e.metaKey) && !e.altKey && (e.shiftKey ? 'ijcrtnw' : 'rtlnwq+-=0').includes(key);
};

type Exports = Record<string, (...all: any[]) => number> & { memory: WebAssembly.Memory; blood_free(at: number, size: number): void };
interface Window {
	step(now: number, kind?: number, mods?: number, a?: number, b?: number): Frame;
	ask<T>(fn: (e: Exports, handle: bigint, alloc: (size: number) => number) => T): T;
}

/** Reads a file and tells how much of it has come. */
async function load(url: string, heard: (part: number) => void) {
	const answer = await fetch(url);
	if (!answer.ok || !answer.body) throw Error(`${url}: ${answer.status}`);
	// A packed file tells its packed size, so this is only good enough for a line that grows.
	const size = Number(answer.headers.get('content-length')) || 2_300_000;
	const parts: BlobPart[] = [];
	let got = 0;
	const reader = answer.body.getReader();
	for (let next = await reader.read(); !next.done; next = await reader.read()) {
		parts.push(next.value);
		got += next.value.length;
		heard(Math.min(got / Math.max(size, answer.headers.get('content-encoding') ? 6_000_000 : size), 1));
	}
	return new Blob(parts).arrayBuffer();
}

export interface Told {
	loading(part: number): void;
	title(name: string): void;
	/** The browser keeps nothing, or another tab wrote over it. */
	trouble(why: 'full' | 'other'): void;
	/** The app stopped. What was written until then is kept. */
	stopped(why: unknown): void;
}

/** With `reads` the notes cannot be changed, and the keyboard on the screen comes only for searching. */
export async function openApp(canvas: HTMLCanvasElement, field: HTMLTextAreaElement, told: Told, reads = false) {
	const painter = new Painter(canvas);
	const [bytes, examples] = await Promise.all([
		load(`${FOLDER}app.wasm`, told.loading),
		fetch(`${FOLDER}notes.json`).then((r) => r.json() as Promise<Vault>),
		loadFonts(`${FOLDER}fonts/`),
	]);
	painter.size();
	const ui: Window = await openWindow(bytes, painter.width, painter.height, matchMedia('(prefers-reduced-motion: reduce)').matches);

	/** Hands bytes to one of the app's functions. */
	const give = (name: string, data: Uint8Array, ...first: unknown[]) =>
		ui.ask((e, handle, alloc) => {
			const at = alloc(Math.max(data.length, 1));
			new Uint8Array(e.memory.buffer, at, data.length).set(data);
			const count = name === 'set_width' ? data.length / 4 : data.length;
			const good = e[name](handle, ...first, at, count);
			e.blood_free(at, Math.max(data.length, 1));
			return !!good;
		});
	const tell = (what: number) =>
		ui.ask((e, handle, alloc) => {
			const size = e.tell(handle, what) >>> 0;
			if (!size) return '';
			const at = alloc(size);
			const got = e.read_said(handle, at, size) >>> 0;
			const text = new TextDecoder().decode(new Uint8Array(e.memory.buffer, at, got));
			e.blood_free(at, size);
			return text;
		});
	const write = new TextEncoder();

	const before = kept();
	/** Whether a note differs from the examples. */
	let changed = !!before.notes;
	const widths = painter.widths();
	give('set_width', new Uint8Array(widths.buffer));
	const zone = -new Date().getTimezoneOffset() * 60;
	const vault: Vault = { notes: before.notes ?? examples.notes, folders: before.folders ?? [], open: examples.open, saved: before.saved ?? examples.saved, reads };
	// The first note tells how to undo changes, which phones cannot make.
	if (reads) vault.notes = vault.notes.map((n) => ({ ...n, text: n.text.replace(' Your changes stay in this browser, and **Reset** at the top undoes them all.', '') }));
	// Pictures on the homepage lead to one note, or to the graph.
	const wish = new URLSearchParams(location.search);
	const wished = wish.get('note') && vault.notes.find((n) => n.path.endsWith(`/${wish.get('note')}.md`) || n.path === `${wish.get('note')}.md`)?.path;
	if (wished) {
		vault.open = wished;
		const saved = vault.saved as { tabs?: string[]; active?: number } | undefined;
		if (saved) {
			const tabs = saved.tabs ?? [];
			if (!tabs.includes(wished)) tabs.push(wished);
			vault.saved = { ...saved, tabs, active: tabs.indexOf(wished) };
		}
	}
	const zero = BigInt(Math.round(performance.timeOrigin)) * 1_000_000n;
	if (!give('open_vault', write.encode(JSON.stringify(vault)), zero, BigInt(zone))) {
		// What was kept cannot be read. The examples can.
		if (!give('open_vault', write.encode(JSON.stringify({ notes: examples.notes, folders: [], open: examples.open, saved: examples.saved, reads })), zero, BigInt(zone))) throw Error('The notes cannot be opened');
		changed = false;
	}

	let [frame, clock, until, dead, name] = [0, 0, 0, false, ''];
	let gone = false;
	/** The graph is open: a finger moves it. */
	let graph = false;
	/** The app waits for a word to search for. */
	let asks = false;
	let waits: ReturnType<typeof setTimeout> | undefined;
	const save = () => {
		clearTimeout(waits);
		waits = undefined;
		if (gone || dead) return;
		const { notes, folders, saved } = JSON.parse(tell(TELL.vault)) as Vault;
		if (!keep(changed ? { notes, folders, saved } : { saved })) told.trouble('full');
	};
	const errands = () => {
		const news = ui.ask((e, handle) => e.news(handle)) >>> 0;
		graph = !!(news & NEWS.graph);
		asks = !!(news & NEWS.asks);
		canvas.style.cursor = news & NEWS.hand ? 'pointer' : 'default';
		if (news & NEWS.vault) changed = true;
		if (news & (NEWS.vault | NEWS.place)) waits ??= setTimeout(save, 400);
		if (news & NEWS.copied) navigator.clipboard?.writeText(tell(TELL.copied)).catch(() => {});
		if (news & NEWS.link) {
			const url = tell(TELL.link);
			if (/^https?:\/\//i.test(url)) open(url, '_blank', 'noopener');
		}
		const now = tell(TELL.title);
		if (now !== name) {
			told.title((name = now));
			// What was searched for is found: the keyboard may go.
			if (reads) field.blur();
		}
	};
	const times: { step: number[]; paint: number[] } = { step: [], paint: [] };
	/** One step of the app and one picture. Without a `kind` it only sees that time has passed. */
	const step = (kind = 0, held = 0, a = 0, b = 0) => {
		if (dead) return;
		cancelAnimationFrame(frame);
		clearTimeout(clock);
		try {
			const from = performance.now();
			const shown = ui.step(from, kind, held, a, b);
			const mid = performance.now();
			painter.paint(shown);
			if (times.step.length < 5000) times.step.push(mid - from), times.paint.push(performance.now() - mid);
			errands();
			if (kind) until = from + ASK_FOR;
			if (shown.wakeup.kind === 'now') frame = requestAnimationFrame(() => step());
			else {
				const at = shown.wakeup.kind === 'at' ? shown.wakeup.deadline! - performance.now() : Infinity;
				const wait = Math.min(at, performance.now() < until ? ASK_EVERY : Infinity);
				if (wait < Infinity) clock = window.setTimeout(() => step(), Math.max(0, wait));
			}
		} catch (why) {
			dead = true;
			told.stopped(why);
		}
	};
	const settle = () => {
		if (dead || gone) return;
		ui.ask((e, handle) => e.settle(handle));
		if (ui.ask((e, handle) => e.news(handle)) & NEWS.vault) changed = true;
		save();
	};

	// Several moves within one picture count as one.
	let moved: [number, number] | null = null;
	let asked = 0;
	const where = (e: { clientX: number; clientY: number } | { x: number; y: number }): [number, number] => {
		const r = canvas.getBoundingClientRect();
		const [x, y] = 'clientX' in e ? [e.clientX, e.clientY] : [e.x, e.y];
		return [Math.round((x - r.left) * 16), Math.round((y - r.top) * 16)];
	};
	const flushMove = () => {
		cancelAnimationFrame(asked);
		asked = 0;
		if (moved) step(EV.move, 0, ...moved);
		moved = null;
	};
	const move = (at: [number, number]) => {
		moved = at;
		asked ||= requestAnimationFrame(flushMove);
	};
	let [wheelX, wheelY, wheeling] = [0, 0, 0];
	const wheel = (x: number, y: number) => {
		[wheelX, wheelY] = [wheelX + x, wheelY + y];
		wheeling ||= requestAnimationFrame(() => {
			const [a, b] = [Math.round(wheelX * 16), Math.round(wheelY * 16)];
			[wheelX, wheelY, wheeling] = [0, 0, 0];
			step(EV.scroll, 0, a, b);
		});
	};
	const focus = () => reads || field.focus({ preventScroll: true });

	// A finger scrolls or drags when it moves, and clicks when it does not.
	let finger: { id: number; x: number; y: number; at: number; does: 'waits' | 'scroll' | 'drag'; fast: number } | null = null;
	const touches = new Map<number, { clientX: number; clientY: number }>();
	let apart = 0;
	const spread = () => {
		const [a, b] = [...touches.values()];
		return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
	};
	/** After a flick the note goes on and slows down. `fast` is in pixels a millisecond. */
	let gliding = 0;
	const glide = (fast: number) => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let last = performance.now();
		const next = (now: number) => {
			const took = Math.min(now - last, 40);
			last = now;
			wheel(0, fast * took);
			fast *= Math.exp(-took / 325);
			if (Math.abs(fast) > 0.03) gliding = requestAnimationFrame(next);
		};
		if (Math.abs(fast) > 0.15) gliding = requestAnimationFrame(next);
	};
	canvas.addEventListener('pointerdown', (e) => {
		e.preventDefault();
		canvas.setPointerCapture(e.pointerId);
		if (e.pointerType === 'touch') {
			touches.set(e.pointerId, e);
			cancelAnimationFrame(gliding);
			if (touches.size === 2) {
				// Two fingers zoom the graph. What the first one began is over.
				if (finger?.does === 'drag') step(EV.up, 0, ...where(e));
				finger = null;
				apart = spread();
				return;
			}
			if (touches.size > 2) return;
			finger = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, does: 'waits', fast: 0 };
			step(EV.move, 0, ...where(e));
			return;
		}
		if (e.button !== 0) return;
		focus();
		moved = where(e);
		flushMove();
		step(EV.down, mods(e), ...where(e));
	});
	canvas.addEventListener('pointermove', (e) => {
		if (e.pointerType !== 'touch') return move(where(e));
		if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
		if (touches.size === 2 && graph) {
			const now = spread();
			// The app zooms by exp(-dy / 400).
			if (apart > 0 && now > 0) wheel(0, 400 * Math.log(now / apart));
			apart = now;
			return;
		}
		if (finger?.id !== e.pointerId) return;
		const [x, y] = [e.clientX - finger.x, e.clientY - finger.y];
		if (finger.does === 'waits') {
			if (Math.hypot(x, y) < 8) return;
			// Sideways a finger drags, as on a slider. Up and down it scrolls, except in the graph.
			finger.does = graph || Math.abs(x) > Math.abs(y) * 1.2 ? 'drag' : 'scroll';
			if (finger.does === 'drag') step(EV.down, 0, ...where(finger));
		}
		if (finger.does === 'drag') return move(where(e));
		const took = Math.max(e.timeStamp - finger.at, 1);
		finger.fast = finger.fast * 0.6 + (y / took) * 0.4;
		Object.assign(finger, { x: e.clientX, y: e.clientY, at: e.timeStamp });
		wheel(0, y);
	});
	const up = (e: PointerEvent) => {
		if (e.pointerType === 'touch') {
			touches.delete(e.pointerId);
			const was = finger?.id === e.pointerId ? finger : null;
			if (was) finger = null;
			if (!was) return;
			if (was.does === 'scroll') {
				if (e.type === 'pointerup' && e.timeStamp - was.at < 60) glide(was.fast);
				return;
			}
			if (was.does === 'waits') {
				if (e.type !== 'pointerup') return;
				focus();
				step(EV.down, 0, ...where(e));
			}
		} else if (e.button !== 0) return;
		flushMove();
		step(EV.up, 0, ...where(e));
		if (!reads) return;
		if (asks) field.focus({ preventScroll: true });
		else field.blur();
	};
	canvas.addEventListener('pointerup', up);
	// The mouse events that follow a tap would take the keyboard away again.
	if (reads) canvas.addEventListener('mousedown', (e) => e.preventDefault());
	canvas.addEventListener('pointercancel', up);
	canvas.addEventListener('pointerleave', () => move([-16, -16]));
	canvas.addEventListener(
		'wheel',
		(e) => {
			// With Ctrl the browser zooms.
			if (e.ctrlKey) return;
			e.preventDefault();
			const line = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? painter.height : 1;
			wheel(-e.deltaX * line, -e.deltaY * line);
		},
		{ passive: false },
	);

	field.addEventListener('keydown', (e) => {
		if (e.isComposing || isBrowsers(e)) return;
		const letter = [...e.key].length === 1;
		// Letters come from the field, also those that need AltGr. Pasting has its own event.
		if (letter && ((!e.ctrlKey && !e.metaKey && !e.altKey) || e.getModifierState('AltGraph'))) return;
		if (letter && mods(e) === CTRL && e.key.toLowerCase() === 'v') return;
		const code = CODES[e.key] ?? (letter ? e.key.toLowerCase().codePointAt(0)! : 0);
		if (!code) return;
		e.preventDefault();
		flushMove();
		step(EV.key, mods(e) | (e.repeat ? AGAIN : 0), code);
	});
	const type = () => {
		const text = field.value;
		field.value = '';
		for (const c of text) step(EV.text, 0, 0, c.codePointAt(0));
	};
	field.addEventListener('input', (e) => (e as InputEvent).isComposing || type());
	field.addEventListener('compositionend', type);
	field.addEventListener('paste', (e) => {
		e.preventDefault();
		const text = e.clipboardData?.getData('text/plain');
		if (!text) return;
		give('take_clip', write.encode(text));
		step(EV.key, CTRL, 'v'.codePointAt(0));
	});

	new ResizeObserver(() => {
		painter.size();
		step(EV.resize, 0, painter.width * 16, painter.height * 16);
	}).observe(canvas);
	document.addEventListener('visibilitychange', () => (document.hidden ? settle() : step()));
	addEventListener('pagehide', settle);
	onOther(() => told.trouble('other'));
	step();
	focus();
	if (wish.get('show') === 'graph') step(EV.key, PRESS.graph[1], PRESS.graph[0].codePointAt(0));
	// Loading the page again must bring back the visitor's own place.
	if (location.search) history.replaceState(null, '', location.pathname);

	return {
		press(what: keyof typeof PRESS) {
			const [key, held] = PRESS[what];
			// On a phone the keyboard is only worth its room for searching.
			if (what === 'find') field.focus({ preventScroll: true });
			else focus();
			// Whatever is open closes first.
			step(EV.key, 0, CODES.Escape);
			step(EV.key, held, key.codePointAt(0));
		},
		focus,
		/** Brings the example notes back. */
		again() {
			gone = true;
			forget();
			location.reload();
		},
		times,
	};
}
