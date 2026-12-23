import data from './weights.json';

/** Aktivasi per lapisan. Lapisan terakhir berisi probabilitas. */
export type Activations = Float32Array[];

export const LAYERS = data.layers as readonly number[];
export const METRICS = data.metrics;
export const SAMPLES = data.samples as readonly number[][];
export const PARITY = data.parity;

const WEIGHTS = data.weights.map((w) => Float32Array.from(w));
const BIASES = data.biases.map((b) => Float32Array.from(b));
const INK_MAX = 16;

export const EDGE_COUNT = WEIGHTS.reduce((sum, w) => sum + w.length, 0);

export const neuronKey = (layer: number, index: number) => `${layer}:${index}`;

/** Bobot koneksi dari node `from` di `layer` ke node `to` di lapisan berikutnya. */
export const edgeWeight = (layer: number, from: number, to: number) =>
  WEIGHTS[layer][from * LAYERS[layer + 1] + to];

function run(input: ArrayLike<number>, disabled?: ReadonlySet<string>): Activations {
  const layers: Activations = [Float32Array.from(input, (v) => v / INK_MAX)];
  for (let l = 0; l < WEIGHTS.length; l++) {
    const prev = layers[l];
    const next = Float32Array.from(BIASES[l]);
    for (let i = 0; i < prev.length; i++) {
      if (prev[i] === 0) continue;
      for (let j = 0; j < next.length; j++) next[j] += prev[i] * edgeWeight(l, i, j);
    }
    if (l < WEIGHTS.length - 1) {
      for (let j = 0; j < next.length; j++) {
        if (next[j] < 0 || disabled?.has(neuronKey(l + 1, j))) next[j] = 0;
      }
    }
    layers.push(next);
  }
  return layers;
}

/** Skor mentah lapisan output sebelum softmax. */
export const logits = (input: ArrayLike<number>, disabled?: ReadonlySet<string>) =>
  run(input, disabled)[WEIGHTS.length];

export function forward(input: ArrayLike<number>, disabled?: ReadonlySet<string>): Activations {
  const layers = run(input, disabled);
  const out = layers[layers.length - 1];
  const max = Math.max(...out);
  let sum = 0;
  for (let i = 0; i < out.length; i++) sum += out[i] = Math.exp(out[i] - max);
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return layers;
}

/** Sinyal tiap koneksi: aktivasi asal dikali bobot. Urutan: lapisan, asal, tujuan. */
export function contributions(a: Activations, out: Float32Array): void {
  let k = 0;
  for (let l = 0; l < WEIGHTS.length; l++) {
    const w = WEIGHTS[l];
    const width = LAYERS[l + 1];
    for (let e = 0; e < w.length; e++) out[k++] = a[l][(e / width) | 0] * w[e];
  }
}

/** Gradien kali input: seberapa besar tiap piksel mendorong (+) atau menahan (-) logit target. */
export function attribute(
  input: ArrayLike<number>,
  target: number,
  disabled?: ReadonlySet<string>,
): Float32Array {
  const a = run(input, disabled);
  let grad = new Float32Array(LAYERS[LAYERS.length - 1]);
  grad[target] = 1;
  for (let l = WEIGHTS.length - 1; l >= 0; l--) {
    const back = new Float32Array(LAYERS[l]);
    for (let i = 0; i < back.length; i++) {
      if (a[l][i] <= 0) continue;
      for (let j = 0; j < grad.length; j++) back[i] += grad[j] * edgeWeight(l, i, j);
    }
    grad = back;
  }
  return grad.map((g, i) => g * a[0][i]);
}
