# Design system NEURAL

Disusun dengan UI/UX Pro Max 2.15.0 (`--design-system`, variance 8, motion 8, density 3), lalu disesuaikan dengan konsep yang dipilih.

## Yang dipakai dan yang diganti

| Rekomendasi | Keputusan |
|---|---|
| Pola Scroll-Triggered Storytelling | Dipakai. Tiap bab punya tema, isi tetap urut tanpa animasi |
| Variance tinggi, density rendah | Dipakai. Tata letak asimetris dengan ruang lega |
| Aturan Three.js: pixel ratio maksimal 2, BufferGeometry, pause saat tab tersembunyi | Dipakai |
| Palet ungu dan pink | Diganti. Terlalu umum untuk situs AI dan tidak punya arti di sini |
| Space Grotesk dan DM Sans | Diganti Mona Sans. Satu keluarga dengan sumbu lebar yang bisa mengikuti data |
| Gaya Brutalism tanpa transisi | Tidak dipakai. Bertentangan dengan gerakan halus yang diminta |

## Prinsip

1. **Warna adalah data.** Oranye untuk sinyal positif, biru untuk negatif. Keduanya tidak dipakai sebagai hiasan.
2. **Jaringan adalah satu-satunya yang berani.** Elemen lain tenang.
3. **Lebar huruf adalah keyakinan.** Pada hasil, angka yang lebih yakin tampil lebih lebar dan tebal.

## Warna

| Nama | Hex | Peran |
|---|---|---|
| Kabut | `#DCE6EE` | Latar terang |
| Busa | `#F6FAFD` | Permukaan, teks di latar gelap |
| Tinta | `#0B2136` | Teks, tombol utama |
| Palung | `#0A3354` | Latar di dalam jaringan |
| Oranye | `#FF7A1F` | Sinyal positif |
| Biru | `#2E6BE6` | Sinyal negatif di latar terang |
| Biru terang | `#6FB1FF` | Sinyal negatif di latar gelap |

Teks sekunder: `#40566B` di latar terang, `#B7CCDD` di latar gelap.

## Tipografi

Mona Sans Variable, disimpan sendiri.

| Peran | Ukuran | Bobot dan lebar |
|---|---|---|
| Judul hero | `clamp(2.75rem, 6.2vw, 6rem)` | 640, lebar 112% |
| Judul bab | `clamp(2rem, 4vw, 3.75rem)` | 620, lebar 108% |
| Isi | `clamp(1.0625rem, 1.2vw, 1.25rem)` | 400, lebar 100% |
| Keterangan | `0.9375rem` | 500 |

Panjang baris isi maksimal 46ch.

## Tata letak

Teks rata kiri di kolom kiri, jaringan di kanan. Di ponsel jaringan di atas dan teks di bawah.

```
+-----------------------------+      +-----------+
| judul            o-o-o      |      |  o-o-o    |
| kanvas + tebakan o-o-o      |      |  o-o-o    |
+-----------------------------+      | judul     |
                                     | kanvas    |
                                     +-----------+
```

Sudut: 4 px untuk piksel dan kanvas, pil penuh untuk tombol. Tidak ada bayangan kartu.

## Gerakan

- Satu momen pembuka: sinyal merambat dari input ke output.
- Tema berganti 700 ms saat melewati batas bab.
- Respons kontrol 160 sampai 220 ms.
- Tidak ada fade-up di tiap bagian.

## Pemeriksaan sebelum selesai

- [ ] Kontras teks 4,5:1 di kedua tema
- [ ] Fokus keyboard terlihat
- [ ] Target sentuh 44 px
- [ ] Gerakan bisa dijeda dan mengikuti `prefers-reduced-motion`
- [ ] 375, 768, 1024, 1440 px tanpa scroll horizontal
- [ ] Ikon memakai SVG, bukan emoji
