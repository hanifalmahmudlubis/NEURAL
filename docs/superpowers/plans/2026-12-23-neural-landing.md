# NEURAL Landing Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Landing page satu halaman dengan jaringan neural 3D yang menampilkan aktivasi model sungguhan.

**Architecture:** Model dilatih di Python dan diekspor ke JSON. Browser menjalankan inferensi dengan TypeScript murni. Store kecil membagikan hasilnya ke UI dan scene Three.js.

**Tech Stack:** Vite, TypeScript, Three.js, GSAP ScrollTrigger, Vitest, scikit-learn.

**Spec:** [desain](../specs/2026-12-23-neural-landing-design.md)

## Global Constraints

- Lapisan 64, 32, 16, 10; ReLU; softmax; nilai input dibagi 16.
- Oranye `#FF7A1F` positif, biru `#2E6BE6` negatif.
- Teks mengikuti [CONTENT](../../CONTENT.md); tidak ada angka karangan.
- `graphify-out/` tidak pernah di-commit.
- Pesan commit berupa kalimat biasa berbahasa Indonesia.

## Review Focus

- Kanvas kosong atau hanya satu ketukan: tidak ada tebakan palsu dan tidak ada NaN.
- Angka digambar kecil di pojok: tetap dikenali karena dinormalkan.
- Angka 1 yang sangat tipis: rasio tetap, tidak melebar memenuhi grid.
- Semua neuron satu lapisan dimatikan: softmax tetap valid.
- Menggambar terus-menerus: sinyal tetap merambat, tidak tertahan.

### Task 1: Model dan inferensi

**Files:** `training/train.py`, `training/requirements.txt`, `src/model/weights.json`, `src/model/network.ts`, `tests/network.test.ts`

**Produces:**
- `forward(input: ArrayLike<number>, disabled?: ReadonlySet<string>): Activations`, `Activations = Float32Array[]` berisi empat lapisan, lapisan terakhir probabilitas
- `contributions(a: Activations, out: Float32Array): void`, urutan koneksi per lapisan, asal, tujuan
- `attribute(input, target: number, disabled?): Float32Array` berisi 64 nilai
- `neuronKey(layer: number, index: number): string`

- [x] Latih model dan simpan akurasi, contoh, serta vektor paritas
- [x] Uji: hasil TypeScript sama dengan Python dengan selisih di bawah 0,01
- [x] Uji: neuron mati bernilai 0; semua neuron mati tetap menghasilkan jumlah probabilitas 1
- [x] Uji: jumlah atribusi ditambah bias mendekati logit
- [x] Commit

### Task 2: Goresan ke grid

**Files:** `src/model/rasterize.ts`, `tests/rasterize.test.ts`

**Produces:** `strokesToGrid(strokes: Point[][]): Float32Array | null`, 64 nilai 0 sampai 16

- [x] Uji: kosong menghasilkan `null`; satu titik tidak menghasilkan NaN
- [x] Uji: hasil sama walau gambar digeser atau dikecilkan
- [x] Uji: garis tegak hanya mengisi kolom tengah
- [x] Uji: minimal 9 dari 10 angka dari goresan buatan dikenali
- [x] Commit

### Task 3: State, tata letak, dan perambatan

**Files:** `src/state/store.ts`, `src/scene/layout.ts`, `src/scene/propagation.ts`, `tests/scene.test.ts`

**Produces:**
- `Store` dengan `setPixels`, `toggleNeuron`, `setFocus`, `setPaused`, `subscribe`
- `NODES: NodeInfo[]` (122), `EDGES` (2.720), `nodeId(layer, index)`
- `Propagation.push(a, now)`, `Propagation.step(now, dt): boolean`

- [x] Uji: 122 node, 2.720 koneksi, posisi unik
- [x] Uji: lapisan terakhir baru berubah setelah jeda, termasuk saat `push` dipanggil terus
- [x] Commit

### Task 4: Scene 3D

**Files:** `src/scene/{stage,nodes,edges,particles,journey}.ts`, `src/scene/shaders.ts`

**Consumes:** Task 1 sampai 3. **Produces:** `Stage.create(canvas, store): Stage | null`, `stage.setJourney(progress)`, `stage.setTheme(dark)`

- [x] Node, koneksi, partikel aliran, partikel sekitar, dan label angka
- [x] Pemilihan node di ruang layar
- [x] Build lolos, konsol tanpa error shader
- [x] Commit

### Task 5: Halaman dan interaksi

**Files:** `index.html`, `src/main.ts`, `src/ui/*.ts`, `src/styles.css`

- [x] Kanvas gambar, contoh, prediksi, pemeriksa, bab, kemampuan, jeda
- [x] Periksa di browser: 375, 768, 1024, 1440 px; keyboard; reduced motion; tanpa WebGL
- [x] Commit

### Task 6: Publikasi

- [x] `npm test` dan `npm run build` lolos
- [x] README dengan tangkapan layar
- [x] Repo publik `NEURAL`, push `main`
- [x] Graphify lokal, pastikan tidak ikut ter-commit
