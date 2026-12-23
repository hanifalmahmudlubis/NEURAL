import { LAYERS, edgeWeight, neuronKey } from '../model/network';
import { NODES, nodeId } from '../scene/layout';
import type { Stage } from '../scene/stage';
import type { Store } from '../state/store';
import { LAST, nodeName, nodeValue } from './format';
import { drawHeatmap } from './visuals';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const UI = 'a, button, select, label, .pad, .inspector, .heatmap';

/** Panel pemeriksa neuron, sorotan pointer, dan tooltip. */
export function initInspector(store: Store, stage: Stage | null): void {
  const panel = $('inspector');
  const tooltip = $('tooltip');
  const map = $<HTMLCanvasElement>('node-map');
  const layerSelect = $<HTMLSelectElement>('node-layer');
  const toggle = $<HTMLButtonElement>('node-toggle');
  const opener = $<HTMLButtonElement>('inspect');
  let pinned = nodeId(1, 0);
  let open = false;

  const valueOf = (id: number) => {
    const { layer, index } = NODES[id];
    return store.activations?.[layer][index] ?? 0;
  };

  /** Tiga neuron sebelumnya yang paling mendorong node ini. */
  const supporters = (layer: number, index: number): string => {
    const previous = store.activations?.[layer - 1];
    if (!previous) return '';
    const names = Array.from(previous, (v, i) => ({ i, push: v * edgeWeight(layer - 1, i, index) }))
      .filter((s) => s.push > 0)
      .sort((a, b) => b.push - a.push)
      .slice(0, 3)
      .map((s) => s.i + 1);
    if (!names.length) return `Tidak ada pendukung di lapisan ${layer - 1}.`;
    return `Pendukung terkuat di lapisan ${layer - 1}: neuron ${names.join(', ')}.`;
  };

  const render = () => {
    if (!open) return;
    const node = NODES[pinned];
    const { layer, index } = node;
    const off = store.disabled.has(neuronKey(layer, index));
    $('node-name').textContent = nodeName(node);
    layerSelect.value = String(layer);

    map.hidden = layer !== 1;
    if (layer === 1) drawHeatmap(map, Array.from({ length: 64 }, (_, i) => edgeWeight(0, i, index)));

    const detail =
      layer === 0 ? 'Nilai ini dikirim ke semua neuron di lapisan 1.'
      : layer === 1 ? 'Menyala saat tinta ada di kotak oranye dan kosong di kotak biru.'
      : supporters(layer, index);
    const lines = [off ? 'Dimatikan' : nodeValue(node, valueOf(pinned)), detail].map((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      return p;
    });
    $('node-info').replaceChildren(...lines);

    toggle.hidden = layer === 0 || layer === LAST;
    toggle.textContent = off ? 'Nyalakan lagi' : 'Matikan neuron';
  };

  const setOpen = (value: boolean) => {
    open = value;
    panel.hidden = !value;
    opener.setAttribute('aria-expanded', String(value));
    store.setFocus(value ? pinned : null);
    render();
  };

  const select = (id: number) => {
    pinned = id;
    if (open) {
      store.setFocus(id);
      render();
    } else {
      setOpen(true);
    }
  };

  const step = (delta: number) => {
    const { layer, index } = NODES[pinned];
    select(nodeId(layer, (index + delta + LAYERS[layer]) % LAYERS[layer]));
  };

  opener.addEventListener('click', () => setOpen(!open));
  $('inspector-close').addEventListener('click', () => {
    setOpen(false);
    opener.focus();
  });
  $('node-prev').addEventListener('click', () => step(-1));
  $('node-next').addEventListener('click', () => step(1));
  layerSelect.addEventListener('change', () => select(nodeId(Number(layerSelect.value), 0)));
  toggle.addEventListener('click', () => store.toggleNeuron(NODES[pinned].layer, NODES[pinned].index));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) {
      setOpen(false);
      opener.focus();
    }
  });
  store.subscribe(['result'], render);

  if (!stage) return;
  const isUi = (e: Event) => e.target instanceof Element && e.target.closest(UI) !== null;
  const hover = (id: number | null, x = 0, y = 0) => {
    store.setFocus(id ?? (open ? pinned : null));
    document.body.classList.toggle('over-node', id !== null);
    tooltip.hidden = id === null;
    if (id === null) return;
    tooltip.textContent = `${nodeName(NODES[id])}. ${nodeValue(NODES[id], valueOf(id))}`;
    tooltip.style.translate = `${Math.min(x + 16, innerWidth - tooltip.offsetWidth - 12)}px ${Math.max(12, y - 44)}px`;
  };

  addEventListener('pointermove', (e) => {
    stage.setPointer(e.clientX, e.clientY);
    if (e.pointerType === 'touch') return;
    hover(isUi(e) ? null : stage.pick(e.clientX, e.clientY), e.clientX, e.clientY);
  }, { passive: true });
  addEventListener('scroll', () => hover(null), { passive: true });
  addEventListener('click', (e) => {
    // Jangan ganggu pengguna yang sedang memilih teks.
    if (isUi(e) || getSelection()?.toString()) return;
    const id = stage.pick(e.clientX, e.clientY);
    if (id !== null) select(id);
  });
}
