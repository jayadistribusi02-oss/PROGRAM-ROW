/* Pembaca file peta: KML, KMZ, File Geodatabase Esri (.gdb di dalam ZIP atau folder), dan GDB Garmin MapSource/BaseCamp.
   GEO.baca([{ nama, buf }]) mengembalikan { lapis: [{ nama, kolom, baris, lain }], salah: [] }.
   Tiap baris adalah objek { kolom: nilai } ditambah kolom LAT dan LNG dalam WGS84. */
(function (G) {
  const GARIS = Symbol.for('garis'), LAT = 'Latitude (titik peta)', LNG = 'Longitude (titik peta)', MAKS = 600e6;
  const galat = s => Object.assign(new Error(s), { ramah: true });
  const utf8 = new TextDecoder('utf-8'), utf16 = new TextDecoder('utf-16le');

  /* ---------- ZIP ---------- */
  async function unzip(buf, pilih) {
    const d = new DataView(buf), out = [];
    let e = buf.byteLength - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw galat('file ZIP atau KMZ rusak');
    const n = d.getUint16(e + 10, true); let p = d.getUint32(e + 16, true), total = 0;
    if (n === 0xffff || p === 0xffffffff) throw galat('ZIP64 belum didukung, buat ZIP yang lebih kecil');
    for (let i = 0; i < n; i++) {
      if (d.getUint32(p, true) !== 0x02014b50) throw galat('file ZIP atau KMZ rusak');
      const flag = d.getUint16(p + 8, true), cara = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), us = d.getUint32(p + 24, true), a = d.getUint16(p + 28, true), b = d.getUint16(p + 30, true), c = d.getUint16(p + 32, true), o = d.getUint32(p + 42, true);
      const nama = utf8.decode(new Uint8Array(buf, p + 46, a)).replace(/\\/g, '/'); p += 46 + a + b + c;
      if (nama.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(nama) || !pilih(nama)) continue;
      if (flag & 1) throw galat('ZIP memakai kata sandi');
      if ((total += us) > MAKS) throw galat('isi ZIP terlalu besar');
      const s = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true), raw = new Uint8Array(buf, s, cs);
      if (cara === 0) out.push({ nama, buf: raw.slice().buffer });
      else if (cara === 8) {
        if (!G.DecompressionStream) throw galat('browser ini belum bisa membuka ZIP, perbarui browser atau pakai KML');
        out.push({ nama, buf: await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() });
      } else throw galat('jenis kompresi ZIP tidak didukung');
    }
    return out;
  }

  /* ---------- geometri: satu titik wakil per objek ---------- */
  function wakil(jenis, parts) { // parts: [[ [x,y], ... ], ...]
    const P = parts.find(p => p.length); if (!P) return null;
    if (jenis === 'titik') return P[0];
    if (jenis === 'bidang') { let a = 1 / 0, b = -1 / 0, c = 1 / 0, d = -1 / 0; for (const [x, y] of P) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [(a + b) / 2, (c + d) / 2]; }
    const L = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); let s = L.reduce((x, y) => x + y, 0) / 2;
    for (let i = 0; i < L.length; i++) { if (s <= L[i] && L[i]) { const f = s / L[i]; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; } s -= L[i]; }
    return P[0];
  }
  const tglLokal = d => isNaN(d) ? undefined : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bulat = v => +v.toFixed(7);

  // ruas berurutan yang ujungnya bertemu disatukan, lalu disandikan ringkas (6 desimal)
  function sandi(P) {
    const J = []; for (const p of P) { if (p.length < 2) continue; const a = J.at(-1), u = a?.at(-1); if (u && Math.abs(u[0] - p[0][0]) < 2e-7 && Math.abs(u[1] - p[0][1]) < 2e-7) a.push(...p.slice(1)); else J.push([...p]); }
    let m = 0; const R = Math.PI / 180;
    const g = J.map(p => { let o = '', a = 0, b = 0; const t = v => { v = v < 0 ? -v * 2 - 1 : v * 2; while (v >= 32) { o += String.fromCharCode(32 + v % 32 + 63); v = Math.floor(v / 32); } o += String.fromCharCode(v + 63); };
      p.forEach(([x, y], i) => { if (i) m += Math.hypot((x - p[i - 1][0]) * Math.cos(y * R), y - p[i - 1][1]) * R * 6371008.8; const A = Math.round(y * 1e6), B = Math.round(x * 1e6); t(A - a); t(B - b); a = A; b = B; }); return o; });
    const L = J.reduce((a, b) => b.length > a.length ? b : a, []); return { g, m: Math.round(m), L };
  }

  /* ---------- KML ---------- */
  const tebak = s => /realisasi|sudah.?(tebang|pangkas)|hasil.?(tebang|pangkas)/i.test(s) ? 'realisasi' : /temuan|pohon|inspeksi|\brow\b/i.test(s) ? 'temuan' : /aset|asset|tag+ing|tiang|gardu|sutm|sutr|\bjtm\b|\bjtr\b|jaringan|penyulang|feeder/i.test(s) ? 'aset' : '';
  function kml(txt, file) {
    const doc = new DOMParser().parseFromString(txt.replace(/^\uFEFF/, ''), 'text/xml');
    if (!doc.documentElement || doc.getElementsByTagName('parsererror').length) throw galat('isi KML rusak atau tidak lengkap');
    const all = (el, n) => [...el.getElementsByTagNameNS('*', n)], anak = (el, n) => [...el.children].find(c => c.localName === n), teks = el => el ? el.textContent.trim() : '';
    const PM = all(doc, 'Placemark');
    if (!PM.length) throw galat(all(doc, 'NetworkLink').length ? 'KML hanya berisi tautan ke data lain, simpan isinya sebagai KMZ dulu' : 'KML tidak berisi titik atau garis');
    const nm = new Map(); // nama field pada Schema bisa punya judul sendiri
    for (const f of all(doc, 'SimpleField')) { const dn = teks(anak(f, 'displayName')); if (dn) nm.set(f.getAttribute('name'), dn); }
    const xy = s => s.trim().split(/\s+/).map(t => t.split(',').map(Number)).filter(q => Number.isFinite(q[0]) && Number.isFinite(q[1]));
    const K = new Map();
    for (const p of PM) {
      const b = {}, jalur = []; for (let q = p.parentElement; q; q = q.parentElement) if (q.localName === 'Folder' || q.localName === 'Document') { const s = teks(anak(q, 'name')); if (s) jalur.unshift(s); }
      b.Nama = teks(anak(p, 'name'));
      const des = teks(anak(p, 'description'));
      if (/<\w+[^>]*>/.test(des)) { // tabel atribut hasil ekspor ArcGIS atau QGIS
        const D = new DOMParser().parseFromString(des.replace(/<br\s*\/?>/gi, '\n'), 'text/html');
        for (const tr of D.querySelectorAll('tr')) if (tr.cells.length === 2 && !tr.querySelector('table')) { const k = tr.cells[0].textContent.trim().replace(/:$/, ''); if (k && k.length < 60) b[k] ??= tr.cells[1].textContent.trim().replace(/^<null>$/i, ''); }
        const sisa = D.body.textContent.trim(); pasangan(sisa, b); if (!D.querySelector('table')) b.Keterangan = sisa;
      } else { pasangan(des, b); b.Keterangan = des; }
      for (const s of all(p, 'SimpleData')) { const k = s.getAttribute('name'); b[nm.get(k) || k] = teks(s); }
      for (const s of all(p, 'Data')) b[teks(anak(s, 'displayName')) || s.getAttribute('name')] = teks(anak(s, 'value'));
      const w = all(p, 'when')[0] || all(p, 'begin')[0]; if (w) { const s = teks(w); b.Tanggal ??= /T.*(Z|[+-]\d\d:?\d\d)$/.test(s) ? tglLokal(new Date(s)) ?? s.slice(0, 10) : s.slice(0, 10); } // jam UTC dijadikan tanggal setempat
      if (jalur.length) b.Folder = jalur.at(-1);
      let g = null, jenis = 'titik';
      const ttk = n => all(p, n).map(el => xy(teks(all(el, 'coordinates')[0]))), T = ttk('Point'), LN = ttk('LineString');
      if (T.length) g = wakil('titik', T);
      else if (LN.length) { const s = sandi(LN); jenis = 'garis'; g = wakil('garis', [s.L]); if (s.g.length) b[GARIS] = { g: s.g, m: s.m }; }
      else { const B = ttk('Polygon'); if (B.length) { jenis = 'bidang'; g = wakil('bidang', B); } }
      if (g) { b[LNG] = bulat(g[0]); b[LAT] = bulat(g[1]); }
      const t = jalur.slice().reverse().map(tebak).find(Boolean) || '', k = t || '-';
      if (!K.has(k)) K.set(k, { nama: file, folder: new Set(), t, baris: [], lain: 0 });
      const L = K.get(k); L.baris.push(b); if (jenis !== 'titik') L.lain++; L.folder.add(jalur.at(-1) || '');
    }
    return [...K.values()].map(L => ({ nama: K.size > 1 ? `${file}, folder ${[...L.folder].filter(Boolean).slice(0, 3).join(', ') || 'utama'}` : file, tebakan: L.t || tebak(file), baris: L.baris, lain: L.lain }));
  }
  function pasangan(s, b) { for (const l of s.split(/\n/)) { const m = l.match(/^\s*([A-Za-z][\w .\/()-]{1,40}?)\s*[:=]\s*(.+?)\s*$/); if (m && !/^https?$/i.test(m[1])) b[m[1]] ??= m[2]; } }

  /* ---------- proyeksi ---------- */
  function proyeksi(wkt) {
    if (!wkt || /^\s*\{/.test(wkt)) return { f: null, tahu: false };
    const num = k => { const m = wkt.match(new RegExp(`PARAMETER\\["${k}",\\s*([-\\d.eE+]+)`, 'i')); return m ? +m[1] : 0; };
    const geser = !/WGS[_ ]?(19)?84|DGN[_ ]?(19)?95|Datum_Geodesi_Nasional|SRGI|ITRF|GRS/i.test((wkt.match(/DATUM\["([^"]+)/i) || [])[1] || '');
    if (/^\s*GEOGCS/i.test(wkt)) return { f: (x, y) => [x, y], tahu: true, geser };
    const pr = (wkt.match(/PROJECTION\["([^"]+)/i) || [])[1] || '', sp = wkt.match(/SPHEROID\["[^"]*",\s*([\d.]+),\s*([\d.]+)/i), a = sp ? +sp[1] : 6378137, fl = sp && +sp[2] ? 1 / +sp[2] : 0, D = 180 / Math.PI;
    const us = [...wkt.matchAll(/UNIT\["[^"]*",\s*([\d.eE+-]+)/gi)], u = us.length ? +us.at(-1)[1] : 1;
    if (/Mercator_Auxiliary_Sphere|Popular_Visualisation/i.test(pr)) return { f: (x, y) => [x * u / a * D, (2 * Math.atan(Math.exp(y * u / a)) - Math.PI / 2) * D], tahu: true, geser };
    if (!/^(Transverse_Mercator|Gauss_Kruger)$/i.test(pr)) return { f: null, tahu: true, nama: pr || 'tidak dikenal' };
    const fe = num('False_Easting'), fn = num('False_Northing'), l0 = num('Central_Meridian') / D, p0 = num('Latitude_Of_Origin') / D, k0 = num('Scale_Factor') || 1, e2 = fl * (2 - fl), ep = e2 / (1 - e2);
    const busur = p => a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * p - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * p) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * p) - (35 * e2 ** 3 / 3072) * Math.sin(6 * p)), m0 = busur(p0);
    return { tahu: true, geser, f: (x, y) => {
      const m = m0 + (y - fn) * u / k0, mu = m / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
      const p = mu + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu) + (1097 * e1 ** 4 / 512) * Math.sin(8 * mu);
      const s = Math.sin(p), c = Math.cos(p), t = Math.tan(p) ** 2, C = ep * c * c, N = a / Math.sqrt(1 - e2 * s * s), Rr = a * (1 - e2) / (1 - e2 * s * s) ** 1.5, d = (x - fe) * u / (N * k0);
      const lat = p - N * Math.tan(p) / Rr * (d ** 2 / 2 - (5 + 3 * t + 10 * C - 4 * C * C - 9 * ep) * d ** 4 / 24 + (61 + 90 * t + 298 * C + 45 * t * t - 252 * ep - 3 * C * C) * d ** 6 / 720);
      const lng = l0 + (d - (1 + 2 * t + C) * d ** 3 / 6 + (5 - 2 * C + 28 * t - 3 * C * C + 8 * ep + 24 * t * t) * d ** 5 / 120) / c;
      return [lng * D, lat * D];
    } };
  }

  /* ---------- File Geodatabase Esri ---------- */
  function tabel(gt, gx) {
    const d = new DataView(gt), B = new Uint8Array(gt), x = new DataView(gx);
    if (d.getInt32(0, true) === 4) throw galat('GDB memakai ObjectID 64-bit dari ArcGIS Pro versi baru, ekspor ulang ke KMZ atau GDB biasa');
    if (d.getInt32(0, true) !== 3 || x.getInt32(0, true) !== 3) throw galat('versi GDB tidak dikenali');
    let p = Number(d.getBigInt64(32, true)) + 4;
    const F = [], lapis = { geom: 0 }; p += 4; const fl = d.getUint32(p, true); lapis.geom = fl & 255; const zAda = !!(fl & 0x80000000), mAda = !!(fl & 0x40000000), u8 = !!(fl & 0x100); p += 4;
    const nf = d.getUint16(p, true); p += 2;
    const st = () => { const n = B[p++]; const s = utf16.decode(B.subarray(p, p + 2 * n)); p += 2 * n; return s; };
    for (let i = 0; i < nf; i++) {
      const f = { nama: st(), alias: st(), t: B[p++] }; let flag;
      if (f.t === 4) { p += 4; flag = B[p++]; const q = [p]; const n = vu(B, q); p = q[0]; if (flag & 4) p += n; }
      else if (f.t === 6) { p += 2; flag = 0; }
      else if (f.t === 7) {
        p++; flag = B[p++]; const n = d.getInt16(p, true); p += 2; f.wkt = utf16.decode(B.subarray(p, p + n)); p += n; const g = B[p++], hm = g & 2, hz = g & 4, dbl = () => { const v = d.getFloat64(p, true); p += 8; return v; };
        f.x0 = dbl(); f.y0 = dbl(); f.s = dbl(); if (hm) p += 16; if (hz) p += 16; p += 8; if (hm) p += 8; if (hz) p += 8; p += 32; if (zAda) p += 16; if (mAda) p += 16;
        p++; const ng = d.getInt32(p, true); p += 4 + 8 * ng;
      } else if (f.t === 9) {
        p++; flag = B[p++]; const n = B[p++]; p += 2 * n; const w = d.getInt16(p, true); p += 2 + w; const g = B[p++]; if (g) { p += 24; if (g & 2) p += 16; if (g & 4) p += 16; p += 8; if (g & 2) p += 8; if (g & 4) p += 8; } f.r = B[p++];
      } else if ([8, 10, 11, 12].includes(f.t)) { p++; flag = B[p++]; }
      else if ([0, 1, 2, 3, 5, 13, 14, 15, 16].includes(f.t)) { p++; flag = B[p++]; const n = B[p++]; if (flag & 4) p += n; }
      else throw galat('GDB memuat jenis kolom yang belum didukung');
      f.kosong = flag & 1; F.push(f);
    }
    // indeks baris
    const blok = x.getInt32(4, true), jml = x.getInt32(8, true), sz = x.getInt32(12, true), ekor = 16 + blok * 1024 * sz, peta = [];
    if (blok) {
      const bw = x.getInt32(ekor, true), tot = x.getInt32(ekor + 4, true);
      if (bw === 0) for (let i = 0; i < blok; i++) peta.push(i); else for (let i = 0; i < tot; i++) if (new Uint8Array(gx)[ekor + 16 + (i >> 3)] >> (i & 7) & 1) peta.push(i);
    }
    const nN = F.filter(f => f.kosong).length, geo = F.find(f => f.t === 7), PJ = geo ? proyeksi(geo.wkt) : null;
    function* baris() {
      const X = new Uint8Array(gx);
      for (let b = 0; b < peta.length; b++) for (let i = 0; i < 1024; i++) {
        const id = peta[b] * 1024 + i + 1; if (id > jml) return;
        const o = 16 + (b * 1024 + i) * sz; let off = 0; for (let k = sz - 1; k >= 0; k--) off = off * 256 + X[o + k];
        if (!off) continue;
        const q = [off + 4], nl = q[0]; q[0] += Math.ceil(nN / 8); const r = { __id: id }; let ni = 0, g = null;
        for (const f of F) {
          if (f.t === 6) { r[f.nama] = id; continue; }
          if (f.kosong) { const nul = B[nl + (ni >> 3)] >> (ni & 7) & 1; ni++; if (nul) continue; }
          const a = q[0]; let v;
          switch (f.t) {
            case 0: v = d.getInt16(a, true); q[0] += 2; break;
            case 1: v = d.getInt32(a, true); q[0] += 4; break;
            case 2: v = +d.getFloat32(a, true).toPrecision(7); q[0] += 4; break;
            case 3: v = d.getFloat64(a, true); q[0] += 8; break;
            case 5: case 14: { const h = d.getFloat64(a, true); q[0] += 8; v = Number.isFinite(h) ? new Date(Math.round((h - 25569) * 86400) * 1000) : undefined; if (v && !isNaN(v)) v = v.toISOString().slice(0, 10); else v = undefined; break; }
            case 13: v = Number(d.getBigInt64(a, true)); q[0] += 8; break;
            case 15: q[0] += 8; break; case 16: q[0] += 10; break;
            case 10: case 11: q[0] += 16; break;
            case 4: { const n = vu(B, q); v = (u8 ? utf8 : utf16).decode(B.subarray(q[0], q[0] + n)); q[0] += n; break; }
            case 7: { const n = vu(B, q), akhir = q[0] + n; g = geom(B, [q[0]], f); q[0] = akhir; break; }
            case 9: if (f.r === 1) { q[0] += 4; break; } // selain itu sama dengan biner
            default: { const n = vu(B, q); q[0] += n; }
          }
          if (v !== undefined) r[f.nama] = v;
        }
        if (g) r.__g = g;
        yield r;
      }
    }
    return { F, baris, PJ, geom: lapis.geom };
  }
  function vu(B, q) { let v = 0, k = 1, b; do { b = B[q[0]++]; v += (b & 127) * k; k *= 128; } while (b & 128); return v; }
  function vs(B, q) { let b = B[q[0]++]; const neg = b & 64; let v = b & 63, k = 64; while (b & 128) { b = B[q[0]++]; v += (b & 127) * k; k *= 128; } return neg ? -v : v; }
  function geom(B, q, f) {
    const gt = vu(B, q), j = gt & 255, X = v => v / f.s + f.x0, Y = v => v / f.s + f.y0;
    if ([1, 9, 11, 21, 52].includes(j)) { const x = vu(B, q), y = vu(B, q); return x ? { j: 'titik', p: [[[X(x - 1), Y(y - 1)]]] } : null; }
    const n = vu(B, q); if (!n) return null;
    if ([8, 18, 20, 28, 53].includes(j)) { for (let i = 0; i < 4; i++) vu(B, q); return { j: 'titik', p: [[[X(vs(B, q)), Y(vs(B, q))]]] }; }
    if (![3, 10, 13, 23, 50, 5, 15, 19, 25, 51].includes(j)) return null;
    const np = vu(B, q); if (gt & 0x20000000) vu(B, q); for (let i = 0; i < 4; i++) vu(B, q);
    const N = []; let sisa = n; for (let i = 1; i < np; i++) { const c = vu(B, q); N.push(c); sisa -= c; } N.push(sisa);
    let x = 0, y = 0; const P = N.map(c => { const p = []; for (let i = 0; i < c; i++) { x += vs(B, q); y += vs(B, q); p.push([X(x), Y(y)]); } return p; });
    return { j: [3, 10, 13, 23, 50].includes(j) ? 'garis' : 'bidang', p: P };
  }
  function fgdb(files, nama) {
    const M = new Map(files.map(f => [f.nama.split('/').pop().toLowerCase(), f.buf])), T = i => 'a' + i.toString(16).padStart(8, '0'), buka = i => M.has(T(i) + '.gdbtable') && M.has(T(i) + '.gdbtablx') ? tabel(M.get(T(i) + '.gdbtable'), M.get(T(i) + '.gdbtablx')) : null;
    const kat = buka(1); if (!kat) throw galat('isi GDB tidak lengkap, sertakan seluruh isi folder .gdb');
    const out = [];
    for (const r of kat.baris()) {
      if (!r.Name || /^GDB_/i.test(r.Name)) continue;
      const t = buka(r.__id); if (!t) { if ([...M.keys()].some(k => k.startsWith(T(r.__id)) && k.endsWith('.cdf'))) throw galat('GDB terkompresi (CDF), jalankan Uncompress di ArcGIS dulu'); continue; }
      const kol = new Map(), pakai = new Set(); for (const f of t.F) if (![7, 8, 9, 10, 11, 12, 15, 16].includes(f.t)) { let l = f.alias || f.nama; if (pakai.has(l)) l = f.nama; pakai.add(l); kol.set(f.nama, l); }
      const L = { nama: `${nama}, ${r.Name}`, tebakan: tebak(r.Name), baris: [], lain: 0, catatan: [] };
      const PJ = t.PJ; if (PJ && !PJ.f && t.geom) L.catatan.push(PJ.nama ? `Proyeksi ${PJ.nama} belum didukung, koordinat tidak diambil dari peta.` : 'Sistem koordinat tidak diketahui, dianggap WGS84.');
      if (PJ?.geser) L.catatan.push('Datum peta bukan WGS84 atau DGN95, posisi bisa bergeser. Periksa di tab Peta.');
      for (const b of t.baris()) {
        const o = {}; for (const [k, l] of kol) if (b[k] !== undefined) o[l] = b[k];
        if (b.__g) { if (b.__g.j !== 'titik') L.lain++; let g = null; const ub = PJ.nama ? null : PJ.f || ((x, y) => [x, y]); if (b.__g.j === 'garis' && ub) { const s = sandi(b.__g.p.map(p => p.map(c => ub(...c)))); if (s.g.length) o[GARIS] = { g: s.g, m: s.m }; } g = wakil(b.__g.j, b.__g.j === 'garis' ? [b.__g.p.reduce((a, c) => c.length > a.length ? c : a, [])] : b.__g.p); const q = !g || PJ.nama ? null : PJ.f ? PJ.f(...g) : g; if (q && Math.abs(q[1]) <= 90) { o[LNG] = bulat(q[0]); o[LAT] = bulat(q[1]); } }
        L.baris.push(o);
      }
      if (L.baris.length) out.push(L);
    }
    if (!out.length) throw galat('GDB tidak berisi tabel atau feature class yang terisi');
    return out;
  }

  /* ---------- GDB Garmin ---------- */
  function garmin(buf, nama) {
    const d = new DataView(buf), B = new Uint8Array(buf), S = p => { let e = p[0]; while (e < B.length && B[e]) e++; const b = B.subarray(p[0], e); p[0] = e + 1; return b; };
    const p = [10], ver = S(p)[1] - 107 + 1; p[0] += 4 + d.getInt32(p[0], true) + 1; S(p);
    if (!(ver >= 1 && ver <= 3)) throw galat('versi GDB Garmin tidak dikenali');
    const dec = ver >= 3 ? utf8 : new TextDecoder('windows-1252'), str = q => dec.decode(S(q)), out = [];
    while (p[0] + 5 <= B.length) {
      const n = d.getInt32(p[0], true), t = B[p[0] + 4], q = [p[0] + 5]; if (t === 86 || n < 0) break; p[0] = q[0] + n;
      if (t !== 87) continue;
      const b = { Nama: str(q) }, kelas = d.getInt32(q[0], true); q[0] += 4; S(q); q[0] += 22;
      b[LAT] = bulat(d.getInt32(q[0], true) * 180 / 2 ** 31); b[LNG] = bulat(d.getInt32(q[0] + 4, true) * 180 / 2 ** 31); q[0] += 8;
      const ops = () => { if (B[q[0]++] === 1) { const v = d.getFloat64(q[0], true); q[0] += 8; return v; } };
      ops(); const ket = str(q); b.Keterangan = ket; pasangan(ket.replace(/\r/g, ''), b); ops(); q[0] += 12; S(q); S(q); S(q); q[0]++; ops();
      if (ver <= 2) { q[0] += 2; const w = B[q[0]++]; q[0] += w ? 2 : 3; S(q); S(q); q[0] += 2; ops(); if (w) q[0]++; }
      else { S(q); q[0] += 5; S(q); let u = d.getInt32(q[0], true); q[0] += 4; while (u-- > 0 && q[0] < p[0]) S(q); q[0] += 2; ops(); }
      if (B[q[0]++] === 1 && q[0] + 4 <= p[0]) b.Tanggal ??= tglLokal(new Date(d.getInt32(q[0], true) * 1000));
      if (kelas === 0) out.push(b);
    }
    if (!out.length) throw galat('GDB Garmin tidak berisi waypoint');
    return [{ nama, tebakan: tebak(nama), baris: out, lain: 0 }];
  }

  /* ---------- pintu masuk ---------- */
  const awal = (buf, n) => String.fromCharCode(...new Uint8Array(buf, 0, Math.min(n, buf.byteLength)));
  async function satu(f, dalam = 0) {
    const a = awal(f.buf, 6), nama = f.nama.split('/').pop();
    if (a.startsWith('MsRc')) return garmin(f.buf, nama);
    if (a.startsWith('PK')) {
      if (dalam > 1) throw galat('ZIP di dalam ZIP terlalu dalam');
      const Z = await unzip(f.buf, n => /\.(kml|kmz|gdb|gdbtable|gdbtablx|cdf)$/i.test(n));
      return kumpul(Z, nama, dalam + 1);
    }
    if (/^(\uFEFF|\u00EF\u00BB\u00BF)?\s*</.test(a)) return kml(utf8.decode(f.buf), nama);
    if (/^\u00FF\u00FE/.test(a)) return kml(utf16.decode(f.buf), nama);
    throw galat('isi file bukan KML, KMZ, atau GDB. Untuk GDB dari ArcGIS, jadikan folder .gdb sebagai ZIP atau pakai tombol pilih folder');
  }
  async function kumpul(files, induk, dalam) {
    const out = [], folder = new Map();
    for (const f of files) if (/\.(gdbtable|gdbtablx|cdf)$/i.test(f.nama)) { const k = f.nama.split('/').slice(0, -1).join('/'); if (!folder.has(k)) folder.set(k, []); folder.get(k).push(f); }
    for (const [k, L] of folder) out.push(...fgdb(L, k.split('/').pop() || induk));
    for (const f of files) if (/\.(kml|kmz|gdb)$/i.test(f.nama)) out.push(...await satu({ ...f, nama: /^doc\.kml$/i.test(f.nama) ? induk : f.nama }, dalam));
    if (!out.length) throw galat('tidak ada data KML atau GDB di dalamnya');
    return out;
  }
  async function baca(files) {
    const lapis = [], salah = [];
    if (files.some(f => /\.gdbtable$/i.test(f.nama))) { try { lapis.push(...await kumpul(files, 'GDB', 1)); } catch (e) { salah.push(`Folder GDB: ${e.ramah ? e.message : 'isinya tidak bisa dibaca'}`); } }
    else for (const f of files) { try { lapis.push(...await satu(f)); } catch (e) { salah.push(`${f.nama}: ${e.ramah ? e.message : 'file tidak bisa dibaca'}`); } }
    for (const L of lapis) { const K = new Set(); for (const b of L.baris) for (const k in b) K.add(k); L.kolom = [...K]; L.catatan ||= []; L.garis = L.baris.filter(b => b[GARIS]).length; if (L.garis && L.garis >= L.baris.length / 2 && ['', 'aset'].includes(L.tebakan)) L.tebakan = 'garis'; if (L.lain) L.catatan.push(`${L.garis ? `${L.garis} berupa garis. ` : ''}Jika dimasukkan sebagai aset, temuan, atau realisasi, garis dan bidang diwakili satu titik tengah.`); }
    return { lapis, salah };
  }
  G.GEO = { baca, GARIS, LAT, LNG, proyeksi };
})(globalThis);
