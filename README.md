# PROGRAM-ROW

Monitoring temuan ROW dan validasi realisasi ROW.

Aplikasi web ini mencocokkan tiga data: taging aset jaringan, temuan pohon, dan realisasi tebang atau pangkas. Tiap temuan diberi hasil Valid, Perlu diperiksa, Tidak sesuai, Sebagian dikerjakan, atau Belum dikerjakan.

## Menjalankan

Tidak perlu proses build. Buka lewat server web apa pun, misalnya:

```
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`. Untuk GitHub Pages, buka Settings > Pages, lalu pilih branch `main` dan folder `/ (root)`.

## Mengisi data

1. Isi `template/Template validasi ROW pohon.xlsx`. Rumus di dalamnya langsung menampilkan hasil validasi.
2. Unggah file itu di tab Data, atau tempel tautan Google Sheet dengan susunan yang sama.
3. Sesuaikan batas jarak dan target hari di tab Aturan. Nilai awalnya asumsi, bukan ketentuan resmi.

Data yang dimasukkan tersimpan di browser yang dipakai, tidak dikirim ke repositori ini, dan tidak terbagi ke perangkat lain. Google Sheet hanya bisa dibaca jika dibagikan lewat link, sehingga siapa pun yang memegang link bisa melihat isinya.

**Repositori ini publik. Jangan menyimpan data aset atau temuan asli di sini.** File contoh berisi data rekaan.

## Susunan file

| File | Isi |
|---|---|
| `index.html`, `style.css` | Halaman dan tampilan |
| `app.js` | Interaksi, penyimpanan, unggah, Google Sheet |
| `core.js` | Kolom data, aturan validasi, pembuat template dan laporan Excel |
| `exceljs.min.js` | Pustaka ExcelJS 4.4.0, lisensi MIT |
| `template/` | Template kosong dan contoh terisi |
| `test/` | Pengujian aturan: `node test/validasi.test.js` |
