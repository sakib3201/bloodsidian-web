#version 300 es
// Light on a glossy blue liquid. Blood says where everything is; this file only draws it.
// The camera looks straight ahead, so the upright plane z = 0, where the drop falls and the words stand, is never
// distorted: one unit there is always `scale` pixels, and the page can place things on it.
precision highp float;

uniform vec2 size;          // of the picture, in pixels
uniform float scale;        // pixels in one unit
uniform float waterline;    // of the plane z = 0, in pixels from the top
uniform vec2 camera;        // height above the liquid, and distance
uniform vec4 drop;          // radius, height, stretch, light
uniform vec2 thread;        // thickness, upper end
uniform float spread;       // how far the blue has spread
uniform vec4 crown;         // the splash: its width below and above, its height and thickness
uniform float beads;        // how far the beads of the splash have flown off
uniform vec4 box;           // of the word's sheet: left, bottom, width, height
uniform float body;         // half the thickness of the word's strokes
uniform vec3 hand;          // where the visitor's finger is, and how much liquid gathers there
uniform float turn;         // seconds since the heartbeat that turns the blood blue, below zero before
uniform vec4 screen;        // the app's window behind the word: left, bottom, width, height
uniform float risen;        // how far it has come up, or 0 when there is none
uniform ivec2 care;         // steps for the word, and for its reflection
uniform vec3 touches[3];    // where a visitor touched the liquid, and whether that ring still moves
uniform float reach;        // how far the line of waves goes
uniform sampler2D waves;    // height and slope, from the middle outwards; one row for the drop and one for each touch
uniform sampler2D shape;    // distance to the edge of the word, sharp and soft
uniform sampler2D app;      // the picture of the app, from the top
uniform sampler2D sheet;    // how the word is pushed, how molten it is, and how far below the climbing front
out vec4 color;

const vec3 GROUND = vec3(0.0048, 0.0048, 0.0056);  // #0f0f11
const vec3 BLUE = vec3(0.147, 0.292, 1.0);         // #6b93ff
const vec3 DEEP = vec3(0.004, 0.018, 0.16);

float softbox(vec3 d, vec3 to, vec3 side, vec2 half_size, float soft) {
	float along = dot(d, to);
	if (along <= 0.0) return 0.0;
	vec3 p = d / along;
	// With round corners.
	float corner = min(half_size.x, half_size.y) * 0.8;
	vec2 at = abs(vec2(dot(p, side), dot(p, cross(to, side)))) - half_size + corner;
	return smoothstep(soft, -soft, length(max(at, 0.0)) + min(max(at.x, at.y), 0.0) - corner);
}

// The dark studio around the liquid: a tall lamp on the left, a narrow one on the right behind, and a wide one high up at
// the back. Still liquid shows none of them where the words stand; the slopes of the rings do.
vec3 studio(vec3 d) {
	vec3 light = vec3(0.90, 0.95, 1.0) * 6.5 * softbox(d, normalize(vec3(-1.0, 0.42, 0.30)), normalize(vec3(0.30, 0.0, 1.0)), vec2(0.24, 0.70), 0.05);
	light += vec3(0.42, 0.60, 1.0) * 5.0 * softbox(d, normalize(vec3(1.0, 0.25, -0.60)), normalize(vec3(0.60, 0.0, 1.0)), vec2(0.13, 0.85), 0.08);
	light += vec3(0.50, 0.68, 1.0) * 3.4 * softbox(d, normalize(vec3(0.0, 0.62, -1.0)), vec3(1.0, 0.0, 0.0), vec2(1.1, 0.13), 0.14);
	return light * drop.w;
}

float merge(float a, float b, float k) {
	float h = max(k - abs(a - b), 0.0) / k;
	return min(a, b) - h * h * k * 0.25;
}

// The thin wall that a drop throws up, with fingers and a bead on each.
float crownDistance(vec3 p) {
	const float FINGERS = 15.0;
	float around = atan(p.z, p.x), part = 6.2831853 / FINGERS;
	float turn = around + 0.13 * sin(around * 3.0 + 0.7);
	float finger = 0.5 + 0.5 * cos(turn * FINGERS);
	float uneven = 1.0 + 0.16 * sin(around * 2.0 + 2.0) + 0.09 * sin(around * 5.0);
	float tall = crown.z * uneven * (0.60 + 0.40 * finger * finger);
	vec2 q = vec2(length(p.xz), p.y);
	vec2 low = vec2(crown.x, -0.06), up = vec2(mix(crown.x, crown.y, tall / max(crown.z, 0.05)), tall) - low;
	float h = clamp(dot(q - low, up) / dot(up, up), 0.0, 1.0);
	// The wall leans out more and more, like a bell.
	vec2 at = low + up * h;
	at.x -= 0.10 * sin(h * 3.1415927) * crown.z;
	float d = length(q - at) - crown.w * mix(1.5, 0.75, h);
	// The nearest finger's bead.
	float off = (fract(turn / part + 0.5) - 0.5) * part;
	float bead = crown.z * uneven + 0.02 + beads * (0.7 + 0.5 * sin(floor(turn / part + 0.5) * 2.4));
	vec3 b = vec3(q.x - crown.y * uneven - beads * 0.5, p.y - bead, off * q.x);
	return merge(d, length(b) - crown.w * 1.25 - 0.012, 0.07);
}

float dropDistance(vec3 p) {
	float wide = inversesqrt(drop.z);
	vec3 r = drop.x * vec3(wide, drop.z, wide);
	vec3 q = p - vec3(0.0, drop.y, 0.0);
	float k0 = length(q / r), k1 = length(q / (r * r));
	float d = k0 * (k0 - 1.0) / max(k1, 1e-4);
	if (thread.x > 0.0004) {
		// The thread widens into a shoulder above the drop.
		float up = clamp(p.y, drop.y, thread.y);
		float t = length(p - vec3(0.0, up, 0.0)) - thread.x;
		d = merge(d, t, 0.34 * smoothstep(0.0, 0.05, thread.x) + 0.12);
	}
	d *= 0.9;
	if (crown.z > 0.01) d = min(d, crownDistance(p) * 0.6);
	return d;
}

vec3 dropNormal(vec3 p) {
	const vec2 e = vec2(0.002, -0.002);
	return normalize(e.xyy * dropDistance(p + e.xyy) + e.yyx * dropDistance(p + e.yyx) + e.yxy * dropDistance(p + e.yxy) + e.xxx * dropDistance(p + e.xxx));
}

// The way to the drop, or -1. For a ray that misses, `near` is how close it came for the way it went, and where that was.
float findDrop(vec3 from, vec3 d, int steps, out vec2 near) {
	near = vec2(1e3, 0.0);
	// It has sunk.
	if (drop.y < -1.0 && crown.z <= 0.01) return -1.0;
	float wide = crown.z > 0.01 ? crown.y + 0.75 : drop.x * 1.4;
	// Nothing to look for far from the line that the drop and its thread are on.
	vec2 flat_d = d.xz;
	float along = max(-dot(from.xz, flat_d) / max(dot(flat_d, flat_d), 1e-5), 0.0);
	if (length(from.xz + flat_d * along) > wide) return -1.0;
	float t = max(along - wide * 1.15 / max(length(flat_d), 1e-3), 0.0);
	for (int i = 0; i < steps; i++) {
		float h = dropDistance(from + d * t);
		if (h / max(t, 1e-3) < near.x) near = vec2(h / max(t, 1e-3), t);
		if (h < 0.12 * t / (scale * camera.y)) return t;
		t += h;
		if (t > along + 3.0) break;
	}
	return -1.0;
}

vec3 dropColor(vec3 p, vec3 d) {
	vec3 n = dropNormal(p);
	float facing = clamp(-dot(n, d), 0.0, 1.0);
	float mirror = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
	// Dark in the middle, like ink. Light enters on the lit side and gathers on the far one, as in a marble.
	vec3 lamp = normalize(vec3(-0.75, 0.62, 0.35));
	vec3 inside = refract(d, n, 0.70);
	float gathered = pow(clamp(dot(n, -lamp) * 0.62 + dot(inside, -lamp) * 0.5 + 0.16, 0.0, 1.0), 3.5);
	float lit = pow(clamp(dot(n, lamp), 0.0, 1.0), 2.0);
	float rim = pow(1.0 - facing, 2.5);
	vec3 body = DEEP * (0.30 + 0.9 * lit) + vec3(0.03, 0.16, 1.0) * (2.1 * gathered + 0.16 * rim) + BLUE * 0.55 * pow(gathered, 3.0);
	return body * drop.w + studio(reflect(d, n)) * (mirror + 0.05);
}

float mergeInside(float a, float b, float k) { return -merge(-a, -b, k); }

// The word: strokes of glass. `heat` is how molten it is there. Molten strokes are round and run into each other; cold
// ones are cut like obsidian, with a ridge along the middle.
float wordDistance(vec3 p, out float heat) {
	vec4 s = textureLod(sheet, (p.xy - box.xy) / box.zw, 0.0);
	vec2 edge = textureLod(shape, (p.xy - s.xy - box.xy) / box.zw, 0.0).rg;
	heat = s.z;
	float d = mix(edge.x, edge.y - body * 0.25, heat * 0.75) - body * 0.32 * heat;
	// The feet widen where they come out of the liquid.
	d -= body * (0.12 + 0.45 * heat) * exp(-max(p.y, 0.0) / (body * 0.8));
	d = mergeInside(d, -s.w, body * 3.0);
	float z = abs(p.z);
	vec2 q = vec2(d, z - body * 1.1) + body * 0.95;
	float round_ = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - body * 0.95;
	float cut = max(max((z + d * 1.05) * 0.69, d), z - body * 0.86);
	d = mix(cut, round_, smoothstep(0.02, 0.55, heat));
	if (hand.z > 0.001) {
		float ball = length(p - vec3(hand.xy, body * 0.5)) - body * 2.3 * hand.z;
		d = merge(d, ball, body * 3.2 * hand.z + 0.001);
		heat = max(heat, hand.z * smoothstep(body * 4.0, 0.0, ball));
	}
	return d;
}

vec3 wordNormal(vec3 p, float heat) {
	float h, e = body * mix(0.13, 0.10, heat);
	vec2 k = vec2(e, -e);
	return normalize(k.xyy * wordDistance(p + k.xyy, h) + k.yyx * wordDistance(p + k.yyx, h) + k.yxy * wordDistance(p + k.yxy, h) + k.xxx * wordDistance(p + k.xxx, h));
}

float findWord(vec3 from, vec3 d, int steps, out vec2 near) {
	near = vec2(1e3, 0.0);
	// Only inside the thin box around it.
	float thick = body * 2.6;
	vec3 inv = 1.0 / (d + vec3(1e-6));
	vec3 a = (vec3(box.xy, -thick) - from) * inv, b = (vec3(box.xy + box.zw, thick) - from) * inv;
	vec3 first = min(a, b), last = max(a, b);
	float t = max(max(first.x, first.y), max(first.z, 0.0)), end = min(last.x, min(last.y, last.z));
	if (t >= end) return -1.0;
	float heat;
	for (int i = 0; i < steps; i++) {
		float h = wordDistance(from + d * t, heat);
		if (h / t < near.x) near = vec2(h / t, t);
		if (h < 0.12 * t / (scale * camera.y)) return t;
		t += h * 0.86;
		if (t > end) return -1.0;
	}
	return near.x < 1.0 / (scale * camera.y) ? near.y : -1.0;
}

vec3 wordColor(vec3 p, vec3 d) {
	float heat;
	float deep = clamp(-wordDistance(vec3(p.xy, 0.0), heat) / body, 0.0, 1.0);
	vec3 n = wordNormal(p, heat);
	float facing = clamp(-dot(n, d), 0.0, 1.0);
	float mirror = 0.05 + 0.95 * pow(1.0 - facing, 5.0);
	vec3 lamp = normalize(vec3(-0.75, 0.62, 0.35));
	float lit = clamp(dot(n, lamp), 0.0, 1.0);
	// Light goes through the thin edges, and gathers on the side away from the lamp.
	float gathered = pow(clamp(dot(n, -lamp) * 0.6 + dot(refract(d, n, 0.7), -lamp) * 0.5 + 0.22, 0.0, 1.0), 2.4);
	float rim = pow(1.0 - facing, 2.0);
	vec3 molten = DEEP * (0.45 + 1.3 * lit * lit) + vec3(0.03, 0.16, 1.0) * (0.03 + 1.5 * gathered + 0.30 * rim) + BLUE * 0.10 * lit;
	// Cut glass: the faces towards the lamp are pale, the others deep blue, and a glow comes up from the liquid.
	float low = exp(-max(p.y, 0.0) / (body * 7.0));
	float face = smoothstep(0.10, 0.80, lit);
	vec3 cold = mix(vec3(0.010, 0.032, 0.21), vec3(0.42, 0.58, 1.0), face) + vec3(0.02, 0.12, 0.80) * (0.42 * gathered + 0.22 * low);
	vec3 c = mix(cold, molten, smoothstep(0.0, 0.6, heat));
	// The heartbeat runs through it from the middle.
	float t = turn - abs(p.x) * 0.13;
	c += BLUE * (0.95 * exp(-pow((t - 0.2) / 0.10, 2.0)) + 0.55 * exp(-pow((t - 0.55) / 0.12, 2.0)));
	vec3 back = reflect(d, n);
	c += studio(back) * vec3(0.66, 0.80, 1.0) * (mirror + mix(0.05, 0.06, heat));
	// A thin bright line where the glass was cut.
	c += vec3(0.45, 0.62, 1.0) * 0.30 * (1.0 - heat) * smoothstep(0.16, 0.0, deep);
	return c;
}

vec2 along(float r, int row) {
	float at = r / reach * 256.0 - 0.5;
	if (at >= 254.0) return vec2(0.0);
	float i = max(floor(at), 0.0);
	return mix(texelFetch(waves, ivec2(int(i), row), 0).rg, texelFetch(waves, ivec2(int(i) + 1, row), 0).rg, clamp(at - i, 0.0, 1.0));
}

// The height of the liquid, and how it slopes to the right and to the front.
vec3 wave(vec2 at) {
	float r = max(length(at), 1e-3);
	vec2 w = along(r, 0);
	vec3 all = vec3(w.x, w.y * at / r);
	for (int i = 0; i < 3; i++) {
		if (touches[i].z <= 0.0) continue;
		vec2 from = at - touches[i].xy;
		r = max(length(from), 1e-3);
		w = along(r, i + 1);
		all += vec3(w.x, w.y * from / r);
	}
	return all;
}

// The window stands in the liquid behind the word. Its light goes down where the word is, so that the word stays clear.
const float BEHIND = 1.6;
vec4 appColor(vec3 p, float blur) {
	vec2 half_size = screen.zw * 0.5, q = abs(p.xy - screen.xy - half_size) - half_size + 0.07;
	float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.07;
	float pixel = 1.2 * (1.0 + BEHIND / camera.y) / scale;
	float inside = smoothstep(pixel, 0.0, edge);
	if (inside <= 0.0 || p.y < 0.0) return vec4(0.0);
	vec2 at = (p.xy - screen.xy) / screen.zw;
	vec3 c = textureLod(app, vec2(at.x, 1.0 - at.y), log2(float(textureSize(app, 0).x) * pixel / screen.z) * 0.9 - 0.6 + blur).rgb;
	float word = box.y + box.w - body * 5.0;
	float light = mix(0.10, 0.62, smoothstep(word * 0.72, word * 1.45, p.y));
	c = GROUND * 0.9 + max(c - GROUND, 0.0) * vec3(0.72, 0.84, 1.0) * light;
	// A thin frame that catches the lamp at the top.
	c += vec3(0.05, 0.08, 0.19) * smoothstep(pixel * 1.1, pixel * 0.3, abs(edge + pixel)) * (0.25 + 0.75 * smoothstep(0.0, screen.y + screen.w, p.y));
	return vec4(c, inside * smoothstep(0.0, 0.25, risen));
}

vec3 waterColor(vec3 p, vec3 w, vec3 d) {
	float r = length(p.xz);
	vec3 n = normalize(vec3(-w.y, 1.0, -w.z));
	float facing = clamp(-dot(n, d), 0.0, 1.0);
	float mirror = 0.03 + 0.97 * pow(1.0 - facing, 5.0);
	vec3 away = reflect(d, n);
	away.y = abs(away.y);

	// Only what moves catches the lamps, so that the still liquid stays as dark as the page.
	float slope = length(w.yz);
	vec3 seen = slope > 0.02 ? studio(away) * vec3(0.62, 0.78, 1.0) * smoothstep(0.02, 0.22, slope) : vec3(0.0);
	vec2 near;
	float t = findDrop(p, away, 28, near);
	float covered = t > 0.0 ? 1.0 : 1.0 - smoothstep(0.0, 1.6 / (scale * camera.y), near.x);
	if (covered > 0.0) seen = mix(seen, dropColor(p + away * (t > 0.0 ? t : near.y), away) * vec3(0.9, 1.2, 1.9), covered);
	seen *= mirror;

	if (risen > 0.0 && away.z < 0.0 && p.z > -BEHIND) {
		vec3 hit = p + away * ((p.z + BEHIND) / -away.z);
		vec4 there = appColor(hit, 2.5 + slope * 8.0);
		// Only a shimmer: the tagline is said over it.
		seen += (there.rgb - GROUND * 0.9) * there.a * (mirror * 0.4 + 0.03) * smoothstep(box.y + box.w, 0.0, hit.y);
	}

	// The word in the liquid.
	if (away.z < 0.0) {
		float there = findWord(p, away, care.y, near);
		float shown = there > 0.0 ? 1.0 : 1.0 - smoothstep(0.0, 2.0 / (scale * camera.y), near.x);
		if (shown > 0.0) {
			vec3 hit = p + away * (there > 0.0 ? there : near.y);
			seen = mix(seen, wordColor(hit, away) * vec3(0.55, 0.75, 1.0), shown * (mirror * 0.6 * exp(-max(hit.y, 0.0) / (body * 9.0)) + 0.36 * exp(-max(hit.y, 0.0) / (body * 3.8))));
		}
	}

	// The blue of the drop spreads through the dark liquid.
	float blue = spread > 0.0 ? exp(-r * r / (0.2 + spread * spread * 2.6)) / (1.0 + spread * 0.9) : 0.0;
	float crest = clamp(w.x * 5.0, -0.7, 1.6);
	vec3 body = GROUND + (DEEP * 0.9 + BLUE * 0.10) * blue * (1.0 + crest);
	// Slopes that face the lamp let light through.
	body += vec3(0.04, 0.17, 1.0) * (0.05 + blue) * 0.9 * clamp(dot(n.xz, vec2(-0.75, 0.55)) * 1.5, 0.0, 1.0);
	return GROUND + (body - GROUND) * drop.w + seen;
}

// The same light as if the liquid were red blood. White stays white, and the darker blue is, the deeper the red.
vec3 asRed(vec3 c) {
	float pale = clamp(c.r / max(c.b, 1e-4), 0.0, 1.0);
	return vec3(c.b * 0.86, c.r * pow(pale, 1.7) * vec2(0.92, 1.0));
}

// How blue the blood already is at a place on the picture: it spreads from under the word, like a ring in the liquid, and
// runs ahead in some places. The second number is 1 where it is turning right now.
vec2 turned(vec2 at) {
	at.y *= at.y < 0.0 ? 2.2 : 1.25;
	float r = length(at), a = atan(at.y, at.x);
	r += 0.16 * sin(a * 5.0 + 0.8) + 0.10 * sin(a * 11.0 - r * 3.0) + 0.05 * sin(a * 23.0 + r * 7.0);
	float front = turn <= 0.0 ? -1.0 : -0.4 + 1.6 * turn + 2.6 * turn * turn;
	float blue = smoothstep(0.45, -0.45, r - front);
	return vec2(blue, 4.0 * blue * (1.0 - blue));
}

float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void main() {
	vec2 pixel = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
	vec3 from = vec3(0.0, camera);
	vec3 d = normalize(vec3((pixel.x - size.x * 0.5) / scale, (waterline - pixel.y) / scale, 0.0) - from);
	vec3 c = GROUND;

	float water = -1.0;
	if (d.y < -0.0005) {
		water = -from.y / d.y;
		// The waves are low, so a few corrections find the real surface.
		vec3 p = from + d * water;
		vec3 w = wave(p.xz);
		for (int i = 0; i < 3 && abs(p.y - w.x) > 0.002; i++) {
			water += (p.y - w.x) / max(-d.y, 0.12) * 0.8;
			p = from + d * water;
			w = wave(p.xz);
		}
		// Far away the liquid melts into the dark: there is no hard horizon.
		c = mix(waterColor(p, w, d), GROUND, smoothstep(0.0, 9.0, water - from.z));
	}
	// The window hides the liquid behind it.
	if (risen > 0.0) {
		float t = (from.z + BEHIND) / -d.z;
		vec4 there = appColor(from + d * t, 0.0);
		if (water < 0.0 || t < water) c = mix(c, there.rgb, there.a);
	}

	vec2 near;
	float t = findDrop(from, d, 64, near);
	if (t > 0.0 && (water < 0.0 || t < water)) c = dropColor(from + d * t, d);
	else if (water < 0.0 || drop.y > drop.x) {
		// A soft edge of about one pixel, in the colour of the place it passed.
		float edge = 1.0 - smoothstep(0.0, 1.5 / (scale * from.z), near.x);
		if (edge > 0.0) c = mix(c, dropColor(from + d * near.y, d), edge);
	}

	t = findWord(from, d, care.x, near);
	if (water < 0.0 || (t > 0.0 ? t : near.y) < water) {
		float shown = t > 0.0 ? 1.0 : 1.0 - smoothstep(0.0, 1.4 / (scale * from.z), near.x);
		if (shown > 0.0) c = mix(c, wordColor(from + d * (t > 0.0 ? t : near.y), d), shown);
	}

	if (turn < 9.0) {
		vec2 blue = turned(vec2(pixel.x - size.x * 0.5, waterline - pixel.y) / scale);
		// Where it turns it glows for a moment.
		c = mix(asRed(c), c, blue.x) + max(c - GROUND * 1.2, 0.0) * blue.y * vec3(0.9, 0.5, 1.1);
	}

	c = c / (1.0 + max(c - 0.75, 0.0));
	c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
	// Dark, slow shades show bands without this.
	color = vec4(c + (noise(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}
