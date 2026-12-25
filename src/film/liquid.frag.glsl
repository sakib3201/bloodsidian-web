#version 300 es
// Light on a glossy blue liquid. Blood says where everything is; this file only draws it.
// The camera looks straight ahead, so the upright plane z = 0, where the drop falls and the words stand, is never
// distorted: one unit there is always `scale` pixels, and ordinary page text lines up with it.
precision highp float;

uniform vec2 size;          // of the picture, in pixels
uniform float scale;        // pixels in one unit
uniform float waterline;    // of the plane z = 0, in pixels from the top
uniform vec2 camera;        // height above the liquid, and distance
uniform vec4 drop;          // radius, height, stretch, light
uniform vec2 thread;        // thickness, upper end
uniform vec2 words;         // risen, how far the blue has spread
uniform vec3 touches[3];    // where a visitor touched the liquid, and whether that ring still moves
uniform vec4 wordsBox;      // left, bottom, width, height, in units
uniform float reach;        // how far the line of waves goes
uniform sampler2D waves;    // height and slope, from the middle outwards; one row for the drop and one for each touch
uniform sampler2D wordsPicture;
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
	return d * 0.9;
}

vec3 dropNormal(vec3 p) {
	const vec2 e = vec2(0.002, -0.002);
	return normalize(e.xyy * dropDistance(p + e.xyy) + e.yyx * dropDistance(p + e.yyx) + e.yxy * dropDistance(p + e.yxy) + e.xxx * dropDistance(p + e.xxx));
}

// The way to the drop, or -1. For a ray that misses, `near` is how close it came for the way it went, and where that was.
float findDrop(vec3 from, vec3 d, int steps, out vec2 near) {
	near = vec2(1e3, 0.0);
	// It has sunk.
	if (drop.y < -1.0) return -1.0;
	// Nothing to look for far from the line that the drop and its thread are on.
	vec2 flat_d = d.xz;
	float along = max(-dot(from.xz, flat_d) / max(dot(flat_d, flat_d), 1e-5), 0.0);
	if (length(from.xz + flat_d * along) > drop.x * 1.4) return -1.0;
	float t = max(along - drop.x * 1.6 / max(length(flat_d), 1e-3), 0.0);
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

	// The words stand on z = 0, so only what is in front of them shows their reflection.
	if (words.x > 0.0 && p.z > 0.0 && away.z < 0.0) {
		vec3 hit = p + away * (p.z / -away.z);
		vec2 at = vec2((hit.x - wordsBox.x) / wordsBox.z, (hit.y - wordsBox.y) / wordsBox.w);
		if (at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < words.x) {
			// They rise out of the liquid, so the reflection grows with them.
			vec4 ink = textureLod(wordsPicture, vec2(at.x, 1.0 - (at.y + 1.0 - words.x)), 0.5 + 3.0 * at.y + min(slope * 7.0, 2.0));
			seen += pow(ink.rgb, vec3(2.2)) * vec3(0.42, 0.58, 1.0) * 0.36 * exp(-3.6 * at.y);
		}
	}

	// The blue of the drop spreads through the dark liquid.
	float spread = words.y;
	float blue = spread > 0.0 ? exp(-r * r / (0.2 + spread * spread * 2.6)) / (1.0 + spread * 0.9) : 0.0;
	float crest = clamp(w.x * 5.0, -0.7, 1.6);
	vec3 body = GROUND + (DEEP * 0.9 + BLUE * 0.10) * blue * (1.0 + crest);
	// Slopes that face the lamp let light through.
	body += vec3(0.04, 0.17, 1.0) * (0.05 + blue) * 0.9 * clamp(dot(n.xz, vec2(-0.75, 0.55)) * 1.5, 0.0, 1.0);
	return GROUND + (body - GROUND) * drop.w + seen;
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
	vec2 near;
	float t = findDrop(from, d, 64, near);
	if (t > 0.0 && (water < 0.0 || t < water)) c = dropColor(from + d * t, d);
	else if (water < 0.0 || drop.y > drop.x) {
		// A soft edge of about one pixel, in the colour of the place it passed.
		float edge = 1.0 - smoothstep(0.0, 1.5 / (scale * from.z), near.x);
		if (edge > 0.0) c = mix(c, dropColor(from + d * near.y, d), edge);
	}

	c = c / (1.0 + max(c - 0.75, 0.0));
	c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
	// Dark, slow shades show bands without this.
	color = vec4(c + (noise(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}
