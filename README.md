# Catat Telur

Aplikasi web untuk peternak ayam petelur: catat telur, pakan, biaya, lalu lihat untung dan modal per kg telur.
Bisa dipasang di layar utama HP atau tablet, dan jalan tanpa internet.

## Memasang di GitHub Pages
1. Buka **Settings → Pages** di repo ini.
2. Pada **Source** pilih **Deploy from a branch**, lalu branch **main** dan folder **/ (root)**. Tekan **Save**.
3. Tunggu beberapa menit, lalu buka `https://papaaikidil.github.io/catat-telur/`.

## Data
Semua catatan disimpan di browser HP pengguna, tidak dikirim ke mana pun.
Salinan data dibuat lewat **Atur → Simpan salinan data**.

## Untuk yang mengubah kode
- Tidak perlu dirakit. `hitung.js` berisi hitungan, `app.js` layar, `style.css` tampilan.
- Uji hitungan: `node uji/uji.js`
- Setelah mengubah file, naikkan angka `VERSI` di `sw.js` dan `app.js` (harus sama).

## Cara menghitung modal 1 kg telur
(uang pakan + rata-rata biaya lain + tabungan ganti ayam) dibagi berat telur, dari 7 hari terakhir yang catatannya lengkap. Berat telur boleh diisi menyusul dan tidak pernah diperkirakan.
Tabungan ganti ayam = (uang beli ayam − perkiraan harga afkir ayam yang masih hidup) ÷ lama bertelur.
