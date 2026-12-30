// Jalankan: node test/validasi.test.js
const assert = require('assert');
require('../core.js');
const R = globalThis.ROW, hari = '2026-12-30', D = R.example(hari);
const hasil = Object.fromEntries(R.validate(D, R.CFG, new Map(), hari).map(o => [o.no, o.st]));
assert.deepStrictEqual(hasil, {
  'TM-001': 'valid', 'TM-002': 'valid', 'TM-003': 'tidak', 'TM-004': 'sebagian', 'TM-005': 'valid', 'TM-006': 'belum', 'TM-007': 'belum',
  'TM-008': 'tidak', 'TM-009': 'valid', 'TM-010': 'tidak', 'TM-011': 'valid', 'TM-012': 'periksa', 'TM-013': 'belum', 'TM-014': 'valid',
  'TM-015': 'valid', 'TM-016': 'tidak', 'TM-017': 'valid', 'TM-018': 'periksa', 'TM-019': 'valid', 'TM-020': 'valid', 'RL-099': 'tidak'
});
const csv = R.parseMatrix(R.parseCsv('No Gardu;Feeder;Lat;Long\nA1;P1;-2,5337;140,71\n'), 'export');
assert.deepStrictEqual(csv.rows, [{ id: 'A1', peny: 'P1', lat: -2.5337, lng: 140.71 }]);
// jarak ke garis, dan titik taging lama diabaikan
const V = R.validate({ garis: D.garis, gardu: [], temuan: [{ no: 'X', tgl: hari, jml: 1, rek: 'Tebang', lat: D.temuan[0].lat, lng: D.temuan[0].lng }], realisasi: [] }, R.CFG, new Map(), hari)[0];
assert(V.aset.garis && V.dA < 50 && V.peny === V.aset.peny); assert.strictEqual(R.parseMatrix([['ID Aset', 'Penyulang'], ['T1', 'P1']], 'Aset'), null);
console.log('Semua pengujian lolos');
