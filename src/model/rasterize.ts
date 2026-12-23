/** Titik goresan dalam koordinat kanvas 0 sampai 1. */
export type Point = [x: number, y: number];

const SIZE = 32;
const BLOCK = 4;
const GRID = SIZE / BLOCK;
const STROKE = 4.4;
/** Angka di data latih memenuhi tinggi bitmap tetapi menyisakan tepi kiri dan kanan. */
const MAX_WIDTH = 25;
const MIN_EXTENT = 0.05;

function distanceToSegment(px: number, py: number, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy) / len));
  return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
}

/**
 * Ubah goresan menjadi grid 8x8 dengan nilai 0 sampai 16, meniru cara data latih dibuat:
 * normalkan ke bitmap 32x32, lalu hitung titik tinta di tiap blok 4x4.
 * Mengembalikan null bila gambar terlalu kecil untuk ditebak.
 */
export function strokesToGrid(strokes: Point[][]): Float32Array | null {
  const points = strokes.flat();
  if (points.length === 0) return null;

  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = maxX - minX;
  const h = maxY - minY;
  if (Math.max(w, h) < MIN_EXTENT) return null;

  const scale = Math.min((SIZE - STROKE) / Math.max(h, 1e-6), (MAX_WIDTH - STROKE) / Math.max(w, 1e-6));
  const fit = ([x, y]: Point): Point => [
    SIZE / 2 + (x - (minX + maxX) / 2) * scale,
    SIZE / 2 + (y - (minY + maxY) / 2) * scale,
  ];

  const segments: [Point, Point][] = strokes.flatMap((stroke) => {
    const s = stroke.map(fit);
    return s.length === 1 ? [[s[0], s[0]] as [Point, Point]] : s.slice(1).map((p, i) => [s[i], p] as [Point, Point]);
  });

  const grid = new Float32Array(GRID * GRID);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (segments.some(([a, b]) => distanceToSegment(x + 0.5, y + 0.5, a, b) <= STROKE / 2)) {
        grid[((y / BLOCK) | 0) * GRID + ((x / BLOCK) | 0)]++;
      }
    }
  }
  return grid;
}
