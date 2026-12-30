{
const R = globalThis.ROW, F = R.F, $ = i => document.getElementById(i);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const TG = [...Object.keys(F), 'garis'], DEF = { ...F, garis: R.GARIS }, TB = Object.keys(F), STK = Object.keys(R.ST), PER = 50, KOL = ['tabel', 'ubah', 'putusan', 'atur'];
const LOKAL = !window.claude; // dibuka di luar Claude, misalnya GitHub Pages: data disimpan di browser ini
const kosong = () => ({ tabel: new Map(), ubah: new Map(), putusan: new Map(), atur: new Map(), isi: new Map() });

/* ---------- penyimpanan ----------
   tabel/{gardu|temuan|realisasi|garis}: gen aktif + jumlah potongan; isi/{tabel}-{gen}-{i}: baris hasil unggah
   ubah/{tabel}~{kunci}: tambah/ubah/hapus satu baris di atas hasil unggah; putusan/{kunci}; atur/umum */
let db = null, dl = null, siap = false, docs = kosong(), asli = null, D = { gardu: [], temuan: [], realisasi: [], garis: [] }, V = [], cfg = { ...R.CFG }, galat = '';
const demo = () => asli !== null;
const idb = (mode, fn) => new Promise((ok, no) => {
  const o = indexedDB.open('validasi-row', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('data'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const t = o.result.transaction('data', mode), q = fn(t.objectStore('data')); t.oncomplete = () => { o.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { o.result.close(); no(t.error); }; };
});
let lokalOk = false;
const simpanLokal = () => LOKAL && !demo() && lokalOk ? idb('readwrite', s => s.put(docs, 'docs')) : null;
const kid = s => [...R.nk(s)].map(c => /[A-Z0-9_-]/.test(c) ? c : '~' + c.codePointAt(0).toString(16) + '.').join('').slice(0, 180);
const metaOf = t => docs.tabel.get(t) || { gen: '0', n: 0 };

async function put(path, data) {
  const [c, i] = path.split('/');
  if (db && !demo()) { await db.doc(path).set(data); if (c === 'isi') docs.isi.set(i, data); }
  else { docs[c].set(i, data); await simpanLokal(); if (c !== 'isi') hitung(); }
}
async function del(path) {
  const [c, i] = path.split('/');
  if (db && !demo()) { await db.doc(path).delete(); if (c === 'isi') docs.isi.delete(i); }
  else { docs[c].delete(i); await simpanLokal(); if (c !== 'isi') hitung(); }
}
const pesan = e => ({ invalid_argument: 'Tidak bisa menyimpan. Akses Anda mungkin hanya untuk melihat.', quota_exceeded: 'Penyimpanan penuh. Hapus data lama lalu coba lagi.', resource_exhausted: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.' }[e?.code] || 'Belum tersimpan. Periksa koneksi lalu coba lagi.');

let muat = 0;
async function ambilIsi() {
  if (!db || demo()) return;
  const id = ++muat, perlu = [];
  for (const t of TG) { const m = metaOf(t); for (let i = 0; i < m.n; i++) if (!docs.isi.has(`${t}-${m.gen}-${i}`)) perlu.push(`${t}-${m.gen}-${i}`); }
  if (!perlu.length) return;
  const target = docs.isi;
  try {
    while (perlu.length) {
      const g = perlu.splice(0, 4), s = await Promise.all(g.map(k => db.doc('isi/' + k).get()));
      s.forEach((x, i) => { if (x.exists) target.set(g[i], x.data()); });
    }
    if (id === muat) { galat = ''; hitung(); }
  } catch (e) { galat = 'Sebagian data belum termuat. Muat ulang halaman untuk mencoba lagi.'; info(); }
}
const lengkap = t => { const m = metaOf(t); for (let i = 0; i < m.n; i++) if (!docs.isi.has(`${t}-${m.gen}-${i}`)) return false; return true; };
function barisOf(t) {
  const m = metaOf(t), M = new Map();
  for (let i = 0; i < m.n; i++) for (const r of docs.isi.get(`${t}-${m.gen}-${i}`)?.rows || []) M.set(R.nk(r[DEF[t].key]), r);
  for (const u of docs.ubah.values()) if (u.t === t && u.gen === m.gen) u.row ? M.set(R.nk(u.k), u.row) : M.delete(R.nk(u.k));
  return [...M.values()];
}
let jadwal = 0;
function hitung() { cancelAnimationFrame(jadwal); jadwal = requestAnimationFrame(hitungNow); }
function hitungNow() {
  for (const t of TG) { const b = barisOf(t); if (t !== 'garis' || b.length !== D.garis.length || b.some((r, i) => r !== D.garis[i])) D[t] = b; } // garis yang sama tidak dihitung ulang
  siapkanGaris(); if (cam?.pas) cam = null;
  cfg = { ...R.CFG, ...(docs.atur.get('umum') || {}) };
  V = R.validate(D, cfg, new Map([...docs.putusan.values()].map(p => [p.key, p])), hariIni());
  gambar();
}

/* ---------- bantuan tampilan ---------- */
let tToast = 0;
function toast(s, aksi, fn) {
  const t = $('toast'); t.textContent = s; clearTimeout(tToast);
  if (aksi) { const b = document.createElement('button'); b.textContent = aksi; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); }
  t.hidden = false; tToast = setTimeout(() => { t.hidden = true; }, aksi ? 9000 : 4500);
}
const tag = s => `<span class="tag"><i class="dot s-${s}"></i>${R.ST[s]}</span>`;
const pers = (a, b) => b ? Math.round(a / b * 100) + '%' : '0%';
const label = () => document.querySelectorAll('.stack').forEach(t => { const H = [...t.querySelectorAll('thead th')].map(x => x.textContent); t.querySelectorAll('tbody tr').forEach(r => [...r.cells].forEach((c, i) => { c.dataset.l = H[i] || ''; })); });
function buka(judul, isi) {
  $('dlg').innerHTML = `<div class="dh"><h2 id="dlgT" style="margin:0">${h(judul)}</h2><button data-tutup>Tutup</button></div><div class="db">${isi}</div>`;
  if (!$('dlg').open) $('dlg').showModal();
  $('dlg').scrollTop = 0;
}
const tutup = () => $('dlg').close();
let layar = {}; // isi dialog yang sedang terbuka, untuk dipulihkan setelah halaman diperbarui
$('dlg').addEventListener('close', () => { layar = {}; lapis = null; });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg') && !layar.form && !layar.impor || e.target.closest('[data-tutup]')) tutup(); });

function info() {
  const el = $('info'); let s = '';
  if (demo()) s = '<span>Mode contoh. Data ini rekaan dan tidak disimpan.</span><button id="keluarDemo">Keluar dari contoh</button>';
  else if (galat) s = h(galat);
  else if (!siap) s = 'Memuat data…';
  else if (LOKAL && lokalOk) s = 'Data tersimpan di browser ini saja. Unduh semua data secara berkala sebagai cadangan.';
  else if (!db) s = 'Penyimpanan tidak tersedia di tampilan ini. Data yang dimasukkan hilang saat halaman ditutup.';
  el.innerHTML = s; el.hidden = !s;
}

/* ---------- hasil ---------- */
let hal = 0, halD = 0, tab = 'gardu';
function opsi(sel, list, semua) { const v = sel.value; sel.innerHTML = `<option value="">${semua}</option>` + list.map(([a, b]) => `<option value="${h(a)}">${h(b)}</option>`).join(''); if ([...sel.options].some(o => o.value === v)) sel.value = v; }
const batang = L => `<div class="bar">${STK.map(s => [s, L.filter(o => o.st === s).length]).filter(x => x[1]).map(([s, n]) => `<i class="s-${s}" style="flex:${n}" title="${R.ST[s]}: ${n}"></i>`).join('')}</div>`;

function gambarHasil() {
  const ada = V.length > 0;
  $('unduhLap').hidden = !ada || !dl;
  if (!ada) {
    $('ring').innerHTML = `<h2>${siap ? 'Belum ada temuan untuk divalidasi' : 'Memuat data'}</h2><p style="max-width:60ch;margin:0">Aplikasi mencocokkan tiga data: garis penyulang sebagai aset jaringan, temuan pohon, dan realisasi tebang atau pangkas.</p>`;
    $('hasilIsi').firstElementChild.innerHTML = siap ? `<div class="kosong"><h2>Mulai dari template</h2><p>Unduh template Excel, isi sheet Temuan dan Realisasi, lalu unggah. Atau lihat dulu cara kerjanya dengan data contoh.</p><div class="aksi"><a class="btn" href="#data" style="text-decoration:none">Buka tab Data</a><button class="sec" data-contoh>Coba data contoh</button></div></div>` : '';
    document.querySelector('#hasilIsi .saring').hidden = true; $('daftar').innerHTML = ''; return;
  }
  document.querySelector('#hasilIsi .saring').hidden = false;
  const n = Object.fromEntries(STK.map(s => [s, V.filter(o => o.st === s).length])), T = V.filter(o => o.t), okT = T.filter(o => o.st === 'valid').length, telat = V.filter(o => o.telat).length, orf = V.length - T.length;
  const pr = k => { const L = T.filter(o => o.tind === k), a = L.reduce((x, o) => x + o.target, 0), b = L.filter(o => o.st === 'valid').reduce((x, o) => x + Math.min(o.target, o.kerja), 0); return `<div>${k}: ${R.nf(b)} dari ${R.nf(a)} pohon sudah valid<i><i style="width:${pers(b, a)}"></i></i></div>`; };
  $('ring').innerHTML = `<h2>${okT} dari ${T.length} temuan sudah tervalidasi</h2>
    <div class="bar">${STK.filter(s => n[s]).map(s => `<button class="s-${s}" style="flex:${n[s]}" data-st="${s}" aria-label="${R.ST[s]} ${n[s]}"></button>`).join('')}</div>
    <div class="key">${STK.map(s => `<button data-st="${s}" aria-pressed="${$('fSt').value === s}"><b>${n[s]}</b><i class="dot s-${s}"></i>${R.ST[s]}</button>`).join('')}</div>
    <div class="prog">${pr('Tebang')}${pr('Pangkas')}<div>${telat} temuan lewat target hari${orf ? `<br>${orf} realisasi tanpa temuan, dihitung Tidak sesuai` : ''}</div></div>`;
  const P = [...new Set(V.map(o => o.peny))].sort();
  opsi($('fSt'), [...STK.map(s => [s, R.ST[s]]), ['telat', 'Lewat target']], 'Semua'); opsi($('fPeny'), P.map(p => [p, p]), 'Semua');
  $('penyBox').innerHTML = `<h2>Hasil per penyulang</h2>` + P.map(p => { const L = V.filter(o => o.peny === p), v = L.filter(o => o.st === 'valid').length; return `<button class="prow" data-peny="${h(p)}"><span>${h(p)}</span>${batang(L)}<span>${v} / ${L.length} valid</span></button>`; }).join('');
  gambarDaftar();
}
function tersaring() {
  const q = $('cari').value.trim().toLowerCase(), s = $('fSt').value, p = $('fPeny').value, k = $('fTind').value;
  return V.filter(o => (!s || (s === 'telat' ? o.telat : o.st === s)) && (!p || o.peny === p) && (!k || o.tind === k) && (!q || [o.no, o.t?.aset, o.aset?.nama, o.t?.pohon, o.t?.petugas, o.peny, ...o.R.flatMap(r => [r.no, r.aset, r.regu])].some(x => String(x ?? '').toLowerCase().includes(q))));
}
const halaman = (n, i, id) => n > PER ? `<div class="hal"><button class="sec" data-${id}="-1" ${i ? '' : 'disabled'}>Sebelumnya</button><span>${i * PER + 1}–${Math.min(n, (i + 1) * PER)} dari ${n}</span><button class="sec" data-${id}="1" ${(i + 1) * PER < n ? '' : 'disabled'}>Berikutnya</button></div>` : '';
function gambarDaftar() {
  const L = tersaring(); if (hal * PER >= L.length) hal = 0;
  document.querySelectorAll('.key button').forEach(b => b.setAttribute('aria-pressed', b.dataset.st === $('fSt').value));
  $('daftar').innerHTML = L.length ? `<p class="dim">${L.length} baris. Ketuk baris untuk membandingkan data dan memberi keputusan.</p><table class="stack"><thead><tr><th>Temuan</th><th>Aset</th><th>Pohon</th><th>Realisasi</th><th>Hasil</th><th>Alasan</th></tr></thead><tbody>${L.slice(hal * PER, (hal + 1) * PER).map(o => {
    const a = R.alasan(o), r = o.R.at(-1);
    return `<tr class="klik" tabindex="0" data-key="${h(o.key)}"><td><b>${h(o.no)}</b><span class="kecil">${o.t ? R.tglId(o.t.tgl) : 'Realisasi tanpa temuan'}</span></td><td>${h(o.t?.aset || r?.aset || (o.aset ? 'Garis terdekat' : 'Belum ada'))}<span class="kecil">${h(o.peny)}</span></td><td>${o.t ? `${h(o.t.rek)} ${o.t.jml}` : '–'}<span class="kecil">${h(o.t?.pohon)}</span></td><td>${r ? `${h(r.tind)} ${o.kerja}<span class="kecil tgl">${R.tglId(r.tgl)}</span>` : 'Belum ada'}</td><td>${tag(o.st)}${o.put && !o.usang ? '<span class="kecil">Diputus verifikator</span>' : o.usang ? '<span class="kecil">Data berubah, putuskan ulang</span>' : ''}</td><td>${a.length ? h(a[0].s) + (a.length > 1 ? `<span class="kecil">+${a.length - 1} catatan lain</span>` : '') : o.R.length ? 'Semua pemeriksaan lolos' : `Target ${R.tglId(o.due)}`}</td></tr>`;
  }).join('')}</tbody></table>${halaman(L.length, hal, 'hal')}` : '<div class="kosong"><p>Tidak ada baris yang cocok dengan saringan.</p><button class="sec" data-reset>Hapus saringan</button></div>';
  label();
}

/* ---------- rincian ---------- */
const foto = s => !s ? 'Kosong' : /^https:\/\//i.test(s) ? `<a href="${h(s)}" target="_blank" rel="noopener">Buka foto</a>` : h(s);
const koor = x => Number.isFinite(x?.lat) && Number.isFinite(x?.lng) ? `<a href="https://www.google.com/maps?q=${x.lat},${x.lng}" target="_blank" rel="noopener">${x.lat},<wbr> ${x.lng}</a>` : 'Kosong';
function rincian(key, isian) {
  const o = V.find(x => x.key === key); if (!o) return;
  const t = o.t, a = o.aset, r = o.R, sj = f => r.length ? r.map(f).join('<br>') : 'Belum ada', bd = (c, x) => `<td class="${c ? 'beda' : ''}">${x}</td>`;
  const row = (l, A, T, Rr) => `<tr><td>${l}</td>${A}${T}${Rr}</tr>`, x = '<td>–</td>', td = s => `<td>${s}</td>`;
  const min = (t?.teg || a?.teg) === 'SUTR' ? cfg.minTR : cfg.minTM, p = o.put;
  buka(o.no, `<p style="margin:0 0 12px">${tag(o.st)}${o.st !== o.auto ? ` <span class="dim">Hasil otomatis: ${R.ST[o.auto]}</span>` : ''}</p>
  <svg id="mini" role="img" aria-label="Posisi aset, temuan, dan realisasi"></svg>
  <table class="band3" style="margin-top:14px;table-layout:fixed"><thead><tr><th></th><th>Aset</th><th>Temuan</th><th>Realisasi</th></tr></thead><tbody>
  ${row(a?.gardu ? 'Gardu' : 'Segmen garis', bd(!a && t?.aset, a ? h(a.id) + (a.nama ? `<span class="kecil">${h(a.nama)}</span>` : '') : t?.aset ? 'Tidak terdaftar' : 'Belum ada'), t ? bd(!a && t.aset, h(t.aset || 'Garis terdekat')) : bd(1, 'Tidak ada temuan'), bd(t?.aset && r.some(y => R.nk(y.aset) !== R.nk(t.aset)), sj(y => h(y.aset || 'Kosong'))))}
  ${row('Nomor', x, td(h(t?.no || r[0]?.tem || 'Kosong')), td(sj(y => h(y.no))))}
  ${row('Tanggal', x, td(`<span class="tgl">${R.tglId(t?.tgl) || '–'}</span>`), bd(t && r.some(y => y.tgl < t.tgl), sj(y => `<span class="tgl">${R.tglId(y.tgl)}</span>`)))}
  ${row('Tindakan', x, td(h(t?.rek || '–')), bd(t && r.some(y => y.tind !== t.rek), sj(y => h(y.tind))))}
  ${row('Jumlah pohon', x, td(t?.jml ?? '–'), bd(t && r.length && o.kurang, sj(y => y.jml)))}
  ${row('Jarak ke jaringan', td(`Minimum ${R.nf(min, 2)} m`), td(t?.jarak !== undefined ? R.nf(t.jarak, 2) + ' m' : '–'), bd(r.some(y => y.tind === 'Pangkas' && y.jarak < min), sj(y => y.jarak !== undefined ? R.nf(y.jarak, 2) + ' m' : '–')))}
  ${row('Koordinat', td(koor(a)), td(koor(t)), bd(o.dR > cfg.tolPohon, sj(koor)))}
  ${row('Foto', x, td(foto(t?.foto)), td(sj(y => `Sebelum: ${foto(y.foto0)}<br>Sesudah: ${foto(y.foto)}`)))}
  ${row('Petugas', x, td(h(t?.petugas || '–')), td(sj(y => h(y.regu || '–'))))}
  </tbody></table>
  <h3>Hasil pemeriksaan</h3><ul class="cl">${[...R.alasan(o), ...o.cek.filter(c => c.l === 'ok')].map(c => `<li class="${c.l}">${h(c.s)}</li>`).join('')}</ul>
  <div class="aksi">${t ? '<button class="sec" data-ubah="temuan">Ubah temuan</button>' : ''}${r.map(y => `<button class="sec" data-ubah="realisasi" data-no="${h(y.no)}">Ubah ${h(y.no)}</button>`).join('')}${t ? '<button class="sec" data-real>Tambah realisasi</button>' : ''}</div>
  ${r.length ? `<h3>Keputusan verifikator</h3>${p ? `<p class="dim">${p.p === 'setuju' ? 'Disetujui' : 'Ditolak'} oleh ${h(p.oleh)} pada ${h(p.tgl)}${p.cat ? ': ' + h(p.cat) : ''}.${o.usang ? ' Data berubah setelah keputusan ini, jadi keputusan tidak dipakai lagi.' : ''}</p>` : ''}
  <div class="grid"><label>Nama verifikator<input id="vNama" autocomplete="name"></label><label style="grid-column:1/-1">Catatan<textarea id="vCat" placeholder="Wajib diisi jika keputusan berbeda dari hasil otomatis"></textarea></label></div><p class="err" id="vErr" role="alert"></p>
  <div class="aksi"><button data-putus="setuju">Setujui sebagai valid</button><button class="bad" data-putus="tolak">Tolak</button>${p ? '<button class="sec" data-putus="">Batalkan keputusan</button>' : ''}</div>` : ''}`);
  layar = { rinci: key };
  if ($('vNama')) { try { $('vNama').value = localStorage.getItem('row-verif') || ''; } catch (e) {} if (isian) { $('vNama').value = isian.nama; $('vCat').value = isian.cat; } }
  mini(o);
}
function mini(o) {
  const s = $('mini'), W = s.clientWidth || 600, H = 230, pts = [];
  const ok = x => Number.isFinite(x?.lat) && Number.isFinite(x?.lng);
  if (ok(o.aset)) pts.push([o.aset, o.aset.gardu ? 'Gardu' : 'Garis', 'a']); if (ok(o.t)) pts.push([o.t, 'Temuan', 't']);
  o.R.filter(ok).forEach(r => pts.push([r, 'Realisasi', 'r']));
  if (!pts.length) { s.style.display = 'none'; return; }
  const c = Math.cos(pts[0][0].lat * Math.PI / 180) * 111195, xs = pts.map(p => p[0].lng * c), ys = pts.map(p => -p[0].lat * 111195);
  const x0 = (Math.min(...xs) + Math.max(...xs)) / 2, y0 = (Math.min(...ys) + Math.max(...ys)) / 2;
  const tR = o.t && ok(o.t) ? cfg.tolPohon : 0, k = Math.min((W - 200) / Math.max(20, Math.max(...xs) - Math.min(...xs)), (H - 70) / Math.max(20, Math.max(...ys) - Math.min(...ys)));
  const X = i => W / 2 + (xs[i] - x0) * k, Y = i => H / 2 + (ys[i] - y0) * k, ti = pts.findIndex(p => p[2] === 't'), ai = pts.findIndex(p => p[2] === 'a');
  const col = { a: 'var(--ink)', t: 'var(--periksa)', r: 'var(--sebagian)' }; let g = '';
  if (o.aset?.garis) for (const q of o.aset.garis.g.map(R.urai)) { // ruas garis di sekitar titik
    let d = ''; q.forEach(([la, ln], i) => { const x = Math.max(-3e4, Math.min(3e4, W / 2 + (ln * c - x0) * k)), y = Math.max(-3e4, Math.min(3e4, H / 2 + (-la * 111195 - y0) * k)); d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }); g += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="3"/>`; }
  if (ti >= 0) g += `<circle cx="${X(ti)}" cy="${Y(ti)}" r="${tR * k}" fill="var(--periksa)" fill-opacity=".14" stroke="var(--periksa)" stroke-dasharray="4 4"/>`;
  pts.forEach((p, i) => { const j = p[2] === 't' ? ai : p[2] === 'r' ? ti : -1; if (j >= 0) g += `<path d="M${X(j)} ${Y(j)}L${X(i)} ${Y(i)}" stroke="var(--dim)" stroke-width="1.5"/>`; });
  // label ditumpuk agar tidak saling menutupi
  const taken = [];
  pts.forEach((p, i) => { let y = Y(i) + 5; while (taken.some(q => Math.abs(q - y) < 17)) y += 17; if (y > H - 24) { y = Y(i) + 5; while (taken.some(q => Math.abs(q - y) < 17)) y -= 17; } taken.push(y);
    const d = p[2] === 't' && ai >= 0 ? `, ${R.mt(o.dA)} dari ${o.aset.gardu ? 'gardu' : 'garis'}` : p[2] === 'r' && ti >= 0 ? `, ${R.mt(R.dist(o.t, p[0]))} dari temuan` : '', kiri = p[2] === 'a' && ti >= 0 && Math.abs(X(ti) - X(i)) < 90 ? X(i) <= X(ti) && X(i) > 60 : X(i) > W * .55;
    g += (p[2] === 'a' ? `<rect x="${X(i) - 7}" y="${Y(i) - 7}" width="14" height="14" fill="${col.a}"/>` : `<circle cx="${X(i)}" cy="${Y(i)}" r="7" fill="${col[p[2]]}"/>`) + `<text x="${X(i) + (kiri ? -14 : 14)}" y="${y}" text-anchor="${kiri ? 'end' : 'start'}">${p[1]}${d}</text>`; });
  s.innerHTML = g + (ti >= 0 ? `<text x="10" y="${H - 9}" style="font-weight:400">Lingkaran putus-putus: batas ${cfg.tolPohon} m</text>` : '');
}
async function putus(p) {
  const o = V.find(x => x.key === layar.rinci), nama = $('vNama').value.trim(), cat = $('vCat').value.trim(), id = 'putusan/' + kid(o.key.replace(':', '-'));
  try {
    if (!p) await del(id);
    else {
      if (!nama) { $('vErr').textContent = 'Isi nama verifikator.'; $('vNama').focus(); return; }
      if (p === 'setuju' && o.auto !== 'valid' && !cat) { $('vErr').textContent = 'Tulis alasan menyetujui, karena hasil otomatis bukan Valid.'; $('vCat').focus(); return; }
      if (p === 'tolak' && !cat) { $('vErr').textContent = 'Tulis alasan penolakan.'; $('vCat').focus(); return; }
      try { localStorage.setItem('row-verif', nama); } catch (e) {}
      await put(id, { key: o.key, p, oleh: nama, cat, sig: o.sig, tgl: R.tglId(hariIni()) });
    }
    tutup(); toast(p ? `Keputusan untuk ${o.no} tersimpan` : 'Keputusan dibatalkan');
  } catch (e) { $('vErr').textContent = pesan(e); }
}

/* ---------- peta ---------- */
let cam = null, geser = null, garis = [], tungguPeny = '', alasKini = 'biasa'; // cam: pusat dalam meter Web Mercator, k piksel per meter
const num = x => Number.isFinite(x?.lat) && Number.isFinite(x?.lng), KMIN = .0008, KMAX = 5;
const alas = ALAS.buat($('alas'), () => gambarPeta());
try { alasKini = localStorage.getItem('row-alas') === 'satelit' ? 'satelit' : 'biasa'; } catch (e) {}
const samaPeny = (a, b) => R.nk(a).replace(/^(FEEDER|PENYULANG) /, '') === R.nk(b).replace(/^(FEEDER|PENYULANG) /, '');
let garisLama = new Map();
function siapkanGaris() { // bentuk yang sudah diurai dipakai lagi selama barisnya sama
  const P = [...new Set(D.garis.map(r => r.peny || ''))].sort(), M = new Map();
  garis = D.garis.map(r => { const g = garisLama.get(r) || alas.siapkan(r, P.indexOf(r.peny || '')); M.set(r, g); return g; }); garisLama = M;
}
const pilih = { aset: true, temuan: true, realisasi: true }; // lapisan yang dicentang di peta
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], namaBulan = b => `${BLN[b.slice(5) - 1]} ${b.slice(0, 4)}`;
const masaPeta = tgl => { const b = $('pBulan').value; if (!b) return true; const x = String(tgl || '').slice(0, 7); return !!x && ($('pCara').value === 'kum' ? x <= b : x === b); }; // temuan memakai tanggal temuan, realisasi memakai tanggal realisasi
const hitungLapis = t => petaData(true).O.reduce((a, o) => a + (t === 'temuan' ? [o.t].filter(Boolean) : o.R).filter(x => masaPeta(x.tgl)).length, 0);
function jumlahLapis(j) { for (const k in j) document.querySelector(`[data-lapis=${k}]`).parentNode.querySelector('b').textContent = R.nf(j[k]); }
function isiBulan() { // pilihan bulan mengikuti tanggal yang ada di data
  const B = [...new Set([...D.temuan, ...D.realisasi].map(r => String(r.tgl || '').slice(0, 7)).filter(x => /^\d{4}-\d\d$/.test(x)))].sort().reverse(), k = B.join();
  if (isiBulan.k !== k) { isiBulan.k = k; opsi($('pBulan'), B.map(b => [b, namaBulan(b)]), 'Semua bulan'); }
  $('pCara').disabled = !$('pBulan').value;
}
const petaData = semua => { const a = petaData0(); return semua || pilih.aset ? a : { ...a, A: [], G: [] }; };
const petaData0 = () => { const p = $('pPeny').value, ok = x => !p || samaPeny(x, p); return { A: D.gardu.filter(a => num(a) && ok(a.peny)), O: V.filter(o => ok(o.peny)), G: garis.filter(g => ok(g.peny)) }; };
const proj = x => ALAS.ke(x.lat, x.lng);
function muatPeta() {
  const { A, O, G } = petaData(); let a = 1 / 0, b = -1 / 0, c = 1 / 0, d = -1 / 0;
  for (const p of [...A, ...O.flatMap(o => [o.t, ...o.R])].filter(num)) { const [x, y] = proj(p); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
  for (const { kotak: k } of G) { a = Math.min(a, k[0]); b = Math.max(b, k[2]); c = Math.min(c, k[1]); d = Math.max(d, k[3]); }
  if (a > b) { const [x, y] = ALAS.ke(-2.56, 140.6); cam = { x, y, k: .02, pas: true }; return; }
  const W = $('peta').clientWidth || 800, H = $('peta').clientHeight || 500;
  cam = { x: (a + b) / 2, y: (c + d) / 2, k: Math.max(KMIN, Math.min(2, (W - 70) / Math.max(60, b - a), (H - 70) / Math.max(60, d - c))), pas: true }; // pas: belum digeser, boleh disesuaikan lagi
}
function gambarPeta() {
  if ($('v-peta').hidden) return;
  const nama = new Map(); for (const p of [...V.map(o => o.peny), ...D.gardu.map(a => a.peny), ...D.garis.map(g => g.peny)]) if (p) { const k = R.nk(p).replace(/^(FEEDER|PENYULANG) /, ''); if (!nama.has(k)) nama.set(k, p); }
  if (gambarPeta.k !== [...nama.keys()].join('|')) { gambarPeta.k = [...nama.keys()].join('|'); opsi($('pPeny'), [...nama.values()].sort().map(p => [p, p]), 'Semua'); if (tungguPeny) { $('pPeny').value = tungguPeny; tungguPeny = ''; } }
  const s = $('peta'), W = s.clientWidth, H = s.clientHeight; if (!W) return;
  isiBulan(); if (!cam) muatPeta();
  const mulaiG = performance.now(); $('alas').style.transform = s.style.transform = ''; gambarPeta.cam = { ...cam };
  const p0 = $('pPeny').value; alas.gambar(cam, alasKini, pilih.aset ? garis : [], g => !p0 || samaPeny(g.peny, p0));
  document.querySelectorAll('[data-alas]').forEach(b => b.setAttribute('aria-pressed', b.dataset.alas === alasKini)); $('kredit').textContent = ALAS.kredit(alasKini);
  const X = x => { const p = proj(x); return [+(W / 2 + (p[0] - cam.x) * cam.k).toFixed(1), +(H / 2 + (p[1] - cam.y) * cam.k).toFixed(1)]; }, inn = p => p[0] > -40 && p[1] > -40 && p[0] < W + 40 && p[1] < H + 40;
  const { A, O } = petaData(), vis = A.map(a => [a, X(a)]).filter(x => inn(x[1])), tulis = vis.length < 80 && cam.k > .06; let g = '', n = 0;
  for (const [a, p] of vis.slice(0, 4000)) { const u = Math.max(4, Math.min(9, 4 + cam.k * 12)); g += `<path d="M${p[0]} ${p[1] - u}L${p[0] + u} ${p[1] + u * .8}H${p[0] - u}Z" fill="#ffd23f" stroke="#10211c" stroke-width="1.5" data-gardu="${h(a.id)}"><title>${h(a.id)}</title></path>` + (tulis ? `<text x="${p[0]}" y="${p[1] - u - 5}" text-anchor="middle">${h(a.id)}</text>` : ''); }
  const garisAset = alasKini === 'satelit' ? '#fff' : 'var(--ink)'; let gr = '', jT = 0, jR = 0, kosongK = 0;
  for (const o of O) {
    const t = pilih.temuan && o.t && masaPeta(o.t.tgl) ? o.t : null, p = num(t) ? X(t) : null;
    if (t) { jT++; if (!p) kosongK++; }
    if (p && inn(p) && n++ < 3000) {
      if (pilih.aset && num(o.aset)) g += `<path d="M${X(o.aset)}L${p}" stroke="${garisAset}"/>`;
      g += `<circle cx="${p[0]}" cy="${p[1]}" r="8" fill="var(--${o.st})" stroke="#fff" stroke-width="2" data-key="${h(o.key)}"><title>${h(o.no)}: ${R.ST[o.st]}</title></circle>`;
    }
    if (pilih.realisasi) for (const r of o.R) if (masaPeta(r.tgl)) {
      jR++; if (!num(r)) { kosongK++; continue; }
      const q = X(r), jauh = num(o.t) && R.dist(o.t, r) > cfg.tolPohon; if (!inn(q) || n++ > 3000) continue;
      if (p && jauh) g += `<path d="M${p}L${q}" stroke="var(--tidak)" stroke-width="2" stroke-dasharray="5 4"/>`;
      gr += `<path d="M${q[0]} ${q[1] - 6}l6 6l-6 6l-6 -6z" fill="#2f6fd6" stroke="${jauh ? 'var(--tidak)' : '#fff'}" stroke-width="${jauh ? 2.5 : 1.5}" data-key="${h(o.key)}"><title>${h(r.no || o.no)}: realisasi, ${R.ST[o.st]}</title></path>`;
    }
  }
  g += gr; jumlahLapis({ aset: petaData(true).G.length + petaData(true).A.length, temuan: hitungLapis('temuan'), realisasi: hitungLapis('realisasi') });
  s.innerHTML = g;
  const [la, ln] = ALAS.dari(cam.x, cam.y), z = Math.max(3, Math.min(21, Math.log2(cam.k * 2 * 20037508.34 / 256))).toFixed(0);
  $('petaKet').innerHTML = `${$('pBulan').value ? `<b>${$('pCara').value === 'kum' ? 'Kumulatif sampai ' : 'Bulan '}${namaBulan($('pBulan').value)}.</b> ` : ''}${[pilih.temuan && `${R.nf(jT)} temuan`, pilih.realisasi && `${R.nf(jR)} realisasi`].filter(Boolean).join(' dan ')}${pilih.temuan || pilih.realisasi ? ' sesuai pilihan. ' : ''}${kosongK ? `${R.nf(kosongK)} di antaranya tanpa koordinat, jadi tidak tampil. ` : ''}${garis.length ? 'Warna garis membedakan penyulang. Garis putus-putus adalah kabel, garis abu-abu tidak beroperasi. Ketuk garis atau titik untuk rincian.' : 'Belum ada garis penyulang. Unggah KML, KMZ, atau GDB berisi garis di tab Data.'}${alasKini === 'satelit' && !LOKAL ? ` Citra di sini beresolusi 10 meter, cukup untuk melihat tutupan hutan dan permukiman. <a href="https://www.google.com/maps/@?api=1&amp;map_action=map&amp;center=${la.toFixed(6)},${ln.toFixed(6)}&amp;zoom=${z}&amp;basemap=satellite" target="_blank" rel="noopener">Buka lokasi ini di satelit Google</a> untuk melihat pohon lebih dekat.` : ''}`;
  requestAnimationFrame(() => requestAnimationFrame(() => { gambarPeta.ms = performance.now() - mulaiG - 17; })); // termasuk waktu gambar di layar
  $('legenda').innerHTML = A.length || O.length ? `<span><i class="dot" style="background:#ffd23f;border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%)"></i>Gardu atau trafo</span>` + (pilih.temuan ? STK.map(k => `<span><i class="dot s-${k}"></i>${R.ST[k]}</span>`).join('') : '') + (pilih.realisasi ? '<span><i class="dot" style="background:#2f6fd6;border-radius:0;transform:rotate(45deg) scale(.8)"></i>Realisasi, tepi merah bila jauh dari temuan</span>' : '') + (vis.length > 4000 || n > 3000 ? '<span>Sebagian titik disembunyikan, perbesar atau pilih penyulang</span>' : '') : '';
}
function rincianGaris({ r }) {
  const [la, ln] = ALAS.urai(r.g[0], 1e6)[0];
  buka(r.nama || r.id, `<table class="band3"><tbody>${[...DEF.garis.cols.map(c => [c.l, h(r[c.k])]), ['Panjang di peta', r.m >= 1000 ? R.nf(r.m / 1000, 2) + ' km' : r.m + ' m'], ['Titik awal', koor({ lat: la, lng: ln })]].filter(x => x[1]).map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>${r.peny ? `<div class="aksi"><button data-hanya="${h(r.peny)}">Tampilkan penyulang ini saja</button></div>` : ''}`);
}
$('dlg').addEventListener('click', e => { const b = e.target.closest('[data-hanya]'); if (b) { $('pPeny').value = [...$('pPeny').options].find(o => samaPeny(o.value, b.dataset.hanya))?.value || ''; cam = null; tutup(); gambarPeta(); } });
function pilihAlas(m) { alasKini = m; if (cam) cam.k = Math.min(cam.k, kMaks()); try { localStorage.setItem('row-alas', m); } catch (e) {} gambarPeta(); }
const kMaks = () => alasKini === 'satelit' && !LOKAL ? 1.2 : KMAX; // citra 10 meter tidak berguna diperbesar lebih jauh
let taruh = false; // menunggu ketukan peta untuk letak gardu baru
function setTaruh(v) { taruh = v; $('taruh').setAttribute('aria-pressed', v); $('taruh').textContent = v ? 'Batal' : 'Tambah gardu di peta'; $('peta').style.cursor = v ? 'crosshair' : ''; if (v && !pilih.aset) { document.querySelector('[data-lapis=aset]').click(); } if (v) toast('Ketuk letak gardu atau trafo di peta'); }
$('taruh').onclick = () => setTaruh(!taruh);
let rafPeta = 0; let tPeta = 0;
const nanti = () => { cancelAnimationFrame(rafPeta); rafPeta = requestAnimationFrame(() => { // bila satu gambar penuh berat, geser gambar lama dulu lalu gambar ulang saat gerakan berhenti
  const c = gambarPeta.cam; if (!cam || !c || !(gambarPeta.ms > 30)) { gambarPeta(); return; }
  for (const i of ['alas', 'peta']) $(i).style.transform = `translate(${(c.x - cam.x) * cam.k}px,${(c.y - cam.y) * cam.k}px) scale(${cam.k / c.k})`;
  clearTimeout(tPeta); tPeta = setTimeout(gambarPeta, 110);
}); };
function zoom(f, sx, sy) { // titik di bawah kursor tetap di tempatnya
  if (!cam) return; const W = $('peta').clientWidth, H = $('peta').clientHeight, k = Math.max(KMIN, Math.min(kMaks(), cam.k * f)); cam.pas = false; sx ??= W / 2; sy ??= H / 2;
  cam.x += (sx - W / 2) * (1 / cam.k - 1 / k); cam.y += (sy - H / 2) * (1 / cam.k - 1 / k); cam.k = k; nanti();
}
$('zIn').onclick = () => zoom(1.8); $('zOut').onclick = () => zoom(1 / 1.8); $('zAll').onclick = () => { $('pPeny').value = ''; cam = null; gambarPeta(); };
$('pPeny').onchange = () => { cam = null; gambarPeta(); };
const jari = new Map(), diPeta = e => { const b = $('peta').parentElement.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
$('peta').addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaMode ? e.deltaY * 30 : e.deltaY)) * .003), ...diPeta(e)); }, { passive: false });
$('peta').addEventListener('pointerdown', e => { if (!cam || e.button) return; jari.set(e.pointerId, diPeta(e)); geser = { m: jari.size > 1 ? 99 : 0, k: e.target.dataset?.key, gd: e.target.dataset?.gardu }; });
addEventListener('pointermove', e => {
  const a = jari.get(e.pointerId); if (!a || !cam) return; const b = diPeta(e);
  if (jari.size === 2) { const c = [...jari].find(j => j[0] !== e.pointerId)[1], d0 = Math.hypot(a[0] - c[0], a[1] - c[1]), d1 = Math.hypot(b[0] - c[0], b[1] - c[1]); cam.x -= (b[0] - a[0]) / 2 / cam.k; cam.y -= (b[1] - a[1]) / 2 / cam.k; if (d0 > 5) zoom(d1 / d0, (b[0] + c[0]) / 2, (b[1] + c[1]) / 2); jari.set(e.pointerId, b); return; }
  geser.m += Math.hypot(b[0] - a[0], b[1] - a[1]); if (geser.m > 5) { cam.pas = false; cam.x -= (b[0] - a[0]) / cam.k; cam.y -= (b[1] - a[1]) / cam.k; nanti(); } jari.set(e.pointerId, b);
});
addEventListener('pointerup', e => { const a = jari.get(e.pointerId); if (!a) return; jari.delete(e.pointerId); const g = geser; if (jari.size || !g || g.m > 5) return; if (taruh) { const [la, ln] = ALAS.dari(cam.x + (a[0] - $('peta').clientWidth / 2) / cam.k, cam.y + (a[1] - $('peta').clientHeight / 2) / cam.k), p = { lat: +la.toFixed(6), lng: +ln.toFixed(6) }; setTaruh(false); formulir('gardu', { ...p, peny: R.terdekat(D.garis, p, 100)?.r.peny }, true); }
  else if (g.k) rincian(g.k); else if (g.gd) formulir('gardu', D.gardu.find(x => String(x.id) === g.gd), false); else { const r = alas.kena(cam, ...a, petaData().G); if (r) rincianGaris(r); } });
addEventListener('pointercancel', e => { jari.delete(e.pointerId); });
document.querySelectorAll('[data-lapis]').forEach(c => { c.onchange = () => { pilih[c.dataset.lapis] = c.checked; gambarPeta(); }; });
$('pBulan').onchange = $('pCara').onchange = () => gambarPeta();
/* layar penuh: peta selalu memenuhi jendela, dan memakai layar penuh browser bila diizinkan */
function setPenuh(v) {
  if (document.body.classList.contains('penuh') === v) return;
  document.body.classList.toggle('penuh', v); $('penuh').setAttribute('aria-pressed', v); $('penuh').textContent = v ? (innerWidth < 641 ? 'Keluar' : 'Keluar layar penuh') : 'Layar penuh';
  if (v) { try { Promise.resolve(document.documentElement.requestFullscreen?.()).catch(() => {}); } catch (e) {} } else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
$('penuh').onclick = () => setPenuh(!document.body.classList.contains('penuh'));
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setPenuh(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').open) setPenuh(false); });
addEventListener('hashchange', () => { if (location.hash !== '#peta') setPenuh(false); });
let lebar = ''; const ro = new ResizeObserver(() => { const w = $('peta').clientWidth && `${$('peta').clientWidth}x${$('peta').clientHeight}`; if (w && w !== lebar) { lebar = w; if (cam?.pas) cam = null; gambarPeta(); } }); ro.observe($('peta'));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => nanti());
const mo = new MutationObserver(() => nanti()); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

/* ---------- data ---------- */
const tampil = (c, v) => v === undefined ? '' : c.type === 'date' ? R.tglId(v) : c.type === 'pos' ? R.nf(v, 2) : String(v);
function gambarInfoGaris() {
  const m = metaOf('garis'), L = D.garis, P = new Set(L.map(r => r.peny).filter(Boolean));
  $('garisInfo').innerHTML = (L.length ? `<p style="margin:0"><b>${R.nf(L.length)} segmen, ${P.size} penyulang, ${R.nf(L.reduce((a, r) => a + r.m, 0) / 1000, 0)} km</b></p><p class="dim">Diperbarui ${h(m.at)} dari ${h(m.file)}</p>` : '<p class="dim">Belum ada garis. Unggah KML, KMZ, atau GDB yang berisi garis jaringan, lalu garisnya tampil di tab Peta.</p>')
    + `<div class="aksi"><button data-geo="garis">Perbarui garis penyulang</button>${L.length ? '<a class="btn sec" href="#peta">Lihat di peta</a>' : ''}${m.prev?.n ? '<button class="sec" data-balik="garis">Kembalikan garis sebelumnya</button>' : ''}${L.length ? '<button class="bad" data-hapustanya="garis">Hapus garis</button>' : ''}</div>`;
}
function gambarInfoGardu() {
  const L = D.gardu, kva = L.reduce((a, r) => a + (r.kva || 0), 0);
  $('garduInfo').innerHTML = `<p class="dim">${L.length ? `<b>${R.nf(L.length)} gardu atau trafo</b>${kva ? `, ${R.nf(kva)} kVA` : ''}. ` : 'Belum ada gardu. '}Isi satu per satu, letakkan di peta, atau unggah titik dari GDB, KMZ, KML, atau Excel.</p><div class="aksi"><button data-tambah="gardu">Tambah gardu atau trafo</button><button class="sec" data-dipeta>Letakkan di peta</button><button class="sec" data-geo="gardu">Unggah titik gardu</button></div>`;
}
function gambarData() {
  gambarSheet(); gambarInfoGaris(); gambarInfoGardu();
  $('unduhTpl').hidden = !dl; $('unduhData').hidden = !dl || !TB.some(t => D[t].length);
  $('tabel3').innerHTML = TB.map(t => `<button data-tab="${t}" aria-pressed="${t === tab}"><b>${R.nf(D[t].length)}</b>${F[t].nama}<br><small>${metaOf(t).at ? 'Diunggah ' + h(metaOf(t).at) : 'Belum ada unggahan'}</small></button>`).join('');
  $('namaTab').textContent = F[tab].nama.toLowerCase();
  const q = $('cariD').value.trim().toLowerCase(), cs = F[tab].cols, L = q ? D[tab].filter(r => Object.values(r).some(v => String(v).toLowerCase().includes(q))) : D[tab];
  if (halD * PER >= L.length) halD = 0;
  const m = metaOf(tab);
  $('baris').innerHTML = (L.length ? `<div class="scroll"><table><thead><tr>${cs.map(c => `<th>${h(c.l)}</th>`).join('')}</tr></thead><tbody>${L.slice(halD * PER, (halD + 1) * PER).map(r => `<tr class="klik" tabindex="0" data-baris="${h(r[F[tab].key])}">${cs.map((c, i) => `<td>${i ? h(tampil(c, r[c.k])) : `<b>${h(r[c.k])}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${halaman(L.length, halD, 'hald')}` : `<div class="kosong"><p>${q ? 'Tidak ada baris yang cocok.' : `Belum ada data ${F[tab].nama.toLowerCase()}. Unggah file atau tambah baris satu per satu.`}</p></div>`)
    + `<div class="aksi">${m.prev ? '<button class="sec" id="balik">Kembalikan ke sebelum unggahan terakhir</button>' : ''}${D[tab].length ? '<button class="bad" id="hapusSemua">Hapus semua ' + F[tab].nama.toLowerCase() + '</button>' : ''}</div>`;
}
function formulir(t, row, baru, isian) {
  layar = { form: t, no: baru ? null : row[F[t].key], awal: row || {} };
  const nilai = isian || Object.fromEntries(F[t].cols.map(c => [c.k, row?.[c.k] ?? '']));
  const dl2 = { aset: 'gardu', tem: 'temuan', peny: 'peny' }, PN = [...new Set(D.garis.map(r => r.peny).filter(Boolean))].sort();
  buka(baru ? `Tambah ${F[t].nama.toLowerCase()}` : `Ubah ${row[F[t].key]}`, `<form id="fr" novalidate><div class="grid">${F[t].cols.map(c => {
    const at = `id="f_${c.k}" name="${c.k}"`, v = h(nilai[c.k]), kunci = !baru && c.k === F[t].key;
    const inp = c.list ? `<select ${at}><option value=""></option>${[...new Set([...c.list, nilai[c.k]].filter(Boolean))].map(x => `<option ${x === nilai[c.k] ? 'selected' : ''}>${h(x)}</option>`).join('')}</select>`
      : c.type === 'date' ? `<input type="date" ${at} value="${v}">`
      : `<input ${at} value="${v}" ${kunci ? 'readonly' : ''} ${['int'].includes(c.type) ? 'inputmode="numeric"' : c.type === 'pos' ? 'inputmode="decimal"' : ''} ${dl2[c.k] && t !== dl2[c.k] ? `list="dl_${c.k}"` : ''} autocomplete="off">`;
    return `<label>${h(c.l)}${c.req === 2 ? ' (wajib)' : ''}${inp}</label>`;
  }).join('')}</div>${(F[t].cols.some(c => c.k === 'peny') ? `<datalist id="dl_peny">${PN.map(p => `<option value="${h(p)}">`).join('')}</datalist>` : '') + Object.entries(dl2).filter(([k, x]) => x !== t && k !== 'peny' && F[t].cols.some(c => c.k === k)).map(([k, x]) => `<datalist id="dl_${k}">${D[x].slice(0, 3000).map(r => `<option value="${h(r[F[x].key])}">`).join('')}</datalist>`).join('')}
  <p class="dim" style="margin-top:12px">Koordinat dari Google Maps bisa ditempel sekaligus di kolom Latitude.</p><p class="err" id="fErr" role="alert"></p>
  <div class="aksi"><button type="submit">Simpan</button>${baru ? '' : '<button type="button" class="bad" id="hapusBaris">Hapus baris</button>'}</div></form>`);
}
const isiForm = () => Object.fromEntries(F[layar.form].cols.map(c => [c.k, $('f_' + c.k).value]));
async function simpanForm() {
  const t = layar.form, v = isiForm(), { row, err, warn } = R.cleanRow(t, c => v[c.k]), k = row[F[t].key];
  if (!layar.no && k && D[t].some(r => R.nk(r[F[t].key]) === R.nk(k))) err.push(`${F[t].cols[0].l} ${k} sudah dipakai`);
  if (err.length || warn.length) { $('fErr').textContent = [...err, ...warn.map(w => w.replace(', dikosongkan', ''))].join('. ') + '.'; return; }
  try { await put(`ubah/${t}~${kid(k)}`, { t, gen: metaOf(t).gen, k, row }); tutup(); toast(`${k} tersimpan`); } catch (e) { $('fErr').textContent = pesan(e); }
}
async function hapusBaris() {
  const t = layar.form, k = layar.no, p = `ubah/${t}~${kid(k)}`, gen = metaOf(t).gen, row = D[t].find(r => R.nk(r[F[t].key]) === R.nk(k));
  try { await put(p, { t, gen, k, row: null }); tutup(); toast(`${k} dihapus`, 'Urungkan', () => put(p, { t, gen, k, row }).catch(e => toast(pesan(e)))); } catch (e) { $('fErr').textContent = pesan(e); }
}

/* ---------- unggah ---------- */
let pustaka;
const skrip = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = () => globalThis.ExcelJS ? ok(globalThis.ExcelJS) : no(new Error('lib')); s.onerror = () => no(new Error('lib')); document.head.append(s); });
const excel = () => pustaka ||= skrip('exceljs.min.js').catch(() => skrip('https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js')).catch(e => { pustaka = null; throw e; });
const berkasPeta = f => /\.(kml|kmz|gdb|zip|gdbtable|gdbtablx|cdf)$/i.test(f.name);
async function baca(files, sasaran = '') {
  if (!files.length) return;
  if (!siap && !demo()) { toast('Tunggu sampai data selesai dimuat'); return; }
  toast('Membaca file…'); const H = [], salah = [], geo = files.filter(berkasPeta);
  for (const f of files) {
    if (berkasPeta(f)) continue;
    try {
      if (/\.(csv|txt)$/i.test(f.name)) { const p = R.parseMatrix(R.parseCsv(await f.text()), f.name); p ? H.push({ ...p, file: f.name }) : salah.push(`${f.name}: judul kolom tidak dikenali`); }
      else if (/\.xls$/i.test(f.name)) salah.push(`${f.name}: format .xls lama tidak didukung, simpan ulang sebagai .xlsx`);
      else {
        const E = await excel(), wb = new E.Workbook(); await wb.xlsx.load(await f.arrayBuffer());
        const P = wb.worksheets.map(w => R.parseMatrix(R.wsMatrix(w), w.name)).filter(Boolean);
        P.length ? P.forEach(p => H.push({ ...p, file: f.name })) : salah.push(`${f.name}: tidak ada sheet Gardu, Temuan, atau Realisasi`);
      }
    } catch (e) { salah.push(e.message === 'lib' ? 'Pembaca Excel gagal dimuat. Periksa koneksi, atau simpan file sebagai CSV.' : `${f.name}: file tidak bisa dibaca`); }
  }
  if (geo.length) { await bacaPeta(geo, sasaran, H, salah); return; }
  $('toast').hidden = true; pratinjau(H, salah);
}
/* ---------- file peta: KML, KMZ, GDB ---------- */
let lapis = null; // { L: lapisan, H: sheet lain yang ikut diunggah, salah }
async function bacaPeta(files, sasaran, H, salah) {
  const total = files.reduce((a, f) => a + f.size, 0);
  if (total > 400e6) { $('toast').hidden = true; pratinjau(H, [...salah, 'File lebih dari 400 MB. Bagi menjadi beberapa file yang lebih kecil.']); return; }
  const B = []; for (const f of files) { try { B.push({ nama: f.webkitRelativePath || f.jalur || f.name, buf: await f.arrayBuffer() }); } catch (e) { salah.push(`${f.name}: file tidak bisa dibaca`); } }
  const { lapis: L, salah: s } = await GEO.baca(B); salah.push(...s); $('toast').hidden = true;
  if (!L.length) { pratinjau(H, salah); return; }
  const cocok = L.some(x => x.tebakan === sasaran);
  L.forEach(x => { x.t = !sasaran ? x.tebakan : L.length === 1 ? sasaran : cocok && x.tebakan === sasaran ? sasaran : ''; x.peta = x.t ? R.petaAwal(x.t, x.kolom, GEO.LAT, GEO.LNG) : {}; });
  lapis = { L, H, salah, sasaran }; gambarLapis();
}
function pilihanKolom(x, c, i) {
  const v = x.peta[c.k] || '', key = c.k === DEF[x.t].key, op = (a, b) => `<option value="${h(a)}" ${a === v || a === 't:' && v.startsWith('t:') ? 'selected' : ''}>${h(b)}</option>`;
  const contoh = v.startsWith('c:') ? x.baris.map(b => b[v.slice(2)]).find(y => y !== undefined && String(y).trim() !== '') : undefined;
  return `<label>${h(c.l)}${c.req === 2 ? ' (wajib)' : ''}<select data-kol="${c.k}" data-i="${i}">${op('', 'Tidak diambil')}${key && x.t !== 'garis' && x.kolom.includes(GEO.LAT) ? op('a:koor', 'Buat nomor dari koordinat') : ''}${key ? '' : op('t:', 'Isi sama untuk semua')}<optgroup label="Kolom di file">${x.kolom.map(k => op('c:' + k, k)).join('')}</optgroup></select>${v.startsWith('t:') ? (c.list ? `<select data-tetap="${c.k}" data-i="${i}" aria-label="Isi ${h(c.l)}"><option value="">Pilih</option>${c.list.map(y => `<option ${v.slice(2) === y ? 'selected' : ''}>${y}</option>`).join('')}</select>` : `<input data-tetap="${c.k}" data-i="${i}" ${c.type === 'date' ? 'type="date"' : ''} value="${h(v.slice(2))}" aria-label="Isi ${h(c.l)}">`) : contoh !== undefined ? `<span class="kecil">Contoh: ${h(String(contoh).slice(0, 60))}</span>` : ''}</label>`;
}
function gambarLapis() {
  const { L, salah } = lapis;
  buka('Cocokkan kolom file peta', `${salah.map(s => `<p class="err">${h(s)}</p>`).join('')}<p class="dim">Periksa tujuan dan kolom tiap lapisan. Data lama dengan nomor yang sama dilengkapi, dan isian kosong di file tidak menghapus data lama.</p>
  ${L.map((x, i) => `<section class="lapis"><h3>${h(x.nama)}</h3><p class="dim">${R.nf(x.baris.length)} objek. ${x.catatan.map(h).join(' ')}</p><label>Masukkan ke<select data-tuju="${i}"><option value="">Lewati lapisan ini</option>${TG.filter(t => t !== 'garis' || x.garis).map(t => `<option value="${t}" ${x.t === t ? 'selected' : ''}>${DEF[t].judul}</option>`).join('')}</select></label>
  ${x.t ? `<div class="grid">${DEF[x.t].cols.filter(c => c.req || x.peta[c.k]).map(c => pilihanKolom(x, c, i)).join('')}</div>${(s => s.length ? `<details ${x.buka ? 'open' : ''} data-lain="${i}"><summary>${s.length} kolom opsional lain</summary><div class="grid">${s.map(c => pilihanKolom(x, c, i)).join('')}</div></details>` : '')(DEF[x.t].cols.filter(c => !c.req && !x.peta[c.k]))}` : ''}</section>`).join('')}
  <p class="err" id="lErr" role="alert"></p><div class="aksi"><button data-periksa>Periksa data</button><button class="sec" data-tutup>Batal</button></div>`);
  layar = { impor: true };
}
$('dlg').addEventListener('change', e => {
  const d = e.target.dataset; if (!lapis || !('tuju' in d || 'kol' in d || 'tetap' in d)) return;
  const x = lapis.L[d.tuju ?? d.i], y = $('dlg').scrollTop;
  if ('tetap' in d) { x.peta[d.tetap] = 't:' + e.target.value; return; }
  if ('tuju' in d) { x.t = e.target.value; x.peta = x.t ? R.petaAwal(x.t, x.kolom, GEO.LAT, GEO.LNG) : {}; }
  else { x.buka = !!e.target.closest('details'); x.peta[d.kol] = e.target.value; }
  gambarLapis(); $('dlg').scrollTop = y; $('dlg').querySelector('tuju' in d ? `[data-tuju="${d.tuju}"]` : 't:' === e.target.value ? `[data-tetap="${d.kol}"][data-i="${d.i}"]` : `[data-kol="${d.kol}"][data-i="${d.i}"]`)?.focus({ preventScroll: true });
});
async function periksaPeta(tombol) {
  const L = lapis.L.filter(x => x.t);
  if (!L.length && !lapis.H.length) { $('lErr').textContent = 'Pilih tujuan untuk paling sedikit satu lapisan.'; return; }
  for (const x of L) { const c = DEF[x.t].cols[0]; if (x.t !== 'garis' && !x.peta[c.k]) { $('lErr').textContent = `Pilih kolom untuk ${c.l} pada ${x.nama}.`; return; } }
  tombol.disabled = true; tombol.textContent = 'Memeriksa…';
  if (!TG.every(lengkap)) await ambilIsi();
  await new Promise(r => setTimeout(r, 30));
  if (!TG.every(lengkap)) { $('lErr').textContent = 'Data lama belum termuat seluruhnya. Periksa koneksi lalu coba lagi.'; tombol.disabled = false; tombol.textContent = 'Periksa data'; return; }
  const kini = Object.fromEntries(TG.map(t => { const M = new Map(barisOf(t).map(r => [R.nk(r[DEF[t].key]), r])); lapis.H.filter(p => p.t === t && !p.gagal).forEach(p => p.rows.forEach(r => M.set(R.nk(r[DEF[t].key]), r))); return [t, [...M.values()]]; }));
  const H = [...lapis.H];
  for (const t of TG) for (const x of L) if (x.t === t) { const p = R.dariPeta(t, x.baris, x.peta, kini[t]); kini[t] = p.semua; delete p.semua; H.push({ ...p, file: x.nama, geo: true }); }
  pratinjau(H, lapis.salah);
}
async function berkasTarik(dt) { // folder .gdb yang ditarik langsung ke halaman
  const E = [...dt.items || []].map(i => i.webkitGetAsEntry?.()).filter(Boolean), out = [], F0 = [...dt.files];
  if (!E.some(e => e.isDirectory)) return F0;
  const jalan = async e => {
    if (e.isFile) { const f = await new Promise((a, b) => e.file(a, b)); f.jalur = e.fullPath.slice(1); out.push(f); return; }
    const r = e.createReader(); for (;;) { const L = await new Promise((a, b) => r.readEntries(a, b)); if (!L.length) break; for (const x of L) await jalan(x); }
  };
  for (const e of E) await jalan(e).catch(() => {});
  return dalamFolder(out);
}
const dalamFolder = L => L.filter(f => berkasPeta(f) || /\.(xlsx|xlsm|csv)$/i.test(f.name));
let impor = [];
function pratinjau(H, salah) {
  impor = TG.map(t => { // gabungkan sheet yang sama dari beberapa file
    const P = H.filter(x => x.t === t && !x.gagal); if (!P.length) return null;
    const M = new Map(); P.forEach(p => p.rows.forEach(r => M.set(R.nk(r[DEF[t].key]), r)));
    return { t, rows: [...M.values()], P };
  }).filter(Boolean);
  const daft = (j, L) => L.length ? `<details><summary>${L.length} ${j}</summary><ul>${L.slice(0, 100).map(x => `<li>${H.some(y => y.geo) ? 'Objek' : 'Baris'} ${x.baris}${x.key ? ` (${h(x.key)})` : ''}: ${h(x.sebab)}</li>`).join('')}${L.length > 100 ? `<li>dan ${L.length - 100} lainnya</li>` : ''}</ul></details>` : '';
  const isi = impor.map(x => {
    const lama = new Set(D[x.t].map(r => R.nk(r[DEF[x.t].key]))), sama = x.rows.filter(r => lama.has(R.nk(r[DEF[x.t].key]))).length, g = k => x.P.flatMap(p => p[k]);
    const kr = [...new Set(g('kurang'))];
    return `<h3>${DEF[x.t].judul}</h3><p style="margin:0 0 6px"><b>${R.nf(x.rows.length)} baris siap disimpan</b>: ${R.nf(x.rows.length - sama)} baru, ${R.nf(sama)} memperbarui nomor yang sudah ada${(n => n ? `, ${R.nf(n)} lainnya sudah sama` : '')(x.P.reduce((a, p) => a + (p.sama || 0), 0))}.</p>${kr.length ? `<p class="err">Kolom tidak ditemukan: ${kr.map(h).join(', ')}</p>` : ''}${daft('baris ditolak', g('tolak'))}${daft(x.P.some(p => p.geo) ? 'catatan isian' : 'isian dikosongkan karena tidak valid', g('warn'))}${daft('nomor ganda', g('ganda'))}`;
  }).join('');
  const bisa = impor.some(x => x.rows.length), geo = H.some(x => x.geo), ulang = geo ? '<button class="sec" data-ulang>Ubah kolom</button>' : '';
  buka('Periksa hasil unggahan', `${[...salah, ...H.filter(x => x.gagal).map(x => `Sheet ${x.sheet}: ${x.gagal}`)].map(s => `<p class="err">${h(s)}</p>`).join('')}${isi}${bisa && geo ? `<p class="dim" style="margin-top:16px">Data lama yang tidak ada di file tetap disimpan. Pembaruan ini bisa dikembalikan satu langkah di tab Data.</p><p class="err" id="iErr" role="alert"></p><div class="aksi"><button data-simpan="gabung">Simpan pembaruan</button>${ulang}</div>` : bisa ? `<h3>Cara menyimpan</h3><p class="dim">Gabungkan mempertahankan data lama yang tidak ada di file. Ganti menghapus data lama pada tabel yang diunggah. Keduanya bisa dikembalikan satu langkah di tab Data.</p><p class="err" id="iErr" role="alert"></p><div class="aksi"><button data-simpan="gabung">Gabungkan</button><button class="sec" data-simpan="ganti">Ganti data lama</button></div>` : `<p>${impor.some(x => x.P.some(p => p.sama)) ? 'Tidak ada perubahan yang perlu disimpan.' : 'Tidak ada baris yang bisa disimpan.'}</p><div class="aksi">${ulang}</div>`}`);
  layar = { impor: true };
}
async function tulisTabel(t, rows, file) {
  const m = metaOf(t), gen = Date.now().toString(36), P = [[]]; let b = 0;
  for (const r of rows) { const n = new Blob([JSON.stringify(r)]).size + 1; if (b + n > 15e4) { P.push([]); b = 0; } P.at(-1).push(r); b += n; }
  const n = rows.length ? P.length : 0;
  for (let i = 0; i < n; i++) await put(`isi/${t}-${gen}-${i}`, { rows: P[i] });
  const d = new Date(), { prev, ...now } = m;
  await put('tabel/' + t, { gen, n, jml: rows.length, file, at: `${R.tglId(hariIni())} ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`, prev: now });
  if (prev) (async () => { // buang versi yang lebih lama dari satu langkah
    for (let i = 0; i < prev.n; i++) await del(`isi/${t}-${prev.gen}-${i}`);
    for (const [k, u] of [...docs.ubah]) if (u.t === t && u.gen === prev.gen) await del('ubah/' + k);
  })().catch(() => {});
}
async function simpanImpor(cara, tombol) {
  document.querySelectorAll('[data-simpan]').forEach(b => { b.disabled = true; }); tombol.textContent = 'Menyimpan…';
  try {
    for (const x of impor) if (x.rows.length) {
      if (!lengkap(x.t)) { await ambilIsi(); if (!lengkap(x.t)) throw {}; }
      const M = new Map(cara === 'gabung' ? barisOf(x.t).map(r => [R.nk(r[DEF[x.t].key]), r]) : []);
      x.rows.forEach(r => M.set(R.nk(r[DEF[x.t].key]), r));
      await tulisTabel(x.t, [...M.values()], x.P.map(p => p.file).join(', ').slice(0, 200));
    }
    const s = impor.filter(x => x.rows.length).map(x => `${x.rows.length} ${DEF[x.t].nama.toLowerCase()}`).join(', ');
    cam = null; tutup(); toast(`Tersimpan: ${s}`, 'Lihat hasil', () => { location.hash = impor.every(x => x.t === 'garis') ? 'peta' : 'hasil'; });
  } catch (e) { $('iErr').textContent = pesan(e); document.querySelectorAll('[data-simpan]').forEach(b => { b.disabled = false; b.textContent = b.dataset.simpan === 'gabung' ? impor.some(x => x.P.some(p => p.geo)) ? 'Simpan pembaruan' : 'Gabungkan' : 'Ganti data lama'; }); }
}
/* ---------- Google Sheet ---------- */
let mcp = null;
const idSheet = u => (String(u || '').match(/\/spreadsheets\/d\/([\w-]{20,})/) || [])[1] || '';
const tautan = () => docs.atur.get('sheet')?.url || '';
function gambarSheet() {
  if (document.activeElement !== $('gsUrl') && !$('gsUrl').dataset.kotor) $('gsUrl').value = tautan();
  const id = idSheet($('gsUrl').value); $('gsBuka').hidden = !id; if (id) $('gsBuka').href = `https://docs.google.com/spreadsheets/d/${id}/edit`;
  $('gsAmbil').disabled = !(mcp || LOKAL);
  $('gsKet').textContent = LOKAL ? 'Sheet harus dibagikan sebagai "Siapa saja yang memiliki link" agar bisa dibaca dari sini. Semua yang memegang tautannya bisa melihat isinya.' : mcp ? 'Data dibaca dengan akun Google yang terhubung ke Claude. Sheet tidak perlu dibuka untuk umum.' : 'Pengambilan data tidak tersedia di tampilan ini. Unduh sheet sebagai .xlsx lalu unggah di atas.';
}
const galatSheet = e => ({ needs_reauth: 'Sambungan Google Sheets kedaluwarsa. Hubungkan ulang di Pengaturan Claude, bagian Konektor.', server_not_connected: 'Google Sheets belum terhubung. Hubungkan di Pengaturan Claude, bagian Konektor.', selection_required: 'Pilih dulu akun Google Sheets yang dipakai, lalu coba lagi.', not_in_manifest: 'Akses ke Google Sheets tidak diizinkan untuk aplikasi ini.', consent_required: 'Izinkan akses Google Sheets, lalu coba lagi.', approval_required: 'Izinkan pembacaan Google Sheets, lalu coba lagi.', blocked_by_policy: 'Google Sheets tidak tersedia untuk akun ini.', tool_error: 'Sheet tidak bisa dibaca. Pastikan tautannya benar, akun Anda punya akses, dan nama sheet Gardu, Temuan, serta Realisasi tidak diubah.', response_too_large: 'Data sheet terlalu besar. Unduh sebagai .xlsx lalu unggah.', rate_limited: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.', publik: 'Sheet tidak bisa dibaca. Pastikan sudah dibagikan lewat link.' }[e?.code] || 'Google Sheets tidak menjawab. Coba lagi sebentar lagi.');
async function bacaSheet(id, nama) {
  if (LOKAL) {
    const x = await fetch(`https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(nama)}`).catch(() => null);
    if (!x?.ok || !/csv/.test(x.headers.get('content-type') || '')) throw { code: 'publik' };
    return R.parseCsv(await x.text());
  }
  const M = [], N = 1500; // dibaca bertahap agar tidak melewati batas ukuran jawaban
  for (let a = 1; a < 60000; a += N) {
    let v;
    try { const x = await mcp.callTool('Google Sheets', 'get_values', { spreadsheetId: id, range: `${nama}!A${a}:O${a + N - 1}` }), p = typeof x.payload === 'string' ? JSON.parse(x.payload) : x.payload; v = p?.values || p?.content?.values; }
    catch (e) { if (a > 1 && e?.code === 'tool_error' && /grid/i.test(e.message || '')) break; throw e; } // melewati baris terakhir sheet
    if (!v?.length) break;
    v.forEach((b, i) => { M[a - 1 + i] = b; });
  }
  return Array.from(M, b => b || []);
}
async function ambilSheet() {
  const b = $('gsAmbil'), url = $('gsUrl').value.trim(), id = idSheet(url); $('gsErr').textContent = '';
  if (!id) { $('gsErr').textContent = 'Tempel tautan Google Sheet yang lengkap.'; $('gsUrl').focus(); return; }
  if (!siap && !demo()) { toast('Tunggu sampai data selesai dimuat'); return; }
  b.disabled = true; b.textContent = 'Mengambil…';
  try {
    const H = []; for (const t of TB) { const p = R.parseMatrix(await bacaSheet(id, F[t].nama), F[t].nama); if (p) H.push({ ...p, file: 'Google Sheet' }); }
    if (url !== tautan()) await put('atur/sheet', { url }).catch(() => {}); delete $('gsUrl').dataset.kotor;
    pratinjau(H, []);
  } catch (e) { $('gsErr').textContent = galatSheet(e); }
  b.textContent = 'Ambil data dari sheet'; gambarSheet();
}
async function unduh(btn, nama, buat) {
  const s = btn.textContent; btn.disabled = true; btn.textContent = 'Menyiapkan…';
  try { const wb = buat(await excel()); await dl.save({ filename: nama, data: await wb.xlsx.writeBuffer() }); }
  catch (e) { if (e?.code !== 'declined') toast(e?.message === 'lib' ? 'Pembuat Excel gagal dimuat. Periksa koneksi.' : 'File belum terunduh. Coba lagi, atau buka di browser komputer.'); }
  btn.disabled = false; btn.textContent = s;
}

/* ---------- aturan ---------- */
const AT = [['tolAset', 'Jarak maksimum temuan ke garis atau gardu (m)'], ['tolPohon', 'Jarak maksimum realisasi ke titik temuan (m)'], ['minTM', 'Jarak aman minimum SUTM setelah pangkas (m)'], ['minTR', 'Jarak aman minimum SUTR setelah pangkas (m)'], ['slaT', 'Target prioritas Tinggi (hari)'], ['slaS', 'Target prioritas Sedang (hari)'], ['slaR', 'Target prioritas Rendah (hari)'], ['wajibFoto', 'Foto sesudah wajib ada'], ['wajibIzin', 'No izin atau BA wajib untuk Tebang']];
let aturKotor = false;
function gambarAturan() {
  if (aturKotor) return;
  $('fAtur').innerHTML = AT.map(([k, l]) => typeof R.CFG[k] === 'boolean' ? `<label class="cek"><input type="checkbox" id="a_${k}" ${cfg[k] ? 'checked' : ''}>${l}</label>` : `<label>${l}<input id="a_${k}" inputmode="decimal" value="${String(cfg[k]).replace('.', ',')}"></label>`).join('') + '<p class="err" id="aErr" role="alert" style="grid-column:1/-1;margin:0"></p><div class="aksi"><button type="submit">Simpan aturan</button><button type="button" class="sec" id="aAwal">Pakai nilai awal</button></div>';
}
$('fAtur').addEventListener('input', () => { aturKotor = true; });
$('fAtur').addEventListener('submit', async e => {
  e.preventDefault(); const v = {};
  for (const [k, l] of AT) { const x = $('a_' + k); if (x.type === 'checkbox') v[k] = x.checked; else { const [n, er] = R.conv({ type: 'pos', l }, x.value); if (er || n === '') { $('aErr').textContent = er || `${l} kosong`; x.focus(); return; } v[k] = n; } }
  try { await put('atur/umum', v); aturKotor = false; toast('Aturan tersimpan, hasil dihitung ulang'); hitung(); } catch (er) { $('aErr').textContent = pesan(er); }
});
$('arti').innerHTML = [['valid', 'Semua pemeriksaan lolos, atau disetujui verifikator.'], ['periksa', 'Data kurang lengkap atau ada kejanggalan ringan, misalnya foto kosong atau jumlah pohon lebih banyak dari temuan. Perlu dilihat verifikator.'], ['tidak', 'Ada pertentangan data: ID aset tidak terdaftar atau berbeda, lokasi pekerjaan terlalu jauh, tanggal mendahului temuan, tebang hanya dipangkas, jarak aman belum tercapai, foto dipakai dua kali, atau realisasi tanpa temuan.'], ['sebagian', 'Data cocok, tetapi jumlah pohon yang dikerjakan masih kurang dari temuan.'], ['belum', 'Belum ada realisasi untuk temuan ini. Yang lewat target hari diberi tanda.']].map(([k, s]) => `<dt>${tag(k)}</dt><dd>${s}</dd>`).join('');

/* ---------- navigasi dan kejadian ---------- */
const VW = ['hasil', 'peta', 'data', 'aturan'];
const kini = () => VW.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'hasil';
function rute() { const v = kini(); VW.forEach(x => { $('v-' + x).hidden = x !== v; }); document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); gambar(); }
function gambar() { info(); const v = kini(); gambarHasil(); if (v === 'peta') gambarPeta(); else if (v === 'data') gambarData(); else if (v === 'aturan') gambarAturan(); }
addEventListener('hashchange', () => { rute(); scrollTo(0, 0); });
$('cari').oninput = () => { hal = 0; gambarDaftar(); }; ['fSt', 'fPeny', 'fTind'].forEach(i => { $(i).onchange = () => { hal = 0; gambarDaftar(); }; });
$('cariD').oninput = () => { halD = 0; gambarData(); };
$('gsAmbil').onclick = ambilSheet;
$('gsUrl').oninput = () => { $('gsUrl').dataset.kotor = 1; gambarSheet(); };
$('tambah').onclick = () => formulir(tab, null, true);
$('file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; baca(f); };
['dragover', 'dragleave', 'drop'].forEach(n => $('drop').addEventListener(n, e => { e.preventDefault(); $('drop').classList.toggle('on', n === 'dragover'); if (n === 'drop') berkasTarik(e.dataTransfer).then(f => baca(f)); }));
let sasar = ''; // tabel yang dituju tombol Perbarui
for (const i of ['fileGeo', 'dirGeo']) $(i).onchange = e => { const f = [...e.target.files]; e.target.value = ''; const L = i === 'dirGeo' ? f.filter(berkasPeta) : f; L.length ? baca(L, sasar) : toast('Folder itu tidak berisi data GDB, KMZ, atau KML'); };
$('unduhTpl').onclick = e => unduh(e.target, 'Template validasi ROW pohon.xlsx', E => R.buildTemplate(E, null, cfg));
$('unduhData').onclick = e => unduh(e.target, `Data ROW pohon ${hariIni()}.xlsx`, E => R.buildTemplate(E, D, cfg));
$('unduhLap').onclick = e => unduh(e.target, `Laporan validasi ROW ${hariIni()}.xlsx`, E => R.buildReport(E, V, cfg, hariIni()));
function mulaiContoh() { // contoh ikut membawa garis dan gardu rekaan
  asli = docs; docs = kosong(); const X = R.example(hariIni());
  for (const t of TG) { docs.isi.set(`${t}-contoh-0`, { rows: X[t] }); docs.tabel.set(t, { gen: 'contoh', n: 1, jml: X[t].length }); }
  cam = null; aturKotor = false; hitung();
}
document.addEventListener('click', e => {
  const c = s => e.target.closest(s); let x;
  if (x = c('.hero [data-st]')) { $('fSt').value = $('fSt').value === x.dataset.st ? '' : x.dataset.st; hal = 0; gambarDaftar(); $('daftar').scrollIntoView({ block: 'nearest' }); }
  else if (x = c('[data-peny]')) { $('fPeny').value = $('fPeny').value === x.dataset.peny ? '' : x.dataset.peny; hal = 0; gambarDaftar(); }
  else if (x = c('tr[data-key]')) rincian(x.dataset.key);
  else if (x = c('[data-hal]')) { hal += +x.dataset.hal; gambarDaftar(); $('daftar').scrollIntoView(); }
  else if (x = c('[data-hald]')) { halD += +x.dataset.hald; gambarData(); }
  else if (x = c('[data-alas]')) pilihAlas(x.dataset.alas);
  else if (c('[data-reset]')) { ['cari', 'fSt', 'fPeny', 'fTind'].forEach(i => { $(i).value = ''; }); gambarDaftar(); }
  else if (c('[data-contoh]')) mulaiContoh();
  else if (c('#keluarDemo')) { docs = asli; asli = null; cam = null; aturKotor = false; hitung(); ambilIsi(); }
  else if (x = c('[data-tab]')) { tab = x.dataset.tab; halD = 0; $('cariD').value = ''; gambarData(); }
  else if (x = c('tr[data-baris]')) formulir(tab, D[tab].find(r => String(r[F[tab].key]) === x.dataset.baris), false);
  else if (x = c('[data-ubah]')) { const o = V.find(v => v.key === layar.rinci); formulir(x.dataset.ubah, x.dataset.ubah === 'temuan' ? o.t : o.R.find(r => r.no === x.dataset.no), false); }
  else if (c('[data-real]')) { const t = V.find(v => v.key === layar.rinci).t; formulir('realisasi', { tem: t.no, aset: t.aset, tind: t.rek }, true); }
  else if (x = c('[data-putus]')) putus(x.dataset.putus);
  else if (x = c('[data-tambah]')) formulir(x.dataset.tambah, null, true);
  else if (c('[data-dipeta]')) { location.hash = 'peta'; setTimeout(() => setTaruh(true), 60); }
  else if (x = c('[data-geo]')) { sasar = x.dataset.geo; $('fileGeo').click(); }
  else if (c('#pilihDir')) { sasar = ''; $('dirGeo').click(); }
  else if (x = c('[data-periksa]')) periksaPeta(x);
  else if (c('[data-ulang]')) gambarLapis();
  else if (x = c('[data-simpan]')) simpanImpor(x.dataset.simpan, x);
  else if (c('#hapusBaris')) hapusBaris();
  else if (x = c('#balik,[data-balik]')) { const t = x.dataset.balik || tab, m = metaOf(t), { prev, ...now } = m; put('tabel/' + t, { ...prev, prev: now }).then(() => { ambilIsi(); toast(`${DEF[t].nama.toLowerCase()} dikembalikan`); }).catch(er => toast(pesan(er))); }
  else if (x = c('#hapusSemua,[data-hapustanya]')) { const t = x.dataset.hapustanya || tab; buka(`Hapus semua ${DEF[t].nama.toLowerCase()}?`, `<p>${D[t].length} baris akan dikosongkan. Selama belum ada unggahan baru, data bisa dikembalikan dari tab Data.</p><div class="aksi"><button class="bad" data-hapus="${t}">Hapus semua</button><button class="sec" data-tutup>Batal</button></div>`); }
  else if (x = c('[data-hapus]')) { x.disabled = true; tulisTabel(x.dataset.hapus, [], '').then(() => { tutup(); toast('Data dikosongkan'); }).catch(er => { tutup(); toast(pesan(er)); }); }
  else if (c('#aAwal')) { cfg = { ...R.CFG }; aturKotor = false; gambarAturan(); aturKotor = true; $('aErr').textContent = 'Nilai awal terisi. Tekan Simpan aturan untuk memakainya.'; }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('tr.klik')) e.target.click(); });
document.addEventListener('submit', e => { if (e.target.getAttribute('id') === 'fr') /* kolom bernama id menutupi form.id */ { e.preventDefault(); simpanForm(); } });
document.addEventListener('paste', e => { if (e.target.id !== 'f_lat') return; const m = e.clipboardData.getData('text').match(/^\s*\(?(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\)?\s*$/); if (m) { e.preventDefault(); $('f_lat').value = m[1]; $('f_lng').value = m[2]; } });

/* ---------- mulai ---------- */
let pulih = null;
const cuplik = () => ({ contoh: demo(), tab, peta: cam && { cam, p: $('pPeny').value }, f: ['cari', 'fSt', 'fPeny', 'fTind', 'cariD'].map(i => [i, $(i).value]), form: layar.form ? { t: layar.form, no: layar.no, v: isiForm() } : null, rinci: layar.rinci ? { k: layar.rinci, nama: $('vNama')?.value || '', cat: $('vCat')?.value || '' } : null });
window.claude?.hot?.snapshot?.(cuplik);
function pulihkan() {
  if (!pulih) return; const p = pulih; pulih = null;
  if (p.contoh) { mulaiContoh(); hitungNow(); }
  tab = F[p.tab] ? p.tab : 'gardu'; if (p.peta) { cam = p.peta.cam; tungguPeny = p.peta.p; } p.f?.forEach(([i, v]) => { $(i).value = v; }); gambar();
  if (p.form) formulir(p.form.t, p.form.no ? { [F[p.form.t].key]: p.form.no } : null, !p.form.no, p.form.v); else if (p.rinci) rincian(p.rinci.k, p.rinci);
}
async function buangTitikLama() { // titik taging aset dari versi sebelumnya diganti garis penyulang
  let n = 0; for (const [m, re] of [[docs.tabel, /^aset$/], [docs.isi, /^aset-/], [docs.ubah, /^aset~/]]) for (const k of [...m.keys()]) if (re.test(k)) { m.delete(k); n++; }
  if (n) await idb('readwrite', s => s.put(docs, 'docs'));
}
async function mulai(data) {
  pulih = data && data.f ? data : null; rute();
  window.claude?.use?.('downloads').then(x => { dl = x; gambar(); });
  window.claude?.use?.('mcp').then(x => { mcp = x; gambar(); });
  if (LOKAL) {
    dl = { save: async ({ filename, data }) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } };
    try { docs = { ...kosong(), ...(await idb('readonly', s => s.get('docs'))) }; lokalOk = true; await buangTitikLama(); } catch (e) {}
  }
  db = await (window.claude?.use?.('db') ?? null);
  if (!db) { siap = true; hitungNow(); pulihkan(); return; }
  const tunggu = new Set(KOL), jam = setTimeout(() => { galat = 'Data belum bisa dijangkau. Aplikasi terus mencoba.'; info(); }, 10000), inti = docs;
  for (const k of KOL) db.collection(k).onSnapshot(s => {
    const target = demo() ? asli : docs; target[k] = new Map(s.docs.map(d => [d.id, d.data()]));
    if (!s.metadata.fromCache) { tunggu.delete(k); if (!tunggu.size && !siap) { clearTimeout(jam); galat = ''; siapkan(); } }
    if (k === 'tabel') ambilIsi();
    if (!demo()) hitung();
  }, e => { clearTimeout(jam); galat = 'Sambungan data terputus. Muat ulang halaman.'; info(); });
  async function siapkan() { await ambilIsi(); siap = true; hitungNow(); pulihkan(); }
}
const hot = window.claude?.hot;
hot?.ready ? hot.ready(mulai) : mulai(hot?.data);
}
