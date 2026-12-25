#version 300 es
// Liquid and stone for the scroll scenes, seen from the front. All places are in CSS pixels, from the top left. The drops are
// already in `field`: every one adds a soft hill, and where the hills together are high enough there is liquid.
precision highp float;
//LIGHT
uniform vec2 size;          // of the picture
uniform float density;      // pixels in one CSS pixel
uniform float unit;         // how large things are
uniform float shown;
uniform vec4 boxes[6];      // middle, and half the size
uniform vec3 states[6];     // how full of liquid, how far turned to stone, and how round the corners are
uniform vec4 crack;         // where it begins, how jagged, how far that reaches
uniform float gems[6];       // 1 for a stone in Obsidian's purple, 0 for our own, -1 for a small one of ours
uniform float quiet;
uniform float grain;        // how large the pieces of the stone are
uniform sampler2D field;
out vec4 color;

const float LEVEL = 0.66;
const vec3 PURPLE = vec3(0.150, 0.031, 0.767);     // #6c31e3, from Obsidian's icon

// The same line as `jag` in code.ts.
float jag(float x) {
	return sin(x * 0.045) + 0.7 * sin(x * 0.11 + 1.3) + 0.5 * (abs(fract(x * 0.037) * 4.0 - 2.0) - 1.0);
}

float boxDistance(vec2 p, int i) {
	if (crack.z > 0.0) p.y -= crack.z * jag((p.x - crack.x) / unit) * max(1.0 - abs(p.y - crack.y) / crack.w, 0.0);
	vec2 q = abs(p - boxes[i].xy) - boxes[i].zw * mix(0.25, 1.0, states[i].x) + states[i].z;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - states[i].z;
}

float drops(vec2 p) { return texture(field, vec2(p.x, size.y - p.y) / size).r; }

float hill(vec2 p) {
	float all = drops(p);
	for (int i = 0; i < 6; i++) {
		if (states[i].x <= 0.0) continue;
		float h = clamp(LEVEL - boxDistance(p, i) / (11.0 * unit), 0.0, 1.0);
		all += h * smoothstep(0.0, 0.25, states[i].x);
	}
	return all;
}

float dome(float h) {
	// However many drops lie on each other, it gets hardly any higher.
	return 1.0 - exp(-max(h - LEVEL, 0.0) * 2.0);
}

vec3 liquid(vec2 p, vec3 n) {
	float facing = clamp(n.z, 0.0, 1.0), rim = pow(1.0 - facing, 2.0);
	vec3 lamp = normalize(vec3(-0.75, 0.62, 0.35)), d = vec3(0.0, 0.0, -1.0);
	float lit = clamp(dot(n, lamp), 0.0, 1.0);
	float gathered = pow(clamp(dot(n, -lamp) * 0.6 + dot(refract(d, n, 0.7), -lamp) * 0.5 + 0.22, 0.0, 1.0), 2.4);
	vec3 c = DEEP * (0.9 + 1.3 * lit * lit) + vec3(0.03, 0.16, 1.0) * (0.08 + 1.5 * gathered + 0.35 * rim) + BLUE * 0.3 * smoothstep(0.45, 0.95, lit);
	return c + studio(reflect(d, n)) * vec3(0.66, 0.80, 1.0) * (0.09 + 0.95 * pow(1.0 - facing, 5.0));
}

vec3 stone(vec2 p, float inside, vec2 out_, float run, float gem) {
	float grain = grain * mix(1.0, 3.1, max(gem, 0.0));
	// Alone and small it glows more.
	if (gem < 0.0) run = max(run, 0.42);
	mat2 lean = mat2(1.05, -0.62, 0.34, 0.74);
	vec2 at = lean * p / (grain * unit), home = floor(at), middle, own;
	float first = 9.0, gap = 9.0;
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 c = home + vec2(x, y), to = c + 0.1 + 0.8 * scatter(c) - at;
		if (dot(to, to) < first) { first = dot(to, to); middle = to; own = c; }
	}
	for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
		vec2 c = own + vec2(x, y), to = c + 0.1 + 0.8 * scatter(c) - at;
		if (x != 0 || y != 0) gap = min(gap, dot(0.5 * (middle + to), normalize(to - middle)));
	}
	vec2 any = scatter(own + 7.3);
	float edge = smoothstep(7.0 * unit, 5.0 * unit, inside);
	vec3 n = normalize(vec3((any - 0.5) * 0.8 + out_ * edge * 1.1, 1.0));
	float lit = clamp(dot(n, normalize(vec3(-0.75, 0.62, 0.35))), 0.0, 1.0);
	if (gem > 0.5) {
		// Full of colour, with flat faces that catch the light and thin bright edges, as in the icon.
		vec3 g = PURPLE * (0.38 + 0.85 * any.x + 0.5 * dot(middle, any - 0.5)) + vec3(0.62, 0.50, 1.0) * (0.22 * any.y * any.y + 0.10 * lit * lit);
		g += vec3(0.60, 0.45, 1.0) * 0.30 * smoothstep(0.016, 0.0, gap);
		g += vec3(0.75, 0.62, 1.0) * 0.55 * smoothstep(2.2 * unit, 0.3 * unit, inside) * (0.3 + lit);
		return g + PURPLE * 0.5 * run * exp(-gap * 7.0);
	}
	// The middle stays dark, because there a word is written.
	vec3 c = vec3(0.0035, 0.0040, 0.0065) + vec3(0.030, 0.038, 0.065) * lit * lit * (0.3 + edge);
	c += vec3(0.50, 0.60, 0.80) * smoothstep(0.84, 0.95, lit) * edge * 0.6;
	c += vec3(0.30, 0.42, 0.78) * smoothstep(1.8 * unit, 0.3 * unit, inside) * (0.35 + 0.9 * lit);
	float calm = mix(0.30, 1.0, smoothstep(4.0 * unit, 14.0 * unit, abs(inside - 21.0 * unit)));
	calm *= mix(1.0, quiet, smoothstep(6.0 * unit, 14.0 * unit, inside));
	c += calm * (vec3(0.05, 0.20, 1.0) * (0.22 + 1.9 * run) * smoothstep(0.045, 0.0, gap * grain / 34.0) + vec3(0.30, 0.50, 1.0) * run * smoothstep(0.018, 0.0, gap * grain / 34.0) + vec3(0.006, 0.035, 0.30) * run * exp(-gap * 8.0 * grain / 34.0));
	return c;
}

void main() {
	vec2 p = vec2(gl_FragCoord.x, size.y * density - gl_FragCoord.y) / density;
	float h = hill(p);
	// Whose liquid this is: that of the nearest box.
	float near = 1e5, gem = 0.0;
	for (int i = 0; i < 6; i++) {
		if (states[i].x <= 0.0) continue;
		float d = boxDistance(p, i);
		if (d < near) { near = d; gem = max(gems[i], 0.0); }
	}
	// A falling drop is always our blood.
	gem *= 1.0 - smoothstep(0.0, 0.05, drops(p));
	float slope = max(length(vec2(dFdx(h), dFdy(h))), 1e-4);
	float cover = smoothstep(-0.7, 0.7, (h - LEVEL) / slope) * shown;
	if (cover <= 0.0) {
		// A weak glow around the liquid.
		float glow = h * h * 0.10 * shown;
		color = vec4(mix(vec3(0.10, 0.22, 0.85), vec3(0.42, 0.19, 0.89), gem) * glow, 0.0);
		return;
	}
	float e = 1.6 * unit;
	vec2 up = vec2(dome(hill(p + vec2(e, 0.0))) - dome(hill(p - vec2(e, 0.0))), dome(hill(p + vec2(0.0, e))) - dome(hill(p - vec2(0.0, e)))) / (2.0 * e);
	vec3 n = normalize(vec3(-up.x, up.y, 0.070 / unit));
	float run = lightning(vec2(p.x, -p.y) / (150.0 * unit), length(p - size * vec2(0.0, 0.5)) / (150.0 * unit));
	vec3 c = liquid(p, n) + vec3(0.12, 0.26, 1.0) * run * 0.35;
	c = mix(c, vec3(c.r * 0.9 + c.b * 0.19, c.g * 0.4, c.b * 0.85), gem);
	// What is still liquid lies on the stone.
	float wet = smoothstep(LEVEL - 0.12, LEVEL + 0.04, drops(p));
	vec3 over = vec3(0.0);
	if (wet > 0.0) {
		vec2 rise = vec2(dome(drops(p + vec2(e, 0.0))) - dome(drops(p - vec2(e, 0.0))), dome(drops(p + vec2(0.0, e))) - dome(drops(p - vec2(0.0, e)))) / (2.0 * e);
		over = liquid(p, normalize(vec3(-rise.x, rise.y, 0.070 / unit)));
	}
	for (int i = 0; i < 6; i++) {
		if (states[i].y <= 0.0) continue;
		// Small chips out of the edges.
		vec2 spot = p / unit;
		float chip = 1.6 * unit * smoothstep(0.35, 1.0, abs(fract(spot.x * 0.021 + spot.y * 0.033) * 2.0 - 1.0) * abs(fract(spot.y * 0.027 - spot.x * 0.017) * 2.0 - 1.0));
		float d = boxDistance(p, i) + chip;
		if (d > 1.0) continue;
		vec2 out_ = vec2(boxDistance(p + vec2(1.0, 0.0), i) - d + chip, -(boxDistance(p + vec2(0.0, 1.0), i) - d + chip));
		// It hardens from the edges to the middle.
		float hard = smoothstep(0.0, 0.25, states[i].y * 1.25 + d / (min(boxes[i].z, boxes[i].w) * 1.0) * (1.0 - states[i].y) * -1.0 - 1.0 + states[i].y);
		// The pattern belongs to the box and moves with it.
		vec2 own = p - boxes[i].xy + boxes[i].zw + float(i) * 97.0 * unit;
		c = mix(c, mix(stone(own, -d, out_, run, gems[i]), over, wet), hard * smoothstep(1.0, -0.5, d));
	}
	c = c / (1.0 + max(c - 0.75, 0.0));
	c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
	color = vec4(clamp(c, 0.0, 1.0) * cover, cover);
}
