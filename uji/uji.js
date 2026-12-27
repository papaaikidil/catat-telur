/* Jalankan: node uji/uji.js */
const assert = require('node:assert/strict');
const H = require('../hitung.js');
const hari = '2026-12-27';
const dekat = (a, b, beda = 0.51) => assert.ok(Math.abs(a - b) <= beda, a + ' seharusnya ' + b);

/* Angka yang sama dengan contoh desain: 3 kandang @1.000, 500 mati di A. */
function desain() {
  const db = H.kosong();
  db.kandang = ['A', 'B', 'C'].map((n) => ({ id: n, nama: 'Kandang ' + n }));
  db.ayam = db.kandang.map((k) => ({ id: 'a' + k.id, tgl: '2026-07-01', kandang: k.id, jenis: 'beli', ekor: 1000, uang: 85000000 }));
  db.harga = [{ tgl: '2026-07-01', hp: 7500, ht: 26000 }];
  db.harian['2026-08-01'] = { A: { butir: 0, kg: 0, pakan: 0, mati: 500 } };
  db.harian[hari] = { A: { butir: 430, kg: 26.5, pakan: 55, mati: 0 }, B: { butir: 680, kg: 42, pakan: 110, mati: 0 }, C: { butir: 860, kg: 53, pakan: 110, mati: 0 } };
  db.biaya = [{ id: 'x', tgl: '2026-12-10', kat: 'gaji', rp: 5000000 }];
  return db;
}

let db = desain();
let u = H.untung(db, [hari]);
assert.equal(u.jual, 3159000); assert.equal(u.pakan, 2062500);
dekat(u.lain, 166667); dekat(u.sisih, 310185); dekat(u.bersih, 619648);
assert.equal(H.hariLengkap(db, hari), hari);
delete db.harian['2026-08-01']; db.ayam[0].ekor = 500; // modal A tetap 85 juta: sama dengan 500 ayam mati
dekat(H.modalKg(db, hari, 7500).modal, 20900, 1);

/* Harga lama tidak berubah saat harga baru disimpan. */
db = desain();
db.harian['2026-12-20'] = { A: { butir: 1, kg: 10, pakan: 10, mati: 0 } };
db.harga.push({ tgl: hari, hp: 8000, ht: 20000 });
assert.equal(H.rekHari(db, '2026-12-20').uangTelur, 260000);
assert.equal(H.rekHari(db, hari).uangTelur, 2430000);

/* Ayam: mati, jual, lalu kandang diisi ayam baru. */
db = desain();
assert.equal(H.hidup(db, 'A', hari), 500);
assert.equal(H.hidup(db, 'A', '2026-07-31'), 1000);
db.ayam.push({ id: 'j', tgl: '2026-12-28', kandang: 'A', jenis: 'jual', ekor: 500, uang: 17500000 });
assert.equal(H.hidup(db, 'A', '2026-12-28'), 0);
dekat(H.sisihHari(db, '2026-12-28'), 2000 * 50000 / 540);
db.ayam.push({ id: 'n', tgl: '2026-12-29', kandang: 'A', jenis: 'beli', ekor: 200, uang: 17000000 });
assert.deepEqual(H.kelompok(db, 'A', '2026-12-30'), { beli: 200, mati: 0, jual: 0, hidup: 200, modal: 17000000, kurang: false });
db.ayam.push({ id: 'z', tgl: '2026-12-30', kandang: 'A', jenis: 'jual', ekor: 201, uang: 0 });
assert.equal(H.kelompok(db, 'A').kurang, true);

/* Tanggal: pergantian bulan, tahun, kabisat. */
assert.equal(H.geser('2026-12-31', 1), '2027-01-01'); assert.equal(H.geser('2028-03-01', -1), '2028-02-29');
assert.equal(H.rentang('2026-10-01', '2026-10-31').length, 31);

/* Data contoh: total per bulan sama dengan total seluruhnya, dan lolos pemeriksaan cadangan. */
db = H.buatContoh(hari);
const semua = H.rentang(H.tanggalAwal(db), hari).map((t) => [t, H.rekHari(db, t)]);
const total = H.jumlah(semua.map((x) => x[1]));
const bulan = {}; semua.forEach(([t, o]) => { (bulan[t.slice(0, 7)] = bulan[t.slice(0, 7)] || []).push(o); });
const perBulan = H.jumlah(Object.values(bulan).map(H.jumlah));
for (const q in total) dekat(total[q], perBulan[q], 1);
assert.equal(total.beli, 255000000);
assert.deepEqual(H.periksa(JSON.parse(JSON.stringify(db))), db);
assert.equal(H.periksa({ halo: 1 }), null); assert.equal(H.periksa(null), null);
const jahat = H.periksa({ ...H.kosong(), kandang: [{ id: '"><img onerror=x>', nama: 'A' }], harian: { 'x': {} } });
assert.ok(!/[<>"]/.test(jahat.kandang[0].id));

/* Berat boleh menyusul: harinya tidak dihitung sampai beratnya terisi. */
db = desain(); db.harian['2026-12-26'] = JSON.parse(JSON.stringify(db.harian[hari]));
db.harian[hari].B.kg = null;
u = H.untung(db, [H.hariLengkap(db, hari)]); assert.equal(H.hariLengkap(db, hari), '2026-12-26'); assert.equal(u.jual, 3159000);
u = H.untung(db, H.rentang('2026-12-21', hari)); assert.equal(u.hari, 1); assert.equal(u.tercatat, 2); assert.equal(u.pakan, 2062500);
assert.equal(H.rekHari(db, hari).belum, 1); dekat(H.modalKg(db, hari, 7500).modal, 20900, 1);
assert.equal(H.periksa(JSON.parse(JSON.stringify(db))).harian[hari].B.kg, null);
delete db.harian[hari].B; assert.equal(H.hariLengkap(db, hari), '2026-12-26');
db.harian[hari].B = { butir: 0, kg: 0, pakan: 1, mati: 0 }; assert.equal(H.hariLengkap(db, hari), hari);

/* Aplikasi kosong tidak error. */
assert.equal(H.untung(H.kosong(), [hari]).bersih, 0); assert.equal(H.modalKg(H.kosong(), hari, 1), null); assert.equal(H.tanggalAwal(H.kosong()), null);
/* Beli ayam di tengah minggu tidak membuat untung minggu itu jadi rugi besar. */
db = desain(); const b0 = H.untung(db, [hari]).bersih; db.ayam.push({ id: 'q', tgl: hari, kandang: 'C', jenis: 'beli', ekor: 100, uang: 8500000 });
assert.ok(b0 - H.untung(db, [hari]).bersih < 10000);
db = H.buatContoh(hari); const okt = H.rentang('2026-10-01', '2026-10-31'); dekat(H.untung(db, okt).lain, H.jumlah(okt.map((t) => H.rekHari(db, t))).biaya, 1);
console.log('Semua hitungan benar.');
