# NEURAL

Landing page untuk perusahaan AI dengan jaringan neural 3D yang benar-benar bekerja. Gambar sebuah angka, lalu lihat setiap neuron yang ikut memutuskan.

![Tampilan awal NEURAL](docs/images/hero.jpg)

![Di dalam lapisan pertama](docs/images/lapisan-1.jpg)

## Isi

- **Jaringan 3D** dengan 122 node dan 2.720 koneksi dari model hasil training, bukan animasi acak.
- **Node interaktif.** Pilih neuron untuk melihat polanya, lalu matikan dan lihat tebakan berubah.
- **Aliran data.** Pulsa dan partikel mengikuti kontribusi asli tiap koneksi: oranye mendukung, biru menolak.
- **Shader GLSL custom** untuk node, koneksi, cahaya, dan partikel.
- **Perjalanan scroll** dari gambar, masuk ke tiap lapisan, sampai keputusan.

Bisa dipakai dengan keyboard dan sentuhan, mengikuti `prefers-reduced-motion`, dan tetap berfungsi tanpa WebGL.

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev
```

| Perintah | Kegunaan |
|---|---|
| `npm test` | Menjalankan tes |
| `npm run build` | Memeriksa tipe dan membuat `dist/` |
| `npm run preview` | Melihat hasil build |

Untuk melatih ulang model, lihat [kartu model](docs/MODEL.md).

## Dokumen

- [Desain](docs/superpowers/specs/2026-12-23-neural-landing-design.md) dan [rencana pengerjaan](docs/superpowers/plans/2026-12-23-neural-landing.md)
- [Kebutuhan produk](docs/PRD.md)
- [Arsitektur](docs/ARCHITECTURE.md)
- [Design system](design-system/neural/MASTER.md)
- [Isi halaman](docs/CONTENT.md)
- [Kartu model](docs/MODEL.md)

## Sebelum dipakai sungguhan

NEURAL adalah perusahaan fiktif. Ganti nama, teks, dan alamat `halo@neural.example` di `index.html`.

## Kredit

Data latih: [Optical Recognition of Handwritten Digits](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits), E. Alpaydin dan C. Kaynak, UCI, CC BY 4.0. Font: [Mona Sans](https://github.com/github/mona-sans), SIL OFL 1.1.
