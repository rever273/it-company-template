/**
 * Every bit is a coin: seen face on it is a ring (0), turned edge on it is an
 * upright dash (1). `f` is that turn, from 0 (dash) to 1 (ring).
 *
 * Each formation is a function that places one bit on screen from its start data
 * and the time. The main function places the bit in two formations and carries it
 * from one to the other.
 *
 * Screen units: y runs from -1 to 1, x from -aspect to aspect.
 */
const shared = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 aFrom;
layout(location=1) in vec4 aTo;
uniform int uFrom, uTo, uPasses;
uniform vec3 uFitFrom, uFitTo;
uniform float uMix, uTime, uAspect, uCalm, uSize;
uniform vec3 uPointer;
uniform vec2 uTilt;
uniform vec3 uBit, uHot;
uniform vec2 uOffice[4];
uniform sampler2D uQuiet;
flat out vec4 vColor;
flat out vec4 vShape;

const float PI = 3.14159265, TAU = 6.2831853;

struct Bit { vec2 p; vec2 d; float s; float f; float hot; float a; };

uint seed;
float rnd() {
  seed = seed * 747796405u + 2891336453u;
  uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u;
  return float((w >> 22u) ^ w) / 4294967295.0;
}
vec3 rx(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z); }
vec3 ry(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c*v.x + s*v.z, v.y, c*v.z - s*v.x); }
vec3 rz(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(c*v.x - s*v.y, s*v.x + c*v.y, v.z); }
/* Perspective: xy on screen, z is the size factor. */
vec3 cam(vec3 v, vec3 fit) { float w = 1.0 / (1.0 - v.z * 0.34); return vec3(v.xy * w * fit.z + fit.xy, w); }
float band(float x, float w) { return exp(-x * x / (w * w)); }
vec2 dir(vec2 v) { return v / max(length(v), 1e-5); }
`;

/** Ring: a magnet bent into a circle, with field lines leaking at the gap. */
const ring = /* glsl */ `
const float GAP = 0.46;
vec3 ringView(vec3 v) {
  v = rz(v, 2.35);
  v = rx(v, -0.98 + uTilt.y + 0.05 * sin(uTime * 0.21));
  v = ry(v, uTilt.x + 0.07 * sin(uTime * 0.17));
  return rz(v, -0.42);
}
vec3 ringLine(vec4 d, float s, out vec3 n) {
  if (d.w < 0.5) {
    float th = s * TAU + 0.35 * sin(s * TAU);
    float off = abs(mod(th + PI, TAU) - PI);
    float open = 1.0 - smoothstep(0.0, GAP * 1.08, off);
    float ph = d.y + th * 2.0;
    vec3 out1 = vec3(cos(th), sin(th), 0.0);
    n = out1 * cos(ph) + vec3(0, 0, sin(ph));
    return out1 + n * 0.2 * d.z * (1.0 + open * 1.5 * d.z);
  }
  float side = -cos(PI * s), h = d.z;
  vec3 o = vec3(cos(d.y), 0.0, sin(d.y));
  n = o;
  vec3 pole = vec3(cos(GAP * side), sin(GAP * side), 0.0);
  float lobe = sin(PI * s);
  return pole + o * (0.13 * min(h * 2.0, 1.0) + h * lobe * lobe) + vec3(0, 1, 0) * (-0.62 * h * sin(TAU * s));
}
Bit ring(vec4 d, vec3 fit) {
  Bit b;
  float h = rnd();
  if (d.w > 1.5) {
    b.p = d.xy * vec2(uAspect, 1.0) * 1.03;
    vec2 n = b.p - cam(ringView(vec3(cos(GAP), sin(GAP), 0.0)), fit).xy;
    vec2 s = b.p - cam(ringView(vec3(cos(GAP), -sin(GAP), 0.0)), fit).xy;
    vec2 e = n / dot(n, n) - s / dot(s, s);
    b.d = dir(e);
    float near = clamp(length(e) * 0.2, 0.0, 1.0);
    b.s = 0.52 + 0.3 * near;
    b.f = step(0.86, h);
    b.a = 0.2 + 0.4 * near;
    b.hot = 0.0;
    return b;
  }
  bool body = d.w < 0.5;
  float s = fract(d.x + uTime * (body ? 0.012 : 0.035 / (0.4 + d.z)));
  vec3 n, m;
  vec3 v = ringView(ringLine(d, s, n));
  vec3 q = ringView(ringLine(d, s + 0.002, m));
  n = ringView(n);
  vec3 p = cam(v, fit), r = cam(q, fit);
  b.p = p.xy;
  b.d = dir(r.xy - p.xy);
  float depth = smoothstep(-1.0, 1.0, v.z);
  b.s = p.z * mix(0.75, 1.12, depth);
  float charge = band(fract(s * 2.0 - uTime * 0.05 + d.y / TAU) - 0.5, 0.05);
  if (body) {
    b.a = mix(0.3, 1.0, depth) * mix(0.22, 1.0, smoothstep(-0.25, 0.35, n.z));
    b.f = step(0.9, h);
    b.s *= 0.95;
    b.hot = max(step(0.99, h), step(0.4, charge) * step(0.4, rnd()));
  } else {
    b.a = mix(0.45, 0.95, depth) * smoothstep(0.0, 0.05, s) * smoothstep(1.0, 0.95, s);
    b.s *= 0.9;
    b.f = step(0.88, h);
    b.hot = step(0.5, band(fract(s - uTime * 0.09 + d.y) - 0.5, 0.09));
  }
  return b;
}
`;

/** Streams: many lanes gather into bundles and are sorted again at each gate. */
const streams = /* glsl */ `
float laneY(float l, float x) {
  float u = l * 0.5 + 0.5;
  float three = (floor(u * 3.0) - 1.0) * 0.6 + (fract(u * 3.0) - 0.5) * 0.34;
  float two = (floor(u * 2.0) - 0.5) * 0.86 + (fract(u * 2.0) - 0.5) * 0.46;
  float y = mix(l * 1.15, three, smoothstep(-0.95, -0.5, x));
  y = mix(y, l * 0.95, smoothstep(-0.28, 0.12, x));
  return mix(y, two, smoothstep(0.3, 0.72, x));
}
float gateX(float i) { return i < 0.5 ? -0.4 : i < 1.5 ? 0.2 : 0.8; }
vec3 streamView(float x, float y) {
  vec3 v = vec3(x * uAspect * 1.2, y, 0.0);
  v = ry(v, -0.5 + uTilt.x);
  return rz(rx(v, -0.35 + uTilt.y), 0.16);
}
Bit streams(vec4 d, vec3 fit) {
  Bit b;
  float h = rnd();
  if (d.w > 0.5) {
    float x = gateX(d.x);
    vec3 p = cam(streamView(x, d.y * 1.2), fit), q = cam(streamView(x, d.y * 1.2 + 0.01), fit);
    b.p = p.xy; b.d = dir(q.xy - p.xy); b.s = p.z * 0.95; b.f = 0.0;
    b.a = 0.8; b.hot = 0.0;
    return b;
  }
  float x = fract(d.x + uTime * 0.022 * d.z) * 2.9 - 1.6;
  vec3 p = cam(streamView(x, laneY(d.y, x)), fit);
  vec3 q = cam(streamView(x + 0.01, laneY(d.y, x + 0.01)), fit);
  b.p = p.xy;
  b.d = dir(q.xy - p.xy);
  float g0 = smoothstep(-0.02, 0.02, x - gateX(0.0));
  float g1 = smoothstep(-0.02, 0.02, x - gateX(1.0));
  float g2 = smoothstep(-0.02, 0.02, x - gateX(2.0));
  b.f = 1.0 - g0 + g1 - g2;
  float flash = band(x - gateX(0.0) - 0.02, 0.035) + band(x - gateX(1.0) - 0.02, 0.035) + band(x - gateX(2.0) - 0.02, 0.035);
  b.s = p.z * (mix(0.72, 0.82, b.f) + 0.4 * flash);
  b.hot = step(0.55, flash) * step(0.45, h);
  b.a = mix(0.5, 1.0, clamp(p.z - 0.6, 0.0, 1.0));
  return b;
}
`;

/** Stack: five slabs, blocks of bits on top, messages dropping between them. */
const stack = /* glsl */ `
float slabY(float k) { return (k - 2.0) * 0.52 + 0.03 * sin(uTime * 0.6 + k * 1.3); }
Bit stack(vec4 d, vec3 fit) {
  Bit b;
  float h = rnd();
  float az = -0.785 + 0.08 * sin(uTime * 0.15) + uTilt.x, el = 0.56 + uTilt.y * 0.5;
  vec3 v;
  float k = floor(d.y + 0.01);
  b.hot = 0.0; b.a = 1.0; b.f = 0.0; b.d = vec2(0, 1); b.s = 0.9;
  if (d.w > 1.5 && d.w < 2.5) {
    float at = fract(d.y + uTime * 0.16);
    float c = d.x;
    k = d.z;
    v = vec3(c < 4.0 ? -0.72 + c * 0.48 : 0.93, 0.0, c < 4.0 ? 0.93 : 0.45 - (c - 4.0) * 0.48);
    v.y = mix(slabY(k + 1.0) - 0.1, slabY(k), at);
    b.s = 0.6;
    b.hot = step(0.5, band(at - 0.5, 0.3)) * step(fract(c * 0.37 + d.z * 0.29), 0.5);
    b.a = 0.95;
  } else {
    v = vec3(d.x, slabY(k), d.z);
    if (d.w > 0.5 && d.w < 1.5) {
      v.y -= 0.03 + fract(d.y + 0.01) * 0.1;
      b.s = 0.62;
      b.a = 0.95;
    } else {
      /* A ripple leaves the place where messages land. */
      vec2 from = vec2(fract(k * 0.37) * 1.4 - 0.7, 0.9);
      float wave = band(length(d.xz - from) - fract(uTime * 0.13 + k * 0.23) * 3.0, 0.13);
      vec2 cell = floor((d.xz + 1.0) * 2.5);
      float block = fract(sin(dot(cell, vec2(12.9, 78.2)) + k * 4.1) * 437.5);
      b.d = normalize(mix(vec2(1, 0), vec2(0.35, 1.0), wave));
      b.f = mix(block < 0.3 ? 0.0 : 0.54, 0.0, wave);
      b.s = (block > 0.72 ? 1.0 : 0.78) * (1.0 + 0.5 * wave);
      b.a = (block > 0.72 ? 0.95 : 0.6) + 0.4 * wave;
      b.hot = step(0.55, wave) * step(0.72, h);
      v.y += 0.07 * wave;
    }
  }
  /* Hide what lies behind a higher slab. */
  vec3 eye = ry(rx(vec3(0, 0, 1), -el), -az);
  for (float j = 0.0; j < 5.0; j++) {
    float t = (slabY(j) - 0.07 - v.y) / eye.y;
    if (t > 0.03) {
      vec2 q = abs(v.xz + eye.xz * t) - 1.0;
      if (max(q.x, q.y) < 0.02) b.a *= 0.05;
    }
  }
  v = rx(ry(v, az), el);
  b.p = v.xy * fit.z + fit.xy;
  b.s *= 0.95 + 0.12 * v.z;
  b.a *= mix(0.62, 1.0, smoothstep(-1.2, 1.2, v.z));
  return b;
}
`;

/** Terrain: low ground is written in zeros, high ground in ones. */
const terrain = /* glsl */ `
float ground(vec2 q) {
  float t = uTime * 0.22;
  float a = sin(q.x * 1.1 + t) * sin(q.y * 0.9 - t * 0.7);
  float c = sin(q.x * 2.3 - q.y * 1.4 + t * 1.3) * 0.35;
  float ridge = 1.0 - abs(sin(q.x * 0.55 + q.y * 0.5 - t * 0.5));
  return clamp(0.2 + 0.34 * a + c * 0.5 + 0.95 * ridge * ridge, 0.0, 1.6);
}
Bit terrain(vec4 d, vec3 fit) {
  Bit b;
  float z = mix(0.78, 7.5, pow(d.y, 1.5));
  float x = d.x * (0.95 + 0.72 * z) * max(uAspect, 0.8);
  float g = ground(vec2(x, z));
  float yaw = uTilt.x * 0.6;
  b.p = vec2(x / z * 1.35 - yaw, (g * 0.7 - 1.12 - uTilt.y * 0.4) / z * 1.35 + 0.4);
  float near = 1.0 / (0.45 + 0.42 * z);
  b.d = vec2(0, 1);
  b.f = 1.0 - smoothstep(0.24, 0.36, g);
  b.s = near * (0.8 + 1.1 * smoothstep(0.3, 1.1, g)) * 1.25;
  float scan = band(z - 1.0 - fract(uTime * 0.05) * 8.0, 0.13);
  b.hot = max(step(0.92, g) * step(0.8, d.z), step(0.6, scan) * step(0.5, d.z));
  b.a = mix(0.55, 1.0, smoothstep(0.1, 0.8, g)) * mix(1.0, 0.6, d.y) * smoothstep(1.0, 0.9, d.y);
  /* Look along the sight line for nearer ground that stands higher. */
  float sight = (g * 0.7 - 1.12) / z, over = -9.0;
  for (float i = 1.0; i < 9.0; i++) {
    float n = mix(z, 0.78, i / 9.0);
    if (z - n > 0.25) over = max(over, (ground(vec2(x * n / z, n)) * 0.7 - 1.12) / n);
  }
  b.a *= 1.0 - 0.94 * smoothstep(0.0, 0.02, over - sight);
  return b;
}
`;

/** Australia: coast, interior, and flights between the offices. */
const australia = /* glsl */ `
vec3 mapView(vec3 v) { return ry(rx(v, -0.42 + uTilt.y), uTilt.x - 0.08); }
Bit australia(vec4 d, vec3 fit) {
  Bit b;
  float h = rnd();
  vec3 v = vec3(d.xy, 0.0);
  b.hot = 0.0; b.f = 1.0; b.s = 0.8; b.a = 0.7; b.d = vec2(0, 1);
  if (d.w > 9.0) {
    v.z = -(d.w - 10.0) * 0.11;
    vec3 q = v + vec3(cos(d.z), sin(d.z), 0.0) * 0.01;
    b.d = dir(cam(mapView(q), fit).xy - cam(mapView(v), fit).xy);
    b.f = 0.0;
    b.s = d.w > 10.5 ? 0.5 : 0.72;
    b.a = d.w > 10.5 ? 0.42 : 1.0;
  } else if (d.w > 2.5 && d.w < 3.5) {
    int i = int(d.x);
    vec2 from = uOffice[i < 2 ? 3 : i == 4 ? 1 : 0];
    vec2 to = uOffice[i == 0 ? 0 : i == 1 ? 2 : i == 2 ? 1 : i == 3 ? 2 : 2];
    float u = fract(d.y + uTime * 0.06), lift = distance(from, to) * 0.5;
    vec2 side = dir(vec2(from.y - to.y, to.x - from.x)) * d.z * 0.03;
    v = vec3(mix(from, to, u) + side * sin(PI * u), lift * 4.0 * u * (1.0 - u));
    float w = u + 0.01;
    vec3 q = vec3(mix(from, to, w) + side * sin(PI * w), lift * 4.0 * w * (1.0 - w));
    b.d = dir(cam(mapView(q), fit).xy - cam(mapView(v), fit).xy);
    b.f = 0.0;
    b.s = 0.85;
    b.a = 0.95;
    b.hot = smoothstep(0.55, 0.6, fract(u * 2.0 - uTime * 0.12 + d.x * 0.3));
  } else if (d.w > 1.5 && d.w < 2.5) {
    float r = fract(d.z + uTime * 0.12);
    v.xy = uOffice[int(d.x)] + vec2(cos(d.y), sin(d.y)) * (0.035 + 0.15 * r);
    v.z = 0.02;
    b.f = 0.0;
    b.d = vec2(cos(d.y), sin(d.y));
    b.s = 0.9 * min(fit.z, 1.0);
    b.a = 1.0 - r * r;
    b.hot = 1.0;
  } else if (d.w > 3.5) {
    /* The sea is a slow swell of dashes. */
    float swell = sin(d.x * 5.0 + d.y * 9.0 + uTime * 0.5) * sin(d.y * 4.0 - uTime * 0.23);
    b.f = 0.0;
    b.d = dir(vec2(1.0, 0.35 * swell));
    b.s = 0.5 + 0.2 * swell;
    b.a = (0.2 + 0.16 * swell) * smoothstep(1.25, 0.7, abs(d.y)) * smoothstep(1.75, 1.2, abs(d.x));
  } else {
    /* Interior: waves from the offices turn zeros into ones. */
    float wave = 0.0;
    for (int i = 0; i < 4; i++)
      wave += band(distance(d.xy, uOffice[i]) - fract(uTime * 0.045 + float(i) * 0.27) * 2.4, 0.07);
    wave = min(wave, 1.0);
    b.f = 1.0 - wave;
    b.s = 0.62 + 0.4 * wave;
    b.a = 0.6 + 0.4 * wave;
    v.z = 0.05 * wave;
  }
  vec3 p = cam(mapView(v), fit);
  b.p = p.xy;
  b.s *= p.z;
  return b;
}
`;

const main = /* glsl */ `
Bit place(int scene, vec4 d, vec3 fit) {
  seed = uint(gl_VertexID) + 17u;
  rnd();
  if (scene == 0) return ring(d, fit);
  if (scene == 1) return streams(d, fit);
  if (scene == 2) return stack(d, fit);
  if (scene == 3) return terrain(d, fit);
  return australia(d, fit);
}

void main() {
  /* One call site in a loop keeps the compiled shader half the size. */
  Bit a, b;
  for (int i = 0; i < uPasses; i++) {
    a = b;
    bool goal = i == uPasses - 1;
    b = place(goal ? uTo : uFrom, goal ? aTo : aFrom, goal ? uFitTo : uFitFrom);
  }
  float h = rnd(), h2 = rnd();
  if (uPasses > 1) {
    /* A wave crosses the screen; bits leave as it passes. */
    float wait = mix(h, a.p.x / uAspect * 0.5 + 0.5, 0.8);
    float t = clamp(uMix * 2.1 - wait * 1.1, 0.0, 1.0);
    float e = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    float mid = sin(PI * e);
    vec2 way = b.p - a.p;
    float bend = 0.16 + 0.3 * h2;
    vec2 p = mix(a.p, b.p, e) + vec2(-way.y, way.x) * mid * bend;
    float turn = mid * 0.55;
    p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p;
    vec2 go = dir(way + vec2(-way.y, way.x) * cos(PI * e) * bend * 2.0 + 1e-4);
    if (dot(a.d, b.d) < 0.0) a.d = -a.d;
    if (dot(b.d, go) < 0.0) go = -go;
    b.p = p;
    b.d = dir(mix(mix(a.d, b.d, e), go, mid) + 1e-4);
    b.f = mix(mix(a.f, b.f, e), 0.6 * abs(cos(e * TAU + h * TAU)), mid);
    b.s = mix(a.s, b.s, e) * (1.0 + 0.25 * mid);
    b.a = mix(mix(a.a, b.a, e), 0.75, mid * 0.8);
    b.hot = max(mix(a.hot, b.hot, e), step(0.95, h2) * mid);
  }

  /* The pointer is a magnet: bits turn towards it and give way. */
  vec2 r = b.p - uPointer.xy;
  float pull = uPointer.z * exp(-dot(r, r) / 0.075);
  vec2 radial = dir(r + 1e-4);
  if (dot(radial, b.d) < 0.0) radial = -radial;
  b.d = dir(mix(b.d, radial, min(pull * 1.3, 1.0)) + 1e-4);
  b.p += dir(r + 1e-4) * pull * 0.085;
  b.f *= 1.0 - pull;
  b.s *= 1.0 + 0.35 * pull;
  b.a = min(b.a * (1.0 + pull * 0.6), 1.0);

  /* Step back behind text, and further behind text over a calm section. */
  vec2 uv = vec2(b.p.x / uAspect, -b.p.y) * 0.5 + 0.5;
  float quiet = texture(uQuiet, uv).r;
  float alpha = b.a * mix(1.0, 0.5, uCalm);
  alpha = min(alpha, mix(1.0, mix(0.3, 0.24, uCalm), quiet));
  b.hot *= 1.0 - quiet;

  float size = uSize * clamp(b.s, 0.35, 2.4);
  gl_Position = alpha < 0.012 ? vec4(2, 2, 0, 1) : vec4(b.p.x / uAspect, b.p.y, 0, 1);
  gl_PointSize = 2.0 * size + 3.0;
  vColor = vec4(mix(uBit, uHot, b.hot), alpha);
  vShape = vec4(size, b.f, b.d);
}`;

export const vertex = shared + ring + streams + stack + terrain + australia + main;

export const fragment = /* glsl */ `#version 300 es
precision mediump float;
flat in vec4 vColor;
flat in vec4 vShape;
uniform float uStroke;
out vec4 color;
void main() {
  vec2 q = (gl_PointCoord - 0.5) * (2.0 * vShape.x + 3.0);
  q.y = -q.y;
  vec2 d = vShape.zw;
  vec2 u = vec2(q.x * d.y - q.y * d.x, dot(q, d));
  float w = uStroke * clamp(0.6 + vShape.x * 0.075, 0.7, 1.5);
  float dash = length(vec2(u.x, max(abs(u.y) - vShape.x + w, 0.0))) - w;
  vec2 r = vec2(max(vShape.y, 0.2), 1.0) * (vShape.x * 0.82 - w);
  float k0 = length(u / r), k1 = max(length(u / (r * r)), 1e-3);
  float ring = abs(k0 * (k0 - 1.0) / k1) - w * 0.9;
  float edge = mix(dash, ring, smoothstep(0.03, 0.3, vShape.y));
  float a = clamp(0.5 - edge, 0.0, 1.0) * vColor.a;
  color = vec4(vColor.rgb * a, a);
}`;
