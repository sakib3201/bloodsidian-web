// Draws a moment of the film with WebGL.
import source from './liquid.frag.glsl?raw';
import { COLS, LANDS, POINTS, REACH, ROWS, TOUCHES, type Moment } from './motion';

const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;
const NAMES = ['size', 'scale', 'waterline', 'camera', 'drop', 'thread', 'spread', 'crown', 'beads', 'box', 'body', 'hand', 'beat', 'care', 'touches', 'screen', 'risen', 'reach', 'waves', 'shape', 'sheet', 'app'] as const;

/** Where things are, in CSS pixels. */
export interface Stage {
	width: number;
	height: number;
	scale: number;
	waterline: number;
	/** The word's sheet in units: left, bottom, width, height. */
	box: [number, number, number, number];
	/** The app's window behind the word, the same way. */
	screen: [number, number, number, number];
	/** Half the thickness of the word's strokes, in units. */
	body: number;
}

export class Liquid {
	private gl: WebGL2RenderingContext;
	private at = {} as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
	stage!: Stage;
	/** For each ring of the visitor: where it is, and 1 while it moves. */
	readonly touches = new Float32Array(TOUCHES * 3);
	/** Where the visitor's finger is, in units, and how much liquid gathers there. */
	hand: [number, number, number] = [0, 0, 0];
	beat = -9;
	/** How far the window is moved aside, in units: it is behind, so it moves less than what is in front. */
	aside = 0;
	private hasApp = false;
	/** Small screens and slow devices take fewer steps along each ray. */
	care: [number, number] = [40, 22];
	/** Pixels drawn for each CSS pixel. */
	density = 1;

	constructor(private canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
		if (!gl) throw new Error('no WebGL 2');
		this.gl = gl;
		const program = gl.createProgram();
		for (const [kind, text] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, source]] as const) {
			const shader = gl.createShader(kind)!;
			gl.shaderSource(shader, text);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
		}
		gl.linkProgram(program);
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'program');
		gl.useProgram(program);
		for (const name of NAMES) this.at[name] = gl.getUniformLocation(program, name);
		gl.uniform1i(this.at.waves, 0);
		gl.uniform1i(this.at.shape, 1);
		gl.uniform1i(this.at.sheet, 2);
		gl.uniform1i(this.at.app, 3);
		for (const unit of [0, 1, 2, 3]) {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit === 3 ? gl.LINEAR_MIPMAP_LINEAR : unit ? gl.LINEAR : gl.NEAREST);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, unit ? gl.LINEAR : gl.NEAREST);
		}
	}

	arrange(stage: Stage) {
		const { gl } = this;
		this.stage = stage;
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

	/** The picture of the app. Until it is there, no window is drawn. */
	app(picture: HTMLImageElement) {
		const { gl } = this;
		gl.activeTexture(gl.TEXTURE3);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
		this.hasApp = true;
	}

	draw(m: Moment, seconds: number) {
		const { gl, at, stage: s, density } = this;
		gl.uniform2f(at.size, this.canvas.width, this.canvas.height);
		gl.uniform1f(at.scale, s.scale * density);
		gl.uniform1f(at.waterline, s.waterline * density);
		gl.uniform2f(at.camera, 1.5, 7.5);
		gl.uniform4f(at.drop, m.radius, m.y, m.stretch, m.light);
		gl.uniform2f(at.thread, m.thread, Math.max(m.threadTop, m.y > 1.5 && m.threadTop > 4.9 ? s.waterline / s.scale + 1 : 0));
		gl.uniform1f(at.spread, 1.15 * (1 - Math.exp(-Math.max(seconds - LANDS, 0))));
		gl.uniform4f(at.crown, ...m.crown);
		gl.uniform1f(at.beads, m.beads);
		gl.uniform4f(at.box, ...s.box);
		gl.uniform4f(at.screen, s.screen[0] + this.aside, s.screen[1] - (1 - m.window) * (s.screen[1] + s.screen[3] + 0.05), s.screen[2], s.screen[3]);
		gl.uniform1f(at.risen, this.hasApp ? m.window : 0);
		gl.uniform1f(at.body, s.body);
		gl.uniform3f(at.hand, ...this.hand);
		gl.uniform1f(at.beat, this.beat);
		gl.uniform2i(at.care, ...this.care);
		gl.uniform3fv(at.touches, this.touches);
		gl.uniform1f(at.reach, REACH);
		gl.activeTexture(gl.TEXTURE0);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, POINTS, TOUCHES + 1, 0, gl.RG, gl.FLOAT, m.waves);
		gl.activeTexture(gl.TEXTURE2);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, COLS, ROWS, 0, gl.RGBA, gl.FLOAT, m.sheet);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}
}
