import { describe, expect, it } from 'vitest';
import { forward } from '../src/model/network';
import { strokesToGrid, type Point } from '../src/model/rasterize';
import { DRAWN } from './strokes';

const move = (strokes: Point[][], scale: number, dx: number, dy: number): Point[][] =>
  strokes.map((s) => s.map(([x, y]) => [x * scale + dx, y * scale + dy]));

describe('strokesToGrid', () => {
  it('mengembalikan null untuk kanvas kosong atau satu ketukan', () => {
    expect(strokesToGrid([])).toBeNull();
    expect(strokesToGrid([[]])).toBeNull();
    expect(strokesToGrid([[[0.5, 0.5]]])).toBeNull();
    expect(strokesToGrid([[[0.5, 0.5], [0.501, 0.5]]])).toBeNull();
  });

  it('menghasilkan 64 nilai antara 0 dan 16', () => {
    const grid = strokesToGrid(DRAWN[3])!;
    expect(grid).toHaveLength(64);
    expect(Math.min(...grid)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...grid)).toBeLessThanOrEqual(16);
  });

  it('tidak terpengaruh posisi dan ukuran gambar', () => {
    const base = strokesToGrid(DRAWN[5])!;
    const small = strokesToGrid(move(DRAWN[5], 0.3, 0.02, 0.65))!;
    base.forEach((v, i) => expect(Math.abs(small[i] - v)).toBeLessThanOrEqual(2));
  });

  it('menjaga garis tegak tetap di kolom tengah', () => {
    const grid = strokesToGrid([[[0.2, 0.1], [0.2, 0.9]]])!;
    grid.forEach((v, i) => {
      if (i % 8 < 3 || i % 8 > 4) expect(v).toBe(0);
    });
    expect(grid[3 * 8 + 3]).toBeGreaterThan(0);
  });

  it('membuat minimal 9 dari 10 angka buatan dikenali', () => {
    const guesses = DRAWN.map((d) => {
      const out = forward(strokesToGrid(d)!).at(-1)!;
      return out.indexOf(Math.max(...out));
    });
    const correct = guesses.filter((g, i) => g === i).length;
    expect(correct, `tebakan: ${guesses}`).toBeGreaterThanOrEqual(9);
  });
});
