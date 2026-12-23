import { LAYERS } from '../model/network';
import type { NodeInfo } from '../scene/layout';
import type { Prediction } from '../state/store';

const percentFormat = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2, minimumFractionDigits: 2 });

export const decimal = (v: number) => decimalFormat.format(v);

/** Persen bulat, tanpa menyebut 100% untuk nilai yang belum penuh. */
export function percent(v: number): string {
  if (v > 0.99 && v < 1) return 'lebih dari 99%';
  if (v > 0 && v < 0.01) return 'kurang dari 1%';
  return percentFormat.format(v);
}

export const EMPTY = 'Belum ada gambar. Gambar angka atau pilih contoh.';

export const verdict = (p: Prediction | null) =>
  p ? `Jaringan menebak ${p.digit}, ${percent(p.confidence)} yakin.` : EMPTY;

export const LAST = LAYERS.length - 1;

export function nodeName({ layer, index }: NodeInfo): string {
  if (layer === 0) return `Piksel baris ${Math.floor(index / 8) + 1}, kolom ${(index % 8) + 1}`;
  if (layer === LAST) return `Jawaban ${index}`;
  return `Neuron ${index + 1}, lapisan ${layer}`;
}

export function nodeValue({ layer }: NodeInfo, value: number): string {
  if (layer === 0) return `Tinta ${Math.round(value * 16)} dari 16`;
  if (layer === LAST) return `Keyakinan ${percent(value)}`;
  return value > 0 ? `Aktivasi ${decimal(value)}` : 'Tidak menyala';
}
