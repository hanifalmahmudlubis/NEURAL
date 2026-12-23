import { SAMPLES } from '../model/network';
import { strokesToGrid, type Point } from '../model/rasterize';
import type { Store } from '../state/store';

const FIRST_SAMPLE = 3;
const INK = '#0b2136';

/** Kanvas gambar: goresan pengguna atau contoh dari data uji. */
export function initPad(store: Store): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#pad')!;
  const hint = document.querySelector<HTMLElement>('#pad-hint')!;
  const ctx = canvas.getContext('2d')!;
  const size = canvas.width;
  let strokes: Point[][] = [];
  let sample: number | null = null;
  let pending = 0;

  const paint = () => {
    ctx.clearRect(0, 0, size, size);
    const cell = size / 8;
    if (sample !== null) {
      SAMPLES[sample].forEach((v, i) => {
        ctx.fillStyle = `rgb(11 33 54 / ${v / 16})`;
        ctx.fillRect((i % 8) * cell, Math.floor(i / 8) * cell, cell, cell);
      });
    }
    ctx.strokeStyle = 'rgb(11 33 54 / 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 8; i++) {
      ctx.moveTo(i * cell, 0);
      ctx.lineTo(i * cell, size);
      ctx.moveTo(0, i * cell);
      ctx.lineTo(size, i * cell);
    }
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = size * 0.075;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const stroke of strokes) {
      ctx.beginPath();
      stroke.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * size, y * size));
      if (stroke.length === 1) ctx.lineTo(stroke[0][0] * size, stroke[0][1] * size);
      ctx.stroke();
    }
    hint.hidden = sample !== null || strokes.length > 0;
  };

  const at = (e: PointerEvent): Point => {
    const box = canvas.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height];
  };

  // Satu perhitungan per frame, berapa pun banyaknya event pointer.
  const update = () => {
    pending ||= requestAnimationFrame(() => {
      pending = 0;
      paint();
      store.setPixels(sample === null ? strokesToGrid(strokes) : SAMPLES[sample]);
    });
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (sample !== null) {
      sample = null;
      strokes = [];
    }
    strokes.push([at(e)]);
    update();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;
    const events = e.getCoalescedEvents?.() ?? [];
    strokes[strokes.length - 1].push(...(events.length ? events : [e]).map(at));
    update();
  });

  const showSample = (digit: number) => {
    sample = digit;
    strokes = [];
    update();
  };
  let next = FIRST_SAMPLE;
  document.querySelector('#sample')!.addEventListener('click', () => {
    next = (next + 1) % SAMPLES.length;
    showSample(next);
  });
  document.querySelector('#clear')!.addEventListener('click', () => {
    sample = null;
    strokes = [];
    update();
  });

  paint();
  hint.hidden = true;
  // Beri waktu scene tampil dulu, lalu sinyal pertama merambat.
  setTimeout(() => {
    if (sample === null && strokes.length === 0) showSample(FIRST_SAMPLE);
  }, 500);
}
