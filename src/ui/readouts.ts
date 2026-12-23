import { LAYERS } from '../model/network';
import type { Store } from '../state/store';
import { EMPTY, LAST, verdict } from './format';
import { digitRow } from './visuals';

const active = (layer: Float32Array) => layer.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);

/** Teks dan angka yang mengikuti gambar pengguna. */
export function initReadouts(store: Store): void {
  const rows = [...document.querySelectorAll<HTMLElement>('[data-digits]')].map(digitRow);
  const verdicts = document.querySelectorAll<HTMLElement>('[data-verdict]');
  const live = (name: string) => document.querySelector<HTMLElement>(`[data-live="${name}"]`)!;
  const announce = document.querySelector<HTMLElement>('#announce')!;
  let timer = 0;

  const render = () => {
    const a = store.activations;
    rows.forEach((row) => row(a && a[LAST]));
    verdicts.forEach((el) => (el.textContent = verdict(store.prediction)));
    live('input').textContent = a ? `Gambarmu mengisi ${active(a[0])} dari ${LAYERS[0]} kotak.` : EMPTY;
    live('first').textContent = a ? `${active(a[1])} dari ${LAYERS[1]} neuron menyala untuk gambarmu.` : EMPTY;
    live('second').textContent = a ? `${active(a[2])} dari ${LAYERS[2]} neuron meneruskan sinyal ke jawaban.` : EMPTY;

    // Pembaca layar cukup mendengar hasil akhirnya, bukan tiap goresan.
    clearTimeout(timer);
    timer = window.setTimeout(() => (announce.textContent = verdict(store.prediction)), 900);
  };
  store.subscribe(['result'], render);
  render();
}
