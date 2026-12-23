const POSITIVE = [255, 122, 31];
const NEGATIVE = [46, 107, 230];
const NEUTRAL = [226, 234, 241];

/** Peta 8x8 divergen: oranye positif, biru negatif, abu di tengah. */
export function drawHeatmap(canvas: HTMLCanvasElement, values: ArrayLike<number>, highlight = -1): void {
  const ctx = canvas.getContext('2d')!;
  const cell = canvas.width / 8;
  const peak = Math.max(1e-6, ...Array.from(values, Math.abs));
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 64; i++) {
    const strength = Math.abs(values[i]) / peak;
    const hue = values[i] >= 0 ? POSITIVE : NEGATIVE;
    ctx.fillStyle = `rgb(${NEUTRAL.map((n, c) => Math.round(n + (hue[c] - n) * strength)).join(' ')})`;
    const [x, y] = [(i % 8) * cell, Math.floor(i / 8) * cell];
    ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    if (i === highlight) {
      ctx.strokeStyle = '#0b2136';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
    }
  }
}

/** Sepuluh angka yang lebar dan tebalnya mengikuti keyakinan. */
export function digitRow(root: HTMLElement): (probs: ArrayLike<number> | null) => void {
  const spans = Array.from({ length: 10 }, (_, d) => {
    const span = document.createElement('span');
    span.textContent = String(d);
    return span;
  });
  root.replaceChildren(...spans);
  return (probs) => spans.forEach((s, d) => s.style.setProperty('--p', String(probs ? probs[d].toFixed(3) : 0)));
}
