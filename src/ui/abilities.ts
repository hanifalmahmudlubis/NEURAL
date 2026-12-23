import { LAYERS, METRICS, attribute, forward, neuronKey } from '../model/network';
import { NODES, nodeId } from '../scene/layout';
import { top, type Store } from '../state/store';
import { EMPTY, LAST, decimal, nodeName, percent, verdict } from './format';
import { digitRow, drawHeatmap } from './visuals';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function initAbilities(store: Store): void {
  initAttribution(store);
  initAblation(store);
  renderWaffles();
}

function initAttribution(store: Store): void {
  const canvas = $<HTMLCanvasElement>('attribution');
  const readout = $('attribution-readout');
  let values: Float32Array = new Float32Array(64);

  const show = (cell: number) => {
    drawHeatmap(canvas, values, cell);
    if (cell < 0) {
      readout.textContent = '';
      return;
    }
    const v = values[cell];
    const effect = v === 0 ? 'tidak berpengaruh' : `${v > 0 ? 'mendukung' : 'melawan'} ${decimal(Math.abs(v))}`;
    readout.textContent = `Baris ${Math.floor(cell / 8) + 1}, kolom ${(cell % 8) + 1}: ${effect}`;
  };

  const render = () => {
    const { pixels, prediction } = store;
    values = pixels && prediction ? attribute(pixels, prediction.digit, store.disabled) : new Float32Array(64);
    const count = (test: (v: number) => boolean) => values.reduce((n, v) => n + (test(v) ? 1 : 0), 0);
    $('attribution-note').textContent = prediction
      ? `Untuk jawaban ${prediction.digit}, ${count((v) => v > 0)} kotak mendukung dan ${count((v) => v < 0)} kotak melawan.`
      : EMPTY;
    show(-1);
  };

  canvas.addEventListener('pointermove', (e) => {
    const box = canvas.getBoundingClientRect();
    const axis = (v: number, size: number) => Math.min(7, Math.max(0, Math.floor((v / size) * 8)));
    show(axis(e.clientY - box.top, box.height) * 8 + axis(e.clientX - box.left, box.width));
  });
  canvas.addEventListener('pointerleave', () => show(-1));
  store.subscribe(['result'], render);
  render();
}

/** Neuron hidden yang paling menurunkan keyakinan bila dimatikan. */
function mostImportant(pixels: Float32Array, digit: number) {
  let best = { layer: 1, index: 0, confidence: Infinity };
  for (let layer = 1; layer < LAST; layer++) {
    for (let index = 0; index < LAYERS[layer]; index++) {
      const confidence = forward(pixels, new Set([neuronKey(layer, index)]))[LAST][digit];
      if (confidence < best.confidence) best = { layer, index, confidence };
    }
  }
  return best;
}

function initAblation(store: Store): void {
  const button = $<HTMLButtonElement>('ablate');
  const intact = digitRow($('intact'));
  const ablated = digitRow($('ablated'));

  const render = () => {
    const { pixels, activations } = store;
    button.disabled = !pixels;
    const whole = pixels && forward(pixels)[LAST];
    intact(whole);
    $('intact-text').textContent = verdict(whole && top(whole));

    const count = store.disabled.size;
    button.textContent = count ? 'Nyalakan semua lagi' : 'Matikan neuron terpenting';
    ablated(count && activations ? activations[LAST] : null);
    const [layer, index] = [...store.disabled][0]?.split(':').map(Number) ?? [];
    $('ablated-label').textContent =
      count === 0 ? 'Setelah dimatikan' : count === 1 ? `Tanpa ${nodeName(NODES[nodeId(layer, index)]).toLowerCase()}` : `Tanpa ${count} neuron`;
    $('ablated-text').textContent = count ? verdict(store.prediction) : 'Belum ada neuron yang dimatikan.';
  };

  button.addEventListener('click', () => {
    if (store.disabled.size) return store.restoreAll();
    if (!store.pixels || !store.prediction) return;
    const { layer, index } = mostImportant(store.pixels, store.prediction.digit);
    store.toggleNeuron(layer, index);
  });
  store.subscribe(['result'], render);
  render();
}

/** Satu kotak untuk satu gambar uji; kotak gelap berarti salah tebak. */
function renderWaffles(): void {
  const wrong = METRICS.perClass.map((c) => c.total - c.correct);
  const worst = wrong.indexOf(Math.max(...wrong));
  $('weak-text').textContent =
    `Akurasi model di halaman ini ${percent(METRICS.accuracy)} pada ${METRICS.testCount} gambar uji. ` +
    `Rata-rata itu menyembunyikan satu hal: ${wrong[worst]} dari ${wrong.reduce((a, b) => a + b)} kesalahannya terjadi pada angka ${worst}. ` +
    'Satu kotak adalah satu gambar uji, dan kotak gelap berarti salah tebak.';

  $('waffles').replaceChildren(
    ...METRICS.perClass.map(({ total }, digit) => {
      const figure = document.createElement('figure');
      const grid = document.createElement('div');
      grid.className = 'waffle';
      grid.append(
        ...Array.from({ length: total }, (_, i) => {
          const cell = document.createElement('i');
          if (i < wrong[digit]) cell.className = 'wrong';
          return cell;
        }),
      );
      const caption = document.createElement('figcaption');
      const name = document.createElement('b');
      name.textContent = String(digit);
      caption.append(name, `${wrong[digit]} salah`);
      figure.append(grid, caption);
      return figure;
    }),
  );
}
