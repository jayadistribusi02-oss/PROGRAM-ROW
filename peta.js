/* Alas peta dan garis penyulang, digambar di canvas di bawah titik SVG. Koordinat dalam meter Web Mercator (y ke bawah).
   ALAS.buat(canvas, ulang) -> { gambar(cam, mode, garis, pilih), kena(cam, x, y, garis) }
   Di Claude alas dibaca dari file sendiri: dasar.json (jalan, air, tempat) dan sat/ (citra Sentinel-2).
   Di luar Claude alas diambil langsung dari OpenStreetMap dan Esri World Imagery. */
(function (G) {
  const C = 20037508.342789244, SEDIA = !!G.claude, D2R = Math.PI / 180;
  const ke = (lat, lng) => [lng * C / 180, -Math.log(Math.tan(Math.PI / 4 + lat * D2R / 2)) * 6378137];
  const dari = (x, y) => [(2 * Math.atan(Math.exp(-y / 6378137)) - Math.PI / 2) / D2R, x * 180 / C];
  function urai(s, sk) { const o = []; let i = 0, a = 0, b = 0; const v = () => { let r = 0, k = 1, c; do { c = s.charCodeAt(i++) - 63; r += (c & 31) * k; k *= 32; } while (c & 32); return r % 2 ? -(r + 1) / 2 : r / 2; }; while (i < s.length) { a += v(); b += v(); o.push([a / sk, b / sk]); } return o; } // [[lat, lng], ...]
  const WARNA = ['#d6006c', '#0a6fe0', '#8a2be2', '#e06000', '#00857a', '#a87900', '#4b3fd1', '#b3123e'];
  const kredit = m => m === 'satelit' ? (SEDIA ? 'Berisi data Copernicus Sentinel-2 2023–2026 yang diolah' : 'Citra: Esri, Maxar, Earthstar Geographics, dan komunitas pengguna GIS') : SEDIA ? '© kontributor OpenStreetMap, Overture Maps Foundation' : '© kontributor OpenStreetMap';

  function buat(cv, ulang) {
    const x = cv.getContext('2d'), img = new Map(); let dasar = null, sat = null, minta = {}, segar = 0;
    const lagi = () => { if (!segar) segar = requestAnimationFrame(() => { segar = 0; ulang(); }); };
    function ambil(url) {
      let e = img.get(url);
      if (!e) { const i = new Image(); e = { i, ok: false }; img.set(url, e); i.onload = () => { e.ok = true; lagi(); }; i.onerror = () => { e.gagal = true; }; i.src = url; if (img.size > 260) { const [k] = img.keys(); img.delete(k); } }
      else { img.delete(url); img.set(url, e); }
      return e;
    }
    const muat = async (n, fn) => { if (minta[n]) return; minta[n] = 1; try { fn(await (await fetch(n)).json()); lagi(); } catch (e) { delete minta[n]; } };
    function siapkanDasar(R) { // jalur per kotak agar yang digambar hanya yang terlihat
      const S = 12000, K = new Map(), P = { air: [], sungai: [], tempat: [], K, S };
      for (const [k, n, ...g] of R) {
        const Q = g.map(s => urai(s, 1e5).map(p => ke(...p)));
        if (k === 'tempat' || k === 'kota') { P.tempat.push({ n, p: Q[0][0], b: k === 'kota' }); continue; }
        const j = new Path2D(); for (const q of Q) q.forEach((p, i) => i ? j.lineTo(p[0] - X0, p[1] - Y0) : j.moveTo(p[0] - X0, p[1] - Y0));
        if (k === 'air') { const f = new Path2D(); for (const q of Q) { let u = null; for (const p of q) if (!u || Math.hypot(p[0] - u[0], p[1] - u[1]) > 160) { u ? f.lineTo(p[0] - X0, p[1] - Y0) : f.moveTo(p[0] - X0, p[1] - Y0); u = p; } } P.air.push([j, f]); } else if (k === 'sungai') P.sungai.push(j);
        else { const q = Q[0], m = q[q.length >> 1], id = `${k} ${Math.floor(m[0] / S)} ${Math.floor(m[1] / S)}`; if (!K.has(id)) K.set(id, { j: new Path2D(), n: [] }); const o = K.get(id); o.j.addPath(j); if (n && q.length > 1) o.n.push({ n, q }); }
      }
      return P;
    }
    const X0 = ke(0, 140.5)[0], Y0 = ke(-2.6, 0)[1]; // titik nol lokal, menjaga ketelitian Path2D
    const warna = n => { cv.style.color = `var(${n})`; return getComputedStyle(cv).color; };
    function teks(s, a, b, isi, tepi, f) { x.font = f; x.lineJoin = 'round'; x.lineWidth = 3.5; x.strokeStyle = tepi; x.strokeText(s, a, b); x.fillStyle = isi; x.fillText(s, a, b); }

    function gambar(cam, mode, garis, pilih) {
      const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(2, G.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      const layar = () => x.setTransform(d, 0, 0, d, 0, 0), dunia = () => x.setTransform(cam.k * d, 0, 0, cam.k * d, (W / 2 + (X0 - cam.x) * cam.k) * d, (H / 2 + (Y0 - cam.y) * cam.k) * d);
      const L = { a: cam.x - W / 2 / cam.k, b: cam.x + W / 2 / cam.k, c: cam.y - H / 2 / cam.k, d: cam.y + H / 2 / cam.k }, st = mode === 'satelit', px = p => [W / 2 + (p[0] - cam.x) * cam.k, H / 2 + (p[1] - cam.y) * cam.k];
      layar(); x.fillStyle = st ? '#0b1a17' : warna('--p-darat'); x.fillRect(0, 0, W, H);
      const petak = (e, z, i, j) => { const u = 2 * C / 2 ** z, a = W / 2 + (i * u - C - cam.x) * cam.k, b = H / 2 + (j * u - C - cam.y) * cam.k; x.drawImage(e.i, a, b, u * cam.k + .6, u * cam.k + .6); };
      if (SEDIA && st) {
        if (!sat) muat('sat.json', r => { sat = r; });
        for (const t of [10, 12, 14]) { // gambar 1024 px sama dengan empat petak, jadi tingkatnya z - 2
          if (t > 10 && cam.k * 2 * C / 2 ** (t + 6) < .55 / d) break;
          const u = 2 * C / 2 ** (t - 2); for (const [z, i, j] of sat || []) if (z === t && i * u - C < L.b && (i + 1) * u - C > L.a && j * u - C < L.d && (j + 1) * u - C > L.c) { const e = ambil(`sat/${z}_${i}_${j}.jpg`); if (e.ok) petak(e, z - 2, i, j); }
        }
      } else if (!SEDIA) {
        const z = Math.max(3, Math.min(19, Math.round(Math.log2(cam.k * (st ? Math.min(d, 1.5) : 1) * 2 * C / 256)))), u = 2 * C / 2 ** z, url = (z, i, j) => st ? `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${j}/${i}` : `https://tile.openstreetmap.org/${z}/${i}/${j}.png`;
        const T = []; for (let i = Math.floor((L.a + C) / u); i * u - C < L.b; i++) for (let j = Math.floor((L.c + C) / u); j * u - C < L.d; j++) if (j >= 0 && j < 2 ** z) T.push([i, j]);
        for (let n = 5; n > 0; n--) for (const [i, j] of T) { const q = [z - n, i >> n, j >> n], e = img.get(url(...q)); if (e?.ok) petak(e, ...q); } // petak kasar dipakai selama menunggu
        for (const [i, j] of T) { const e = ambil(url(z, i, j)); if (e.ok) petak(e, z, i, j); }
      } else {
        if (!dasar) muat('dasar.json', r => { dasar = siapkanDasar(r); });
        if (dasar) {
          dunia(); x.lineCap = x.lineJoin = 'round'; const air = warna('--p-air');
          x.fillStyle = x.strokeStyle = air; for (const j of dasar.air) x.fill(j[cam.k < .008 ? 1 : 0], 'evenodd'); x.lineWidth = 1.6 / cam.k; for (const j of dasar.sungai) x.stroke(j);
          const S = dasar.S, sel = k => { const o = []; for (let i = Math.floor(L.a / S) - 1; i <= Math.floor(L.b / S) + 1; i++) for (let j = Math.floor(L.c / S) - 1; j <= Math.floor(L.d / S) + 1; j++) { const c = dasar.K.get(`${k} ${i} ${j}`); if (c) o.push(c); } return o; };
          const J = [['kecil', cam.k > .018, Math.max(.7, Math.min(9, cam.k * 6)), '--p-jalan'], ['sedang', cam.k > .006, Math.max(1.2, Math.min(12, cam.k * 9)), '--p-jalan'], ['utama', true, Math.max(1.6, Math.min(15, cam.k * 11)), '--p-utama']];
          for (const [k, ya, w, c] of J) if (ya) { const s = sel(k); if (cam.k > .05) { x.strokeStyle = warna('--p-tepi'); x.lineWidth = (w + 2) / cam.k; for (const o of s) x.stroke(o.j); } x.strokeStyle = warna(cam.k > .05 ? c : '--p-jauh'); x.lineWidth = w / cam.k; for (const o of s) x.stroke(o.j); }
          layar(); const isi = warna('--dim'), tepi = warna('--p-darat'); x.textAlign = 'center'; x.textBaseline = 'middle';
          if (cam.k > .16) { const pakai = []; for (const [k] of J) for (const o of sel(k)) for (const { n, q } of o.n) { // nama jalan mengikuti arah ruasnya
            const m = (q.length - 1) >> 1, a = px(q[m]), b = px(q[m + 1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (c[0] < 0 || c[1] < 0 || c[0] > W || c[1] > H || pakai.some(u => Math.hypot(u[0] - c[0], u[1] - c[1]) < (u[2] === n ? 260 : 70))) continue;
            pakai.push([...c, n]); let r = Math.atan2(b[1] - a[1], b[0] - a[0]); if (Math.abs(r) > Math.PI / 2) r += Math.PI; x.save(); x.translate(...c); x.rotate(r); teks(n, 0, 0, isi, tepi, '500 11px Inter,sans-serif'); x.restore(); } }
        }
      }
      // garis penyulang
      const pilihan = garis.filter(g => pilih(g)), redup = pilihan.length < garis.length, lihat = g => g.kotak[0] < L.b && g.kotak[2] > L.a && g.kotak[1] < L.d && g.kotak[3] > L.c;
      dunia(); x.lineCap = x.lineJoin = 'round'; const w = Math.max(1.8, Math.min(5, 1.5 + cam.k * 6)), tepi = st ? '#ffffffd0' : warna('--p-tepigaris');
      for (const kuat of redup ? [false, true] : [true]) {
        const A = (kuat ? pilihan : garis.filter(g => !pilih(g))).filter(lihat); x.globalAlpha = kuat ? 1 : .3;
        if (kuat) { x.setLineDash([]); x.strokeStyle = tepi; x.lineWidth = (w + 2.4) / cam.k; for (const g of A) x.stroke(cam.k < .012 ? g.jauh : g.jalur); }
        x.lineWidth = w / cam.k; for (const g of A) { x.strokeStyle = g.mati ? '#77817d' : g.warna; x.setLineDash(g.kabel ? [7 / cam.k, 6 / cam.k] : []); x.stroke(cam.k < .012 ? g.jauh : g.jalur); }
      }
      x.globalAlpha = 1; x.setLineDash([]); layar(); x.textAlign = 'center'; x.textBaseline = 'middle';
      const kotak = [], muatT = (s, a, b, f) => { x.font = f; const l = x.measureText(s).width / 2 + 6, q = [a - l, b - 10, a + l, b + 10]; if (q[0] < 0 || q[2] > W || q[1] < 0 || q[3] > H || kotak.some(o => o[0] < q[2] && o[2] > q[0] && o[1] < q[3] && o[3] > q[1])) return false; kotak.push(q); return true; };
      const f = '600 12.5px Inter,sans-serif', N = new Map(); // satu nama per penyulang, di ruas terpanjang yang terlihat
      for (const g of pilihan) if (g.peny && lihat(g)) { const p = px(g.tengah); if (p[0] > 50 && p[1] > 14 && p[0] < W - 50 && p[1] < H - 14) { if (!N.has(g.peny)) N.set(g.peny, []); N.get(g.peny).push([g.m, p, g.warna]); } }
      for (const [n, P] of [...N].sort((a, b) => b[1].length - a[1].length)) { P.sort((a, b) => b[0] - a[0]); for (const [, p, c] of P.slice(0, 6)) if (muatT(n, p[0], p[1] - 13, f)) { teks(n, p[0], p[1] - 13, st ? '#fff' : c, st ? '#0b1a17' : '#fff', f); break; } }
      if (SEDIA && dasar || SEDIA && st) { if (!dasar) muat('dasar.json', r => { dasar = siapkanDasar(r); }); for (const t of dasar?.tempat || []) { if (!t.b && cam.k < .012) continue; const p = px(t.p), ff = `${t.b ? 700 : 500} ${t.b ? 14 : 12.5}px Inter,sans-serif`; if (p[0] > 0 && p[0] < W && p[1] > 0 && p[1] < H && muatT(t.n, ...p, ff)) teks(t.n, ...p, st ? '#e9f3ee' : warna('--ink'), st ? '#0b1a17' : warna('--p-darat'), ff); } }
      // skala
      const mpp = 1 / cam.k * Math.cos(dari(cam.x, cam.y)[0] * D2R), kira = mpp * 110, e = 10 ** Math.floor(Math.log10(kira)), s = [5, 2, 1].find(v => v * e <= kira) * e, lb = s / mpp;
      x.fillStyle = st ? '#0b1a17b8' : warna('--p-skala'); x.fillRect(10, H - 34, lb + 16, 26); x.strokeStyle = x.fillStyle = st ? '#fff' : warna('--ink'); x.lineWidth = 2; x.beginPath(); x.moveTo(18, H - 18); x.lineTo(18, H - 13); x.lineTo(18 + lb, H - 13); x.lineTo(18 + lb, H - 18); x.stroke(); x.font = '600 11px Inter,sans-serif'; x.fillText(s >= 1000 ? s / 1000 + ' km' : s + ' m', 18 + lb / 2, H - 24);
      cv.style.color = '';
    }
    function kena(cam, sx, sy, garis) {
      const X = cam.x + (sx - cv.clientWidth / 2) / cam.k, Y = cam.y + (sy - cv.clientHeight / 2) / cam.k; let b = 12 / cam.k, r = null;
      for (const g of garis) { if (X < g.kotak[0] - b || X > g.kotak[2] + b || Y < g.kotak[1] - b || Y > g.kotak[3] + b) continue;
        for (const q of g.titik) for (let i = 1; i < q.length; i++) { const [a, c] = q[i - 1], u = q[i][0] - a, v = q[i][1] - c, t = Math.max(0, Math.min(1, ((X - a) * u + (Y - c) * v) / (u * u + v * v || 1))), e = Math.hypot(a + t * u - X, c + t * v - Y); if (e < b) { b = e; r = g; } } }
      return r;
    }
    function siapkan(r, i) { // baris data garis -> bentuk siap gambar
      const titik = r.g.map(s => urai(s, 1e6).map(p => ke(...p))), jalur = new Path2D(), jauh = new Path2D(), kotak = [1 / 0, 1 / 0, -1 / 0, -1 / 0]; let best = -1, tengah = titik[0][0];
      for (const q of titik) { let u = q[0]; q.forEach(([a, b], n) => { if (!n) jauh.moveTo(a - X0, b - Y0); else if (n === q.length - 1 || Math.hypot(a - u[0], b - u[1]) > 90) { jauh.lineTo(a - X0, b - Y0); u = [a, b]; } n ? jalur.lineTo(a - X0, b - Y0) : jalur.moveTo(a - X0, b - Y0); kotak[0] = Math.min(kotak[0], a); kotak[1] = Math.min(kotak[1], b); kotak[2] = Math.max(kotak[2], a); kotak[3] = Math.max(kotak[3], b); }); if (q.length > best) { best = q.length; tengah = q[q.length >> 1]; } }
      return { r, titik, jalur, jauh, kotak, tengah, peny: r.peny || '', m: r.m, warna: WARNA[i % WARNA.length], kabel: /SKTM|TANAH|XSE/i.test(`${r.jenis} ${r.kond}`), mati: /INACTIVE|TIDAK|NON.?AKTIF|BONGKAR/i.test(r.status || '') };
    }
    return { gambar, kena, siapkan };
  }
  G.ALAS = { buat, ke, dari, urai, kredit };
})(globalThis);
