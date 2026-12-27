/* Semua hitungan Catat Telur. Tidak menyentuh layar, jadi mudah diuji (lihat uji/uji.js). */
(function (akar) {
  'use strict';

  const KATEGORI = [
    ['gaji', 'Gaji pekerja', 'termasuk uang makan'],
    ['obat', 'Obat', 'vitamin, vaksin'],
    ['listrik', 'Listrik & air', ''],
    ['rak', 'Rak telur', 'peti, tali, plastik'],
    ['angkut', 'Angkutan', 'bensin, ongkos kirim'],
    ['bersih', 'Kebersihan', 'sekam, disinfektan'],
    ['rusak', 'Perbaikan', 'kandang, alat'],
    ['sewa', 'Sewa', 'kandang, lahan'],
    ['lain', 'Lain-lain', '']
  ];

  /* ---------- tanggal: selalu teks "2026-12-27" menurut jam HP ---------- */
  const dua = (n) => String(n).padStart(2, '0');
  const teksTgl = (d) => d.getFullYear() + '-' + dua(d.getMonth() + 1) + '-' + dua(d.getDate());
  const keTgl = (t) => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d); };
  const geser = (t, n) => { const d = keTgl(t); d.setDate(d.getDate() + n); return teksTgl(d); };
  const rentang = (awal, akhir) => { const h = []; for (let t = awal; t <= akhir; t = geser(t, 1)) h.push(t); return h; };

  const kosong = () => ({ v: 1, contoh: false, kandang: [], ayam: [], harian: {}, biaya: [], harga: [], atur: { hj: 35000, bln: 18 }, cadangan: null });

  /* Harga yang berlaku pada tanggal itu: harga terakhir yang disimpan sampai tanggal tersebut. */
  function hargaPada(db, tgl) {
    if (!db.harga.length) return { hp: 0, ht: 0 };
    const urut = [...db.harga].sort((a, b) => (a.tgl < b.tgl ? -1 : 1));
    let h = urut[0];
    for (const x of urut) if (x.tgl <= tgl) h = x;
    return h;
  }

  /* ---------- ayam ---------- */
  function peristiwa(db, kid) {
    const p = db.ayam.filter((x) => x.kandang === kid).map((x) => ({ tgl: x.tgl, urut: x.jenis === 'beli' ? 0 : 2, jenis: x.jenis, ekor: x.ekor, uang: x.uang }));
    for (const tgl in db.harian) { const r = db.harian[tgl][kid]; if (r && r.mati) p.push({ tgl, urut: 1, jenis: 'mati', ekor: r.mati, uang: 0 }); }
    return p.sort((a, b) => (a.tgl === b.tgl ? a.urut - b.urut : a.tgl < b.tgl ? -1 : 1));
  }

  /* Keadaan ayam satu kandang sampai tanggal itu. Kandang yang sudah kosong lalu diisi lagi dihitung sebagai ayam baru. */
  function kelompok(db, kid, sampai) {
    let k = { beli: 0, mati: 0, jual: 0, hidup: 0, modal: 0, kurang: false };
    for (const x of peristiwa(db, kid)) {
      if (sampai && x.tgl > sampai) break;
      if (x.jenis === 'beli') {
        if (k.hidup <= 0 && k.beli) k = { beli: 0, mati: 0, jual: 0, hidup: 0, modal: 0, kurang: k.kurang };
        k.beli += x.ekor; k.modal += x.uang; k.hidup += x.ekor;
      } else { k[x.jenis] += x.ekor; k.hidup -= x.ekor; }
      if (k.hidup < 0) k.kurang = true;
    }
    return k;
  }
  const hidup = (db, kid, tgl) => Math.max(0, kelompok(db, kid, tgl).hidup);
  const totalHidup = (db, tgl) => db.kandang.reduce((a, k) => a + hidup(db, k.id, tgl), 0);

  /* Tabungan ganti ayam per hari: uang beli dikurangi perkiraan harga afkir ayam yang masih hidup,
     dibagi lama bertelur. Uang ayam yang mati otomatis ikut dihitung. */
  function sisihHari(db, tgl) {
    const hari = (db.atur.bln || 0) * 30;
    if (hari <= 0) return 0;
    return db.kandang.reduce((a, q) => {
      const k = kelompok(db, q.id, tgl);
      if (k.hidup <= 0 || !k.beli) return a;
      return a + Math.max(0, k.modal * (1 - k.jual / k.beli) - k.hidup * db.atur.hj) / hari;
    }, 0);
  }

  /* ---------- rekap ---------- */
  const rekKosong = () => ({ butir: 0, kg: 0, pakan: 0, mati: 0, uangTelur: 0, uangPakan: 0, biaya: 0, beli: 0, afkir: 0, hari: 0, belum: 0 });
  const jumlah = (xs) => xs.reduce((o, x) => { for (const q in o) o[q] += x[q]; return o; }, rekKosong());

  function rekHari(db, tgl) {
    const o = rekKosong(), h = db.harian[tgl], g = hargaPada(db, tgl);
    if (h) for (const kid in h) { const r = h[kid]; o.butir += r.butir; if (r.kg == null) o.belum++; else o.kg += r.kg; o.pakan += r.pakan; o.mati += r.mati; o.hari = 1; }
    o.uangTelur = o.kg * g.ht; o.uangPakan = o.pakan * g.hp;
    for (const b of db.biaya) if (b.tgl === tgl) o.biaya += b.rp;
    for (const a of db.ayam) if (a.tgl === tgl) o[a.jenis === 'beli' ? 'beli' : 'afkir'] += a.uang;
    return o;
  }
  const uangMasuk = (o) => o.uangTelur + o.afkir;
  const uangKeluar = (o) => o.uangPakan + o.biaya + o.beli;

  function tanggalAwal(db) {
    const semua = [...Object.keys(db.harian), ...db.ayam.map((x) => x.tgl), ...db.biaya.map((x) => x.tgl)].sort();
    return semua[0] || null;
  }

  /* Biaya selain pakan, dirata-rata dari 30 hari terakhir supaya hari gajian tidak terlihat rugi besar. */
  function biayaRata(db, tgl, lama = 30) {
    const awal = geser(tgl, 1 - lama), per = {}; let total = 0;
    for (const b of db.biaya) if (b.tgl >= awal && b.tgl <= tgl) { per[b.kat] = (per[b.kat] || 0) + b.rp / lama; total += b.rp / lama; }
    return { per, total };
  }

  /* Catatan terakhir satu kandang sebelum (atau pada) tanggal itu. */
  function terakhir(db, kid, sampai, mundur) {
    for (let i = 0; i <= mundur; i++) { const t = geser(sampai, -i), r = db.harian[t] && db.harian[t][kid]; if (r) return { tgl: t, ...r }; }
    return null;
  }

  /* Berat telur boleh menyusul (kg: null). Untung hanya dihitung dari hari yang beratnya sudah terisi semua,
     tidak pernah dari perkiraan. Semua kandang yang ada ayamnya juga harus sudah dicatat. */
  function lengkap(db, tgl) {
    const r = Object.values(db.harian[tgl] || {});
    if (!r.length || r.some((x) => x.kg == null)) return false;
    return db.kandang.every((k) => db.harian[tgl][k.id] || !hidup(db, k.id, tgl));
  }

  /* Hari lengkap terbaru, paling jauh seminggu ke belakang. */
  const hariLengkap = (db, hariIni) => rentang(geser(hariIni, -7), hariIni).filter((t) => lengkap(db, t)).pop() || null;

  /* Untung bersih untuk sekumpulan tanggal (berurutan). Satu bulan penuh memakai biaya yang benar-benar dibayar bulan itu. Beli dan jual ayam tidak ikut, karena sudah diwakili tabungan ganti ayam. */
  function untung(db, tgls) {
    const semua = tgls.filter((t) => Object.keys(db.harian[t] || {}).length), siap = semua.filter((t) => lengkap(db, t)), akhir = tgls[tgls.length - 1];
    const o = jumlah(siap.map((t) => rekHari(db, t))), hari = siap.length, rata = hari ? biayaRata(db, akhir, tgls.length >= 28 ? tgls.length : 30) : { per: {}, total: 0 };
    const lain = rata.total * hari, sisih = hari ? sisihHari(db, akhir) * hari : 0;
    return { kg: o.kg, jual: o.uangTelur, pakan: o.uangPakan, lain, sisih, bersih: o.uangTelur - o.uangPakan - lain - sisih, hari, tercatat: semua.length, per: rata.per };
  }

  /* Modal 1 kg telur, dari 7 hari lengkap yang terbaru. */
  function modalKg(db, hariIni, hp) {
    const tgls = [];
    for (const t of Object.keys(db.harian).filter((x) => x <= hariIni).sort().reverse()) { if (lengkap(db, t)) tgls.push(t); if (tgls.length === 7) break; }
    if (!tgls.length) return null;
    const o = jumlah(tgls.map((t) => rekHari(db, t)));
    if (!o.kg) return null;
    const n = tgls.length, tetap = biayaRata(db, hariIni).total + sisihHari(db, hariIni);
    return { modal: (o.pakan * hp + tetap * n) / o.kg, kgHari: o.kg / n, hari: n };
  }

  /* Periksa dan rapikan data dari file cadangan. Mengembalikan null kalau bukan data Catat Telur. */
  function periksa(x) {
    if (!x || typeof x !== 'object' || x.v !== 1 || !Array.isArray(x.kandang) || !Array.isArray(x.ayam) || !Array.isArray(x.biaya) || !Array.isArray(x.harga) || !x.harian || typeof x.harian !== 'object') return null;
    const angka = (n) => (Number.isFinite(+n) && +n >= 0 ? +n : 0), tglOk = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t), id = (t) => String(t).replace(/[^\w-]/g, '').slice(0, 40);
    const db = kosong(), kat = KATEGORI.map((k) => k[0]);
    db.contoh = x.contoh === true;
    db.kandang = x.kandang.map((k) => ({ id: id(k.id), nama: String(k.nama || 'Kandang').slice(0, 30) })).filter((k) => k.id);
    const ada = new Set(db.kandang.map((k) => k.id));
    db.ayam = x.ayam.filter((a) => a && tglOk(a.tgl) && ada.has(id(a.kandang))).map((a) => ({ id: id(a.id), tgl: a.tgl, kandang: id(a.kandang), jenis: a.jenis === 'jual' ? 'jual' : 'beli', ekor: angka(a.ekor), uang: angka(a.uang) }));
    db.biaya = x.biaya.filter((b) => b && tglOk(b.tgl) && kat.includes(b.kat)).map((b) => ({ id: id(b.id), tgl: b.tgl, kat: b.kat, rp: angka(b.rp) }));
    db.harga = x.harga.filter((h) => h && tglOk(h.tgl)).map((h) => ({ tgl: h.tgl, hp: angka(h.hp), ht: angka(h.ht) }));
    for (const t in x.harian) {
      if (!tglOk(t) || !x.harian[t]) continue;
      for (const k in x.harian[t]) { const r = x.harian[t][k]; if (ada.has(k) && r) (db.harian[t] = db.harian[t] || {})[k] = { butir: angka(r.butir), kg: r.kg === null ? null : angka(r.kg), pakan: angka(r.pakan), mati: angka(r.mati) }; }
    }
    if (x.atur) db.atur = { hj: angka(x.atur.hj), bln: angka(x.atur.bln) || 18 };
    return db;
  }

  /* Data contoh 180 hari, supaya aplikasi bisa ditunjukkan ke orang lain. */
  function buatContoh(hariIni) {
    const db = kosong(), awal = geser(hariIni, -179), nama = ['Kandang A', 'Kandang B', 'Kandang C'];
    db.contoh = true;
    db.kandang = nama.map((n, i) => ({ id: 'k' + (i + 1), nama: n }));
    db.ayam = db.kandang.map((k, i) => ({ id: 'a' + i, tgl: awal, kandang: k.id, jenis: 'beli', ekor: 1000, uang: 85000000 }));
    db.harga = [{ tgl: awal, hp: 7300, ht: 25500 }, { tgl: geser(hariIni, -60), hp: 7500, ht: 26000 }];
    const bayar = { 1: { angkut: 100000 }, 3: { rak: 150000 }, 4: { obat: 200000, bersih: 50000 }, 6: { gaji: 750000 }, 8: { angkut: 100000 }, 10: { rak: 150000 }, 13: { gaji: 750000 }, 15: { angkut: 100000, rusak: 250000 }, 17: { listrik: 350000 }, 18: { obat: 200000 }, 20: { gaji: 750000 }, 22: { angkut: 100000, bersih: 100000 }, 24: { rak: 150000 }, 27: { gaji: 750000 } };
    for (let i = 179; i >= 1; i--) {
      const t = geser(hariIni, -i), naik = Math.min(1, 0.2 + 0.8 * (179 - i) / 40), h = {};
      db.kandang.forEach((k, j) => {
        const dasar = [860 + (i * 3) % 7, Math.min(870, 680 + (i - 1) * 11), 858 + (i * 5) % 6][j];
        const mati = (i * 7 + j * 5) % 19 === 0 ? 1 : 0, butir = Math.round(dasar * naik);
        h[k.id] = { butir, kg: Math.round(butir * 0.617) / 10, pakan: 110, mati };
      });
      db.harian[t] = h;
      const b = bayar[(i - 1) % 28 + 1] || {};
      for (const kat in b) db.biaya.push({ id: 'b' + i + kat, tgl: t, kat, rp: b[kat] });
    }
    return db;
  }

  const H = { KATEGORI, teksTgl, keTgl, geser, rentang, kosong, hargaPada, kelompok, hidup, totalHidup, sisihHari, jumlah, rekHari, uangMasuk, uangKeluar, tanggalAwal, biayaRata, terakhir, lengkap, hariLengkap, untung, modalKg, periksa, buatContoh };
  if (typeof module !== 'undefined' && module.exports) module.exports = H; else akar.Hitung = H;
})(this);
