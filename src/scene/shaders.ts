/**
 * Warna keluaran memakai alpha premultiplied. `uDark` menggeser alpha supaya
 * cahaya menambah terang di latar gelap dan menutup latar di latar terang.
 */
const blendOutput = /* glsl */ `
  vec4 blendOutput(vec3 color, float alpha, float dark) {
    return vec4(color * alpha, alpha * mix(1.0, 0.25, dark));
  }
`;

/** Kurva koneksi yang keluar tegak lurus dari satu lapisan dan masuk tegak lurus ke lapisan berikutnya. */
const curve = /* glsl */ `
  vec3 curveAt(vec3 a, vec3 b, float t) {
    float s = t * t * (3.0 - 2.0 * t);
    return vec3(mix(a.xy, b.xy, s), mix(a.z, b.z, t));
  }
  vec3 curveTangent(vec3 a, vec3 b, float t) {
    return vec3((b.xy - a.xy) * 6.0 * t * (1.0 - t), b.z - a.z);
  }
`;

const signalLookup = /* glsl */ `
  uniform sampler2D uSignals;
  float signalOf(float edge) {
    ivec2 size = textureSize(uSignals, 0);
    int e = int(edge + 0.5);
    return texelFetch(uSignals, ivec2(e % size.x, e / size.x), 0).r;
  }
`;

const focusMask = /* glsl */ `
  uniform float uFocus;
  // 1 bila terhubung ke node yang disorot, 0 bila tidak, 0.5 bila tidak ada sorotan.
  float focusOf(vec2 ends) {
    if (uFocus < 0.0) return 0.5;
    return min(abs(ends.x - uFocus), abs(ends.y - uFocus)) < 0.5 ? 1.0 : 0.0;
  }
`;

export const edgeVertex = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec2 aEnds;
  attribute float aEdge;
  uniform float uPixel;
  varying float vT;
  varying float vSide;
  varying float vSignal;
  varying float vAlpha;
  varying float vSeed;
  ${curve}
  ${signalLookup}
  ${focusMask}

  void main() {
    float t = position.x + 0.5;
    float side = position.y * 2.0;
    float signal = signalOf(aEdge);
    float strength = pow(abs(signal), 1.3);
    float focus = focusOf(aEnds);
    vSeed = fract(aEdge * 0.61803);

    // Koneksi lemah hampir tidak terlihat tetapi mahal digambar. Cukup seperlimanya
    // yang tampil sebagai latar, kecuali koneksi milik node yang disorot.
    if (strength < 0.02 && focus < 0.9 && vSeed > 0.2) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec4 mv = modelViewMatrix * vec4(curveAt(aFrom, aTo, t), 1.0);
    vec3 tangent = (modelViewMatrix * vec4(curveTangent(aFrom, aTo, t), 0.0)).xyz;
    vec3 across = normalize(cross(tangent, mv.xyz) + vec3(1e-5));
    float depth = max(-mv.z, 0.1);
    float width = max(mix(0.006, 0.055, strength), depth * uPixel * 0.75);
    mv.xyz += across * side * width;

    float alpha = 0.06 + strength * 0.85;
    if (focus > 0.9) alpha = max(alpha, 0.16) * 1.25;
    if (focus < 0.1) alpha *= 0.1;
    // Redupkan yang terlalu dekat dengan kamera supaya tidak menutupi pandangan.
    alpha *= smoothstep(0.6, 4.0, depth);

    vT = t;
    vSide = side;
    vSignal = signal;
    vAlpha = alpha;
    gl_Position = projectionMatrix * mv;
  }
`;

export const edgeFragment = /* glsl */ `
  uniform float uTime;
  uniform float uDark;
  uniform vec3 uPos;
  uniform vec3 uNeg;
  uniform vec3 uRest;
  varying float vT;
  varying float vSide;
  varying float vSignal;
  varying float vAlpha;
  varying float vSeed;
  ${blendOutput}

  void main() {
    float profile = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
    float travel = fract(vT - uTime * 0.32 + vSeed) - 0.5;
    float pulse = exp(-travel * travel * 70.0);
    float strength = smoothstep(0.02, 0.22, abs(vSignal));
    vec3 hue = vSignal >= 0.0 ? uPos : uNeg;
    vec3 color = mix(uRest, hue, strength);
    color = mix(color, vec3(1.0), pulse * strength * 0.55 * uDark);
    float alpha = vAlpha * profile * mix(1.0, 0.45 + pulse * 0.9, strength);
    gl_FragColor = blendOutput(color, min(alpha, 1.0), uDark);
  }
`;

export const flowVertex = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec2 aEnds;
  attribute float aEdge;
  attribute vec3 aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vSignal;
  varying float vAlpha;
  ${curve}
  ${signalLookup}
  ${focusMask}

  void main() {
    float signal = signalOf(aEdge);
    float strength = pow(abs(signal), 0.8);
    float t = fract(aSeed.x + uTime * mix(0.12, 0.3, aSeed.y));
    vec3 p = curveAt(aFrom, aTo, t);
    float swirl = aSeed.z * 6.2831 + t * 9.0 + uTime * 0.6;
    p.xy += vec2(cos(swirl), sin(swirl)) * 0.16 * sin(t * 3.14159);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = max(-mv.z, 0.1);
    float focus = focusOf(aEnds);
    vAlpha = smoothstep(0.08, 0.5, strength) * sin(t * 3.14159) * smoothstep(1.0, 4.0, depth);
    if (focus < 0.1) vAlpha *= 0.05;
    vSignal = signal;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = vAlpha < 0.01 ? 0.0 : clamp(mix(0.05, 0.2, strength) * uScale / depth, 1.5, 26.0);
  }
`;

export const flowFragment = /* glsl */ `
  uniform float uDark;
  uniform vec3 uPos;
  uniform vec3 uNeg;
  varying float vSignal;
  varying float vAlpha;
  ${blendOutput}

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float disc = 1.0 - smoothstep(0.3, 1.0, d);
    float core = 1.0 - smoothstep(0.0, 0.45, d);
    vec3 color = mix(vSignal >= 0.0 ? uPos : uNeg, vec3(1.0), core * 0.75 * uDark);
    gl_FragColor = blendOutput(color, disc * vAlpha, uDark);
  }
`;

export const dustVertex = /* glsl */ `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform float uScale;
  uniform float uDark;
  uniform float uAspect;
  uniform vec2 uPointer;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float phase = aSeed.x * 6.2831;
    p.x += sin(uTime * 0.11 + phase + p.y * 0.35) * 0.9;
    p.y += cos(uTime * 0.09 + phase + p.z * 0.25) * 0.8;
    p.z += sin(uTime * 0.07 + phase + p.x * 0.30) * 0.9;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = max(-mv.z, 0.1);
    vec4 clip = projectionMatrix * mv;
    // Partikel menyingkir pelan dari pointer.
    vec2 away = clip.xy / max(clip.w, 0.001) - uPointer;
    away.x *= uAspect;
    float push = exp(-dot(away, away) * 14.0) * 0.07;
    vec2 dir = normalize(away + 1e-4);
    clip.xy += vec2(dir.x / uAspect, dir.y) * push * clip.w;

    float twinkle = 0.65 + 0.35 * sin(uTime * (0.5 + aSeed.y) + phase);
    vAlpha = mix(0.34, 0.62, uDark) * twinkle * smoothstep(1.0, 5.0, depth) * (1.0 - smoothstep(24.0, 44.0, depth));
    gl_Position = clip;
    gl_PointSize = clamp(mix(0.025, 0.09, aSeed.z * aSeed.z) * uScale / depth, 1.0, 14.0);
  }
`;

export const dustFragment = /* glsl */ `
  uniform float uDark;
  uniform vec3 uRest;
  varying float vAlpha;
  ${blendOutput}

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = blendOutput(uRest, (1.0 - smoothstep(0.2, 1.0, d)) * vAlpha, uDark);
  }
`;

export const nodeVertex = /* glsl */ `
  attribute vec3 aCenter;
  attribute float aId;
  attribute float aLevel;
  attribute float aOff;
  uniform float uTime;
  uniform float uFocus;
  uniform float uBox;
  uniform float uReach;
  varying vec3 vNormalView;
  varying vec3 vView;
  varying float vLevel;
  varying float vOff;
  varying float vFocus;

  void main() {
    vec3 p = position;
    float focused = abs(aId - uFocus) < 0.5 ? 1.0 : 0.0;
    // Node di antara kamera dan objek utama mengecil supaya tidak menutupi pandangan.
    float near = smoothstep(0.45, 0.68, -(modelViewMatrix * vec4(aCenter, 1.0)).z / uReach);
    if (uBox > 0.5) {
      // Piksel yang lebih gelap menonjol ke arah pengamat.
      p.z = p.z * (0.25 + aLevel * 1.6) + aLevel * 0.25;
      p *= mix(1.0, 1.12, focused);
    } else {
      // Permukaan neuron aktif bergelombang halus.
      float wave = sin(p.x * 9.0 + uTime * 2.2 + aId) * sin(p.y * 8.0 - uTime * 1.7) * sin(p.z * 9.0 + uTime);
      p *= mix(0.62, 1.12, aLevel) + focused * 0.22;
      p += normal * wave * 0.05 * aLevel;
    }
    vec4 mv = modelViewMatrix * vec4(aCenter + p * near, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    vLevel = aLevel;
    vOff = aOff;
    vFocus = focused;
    gl_Position = projectionMatrix * mv;
  }
`;

export const nodeFragment = /* glsl */ `
  uniform float uDark;
  uniform float uBox;
  uniform vec3 uPos;
  uniform vec3 uBody;
  uniform vec3 uRim;
  uniform vec3 uInk;
  varying vec3 vNormalView;
  varying vec3 vView;
  varying float vLevel;
  varying float vOff;
  varying float vFocus;

  void main() {
    vec3 n = normalize(vNormalView);
    float facing = clamp(dot(n, normalize(vView)), 0.0, 1.0);
    float rim = pow(1.0 - facing, 2.2);
    vec3 light = mix(vec3(0.62, 0.73, 0.84), vec3(1.0), clamp(dot(n, normalize(vec3(-0.4, 0.8, 0.6))), 0.0, 1.0));

    // Neuron yang dimatikan tinggal garis tepinya.
    if (vOff > 0.5 && rim < 0.22) discard;

    vec3 body = mix(uBody, uRim, uBox > 0.5 ? 0.0 : rim * 0.8);
    vec3 lit = uBox > 0.5 ? uInk : mix(uPos, vec3(1.0, 0.93, 0.8), pow(facing, 3.0) * mix(0.35, 0.75, uDark));
    vec3 color = mix(body, lit, smoothstep(0.0, 0.85, vLevel)) * light;
    if (vOff > 0.5) color = uRim;
    color = mix(color, uRim, vFocus * rim);
    gl_FragColor = vec4(color, 1.0);
  }
`;

export const haloVertex = /* glsl */ `
  attribute vec3 aCenter;
  attribute float aId;
  attribute float aLevel;
  uniform float uFocus;
  uniform float uReach;
  varying float vRadius;
  varying vec2 vUv;
  varying float vLevel;
  varying float vFocus;

  void main() {
    vFocus = abs(aId - uFocus) < 0.5 ? 1.0 : 0.0;
    vLevel = aLevel;
    vUv = position.xy * 2.0;
    vec4 mv = modelViewMatrix * vec4(aCenter, 1.0);
    float size = max(mix(0.6, 3.4, aLevel) * step(0.02, aLevel), vFocus * 1.5);
    vRadius = size * 0.5;
    mv.xy += position.xy * size * smoothstep(0.45, 0.68, -mv.z / uReach);
    gl_Position = projectionMatrix * mv;
  }
`;

export const haloFragment = /* glsl */ `
  uniform float uDark;
  uniform vec3 uPos;
  uniform vec3 uRim;
  varying float vRadius;
  varying vec2 vUv;
  varying float vLevel;
  varying float vFocus;
  ${blendOutput}

  void main() {
    float d = length(vUv);
    float glow = pow(max(1.0 - d, 0.0), 2.4) * vLevel * mix(0.42, 0.85, uDark);
    vec4 color = blendOutput(uPos, glow, uDark);
    if (vFocus > 0.5) {
      float ring = smoothstep(0.03, 0.0, abs(d * vRadius - 0.64) - 0.012);
      color = mix(color, vec4(uRim, 1.0), ring);
    }
    gl_FragColor = color;
  }
`;

export const labelVertex = /* glsl */ `
  attribute vec3 aCenter;
  attribute float aIndex;
  attribute float aLevel;
  varying vec2 vUv;
  varying float vLevel;

  void main() {
    vec4 mv = modelViewMatrix * vec4(aCenter, 1.0);
    mv.xy += position.xy * mix(0.85, 1.7, aLevel);
    vUv = vec2((aIndex + position.x + 0.5) / 10.0, position.y + 0.5);
    vLevel = aLevel;
    gl_Position = projectionMatrix * mv;
  }
`;

export const labelFragment = /* glsl */ `
  uniform sampler2D uGlyphs;
  uniform vec3 uRim;
  varying vec2 vUv;
  varying float vLevel;

  void main() {
    float alpha = texture2D(uGlyphs, vUv).a * mix(0.6, 1.0, vLevel);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(uRim * alpha, alpha);
  }
`;
