// Draws a moment of the film with WebGL.
import light from './light.glsl?raw';
import picture from './liquid.frag.glsl?raw';
import { COLS, LANDS, ROWS, type Moment } from './motion';

const source = picture.replace('//LIGHT', light);
const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;
const NAMES = ['size', 'scale', 'waterline', 'camera', 'drop', 'thread', 'flood', 'seconds', 'clock', 'crown', 'beads', 'box', 'split', 'body', 'hand', 'turn', 'care', 'touches', 'cracks', 'shape', 'sheet', 'splinters'] as const;

/** The picture is drawn in parts. Each has a small program of its own and draws only where it can be. */
const PARTS = { splash: ['FLOOR', 'SPLASH'], floor: ['FLOOR'], drop: ['DROP'], word: ['WORD'], splinters: ['SPLINTERS'] };
type Part = keyof typeof PARTS;

/** How many pulses of light a visitor can send through the cracks at once. */
export const TOUCHES = 3;
/** A touch that is this old, in seconds, is over. */
export const FADED = 4;

/** Where things are, in CSS pixels. */
export interface Stage {
	width: number;
	height: number;
	scale: number;
	waterline: number;
	/** The word's sheet in units: left, bottom, width, height. */
	box: [number, number, number, number];
	/** Sidian is where x * split[0] + y * split[1] is more than split[2]. */
	split: [number, number, number];
	/** Half the thickness of the word's strokes, in units. */
	body: number;
}

export class Liquid {
	private gl: WebGL2RenderingContext;
	private parts = {} as Record<Part, { program: WebGLProgram; at: Record<(typeof NAMES)[number], WebGLUniformLocation | null> }>;
	stage!: Stage;
	/** For each touch on the floor: where it was, and how long ago. */
	readonly touches = new Float32Array(TOUCHES * 3).fill(FADED);
	/** Lets the light run through the cracks, in seconds. */
	clock = 0;
	/** Where the visitor's finger is, in units, and how much liquid gathers there. */
	hand: [number, number, number] = [0, 0, 0];
	/** Small screens and slow devices take fewer steps along each ray. */
	care = 36;
	/** Pixels drawn for each CSS pixel. */
	density = 1;
	/** The pattern of the stone, worked out once for every pixel. It changes only with the size of the picture. */
	private pattern: WebGLFramebuffer;
	private stale = true;

	constructor(private canvas: HTMLCanvasElement, wanted = Object.keys(PARTS) as Part[]) {
		const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' });
		if (!gl) throw new Error('no WebGL 2');
		this.gl = gl;
		const shaderOf = (kind: number, text: string) => {
			const shader = gl.createShader(kind)!;
			gl.shaderSource(shader, text);
			gl.compileShader(shader);
			return shader;
		};
		const corners = shaderOf(gl.VERTEX_SHADER, CORNERS);
		// All are started before the first is asked for, so that they can be made at the same time.
		const make = (names: Part[]) => names.map((name) => {
			const words = PARTS[name];
			const program = gl.createProgram();
			const light = shaderOf(gl.FRAGMENT_SHADER, source.replace('\n', `\n${words.map((word) => `#define ${word}\n`).join('')}`));
			gl.attachShader(program, corners);
			gl.attachShader(program, light);
			gl.linkProgram(program);
			return { name, program, light };
		});
		for (const { name, program, light } of make(wanted)) {
			if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(light) || gl.getProgramInfoLog(program) || 'program');
			gl.useProgram(program);
			const at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
			gl.uniform1i(at.cracks, 0);
			gl.uniform1i(at.shape, 1);
			gl.uniform1i(at.sheet, 2);
			gl.uniform1i(at.splinters, 3);
			this.parts[name] = { program, at };
		}
		this.pattern = gl.createFramebuffer();
		gl.enable(gl.SCISSOR_TEST);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no fine enough colours');
		for (const unit of [0, 1, 2, 3]) {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit ? gl.CLAMP_TO_EDGE : gl.REPEAT);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, unit ? gl.CLAMP_TO_EDGE : gl.REPEAT);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 3 ? gl.NEAREST : unit ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, unit === 3 ? gl.NEAREST : gl.LINEAR);
		}
	}

	arrange(stage: Stage) {
		const { gl } = this;
		this.stage = stage;
		this.stale = true;
		this.canvas.width = Math.round(stage.width * this.density);
		this.canvas.height = Math.round(stage.height * this.density);
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
	}

	/** The distances to the edge of the word, in units, sharp and soft. */
	wear(shape: Float32Array, width: number, height: number) {
		const { gl } = this;
		gl.activeTexture(gl.TEXTURE1);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, width, height, 0, gl.RG, gl.FLOAT, shape);
	}

	/** The cracked stone that everything stands on. */
	floor(cracks: Uint8Array | ImageBitmap, size: number) {
		const { gl } = this;
		gl.activeTexture(gl.TEXTURE0);
		if (cracks instanceof ImageBitmap) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cracks);
		else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, cracks);
		gl.generateMipmap(gl.TEXTURE_2D);
		// The floor is seen at a low angle.
		const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
		if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
	}

	/** `fresh`: the word has moved since the last time. */
	draw(m: Moment, seconds: number, fresh = true) {
		const { gl, stage: s } = this;
		gl.activeTexture(gl.TEXTURE2);
		if (fresh) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, COLS, ROWS, 0, gl.RGBA, gl.FLOAT, m.sheet);
		gl.scissor(0, 0, this.canvas.width, this.canvas.height);
		gl.clear(gl.COLOR_BUFFER_BIT);
		const splash = m.y > -1 || m.crown[2] > 0.01;
		// The floor ends a little above the line where the word stands.
		this.part(splash ? 'splash' : 'floor', m, seconds, -99, -99, 99, 0.29);
		const [left, bottom, width, height] = s.box;
		// What is nearer than the word is seen a little larger.
		if (m.rise > 0) {
			const where = [left * 1.03, -0.15, (left + width) * 1.03, (bottom + height) * 1.03] as const;
			if (this.stale) {
				this.stale = false;
				gl.activeTexture(gl.TEXTURE3);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.canvas.width, this.canvas.height, 0, gl.RGBA, gl.HALF_FLOAT, null);
				gl.bindFramebuffer(gl.FRAMEBUFFER, this.pattern);
				gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
				gl.disable(gl.BLEND);
				this.part('splinters', m, seconds, ...where);
				gl.enable(gl.BLEND);
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			}
			this.part('word', m, seconds, ...where);
		}
		const wide = m.crown[2] > 0.01 ? (m.crown[1] + 0.8) * 1.4 : m.radius * 1.6;
		if (splash) this.part('drop', m, seconds, -wide, -1, wide, 99);
	}

	/** Draws one part inside a rectangle, given in units. */
	private part(name: Part, m: Moment, seconds: number, x0: number, y0: number, x1: number, y1: number) {
		const { gl, stage: s, density } = this;
		const { program, at } = this.parts[name];
		const { width, height } = this.canvas;
		const [left, right] = [x0, x1].map((x) => Math.max(0, Math.min(width, Math.round(width / 2 + x * s.scale * density))));
		const [low, high] = [y0, y1].map((y) => Math.max(0, Math.min(height, Math.round(height - s.waterline * density + y * s.scale * density))));
		gl.scissor(left, low, right - left, high - low);
		gl.useProgram(program);
		gl.uniform2f(at.size, this.canvas.width, this.canvas.height);
		gl.uniform1f(at.scale, s.scale * density);
		gl.uniform1f(at.waterline, s.waterline * density);
		gl.uniform2f(at.camera, 1.5, 7.5);
		gl.uniform4f(at.drop, m.radius, m.y, m.stretch, m.light);
		gl.uniform2f(at.thread, m.thread, Math.max(m.threadTop, m.y > 1.5 && m.threadTop > 4.9 ? s.waterline / s.scale + 1 : 0));
		gl.uniform1f(at.flood, Math.max(seconds - LANDS, 0) * 2.4);
		gl.uniform1f(at.seconds, seconds);
		gl.uniform1f(at.clock, this.clock);
		gl.uniform4f(at.crown, ...m.crown);
		gl.uniform1f(at.beads, m.beads);
		gl.uniform4f(at.box, ...s.box);
		gl.uniform3f(at.split, ...s.split);
		gl.uniform1f(at.body, s.body);
		gl.uniform3f(at.hand, ...this.hand);
		gl.uniform1f(at.turn, m.turn);
		gl.uniform1i(at.care, this.care);
		gl.uniform3fv(at.touches, this.touches);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}
}
