# Arsitektur

```
training/train.py ──> src/model/weights.json
                              │
 pad ──> rasterize ──> store ──> network.forward ──> hasil
                         │                             │
                         ├──> UI (prediksi, pemeriksa, kemampuan)
                         └──> Propagation ──> Stage (node, koneksi, partikel)
 scroll ──> Journey ──> kamera dan tema ──────────────┘
```

## Modul

| Berkas | Tanggung jawab |
|---|---|
| `src/model/network.ts` | Forward, ablasi, kontribusi koneksi, atribusi piksel. Murni, tanpa DOM |
| `src/model/rasterize.ts` | Mengubah goresan menjadi grid 8x8 dengan cara yang sama seperti data latih |
| `src/state/store.ts` | Satu sumber state: gambar, hasil, neuron mati, fokus, jeda |
| `src/scene/layout.ts` | Posisi node dan daftar koneksi |
| `src/scene/propagation.ts` | Menunda aktivasi per lapisan supaya sinyal terlihat merambat |
| `src/scene/journey.ts` | Keyframe kamera per bab |
| `src/scene/nodes.ts`, `edges.ts`, `particles.ts` | Objek Three.js dan shader |
| `src/scene/stage.ts` | Renderer, loop, pemilihan node, ukuran |
| `src/ui/*` | Kanvas gambar, prediksi, pemeriksa, kemampuan, scroll |

## Keputusan

- **Kontribusi lewat tekstur.** Nilai 2.720 koneksi ditulis ke satu tekstur float. Koneksi dan partikel aliran membacanya di vertex shader, jadi hanya ada satu unggahan data per perubahan.
- **Dua tema dengan satu shader.** Warna keluaran memakai alpha premultiplied. Di tema gelap cahaya ditambahkan, di tema terang warna menutup latar.
- **Pemilihan node di ruang layar.** Dengan 122 node, mencari proyeksi terdekat lebih murah daripada raycast dan lebih ramah sentuhan.
- **Perambatan memakai riwayat.** Lapisan ke-n menampilkan hasil dari beberapa saat sebelumnya, sehingga menggambar terus-menerus tetap terlihat mengalir.
- **Tanpa MSAA.** Ribuan garis tipis dengan MSAA 4x memakan sekitar 80 ms per frame di Intel UHD. Garis sudah punya tepi halus dari shader, jadi MSAA dimatikan dan node dihaluskan lewat pixel ratio minimal 1,5. Empat dari lima koneksi yang hampir tidak terlihat juga tidak digambar, kecuali saat nodenya disorot.
- **Scroll asli.** ScrollTrigger hanya membaca posisi. Scroll tidak dibajak.

## Saat ada yang gagal

- Tanpa WebGL: kanvas 3D disembunyikan, prediksi dan pemeriksa tetap jalan.
- Konteks WebGL hilang: loop berhenti dan jalan lagi setelah pulih.
- Gerakan dikurangi: kamera berpindah langsung antar bab, partikel diam.
