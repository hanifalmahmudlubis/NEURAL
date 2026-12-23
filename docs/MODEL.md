# Kartu model

## Ringkasan

Multilayer perceptron 64, 32, 16, 10 dengan ReLU dan softmax. Tugasnya mengenali satu angka tulisan tangan 0 sampai 9.

## Data

[Optical Recognition of Handwritten Digits](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits) (E. Alpaydin dan C. Kaynak, UCI, CC BY 4.0), salinan 1.797 gambar yang disertakan scikit-learn. Tiap gambar berasal dari bitmap 32x32 yang dibagi menjadi blok 4x4; nilai tiap piksel adalah jumlah titik tinta dalam blok, 0 sampai 16.

Data dibagi 80% latih dan 20% uji dengan stratifikasi. Augmentasi rotasi, geser, dan skala hanya dipakai pada data latih.

## Hasil

Akurasi uji, akurasi per angka, dan jumlah data uji dihitung oleh `training/train.py` dan disimpan di `src/model/weights.json`. Halaman membaca angka dari berkas itu, jadi tidak ada angka yang ditulis manual.

## Mencocokkan gambar pengguna

Goresan disimpan sebagai garis, diskalakan supaya memenuhi 32x32 dengan rasio tetap, lalu digambar ulang dengan ketebalan tetap. Setelah itu titik dihitung per blok 4x4, sama seperti data latih.

## Batas

- Hanya mengenal angka. Huruf atau coretan tetap ditebak sebagai angka.
- Data latih kecil, jadi gaya tulisan yang tidak biasa bisa salah tebak.
- Dibuat untuk demonstrasi, bukan produksi.

## Melatih ulang

```bash
pip install -r training/requirements.txt
python training/train.py
```
