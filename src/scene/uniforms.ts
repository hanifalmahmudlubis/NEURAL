import { Color, DataTexture, FloatType, LinearSRGBColorSpace, NearestFilter, RedFormat, Vector2, type IUniform } from 'three';
import { EDGE_COUNT } from '../model/network';

const TEXTURE_WIDTH = 64;

/** Warna sRGB apa adanya; shader menulis langsung ke layar. */
const raw = (hex: number) => new Color().setHex(hex, LinearSRGBColorSpace);

const LIGHT = { pos: 0xff7a1f, neg: 0x2e6be6, rest: 0x5b7893, body: 0xf6fafd, rim: 0x0b2136, ink: 0x0b2136 };
const DARK = { pos: 0xff8a33, neg: 0x6fb1ff, rest: 0x9cc4e4, body: 0x14486f, rim: 0xdceaf6, ink: 0xffb27a };

type ColorName = keyof typeof LIGHT;
const NAMES: Record<ColorName, string> = {
  pos: 'uPos', neg: 'uNeg', rest: 'uRest', body: 'uBody', rim: 'uRim', ink: 'uInk',
};

export type Uniforms = Record<string, IUniform>;

/** Uniform yang dipakai bersama oleh semua material. */
export function createUniforms() {
  const height = Math.ceil(EDGE_COUNT / TEXTURE_WIDTH);
  const signals = new Float32Array(TEXTURE_WIDTH * height);
  const texture = new DataTexture(signals, TEXTURE_WIDTH, height, RedFormat, FloatType);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;

  const uniforms: Uniforms = {
    uTime: { value: 0 },
    uDark: { value: 0 },
    uFocus: { value: -1 },
    uPixel: { value: 0.001 },
    uScale: { value: 1000 },
    uAspect: { value: 1 },
    /** Jarak kamera ke titik yang dilihat. */
    uReach: { value: 12 },
    uPointer: { value: new Vector2(9, 9) },
    uSignals: { value: texture },
  };
  const pairs = (Object.keys(NAMES) as ColorName[]).map((name) => {
    const value = raw(LIGHT[name]);
    uniforms[NAMES[name]] = { value };
    return { value, light: raw(LIGHT[name]), dark: raw(DARK[name]) };
  });

  return {
    uniforms,
    signals,
    texture,
    setDark(dark: number) {
      uniforms.uDark.value = dark;
      for (const p of pairs) p.value.lerpColors(p.light, p.dark, dark);
    },
  };
}
