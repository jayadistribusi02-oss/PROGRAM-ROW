// Jalankan: node test/peta.test.js (Node 18 atau lebih baru). KML dan KMZ diuji di browser karena memakai DOMParser.
const assert = require('assert'), fs = require('fs'), path = require('path');
require('../core.js'); require('../geo.js');
const R = globalThis.ROW, G = globalThis.GEO, buka = n => { const b = fs.readFileSync(path.join(__dirname, 'data', n)); return { nama: n, buf: b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
(async () => {
  const { lapis, salah } = await G.baca([buka('row.gdb.zip')]);
  assert.deepStrictEqual(salah, []); assert.deepStrictEqual(lapis.map(l => [l.tebakan, l.baris.length]), [['aset', 2], ['temuan', 2]]);
  const [a, t] = lapis, lama = [{ id: 'PTI-01', peny: 'Lama', teg: 'SUTM' }];
  assert(Math.abs(a.baris[0][G.LAT] + 2.5339) < 1e-6 && Math.abs(a.baris[0][G.LNG] - 140.7124) < 1e-6); // dari UTM 54S
  const A = R.dariPeta('aset', a.baris, R.petaAwal('aset', a.kolom, G.LAT, G.LNG), lama, [], R.CFG);
  assert.strictEqual(A.rows[0].peny, 'Lama'); assert.strictEqual(A.rows[0].teg, 'SUTM'); assert.strictEqual(A.rows.length, 2);
  const T = R.dariPeta('temuan', t.baris, R.petaAwal('temuan', t.kolom, G.LAT, G.LNG), [], A.semua, R.CFG);
  assert.strictEqual(T.rows[0].aset, 'BARU-1'); assert.strictEqual(T.tolak.length, 1);
  const lagi = R.dariPeta('aset', a.baris, R.petaAwal('aset', a.kolom, G.LAT, G.LNG), A.semua, [], R.CFG);
  assert.strictEqual(lagi.rows.length, 0); assert.strictEqual(lagi.sama, 2);
  const g = (await G.baca([buka('garmin3.gdb')])).lapis[0].baris;
  assert.strictEqual(g[0].Nama, 'PTI-01'); assert.strictEqual(g[0][G.LAT], -2.533914);
  // garis penyulang: ruas bersambung disatukan, nomor kembar dengan bentuk berbeda dipisah
  const SG = Symbol.for('garis'), garis = [{ ASSETNUM: 'X', PENYULANG: 'FEEDER A', [SG]: { g: ['ab'], m: 5 } }, { ASSETNUM: 'X', PENYULANG: 'FEEDER A', [SG]: { g: ['cd'], m: 5 } }, { ASSETNUM: 'Y' }];
  const J = R.dariPeta('garis', garis, R.petaAwal('garis', ['ASSETNUM', 'PENYULANG'], G.LAT, G.LNG), [], [], R.CFG);
  assert.deepStrictEqual(J.rows.map(r => [r.id, r.peny]), [['X', 'A'], ['X #2', 'A']]); assert.strictEqual(J.tolak.length, 1);
  console.log('Semua pengujian lolos');
})().catch(e => { console.error(e); process.exit(1); });
