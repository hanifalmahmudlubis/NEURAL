import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SHOTS, isDeep, progressAt, type Span } from '../scene/journey';
import type { Stage } from '../scene/stage';
import type { Store } from '../state/store';

gsap.registerPlugin(ScrollTrigger);

const LAST_NETWORK_SHOT = 4.5;
const CLOSING_SHOT = 5.5;

/** Menghubungkan posisi scroll dengan kamera dan tema. Scroll halaman tetap bawaan browser. */
export function initScroll(store: Store, stage: Stage | null): void {
  const sections = [...document.querySelectorAll<HTMLElement>('[data-shot]')];
  if (sections.length !== SHOTS.length) throw new Error('Jumlah bagian dan posisi kamera harus sama');
  const dock = document.querySelector<HTMLElement>('.dock')!;
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
  const state = { p: 0 };
  let spans: Span[] = [];

  const measure = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    spans = sections.map((section, i) => {
      const box = section.getBoundingClientRect();
      const top = box.top + scrollY;
      // Bagian pendek berhenti di tengah layar, bagian panjang selama ia memenuhi layar.
      const slack = Math.max(0, box.height - innerHeight) / 2;
      const center = top + (box.height - innerHeight) / 2;
      return { enter: i === 0 ? 0 : Math.min(max, center - slack), leave: Math.min(max, center + slack) };
    });
  };

  const apply = () => {
    const deep = isDeep(state.p);
    document.documentElement.dataset.depth = deep ? 'deep' : 'surface';
    themeColor.content = deep ? '#0a3354' : '#dce6ee';
    dock.classList.toggle('away', state.p > LAST_NETWORK_SHOT);
    dock.classList.toggle('idle', state.p > LAST_NETWORK_SHOT && state.p < CLOSING_SHOT);
    stage?.setJourney(state.p);
    stage?.setTheme(deep);
  };

  const follow = () => {
    const p = progressAt(scrollY, spans);
    if (store.paused) {
      // Tanpa gerakan: kamera berpindah langsung antar bagian.
      gsap.killTweensOf(state);
      state.p = Math.round(p);
      apply();
    } else {
      gsap.to(state, { p, duration: 0.7, ease: 'power2.out', overwrite: true, onUpdate: apply });
    }
  };

  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: follow });
  // Tinggi halaman berubah saat font termuat, jendela diubah, atau teks hasil berganti baris.
  new ResizeObserver(() => {
    ScrollTrigger.refresh();
    measure();
    follow();
  }).observe(document.querySelector('main')!);
  store.subscribe(['paused'], follow);
  measure();
  state.p = progressAt(scrollY, spans);
  apply();
}
