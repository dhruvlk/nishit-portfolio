/** GLSL for the cinematic world. All shaders end with three's colour-space chunk so they
 *  look right both through the post-processing chain and when rendering straight to screen. */

const noise = /* glsl */ `
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

export const particlesVert = /* glsl */ `
attribute float aSeed;
attribute float aSize;
uniform float uTime;
uniform float uPixelRatio;
uniform float uConverge;
uniform vec3 uCenter;
varying float vAlpha;
varying float vSeed;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.15 + aSeed * 6.2831) * 0.6;
  p.y += cos(uTime * 0.12 + aSeed * 12.0) * 0.5;
  float near = smoothstep(45.0, 0.0, distance(p, uCenter));
  vec3 orbit = uCenter + normalize(p - uCenter + 0.0001) * (1.6 + aSeed * 3.0);
  p = mix(p, orbit, uConverge * near * 0.8);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPixelRatio * (26.0 / max(-mv.z, 0.5));
  vAlpha = smoothstep(95.0, 3.0, -mv.z) * (0.35 + 0.65 * fract(aSeed * 7.13));
  vAlpha *= 0.55 + 0.45 * sin(uTime * (0.6 + aSeed) + aSeed * 20.0);
  vSeed = aSeed;
}`;

export const particlesFrag = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
varying float vAlpha;
varying float vSeed;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  vec3 c = mix(uColorA, uColorB, step(0.78, vSeed));
  gl_FragColor = vec4(c, a * a * vAlpha);
  #include <colorspace_fragment>
}`;

export const coreVert = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec3 vPos;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  vPos = position;
  gl_Position = projectionMatrix * mv;
}`;

export const coreFrag = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec3 uColor;
varying vec3 vN;
varying vec3 vV;
varying vec3 vPos;
${noise}
void main() {
  float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.2);
  float n = vnoise(vPos * 2.4 + vec3(0.0, uTime * 0.35, uTime * 0.2));
  n = 0.6 * n + 0.4 * vnoise(vPos * 6.0 - uTime * 0.5);
  vec3 c = uColor * (0.25 + n * 0.9) + vec3(1.0, 0.93, 0.82) * f * 1.6;
  gl_FragColor = vec4(c * uIntensity, 1.0);
  #include <colorspace_fragment>
}`;

export const screenVert = /* glsl */ `
varying vec2 vUv;
varying float vFacing;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  vFacing = max(dot(n, normalize(-mv.xyz)), 0.0);
  gl_Position = projectionMatrix * mv;
}`;

export const screenFrag = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform float uActive;
uniform float uHover;
uniform float uTime;
uniform vec2 uCover;
uniform vec3 uTint;
varying vec2 vUv;
varying float vFacing;
void main() {
  vec2 uv = (vUv - 0.5) * uCover + 0.5;
  float split = 0.004 * uHover;
  vec3 img = vec3(
    texture2D(uMap, uv + vec2(split, 0.0)).r,
    texture2D(uMap, uv).g,
    texture2D(uMap, uv - vec2(split, 0.0)).b
  );
  vec3 fallback = mix(vec3(0.05), uTint * 0.4, vUv.y);
  vec3 c = mix(fallback, img, uHasMap);
  float grey = dot(c, vec3(0.299, 0.587, 0.114));
  c = mix(vec3(grey) * 0.35, c, uActive);
  c *= 0.55 + 0.45 * uActive + 0.15 * uHover;
  float scan = 0.97 + 0.03 * sin(vUv.y * 700.0 + uTime * 3.0);
  c *= scan;
  vec2 e = smoothstep(vec2(0.0), vec2(0.06, 0.09), vUv) * smoothstep(vec2(0.0), vec2(0.06, 0.09), 1.0 - vUv);
  c *= mix(0.25, 1.0, e.x * e.y);
  float edge = 1.0 - smoothstep(0.0, 0.012, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
  c += vec3(0.78, 0.63, 0.42) * edge * (0.25 + 0.75 * uActive);
  gl_FragColor = vec4(c * (0.35 + 0.65 * vFacing), 1.0);
  #include <colorspace_fragment>
}`;

export const frameVert = /* glsl */ `
attribute float aSeed;
varying vec2 vUv;
varying float vSeed;
varying float vDepth;
void main() {
  vUv = uv;
  vSeed = aSeed;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

export const frameFrag = /* glsl */ `
uniform float uTime;
uniform vec3 uGold;
varying vec2 vUv;
varying float vSeed;
varying float vDepth;
${noise}
void main() {
  vec2 uv = vUv;
  float band = 0.14;
  bool rail = uv.y < band || uv.y > 1.0 - band;
  vec3 col;
  if (rail) {
    float ry = uv.y < 0.5 ? uv.y / band : (1.0 - uv.y) / band;
    vec2 h = vec2(fract(uv.x * 14.0), ry);
    float hole = step(0.28, h.x) * step(h.x, 0.72) * step(0.32, h.y) * step(h.y, 0.68);
    col = mix(vec3(0.035, 0.03, 0.028), vec3(0.95, 0.82, 0.6) * 0.8, hole);
  } else {
    vec2 p = vec2(uv.x, (uv.y - band) / (1.0 - 2.0 * band));
    float n = vnoise(vec3(p * vec2(3.0, 2.0), vSeed * 10.0 + uTime * 0.05));
    vec3 warm = mix(vec3(0.09, 0.06, 0.05), vec3(0.75, 0.52, 0.32), n * n);
    vec3 cool = mix(vec3(0.03, 0.05, 0.08), vec3(0.25, 0.35, 0.45), n);
    col = mix(cool, warm, step(0.45, fract(vSeed * 3.7))) * (0.35 + 0.35 * n);
    float sweep = smoothstep(0.07, 0.0, abs(fract(p.x * 0.5 - uTime * 0.06 + vSeed) - 0.5));
    col += uGold * sweep * 0.35;
    float gap = step(0.985, fract(uv.x * 1.0 + 0.0)) ;
    col *= 1.0 - gap;
  }
  float fade = smoothstep(80.0, 6.0, vDepth) * smoothstep(0.6, 3.0, vDepth);
  gl_FragColor = vec4(col, 0.95 * fade);
  #include <colorspace_fragment>
}`;

export const beamVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const beamFrag = /* glsl */ `
uniform float uTime;
uniform float uStrength;
uniform vec3 uColor;
varying vec2 vUv;
${noise}
void main() {
  float along = vUv.y;
  float n = vnoise(vec3(vUv.x * 18.0, along * 4.0 - uTime * 0.6, uTime * 0.1));
  float a = pow(along, 1.6) * (0.5 + 0.5 * n) * uStrength * 0.22;
  gl_FragColor = vec4(uColor * a, a);
  #include <colorspace_fragment>
}`;

export const gradeFrag = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uGrain;
varying vec2 vUv;
float rand(vec2 co){ return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = vUv;
  vec2 d = uv - 0.5;
  float ca = dot(d, d) * 0.006;
  vec3 c = vec3(texture2D(tDiffuse, uv + d * ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d * ca).b);
  float vig = smoothstep(0.95, 0.25, length(d * vec2(1.1, 1.0)));
  c *= mix(0.45, 1.0, vig);
  c += (rand(uv * 1000.0 + uTime) - 0.5) * uGrain;
  gl_FragColor = vec4(c, 1.0);
}`;
