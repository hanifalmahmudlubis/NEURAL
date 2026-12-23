import type { Vec3 } from './layout';

/** Posisi kamera untuk tiap bagian halaman, berurutan dari atas ke bawah. */
export interface Shot {
  position: Vec3;
  target: Vec3;
  /** Kekuatan pergeseran jaringan menjauhi teks, 0 sampai 1. */
  shift: number;
  opacity: number;
  /** Pengali jarak kamera di layar tegak supaya objek utama tetap utuh. */
  tall: number;
}

export const SHOTS: Shot[] = [
  { position: [17.5, 5.5, 18], target: [0, -0.3, -12], shift: 1.3, opacity: 1, tall: 1.75 }, // hero
  { position: [5, 1.5, 11.5], target: [0, 0, 0], shift: 1, opacity: 1, tall: 1.5 }, // input
  { position: [10, 3, 0], target: [0, 0, -9.5], shift: 1, opacity: 1, tall: 1.5 }, // lapisan 1
  { position: [9.5, -2.5, -9], target: [0, 0, -18.5], shift: 1, opacity: 1, tall: 1.5 }, // lapisan 2
  { position: [4.5, 1, -14.8], target: [0, 0, -27], shift: 1, opacity: 1, tall: 1.85 }, // output
  { position: [8, 5, -8], target: [0, 0, -27], shift: 1, opacity: 0, tall: 1.5 }, // kemampuan
  { position: [-21, 6, -36], target: [0, 0, -13], shift: 1, opacity: 1, tall: 1.75 }, // penutup
];

/** Bagian yang berada di dalam jaringan dan memakai tema gelap. */
export const isDeep = (progress: number) => progress > 1.5 && progress < 3.5;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Rentang scroll saat sebuah bagian memenuhi layar. Kamera diam di antara `enter` dan `leave`. */
export interface Span {
  enter: number;
  leave: number;
}

/** Ubah posisi scroll menjadi urutan bagian; pecahan berarti sedang berpindah. */
export function progressAt(y: number, spans: Span[]): number {
  for (let i = spans.length - 1; i >= 0; i--) {
    if (y < spans[i].enter) continue;
    const next = spans[i + 1];
    if (!next || y <= spans[i].leave) return i;
    return i + (y - spans[i].leave) / (next.enter - spans[i].leave);
  }
  return 0;
}

export function shotAt(progress: number): Shot {
  const p = Math.min(Math.max(progress, 0), SHOTS.length - 1);
  const i = Math.min(Math.floor(p), SHOTS.length - 2);
  const f = p - i;
  const t = f * f * (3 - 2 * f);
  const [a, b] = [SHOTS[i], SHOTS[i + 1]];
  const lerp = (u: Vec3, v: Vec3) => u.map((n, k) => mix(n, v[k], t)) as Vec3;
  return {
    position: lerp(a.position, b.position),
    target: lerp(a.target, b.target),
    shift: mix(a.shift, b.shift, t),
    tall: mix(a.tall, b.tall, t),
    // Hilang di paruh pertama dan muncul di paruh kedua, supaya tidak menimpa teks.
    opacity: mix(a.opacity, b.opacity, b.opacity < a.opacity ? Math.min(1, f * 2) : Math.max(0, f * 2 - 1)),
  };
}
