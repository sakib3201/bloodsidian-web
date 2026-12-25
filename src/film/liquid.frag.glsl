#version 300 es
// Light on glossy blue liquid and black stone. Blood says where everything is; this file only draws it.
// The camera looks straight ahead, so the upright plane z = 0, where the drop falls and the words stand, is never
// distorted: one unit there is always `scale` pixels, and the page can place things on it.
precision highp float;
// One of FLOOR, DROP and WORD is defined in front of this file, and SPLASH with FLOOR while the floor mirrors the drop.

uniform vec2 size;          // of the picture, in pixels
uniform float scale;        // pixels in one unit
uniform float waterline;    // of the plane z = 0, in pixels from the top
uniform vec2 camera;        // height above the liquid, and distance
uniform vec4 drop;          // radius, height, stretch, light
uniform vec2 thread;        // thickness, upper end
uniform float flood;        // how far the blood has run through the cracks of the floor
uniform float seconds;      // of the film
uniform float clock;        // for the light in the cracks, which never stops
uniform vec4 crown;         // the splash: its width below and above, its height and thickness
uniform float beads;        // how far the beads of the splash have flown off
uniform vec4 box;           // of the word's sheet: left, bottom, width, height
uniform vec3 split;         // the line between Blood, which is liquid, and sidian, which is stone
uniform float body;         // half the thickness of the word's strokes
uniform vec3 hand;          // where the visitor's finger is, and how much liquid gathers there
uniform float turn;         // seconds since the heartbeat that turns the blood blue, below zero before
uniform int care;           // steps for the word
uniform vec3 touches[3];    // where a visitor touched the floor, and how long ago
uniform sampler2D cracks;   // of the floor: how far the next one is, how the splinter leans, and how much blood is there
uniform sampler2D shape;    // distance to the edge of the word, sharp and soft
uniform sampler2D sheet;    // how the word is pushed, how molten or broken it is, and how far below the climbing front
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
	float before = wide * 1.15 / max(length(flat_d), 1e-3), t = max(along - before, 0.0);
	if (crown.z > 0.01) {
		// Too high or too low for the splash, all the way through.
		float a = from.y + d.y * t, b = from.y + d.y * (along + before);
		if (min(a, b) > crown.z * 1.3 + 0.6 || max(a, b) < -0.1) return -1.0;
	}
	for (int i = 0; i < steps; i++) {
		float h = dropDistance(from + d * t);
		if (h / max(t, 1e-3) < near.x) near = vec2(h / max(t, 1e-3), t);
		if (h < 0.12 * t / (scale * camera.y)) return t;
		t += h;
		if (t > along + before) break;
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

// The light that runs through the cracks, like slow lightning: thin fronts that wander outwards and never quite repeat.
float lightning(vec2 p, float r) {
	float way = r * 1.5 + 0.55 * sin(p.x * 2.3 + p.y * 1.1) + 0.45 * sin(p.y * 3.1 - p.x * 1.7);
	float a = 0.5 + 0.5 * sin(way * 2.0 - clock * 2.6), b = 0.5 + 0.5 * sin(way * 1.23 - clock * 1.7 + 2.0);
	a *= a; a *= a; b *= b; b *= b;
	return a * a + 0.6 * b * b;
}

// A wave with corners, from 0 to 1.
float zigzag(float x) { return abs(fract(x) * 2.0 - 1.0); }

vec2 scatter(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }

// The splinter that a ray meets, found once for each ray: which one, the way to its middle, how far it is to the next one,
// how far a visitor has opened the cracks, and where the splinter has moved.
const mat2 LEAN = mat2(1.05, -0.62, 0.34, 0.74);
vec2 own, middle;
float gap, wide, open_, frozen;
vec3 moved;

void findSplinter(vec2 p) {
	gap = 9.0;
	wide = 0.0;
	open_ = 0.0;
	moved = vec3(0.0);
	frozen = step(split.z, dot(p, split.xy));
	if (frozen <= 0.0) return;
	float grain = body * 3.6, first = 9.0;
	vec2 at = LEAN * p / grain, home = floor(at);
	for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
		vec2 c = home + vec2(x, y), to = c + 0.1 + 0.8 * scatter(c) - at;
		if (dot(to, to) < first) { first = dot(to, to); middle = to; own = c; }
	}
	for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
		vec2 c = own + vec2(x, y), to = c + 0.1 + 0.8 * scatter(c) - at;
		if (x != 0 || y != 0) gap = min(gap, dot(0.5 * (middle + to), normalize(to - middle)));
	}
	// The whole splinter moves as its middle does: away from the finger, and towards the visitor.
	vec2 heart = p + inverse(LEAN) * middle * grain;
	vec2 any = scatter(own + 7.3), away = heart - hand.xy;
	open_ = textureLod(sheet, (heart - box.xy) / box.zw, 0.0).z;
	// In the film each splinter grows out of the blood that has climbed up, from its middle to its edges.
	float grown = smoothstep(0.0, 0.9, seconds - 3.05 - 0.17 * abs(heart.x) - 0.55 * any.x);
	wide = max(open_ * 0.17, 0.75 * (1.0 - grown));
	moved = open_ * body * vec3(0.55 * away / (length(away) + body) + 0.7 * (any - 0.5), 0.35 + 1.3 * any.x);
}

// The word. `heat` is how molten it is there. Molten strokes are round and run into each other; cold ones are obsidian,
// broken off with a ridge along the middle and small chips out of the edges.
float wordDistance(vec3 p, out float heat) {
	float cold = frozen;
	p -= moved;
	vec4 s = textureLod(sheet, (p.xy - box.xy) / box.zw, 0.0);
	vec2 edge = textureLod(shape, (p.xy - s.xy - box.xy) / box.zw, 0.0).rg;
	// Stone breaks where liquid melts.
	heat = max(s.z, 0.42) * (1.0 - cold);
	float d = mix(edge.x, edge.y - body * 0.25, heat * 0.75) - body * 0.32 * heat;
	// The feet widen where they come out of the liquid.
	d -= body * (0.12 + 0.45 * heat) * exp(-max(p.y, 0.0) / (body * 0.8));
	// The liquid stops with a round edge before the stone.
	if (cold < 0.5) d = mergeInside(d, dot(p.xy, split.xy) - split.z, body * 1.2);
	d = mergeInside(d, -s.w, body * 3.0);
	float z = abs(p.z);
	vec2 q = vec2(d, z - body * 1.1) + body * 0.95;
	float round_ = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - body * 0.95;
	vec2 grain = p.xy / body;
	float chip = d + body * 0.34 * smoothstep(0.45, 1.0, zigzag(grain.x * 0.17 + grain.y * 0.29) * zigzag(grain.y * 0.21 - grain.x * 0.25));
	float cut = max(max((z + chip * 1.05) * 0.69, chip), z - body * 0.86);
	// Between the splinters one looks down to the blood.
	if (wide > 0.0) cut = max(cut, z - body * mix(0.10, 1.0, smoothstep(0.0, 0.05, gap - wide)));
	d = mix(cut, round_, smoothstep(0.02, 0.40, heat));
	float grip = hand.z * (1.0 - cold) * smoothstep(0.0, body * 5.0, split.z - dot(hand.xy, split.xy));
	if (grip > 0.001) {
		float ball = length(p - vec3(hand.xy, body * 0.5)) - body * 2.3 * grip;
		d = merge(d, ball, body * 3.2 * grip + 0.001);
		heat = max(heat, grip * smoothstep(body * 4.0, 0.0, ball));
	}
	return d;
}

vec3 wordNormal(vec3 p, float heat) {
	float h, e = body * mix(0.13, 0.10, heat);
	vec2 k = vec2(e, -e);
	return normalize(k.xyy * wordDistance(p + k.xyy, h) + k.yyx * wordDistance(p + k.yyx, h) + k.yxy * wordDistance(p + k.yxy, h) + k.xxx * wordDistance(p + k.xxx, h));
}

float findWord(vec3 from, vec3 d, out vec2 near) {
	near = vec2(1e3, 0.0);
	// Only inside the thin box around it.
	float thick = body * 2.6;
	vec3 inv = 1.0 / (d + vec3(1e-6));
	vec3 a = (vec3(box.xy, -thick) - from) * inv, b = (vec3(box.xy + box.zw, thick) - from) * inv;
	vec3 first = min(a, b), last = max(a, b);
	float t = max(max(first.x, first.y), max(first.z, 0.0)), end = min(last.x, min(last.y, last.z));
	if (t >= end) return -1.0;
	// Most rays pass far from every letter: one look is enough for them.
	vec2 flat_ = (from - d * from.z / d.z).xy, in_ = (flat_ - box.xy) / box.zw;
	vec4 s = textureLod(sheet, in_, 0.0);
	float off = textureLod(shape, in_ - s.xy / box.zw, 0.0).r;
	if (off > body * (2.4 + s.z) && length(flat_ - hand.xy) > body * (2.4 + 6.0 * hand.z)) return -1.0;
	findSplinter(flat_);
	float heat;
	for (int i = 0; i < care; i++) {
		float h = wordDistance(from + d * t, heat);
		if (h / t < near.x) near = vec2(h / t, t);
		if (h < 0.12 * t / (scale * camera.y)) return t;
		t += h * 0.86;
		if (t > end) return -1.0;
	}
	return near.x < 1.0 / (scale * camera.y) ? near.y : -1.0;
}

// Obsidian: black glass that breaks in smooth shells with sharp edges. It is as dark as the page, so it is seen by what it
// mirrors, by its edges, and by the blood that still glows in its cracks.
vec3 stoneColor(vec3 p, vec3 n, vec3 d, float deep) {
	vec2 any = scatter(own + 7.3);
	// Each splinter leans its own way, is a little hollow, and has the faint rings of a blow.
	vec2 bow = middle + (any - 0.5) * 1.6;
	float rings = sin(length(bow) * 26.0) * 0.045 * smoothstep(0.2, 1.1, length(bow));
	n = normalize(n + vec3((any - 0.5) * 1.15 + bow * 0.12 + normalize(bow + 1e-4) * rings, 0.0));
	float facing = clamp(-dot(n, d), 0.0, 1.0);
	float mirror = 0.06 + 0.94 * pow(1.0 - facing, 5.0);
	float lit = clamp(dot(n, normalize(vec3(-0.75, 0.62, 0.35))), 0.0, 1.0);
	vec3 c = vec3(0.0030, 0.0034, 0.0050) + vec3(0.030, 0.036, 0.055) * lit * lit;
	// Some splinters catch the lamp as a whole.
	c += vec3(0.52, 0.60, 0.74) * smoothstep(0.86, 0.93, lit) * (0.35 + 0.5 * smoothstep(-0.8, 0.8, bow.y));
	c += studio(reflect(d, n)) * vec3(0.80, 0.88, 1.0) * (mirror + 0.03);
	// Sharp edges: of the splinters, and of the stone.
	c += vec3(0.30, 0.38, 0.56) * smoothstep(0.035, 0.0, gap) * (0.10 + 0.5 * lit);
	c += vec3(0.34, 0.46, 0.80) * smoothstep(0.16, 0.02, deep) * (0.42 + 0.9 * lit);
	// The blood in the cracks, most of it near the liquid and near the living half.
	float vein = scatter(own * 1.7 + 3.1).x * 0.75 + 0.55 * exp(-max(p.y, 0.0) / (body * 4.0)) + 0.35 * exp(-max(dot(p.xy, split.xy) - split.z, 0.0) / (body * 9.0));
	vein = smoothstep(0.62, 1.05, vein);
	c += vein * (vec3(0.05, 0.20, 1.0) * 1.6 * smoothstep(0.05, 0.0, gap) + vec3(0.008, 0.04, 0.36) * exp(-gap * 9.0));
	// Light runs through all the cracks, and where the stone is broken one sees the blood itself.
	float run = lightning(p.xy, length(p.xy));
	c += smoothstep(0.75, 0.0, wide) * (vec3(0.05, 0.20, 1.0) * (0.25 + 2.4 * run) * smoothstep(0.045, 0.0, gap) + vec3(0.30, 0.50, 1.0) * run * smoothstep(0.018, 0.0, gap) + vec3(0.006, 0.035, 0.30) * run * exp(-gap * 8.0));
	if (wide > 0.0) {
		float in_crack = smoothstep(wide + 0.05, wide - 0.02, gap), strong = max(open_, 0.35);
		c = mix(c, vec3(0.02, 0.10, 0.80) * (0.5 + 1.3 * strong) * mix(0.12 + 0.75 * lit * lit + 0.5 * smoothstep(0.35, 0.0, deep), 1.0, open_) + BLUE * 0.4 * open_ * smoothstep(wide * 0.6, 0.0, gap), in_crack * min(wide * 12.0, 1.0));
		c += open_ * vec3(0.006, 0.04, 0.40) * exp(-max(gap - wide, 0.0) * 13.0);
	}
	return c;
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
	float cold = frozen;
	// Thick liquid is lighter at the top, where the lamp reaches it, and nearly black below.
	vec3 c = molten * mix(0.55, 1.5, smoothstep(-0.3, 0.9, n.y + 0.5 * lit)) + BLUE * 0.22 * smoothstep(0.55, 0.95, lit);
	// The heartbeat runs through it from the middle.
	float t = turn - abs(p.x) * 0.13;
	c += BLUE * (0.95 * exp(-pow((t - 0.2) / 0.10, 2.0)) + 0.55 * exp(-pow((t - 0.55) / 0.12, 2.0)));
	vec3 back = reflect(d, n);
	c += studio(back) * vec3(0.66, 0.80, 1.0) * (mirror + mix(0.05, 0.06, heat));
	if (cold > 0.0) c = mix(c, stoneColor(p, n, d, deep), cold);
	return c;
}

// The floor: black stone like the second half of the name, with blood in its cracks. It mirrors the word, a little broken.
vec3 floorColor(vec3 p, vec3 d, vec4 stone) {
	float r = length(p.xz * vec2(0.75, 1.0)), next = stone.r * 0.7;
	vec3 n = normalize(vec3((stone.g - 0.5) * 0.16, 1.0, (stone.b - 0.5) * 0.16));
	float mirror = 0.04 + 0.96 * pow(1.0 - clamp(-dot(n, d), 0.0, 1.0), 5.0);
	vec3 away = reflect(d, n);
	away.y = abs(away.y);
	vec3 c = GROUND + vec3(0.010, 0.012, 0.020) * smoothstep(0.35, 0.9, stone.g) * exp(-r * 0.5);

#ifdef SPLASH
	vec2 near;
	float t = findDrop(p, away, 16, near);
	float covered = t > 0.0 ? 1.0 : 1.0 - smoothstep(0.0, 1.6 / (scale * camera.y), near.x);
	if (covered > 0.0) c = mix(c, dropColor(p + away * (t > 0.0 ? t : near.y), away) * vec3(0.9, 1.2, 1.9) * mirror, covered);
#endif

	// The word is flat enough to be looked up once instead of searched for.
	if (away.z < 0.0 && p.z > 0.0) {
		vec2 hit = (p + away * (p.z / -away.z)).xy, at = (hit - box.xy) / box.zw;
		if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) {
			vec4 s = textureLod(sheet, at, 0.0);
			float side = smoothstep(-0.02, 0.02, dot(hit, split.xy) - split.z);
			float off = textureLod(shape, at - s.xy * (1.0 - side) / box.zw, 0.0).r - body * mix(0.30, 0.0, side);
			float soft = body * 0.12 + p.z * 0.02;
			float shown = smoothstep(soft, -soft, off) * smoothstep(0.0, 0.1, s.w) * exp(-max(hit.y, 0.0) / (body * 8.0));
			float rim = smoothstep(-body * 0.7, 0.0, off);
			vec3 liquid = DEEP * 1.6 + vec3(0.02, 0.10, 0.60) * (0.35 + 0.9 * rim);
			vec3 glass = vec3(0.004, 0.006, 0.014) + vec3(0.16, 0.24, 0.50) * rim * rim;
			c = mix(c, mix(liquid, glass, side) * 0.62, shown);
		}
	}

	// The blood runs outwards through the cracks, some of which hold more than others.
	float there = smoothstep(0.5, -0.3, r - flood) * exp(-r * r * 0.055) * (0.45 + 0.55 * stone.a);
	// Some cracks stay nearly dry. Towards the visitor they get darker, because there the tagline is said.
	there *= mix(0.18, 1.0, smoothstep(-0.5, 0.7, sin(p.x * 1.9 + 0.8 * sin(p.z * 1.6)) + 0.7 * sin(p.z * 2.3 - p.x * 0.9))) * mix(1.0, 0.22, smoothstep(0.7, 2.6, p.z));
	if (there > 0.002) {
		float run = lightning(p.xz, r);
		for (int i = 0; i < 3; i++) {
			float age = touches[i].z;
			if (age >= 4.0) continue;
			float ring = (length(p.xz - touches[i].xy) - age * 2.6) * 2.6;
			run += 2.2 * exp(-ring * ring - age * 1.1);
		}
		// Where it arrives it is brightest.
		float arrives = (r - flood + 0.3) * 1.6;
		run += 1.5 * exp(-arrives * arrives) * step(flood, 9.0);
		float full = 0.4 + 0.6 * there, crack = smoothstep(0.050 * full, 0.010 * full, next), core = smoothstep(0.020 * full, 0.0, next);
		c = mix(c, vec3(0.008, 0.040, 0.34), crack * min(there * 1.6, 1.0));
		c += there * (vec3(0.04, 0.17, 1.0) * run * 1.5 * crack + vec3(0.35, 0.52, 1.0) * run * core + vec3(0.003, 0.016, 0.15) * (0.35 + 2.2 * run) * exp(-next * 10.0));
	}
	// Far away the floor melts into the dark: there is no hard horizon.
	return mix(GROUND, c, drop.w * smoothstep(-1.5, 0.3, p.z));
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
	// Nothing is drawn where the page shows through.
	vec4 all = vec4(0.0);
	vec2 near;
	float water = d.y < -0.0005 ? -from.y / d.y : 1e4;

#ifdef FLOOR
	// The stone is looked up for every pixel, because the graphics chip compares neighbours to choose how fine it is.
	vec3 foot = from + d * (from.y / max(-d.y, 0.02));
	vec4 stone = texture(cracks, mat2(0.92, 0.39, -0.39, 0.92) * (foot.xz + 0.16 * sin(foot.zx * vec2(2.7, 2.1) + 1.3) + 0.07 * sin(foot.zx * 6.3)) / 6.2 + 0.37);
	// Farther back stands the picture of the app.
	if (water < 1e4 && foot.z > -1.6) all = vec4(floorColor(foot, d, stone), 1.0);
#endif
#ifdef DROP
	float t = findDrop(from, d, crown.z > 0.01 ? 40 : 56, near);
	if ((t > 0.0 ? t : near.y) < water && near.x < 1e3) {
		// A soft edge of about one pixel, in the colour of the place it passed.
		float shown = t > 0.0 ? 1.0 : 1.0 - smoothstep(0.0, 1.5 / (scale * from.z), near.x);
		if (shown > 0.0) all = vec4(dropColor(from + d * (t > 0.0 ? t : near.y), d), shown);
	}
#endif
#ifdef WORD
	float t = findWord(from, d, near);
	if ((t > 0.0 ? t : near.y) < water && near.x < 1e3) {
		float shown = t > 0.0 ? 1.0 : 1.0 - smoothstep(0.0, 1.4 / (scale * from.z), near.x);
		if (shown > 0.0) all = vec4(wordColor(from + d * (t > 0.0 ? t : near.y), d), shown);
	}
#endif

	if (all.a <= 0.0) {
		color = vec4(0.0);
		return;
	}
	vec3 c = all.rgb;
	if (turn < 9.0) {
		vec2 blue = turned(vec2(pixel.x - size.x * 0.5, waterline - pixel.y) / scale);
		// Where it turns it glows for a moment.
		c = mix(asRed(c), c, blue.x) + max(c - GROUND * 1.2, 0.0) * blue.y * vec3(0.9, 0.5, 1.1);
	}

	c = c / (1.0 + max(c - 0.75, 0.0));
	c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
	// Dark, slow shades show bands without this.
	color = vec4(clamp(c + (noise(gl_FragCoord.xy) - 0.5) / 255.0, 0.0, 1.0) * all.a, all.a);
}
