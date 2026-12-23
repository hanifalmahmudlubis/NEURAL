import '@fontsource-variable/mona-sans/wdth.css';
import './styles.css';
import { Stage } from './scene/stage';
import { Store } from './state/store';
import { initAbilities } from './ui/abilities';
import { initInspector } from './ui/inspector';
import { initPad } from './ui/pad';
import { initReadouts } from './ui/readouts';
import { initScroll } from './ui/scroll';

const store = new Store();
const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
const stage = Stage.create(canvas, store);
if (!stage) {
  canvas.hidden = true;
  document.querySelector<HTMLElement>('#no-webgl')!.hidden = false;
}

initPause();
initReadouts(store);
initAbilities(store);
initInspector(store, stage);
initScroll(store, stage);
initPad(store);

function initPause(): void {
  const button = document.querySelector<HTMLButtonElement>('#pause')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const render = () => {
    button.querySelector('span')!.textContent = store.paused ? 'Jalankan gerakan' : 'Jeda gerakan';
    document.documentElement.classList.toggle('still', store.paused);
  };
  button.addEventListener('click', () => store.setPaused(!store.paused));
  reduced.addEventListener('change', () => store.setPaused(reduced.matches));
  store.subscribe(['paused'], render);
  store.setPaused(reduced.matches);
  render();
}
