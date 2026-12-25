// The colours, the lamps and the light in the cracks, for all scenes.
uniform float clock;        // for the light in the cracks, which never stops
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
	return light;
}

vec2 scatter(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }

// The light that runs through the cracks, like slow lightning: thin fronts that wander outwards and never quite repeat.
float lightning(vec2 p, float r) {
	float way = r * 1.5 + 0.55 * sin(p.x * 2.3 + p.y * 1.1) + 0.45 * sin(p.y * 3.1 - p.x * 1.7);
	float a = 0.5 + 0.5 * sin(way * 2.0 - clock * 2.6), b = 0.5 + 0.5 * sin(way * 1.23 - clock * 1.7 + 2.0);
	a *= a; a *= a; b *= b; b *= b;
	return a * a + 0.6 * b * b;
}
