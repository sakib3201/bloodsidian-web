// Draws liquid that runs together, and boxes that turn to obsidian, for the scroll scenes.
import picture from './ink.frag.glsl?raw';
import light from './light.glsl?raw';

const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;
/** Every drop is a line with round ends: from x and y to x and y, and how thick it is at both ends. If the second is
 * negative, the ends are flat, so that the next piece of a longer line goes on without a knot. */
const DROP = `#version 300 es
layout(location = 0) in vec4 line;
layout(location = 1) in vec2 thick;
uniform vec2 size;
out vec2 at;
flat out vec4 ends;
flat out vec2 wide;
void main() {
	float r = max(thick.x, abs(thick.y)) * 2.8;
	vec2 low = min(line.xy, line.zw) - r, high = max(line.xy, line.zw) + r;
	at = mix(low, high, vec2(gl_VertexID & 1, gl_VertexID >> 1));
	ends = line;
	wide = thick;
	gl_Position = vec4(at / size * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;
const HILL = `#version 300 es
precision highp float;
in vec2 at;
flat in vec4 ends;
flat in vec2 wide;
out vec4 color;
void main() {
	vec2 way = ends.zw - ends.xy;
	float t = dot(at - ends.xy, way) / max(dot(way, way), 1e-3);
	if (wide.y < 0.0 && (t < 0.0 || t >= 1.0)) discard;
	t = clamp(t, 0.0, 1.0);
	float d = length(at - ends.xy - way * t) / (mix(wide.x, abs(wide.y), t) * 2.8 + 1e-3);
	float h = max(1.0 - d * d, 0.0);
	color = vec4(h * h * h);
}`;
const NAMES = ['size', 'density', 'unit', 'shown', 'clock', 'boxes', 'states', 'field', 'crack', 'quiet', 'grain', 'gems'] as const;
/** The field is soft, so it needs fewer pixels than the picture. */
const FIELD = 0.75;

export class Ink {
	private gl: WebGL2RenderingContext;
	private drops!: WebGLProgram;
	private light!: WebGLProgram;
	private at!: Record<(typeof NAMES)[number], WebGLUniformLocation | null>;
	/** The programs are made beside the page, so that a scene that plays meanwhile does not stop. */
	readonly ready: Promise<void>;
	/** Where the program of the drops keeps the size. Asking for it waits for the graphics chip, so it is asked once. */
	private room: WebGLUniformLocation | null = null;
	private lines: WebGLBuffer;
	private field: WebGLFramebuffer;
	private fieldSize = [0, 0];
	private size = [0, 0];
	density = 1;
	unit = 1;
	clock = 0;
	/** Two boxes can break apart along a jagged line: where it begins, how jagged it is, and how far that reaches. */
	crack = [0, 0, 0, 1];
	/** How much weaker the light is in the middle of a box, where something is written. */
	quiet = 1;
	/** 1 for a box that is a stone in Obsidian's purple, -1 for a small stone of our own that glows more. */
	gems = new Float32Array(6);
	/** How large the pieces of the stone are. */
	grain = 34;

	constructor(private canvas: HTMLCanvasElement) {
		const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
		if (!gl) throw new Error('no WebGL 2');
		if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no fine enough colours');
		this.gl = gl;
		const logs: (() => string)[] = [];
		const program = (...texts: string[]) => {
			const made = gl.createProgram();
			const shaders = texts.map((text, i) => {
				const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
				gl.shaderSource(shader, text);
				gl.compileShader(shader);
				gl.attachShader(made, shader);
				return shader;
			});
			gl.linkProgram(made);
			logs.push(() => shaders.map((s) => gl.getShaderInfoLog(s)).join('') || 'program');
			return made;
		};
		this.drops = program(DROP, HILL);
		this.light = program(CORNERS, picture.replace('//LIGHT', light));
		const beside = gl.getExtension('KHR_parallel_shader_compile');
		this.ready = (async () => {
			for (const [i, made] of [this.drops, this.light].entries()) {
				// Any other question about a program would wait until it is made.
				while (beside && !gl.isContextLost() && !gl.getProgramParameter(made, beside.COMPLETION_STATUS_KHR)) await new Promise((on) => setTimeout(on, 30));
				if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(logs[i]());
			}
			this.room = gl.getUniformLocation(this.drops, 'size');
			this.at = Object.fromEntries(NAMES.map((n) => [n, gl.getUniformLocation(this.light, n)])) as typeof this.at;
		})();
		this.lines = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.lines);
		for (const [i, count, from] of [[0, 4, 0], [1, 2, 16]]) {
			gl.enableVertexAttribArray(i);
			gl.vertexAttribPointer(i, count, gl.FLOAT, false, 24, from);
			gl.vertexAttribDivisor(i, 1);
		}
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
		for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
		this.field = gl.createFramebuffer();
		gl.blendFunc(gl.ONE, gl.ONE);
	}

	arrange(width: number, height: number, density: number) {
		const { gl } = this;
		this.size = [width, height];
		this.density = density;
		this.canvas.width = Math.round(width * density);
		this.canvas.height = Math.round(height * density);
		this.fieldSize = [Math.round(width * FIELD), Math.round(height * FIELD)];
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, this.fieldSize[0], this.fieldSize[1], 0, gl.RGBA, gl.HALF_FLOAT, null);
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.field);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
	}

	/** Draws drops (six numbers each) and boxes (middle and half size; how full, how hard, how round), inside `y0` to `y1`. */
	draw(drops: Float32Array, count: number, boxes: Float32Array, states: Float32Array, shown: number, y0: number, y1: number) {
		const { gl, at, density } = this;
		gl.bindFramebuffer(gl.FRAMEBUFFER, this.field);
		gl.viewport(0, 0, this.fieldSize[0], this.fieldSize[1]);
		gl.disable(gl.SCISSOR_TEST);
		gl.clear(gl.COLOR_BUFFER_BIT);
		if (count && shown > 0) {
			gl.useProgram(this.drops);
			gl.uniform2f(this.room, this.size[0], this.size[1]);
			gl.bufferData(gl.ARRAY_BUFFER, drops.subarray(0, count * 6), gl.STREAM_DRAW);
			gl.enable(gl.BLEND);
			gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
			gl.disable(gl.BLEND);
		}
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.viewport(0, 0, this.canvas.width, this.canvas.height);
		gl.clear(gl.COLOR_BUFFER_BIT);
		if (shown <= 0) return;
		[y0, y1] = [Math.max(y0, 0), Math.min(y1, this.size[1])];
		gl.enable(gl.SCISSOR_TEST);
		// Only where something can be: a drop reaches as far as its hill, and a box as far as its glow.
		let [left, right, top, low] = [Infinity, -Infinity, Infinity, -Infinity];
		const reach = (ax: number, bx: number, ay: number, by: number, far: number) => {
			[left, right] = [Math.min(left, ax - far, bx - far), Math.max(right, ax + far, bx + far)];
			[top, low] = [Math.min(top, ay - far, by - far), Math.max(low, ay + far, by + far)];
		};
		for (let i = 0; i < count * 6; i += 6) reach(drops[i], drops[i + 2], drops[i + 1], drops[i + 3], Math.max(drops[i + 4], Math.abs(drops[i + 5])) * 2.8 + 4);
		for (let i = 0; i < 6; i++) {
			if (states[i * 3] <= 0) continue;
			const [x, y, w, h] = boxes.subarray(i * 4, i * 4 + 4);
			// The jagged line of a crack moves the edge by less than three times its size.
			reach(x - w, x + w, y - h, y + h, 9 * this.unit + 3 * Math.abs(this.crack[2]) + 4);
		}
		[left, right] = [Math.max(left, 0), Math.min(right, this.size[0])];
		[y0, y1] = [Math.max(y0, top), Math.min(y1, low)];
		if (right <= left || y1 <= y0) return;
		gl.scissor(Math.floor(left * density), Math.max(0, Math.floor((this.size[1] - y1) * density)), Math.ceil((right - left) * density) + 1, Math.ceil((y1 - y0) * density) + 1);
		gl.useProgram(this.light);
		gl.uniform2f(at.size, this.size[0], this.size[1]);
		gl.uniform1f(at.density, density);
		gl.uniform1f(at.unit, this.unit);
		gl.uniform1f(at.shown, shown);
		gl.uniform1f(at.clock, this.clock);
		gl.uniform4fv(at.crack, this.crack);
		gl.uniform1f(at.quiet, this.quiet);
		gl.uniform1f(at.grain, this.grain);
		gl.uniform1fv(at.gems, this.gems);
		gl.uniform4fv(at.boxes, boxes);
		gl.uniform3fv(at.states, states);
		gl.uniform1i(at.field, 0);
		// The big triangle needs no numbers from the drops, but some drivers want enough of them to be there.
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}
}
