// Draws a moment of the film with WebGL.
import source from './liquid.frag.glsl?raw';
import { LANDS, POINTS, REACH, TOUCHES, type Moment } from './motion';

const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;
const NAMES = ['size', 'scale', 'waterline', 'camera', 'drop', 'thread', 'words', 'touches', 'wordsBox', 'reach', 'waves', 'wordsPicture'] as const;

/** Where things are, in CSS pixels. */
export interface Stage {
	width: number;
	height: number;
	scale: number;
	waterline: number;
	words: DOMRect;
}

export class Liquid {
	private gl: WebGL2RenderingContext;
	private at = {} as Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
	private stage!: Stage;
	/** For each ring of the visitor: where it is, and 1 while it moves. */
	readonly touches = new Float32Array(TOUCHES * 3);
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
		gl.uniform1i(this.at.wordsPicture, 1);
		for (const unit of [0, 1]) {
			gl.activeTexture(gl.TEXTURE0 + unit);
			gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, unit ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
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

	/** `picture` shows the words as they are on the page, for their reflection. */
	reflect(picture: HTMLCanvasElement) {
		const { gl } = this;
		gl.activeTexture(gl.TEXTURE1);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		gl.generateMipmap(gl.TEXTURE_2D);
	}

	draw(m: Moment, seconds: number) {
		const { gl, at, stage: s, density } = this;
		gl.uniform2f(at.size, this.canvas.width, this.canvas.height);
		gl.uniform1f(at.scale, s.scale * density);
		gl.uniform1f(at.waterline, s.waterline * density);
		gl.uniform2f(at.camera, 1.5, 7.5);
		gl.uniform4f(at.drop, m.radius, m.y, m.stretch, m.light);
		gl.uniform2f(at.thread, m.thread, Math.max(m.threadTop, m.y > 1.5 && m.threadTop > 4.9 ? s.waterline / s.scale + 1 : 0));
		gl.uniform2f(at.words, m.rise, 1.15 * (1 - Math.exp(-Math.max(seconds - LANDS, 0))));
		const w = s.words;
		gl.uniform4f(at.wordsBox, (w.left - s.width / 2) / s.scale, (s.waterline - w.bottom) / s.scale, w.width / s.scale, w.height / s.scale);
		gl.uniform3fv(at.touches, this.touches);
		gl.uniform1f(at.reach, REACH);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.activeTexture(gl.TEXTURE0);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, POINTS, TOUCHES + 1, 0, gl.RG, gl.FLOAT, m.waves);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}
}
