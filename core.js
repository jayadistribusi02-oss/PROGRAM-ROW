/* Inti aplikasi: definisi kolom, pembacaan file, aturan validasi, template, data contoh.
   Dipakai halaman web dan juga bisa dijalankan di Node untuk pengujian. */
(function (G) {
  const TINDAKAN = ['Tebang', 'Pangkas'];
  const PRIORITAS = ['Tinggi', 'Sedang', 'Rendah'];
  const TEGANGAN = ['SUTM', 'SUTR'];
  const JENIS = ['Tiang TM', 'Tiang TR', 'Gardu', 'Segmen jaringan', 'Lainnya'];

  // req: 2 wajib, 1 dianjurkan karena dipakai validasi, 0 opsional
  const F = {
    aset: { nama: 'Aset', key: 'id', judul: 'Data aset jaringan', cols: [
      { k: 'id', l: 'ID Aset', type: 'text', req: 2, w: 20, al: ['kodeaset', 'tagaset', 'taging', 'tagging', 'notiang', 'kodetiang', 'nomortiang', 'idtiang'], h: 'Kode taging unik tiap tiang, gardu, atau segmen. Tidak boleh ganda.', ex: 'CONTOH-T001' },
      { k: 'jenis', l: 'Jenis Aset', type: 'text', list: JENIS, req: 0, w: 18, al: ['jenis'], h: 'Pilih dari daftar.', ex: 'Tiang TM' },
      { k: 'teg', l: 'Tegangan', type: 'teg', list: TEGANGAN, req: 1, w: 12, al: ['jaringan', 'jenisjaringan', 'level tegangan'], h: 'SUTM atau SUTR. Menentukan jarak aman minimum. Jika kosong dianggap SUTM.', ex: 'SUTM' },
      { k: 'ulp', l: 'ULP', type: 'text', req: 0, w: 16, al: ['unit', 'rayon'], h: 'Unit layanan.', ex: 'ULP Contoh' },
      { k: 'peny', l: 'Penyulang', type: 'text', req: 2, w: 20, al: ['feeder', 'namapenyulang'], h: 'Nama penyulang. Tulis seragam karena dipakai untuk rekap.', ex: 'Penyulang Contoh' },
      { k: 'seksi', l: 'Section', type: 'text', req: 0, w: 16, al: ['seksi', 'zona'], h: 'Section atau zona proteksi.', ex: 'Section 1' },
      { k: 'lat', l: 'Latitude', type: 'lat', req: 1, w: 13, al: ['lat', 'lintang', 'koordinaty', 'y'], h: 'Derajat desimal, contoh -2.533710. Selatan bernilai minus.', ex: -2.53371 },
      { k: 'lng', l: 'Longitude', type: 'lng', req: 1, w: 13, al: ['long', 'lng', 'lon', 'bujur', 'koordinatx', 'x'], h: 'Derajat desimal, contoh 140.718130.', ex: 140.71813 },
      { k: 'alamat', l: 'Lokasi', type: 'text', req: 0, w: 32, al: ['alamat'], h: 'Alamat atau patokan.', ex: 'Contoh pengisian, baris ini diabaikan aplikasi' }
    ] },
    temuan: { nama: 'Temuan', key: 'no', judul: 'Temuan pohon', cols: [
      { k: 'no', l: 'No Temuan', type: 'text', req: 2, w: 20, al: ['nomortemuan', 'idtemuan', 'kodetemuan'], h: 'Nomor unik tiap temuan. Dipakai lagi di sheet Realisasi.', ex: 'CONTOH-TM001' },
      { k: 'tgl', l: 'Tanggal Temuan', type: 'date', req: 2, w: 16, al: ['tanggal', 'tgl', 'tgltemuan', 'tglinspeksi', 'tanggalinspeksi'], h: 'Format tanggal, contoh 05/12/2026.', ex: '2026-12-01' },
      { k: 'aset', l: 'ID Aset', type: 'text', req: 2, w: 20, al: ['kodeaset', 'tagaset', 'taging', 'tagging', 'notiang', 'kodetiang', 'nomortiang', 'idtiang'], h: 'Harus sama dengan ID Aset di sheet Aset.', ex: 'CONTOH-T001' },
      { k: 'pohon', l: 'Jenis Pohon', type: 'text', req: 0, w: 16, al: ['namapohon'], h: 'Contoh: mangga, ketapang, bambu.', ex: 'Ketapang' },
      { k: 'jml', l: 'Jumlah Pohon', type: 'int', req: 2, w: 14, al: ['jumlah', 'jumlahbatang', 'jmlpohon'], h: 'Jumlah batang, bilangan bulat.', ex: 2 },
      { k: 'rek', l: 'Rekomendasi', type: 'tind', list: TINDAKAN, req: 2, w: 15, al: ['tindakan', 'rekomendasitindakan', 'rencanatindakan'], h: 'Tebang atau Pangkas. Jika satu lokasi butuh keduanya, buat dua temuan.', ex: 'Pangkas' },
      { k: 'prio', l: 'Prioritas', type: 'prio', list: PRIORITAS, req: 1, w: 12, al: ['tingkatprioritas', 'urgensi'], h: 'Tinggi, Sedang, atau Rendah. Menentukan target hari. Jika kosong dianggap Sedang.', ex: 'Tinggi' },
      { k: 'jarak', l: 'Jarak ke Jaringan (m)', type: 'pos', req: 0, w: 16, al: ['jarakkejaringan', 'jarak', 'jarakpohon'], h: 'Jarak ranting terdekat ke penghantar saat ditemukan, dalam meter.', ex: 0.8 },
      { k: 'lat', l: 'Latitude', type: 'lat', req: 1, w: 13, al: ['lat', 'lintang', 'y'], h: 'Koordinat pohon, derajat desimal.', ex: -2.53376 },
      { k: 'lng', l: 'Longitude', type: 'lng', req: 1, w: 13, al: ['long', 'lng', 'lon', 'bujur', 'x'], h: 'Koordinat pohon, derajat desimal.', ex: 140.7182 },
      { k: 'petugas', l: 'Petugas', type: 'text', req: 0, w: 18, al: ['inspektor', 'namapetugas', 'surveyor'], h: 'Nama petugas inspeksi.', ex: 'Nama petugas' },
      { k: 'foto', l: 'Foto Temuan', type: 'foto', req: 0, w: 28, al: ['fotosebelum', 'foto', 'linkfoto', 'eviden'], h: 'Tautan foto (https://...) atau nama file foto.', ex: 'IMG_0001.jpg' },
      { k: 'ket', l: 'Keterangan', type: 'text', req: 0, w: 32, al: ['catatan'], h: 'Catatan bebas.', ex: 'Contoh pengisian, baris ini diabaikan aplikasi' }
    ] },
    realisasi: { nama: 'Realisasi', key: 'no', judul: 'Realisasi tebang dan pangkas', cols: [
      { k: 'no', l: 'No Realisasi', type: 'text', req: 2, w: 20, al: ['nomorrealisasi', 'idrealisasi', 'koderealisasi'], h: 'Nomor unik tiap pekerjaan.', ex: 'CONTOH-RL001' },
      { k: 'tem', l: 'No Temuan', type: 'text', req: 1, w: 20, al: ['nomortemuan', 'idtemuan', 'kodetemuan'], h: 'Harus sama dengan No Temuan di sheet Temuan. Boleh berulang jika dikerjakan bertahap.', ex: 'CONTOH-TM001' },
      { k: 'aset', l: 'ID Aset', type: 'text', req: 1, w: 20, al: ['kodeaset', 'tagaset', 'taging', 'tagging', 'notiang', 'kodetiang', 'nomortiang', 'idtiang'], h: 'ID aset yang tertera di lokasi pekerjaan, untuk dicocokkan dengan temuan.', ex: 'CONTOH-T001' },
      { k: 'tgl', l: 'Tanggal Realisasi', type: 'date', req: 2, w: 16, al: ['tanggal', 'tgl', 'tglrealisasi', 'tanggalpekerjaan', 'tglpekerjaan'], h: 'Format tanggal, contoh 08/12/2026.', ex: '2026-12-04' },
      { k: 'tind', l: 'Tindakan', type: 'tind', list: TINDAKAN, req: 2, w: 13, al: ['realisasi', 'jenispekerjaan', 'pekerjaan'], h: 'Tebang atau Pangkas, sesuai yang dikerjakan.', ex: 'Pangkas' },
      { k: 'jml', l: 'Jumlah Pohon', type: 'int', req: 2, w: 14, al: ['jumlah', 'jumlahbatang', 'jumlahrealisasi', 'jmlpohon'], h: 'Jumlah batang yang dikerjakan.', ex: 2 },
      { k: 'jarak', l: 'Jarak Setelah (m)', type: 'pos', req: 1, w: 15, al: ['jaraksetelah', 'jaraksesudah', 'jarak'], h: 'Jarak ranting terdekat ke penghantar setelah dikerjakan, dalam meter. Tidak perlu untuk Tebang.', ex: 3 },
      { k: 'lat', l: 'Latitude', type: 'lat', req: 1, w: 13, al: ['lat', 'lintang', 'y'], h: 'Koordinat pekerjaan, derajat desimal.', ex: -2.53377 },
      { k: 'lng', l: 'Longitude', type: 'lng', req: 1, w: 13, al: ['long', 'lng', 'lon', 'bujur', 'x'], h: 'Koordinat pekerjaan, derajat desimal.', ex: 140.71821 },
      { k: 'regu', l: 'Pelaksana', type: 'text', req: 0, w: 20, al: ['regu', 'vendor', 'tim', 'petugas'], h: 'Regu atau vendor.', ex: 'Regu contoh' },
      { k: 'foto0', l: 'Foto Sebelum', type: 'foto', req: 0, w: 26, al: [], h: 'Tautan atau nama file foto sebelum pekerjaan.', ex: 'IMG_0101.jpg' },
      { k: 'foto', l: 'Foto Sesudah', type: 'foto', req: 1, w: 26, al: ['foto', 'linkfoto', 'eviden', 'fotorealisasi', 'fotosetelah'], h: 'Tautan atau nama file foto setelah pekerjaan. Satu foto tidak boleh dipakai untuk dua pekerjaan.', ex: 'IMG_0102.jpg' },
      { k: 'izin', l: 'No Izin / BA', type: 'text', req: 0, w: 20, al: ['noizin', 'izinpemilik', 'beritaacara', 'noba'], h: 'Nomor izin pemilik pohon atau berita acara.', ex: 'BA-001' },
      { k: 'ket', l: 'Keterangan', type: 'text', req: 0, w: 32, al: ['catatan'], h: 'Catatan bebas.', ex: 'Contoh pengisian, baris ini diabaikan aplikasi' }
    ] }
  };

  // Garis penyulang hanya untuk peta: tidak ikut template dan validasi. Bentuk garis disimpan di g, panjang (m) di m.
  const GARIS = { nama: 'Garis penyulang', key: 'id', judul: 'Garis penyulang', cols: [
    { k: 'id', l: 'ID Segmen', type: 'text', req: 1, al: ['assetnum', 'idaset', 'ssotnumber', 'kodeaset', 'idsegmen', 'globalid'] },
    { k: 'peny', l: 'Penyulang', type: 'text', req: 1, al: ['feeder', 'namapenyulang', 'parent'] },
    { k: 'nama', l: 'Nama Segmen', type: 'text', req: 0, al: ['description', 'deskripsi', 'namasegmen', 'nama', 'name'] },
    { k: 'ulp', l: 'ULP', type: 'text', req: 0, al: ['owneraset', 'unit', 'rayon'] },
    { k: 'jenis', l: 'Jenis Jaringan', type: 'text', req: 0, al: ['subclass', 'jaringan', 'tegangan', 'jenis'] },
    { k: 'kond', l: 'Penghantar', type: 'text', req: 0, al: ['jenisjtm', 'jenispenghantar', 'konduktor'] },
    { k: 'uk', l: 'Penampang (mm2)', type: 'text', req: 0, al: ['ukuranpenghantartm', 'ukuranpenghantar', 'penampang', 'luaspenampang'] },
    { k: 'dari', l: 'Dari', type: 'text', req: 0, al: ['connectfrom'] },
    { k: 'sampai', l: 'Sampai', type: 'text', req: 0, al: ['connectto', 'ke'] },
    { k: 'status', l: 'Status', type: 'text', req: 0, al: ['statusoperasi'] }
  ] };
  const DEF = { ...F, garis: GARIS }, SG = Symbol.for('garis');

  const CFG = { tolAset: 50, tolPohon: 25, minTM: 2.5, minTR: 0.5, slaT: 7, slaS: 30, slaR: 90, wajibFoto: true, wajibIzin: false };
  const ST = {
    valid: 'Valid', periksa: 'Perlu diperiksa', tidak: 'Tidak sesuai',
    sebagian: 'Sebagian dikerjakan', belum: 'Belum dikerjakan'
  };

  /* ---------- pembacaan nilai ---------- */
  const nk = s => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
  const slug = s => String(s ?? '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
  const pad = n => String(n).padStart(2, '0');
  const BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };

  function isoOf(y, m, d) {
    const t = new Date(Date.UTC(y, m - 1, d));
    return y > 1999 && y < 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null;
  }
  function pDate(v) {
    if (v instanceof Date) return isNaN(v) ? null : isoOf(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
    const s = String(v).trim();
    if (/^\d{5}(\.\d+)?$/.test(s)) { const t = new Date(Math.round((Math.floor(+s) - 25569) * 864e5)); return pDate(t); }
    let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ].*)?$/);
    if (m) return isoOf(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4}|\d{2})(?: .*)?$/);
    if (m) return isoOf(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
    m = s.match(/^(\d{1,2})[- ]([a-z]{3})[a-z]*[- ](\d{4}|\d{2})(?: .*)?$/i);
    if (m && BLN[m[2].toLowerCase()]) return isoOf(+m[3] < 100 ? 2000 + +m[3] : +m[3], BLN[m[2].toLowerCase()], +m[1]);
    return null;
  }
  function pNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    let s = String(v).trim().replace(/\s*(meter|mtr|m|batang|btg|pohon|°)\.?$/i, '').replace(/\s/g, '');
    if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else s = s.replace(',', '.');
    return /^[-+]?\d*\.?\d+$/.test(s) ? +s : null;
  }
  function cellRaw(v, type) {
    if (v === null || v === undefined) return '';
    if (v instanceof Date) return type === 'date' ? v : pDate(v) || '';
    if (typeof v === 'object') {
      if (v.error) return '';
      if (v.richText) return v.richText.map(r => r.text).join('');
      if (v.hyperlink) return type === 'foto' && /^https?:/i.test(v.hyperlink) ? v.hyperlink : cellRaw(v.text, type);
      if ('result' in v) return cellRaw(v.result, type);
      if ('formula' in v || 'sharedFormula' in v) return '';
      return String(v.text ?? '');
    }
    return v;
  }
  // mengembalikan [nilai, pesan kesalahan]
  function conv(c, v) {
    v = cellRaw(v, c.type);
    if (typeof v === 'string') v = v.trim();
    if (v === '' || v === '-' ) return ['', null];
    const bad = why => ['', `${c.l} "${String(v instanceof Date ? 'tanggal' : v).slice(0, 40)}" ${why}`];
    const u = String(v).toUpperCase();
    let n;
    switch (c.type) {
      case 'date': n = pDate(v); return n ? [n, null] : bad('bukan tanggal yang dikenali');
      case 'int': n = pNum(v); return n !== null && Number.isInteger(n) && n > 0 ? [n, null] : bad('harus bilangan bulat lebih dari 0');
      case 'pos': n = pNum(v); return n !== null && n >= 0 ? [n, null] : bad('harus angka 0 atau lebih');
      case 'lat': n = pNum(v); return n !== null && n >= -11.5 && n <= 6.5 ? [n, null] : bad('di luar wilayah Indonesia (lintang -11.5 sampai 6.5)');
      case 'lng': n = pNum(v); return n !== null && n >= 94.5 && n <= 141.5 ? [n, null] : bad('di luar wilayah Indonesia (bujur 94.5 sampai 141.5)');
      case 'tind': { const a = /TEBANG/.test(u), b = /PANGKAS|RABAS|RAMPAL/.test(u); return a !== b ? [a ? 'Tebang' : 'Pangkas', null] : bad('harus Tebang atau Pangkas'); }
      case 'prio': return /TINGGI|HIGH|URGEN|DARURAT/.test(u) ? ['Tinggi', null] : /SEDANG|MEDIUM|NORMAL/.test(u) ? ['Sedang', null] : /RENDAH|LOW/.test(u) ? ['Rendah', null] : bad('harus Tinggi, Sedang, atau Rendah');
      case 'teg': return /TR\b|RENDAH|220|380/.test(u) ? ['SUTR', null] : /TM\b|MENENGAH|20/.test(u) ? ['SUTM', null] : bad('harus SUTM atau SUTR');
      default: return [String(v).slice(0, 500), null];
    }
  }
  function cleanRow(t, get) {
    const row = {}, err = [], warn = [];
    for (const c of F[t].cols) {
      const [v, e] = conv(c, get(c));
      if (v !== '') row[c.k] = v;
      else if (c.req === 2) err.push(e || `${c.l} kosong`);
      else if (e) warn.push(e + ', dikosongkan');
    }
    return { row, err, warn };
  }

  /* ---------- pembacaan sheet ---------- */
  function mapHead(t, cells) {
    const s = cells.map(slug), used = new Set(), m = {};
    for (const exact of [true, false]) for (const c of DEF[t].cols) {
      if (m[c.k] !== undefined) continue;
      const names = exact ? [slug(c.l)] : c.al.map(slug);
      if (t === 'garis' && !exact) { const n = names.find(n => s.some((x, j) => x === n && !used.has(j))); if (n) { m[c.k] = s.findIndex((x, j) => x === n && !used.has(j)); used.add(m[c.k]); } continue; } // urutan nama lain menentukan pilihan
      const i = s.findIndex((x, j) => x && !used.has(j) && names.includes(x));
      if (i >= 0) { m[c.k] = i; used.add(i); }
    }
    return m;
  }
  function parseMatrix(M, sheet) {
    const byName = Object.keys(F).find(t => slug(sheet).includes(t));
    let best = null;
    for (let r = 0; r < Math.min(M.length, 12); r++) {
      const cells = (M[r] || []).map(v => cellRaw(v, 'text'));
      for (const t of byName ? [byName] : Object.keys(F)) {
        const m = mapHead(t, cells), n = Object.keys(m).length;
        const keyOk = m[F[t].key] !== undefined;
        const score = n + (keyOk ? 3 : 0) + (cells.some(c => slug(c) === slug(F[t].cols[0].l)) ? 1 : 0);
        if (n >= 3 && keyOk && (!best || score > best.score)) best = { t, r, m, score };
      }
    }
    if (!best) return byName ? { t: byName, sheet, gagal: `Judul kolom tidak dikenali. Pastikan ada kolom ${F[byName].cols[0].l}.` } : null;
    const { t, r, m } = best, out = { t, sheet, rows: [], tolak: [], warn: [], ganda: [], kurang: F[t].cols.filter(c => c.req && m[c.k] === undefined).map(c => c.l) };
    const seen = new Map();
    for (let i = r + 1; i < M.length; i++) {
      const cells = M[i] || [];
      if (!Object.values(m).some(j => String(cellRaw(cells[j], 'text')).trim())) continue;
      const { row, err, warn } = cleanRow(t, c => m[c.k] === undefined ? '' : cells[m[c.k]]);
      const key = nk(row[F[t].key]);
      if (key.startsWith('CONTOH-')) continue;
      if (err.length) { out.tolak.push({ baris: i + 1, key: row[F[t].key] || '', sebab: err.join('; ') }); continue; }
      if (warn.length) out.warn.push({ baris: i + 1, key: row[F[t].key], sebab: warn.join('; ') });
      if (seen.has(key)) { out.ganda.push({ baris: i + 1, key: row[F[t].key], sebab: `nomor sama dengan baris ${seen.get(key)[1]}, baris terakhir yang dipakai` }); out.rows[seen.get(key)[0]] = row; seen.get(key)[1] = i + 1; }
      else { seen.set(key, [out.rows.length, i + 1]); out.rows.push(row); }
    }
    return out;
  }
  /* ---------- data dari file peta ----------
     peta: { kolom aplikasi: 'c:<nama kolom file>' | 't:<nilai tetap>' | 'a:koor' (nomor dari koordinat) | 'a:aset' (aset terdekat) } */
  function petaAwal(t, kolom, LAT, LNG) {
    const m = mapHead(t, kolom), p = Object.fromEntries(Object.entries(m).map(([k, i]) => [k, 'c:' + kolom[i]])), key = DEF[t].key;
    if (t !== 'garis' && kolom.includes(LAT)) { p.lat = 'c:' + LAT; p.lng = 'c:' + LNG; }
    if (!p[key]) { const n = kolom.find(x => /^(nama|name)$/i.test(x)); if (n && !Object.values(p).includes('c:' + n)) p[key] = 'c:' + n; }
    if (t === 'temuan' && !p.aset && p.lat) p.aset = 'a:aset';
    return p;
  }
  const terurut = o => JSON.stringify(Object.entries(o).filter(x => x[1] !== undefined).sort(([a], [b]) => a < b ? -1 : 1));
  // Baris lama dengan nomor sama dilengkapi, bukan diganti: isian kosong di file tidak menghapus data lama.
  function dariPeta(t, baris, peta, lama, aset, cfg) {
    const key = DEF[t].key, M = new Map(lama.map(r => [nk(r[key]), r])), asal = new Map(M), seen = new Set(), out = { t, tolak: [], warn: [], ganda: [], kurang: [] };
    const A = Object.values(peta).includes('a:aset') ? aset.filter(a => Number.isFinite(a.lat) && Number.isFinite(a.lng)) : [];
    const dekat = p => { let b = { ...CFG, ...cfg }.tolAset, id = ''; for (const a of A) { if (Math.abs(a.lat - p.lat) * 111000 > b) continue; const d = dist(a, p); if (d <= b) { b = d; id = a.id; } } return id; };
    baris.forEach((b, i) => {
      const isi = {}, warn = [];
      for (const c of DEF[t].cols) { const p = peta[c.k]; if (!p || p[0] === 'a') continue; const [v, e] = conv(c, p[0] === 't' ? p.slice(2) : b[p.slice(2)]); if (v !== '') isi[c.k] = v; if (e) warn.push(e); }
      if (isi.lat === undefined || isi.lng === undefined) { delete isi.lat; delete isi.lng; }
      if (peta[key] === 'a:koor' && isi.lat !== undefined) isi[key] = `${t === 'aset' ? 'AS' : t === 'temuan' ? 'TM' : 'RL'}${isi.lat.toFixed(5)}_${isi.lng.toFixed(5)}`;
      if (t === 'garis') {
        if (!b[SG]) { out.tolak.push({ baris: i + 1, key: isi.id || '', sebab: 'objek ini bukan garis' }); return; }
        Object.assign(isi, b[SG]); if (/^dummy$/i.test(isi.nama)) delete isi.nama; if (isi.peny) isi.peny = isi.peny.replace(/^(feeder|penyulang)\s+/i, '');
        if (!isi.id || /^(aset|asset) baru$|^dummy$/i.test(isi.id)) isi.id = `SEG ${isi.nama || ''} ${isi.g[0].slice(0, 10)}`.replace(/\s+/g, ' ').slice(0, 120);
        const id = isi.id; for (let n = 2; seen.has(nk(isi.id)) && M.get(nk(isi.id)).g.join() !== isi.g.join(); n++) isi.id = `${id} #${n}`; // nomor sama tetapi garis berbeda
      }
      const k = nk(isi[key]), dulu = M.get(k), row = { ...dulu, ...isi };
      if (peta.aset === 'a:aset' && !row.aset) { const id = Number.isFinite(row.lat) ? dekat(row) : ''; if (id) row.aset = id; else if (k) warn.push(`Tidak ada aset dalam jarak ${nf({ ...CFG, ...cfg }.tolAset)} m`); }
      const err = !k ? [`${DEF[t].cols[0].l} kosong`] : DEF[t].cols.filter(c => c.req === 2 && row[c.k] === undefined).map(c => `${c.l} kosong`);
      if (err.length) { out.tolak.push({ baris: i + 1, key: isi[key] || '', sebab: [...err, ...warn].join('; ') }); return; }
      if (warn.length) out.warn.push({ baris: i + 1, key: isi[key], sebab: warn.join('; ') });
      if (seen.has(k)) out.ganda.push({ baris: i + 1, key: isi[key], sebab: 'nomor sudah ada pada objek sebelumnya, isian terakhir yang dipakai' });
      if (dulu) row[key] = dulu[key];
      seen.add(k); M.set(k, row);
    });
    const rows = [...seen].map(k => M.get(k)); out.rows = rows.filter(r => { const a = asal.get(nk(r[key])); return !a || terurut(a) !== terurut(r); });
    out.sama = rows.length - out.rows.length; out.semua = [...M.values()];
    return out;
  }
  function parseCsv(txt) {
    txt = txt.replace(/^\uFEFF/, '');
    const first = txt.split(/\r?\n/, 1)[0], sep = [';', '\t', ','].map(s => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const out = [[]]; let cur = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"' && cur === '') q = true;
      else if (c === sep) { out.at(-1).push(cur); cur = ''; }
      else if (c === '\n') { out.at(-1).push(cur.replace(/\r$/, '')); cur = ''; out.push([]); }
      else cur += c;
    }
    out.at(-1).push(cur);
    return out;
  }
  function wsMatrix(ws) {
    const M = [];
    ws.eachRow({ includeEmpty: false }, (row, i) => { const a = []; row.eachCell({ includeEmpty: false }, (c, j) => { a[j - 1] = c.value; }); M[i - 1] = a; });
    return Array.from(M, r => Array.from(r || []));
  }

  /* ---------- validasi ---------- */
  function dist(a, b) {
    if (![a?.lat, a?.lng, b?.lat, b?.lng].every(Number.isFinite)) return null;
    const R = 6371008.8, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lng - a.lng) * r;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  const dayN = s => Date.parse(s + 'T00:00:00Z') / 864e5;
  const addDay = (s, n) => new Date((dayN(s) + n) * 864e5).toISOString().slice(0, 10);
  const tglId = s => s ? s.split('-').reverse().join('/') : '';
  const nf = (n, d = 1) => n.toLocaleString('id-ID', { maximumFractionDigits: d });
  const mt = d => d >= 1000 ? nf(d / 1000, 1) + ' km' : nf(d, 0) + ' m';
  function sig(o) { let h = 5381; const s = JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

  function validate(D, cfg, putusan, today) {
    cfg = { ...CFG, ...cfg };
    const A = new Map(D.aset.map(a => [nk(a.id), a])), T = new Set(D.temuan.map(t => nk(t.no)));
    const byT = new Map(), foto = new Map(), byA = new Map(), out = [];
    for (const r of D.realisasi) {
      const k = nk(r.tem); if (!byT.has(k)) byT.set(k, []); byT.get(k).push(r);
      if (r.foto) { const f = nk(r.foto); if (!foto.has(f)) foto.set(f, []); foto.get(f).push(r.no); }
    }
    for (const t of D.temuan) { const k = nk(t.aset); if (!byA.has(k)) byA.set(k, []); byA.get(k).push(t); }

    const finish = o => {
      const has = l => o.cek.some(c => c.l === l);
      o.auto = !o.R.length ? 'belum' : has('salah') ? 'tidak' : o.kurang > 0 ? 'sebagian' : has('periksa') ? 'periksa' : 'valid';
      o.sig = sig([o.t, o.R, o.aset?.id, o.aset?.lat, o.aset?.lng, o.aset?.teg]);
      const p = putusan?.get(o.key);
      o.st = o.auto;
      if (p && o.R.length) { o.put = p; o.usang = p.sig !== o.sig; if (!o.usang) o.st = p.p === 'setuju' ? 'valid' : 'tidak'; }
      out.push(o);
    };
    const cekReal = (o, r, t, a, add) => {
      const pre = o.R.length > 1 ? r.no + ': ' : '';
      if (r.foto) {
        const lain = foto.get(nk(r.foto)).filter(n => nk(n) !== nk(r.no));
        lain.length ? add('salah', `${pre}Foto sesudah juga dipakai di ${lain.slice(0, 3).join(', ')}`) : add('ok', `${pre}Foto sesudah ada`);
      } else if (cfg.wajibFoto) add('periksa', `${pre}Foto sesudah belum ada`);
      if (cfg.wajibIzin && r.tind === 'Tebang' && !r.izin) add('periksa', `${pre}No izin atau berita acara tebang belum diisi`);
      if (r.tgl > today) add('periksa', `${pre}Tanggal realisasi ${tglId(r.tgl)} di masa depan`);
      if (r.tind === 'Pangkas') {
        const min = (a?.teg === 'SUTR') ? cfg.minTR : cfg.minTM, nm = a?.teg === 'SUTR' ? 'SUTR' : 'SUTM';
        if (r.jarak === undefined) add('periksa', `${pre}Jarak setelah pangkas belum diisi`);
        else if (r.jarak < min) add('salah', `${pre}Jarak setelah pangkas ${nf(r.jarak, 2)} m, kurang dari ${nf(min, 2)} m untuk ${nm}`);
        else add('ok', `${pre}Jarak setelah pangkas ${nf(r.jarak, 2)} m memenuhi ${nf(min, 2)} m`);
      }
    };

    for (const t of D.temuan) {
      const a = A.get(nk(t.aset)), R = (byT.get(nk(t.no)) || []).slice().sort((x, y) => x.tgl < y.tgl ? -1 : 1);
      const o = { key: 'T:' + nk(t.no), no: t.no, t, aset: a, R, cek: [], peny: a?.peny || 'Aset tidak terdaftar', tind: t.rek, target: t.jml, kerja: 0, kurang: 0 };
      const add = (l, s) => o.cek.push({ l, s });
      if (!a) add('salah', `ID aset ${t.aset} pada temuan tidak ada di data aset`);
      else {
        add('ok', `ID aset ${t.aset} terdaftar`);
        o.dA = dist(a, t);
        if (o.dA === null) add('periksa', 'Koordinat aset atau temuan kosong, lokasi temuan tidak bisa dicek');
        else if (o.dA > cfg.tolAset) add('periksa', `Temuan berjarak ${mt(o.dA)} dari aset, batas ${mt(cfg.tolAset)}`);
        else add('ok', `Temuan ${mt(o.dA)} dari aset`);
      }
      const mirip = (byA.get(nk(t.aset)) || []).filter(x => x !== t && x.pohon && nk(x.pohon) === nk(t.pohon) && x.rek === t.rek && Math.abs(dayN(x.tgl) - dayN(t.tgl)) <= 30 && (d => d !== null && d <= 5)(dist(x, t)));
      if (mirip.length) add('periksa', `Mungkin temuan ganda dengan ${mirip.slice(0, 3).map(x => x.no).join(', ')}`);
      o.due = addDay(t.tgl, { Tinggi: cfg.slaT, Rendah: cfg.slaR }[t.prio] ?? cfg.slaS);
      if (!R.length) {
        o.telat = Math.max(0, dayN(today) - dayN(o.due));
        if (o.telat) add('info', `Lewat target ${tglId(o.due)} selama ${o.telat} hari`);
      } else {
        for (const r of R) {
          const pre = R.length > 1 ? r.no + ': ' : '';
          if (!r.aset) add('periksa', `${pre}ID aset realisasi kosong`);
          else if (nk(r.aset) !== nk(t.aset)) add('salah', `${pre}ID aset realisasi ${r.aset}, padahal temuan di ${t.aset}`);
          else add('ok', `${pre}ID aset realisasi sama dengan temuan`);
          const d = dist(t, r); r === R.at(-1) && (o.dR = d);
          if (d === null) add('periksa', `${pre}Koordinat temuan atau realisasi kosong, lokasi pekerjaan tidak bisa dicek`);
          else if (d > cfg.tolPohon) add('salah', `${pre}Pekerjaan berjarak ${mt(d)} dari titik temuan, batas ${mt(cfg.tolPohon)}`);
          else add('ok', `${pre}Pekerjaan ${mt(d)} dari titik temuan`);
          if (r.tgl < t.tgl) add('salah', `${pre}Tanggal realisasi ${tglId(r.tgl)} sebelum tanggal temuan ${tglId(t.tgl)}`);
          else if (r.tgl > o.due) add('info', `${pre}Dikerjakan ${dayN(r.tgl) - dayN(o.due)} hari setelah target`);
          if (r.tind !== t.rek) add(t.rek === 'Tebang' ? 'salah' : 'periksa', `${pre}Rekomendasi ${t.rek}, tetapi dikerjakan ${r.tind}`);
          else add('ok', `${pre}Tindakan ${r.tind} sesuai rekomendasi`);
          cekReal(o, r, t, a, add);
          o.kerja += r.jml;
        }
        o.kurang = t.jml - o.kerja;
        if (o.kurang > 0) add('kurang', `Baru ${o.kerja} dari ${t.jml} pohon dikerjakan`);
        else if (o.kurang < 0) add('periksa', `Realisasi ${o.kerja} pohon, lebih banyak dari temuan ${t.jml} pohon`);
        else add('ok', `Jumlah pohon sesuai, ${t.jml} batang`);
      }
      finish(o);
    }
    for (const [k, list] of byT) if (!T.has(k)) for (const r of list) {
      const a = A.get(nk(r.aset)), o = { key: 'R:' + nk(r.no), no: r.no, t: null, aset: a, R: [r], cek: [], peny: a?.peny || 'Aset tidak terdaftar', tind: r.tind, target: 0, kerja: r.jml, kurang: 0 };
      const add = (l, s) => o.cek.push({ l, s });
      add('salah', r.tem ? `No temuan ${r.tem} tidak ada di data temuan` : 'Realisasi tanpa nomor temuan');
      if (!a) add('salah', r.aset ? `ID aset ${r.aset} tidak ada di data aset` : 'ID aset realisasi kosong');
      cekReal(o, r, null, a, add);
      finish(o);
    }
    return out;
  }
  const alasan = o => {
    const u = { salah: 0, kurang: 1, periksa: 2, info: 3 };
    return o.cek.filter(c => c.l in u).sort((a, b) => u[a.l] - u[b.l]);
  };

  /* ---------- Excel ---------- */
  const HD = { 2: 'FF00463C', 1: 'FF2F7F6F', 0: 'FF7C8C87' };
  const AR = { name: 'Arial', size: 10 };
  const toCell = (c, v) => v === undefined || v === '' ? null : c.type === 'date' ? new Date(v + 'T00:00:00Z') : v;
  const colL = i => { let s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
  function headRow(ws, cols) {
    const r = ws.getRow(1); r.height = 32;
    cols.forEach((c, i) => {
      ws.getColumn(i + 1).width = c.w;
      const x = r.getCell(i + 1); x.value = c.l + (c.req === 2 ? ' *' : '');
      x.font = { ...AR, bold: true, color: { argb: 'FFFFFFFF' } };
      x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HD[c.req ?? 2] } };
      x.alignment = { vertical: 'middle', wrapText: true };
    });
    ws.views = [{ state: 'frozen', xSplit: 1, ySplit: 1 }];
  }
  function dataSheet(wb, t, rows, contoh, N, NN) {
    const cols = F[t].cols, ws = wb.addWorksheet(F[t].nama);
    headRow(ws, cols);
    cols.forEach((c, i) => {
      ws.getRow(1).getCell(i + 1).note = `${{ 2: 'WAJIB', 1: 'DIANJURKAN, dipakai validasi', 0: 'Opsional' }[c.req]}. ${c.h}`;
      const col = ws.getColumn(i + 1);
      col.numFmt = c.type === 'date' ? 'dd/mm/yyyy' : c.type === 'lat' || c.type === 'lng' ? '0.000000' : c.type === 'pos' ? '0.0#' : c.type === 'int' ? '0' : '@';
      col.font = AR;
      const L = colL(i), rg = `${L}2:${L}${N}`, dv = { allowBlank: true, showErrorMessage: true, errorTitle: 'Periksa isian', error: c.h };
      const refs = { aset: 'Aset', tem: 'Temuan' }[c.k];
      if (c.list) ws.dataValidations.add(rg, { ...dv, type: 'list', formulae: [`Referensi!$${{ jenis: 'D', teg: 'C', prio: 'B' }[c.k] || 'A'}$2:$${{ jenis: 'D', teg: 'C', prio: 'B' }[c.k] || 'A'}$${c.list.length + 1}`] });
      else if (refs) ws.dataValidations.add(rg, { ...dv, type: 'list', errorStyle: 'warning', formulae: [`${refs}!$A$${contoh ? 3 : 2}:$A$${NN[refs.toLowerCase()]}`] });
      else if (c.type === 'date') ws.dataValidations.add(rg, { ...dv, type: 'date', operator: 'between', formulae: [new Date('2015-01-01T00:00:00Z'), new Date('2060-12-31T00:00:00Z')] });
      else if (c.type === 'lat') ws.dataValidations.add(rg, { ...dv, type: 'decimal', operator: 'between', formulae: [-11.5, 6.5] });
      else if (c.type === 'lng') ws.dataValidations.add(rg, { ...dv, type: 'decimal', operator: 'between', formulae: [94.5, 141.5] });
      else if (c.type === 'int') ws.dataValidations.add(rg, { ...dv, type: 'whole', operator: 'between', formulae: [1, 100000] });
      else if (c.type === 'pos') ws.dataValidations.add(rg, { ...dv, type: 'decimal', operator: 'between', formulae: [0, 1000] });
    });
    const put = (vals, st) => { const r = ws.addRow(vals); r.eachCell(x => { x.font = { ...AR, ...st }; if (st) x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF3F1' } }; }); };
    if (contoh) put(cols.map(c => toCell(c, c.ex)), { italic: true, color: { argb: 'FF6B7A75' } });
    for (const x of rows || []) put(cols.map(c => toCell(c, x[c.k])));
    return ws;
  }

  /* ---------- rumus validasi di Excel ----------
     Aturannya sama dengan validate(). Tiap kolom Cek berisi OK, -, atau pesan berawalan
     SALAH, PERIKSA, KURANG, INFO; Hasil Validasi disimpulkan dari awalan itu. */
  const ATUR = [['tolAset', 'Jarak maksimum temuan ke aset (m)'], ['tolPohon', 'Jarak maksimum realisasi ke titik temuan (m)'], ['minTM', 'Jarak aman minimum SUTM setelah pangkas (m)'], ['minTR', 'Jarak aman minimum SUTR setelah pangkas (m)'], ['slaT', 'Target prioritas Tinggi (hari)'], ['slaS', 'Target prioritas Sedang (hari)'], ['slaR', 'Target prioritas Rendah (hari)'], ['wajibFoto', 'Foto sesudah wajib ada'], ['wajibIzin', 'No izin atau BA wajib untuk Tebang']];
  const AK = Object.fromEntries(ATUR.map(([k], i) => [k, `Aturan!$B$${i + 4}`]));
  const RUMUS = { // [kunci, judul, lebar, rumus]; [x] = sel di baris ini, [Sheet.x] = seluruh kolom, {x} = aturan
    aset: [
      ['cek', 'Cek Aset', 34, `IF(COUNTA([id]:[alamat])=0,"",IF(TRIM([id])="","ID Aset kosong",IF(TRIM([peny])="","Penyulang kosong, aset belum dipakai",IF(COUNTIF([Aset.kunci],[kunci])>1,"ID Aset ganda",IF([xy]=1,"OK","Koordinat kosong atau tidak benar")))))`],
      ['kunci', 'kunci', 0, `IF(OR(TRIM([id])="",TRIM([peny])=""),"","#"&UPPER(TRIM([id])))`],
      ['xy', 'xy', 0, `IF(AND(ISNUMBER([lat]),ISNUMBER([lng])),IF(AND([lat]>=-11.5,[lat]<=6.5,[lng]>=94.5,[lng]<=141.5),1,0),0)`],
      ['urut', 'urut', 0, `N([^urut])+IF([kunci]="",0,IF(IFERROR(MATCH([peny],[Aset.peny],0),0)=ROW()-1,1,0))`]
    ],
    temuan: [
      ['hasil', 'Hasil Validasi', 20, `IF([isi]=0,"",IF([kurang]<>"","Lengkapi isian",IF([nR]=0,"Belum dikerjakan",IF([nS]>0,"Tidak sesuai",IF([kerja]<[jml],"Sebagian dikerjakan",IF([nP]>0,"Perlu diperiksa","Valid"))))))`],
      ['alasan', 'Alasan', 60, `IF([isi]=0,"",IF([kurang]<>"",[kurang],IF([nR]=0,IF(TODAY()>[due],"Lewat target "&(TODAY()-[due])&" hari","Dalam target")&IF([cAset]="OK","","; "&MID([cAset],FIND(":",[cAset])+2,200))&IF(OR([cLok]="OK",[cLok]="-"),"","; "&MID([cLok],FIND(":",[cLok])+2,200))&IF([cGanda]="OK","","; "&MID([cGanda],FIND(":",[cGanda])+2,200)),IF([nR]=1,INDEX([Realisasi.alasan],MATCH([kunci],[Realisasi.aktif],0)),[nR]&" realisasi, rincian di sheet Realisasi"))))`],
      ['due', 'Target Selesai', 14, `IF([isi]=0,"",IF(ISNUMBER([tgl]),INT([tgl])+IF([prio]="Tinggi",{slaT},IF([prio]="Rendah",{slaR},{slaS})),""))`, 'dd/mm/yyyy'],
      ['kerja', 'Pohon Dikerjakan', 13, `IF([kunci]="","",SUMIFS([Realisasi.jml],[Realisasi.aktif],[kunci]))`, '0'],
      ['cAset', 'Cek ID Aset', 26, `IF([isi]=0,"",IF([bA]>0,"OK","SALAH: ID aset temuan tidak ada atau belum lengkap di sheet Aset"))`],
      ['cLok', 'Cek Lokasi ke Aset', 26, `IF([isi]=0,"",IF([bA]=0,"-",IF([dA]="","PERIKSA: Koordinat aset atau temuan kosong atau tidak benar",IF([dA]>{tolAset},"PERIKSA: Temuan berjarak "&ROUND([dA],0)&" m dari aset, batas "&{tolAset}&" m","OK"))))`],
      ['cGanda', 'Cek Temuan Ganda', 26, `IF([isi]=0,"",IF(OR([kurang]<>"",[lat2]=999,TRIM([pohon])=""),"OK",IF(COUNTIF([Temuan.kA],[kA])<2,"OK",IF(SUMPRODUCT(([Temuan.kA]=[kA])*([Temuan.lengkap]=1)*([Temuan.pohon]=[pohon])*([Temuan.rek]=[rek])*(ABS([Temuan.tgl2]-[tgl2])<=30)*((([Temuan.lat2]-[lat2])*111195)^2+(([Temuan.lng2]-[lng2])*111195*COS(RADIANS([lat2])))^2<=25))>1,"PERIKSA: Mungkin temuan ganda pada aset yang sama","OK"))))`],
      ['isi', 'isi', 0, `IF(COUNTA([no]:[ket])=0,0,1)`],
      ['kunci', 'kunci', 0, `IF(TRIM([no])="","","#"&UPPER(TRIM([no])))`],
      ['kA', 'kunci aset', 0, `IF(TRIM([aset])="","","#"&UPPER(TRIM([aset])))`],
      ['kurang', 'kurang', 0, `IF([isi]=0,"",IF([kunci]="","No Temuan kosong. ",IF(COUNTIF([Temuan.kunci],[kunci])>1,"No Temuan ganda. ",""))&IF(ISNUMBER([tgl]),"","Tanggal Temuan kosong atau bukan tanggal. ")&IF([kA]="","ID Aset kosong. ","")&IF(ISNUMBER([jml]),IF(AND([jml]>0,[jml]=INT([jml])),"","Jumlah Pohon harus bilangan bulat lebih dari 0. "),"Jumlah Pohon kosong atau bukan angka. ")&IF(OR([rek]="Tebang",[rek]="Pangkas"),"","Rekomendasi harus Tebang atau Pangkas. "))`],
      ['lengkap', 'lengkap', 0, `IF(AND([isi]=1,[kurang]=""),1,0)`],
      ['bA', 'baris aset', 0, `IF([kA]="",0,IFERROR(MATCH([kA],[Aset.kunci],0),0))`],
      ['lat2', 'lat', 0, `IF(AND(ISNUMBER([lat]),ISNUMBER([lng])),IF(AND([lat]>=-11.5,[lat]<=6.5,[lng]>=94.5,[lng]<=141.5),[lat],999),999)`],
      ['lng2', 'lng', 0, `IF([lat2]=999,999,[lng])`],
      ['tgl2', 'tgl', 0, `IF(ISNUMBER([tgl]),INT([tgl]),0)`],
      ['dA', 'jarak aset', 0, `IF(OR([bA]=0,[lat2]=999),"",IF(INDEX([Aset.xy],[bA])=0,"",@D(INDEX([Aset.lat],[bA])|INDEX([Aset.lng],[bA])|[lat]|[lng])))`],
      ['nR', 'n realisasi', 0, `IF([kunci]="",0,COUNTIF([Realisasi.aktif],[kunci]))`],
      ['nS', 'n salah', 0, `IF([nR]=0,0,COUNTIFS([Realisasi.aktif],[kunci],[Realisasi.nSalah],">0"))`],
      ['nP', 'n periksa', 0, `IF([nR]=0,0,COUNTIFS([Realisasi.aktif],[kunci],[Realisasi.nPeriksa],">0"))`],
      ['peny', 'penyulang', 0, `IF([isi]=0,"",IF([bA]=0,"Aset tidak terdaftar",INDEX([Aset.peny],[bA])))`]
    ],
    realisasi: [
      ['hasil', 'Hasil Validasi', 20, `IF([isi]=0,"",IF([kurang]<>"","Lengkapi isian",IF([nSalah]>0,"Tidak sesuai",IF(LEFT([cJml],6)="KURANG","Sebagian dikerjakan",IF([nPeriksa]>0,"Perlu diperiksa","Valid")))))`],
      ['alasan', 'Alasan', 70, `IF([isi]=0,"",IF([kurang]<>"",[kurang],IF(@ALASAN="","Semua pemeriksaan lolos",@ALASAN)))`],
      ['cTem', 'Cek No Temuan', 24, `IF([isi]=0,"",IF([kT]="","SALAH: Realisasi tanpa nomor temuan",IF([bT]=0,"SALAH: No temuan tidak ada di sheet Temuan","OK")))`],
      ['cAset', 'Cek ID Aset', 24, `IF([isi]=0,"",IF([bT]>0,IF([bA]=0,"SALAH: ID aset temuan tidak ada atau belum lengkap di sheet Aset",IF([kA]="","PERIKSA: ID aset realisasi kosong",IF([kA]=INDEX([Temuan.kA],[bT]),"OK","SALAH: ID aset realisasi "&TRIM([aset])&", padahal temuan di "&INDEX([Temuan.aset],[bT])))),IF([kA]="","SALAH: ID aset realisasi kosong",IF([bA]=0,"SALAH: ID aset tidak ada atau belum lengkap di sheet Aset","OK"))))`],
      ['cLok', 'Cek Lokasi ke Temuan', 24, `IF([isi]=0,"",IF([bT]=0,"-",IF([dT]="","PERIKSA: Koordinat temuan atau realisasi kosong atau tidak benar",IF([dT]>{tolPohon},"SALAH: Pekerjaan berjarak "&ROUND([dT],0)&" m dari titik temuan, batas "&{tolPohon}&" m","OK"))))`],
      ['cTgl', 'Cek Tanggal', 24, `IF([isi]=0,"",IF(NOT(ISNUMBER([tgl])),"-",IF(IF([bT]>0,INT([tgl])<INDEX([Temuan.tgl2],[bT]),FALSE),"SALAH: Tanggal realisasi sebelum tanggal temuan",IF(INT([tgl])>TODAY(),"PERIKSA: Tanggal realisasi di masa depan",IF([bT]=0,"OK",IF(INT([tgl])>N(INDEX([Temuan.due],[bT])),"INFO: Dikerjakan "&(INT([tgl])-N(INDEX([Temuan.due],[bT])))&" hari setelah target","OK"))))))`],
      ['cTind', 'Cek Tindakan', 24, `IF([isi]=0,"",IF([bT]=0,"-",IF([tind]=INDEX([Temuan.rek],[bT]),"OK",IF(INDEX([Temuan.rek],[bT])="Tebang","SALAH: ","PERIKSA: ")&"Rekomendasi "&INDEX([Temuan.rek],[bT])&", tetapi dikerjakan "&[tind])))`],
      ['cJml', 'Cek Jumlah', 24, `IF([isi]=0,"",IF(OR([bT]=0,[aktif]=""),"-",IF([total]<INDEX([Temuan.jml],[bT]),"KURANG: Baru "&[total]&" dari "&INDEX([Temuan.jml],[bT])&" pohon dikerjakan",IF([total]>INDEX([Temuan.jml],[bT]),"PERIKSA: Realisasi "&[total]&" pohon, lebih banyak dari temuan "&INDEX([Temuan.jml],[bT])&" pohon","OK"))))`],
      ['cAman', 'Cek Jarak Aman', 24, `IF([isi]=0,"",IF([tind]<>"Pangkas","-",IF(NOT(ISNUMBER([jarak])),"PERIKSA: Jarak setelah pangkas belum diisi",IF([jarak]<0,"PERIKSA: Jarak setelah pangkas tidak benar",IF([jarak]<[min],"SALAH: Jarak setelah pangkas "&ROUND([jarak],2)&" m, kurang dari "&[min]&" m","OK")))))`],
      ['cFoto', 'Cek Foto Sesudah', 24, `IF([isi]=0,"",IF(TRIM([foto])="",IF({wajibFoto}="Ya","PERIKSA: Foto sesudah belum ada","-"),IF(SUMPRODUCT(([Realisasi.kF]=[kF])*([Realisasi.lengkap]=1))-[lengkap]>0,"SALAH: Foto sesudah juga dipakai di realisasi lain","OK")))`],
      ['cIzin', 'Cek Izin', 20, `IF([isi]=0,"",IF(AND({wajibIzin}="Ya",[tind]="Tebang"),IF(TRIM([izin])="","PERIKSA: No izin atau berita acara tebang belum diisi","OK"),"-"))`],
      ['cLok0', 'Cek Lokasi Temuan', 24, `IF([isi]=0,"",IF([bT]=0,"-",INDEX([Temuan.cLok],[bT])))`],
      ['cGanda', 'Cek Temuan Ganda', 24, `IF([isi]=0,"",IF([bT]=0,"-",INDEX([Temuan.cGanda],[bT])))`],
      ['isi', 'isi', 0, `IF(COUNTA([no]:[ket])=0,0,1)`],
      ['kunci', 'kunci', 0, `IF(TRIM([no])="","","#"&UPPER(TRIM([no])))`],
      ['kT', 'kunci temuan', 0, `IF(TRIM([tem])="","","#"&UPPER(TRIM([tem])))`],
      ['kA', 'kunci aset', 0, `IF(TRIM([aset])="","","#"&UPPER(TRIM([aset])))`],
      ['kF', 'kunci foto', 0, `UPPER(TRIM([foto]))`],
      ['bT', 'baris temuan', 0, `IF([kT]="",0,IFERROR(MATCH([kT],[Temuan.kunci],0),0))`],
      ['bA', 'baris aset', 0, `IF([bT]>0,INDEX([Temuan.bA],[bT]),IF([kA]="",0,IFERROR(MATCH([kA],[Aset.kunci],0),0)))`],
      ['kurang', 'kurang', 0, `IF([isi]=0,"",IF([kunci]="","No Realisasi kosong. ",IF(COUNTIF([Realisasi.kunci],[kunci])>1,"No Realisasi ganda. ",""))&IF(ISNUMBER([tgl]),"","Tanggal Realisasi kosong atau bukan tanggal. ")&IF(OR([tind]="Tebang",[tind]="Pangkas"),"","Tindakan harus Tebang atau Pangkas. ")&IF(ISNUMBER([jml]),IF(AND([jml]>0,[jml]=INT([jml])),"","Jumlah Pohon harus bilangan bulat lebih dari 0. "),"Jumlah Pohon kosong atau bukan angka. ")&IF([bT]=0,"",IF(INDEX([Temuan.lengkap],[bT])=1,"","Data temuan ini belum lengkap di sheet Temuan. ")))`],
      ['lengkap', 'lengkap', 0, `IF(AND([isi]=1,[kurang]=""),1,0)`],
      ['aktif', 'temuan aktif', 0, `IF([lengkap]=1,[kT],"")`],
      ['total', 'total', 0, `IF([aktif]="",0,SUMIFS([Realisasi.jml],[Realisasi.aktif],[aktif]))`],
      ['min', 'jarak min', 0, `IF([bA]=0,{minTM},IF(ISNUMBER(SEARCH("TR",INDEX([Aset.teg],[bA]))),{minTR},{minTM}))`],
      ['dT', 'jarak temuan', 0, `IF([bT]=0,"",IF(OR(INDEX([Temuan.lat2],[bT])=999,NOT(ISNUMBER([lat])),NOT(ISNUMBER([lng]))),"",IF(AND([lat]>=-11.5,[lat]<=6.5,[lng]>=94.5,[lng]<=141.5),@D(INDEX([Temuan.lat2],[bT])|INDEX([Temuan.lng2],[bT])|[lat]|[lng]),"")))`],
      ['nSalah', 'n salah', 0, `COUNTIF([cTem]:[cGanda],"SALAH*")`],
      ['nPeriksa', 'n periksa', 0, `COUNTIF([cTem]:[cGanda],"PERIKSA*")`]
    ]
  };
  // urutan alasan: dari pemeriksaan yang paling menentukan
  const pesanCek = ['cTem', 'cAset', 'cLok', 'cTgl', 'cTind', 'cAman', 'cFoto', 'cJml', 'cIzin', 'cLok0', 'cGanda'].map(k => `IF(ISNUMBER(FIND(": ",[${k}])),MID([${k}],FIND(": ",[${k}])+2,200)&". ","")`).join('&');
  const semuaKol = t => [...F[t].cols.map(c => c.k), ...RUMUS[t].map(x => x[0])];
  const POS = {}; for (const t of Object.keys(F)) POS[t] = Object.fromEntries(semuaKol(t).map((k, i) => [k, colL(i)]));
  function rumus(t, f, NN) {
    f = f.replace(/@ALASAN/g, pesanCek).replace(/@D\((.*?)\|(.*?)\|(.*?)\|(.*?)\)(?=[),])/g, '2*6371008.8*ASIN(SQRT(SIN(RADIANS($3-$1)/2)^2+COS(RADIANS($1))*COS(RADIANS($3))*SIN(RADIANS($4-$2)/2)^2))');
    f = f.replace(/\{(\w+)\}/g, (_, k) => AK[k]).replace(/\[(Aset|Temuan|Realisasi)\.(\w+)\]/g, (_, S, k) => { const u = S.toLowerCase(), L = POS[u][k]; if (!L) throw new Error(S + '.' + k); return `${u === t ? '' : S + '!'}$${L}$2:$${L}$${NN[u]}`; });
    f = f.replace(/\[(\^?)(\w+)\]/g, (_, up, k) => { const L = POS[t][k]; if (!L) throw new Error(t + '.' + k); return `$${L}${up ? '\u0001' : '\u0002'}`; });
    return r => f.replaceAll('\u0001', r - 1).replaceAll('\u0002', r);
  }
  const WRN = { 'Valid': ['FFD5F0E0', 'FF0B5A33'], 'Perlu diperiksa': ['FFFCEBC2', 'FF6B4A00'], 'Tidak sesuai': ['FFFAD4CE', 'FF8E1F10'], 'Sebagian dikerjakan': ['FFD6E6F7', 'FF1B4A7E'], 'Belum dikerjakan': ['FFE4E9E7', 'FF45544F'], 'Lengkapi isian': ['FFEBDDF5', 'FF5A2C7A'] };
  const gaya = ([b, f]) => ({ fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: b } }, font: { color: { argb: f } } });
  function pasangRumus(ws, t, NN) {
    const n0 = F[t].cols.length, N = NN[t];
    RUMUS[t].forEach(([k, l, w, f, fmt], i) => {
      const n = n0 + i + 1, h = ws.getRow(1).getCell(n), col = ws.getColumn(n), g = rumus(t, f, NN);
      h.value = w ? l : 'bantu: ' + l;
      h.font = { ...AR, bold: true, color: { argb: 'FFFFFFFF' } }; h.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4E89' } }; h.alignment = { vertical: 'middle', wrapText: true };
      if (w) { col.width = w; h.note = 'Kolom rumus, terisi otomatis. Jangan diisi atau dihapus.'; } else col.hidden = true;
      for (let r = 2; r <= N; r++) { const c = ws.getRow(r).getCell(n); c.value = { formula: g(r) }; c.numFmt = fmt || 'General'; if (w) c.font = AR; }
    });
    const P = POS[t];
    if (t === 'aset') { ws.addConditionalFormatting({ ref: `${P.cek}2:${P.cek}${N}`, rules: [{ type: 'expression', priority: 1, formulae: [`AND($${P.cek}2<>"",$${P.cek}2<>"OK")`], style: gaya(WRN['Tidak sesuai']) }] }); return; }
    const st = Object.entries(WRN).map(([s, w], i) => ({ type: 'expression', priority: i + 1, formulae: [`$${P.hasil}2="${s}"`], style: gaya(w) }));
    ws.addConditionalFormatting({ ref: `A2:A${N}`, rules: st }); ws.addConditionalFormatting({ ref: `${P.hasil}2:${P.hasil}${N}`, rules: st.map(x => ({ ...x, priority: x.priority + 10 })) });
    const a = t === 'temuan' ? P.cAset : P.cTem, b = P.cGanda;
    ws.addConditionalFormatting({ ref: `${a}2:${b}${N}`, rules: [['SALAH', 'Tidak sesuai'], ['PERIKSA', 'Perlu diperiksa'], ['KURANG', 'Sebagian dikerjakan']].map(([p, s], i) => ({ type: 'expression', priority: 21 + i, formulae: [`LEFT(${a}2,${p.length})="${p}"`], style: gaya(WRN[s]) })) });
  }
  function rekapSheet(ws, NN, awal) {
    const rg = (t, k) => `${F[t].nama}!$${POS[t][k]}$${awal}:$${POS[t][k]}$${NN[t]}`, S = Object.keys(WRN);
    const isi = (r, c, v, o = {}) => { const x = ws.getCell(r, c); x.value = v; x.font = { ...AR, ...o.font }; if (o.fmt) x.numFmt = o.fmt; if (o.al) x.alignment = o.al; return x; };
    const kepala = (r, L) => L.forEach((l, i) => { const x = isi(r, i + 1, l, { font: { bold: true, color: { argb: 'FFFFFFFF' } }, al: { wrapText: true, vertical: 'middle' } }); x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HD[2] } }; });
    const f = s => ({ formula: s });
    ws.getColumn(1).width = 30; for (let i = 2; i <= 9; i++) ws.getColumn(i).width = 15;
    isi(1, 1, 'Rekap validasi ROW pohon', { font: { bold: true, size: 16, color: { argb: 'FF00463C' } } }); ws.getRow(1).height = 26;
    isi(2, 1, 'Terhitung otomatis dari sheet Temuan dan Realisasi. Baris contoh tidak ikut dihitung.');
    kepala(4, ['Hasil', 'Temuan', 'Realisasi']);
    S.forEach((s, i) => { isi(5 + i, 1, s).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: WRN[s][0] } }; isi(5 + i, 2, f(`COUNTIF(${rg('temuan', 'hasil')},A${5 + i})`)); isi(5 + i, 3, s === 'Belum dikerjakan' ? '-' : f(`COUNTIF(${rg('realisasi', 'hasil')},A${5 + i})`), { al: { horizontal: 'right' } }); });
    isi(11, 1, 'Jumlah', { font: { bold: true } }); isi(11, 2, f('SUM(B5:B10)'), { font: { bold: true } }); isi(11, 3, f('SUM(C5:C10)'), { font: { bold: true } });
    kepala(13, ['Pohon', 'Temuan', 'Sudah valid', '% valid']);
    TINDAKAN.forEach((k, i) => { const r = 14 + i; isi(r, 1, k); isi(r, 2, f(`SUMIFS(${rg('temuan', 'jml')},${rg('temuan', 'rek')},A${r},${rg('temuan', 'lengkap')},1)`)); isi(r, 3, f(`SUMIFS(${rg('temuan', 'jml')},${rg('temuan', 'rek')},A${r},${rg('temuan', 'hasil')},"Valid")`)); isi(r, 4, f(`IF(B${r}=0,0,C${r}/B${r})`), { fmt: '0%' }); });
    kepala(17, ['Penyulang', ...S, 'Jumlah', '% valid']); ws.getRow(17).height = 30;
    for (let i = 0; i < 40; i++) {
      const r = 18 + i, a = `Aset!$${POS.aset.urut}$2:$${POS.aset.urut}$${NN.aset}`;
      isi(r, 1, f(i ? `IFERROR(INDEX(Aset!$${POS.aset.peny}$2:$${POS.aset.peny}$${NN.aset},MATCH(${i},${a},0)),"")` : '"Aset tidak terdaftar"'));
      S.forEach((s, j) => isi(r, j + 2, f(`IF($A${r}="","",COUNTIFS(${rg('temuan', 'peny')},$A${r},${rg('temuan', 'hasil')},${colL(j + 1)}$17))`)));
      isi(r, 8, f(`IF($A${r}="","",SUM(B${r}:G${r}))`)); isi(r, 9, f(`IF($A${r}="","",IF(H${r}=0,0,B${r}/H${r}))`), { fmt: '0%' });
    }
    isi(3, 1, f(`IF(OR(${Object.keys(F).map(t => `COUNTA(${F[t].nama}!$A:$A)>COUNTA(${F[t].nama}!$A$1:$A$${NN[t]})`).join(',')}),"PERHATIAN: ada data di bawah batas baris rumus, data itu belum divalidasi. Salin rumus ke bawah atau pakai aplikasi.","")`), { font: { bold: true, color: { argb: 'FF8E1F10' } } });
    ws.views = [{ showGridLines: false }];
  }
  const BATAS = { aset: 5001, temuan: 2001, realisasi: 2001 };
  function buildTemplate(E, D, cfg) {
    cfg = { ...CFG, ...cfg };
    const NN = {}; for (const t of Object.keys(F)) NN[t] = Math.max(BATAS[t], (D?.[t]?.length || 0) + 501);
    const wb = new E.Workbook(); wb.calcProperties.fullCalcOnLoad = true;
    const p = wb.addWorksheet('Petunjuk', { views: [{ showGridLines: false }] });
    p.getColumn(1).width = 26; p.getColumn(2).width = 16; p.getColumn(3).width = 88;
    const line = (a, b, c, st) => { const r = p.addRow([a, b, c]); r.eachCell(x => { x.font = { ...AR, ...st }; x.alignment = { wrapText: true, vertical: 'top' }; }); return r; };
    const full = (s, st) => { const r = line(s, null, null, st); p.mergeCells(r.number, 1, r.number, 3); return r; };
    full('Template data validasi ROW pohon', { bold: true, size: 16, color: { argb: 'FF00463C' } }).height = 26;
    full('Isi sheet Aset, Temuan, dan Realisasi. Hasil validasi langsung muncul di kolom berjudul biru.');
    p.addRow([]);
    full('Cara mengisi', { bold: true, size: 12 });
    ['1. Isi sheet Aset lebih dulu. ID Aset adalah taging yang menghubungkan ketiga sheet.',
      '2. Isi sheet Temuan. Pilih ID Aset dari daftar. Satu baris untuk satu lokasi dan satu jenis tindakan.',
      '3. Isi sheet Realisasi setelah pekerjaan selesai. Hasil Validasi dan Alasan di baris itu langsung terisi.',
      D ? '4. Tambahkan data baru di baris kosong pertama.' : '4. Mulai mengisi dari baris 3. Baris 2 adalah contoh berwarna abu-abu dan tidak ikut direkap.',
      '5. Jangan mengubah judul kolom, dan jangan mengisi kolom berjudul biru. Isinya rumus.',
      '6. Saat memindahkan data, pakai salin lalu tempel nilai. Jangan potong (cut), karena rumus bisa bergeser.',
      `7. Rumus terpasang untuk ${nf(NN.aset - 1)} aset, ${nf(NN.temuan - 1)} temuan, dan ${nf(NN.realisasi - 1)} realisasi.`,
      '8. Sesuaikan batas jarak dan target hari di sheet Aturan. Rekap per penyulang ada di sheet Rekap.',
      '9. Data di file ini bisa dimasukkan ke aplikasi lewat tab Data. Dari Google Sheet, pakai tombol Ambil dari Google Sheet atau unduh dulu sebagai .xlsx.',
      '10. Aplikasi memakai aturan di tab Aturan miliknya sendiri, jadi samakan angkanya dengan sheet Aturan.'].forEach(s => full(s));
    p.addRow([]);
    full('Arti Hasil Validasi', { bold: true, size: 12 });
    [['Valid', 'Semua pemeriksaan lolos.'], ['Perlu diperiksa', 'Data kurang lengkap atau ada kejanggalan ringan, misalnya foto sesudah kosong.'], ['Tidak sesuai', 'Ada pertentangan data, misalnya aset berbeda, lokasi terlalu jauh, atau jarak aman belum tercapai.'], ['Sebagian dikerjakan', 'Jumlah pohon yang dikerjakan masih kurang dari temuan.'], ['Belum dikerjakan', 'Temuan belum punya realisasi.'], ['Lengkapi isian', 'Kolom wajib kosong, salah format, atau nomornya ganda. Baris belum divalidasi.']].forEach(([a, b]) => { const c = line(a, null, b).getCell(1); c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: WRN[a][0] } }; c.font = { ...AR, bold: true, color: { argb: WRN[a][1] } }; });
    p.addRow([]);
    full('Warna judul kolom', { bold: true, size: 12 });
    [[HD[2], 'Wajib', 'Bertanda *.'], [HD[1], 'Dianjurkan', 'Dipakai validasi. Jika kosong, hasilnya bisa menjadi Perlu diperiksa atau Tidak sesuai, atau memakai nilai bawaan.'], [HD[0], 'Opsional', 'Tidak memengaruhi hasil, kecuali aturan izin diaktifkan.'], ['FF1D4E89', 'Rumus', 'Terisi otomatis. Jangan diisi.']].forEach(([k, a, b]) => {
      const r = line(a, null, b); r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: k } }; r.getCell(1).font = { ...AR, bold: true, color: { argb: 'FFFFFFFF' } };
    });
    for (const t of Object.keys(F)) {
      p.addRow([]);
      full(`Sheet ${F[t].nama}: ${F[t].judul.toLowerCase()}`, { bold: true, size: 12 });
      F[t].cols.forEach(c => line(c.l, { 2: 'Wajib', 1: 'Dianjurkan', 0: 'Opsional' }[c.req], c.h));
    }
    for (const t of Object.keys(F)) pasangRumus(dataSheet(wb, t, D?.[t], !D, NN[t], NN), t, NN);
    rekapSheet(wb.addWorksheet('Rekap'), NN, D ? 2 : 3);
    const at = wb.addWorksheet('Aturan', { views: [{ showGridLines: false }] });
    at.getColumn(1).width = 50; at.getColumn(2).width = 14; at.getColumn(3).width = 60;
    at.addRow(['Batas validasi']).getCell(1).font = { ...AR, bold: true, size: 14 };
    at.addRow(['Ubah hanya sel kuning. Nilai awal adalah asumsi aplikasi, sesuaikan dengan ketentuan unit Anda.']).getCell(1).font = AR;
    at.addRow([]);
    ATUR.forEach(([k, l]) => { const b = typeof cfg[k] === 'boolean', r = at.addRow([l, b ? (cfg[k] ? 'Ya' : 'Tidak') : cfg[k]]); r.eachCell(c => { c.font = AR; }); const c = r.getCell(2); c.font = { ...AR, color: { argb: 'FF0000FF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF6B8' } }; c.alignment = { horizontal: 'right' };
      c.dataValidation = b ? { type: 'list', allowBlank: false, showErrorMessage: true, formulae: ['"Ya,Tidak"'] } : { type: 'decimal', operator: 'greaterThanOrEqual', allowBlank: false, showErrorMessage: true, formulae: [0] }; });
    const ref = wb.addWorksheet('Referensi');
    headRow(ref, [{ l: 'Tindakan', w: 16 }, { l: 'Prioritas', w: 16 }, { l: 'Tegangan', w: 16 }, { l: 'Jenis Aset', w: 20 }].map(c => ({ ...c, req: 1 })));
    for (let i = 0; i < 5; i++) ref.addRow([TINDAKAN[i], PRIORITAS[i], TEGANGAN[i], JENIS[i]]).eachCell(c => { c.font = AR; });
    wb.eachSheet(w => { w.pageSetup = { paperSize: 9, orientation: w === p ? 'portrait' : 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }; });
    return wb;
  }
  function buildReport(E, V, cfg, today) {
    const wb = new E.Workbook(), k = wb.addWorksheet('Rekap'), n = V.length + 1;
    const cols = [['No Temuan / Realisasi', 22], ['Penyulang', 22], ['ID Aset', 18], ['Rekomendasi', 14], ['Prioritas', 11], ['Tanggal Temuan', 14], ['Target Selesai', 14], ['Pohon Temuan', 10], ['No Realisasi', 24], ['Tanggal Realisasi', 14], ['Tindakan', 13], ['Pohon Dikerjakan', 12], ['Jarak Temuan ke Aset (m)', 14], ['Jarak Realisasi ke Temuan (m)', 16], ['Hasil Akhir', 20], ['Hasil Otomatis', 20], ['Hari Terlambat', 11], ['Keputusan', 14], ['Verifikator', 18], ['Catatan Verifikator', 30], ['Temuan Validasi', 90]].map(([l, w]) => ({ l, w, req: 2 }));
    const d = s => s ? new Date(s + 'T00:00:00Z') : null;
    const ws = wb.addWorksheet('Hasil validasi'); headRow(ws, cols); cols.forEach((c, i) => { ws.getRow(1).getCell(i + 1).value = c.l; });
    for (const o of V) {
      const r = ws.addRow([o.no, o.peny, o.t?.aset || o.R[0]?.aset || '', o.t?.rek || '', o.t ? o.t.prio || 'Sedang' : '', d(o.t?.tgl), d(o.due), o.t?.jml ?? null, o.R.map(x => x.no).join(', '), d(o.R.at(-1)?.tgl), [...new Set(o.R.map(x => x.tind))].join(', '), o.R.length ? o.kerja : 0, o.dA == null ? null : Math.round(o.dA), o.dR == null ? null : Math.round(o.dR), ST[o.st], ST[o.auto], o.telat || null, o.put ? (o.usang ? 'Perlu diputus ulang' : o.put.p === 'setuju' ? 'Disetujui' : 'Ditolak') : '', o.put?.oleh || '', o.put?.cat || '', alasan(o).map(c => c.s).join('; ')]);
      r.eachCell(c => { c.font = AR; c.alignment = { vertical: 'top', wrapText: true }; }); [6, 7, 10].forEach(i => { r.getCell(i).numFmt = 'dd/mm/yyyy'; });
    }
    ws.autoFilter = { from: 'A1', to: { row: 1, column: cols.length } };
    k.getColumn(1).width = 34; for (let i = 2; i < 9; i++) k.getColumn(i).width = 15;
    k.addRow(['Rekap validasi ROW pohon']).font = { ...AR, bold: true, size: 14 };
    k.addRow([`Dibuat ${tglId(today)}. Batas: temuan ke aset ${cfg.tolAset} m, realisasi ke temuan ${cfg.tolPohon} m, jarak aman SUTM ${cfg.minTM} m, SUTR ${cfg.minTR} m.`]).font = AR;
    k.addRow([]);
    const hdr = k.addRow(['Penyulang', ...Object.values(ST), 'Jumlah', '% valid']); hdr.eachCell(c => { c.font = { ...AR, bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HD[2] } }; c.alignment = { wrapText: true, vertical: 'middle' }; });
    const names = [...new Set(V.map(o => o.peny))].sort(), sts = Object.keys(ST);
    names.forEach((p, i) => {
      const r = 5 + i, cnt = s => V.filter(o => o.peny === p && o.st === s).length, tot = V.filter(o => o.peny === p).length;
      k.addRow([p, ...sts.map((s, j) => ({ formula: `COUNTIFS('Hasil validasi'!$B$2:$B$${n},$A${r},'Hasil validasi'!$O$2:$O$${n},${colL(j + 1)}$4)`, result: cnt(s) })), { formula: `SUM(B${r}:F${r})`, result: tot }, { formula: `IF(G${r}=0,0,B${r}/G${r})`, result: tot ? cnt('valid') / tot : 0 }]).eachCell(c => { c.font = AR; });
      k.getCell(r, 8).numFmt = '0%';
    });
    if (names.length) {
      const e = 4 + names.length, r = e + 1, all = s => V.filter(o => o.st === s).length;
      k.addRow(['Jumlah', ...sts.map((s, j) => ({ formula: `SUM(${colL(j + 1)}5:${colL(j + 1)}${e})`, result: all(s) })), { formula: `SUM(G5:G${e})`, result: V.length }, { formula: `IF(G${r}=0,0,B${r}/G${r})`, result: V.length ? all('valid') / V.length : 0 }]).eachCell(c => { c.font = { ...AR, bold: true }; });
      k.getCell(r, 8).numFmt = '0%';
    }
    k.views = [{ state: 'frozen', ySplit: 4 }];
    return wb;
  }

  /* ---------- data contoh (rekaan) ---------- */
  function example(today) {
    const D = { aset: [], temuan: [], realisasi: [] }, m = 1 / 111195, ago = n => addDay(today, -n);
    [['Contoh Pantai', 'PTI', -2.5342, 140.7120, 20, 42], ['Contoh Bukit', 'BKT', -2.5405, 140.7020, 38, -22], ['Contoh Kota', 'KTA', -2.5468, 140.7060, 8, 45]].forEach(([p, c, la, ln, dy, dx]) => {
      for (let i = 1; i <= 12; i++) D.aset.push({ id: `${c}-${pad(i)}`, jenis: c === 'KTA' && i > 8 ? 'Tiang TR' : 'Tiang TM', teg: c === 'KTA' && i > 8 ? 'SUTR' : 'SUTM', ulp: 'ULP Contoh', peny: p, seksi: `Section ${i > 6 ? 2 : 1}`, lat: +(la + (dy * i + 14 * Math.sin(i)) * m).toFixed(6), lng: +(ln + (dx * i + 10 * Math.cos(i)) * m).toFixed(6) });
    });
    const J = ['Ketapang', 'Mangga', 'Trembesi', 'Bambu', 'Kelapa', 'Matoa'];
    // aset, umur temuan, jumlah, rekomendasi, prioritas, perubahan realisasi (null = belum dikerjakan)
    const S = [['PTI-01', 40, 2, 'Pangkas', 'Tinggi', {}], ['PTI-03', 38, 1, 'Tebang', 'Tinggi', {}], ['PTI-04', 36, 3, 'Pangkas', 'Sedang', { jarak: 1.2 }], ['PTI-06', 30, 4, 'Pangkas', 'Sedang', { jml: 2 }], ['PTI-08', 25, 2, 'Pangkas', 'Sedang', {}], ['PTI-10', 12, 1, 'Tebang', 'Tinggi', null], ['PTI-11', 5, 2, 'Pangkas', 'Rendah', null],
      ['BKT-01', 42, 5, 'Tebang', 'Tinggi', { geser: 180 }], ['BKT-02', 41, 2, 'Pangkas', 'Sedang', {}], ['BKT-04', 33, 1, 'Tebang', 'Sedang', { tind: 'Pangkas', jarak: 3 }], ['BKT-05', 31, 3, 'Pangkas', 'Sedang', {}], ['BKT-07', 28, 2, 'Pangkas', 'Tinggi', { foto: undefined }], ['BKT-09', 16, 6, 'Pangkas', 'Tinggi', null], ['BKT-12', 9, 1, 'Tebang', 'Sedang', {}],
      ['KTA-02', 39, 2, 'Pangkas', 'Sedang', {}], ['KTA-03', 35, 1, 'Pangkas', 'Sedang', { aset: 'KTA-07' }], ['KTA-05', 26, 2, 'Pangkas', 'Rendah', {}], ['KTA-08', 24, 3, 'Pangkas', 'Sedang', { jml: 5 }], ['KTA-10', 20, 2, 'Pangkas', 'Sedang', { jarak: 0.9 }], ['KTA-99', 18, 1, 'Pangkas', 'Sedang', {}]];
    S.forEach(([a, u, n, rek, prio, ch], i) => {
      const s = D.aset.find(x => x.id === a) || { lat: -2.5461, lng: 140.7092 }, no = `TM-${String(i + 1).padStart(3, '0')}`;
      const t = { no, tgl: ago(u), aset: a, pohon: J[i % 6], jml: n, rek, prio, jarak: 0.4 + (i % 5) * 0.3, lat: +(s.lat - (6 + i % 7) * m).toFixed(6), lng: +(s.lng + (5 + i % 9) * m).toFixed(6), petugas: 'Petugas contoh', foto: `IMG_${1000 + i}.jpg` };
      t.jarak = +t.jarak.toFixed(1); D.temuan.push(t);
      if (ch) {
        const { geser = 4, ...c } = ch;
        const r = { no: `RL-${String(D.realisasi.length + 1).padStart(3, '0')}`, tem: no, aset: a, tgl: addDay(t.tgl, prio === 'Tinggi' ? 4 : 7), tind: rek, jml: n, lat: +(t.lat + geser * 0.7 * m).toFixed(6), lng: +(t.lng + geser * 0.7 * m).toFixed(6), regu: 'Regu contoh', foto0: `IMG_${2000 + i}.jpg`, foto: `IMG_${3000 + i}.jpg`, ...c };
        if (r.tind === 'Pangkas' && r.jarak === undefined) r.jarak = 3;
        if (r.foto === undefined) delete r.foto;
        D.realisasi.push(r);
      }
    });
    const x = D.aset.find(a => a.id === 'PTI-12');
    D.realisasi.push({ no: 'RL-099', tem: 'TM-120', aset: 'PTI-12', tgl: ago(10), tind: 'Tebang', jml: 2, lat: x.lat, lng: x.lng, regu: 'Regu contoh', foto: 'IMG_3099.jpg' });
    return D;
  }

  G.ROW = { F, GARIS, CFG, ST, nk, conv, cleanRow, parseMatrix, petaAwal, dariPeta, parseCsv, wsMatrix, dist, validate, alasan, buildTemplate, buildReport, example, tglId, nf, mt, addDay };
})(globalThis);
