# PROGRAM-ROW

Monitoring temuan ROW dan validasi realisasi ROW.

Aplikasi web ini mencocokkan temuan pohon dan realisasi tebang atau pangkas dengan aset jaringan, yaitu garis penyulang serta titik gardu atau trafo. Temuan tanpa ID aset memakai garis penyulang terdekat. Tiap temuan diberi hasil Valid, Perlu diperiksa, Tidak sesuai, Sebagian dikerjakan, atau Belum dikerjakan.

## Menjalankan

Tidak perlu proses build. Buka lewat server web apa pun, misalnya:

```
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`. Untuk GitHub Pages, buka Settings > Pages, lalu pilih branch `main` dan folder `/ (root)`.

## Mengisi data

1. Isi `template/Template validasi ROW pohon.xlsx`. Rumus di dalamnya langsung menampilkan hasil validasi.
2. Unggah file itu di tab Data, atau tempel tautan Google Sheet dengan susunan yang sama.
3. Untuk memperbarui dari peta, pakai tombol Perbarui garis tagging aset, Perbarui temuan, Perbarui realisasi, atau Unggah titik gardu, lalu cocokkan kolomnya. Yang didukung:
   - KML dan KMZ, termasuk tabel atribut di dalamnya.
   - GDB dari ArcGIS (File Geodatabase). Unggah foldernya sebagai ZIP atau pilih foldernya. Koordinat geografis, UTM, dan Web Mercator diubah ke WGS84.
   - GDB dari Garmin MapSource atau BaseCamp (waypoint).
   - Belum didukung: GDB terkompresi (CDF), ObjectID 64-bit, dan proyeksi lain. Untuk gardu, temuan, dan realisasi, garis dan bidang diwakili satu titik tengah.
4. Untuk menampilkan jaringan, pakai tombol Perbarui garis penyulang dengan KML, KMZ, atau GDB berisi garis. Tab Peta menampilkannya di atas peta biasa (OpenStreetMap) atau satelit (Esri World Imagery), jadi perlu internet. Di tab Peta bisa dipilih data yang tampil (aset, temuan, realisasi), per bulan atau kumulatif, dan peta bisa dibuka layar penuh.
5. Sesuaikan batas jarak dan target hari di tab Aturan. Nilai awalnya asumsi, bukan ketentuan resmi.
6. Tambah gardu atau trafo lewat formulir di tab Data, atau letakkan langsung di tab Peta.

Rumus di Excel dan Google Sheet tidak bisa menghitung jarak ke garis penyulang. Pemeriksaan itu hanya ada di aplikasi.

Data yang dimasukkan tersimpan di browser yang dipakai, tidak dikirim ke repositori ini, dan tidak terbagi ke perangkat lain. Google Sheet hanya bisa dibaca jika dibagikan lewat link, sehingga siapa pun yang memegang link bisa melihat isinya.

**Repositori ini publik. Jangan menyimpan data aset atau temuan asli di sini.** File contoh berisi data rekaan.

## Susunan file

| File | Isi |
|---|---|
| `index.html`, `style.css` | Halaman dan tampilan |
| `app.js` | Interaksi, penyimpanan, unggah, Google Sheet |
| `core.js` | Kolom data, aturan validasi, pembuat template dan laporan Excel |
| `geo.js` | Pembaca KML, KMZ, dan GDB |
| `peta.js` | Alas peta dan garis penyulang |
| `exceljs.min.js` | Pustaka ExcelJS 4.4.0, lisensi MIT |
| `template/` | Template kosong dan contoh terisi |
| `test/` | Pengujian aturan: `node test/validasi.test.js` dan `node test/peta.test.js`. `test/data/` berisi data rekaan |
