import { describe, expect, it } from 'vitest';
import {
  EDGE_COUNT, LAYERS, METRICS, PARITY, attribute, contributions, edgeWeight, forward, logits, neuronKey,
} from '../src/model/network';

describe('forward', () => {
  it('sama dengan hasil scikit-learn', () => {
    for (const { input, probs } of PARITY) {
      const out = forward(input).at(-1)!;
      probs.forEach((p, i) => expect(Math.abs(out[i] - p)).toBeLessThan(0.01));
    }
  });

  it('menormalkan input menjadi 0 sampai 1', () => {
    const a = forward(PARITY[0].input);
    expect(a.map((l) => l.length)).toEqual([...LAYERS]);
    expect(Math.max(...a[0])).toBeLessThanOrEqual(1);
  });

  it('memberi nilai 0 pada neuron yang dimatikan', () => {
    const a = forward(PARITY[0].input, new Set([neuronKey(1, 4)]));
    expect(a[1][4]).toBe(0);
  });

  it('tetap menghasilkan probabilitas valid saat satu lapisan mati', () => {
    const off = new Set(Array.from({ length: 16 }, (_, i) => neuronKey(2, i)));
    const out = forward(PARITY[0].input, off).at(-1)!;
    expect(out.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 5);
  });
});

describe('contributions', () => {
  it('berisi aktivasi asal dikali bobot', () => {
    const a = forward(PARITY[0].input);
    const out = new Float32Array(EDGE_COUNT);
    contributions(a, out);
    expect(EDGE_COUNT).toBe(2720);
    expect(out[10 * 32 + 5]).toBeCloseTo(a[0][10] * edgeWeight(0, 10, 5), 5);
    expect(out[64 * 32 + 3 * 16 + 2]).toBeCloseTo(a[1][3] * edgeWeight(1, 3, 2), 5);
  });
});

describe('attribute', () => {
  it('menjelaskan logit lewat gradien kali input', () => {
    // Untuk ReLU, turunan arah terhadap skala input sama dengan jumlah atribusi.
    const input = PARITY[1].input;
    const target = 3;
    const total = attribute(input, target).reduce((s, v) => s + v, 0);
    const eps = 1e-3;
    const up = logits(input.map((v) => v * (1 + eps)))[target];
    const down = logits(input.map((v) => v * (1 - eps)))[target];
    expect(total).toBeCloseTo((up - down) / (2 * eps), 1);
  });
});

describe('metrik', () => {
  it('konsisten dengan jumlah per angka', () => {
    const correct = METRICS.perClass.reduce((s, c) => s + c.correct, 0);
    const total = METRICS.perClass.reduce((s, c) => s + c.total, 0);
    expect(total).toBe(METRICS.testCount);
    expect(correct / total).toBeCloseTo(METRICS.accuracy, 3);
    expect(METRICS.accuracy).toBeGreaterThan(0.95);
  });
});
