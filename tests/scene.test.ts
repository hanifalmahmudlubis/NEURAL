import { describe, expect, it } from 'vitest';
import { PARITY, SAMPLES, forward } from '../src/model/network';
import { SHOTS, progressAt, shotAt } from '../src/scene/journey';
import { EDGES, NODES, nodeId } from '../src/scene/layout';
import { LAYER_DELAY, Propagation } from '../src/scene/propagation';
import { Store } from '../src/state/store';

describe('layout', () => {
  it('menempatkan semua node di posisi unik', () => {
    expect(NODES).toHaveLength(122);
    expect(new Set(NODES.map((n) => n.position.map((v) => v.toFixed(3)).join())).size).toBe(122);
    expect(NODES[nodeId(2, 5)]).toMatchObject({ layer: 2, index: 5 });
  });

  it('mengurutkan koneksi seperti contributions', () => {
    expect(EDGES).toHaveLength(2720);
    expect(EDGES[10 * 32 + 5]).toEqual({ from: nodeId(0, 10), to: nodeId(1, 5) });
    expect(EDGES[64 * 32 + 3 * 16 + 2]).toEqual({ from: nodeId(1, 3), to: nodeId(2, 2) });
  });
});

describe('journey', () => {
  const spans = [{ enter: 0, leave: 100 }, { enter: 300, leave: 500 }, { enter: 900, leave: 900 }];

  it('menahan kamera selama bagian memenuhi layar', () => {
    expect([0, 100, 300, 400, 500].map((y) => progressAt(y, spans))).toEqual([0, 0, 1, 1, 1]);
  });

  it('berpindah merata di antara bagian dan berhenti di akhir', () => {
    expect(progressAt(200, spans)).toBeCloseTo(0.5);
    expect(progressAt(700, spans)).toBeCloseTo(1.5);
    expect(progressAt(5000, spans)).toBe(2);
    expect(progressAt(-50, spans)).toBe(0);
  });

  it('tepat di posisi kamera tiap bagian', () => {
    SHOTS.forEach((shot, i) => expect(shotAt(i)).toEqual(shot));
  });
});

describe('Propagation', () => {
  const a = forward(PARITY[0].input);
  const settle = (p: Propagation, from: number, to: number, each?: (t: number) => void) => {
    for (let t = from; t <= to; t += 1 / 60) {
      each?.(t);
      p.step(t, 1 / 60);
    }
  };

  it('menyalakan output setelah input', () => {
    const p = new Propagation();
    p.push(a, 0);
    settle(p, 0, LAYER_DELAY);
    expect(Math.max(...p.shown[0])).toBeGreaterThan(0.5);
    expect(Math.max(...p.shown[3])).toBe(0);
    settle(p, LAYER_DELAY, 4);
    expect(p.shown[3][a[3].indexOf(Math.max(...a[3]))]).toBeCloseTo(Math.max(...a[3]), 2);
  });

  it('tetap merambat saat data masuk terus-menerus', () => {
    const p = new Propagation();
    settle(p, 0, 2, (t) => p.push(a, t));
    expect(Math.max(...p.shown[3])).toBeGreaterThan(0.5);
  });

  it('langsung selesai pada mode instan', () => {
    const p = new Propagation();
    p.push(a, 0);
    p.step(0, 0, true);
    expect([...p.shown[3]]).toEqual([...a[3]]);
    expect(p.step(1, 1 / 60, true)).toBe(false);
  });
});

describe('Store', () => {
  it('menghitung ulang saat neuron dimatikan dan dinyalakan', () => {
    const s = new Store();
    s.setPixels(SAMPLES[3]);
    expect(s.prediction?.digit).toBe(3);
    const before = s.prediction!.confidence;
    const strongest = s.activations![2].indexOf(Math.max(...s.activations![2]));
    s.toggleNeuron(2, strongest);
    expect(s.prediction!.confidence).not.toBe(before);
    s.toggleNeuron(2, strongest);
    expect(s.prediction!.confidence).toBe(before);
  });

  it('tidak menebak kanvas kosong', () => {
    const s = new Store();
    s.setPixels(SAMPLES[3]);
    s.setPixels(null);
    expect(s.prediction).toBeNull();
    expect(s.activations).toBeNull();
  });

  it('hanya memberi tahu pelanggan yang terkait', () => {
    const s = new Store();
    let calls = 0;
    s.subscribe(['focus'], () => calls++);
    s.setPaused(true);
    s.setFocus(3);
    s.setFocus(3);
    expect(calls).toBe(1);
  });
});
