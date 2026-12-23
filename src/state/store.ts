import { forward, neuronKey, type Activations } from '../model/network';

export type Topic = 'result' | 'focus' | 'paused';
export interface Prediction {
  digit: number;
  confidence: number;
}

/** Satu sumber state untuk UI dan scene. */
export class Store {
  pixels: Float32Array | null = null;
  activations: Activations | null = null;
  prediction: Prediction | null = null;
  readonly disabled = new Set<string>();
  /** Id node yang sedang disorot, atau null. */
  focus: number | null = null;
  paused = false;

  private listeners: { topics: readonly Topic[]; fn: () => void }[] = [];

  subscribe(topics: readonly Topic[], fn: () => void): void {
    this.listeners.push({ topics, fn });
  }

  setPixels(pixels: ArrayLike<number> | null): void {
    this.pixels = pixels && Float32Array.from(pixels);
    this.recompute();
  }

  toggleNeuron(layer: number, index: number): void {
    const key = neuronKey(layer, index);
    if (!this.disabled.delete(key)) this.disabled.add(key);
    this.recompute();
  }

  restoreAll(): void {
    if (this.disabled.size === 0) return;
    this.disabled.clear();
    this.recompute();
  }

  setFocus(id: number | null): void {
    if (id === this.focus) return;
    this.focus = id;
    this.emit('focus');
  }

  setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    this.emit('paused');
  }

  private recompute(): void {
    this.activations = this.pixels && forward(this.pixels, this.disabled);
    this.prediction = this.activations && top(this.activations[this.activations.length - 1]);
    this.emit('result');
  }

  private emit(topic: Topic): void {
    for (const { topics, fn } of this.listeners) if (topics.includes(topic)) fn();
  }
}

export function top(probs: Float32Array): Prediction {
  const confidence = Math.max(...probs);
  return { digit: probs.indexOf(confidence), confidence };
}
