// Draws what the app wants to show on one 2D canvas: shapes, lines and text, in the order of their layers.
import { drawQuads2d, decodeHalf } from './blood/render.js';

/** How far the app thinks that fonts of other writing systems rise (`Type.drop_for`). */
const LIFT = 0.36;
/** The app's fonts, in the order of `rich.Face`. */
export const FILES = ['Inter-Regular', 'Inter-SemiBold', 'Inter-Italic', 'Inter-SemiBoldItalic', 'JetBrainsMono-Regular', 'JetBrainsMono-Italic', 'STIXTwoMath-Regular'];
/** As in `lib/rich`: the signs of formulas whose widths the app asks for. */
const SIGNS = [[0x370, 0x3ff], [0x2010, 0x2060], [0x2100, 0x214f], [0x2190, 0x21ff], [0x2200, 0x22ff], [0x2308, 0x230b], [0x27e8, 0x27e9], [0x2a00, 0x2a10], [0x1d400, 0x1d7ff]];
const NONE = 0xffffffff;
// Bytes of one quad, stroke or triangle, and of one clip.
const [QUAD, SHAPE, CLIP] = [80, 64, 32];

interface Run {
	x: number; y: number; w: number; h: number;
	size: number; face: number; align: number;
	text: string; ink: string; overlay?: boolean; band?: number;
	bounds?: ArrayLike<number>; radii?: ArrayLike<number>;
}
export interface Frame {
	quads: Uint8Array; count: number;
	tris: Uint8Array; triCount: number;
	strokes: Uint8Array; strokeCount: number;
	clips: Uint8Array; clipCount: number;
	runs: Run[];
	controls: { name: string; role: number; rect: Float32Array }[];
	memoryBytes: number;
	wakeup: { kind: string; deadline?: number };
}
interface Layer { shapes: (() => void)[]; lines: (() => void)[]; runs: Run[]; quads: boolean }

/** From this number on, fonts stand for other writing systems: one normal and one bold for each. The page uses the visitor's own. */
const SCRIPTS = 16 + FILES.length;
const own = (size: number, bold: boolean) => `${bold ? 600 : 400} ${size}px system-ui, sans-serif`;
/** Blood's own fonts are the numbers below 16, the app's start there. */
const family = (face: number) => (face >= SCRIPTS ? 'app0' : face >= 16 ? `app${face - 16}` : face === 4 || face === 6 ? 'app4' : face === 2 || face === 3 ? 'app1' : 'app0');
const srgb = (c: number) => (c <= 0 ? 0 : c >= 1 ? 255 : 255 * (c < 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));

export async function loadFonts(folder: string) {
	await Promise.all(
		FILES.map(async (name, i) => {
			document.fonts.add(await new FontFace(`app${i}`, `url(${folder}${name}.woff2)`).load());
		}),
	);
}

export class Painter {
	private pen: CanvasRenderingContext2D;
	private rises = new Map<string, number>();
	width = 0;
	height = 0;
	scale = 1;

	constructor(readonly canvas: HTMLCanvasElement) {
		this.pen = canvas.getContext('2d', { alpha: false })!;
	}

	size() {
		const r = this.canvas.getBoundingClientRect();
		[this.width, this.height, this.scale] = [Math.round(r.width), Math.round(r.height), Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 2 : 3)];
		this.canvas.width = Math.round(this.width * this.scale);
		this.canvas.height = Math.round(this.height * this.scale);
	}

	/** How far each font rises, and then how wide each letter is, in the order of `rich.Advances.new`. */
	widths() {
		const { pen } = this;
		const out = FILES.map((_, i) => this.rise(`app${i}`));
		pen.fontKerning = 'none';
		pen.textRendering = 'geometricPrecision';
		const width = (c: number) => pen.measureText(String.fromCodePoint(c)).width / 100;
		FILES.forEach((_, f) => {
			pen.font = `100px app${f}, system-ui`;
			for (let c = 32; c < 0x250; c++) if (c < 127 || c >= 160) out.push(width(c));
		});
		for (const [from, to] of SIGNS) for (let c = from; c <= to; c++) out.push(width(c));
		return new Float32Array(out);
	}

	/** How wide each piece is at one point of text size, in the font that `text` will write it with. */
	sizes(pieces: { bold: boolean; text: string }[]) {
		const { pen } = this;
		pen.save();
		pen.fontKerning = 'auto';
		const out = pieces.map(({ bold, text }) => {
			pen.font = own(100, bold);
			return pen.measureText(text).width / 100;
		});
		pen.restore();
		return new Float32Array(out);
	}

	private rise(name: string) {
		if (!this.rises.has(name)) {
			this.pen.font = `200px ${name}`;
			const m = this.pen.measureText('x');
			this.rises.set(name, (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 400);
		}
		return this.rises.get(name)!;
	}

	/** Colours come as four half numbers, already multiplied by how much they cover. */
	private colour(d: DataView, p: number) {
		const a = decodeHalf(d.getUint16(p + 6, true));
		if (!(a > 0)) return null;
		const [r, g, b] = [0, 2, 4].map((i) => Math.round(srgb(decodeHalf(d.getUint16(p + i, true)) / a)));
		return `rgba(${r},${g},${b},${a})`;
	}

	private clip(rect?: ArrayLike<number>, radii?: ArrayLike<number>) {
		if (!rect || (rect[2] <= 0 && rect[3] <= 0)) return;
		this.pen.beginPath();
		if (radii && (radii[0] || radii[1] || radii[2] || radii[3])) this.pen.roundRect(rect[0], rect[1], rect[2], rect[3], Array.from(radii));
		else this.pen.rect(rect[0], rect[1], rect[2], rect[3]);
		this.pen.clip();
	}
	private clipSlot(frame: Frame, slot: number) {
		if (slot === NONE || slot >= frame.clipCount) return;
		const f = new Float32Array(frame.clips.buffer, frame.clips.byteOffset + slot * CLIP, 8);
		this.clip(f.subarray(0, 4), f.subarray(4, 8));
	}

	private line(frame: Frame, d: DataView, p: number, flags: number) {
		const { pen } = this;
		const f = (n: number) => d.getFloat32(p + 4 * n, true);
		const h = (n: number) => decodeHalf(d.getUint16(p + 32 + 2 * n, true));
		const colour = this.colour(d, p + 40);
		if (!colour) return;
		const [from, to, long, period, duty] = [h(0), h(1), f(7), h(3), d.getUint32(p + 52, true) / 255];
		pen.save();
		this.clipSlot(frame, d.getUint32(p + 48, true));
		pen.strokeStyle = colour;
		pen.lineWidth = 2 * f(6);
		pen.lineCap = flags & 1 ? 'round' : 'butt';
		if (flags & 16 && period > 0.01) pen.setLineDash([period * duty, period * (1 - duty)]);
		else if (from > 0 || to < 1) {
			pen.setLineDash([Math.max((to - from) * long, 0.001), long * 2]);
			pen.lineDashOffset = -from * long;
		}
		pen.beginPath();
		if (d.getUint32(p + 60, true) === 2) pen.arc(f(0), f(1), f(4), f(2), f(3), f(3) < f(2));
		else {
			pen.moveTo(f(0), f(1));
			pen.quadraticCurveTo(f(2), f(3), f(4), f(5));
		}
		pen.stroke();
		pen.restore();
	}

	private triangle(frame: Frame, d: DataView, p: number, flags: number) {
		const { pen } = this;
		const f = (n: number) => d.getFloat32(p + 4 * n, true);
		const colour = this.colour(d, p + 24);
		if (!colour) return;
		pen.save();
		this.clipSlot(frame, d.getUint32(p + 48, true));
		pen.fillStyle = pen.strokeStyle = colour;
		pen.lineWidth = 0.4;
		pen.beginPath();
		pen.moveTo(f(0), f(1));
		pen.lineTo(f(2), f(3));
		pen.lineTo(f(4), f(5));
		pen.closePath();
		pen.fill();
		// Closes the seam between two pieces.
		if (flags & 56) pen.stroke();
		pen.restore();
	}

	private text(r: Run) {
		const { pen, scale } = this;
		const name = family(r.face);
		pen.save();
		this.clip(r.bounds, r.radii);
		const other = r.face >= SCRIPTS;
		pen.font = other ? own(r.size, !!((r.face - SCRIPTS) & 1)) : `${r.size}px ${name}, system-ui, sans-serif`;
		if (other) pen.fontKerning = 'auto';
		pen.fillStyle = r.ink;
		pen.textAlign = (['left', 'center', 'right'] as const)[r.align] ?? 'left';
		pen.fillText(r.text, r.x + (r.align * r.w) / 2, Math.round((r.y + r.h / 2 + (other ? LIFT : this.rise(name)) * r.size) * scale) / scale);
		pen.restore();
	}

	paint(frame: Frame) {
		const { pen, scale, width, height } = this;
		const layers = new Map<number, Layer>();
		const layer = (overlay: boolean, band: number) => {
			const at = (overlay ? 256 : 0) + band;
			if (!layers.has(at)) layers.set(at, { shapes: [], lines: [], runs: [], quads: false });
			return layers.get(at)!;
		};
		const view = (bytes: Uint8Array, size: number) => new DataView(bytes.buffer, bytes.byteOffset, size);
		const [t, s, q] = [view(frame.tris, frame.triCount * SHAPE), view(frame.strokes, frame.strokeCount * SHAPE), view(frame.quads, frame.count * QUAD)];
		for (let i = 0; i < frame.triCount; i++) {
			const [p, flags] = [i * SHAPE, t.getUint32(i * SHAPE + 52, true)];
			layer(!!(flags & 4), (flags >>> 8) & 255).shapes.push(() => this.triangle(frame, t, p, flags));
		}
		for (let i = 0; i < frame.strokeCount; i++) {
			const [p, flags] = [i * SHAPE, s.getUint32(i * SHAPE + 56, true)];
			layer(!!(flags & 4), (flags >>> 8) & 255).lines.push(() => this.line(frame, s, p, flags));
		}
		for (const r of frame.runs) if (r.w > 0 && r.h > 0) layer(!!r.overlay, r.band ?? 0).runs.push(r);
		for (let i = 0; i < frame.count; i++) {
			const flags = q.getUint32(i * QUAD + 36, true);
			layer(!!(flags & 4), (flags >>> 8) & 255).quads = true;
		}

		const plain = () => {
			pen.setTransform(scale, 0, 0, scale, 0, 0);
			pen.globalAlpha = 1;
			pen.textBaseline = 'alphabetic';
			pen.fontKerning = 'none';
			// Without this, Chrome puts letters on whole pixels, and lines come out shorter than the app thinks.
			pen.textRendering = 'geometricPrecision';
		};
		plain();
		pen.fillStyle = '#0f0f11';
		pen.fillRect(0, 0, width, height);
		for (const at of [...layers.keys()].sort((a, b) => a - b)) {
			const l = layers.get(at)!;
			if (l.quads) {
				drawQuads2d(pen, frame, width, height, scale, at >= 256 ? 'overlay' : 'base', false, at & 255);
				plain();
			}
			for (const draw of l.shapes) draw();
			for (const draw of l.lines) draw();
			for (const r of l.runs) this.text(r);
		}
	}
}
