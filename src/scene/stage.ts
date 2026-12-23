import { PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Points } from 'three';
import { EDGE_COUNT, LAYERS, contributions } from '../model/network';
import type { Store } from '../state/store';
import { createDust, createEdges, createFlow } from './edges';
import { shotAt } from './journey';
import { NODES } from './layout';
import { Nodes } from './nodes';
import { Propagation } from './propagation';
import { createUniforms } from './uniforms';

const FOV = 42;
const PICK_RADIUS = 22;
const THEME_RATE = 6;
/** Di atas ambang ini (detik per frame) kualitas diturunkan. */
const SLOW_FRAME = 1 / 28;

export class Stage {
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 120);
  private shared = createUniforms();
  private nodes: Nodes;
  private dust: Points;
  private propagation = new Propagation();
  private signals = new Float32Array(EDGE_COUNT);
  private progress = 0;
  private dark = { now: 0, goal: 0 };
  private pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
  private clock = 0;
  private last = 0;
  private dirty = true;
  /** Hasil baru belum dikirim ke GPU, termasuk perubahan neuron mati. */
  private stale = true;
  // Tepi dihaluskan dengan resolusi lebih tinggi. MSAA jauh lebih mahal untuk ribuan garis tipis.
  private pixelRatio = Math.min(Math.max(devicePixelRatio, 1.5), 2);
  private frame = { total: 0, count: 0 };
  private size = { w: 1, h: 1 };

  /** Mengembalikan null bila WebGL tidak tersedia. */
  static create(canvas: HTMLCanvasElement, store: Store): Stage | null {
    try {
      return new Stage(canvas, store, new WebGLRenderer({ canvas, alpha: true, antialias: false }));
    } catch {
      return null;
    }
  }

  private constructor(
    private canvas: HTMLCanvasElement,
    private store: Store,
    private renderer: WebGLRenderer,
  ) {
    const { uniforms } = this.shared;
    const compact = matchMedia('(max-width: 767px)').matches;
    this.nodes = new Nodes(uniforms);
    this.dust = createDust(uniforms, compact ? 900 : 2600);
    this.scene.add(this.nodes.group, createEdges(uniforms), createFlow(uniforms, compact ? 1 : 2), this.dust);

    store.subscribe(['result'], () => {
      this.propagation.push(store.activations, this.clock);
      this.stale = true;
    });
    store.subscribe(['focus', 'paused'], () => {
      uniforms.uFocus.value = store.focus ?? -1;
      this.dirty = true;
    });

    this.resize();
    addEventListener('resize', () => this.resize());
    const run = () => {
      this.last = 0;
      renderer.setAnimationLoop(document.hidden ? null : (ms) => this.tick(ms / 1000));
    };
    document.addEventListener('visibilitychange', run);
    canvas.addEventListener('webglcontextrestored', () => (this.dirty = true));
    run();
  }

  setJourney(progress: number): void {
    this.progress = progress;
    this.dirty = true;
  }

  setTheme(dark: boolean): void {
    this.dark.goal = dark ? 1 : 0;
    this.dirty = true;
  }

  /** Koordinat layar dalam piksel CSS. */
  setPointer(x: number, y: number): void {
    this.pointer.x = (x / this.size.w) * 2 - 1;
    this.pointer.y = 1 - (y / this.size.h) * 2;
    if (!this.store.paused) this.shared.uniforms.uPointer.value.set(this.pointer.x, this.pointer.y);
  }

  /** Node terdekat dari titik layar, atau null. */
  pick(x: number, y: number): number | null {
    if (Number(this.canvas.style.opacity || 1) < 0.5) return null;
    const v = new Vector3();
    let best: number | null = null;
    let bestScore = 1;
    NODES.forEach((node, id) => {
      v.set(...node.position).applyMatrix4(this.camera.matrixWorldInverse);
      const depth = -v.z;
      if (depth < 3) return;
      const reach = Math.max(PICK_RADIUS, (node.radius * this.shared.uniforms.uScale.value) / this.pixelRatio / depth);
      v.applyMatrix4(this.camera.projectionMatrix);
      const distance = Math.hypot(((v.x + 1) / 2) * this.size.w - x, ((1 - v.y) / 2) * this.size.h - y);
      const score = distance / reach;
      if (score < bestScore) [best, bestScore] = [id, score];
    });
    return best;
  }

  private resize(): void {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.size = { w, h };
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const pixelsPerUnit = h / (2 * Math.tan((FOV * Math.PI) / 360));
    const { uniforms } = this.shared;
    uniforms.uScale.value = pixelsPerUnit * this.pixelRatio;
    uniforms.uPixel.value = 1 / pixelsPerUnit;
    uniforms.uAspect.value = w / h;
    this.dirty = true;
  }

  private tick(now: number): void {
    const dt = this.last ? Math.min(now - this.last, 0.1) : 1 / 60;
    this.last = now;
    this.clock += dt;
    const still = this.store.paused;

    if (this.propagation.step(this.clock, dt, still) || this.stale) this.uploadSignals();
    if (this.dark.now !== this.dark.goal) this.easeTheme(dt, still);
    // Saat dijeda, hanya gambar ulang bila ada yang berubah.
    if (still && !this.dirty) return;

    const shot = shotAt(this.progress);
    this.canvas.style.opacity = shot.opacity.toFixed(3);
    this.dirty = false;
    if (shot.opacity < 0.01) return;

    if (!still) {
      this.shared.uniforms.uTime.value += dt;
      const ease = 1 - Math.exp(-3 * dt);
      this.pointer.easedX += (this.pointer.x - this.pointer.easedX) * ease;
      this.pointer.easedY += (this.pointer.y - this.pointer.easedY) * ease;
      this.watchSpeed(dt);
    }
    this.placeCamera(shot);
    this.renderer.render(this.scene, this.camera);
  }

  private placeCamera({ position, target, shift, tall }: ReturnType<typeof shotAt>): void {
    const { w, h } = this.size;
    const portrait = w / h < 1;
    // Layar tegak lebih sempit, jadi kamera mundur supaya jaringan tetap utuh.
    const distance = portrait ? tall : Math.max(1, 1.55 / (w / h));
    const [tx, ty, tz] = target;
    this.camera.position.set(
      tx + (position[0] - tx) * distance + this.pointer.easedX * 0.7,
      ty + (position[1] - ty) * distance + this.pointer.easedY * 0.5,
      tz + (position[2] - tz) * distance,
    );
    this.camera.lookAt(tx, ty, tz);
    this.shared.uniforms.uReach.value = this.camera.position.distanceTo(new Vector3(tx, ty, tz));
    if (portrait) this.camera.setViewOffset(w, h, 0, h * 0.24 * Math.min(shift, 1), w, h);
    else this.camera.setViewOffset(w, h, -w * 0.2 * shift, 0, w, h);
    this.camera.updateMatrixWorld();
  }

  private uploadSignals(): void {
    const { shown } = this.propagation;
    // Tiap lapisan dinormalkan sendiri supaya sinyal lapisan awal tetap terlihat.
    const peaks = shown.map((layer, l) => (l === 0 || l === LAYERS.length - 1 ? 1 : Math.max(1e-3, ...layer)));
    contributions(shown, this.signals);
    let start = 0;
    for (let l = 0; l < LAYERS.length - 1; l++) {
      const end = start + LAYERS[l] * LAYERS[l + 1];
      let peak = 1e-3;
      for (let e = start; e < end; e++) peak = Math.max(peak, Math.abs(this.signals[e]));
      // Skala mengecil saat lapisan hampir padam, supaya sinyal lemah tidak tampak penuh.
      const scale = Math.min(1, peak / 0.4) / peak;
      for (let e = start; e < end; e++) this.shared.signals[e] = this.signals[e] * scale;
      start = end;
    }
    this.stale = false;
    this.shared.texture.needsUpdate = true;
    this.nodes.update(shown, peaks.map((p) => Math.max(p, 0.4)), this.store.disabled);
    this.dirty = true;
  }

  private easeTheme(dt: number, instant: boolean): void {
    const { dark } = this;
    dark.now += (dark.goal - dark.now) * (instant ? 1 : 1 - Math.exp(-THEME_RATE * dt));
    if (Math.abs(dark.goal - dark.now) < 0.002) dark.now = dark.goal;
    this.shared.setDark(dark.now);
    this.dirty = true;
  }

  /** Turunkan resolusi lalu partikel bila perangkat tidak sanggup. */
  private watchSpeed(dt: number): void {
    this.frame.total += dt;
    if (++this.frame.count < 90) return;
    const average = this.frame.total / this.frame.count;
    this.frame = { total: 0, count: 0 };
    if (average < SLOW_FRAME) return;
    if (this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.5);
      this.resize();
    } else {
      this.dust.visible = false;
    }
  }
}

