export const VERTEX = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

/**
 * A still lake before mountains. `p` moves the time of day from before dawn (0) to morning (1),
 * `h` is the height of the waterline in the frame, `t` is seconds.
 */
export const FRAGMENT = `
precision highp float;
uniform vec2 r;
uniform float t, p, h;

float hash(vec2 q){ vec3 a = fract(vec3(q.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float noise(vec2 x){
  vec2 i = floor(x), f = fract(x);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
const mat2 M = mat2(.8, .6, -.6, .8);
float fbm(vec2 x){
  float s = 0., a = .5;
  for (int i = 0; i < 5; i++) { s += a * noise(x); x = M * x * 2.03 + 7.1; a *= .5; }
  return s;
}
vec3 key(vec3 a, vec3 b, vec3 c){ return p < .5 ? mix(a, b, p * 2.) : mix(b, c, p * 2. - 1.); }

float ridge(float x, float seed, float freq, float base, float amp){
  float s = 0., a = .5, f = freq;
  for (int i = 0; i < 6; i++) {
    float v = 1. - abs(noise(vec2(x * f + seed, seed * 1.7)) * 2. - 1.);
    s += a * v * v; f *= 2.07; a *= .46;
  }
  return base + amp * s;
}

// soft blurs edges, for the reflection.
vec3 world(vec3 d, float soft){
  float e = max(d.y, 0.);
  vec3 zenith = key(vec3(.030, .055, .115), vec3(.105, .185, .325), vec3(.235, .430, .660));
  vec3 middle = key(vec3(.085, .120, .215), vec3(.420, .400, .520), vec3(.540, .690, .820));
  vec3 low    = key(vec3(.300, .235, .300), vec3(.960, .640, .490), vec3(.930, .790, .660));
  vec3 c = mix(low, middle, smoothstep(0., .20, e));
  c = mix(c, zenith, smoothstep(.10, .62, e));

  vec3 sun = normalize(vec3(.16, mix(-.02, .15, p), 1.));
  float s = max(dot(d, sun), 0.);
  vec3 warm = key(vec3(.55, .30, .28), vec3(1., .62, .38), vec3(1., .86, .64));
  c += warm * (.20 * pow(s, 12.) + .26 * pow(s, 160.)) * key(vec3(.5), vec3(1.), vec3(.62)).x;

  // High, thin cloud, lit from below near the sun.
  vec2 q = d.xz / (e + .16);
  float cloud = fbm(q * vec2(.55, 1.5) + vec2(t * .006, 3.));
  cloud = smoothstep(.46, .86, cloud) * smoothstep(.03, .22, e) * (1. - smoothstep(.5, .95, e));
  c = mix(c, mix(middle * 1.12, warm, .25 + .55 * pow(s, 5.)), cloud * .42);

  if (p < .5) {
    vec2 g = d.xy / d.z * 210.;
    float st = step(.9965, hash(floor(g))) * smoothstep(.45, .05, length(fract(g) - .5));
    c += st * .55 * (1. - p * 2.) * smoothstep(.16, .5, e);
  }

  // Three ranges, each closer one darker and less hazy.
  float x = d.x / d.z;
  vec3 rock = key(vec3(.020, .032, .060), vec3(.085, .110, .175), vec3(.150, .235, .320));
  vec3 haze = mix(low, middle, .45) * .92;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float top = ridge(x, 3.7 + k * 11.3, 1.15 + k * .75, .040 - k * .012, .250 - k * .062);
    top *= mix(1., .55 + .75 * smoothstep(0., .75, abs(x - .16)), .75);
    float in_ = smoothstep(-soft, soft, top - e);
    vec3 body = mix(haze, rock, .34 + k * .27);
    body = mix(body, haze * 1.04, exp(-e * (30. + k * 10.)) * (.80 - k * .16));
    c = mix(c, body, in_);
  }
  return c;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * r) / r.y;
  // A wider lens on narrow screens keeps the sunrise and both shores in frame.
  float lens = mix(1.25, .78, smoothstep(1.2, .5, r.x / r.y));
  vec3 d = normalize(vec3(uv.x, uv.y + .5 - h, lens));
  vec3 c;
  if (d.y > 0.) c = world(d, max(.0011, 1.1 * lens / r.y / 1.25));
  else {
    float T = .55 / max(-d.y, .0015);
    vec2 w = d.xz * T;
    vec2 e = vec2(.03, 0.);
    float calm = 1. / (1. + T * .10);
    vec2 a = w * vec2(.9, 1.9) + vec2(t * .05, t * .10);
    vec2 b = M * w * vec2(2.6, 4.6) - vec2(t * .10, t * .06);
    vec2 slope = .55 * vec2(noise(a + e.xy) - noise(a - e.xy), noise(a + e.yx) - noise(a - e.yx))
               + .26 * vec2(noise(b + e.xy) - noise(b - e.xy), noise(b + e.yx) - noise(b - e.yx));
    // Wind patches: some water is glass, some is ruffled.
    float wind = smoothstep(.35, .75, noise(w * vec2(.12, .35) + t * .01));
    slope *= (.18 + .75 * wind) * calm * 1.15;
    vec3 n = normalize(vec3(-slope.x, 1., -slope.y));
    vec3 R = reflect(d, n);
    R.y = abs(R.y) + .001;
    float fres = .03 + .97 * pow(1. - max(dot(-d, n), 0.), 4.);
    vec3 deep = key(vec3(.012, .026, .050), vec3(.030, .075, .115), vec3(.060, .165, .215));
    c = mix(deep, world(R, .010 + .030 * smoothstep(0., .30, -d.y)) * .94, clamp(fres * 1.15 + .10, 0., 1.));
  }
  // Mist lying on the waterline.
  vec3 mist = key(vec3(.20, .18, .25), vec3(.80, .62, .58), vec3(.93, .88, .83));
  float drift = .65 + .5 * fbm(vec2(d.x * 5. + t * .015, d.y * 22.));
  c = mix(c, mist, exp(-abs(d.y) * 46.) * .62 * drift);

  c = c * (1. + c * .12) / (1. + c * .16);
  c *= 1. - .16 * dot(uv * vec2(.8, 1.), uv * vec2(.8, 1.));
  c += (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) / 130.;
  gl_FragColor = vec4(c, 1.);
}`
