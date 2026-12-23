# Kebutuhan produk

## Pengguna

- **Pengambil keputusan** di perusahaan yang ragu memakai AI karena tidak bisa menjelaskan hasilnya.
- **Tim ML** yang mencari alat untuk memeriksa model.

## Alur utama

1. Halaman terbuka, contoh angka sudah terisi, dan jaringan menyala.
2. Pengunjung menggambar angka sendiri dan melihat tebakan berubah saat menggambar.
3. Pengunjung scroll dan mengikuti sinyal melewati tiap lapisan.
4. Pengunjung memilih neuron, melihat polanya, dan mencoba mematikannya.
5. Pengunjung melihat kemampuan produk dengan data dari gambarnya sendiri, lalu menghubungi tim.

## Kebutuhan fungsional

| ID | Kebutuhan | Diterima bila |
|---|---|---|
| F1 | Kanvas gambar | Mouse, sentuh, dan pena bisa dipakai; ada tombol hapus dan contoh 0 sampai 9 |
| F2 | Prediksi langsung | Hasil diperbarui saat menggambar; kanvas kosong tidak menampilkan tebakan |
| F3 | Jaringan 3D | Node dan koneksi mengikuti aktivasi model |
| F4 | Pemeriksa neuron | Bisa dipakai lewat pointer, sentuh, dan keyboard |
| F5 | Ablasi | Neuron hidden bisa dimatikan dan dinyalakan lagi, prediksi ikut berubah |
| F6 | Perjalanan scroll | Empat bab dengan posisi kamera dan tema masing-masing |
| F7 | Kemampuan | Atribusi piksel, ablasi, dan akurasi per angka memakai data asli |
| F8 | Jeda | Gerakan otomatis bisa dihentikan |

## Kebutuhan nonfungsional

- Kontras teks minimal 4,5:1 dan target sentuh minimal 44x44 px.
- Tidak ada scroll horizontal pada lebar 375, 768, 1024, dan 1440 px.
- Pixel ratio maksimal 2, partikel dikurangi di layar kecil, render berhenti saat tab tersembunyi.
- Font disimpan sendiri, tanpa permintaan ke pihak ketiga.
