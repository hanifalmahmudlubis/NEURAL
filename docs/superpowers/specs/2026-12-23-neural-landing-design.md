# Desain: landing page NEURAL

Status: disetujui 23 Desember 2026

## Tujuan

Landing page untuk perusahaan AI. Pengunjung harus langsung paham apa yang membedakan perusahaan ini: modelnya bisa diperiksa. Karena itu jaringan neural di halaman ini bukan hiasan. Pengunjung menggambar angka, model kecil di browser menebaknya, dan jaringan 3D menampilkan aktivasi yang sebenarnya.

NEURAL adalah perusahaan fiktif. Teks dan alamat kontak perlu diganti sebelum dipakai perusahaan sungguhan.

## Permintaan dan wujudnya

| Permintaan | Wujud |
|---|---|
| Neural network 3D | Empat lapisan 64, 32, 16, 10 dengan 2.720 koneksi dari bobot hasil training |
| Node interaktif | Arahkan, ketuk, atau pakai tombol untuk melihat aktivasi, pola bobot, dan mematikan neuron |
| Animated data flow | Pulsa dan partikel bergerak di koneksi, kekuatannya mengikuti kontribusi asli |
| Particles dan shader | GLSL custom untuk node, koneksi, partikel aliran, dan partikel sekitar |
| Scroll-based visualization | Kamera masuk lapis demi lapis, dari gambar sampai keputusan |

## Batasan

- Tidak ada backend. Inferensi dan gambar pengguna tetap di browser.
- Tidak ada statistik, pelanggan, atau testimoni karangan. Semua angka berasal dari model.
- Isi tetap terbaca tanpa WebGL, dan animasi berhenti pada `prefers-reduced-motion`.
- Bahasa Indonesia.

## Di luar cakupan

Formulir kontak dengan server, CMS, multi-bahasa, analitik, dan deployment.

## Kegagalan yang harus dihindari

- Animasi yang tidak mewakili perhitungan model.
- Scroll yang dibajak atau halaman yang berat di ponsel.
- Tampilan AI generik: ungu-pink, latar hampir hitam, kartu seragam.

## Pendekatan

1. **Jaringan sungguhan (dipilih).** Visual membawa bukti dari pesan produk. Biayanya: perlu training dan pencocokan gambar pengguna dengan format data latih.
2. Jaringan sinematik. Lebih cepat dibuat, tetapi hanya hiasan dan mirip situs AI lain.
3. React Three Fiber atau Next.js. Tidak dipilih karena halaman tunggal ini tidak butuh framework, dan ukuran bundel bertambah.

## Keputusan pengguna

- Konsep jaringan sungguhan.
- Visual terang, menggelap di dalam jaringan, lalu terang kembali.
- Repo publik bernama `NEURAL`.

## Keputusan pembangun

- Vite, TypeScript, Three.js, GSAP ScrollTrigger, Vitest.
- Data latih memakai set digit 8x8 bawaan scikit-learn, sehingga lapisan input cukup 64 node dan bisa digambar semua.
- Warna mengikuti konvensi bobot: oranye positif, biru negatif.
- Hal rinci ada di [ARCHITECTURE](../../ARCHITECTURE.md), [CONTENT](../../CONTENT.md), [MODEL](../../MODEL.md), dan [design system](../../../design-system/neural/MASTER.md).
