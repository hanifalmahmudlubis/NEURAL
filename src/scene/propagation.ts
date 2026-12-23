import { LAYERS, type Activations } from '../model/network';

/** Jeda antar lapisan dalam detik. */
export const LAYER_DELAY = 0.32;
const RATE = 9;
const EPSILON = 1e-4;

const blank = (): Activations => LAYERS.map((n) => new Float32Array(n));

/**
 * Menampilkan aktivasi dengan jeda per lapisan. Lapisan ke-l mengikuti hasil dari
 * `l * LAYER_DELAY` detik yang lalu, jadi sinyal tetap mengalir saat pengguna menggambar.
 */
export class Propagation {
  readonly shown: Activations = blank();
  private history: { time: number; a: Activations }[] = [{ time: -Infinity, a: blank() }];

  push(a: Activations | null, now: number): void {
    this.history.push({ time: now, a: a ?? blank() });
  }

  /** Majukan animasi. Mengembalikan true bila ada nilai yang berubah. */
  step(now: number, dt: number, instant = false): boolean {
    const mix = instant ? 1 : 1 - Math.exp(-RATE * dt);
    let changed = false;
    this.shown.forEach((layer, l) => {
      const target = this.at(instant ? Infinity : now - l * LAYER_DELAY)[l];
      for (let i = 0; i < layer.length; i++) {
        const diff = target[i] - layer[i];
        if (diff === 0) continue;
        layer[i] = Math.abs(diff) < EPSILON ? target[i] : layer[i] + diff * mix;
        changed = true;
      }
    });
    this.prune(now - (LAYERS.length - 1) * LAYER_DELAY);
    return changed;
  }

  private at(time: number): Activations {
    for (let i = this.history.length - 1; i > 0; i--) {
      if (this.history[i].time <= time) return this.history[i].a;
    }
    return this.history[0].a;
  }

  private prune(oldest: number): void {
    while (this.history.length > 1 && this.history[1].time <= oldest) this.history.shift();
  }
}
