import { LAYERS } from '../model/network';

export type Vec3 = [number, number, number];
export interface NodeInfo {
  layer: number;
  index: number;
  position: Vec3;
  radius: number;
}

export const LAYER_GAP = 9;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const RADII = [0.33, 0.3, 0.38, 0.5];

const OFFSETS = LAYERS.map((_, l) => LAYERS.slice(0, l).reduce((s, n) => s + n, 0));
export const nodeId = (layer: number, index: number) => OFFSETS[layer] + index;

function place(layer: number, i: number): Vec3 {
  const z = -layer * LAYER_GAP;
  if (layer === 0) {
    // Piksel tersusun seperti gambar aslinya: baris pertama di atas.
    return [((i % 8) - 3.5) * 0.8, (3.5 - Math.floor(i / 8)) * 0.8, z];
  }
  if (layer === LAYERS.length - 1) {
    // Angka melingkar seperti jam, 0 di puncak.
    const angle = Math.PI / 2 - (i / LAYERS[layer]) * Math.PI * 2;
    return [Math.cos(angle) * 2.7, Math.sin(angle) * 2.7, z];
  }
  // Susunan biji bunga matahari supaya rapat tanpa terlihat seperti kisi.
  const spread = layer === 1 ? 0.64 : 0.78;
  const r = spread * Math.sqrt(i + 0.6);
  return [Math.cos(i * GOLDEN) * r, Math.sin(i * GOLDEN) * r, z + Math.sin(i * 2.4) * 0.7];
}

export const NODES: NodeInfo[] = LAYERS.flatMap((count, layer) =>
  Array.from({ length: count }, (_, index) => ({
    layer,
    index,
    position: place(layer, index),
    radius: RADII[layer],
  })),
);

/** Urutannya sama dengan `contributions`: lapisan, asal, tujuan. */
export const EDGES: { from: number; to: number }[] = LAYERS.slice(0, -1).flatMap((count, layer) =>
  Array.from({ length: count * LAYERS[layer + 1] }, (_, e) => ({
    from: nodeId(layer, Math.floor(e / LAYERS[layer + 1])),
    to: nodeId(layer + 1, e % LAYERS[layer + 1]),
  })),
);
