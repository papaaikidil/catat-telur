/* Layar Catat Telur. Hitungannya ada di hitung.js. */
(function () {
  'use strict';
  const H = window.Hitung, KUNCI = 'catat-telur-v1', DRAF = 'catat-telur-draf', VERSI = '11';
  const $ = (id) => document.getElementById(id);

  /* ---------- simpan & baca data ---------- */
  let bisaSimpan = true;
  function baca() {
    let teks = null;
    try { teks = localStorage.getItem(KUNCI); } catch (e) { bisaSimpan = false; }
    if (!teks) return H.kosong();
    try {
      const mentah = JSON.parse(teks), d = H.periksa(mentah);
      if (d) { d.cadangan = mentah.cadangan || null; return d; }
    } catch (e) { /* data rusak: disisihkan di bawah */ }
    try { localStorage.setItem(KUNCI + '-rusak-' + Date.now(), teks); } catch (e) { /* penuh */ }
    return H.kosong();
  }
  let db = baca();
  /* Ubah data lewat sini. Kalau gagal tersimpan, data dikembalikan seperti semula. */
  function ubah(f) {
    const lama = JSON.stringify(db);
    f(db);
    try { localStorage.setItem(KUNCI, JSON.stringify(db)); return true; } catch (e) {
      db = JSON.parse(lama);
      toast('Gagal menyimpan. Penyimpanan HP penuh atau browser memakai mode penyamaran.', true);
      return false;
    }
  }
  /* Isian yang belum ditekan Simpan ikut diingat, supaya tidak hilang kalau aplikasi tertutup. */
  function simpanDraf() { try { const d = {}; for (const q in S.d) if (S.d[q].diketik) d[q] = S.d[q]; localStorage.setItem(DRAF, JSON.stringify({ tgl: kini, d })); } catch (e) { /* tidak apa-apa */ } }
  function bacaDraf() { try { const x = JSON.parse(localStorage.getItem(DRAF)); return x && x.tgl === kini && x.d ? x.d : {}; } catch (e) { return {}; } }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* ---------- keadaan layar ---------- */
  let kini = H.teksTgl(new Date());
  const S = { layar: 'Catat', tgl: kini, kid: null, d: {}, jangka: 'Sehari', rincBiaya: false, bulan: kini.slice(0, 7), pilihBulan: false, buka: null, gk: 'Semua', batang: null, langkah: 0, ayam: false, mode: 'daftar', q: 0, isian: false, balikCek: false, hitung: false, wa: false, hp: null, ht: null, f: {} };

  if (db.kandang.length) S.d = bacaDraf();

  /* ---------- alat tulis angka ---------- */
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const titik = (n) => Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rp = (n) => (Math.round(n) < 0 ? '−' : '') + 'Rp' + titik(n);
  const kom = (n) => { const b = Math.round(n * 10) / 10; return titik(Math.trunc(b)) + (b % 1 ? ',' + Math.round((b % 1) * 10) : ''); };
  const berat = (n) => (n >= 1000 ? titik(n) : kom(n)) + ' kg';
  const bulat = (v) => Number(String(v == null ? '' : v).replace(/\D/g, '').slice(0, 12));
  const desimal = (v) => Number(String(v == null ? '' : v).replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.').replace(/[^\d.]/g, '')) || 0;
  const isi = (v) => /\d/.test(v == null ? '' : v);
  const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const pendek = (t) => { const d = H.keTgl(t); return d.getDate() + ' ' + BLN[d.getMonth()]; };
  const namaTgl = (t) => (t === kini ? 'Hari ini, ' : t === H.geser(kini, -1) ? 'Kemarin, ' : HARI[H.keTgl(t).getDay()] + ', ') + pendek(t) + (t.slice(0, 4) !== kini.slice(0, 4) ? ' ' + t.slice(0, 4) : '');
  const namaBulan = (b) => BULAN[+b.slice(5) - 1] + ' ' + b.slice(0, 4);

  /* ---------- potongan tampilan ---------- */
  const kolom = (label, kunci, nilai, o = {}) => `<label class="baris"><span>${label}${o.ket ? `<small>${o.ket}</small>` : ''}</span><input name="${kunci}" class="${o.kelas || ''}" value="${esc(nilai == null ? '' : nilai)}" inputmode="${o.mode || 'numeric'}" ${o.jenis ? `type="${o.jenis}"` : 'type="text"'} data-bentuk="${o.bentuk || 'bulat'}" autocomplete="off" ${o.maks ? `max="${o.maks}"` : ''} maxlength="30"></label>`;
  const garis = (a, b, kelas = '') => `<div class="garis ${kelas}"><span>${a}</span><strong>${b}</strong></div>`;
  const kartu = (x) => `<div class="kartu">${x}</div>`;
  const besar = (t, aksi, x = '') => `<button class="besar" data-aksi="${aksi}" ${x}>${t}</button>`;
  const biasa = (t, aksi, x = '') => `<button class="biasa" data-aksi="${aksi}" ${x}>${t}</button>`;
  const pil = (t, aktif, aksi, nilai, k = 'pil') => `<button class="${k}" aria-pressed="${aktif}" data-aksi="${aksi}" data-nilai="${esc(nilai)}">${t}</button>`;
  const ket = (t) => `<p class="ket">${t}</p>`;
  const dua = (a, b) => `<div class="dua"><div>${a}</div><div>${b}</div></div>`;
  const pilihTgl = () => `<div class="tgl ${S.tgl === kini ? '' : 'lalu'}"><button data-aksi="tgl" data-nilai="-1" aria-label="Hari sebelumnya">‹</button><label><strong>${namaTgl(S.tgl)}</strong><small>ketuk untuk pilih tanggal</small><input type="date" id="pilihTgl" value="${S.tgl}" max="${kini}" aria-label="Pilih tanggal"></label><button data-aksi="tgl" data-nilai="1" aria-label="Hari berikutnya" ${S.tgl >= kini ? 'disabled' : ''}>›</button></div>${S.tgl === kini ? '' : `<div class="ingat-tgl"><span>Ini catatan tanggal lama.</span><button class="kecil" data-aksi="hariIni">Ke hari ini</button></div>`}`;

  let hitungMundur;
  function toast(t, salah) {
    const e = $('pesan'); e.textContent = t; e.className = 'tampil' + (salah ? ' salah' : '');
    clearTimeout(hitungMundur); hitungMundur = setTimeout(() => { e.className = ''; }, salah ? 6000 : 3500);
  }
  function tanya(judul, teks, ya, tidak = 'Batal', masukan, mode = 'text') {
    return new Promise((selesai) => {
      const e = $('dialog');
      e.innerHTML = `<form method="dialog"><h2>${esc(judul)}</h2>${teks ? `<p>${esc(teks)}</p>` : ''}${masukan != null ? `<input name="isian" type="text" inputmode="${mode}" data-bentuk="${mode === 'numeric' ? 'bulat' : 'teks'}" class="teks" value="${esc(masukan)}" maxlength="30" aria-label="${esc(judul)}">` : ''}<button class="besar" value="ya">${esc(ya)}</button><button class="biasa" value="">${esc(tidak)}</button></form>`;
      e.returnValue = '';
      e.onclose = () => selesai(e.returnValue !== 'ya' ? null : masukan != null ? e.querySelector('[name=isian]').value.trim() : true);
      e.showModal();
    });
  }

  /* ---------- CATAT ---------- */
  const catatan = (t, kid) => (db.harian[t] && db.harian[t][kid]) || null;
  const kandangAktif = (t) => db.kandang.filter((k) => H.hidup(db, k.id, t) > 0 || catatan(t, k.id));
  const kunciDraf = () => S.tgl + '|' + S.kid;
  const teksKg = (n) => String(n).replace('.', ',');
  function draf() {
    const q = kunciDraf();
    if (!S.d[q]) { const r = catatan(S.tgl, S.kid); S.d[q] = r ? { butir: titik(r.butir), kg: r.kg == null ? '' : teksKg(r.kg), pakan: teksKg(r.pakan), mati: r.mati ? titik(r.mati) : '' } : { butir: '', kg: '', pakan: '', mati: '' }; }
    return S.d[q];
  }
  const ayamForm = () => H.hidup(db, S.kid, S.tgl) + ((catatan(S.tgl, S.kid) || {}).mati || 0);

  function nilai() {
    const d = draf(), ekor = ayamForm(), b = bulat(d.butir), kg = desimal(d.kg), pk = desimal(d.pakan);
    const persen = ekor ? Math.round(b / ekor * 100) : 0, rasio = kg ? pk / kg : 0;
    const t = !isi(d.butir) ? ['–', 'Isi jumlah telur'] : persen > 105 ? ['Cek lagi', 'Telur lebih banyak dari ayam'] : [persen >= 80 ? 'Bagus' : persen >= 70 ? 'Cukup' : 'Kurang', persen + ' dari 100 ayam bertelur'];
    const p = !kg || !pk ? ['–', 'Isi berat telur dan pakan'] : [rasio <= 2.3 ? 'Hemat' : rasio <= 2.5 ? 'Cukup' : 'Boros', kom(rasio) + ' kg pakan jadi 1 kg telur'];
    /* Ukuran menurut SNI 3926:2023: kecil di bawah 50 gram, sedang 50-60, besar di atas 60. Telur ayam ras umumnya 50-70 gram. */
    const gram = kg && b ? kg * 1000 / b : 0, rata = '1 butir rata-rata ' + kom(gram) + ' gram';
    const w = !gram ? ['–', !isi(d.butir) ? 'Isi jumlah dan berat telur' : 'Isi setelah ditimbang'] : gram < 40 || gram > 75 ? ['Cek lagi', rata + ', tidak wajar'] : [gram < 50 ? 'Kecil' : gram <= 60 ? 'Sedang' : 'Besar', rata + (gram < 50 ? ', di bawah normal' : gram > 70 ? ', di atas normal' : ', normal')];
    return [['Jumlah telur', t], ['Ukuran telur', w], ['Pakan', p]].map(([n, x]) => `<div><span><b>${n}</b><small>${x[1]}</small></span><strong>${x[0]}</strong></div>`).join('');
  }

  /* Menu Catat punya tiga tampilan: daftar kandang hari itu, tanya jawab satu pertanyaan per layar, dan formulir untuk mengubah. */
  function layarCatat() {
    const ks = kandangAktif(S.tgl);
    if (!ks.length) { S.mode = 'daftar'; return pilihTgl() + ket('Belum ada ayam pada tanggal ini. Pilih tanggal lain, atau tambahkan ayam dulu.') + besar('+ Tambah ayam / kandang', 'buka', 'data-nilai="Tambah"'); }
    if (S.mode !== 'daftar' && !ks.some((k) => k.id === S.kid)) S.mode = 'daftar';
    return S.mode === 'tanya' ? layarTanya() : S.mode === 'form' ? layarForm() : layarDaftar(ks);
  }

  function layarDaftar(ks) {
    const belum = ks.filter((k) => !catatan(S.tgl, k.id)), tanpaBerat = ks.filter((k) => (catatan(S.tgl, k.id) || {}).kg === null), tunggu = belumBerat();
    const perluSalinan = !db.contoh && Object.keys(db.harian).length >= 7 && (!db.cadangan || H.geser(db.cadangan, 14) < kini);
    const atas = belum.length ? `<h2 class="tanya">${belum.length === ks.length ? 'Kandang mana yang mau dicatat?' : `Tinggal ${belum.length} kandang lagi`}</h2>`
      : tanpaBerat.length ? '<div class="awas"><strong>Tinggal berat telurnya</strong><span>Isi setelah telurnya ditimbang. Boleh nanti.</span></div>'
        : `<div class="beres"><strong>✓ Selesai, semua kandang sudah dicatat</strong>${S.tgl === kini ? biasa('Lihat untung hari ini', 'lihatUntung') : ''}</div>`;
    const daftar = ks.map((k) => {
      const c = catatan(S.tgl, k.id), n = esc(k.nama), v = `data-nilai="${esc(k.id)}"`;
      if (!c) return `<button class="besar kandang" data-aksi="mulaiCatat" ${v}><span>Catat ${n}</span><small>${titik(H.hidup(db, k.id, S.tgl))} ekor ayam</small></button>`;
      return `<div class="kartu sudah"><div class="garis"><span><strong>✓ ${n}</strong><br>${titik(c.butir)} butir${c.kg == null ? '' : ' · ' + berat(c.kg)} · pakan ${berat(c.pakan)}${c.mati ? ' · mati ' + titik(c.mati) : ''}</span><button class="kecil" data-aksi="ubahCatat" ${v}>Ubah</button></div>${c.kg == null ? besar('Isi berat telur', 'isiBerat', `data-nilai="${S.tgl}|${esc(k.id)}"`) : ''}</div>`;
    }).join('');
    return `<div class="sempit tengah">${pilihTgl()}${atas}${daftar}` +
      (tunggu.length ? `<div class="awas"><strong>Berat telur yang belum diisi</strong>${tunggu.map((x) => biasa(`${esc(x.nama)} · ${namaTgl(x.tgl)}`, 'isiBerat', `data-nilai="${x.tgl}|${esc(x.id)}"`)).join('')}</div>` : '') + kartuPasang() +
      (perluSalinan ? `<div class="ingat"><strong>Simpan salinan data</strong><span>Kalau HP hilang atau rusak, catatan ikut hilang. Kirim salinannya ke WhatsApp sendiri.</span>${biasa('Simpan salinan data', 'cadangkan')}</div>` : '') +
      biasa('Tambah / jual ayam', 'buka', 'data-nilai="Ayam"') + '</div>';
  }

  const isianBesar = (kunci, nilaiIsi, satuan, bentuk) => `<label class="isian"><input name="${kunci}" value="${esc(nilaiIsi)}" type="text" inputmode="${bentuk === 'desimal' ? 'decimal' : 'numeric'}" data-bentuk="${bentuk}" autocomplete="off" maxlength="9" aria-label="${satuan}"><span>${satuan}</span></label>`;
  function layarTanya() {
    const d = draf(), k = db.kandang.find((x) => x.id === S.kid), n = esc(k.nama), r = H.terakhir(db, S.kid, H.geser(S.tgl, -1), 7);
    if (S.q > 0 && !isi(d.butir)) S.q = 0; else if (S.q > 1 && !isi(d.pakan)) S.q = 1;
    const kapan = r && (r.tgl === H.geser(S.tgl, -1) ? 'kemarin' : 'tanggal ' + pendek(r.tgl)), hari = S.tgl === kini ? 'hari ini' : pendek(S.tgl);
    const dua2 = (a, b) => `<div class="dua-pilih">${a}${b}</div>`, ubin = (t, aksi) => `<button class="ubin" data-aksi="${aksi}">${t}</button>`;
    const layar = [
      () => `<h2 class="tanya">Berapa telur di ${n} ${hari}?</h2>${isianBesar('butir', d.butir, 'butir', 'bulat')}${r ? `<p class="ket tengahkan">${kapan[0].toUpperCase() + kapan.slice(1)}: ${titik(r.butir)} butir</p>` : ''}${besar('Lanjut', 'lanjut')}`,
      () => `<h2 class="tanya">Pakannya berapa kg?</h2>${isianBesar('pakan', d.pakan, 'kg', 'desimal')}${besar('Lanjut', 'lanjut')}${r && r.pakan ? biasa(`Sama seperti ${kapan}: ${berat(r.pakan)}`, 'pakanSama') : ''}`,
      () => `<h2 class="tanya">Ada ayam yang mati?</h2>${S.isian || bulat(d.mati) ? isianBesar('mati', d.mati, 'ekor', 'bulat') + besar('Lanjut', 'lanjut') + biasa('Tidak ada yang mati', 'takMati') : dua2(ubin('Tidak ada', 'takMati'), ubin('Ada', 'bukaIsian'))}`,
      () => `<h2 class="tanya">Telurnya sudah ditimbang?</h2>${S.isian || isi(d.kg) ? isianBesar('kg', d.kg, 'kg', 'desimal') + besar('Lanjut', 'lanjut') + biasa('Belum ditimbang', 'belumTimbang') : dua2(ubin('Belum', 'belumTimbang'), ubin('Sudah', 'bukaIsian')) + '<p class="ket tengahkan">Belum juga tidak apa-apa. Beratnya bisa diisi nanti.</p>'}`,
      () => `<h2 class="tanya">Sudah benar?</h2><div class="kartu">${[['Telur', titik(bulat(d.butir)) + ' butir', 0], ['Pakan', berat(desimal(d.pakan)), 1], ['Ayam mati', bulat(d.mati) ? titik(bulat(d.mati)) + ' ekor' : 'tidak ada', 2], ['Berat telur', isi(d.kg) ? berat(desimal(d.kg)) : bulat(d.butir) ? 'belum ditimbang' : '0 kg', 3]].map(([a, b, q]) => `<div class="garis"><span>${a}<br><strong class="jawab">${b}</strong></span><button class="kecil" data-aksi="keTanya" data-nilai="${q}">Ubah</button></div>`).join('')}</div>${besar('Ya, simpan', 'simpanCatat')}<div class="nilai">${nilai()}</div>`
    ][S.q];
    return `<div class="sempit tengah"><div class="maju lima" role="img" aria-label="Pertanyaan ${S.q + 1} dari 5">${[0, 1, 2, 3, 4].map((x) => `<i class="${x <= S.q ? 'isi-maju' : ''}"></i>`).join('')}</div>${layar()}</div>`;
  }
  /* Pindah pertanyaan. Kalau sedang memperbaiki satu jawaban, langsung kembali ke pemeriksaan. */
  function keTanya(q) {
    S.q = S.balikCek ? 4 : q; S.balikCek = false; S.isian = false; gambar(true); fokus();
  }
  function fokus() { const e = $('isi').querySelector('.isian input'); if (e) { e.focus(); e.setSelectionRange(e.value.length, e.value.length); } }
  function lanjut() {
    const d = draf(), k = db.kandang.find((x) => x.id === S.kid), ekor = ayamForm();
    if (S.q === 0 && !isi(d.butir)) return fokus(), toast('Tulis dulu jumlah telurnya. Kalau tidak ada, tulis 0.', true);
    if (S.q === 1 && !isi(d.pakan)) return fokus(), toast('Tulis dulu berat pakannya. Kalau tidak ada, tulis 0.', true);
    if (S.q === 2 && bulat(d.mati) > ekor) return fokus(), toast(`Ayam di ${k.nama} hanya ${titik(ekor)} ekor.`, true);
    if (S.q === 3 && !isi(d.kg)) return fokus(), toast('Tulis dulu beratnya, atau pilih "Belum ditimbang".', true);
    keTanya(S.q === 2 && !bulat(d.butir) ? 4 : S.q + 1);
  }
  const jawab = (kunci, v) => { draf()[kunci] = v; draf().diketik = 1; simpanDraf(); };

  function layarForm() {
    const d = draf();
    return `<div class="sempit tengah">${kolom('Telur (butir)', 'butir', d.butir)}${kolom('Berat telur (kg)', 'kg', d.kg, { ket: 'boleh diisi nanti', mode: 'decimal', bentuk: 'desimal' })}${kolom('Pakan (kg)', 'pakan', d.pakan, { mode: 'decimal', bentuk: 'desimal' })}${kolom('Ayam mati', 'mati', d.mati, { ket: 'isi kalau ada' })}${besar('Simpan perubahan', 'simpanCatat')}<div class="nilai" id="nilai">${nilai()}</div>${biasa('Batal', 'batalUbah')}${biasa('Hapus catatan ini', 'hapusCatat', 'data-bahaya="1"')}</div>`;
  }

  async function isiBerat(tgl, kid) {
    const c = catatan(tgl, kid), k = db.kandang.find((x) => x.id === kid);
    const v = await tanya('Berat telurnya berapa kg?', `${k.nama}, ${namaTgl(tgl)}, ${titik(c.butir)} butir.`, 'Simpan', 'Nanti saja', '', 'decimal');
    if (v == null) return;
    const kg = desimal(v), gram = kg * 1000 / Math.max(1, c.butir);
    if (!kg) return toast('Beratnya belum diisi.', true);
    if ((gram > 85 || gram < 30) && !(await tanya('Angkanya sudah benar?', `Dari angka ini, 1 butir telur beratnya ${titik(gram)} gram. Biasanya sekitar 60 gram.`, 'Sudah benar, simpan', 'Periksa lagi'))) return;
    if (ubah((x) => { x.harian[tgl][kid].kg = kg; })) { delete S.d[tgl + '|' + kid]; simpanDraf(); toast(`Berat telur ${k.nama} tersimpan.`); gambar(true); }
  }

  /* Catatan 14 hari sebelum hari ini yang beratnya masih kosong, supaya tidak terlupa. */
  function belumBerat() {
    if (S.tgl !== kini) return [];
    return H.rentang(H.geser(kini, -14), H.geser(kini, -1)).reverse().flatMap((t) => db.kandang.filter((k) => catatan(t, k.id) && catatan(t, k.id).kg == null).map((k) => ({ tgl: t, id: k.id, nama: k.nama }))).slice(0, 6);
  }

  async function simpanCatat() {
    const d = draf(), tgl = S.tgl, kid = S.kid, ekor = ayamForm(), k = db.kandang.find((x) => x.id === kid);
    if (!isi(d.butir) || !isi(d.pakan)) return toast('Isi dulu jumlah telur dan pakan. Tulis 0 kalau memang tidak ada.', true);
    const r = { butir: bulat(d.butir), kg: isi(d.kg) ? desimal(d.kg) : bulat(d.butir) ? null : 0, pakan: desimal(d.pakan), mati: bulat(d.mati) };
    if (r.mati > ekor) return toast(`Ayam di ${k.nama} hanya ${titik(ekor)} ekor.`, true);
    const gram = r.butir && r.kg ? r.kg * 1000 / r.butir : 60, perEkor = r.pakan * 1000 / Math.max(1, ekor);
    const aneh = r.butir > ekor * 1.05 ? `Telurnya ${titik(r.butir)} butir, padahal ayamnya ${titik(ekor)} ekor.` : gram > 85 || gram < 30 ? `Dari angka ini, 1 butir telur beratnya ${titik(gram)} gram. Biasanya sekitar 60 gram.` : perEkor > 250 ? `Dari angka ini, 1 ayam makan ${titik(perEkor)} gram sehari. Biasanya sekitar 110 gram.` : '';
    if (aneh && !(await tanya('Angkanya sudah benar?', aneh, 'Sudah benar, simpan', 'Periksa lagi'))) return;
    const lama = catatan(tgl, kid);
    const ok = ubah((x) => { (x.harian[tgl] = x.harian[tgl] || {})[kid] = r; });
    if (!ok) return;
    if (H.kelompok(db, kid).kurang) {
      ubah((x) => { if (lama) x.harian[tgl][kid] = lama; else { delete x.harian[tgl][kid]; if (!Object.keys(x.harian[tgl]).length) delete x.harian[tgl]; } });
      return toast('Jumlah ayam mati terlalu banyak dibanding ayam yang sudah dijual setelah tanggal ini.', true);
    }
    delete S.d[tgl + '|' + kid]; simpanDraf();
    const sisa = kandangAktif(tgl).filter((x) => !catatan(tgl, x.id)).length;
    S.mode = 'daftar'; S.q = 0; S.isian = false; S.balikCek = false;
    toast(`${k.nama} tersimpan.${sisa ? ` Tinggal ${sisa} kandang lagi.` : ''}`);
    gambar(true);
  }

  /* ---------- BIAYA ---------- */
  const kunciBiaya = () => 'biaya|' + S.tgl;
  const drafBiaya = () => (S.d[kunciBiaya()] = S.d[kunciBiaya()] || {});
  const totalDraf = () => H.KATEGORI.reduce((a, k) => a + bulat(drafBiaya()[k[0]]), 0);
  const teksBiaya = () => (totalDraf() ? 'Simpan ' + rp(totalDraf()) : 'Simpan biaya');
  const namaKat = (q) => esc(H.KATEGORI.find((k) => k[0] === q)[1]);
  function layarBiaya() {
    const d = drafBiaya(), b = H.KATEGORI.map((k) => kolom(esc(k[1]), k[0], d[k[0]] || '', { ket: k[2], kelas: 'uang' })), ada = db.biaya.filter((x) => x.tgl === S.tgl);
    return pilihTgl() + ket('Isi yang dibayar pada tanggal ini saja. Yang lain biarkan kosong. Pakan tidak perlu diisi di sini.') +
      dua(b.slice(0, 5).join(''), b.slice(5).join('') + `<button class="besar" id="tombolBiaya" data-aksi="simpanBiaya">${teksBiaya()}</button>` +
      (ada.length ? kartu('<h2>Sudah tersimpan</h2>' + ada.map((x) => `<div class="garis"><span>${namaKat(x.kat)}<br><strong>${rp(x.rp)}</strong></span><span class="aksi"><button class="kecil" data-aksi="ubahBiaya" data-nilai="${esc(x.id)}">Ubah</button><button class="kecil" data-aksi="hapusBiaya" data-nilai="${esc(x.id)}">Hapus</button></span></div>`).join('')) : ''));
  }

  /* ---------- HARGA ---------- */
  const hargaDraf = () => { const g = H.hargaPada(db, kini); return { hp: S.hp == null ? g.hp : bulat(S.hp), ht: S.ht == null ? g.ht : bulat(S.ht), beda: (S.hp != null && bulat(S.hp) !== g.hp) || (S.ht != null && bulat(S.ht) !== g.ht) }; };
  function hasilHarga() {
    const g = hargaDraf(), m = H.modalKg(db, kini, g.hp);
    if (!g.hp || !g.ht) return `<div class="status abu"><strong>Isi harga</strong><span>Isi harga pakan dan telur</span></div>`;
    if (!m) return `<div class="status abu"><strong>Belum ada catatan</strong><span>Isi telur, berat, dan pakan di menu Catat dulu</span></div>`;
    const s = g.ht - m.modal, j = s < 0 ? 'rugi' : s < 2000 ? 'tipis' : 'untung';
    return `<div class="status ${j}"><strong>${j.toUpperCase()}</strong><span>${s < 0 ? 'Rugi' : 'Untung bersih'} Rp${titik(s * m.kgHari)} sehari</span></div>` +
      kartu(garis('Modal 1 kg telur', rp(m.modal)) + garis(s < 0 ? 'Rugi per kg' : 'Untung per kg', rp(s))) + ket(`Jangan jual di bawah ${rp(m.modal)} per kg. Modal dihitung dari ${m.hari} hari terakhir yang catatannya lengkap, sudah termasuk pakan, biaya lain, tabungan ganti ayam, dan kerugian ayam mati.`);
  }
  const belumHarga = () => (hargaDraf().beda ? '<div class="awas"><strong>Belum disimpan</strong><span>Tekan "Simpan harga" supaya harga baru ini dipakai.</span></div>' : '');
  function layarHarga() {
    const g = hargaDraf();
    return dua(kolom('Harga pakan 1 kg', 'hp', S.hp == null ? (g.hp ? titik(g.hp) : '') : S.hp) + kolom('Harga telur 1 kg', 'ht', S.ht == null ? (g.ht ? titik(g.ht) : '') : S.ht) +
      besar('Simpan harga', 'simpanHarga') + '<div id="belumHarga">' + belumHarga() + '</div>' + ket('Berlaku mulai hari ini dan seterusnya, sampai diganti lagi. Tidak perlu diisi setiap hari. Laporan sebelumnya tetap memakai harga lama.'), `<div id="hasilHarga">${hasilHarga()}</div>` + kartu('<h2>Harga yang pernah disimpan</h2>' + [...db.harga].sort((a, b) => (a.tgl < b.tgl ? 1 : -1)).map((h) => `<div class="garis"><span><strong>Mulai ${namaTgl(h.tgl).replace(/^(Hari ini|Kemarin)/, (x) => x.toLowerCase())}</strong><br>Pakan ${rp(h.hp)} · telur ${rp(h.ht)}</span><button class="kecil" data-aksi="ubahHarga" data-nilai="${h.tgl}">Ubah</button></div>`).join('')));
  }

  /* ---------- RIWAYAT ---------- */
  function riwayat() {
    const awal = H.tanggalAwal(db) || kini;
    let tgls, baris;
    const rek = {}, o = (t) => rek[t] || (rek[t] = H.rekHari(db, t));
    if (S.jangka === 'Sehari') { tgls = [H.hariLengkap(db, kini) || Object.keys(db.harian).filter((t) => t <= kini).sort().pop() || kini]; baris = [{ id: tgls[0], judul: namaTgl(tgls[0]), tgls }]; }
    else if (S.jangka === 'Seminggu') { tgls = H.rentang(H.geser(kini, -6), kini); baris = [...tgls].reverse().map((t) => ({ id: t, judul: namaTgl(t), tgls: [t] })); }
    else if (S.jangka === 'Sebulan') {
      const akhir = H.geser(H.geser(S.bulan + '-01', 32).slice(0, 7) + '-01', -1);
      tgls = H.rentang(S.bulan + '-01', akhir < kini ? akhir : kini);
      baris = [[29, 31], [22, 28], [15, 21], [8, 14], [1, 7]].map(([p, q]) => tgls.filter((t) => +t.slice(8) >= p && +t.slice(8) <= q)).filter((x) => x.length).map((x) => ({ id: x[0], judul: (x.length > 1 ? +x[0].slice(8) + ' – ' : '') + pendek(x[x.length - 1]), tgls: x }));
    } else {
      tgls = H.rentang(awal, kini);
      baris = daftarBulan().map((b) => ({ id: b, judul: namaBulan(b), tgls: tgls.filter((t) => t.slice(0, 7) === b) }));
    }
    baris.forEach((x) => { x.o = H.jumlah(x.tgls.map(o)); });
    return { tgls, baris, o, tot: H.jumlah(baris.map((x) => x.o)) };
  }
  function daftarBulan() {
    const awal = (H.tanggalAwal(db) || kini).slice(0, 7), h = [];
    for (let b = kini.slice(0, 7); b >= awal; b = H.geser(b + '-01', -1).slice(0, 7)) h.push(b);
    return h;
  }
  const uangAkhir = (o) => H.uangMasuk(o) - H.uangKeluar(o);
  const ringkasTelur = (o) => titik(o.butir) + ' butir · ' + (!o.belum ? berat(o.kg) : o.kg ? berat(o.kg) + ', ada yang belum ditimbang' : 'berat belum diisi');

  function titikGrafik(r) {
    const ambil = (t) => {
      const h = db.harian[t];
      if (!h) return null;
      if (S.gk !== 'Semua') return h[S.gk] ? h[S.gk].butir : null;
      if (t === kini && kandangAktif(t).some((k) => !h[k.id])) return null; // hari ini belum lengkap: jangan terlihat turun
      return Object.values(h).reduce((a, x) => a + x.butir, 0);
    };
    if (S.jangka !== 'Selama beternak') return r.tgls.map((t) => ({ n: ambil(t), nama: namaTgl(t), label: String(+t.slice(8)), sejak: pendek(t) })).filter((x) => x.n != null);
    return [...r.baris].reverse().map((b) => { const x = b.tgls.map(ambil).filter((n) => n != null); return { n: x.length ? x.reduce((a, n) => a + n, 0) / x.length : null, nama: b.judul, label: BLN[+b.id.slice(5) - 1], sejak: namaBulan(b.id) }; }).filter((x) => x.n != null);
  }
  function grafik(r) {
    const lama = S.jangka === 'Selama beternak', x = titikGrafik(r), satuan = lama ? ' butir sehari' : ' butir';
    const chips = db.kandang.length > 1 ? `<div class="chips">${pil('Semua', S.gk === 'Semua', 'grafikKandang', 'Semua')}${db.kandang.map((k) => pil(esc(k.nama), S.gk === k.id, 'grafikKandang', k.id)).join('')}</div>` : '';
    const judul = `<h2>${lama ? 'Rata-rata telur sehari' : 'Telur per hari'}</h2>`;
    if (!x.length) return kartu(judul + chips + ket('Belum ada catatan telur.'));
    const puncak = Math.max(1, ...x.map((b) => b.n)), akhir = x[x.length - 1], awal = lama ? x[x.length - 2] : x[0];
    const p = x.length > 1 && awal.n ? Math.round((akhir.n - awal.n) / awal.n * 100) : null, i = S.batang == null ? x.length - 1 : Math.min(S.batang, x.length - 1);
    const arah = p == null ? '' : `<strong class="${p <= -2 ? 'merah' : 'hijau'}">${Math.abs(p) < 2 ? 'Stabil' : (p < 0 ? 'Turun ' : 'Naik ') + Math.abs(p) + '%'} sejak ${awal.sejak}</strong>`;
    return kartu(judul + chips + arah + `<div class="grafik">${x.map((b, j) => `<button data-aksi="batang" data-nilai="${j}" aria-pressed="${i === j}" aria-label="${esc(b.nama)}, ${titik(b.n)}${satuan}">${x.length <= 7 ? `<span>${titik(b.n)}</span>` : ''}<i style="height:${Math.round(b.n / puncak * 112)}px"></i></button>`).join('')}</div>` +
      `<div class="sumbu ${x.length <= 7 ? 'rata' : ''}">${(x.length <= 7 ? x.map((b) => b.label) : [x[0].sejak, akhir.sejak]).map((t) => `<span>${t}</span>`).join('')}</div><p role="status" class="dipilih">${esc(x[i].nama)}: ${titik(x[i].n)}${satuan}</p>`);
  }
  function rincian(b, r) {
    if (S.jangka === 'Selama beternak') return garis('Uang masuk', rp(H.uangMasuk(b.o))) + garis('Pakan', rp(-b.o.uangPakan)) + garis('Biaya lain', rp(-b.o.biaya)) + garis('Sisa uang', rp(uangAkhir(b.o) + b.o.beli)) + (b.o.beli ? garis('Modal beli ayam', rp(-b.o.beli)) : '') + biasa('Buka bulan ini', 'bukaBulan', `data-nilai="${b.id}"`);
    if (S.jangka === 'Sebulan') return [...b.tgls].reverse().map((t) => { const o = r.o(t); return `<div class="garis"><span><strong>${namaTgl(t)}</strong><br>${o.hari ? ringkasTelur(o) : 'Telur belum dicatat'}</span><button class="kecil" data-aksi="perbaiki" data-nilai="${t}">${o.hari ? 'Perbaiki' : 'Isi'}</button></div>`; }).join('');
    const t = b.id, h = db.harian[t] || {};
    return db.kandang.filter((k) => h[k.id]).map((k) => { const x = h[k.id]; return `<div class="garis tumpuk"><strong>${esc(k.nama)}</strong><span>${titik(x.butir)} butir · ${x.kg == null ? 'berat belum diisi' : berat(x.kg)} · pakan ${berat(x.pakan)}${x.mati ? ' · ' + titik(x.mati) + ' mati' : ''}</span></div>`; }).join('') +
      db.biaya.filter((x) => x.tgl === t).map((x) => garis('Bayar ' + namaKat(x.kat).toLowerCase(), rp(x.rp))).join('') +
      db.ayam.filter((x) => x.tgl === t).map((x) => garis(`${x.jenis === 'beli' ? 'Beli ayam' : 'Jual afkir'} ${titik(x.ekor)} ekor`, rp(x.uang))).join('') +
      biasa(Object.keys(h).length ? 'Perbaiki catatan telur' : 'Isi catatan telur', 'perbaiki', `data-nilai="${t}"`) + biasa('Lihat / tambah biaya', 'biayaTgl', `data-nilai="${t}"`);
  }
  function teksWa(r) {
    const o = r.tot, lama = S.jangka === 'Selama beternak', u = lama ? null : H.untung(db, r.tgls), n = uangAkhir(o);
    const kapan = S.jangka === 'Sehari' ? pendek(r.tgls[0]) + ' ' + r.tgls[0].slice(0, 4) : S.jangka === 'Sebulan' ? namaBulan(S.bulan) : pendek(r.tgls[0]) + (lama ? ' ' + r.tgls[0].slice(0, 4) : '') + ' – ' + pendek(kini) + ' ' + kini.slice(0, 4);
    const uang = lama ? ['Uang masuk: ' + rp(H.uangMasuk(o)), 'Uang keluar: ' + rp(H.uangKeluar(o)), (n < 0 ? 'Modal belum kembali' : 'Sisa uang') + ': Rp' + titik(n)]
      : u.hari ? ['', 'Jual telur: ' + rp(u.jual), 'Pakan: ' + rp(u.pakan), 'Biaya lain: ' + rp(u.lain), 'Tabungan ganti ayam: ' + rp(u.sisih), (u.bersih < 0 ? 'RUGI: Rp' : 'UNTUNG: Rp') + titik(u.bersih), ...(u.tercatat > u.hari ? [`(dari ${u.hari} hari yang catatannya lengkap)`] : [])] : ['Untung belum bisa dihitung.'];
    return [(db.contoh ? 'CONTOH – ' : '') + 'Laporan telur ' + S.jangka.toLowerCase(), kapan, '', `Telur: ${berat(o.kg)} (${titik(o.butir)} butir)`, ...(o.belum ? [`(${titik(o.belum)} catatan belum ditimbang)`] : []), 'Pakan: ' + berat(o.pakan), `Ayam mati: ${titik(o.mati)} ekor`, ...uang].join('\n');
  }
  /* Bagian utama laporan: untung atau rugi. Selama beternak memakai uang masuk dan keluar, untuk melihat modal. */
  const tombolHitung = () => `<button class="tautan" data-aksi="hitung" aria-expanded="${S.hitung}">${S.hitung ? 'Tutup hitungannya' : 'Lihat hitungannya'}</button>`;
  function kartuUntung(r) {
    const o = r.tot, sehari = S.jangka === 'Sehari';
    if (!Object.keys(db.harian).length) return `<div class="status abu"><strong>Belum ada catatan</strong><span>Isi telur dan pakan di menu Catat dulu</span></div>` + besar('Buka Catat', 'layar', 'data-nilai="Catat"');
    if (S.jangka === 'Selama beternak') {
      const n = uangAkhir(o), sudah = n >= 0;
      return `<div class="status ${sudah ? 'untung' : 'tipis'}"><span>${sudah ? 'Modal sudah kembali, sisa uang' : 'Modal belum kembali'}</span><strong>Rp${titik(n)}</strong></div>` +
        tombolHitung() + (!S.hitung ? '' : kartu(garis('Jual telur', rp(o.uangTelur)) + (o.afkir ? garis('Jual ayam afkir', rp(o.afkir)) : '') + garis('Pakan', rp(-o.uangPakan)) + garis('Biaya lain', rp(-o.biaya)) + garis('Sisa uang', rp(n + o.beli), 'akhir') + garis('Modal beli ayam', rp(-o.beli)) + garis(sudah ? 'Lebihnya' : 'Belum kembali', rp(n), 'akhir ' + (sudah ? 'hijau' : 'merah'))) +
        ket('Semua telur yang sudah ditimbang dianggap sudah terjual.' + (sebelumAplikasi() ? ' <strong>Telur yang dijual sebelum memakai aplikasi ini tidak ikut dihitung,</strong> jadi modal yang sebenarnya sudah kembali bisa lebih banyak.' : '')));
    }
    const u = H.untung(db, r.tgls), awal = H.tanggalAwal(db);
    if (!u.hari) return `<div class="status abu"><strong>Belum bisa dihitung</strong><span>${u.tercatat ? 'Semua kandang harus dicatat dan berat telurnya diisi dulu' : 'Tidak ada catatan pada waktu ini'}</span></div>`;
    const per = H.KATEGORI.filter((k) => u.per[k[0]]), c = [];
    if (!sehari && u.tercatat > u.hari) c.push(`Dihitung dari ${u.hari} hari yang catatannya lengkap. ${u.tercatat - u.hari} hari lain belum dihitung, karena berat telurnya belum diisi atau ada kandang yang belum dicatat.`);
    c.push((r.tgls.length >= 28 ? '' : 'Biaya lain dibagi rata per hari dari 30 hari terakhir. ') + 'Tabungan ganti ayam adalah uang yang disisihkan untuk membeli ayam baru nanti.');
    if (awal && H.geser(awal, 29) > kini) c.push('Catatan belum genap 30 hari, jadi biaya lain masih terlihat lebih kecil.');
    return (sehari && r.tgls[0] !== kini ? `<div class="awas"><strong>Ini laporan ${namaTgl(r.tgls[0]).replace(/^Kemarin/, 'kemarin')}</strong><span>Laporan hari ini muncul setelah semua kandang dicatat dan berat telurnya diisi.</span></div>` : '') +
      `<div class="status ${u.bersih < 0 ? 'rugi' : 'untung'}"><span>${u.bersih < 0 ? 'RUGI' : 'UNTUNG BERSIH'}</span><strong>Rp${titik(u.bersih)}</strong></div>` +
      tombolHitung() + (!S.hitung ? '' : kartu(garis('Jual telur', rp(u.jual)) + garis('Pakan', rp(-u.pakan)) + `<div class="garis"><span>Biaya lain${per.length ? `<br><button class="tautan kecilnya" data-aksi="rincBiaya" aria-expanded="${S.rincBiaya}">${S.rincBiaya ? 'tutup rincian' : 'lihat rincian'}</button>` : ''}</span><strong>${rp(-u.lain)}</strong></div>` +
        (S.rincBiaya ? per.map((k) => garis(namaKat(k[0]), rp(-u.per[k[0]] * u.hari), 'anak')).join('') : '') + garis('Tabungan ganti ayam', rp(-u.sisih))) + ket(c.join(' ')));
  }
  function kartuTua() {
    return db.kandang.map((k) => {
      const e = H.hidup(db, k.id, kini), r = e && H.terakhir(db, k.id, kini, 7);
      if (!r || r.butir / e >= 0.7 || !Object.values(db.harian).some((h) => h[k.id] && h[k.id].butir / e >= 0.7)) return '';
      return `<div class="awas"><strong>${esc(k.nama)}: telur sedikit</strong><span>Hanya ${Math.round(r.butir / e * 100)} dari 100 ayam bertelur. Cek kesehatan ayam, pakan, dan umurnya.</span></div>`;
    }).join('');
  }
  /* Ayam dibeli jauh sebelum catatan telur pertama: hasil penjualan lamanya tidak diketahui aplikasi. */
  function sebelumAplikasi() { const t = Object.keys(db.harian).sort()[0] || kini; return db.ayam.some((a) => a.jenis === 'beli' && H.geser(a.tgl, 14) < t); }
  function kartuAyam() {
    const ks = db.kandang.map((k) => ({ nama: k.nama, x: H.kelompok(db, k.id, kini) }));
    return `<div class="kartu ayam"><div class="garis"><span>Ayam saat ini<br><strong class="jumlah">${titik(H.totalHidup(db, kini))} ekor</strong></span><button class="kecil" data-aksi="lihatAyam" aria-expanded="${S.ayam}">${S.ayam ? 'Tutup' : 'Per kandang'}</button></div>${S.ayam ? ks.map(({ nama, x }) => `<div class="garis"><span><strong>${esc(nama)}</strong><br><small>mati ${titik(x.mati)} · afkir ${titik(x.jual)}</small></span><strong>${titik(Math.max(0, x.hidup))} ekor</strong></div>`).join('') : ''}</div>`;
  }
  function layarRiwayat() {
    const r = riwayat(), o = r.tot, sehari = S.jangka === 'Sehari', lama = S.jangka === 'Selama beternak', bulan = S.jangka === 'Sebulan';
    const pilih = `<div class="empat">${['Sehari', 'Seminggu', 'Sebulan', 'Selama beternak'].map((t) => pil(t, S.jangka === t, 'jangka', t, 'kotak')).join('')}</div>`;
    const bln = bulan ? `<div class="kartu bulan"><div class="garis"><strong>${namaBulan(S.bulan)}</strong><button class="kecil kuning" data-aksi="pilihBulan" aria-expanded="${S.pilihBulan}">${S.pilihBulan ? 'Tutup' : 'Ganti bulan'}</button></div>${S.pilihBulan ? `<div class="kisi">${daftarBulan().map((b) => pil(namaBulan(b), b === S.bulan, 'bukaBulan', b, 'kotak')).join('')}</div>` : ''}</div>` : '';
    const total = (o.belum && !sehari ? `<div class="awas"><strong>${titik(o.belum)} catatan belum ada beratnya</strong><span>Isi beratnya supaya uangnya ikut dihitung.</span></div>` : '') + kartu(garis('Jumlah telur', titik(o.butir) + ' butir') + garis('Berat telur', o.belum && !o.kg ? 'belum diisi' : berat(o.kg)) + garis('Pakan', berat(o.pakan)) + garis('Ayam mati', titik(o.mati) + ' ekor')) +
      (!lama && (o.beli || o.afkir) ? kartu('<h2>Beli dan jual ayam</h2>' + (o.beli ? garis('Modal beli ayam', rp(o.beli)) : '') + (o.afkir ? garis('Jual ayam afkir', rp(o.afkir)) : '')) + ket('Uang ini dihitung terpisah, tidak termasuk untung di atas. Lihat modalnya di "Selama beternak".') : '');
    const w = teksWa(r), wa = biasa('Kirim laporan ke WhatsApp', 'wa', `aria-expanded="${S.wa}"`) + (S.wa ? `<div class="wa"><p>${esc(w)}</p><a class="besar" href="https://wa.me/?text=${encodeURIComponent(w)}" target="_blank" rel="noopener">Buka WhatsApp</a></div>` : '');
    const daftar = r.baris.filter((b) => S.jangka !== 'Selama beternak' || b.o.hari || b.o.biaya || b.o.beli || b.o.afkir).map((b) => {
      const x = b.o, ada = x.hari || x.biaya || x.beli || x.afkir, buka = S.buka === b.id;
      return `<div class="kartu item ${buka ? 'buka' : ''}"><button data-aksi="item" data-nilai="${b.id}" aria-expanded="${buka}"><span><strong>${b.judul}</strong><span>${x.hari ? ringkasTelur(x) : ada ? 'Telur belum dicatat' : 'Belum ada catatan'}</span>${ada ? `<small>Pakan ${berat(x.pakan)} · mati ${titik(x.mati)} · biaya ${rp(x.biaya)}</small>` : ''}</span><b>${buka ? 'Tutup' : 'Lihat'}</b></button>${buka ? `<div class="isi">${rincian(b, r)}</div>` : ''}</div>`;
    }).join('');
    const harian = `<div class="kartu item buka"><div class="isi">${rincian(r.baris[0], r)}</div></div>`;
    return dua(kartuAyam() + pilih + bln + kartuUntung(r), total + (sehari || S.jangka === 'Seminggu' ? kartuTua() : '') + (sehari ? `<h2>Catatan ${namaTgl(r.tgls[0]).replace(/^(Hari ini|Kemarin)/, (x) => x.toLowerCase())}</h2>` + harian : grafik(r) + `<h2>${{ Seminggu: 'Per hari', Sebulan: 'Per minggu' }[S.jangka] || 'Per bulan'}</h2>` + daftar) + wa);
  }

  /* ---------- AYAM ---------- */
  function layarAyam() {
    const gerak = [...db.ayam].sort((a, b) => (a.tgl < b.tgl ? 1 : -1)), nama = (id) => esc((db.kandang.find((k) => k.id === id) || {}).nama || '');
    return dua(db.kandang.map((k) => { const x = H.kelompok(db, k.id, kini); return `<div class="kartu"><div class="garis akhir"><strong>${esc(k.nama)}</strong><strong>${titik(Math.max(0, x.hidup))} ekor</strong></div><div class="garis"><small>Beli ${titik(x.beli)} · mati ${titik(x.mati)} · afkir ${titik(x.jual)}</small><button class="kecil" data-aksi="ubahKandang" data-nilai="${esc(k.id)}">Ubah</button></div></div>`; }).join(''),
      besar('+ Tambah ayam / kandang', 'buka', 'data-nilai="Tambah"') + biasa('Jual ayam afkir', 'buka', 'data-nilai="Jual"') +
      (gerak.length ? kartu('<h2>Catatan beli dan jual</h2>' + gerak.map((x) => `<div class="garis"><span><strong>${x.jenis === 'beli' ? 'Beli' : 'Jual afkir'} ${titik(x.ekor)} ekor</strong><br>${nama(x.kandang)} · ${namaTgl(x.tgl)}<br>${rp(x.uang)}</span><button class="kecil" data-aksi="ubahAyam" data-nilai="${esc(x.id)}">Ubah</button></div>`).join('')) : ''));
  }
  const cariKandang = (n) => db.kandang.find((k) => k.nama.toLowerCase() === n.trim().toLowerCase());
  const totalBeli = () => { const t = bulat(S.f.jml) * bulat(S.f.harga); return t ? 'Total ' + rp(t) : 'Total uang muncul di sini'; };
  const namaBaru = () => { for (let i = 0; i < 26; i++) { const n = 'Kandang ' + String.fromCharCode(65 + i); if (!cariKandang(n)) return n; } return 'Kandang baru'; };
  function layarTambah() {
    const baru = S.f.kid === 'baru';
    const pilihan = db.kandang.map((k) => `<button class="pilihan" aria-pressed="${S.f.kid === k.id}" data-aksi="beliKe" data-nilai="${esc(k.id)}"><span>${esc(k.nama)}</span><small>isi ${titik(H.hidup(db, k.id, kini))} ekor</small></button>`).join('') + `<button class="pilihan" aria-pressed="${baru}" data-aksi="beliKe" data-nilai="baru"><span>+ Kandang baru</span><small>belum ada di daftar</small></button>`;
    return `<div class="sempit"><h2>Ayamnya masuk ke kandang mana?</h2><div class="pilihan-kisi">${pilihan}</div>${S.f.kid ? (baru ? kolom('Nama kandang', 'nk', S.f.nk, { mode: 'text', bentuk: 'teks', kelas: 'teks' }) : '') + kolom('Jumlah ayam', 'jml', S.f.jml, { ket: 'yang baru masuk' }) + kolom('Harga 1 ayam (Rp)', 'harga', S.f.harga, { ket: `<span id="totalBeli">${totalBeli()}</span>`, kelas: 'uang' }) + kolom('Tanggal beli', 'tglAyam', S.f.tglAyam, { jenis: 'date', bentuk: 'teks', kelas: 'tanggal', maks: kini }) + besar(baru ? 'Simpan kandang baru' : 'Tambahkan ke ' + esc(db.kandang.find((k) => k.id === S.f.kid).nama), 'simpanBeli') : ''}${biasa('Batal', 'buka', 'data-nilai="Ayam"')}</div>`;
  }
  function layarJual() {
    const ks = db.kandang.filter((k) => H.hidup(db, k.id, kini) > 0);
    if (!ks.length) return ket('Belum ada ayam yang bisa dijual.') + biasa('Kembali', 'buka', 'data-nilai="Ayam"');
    if (!ks.some((k) => k.id === S.f.kid)) S.f.kid = ks[0].id;
    return `<div class="sempit"><h2>Dari kandang mana?</h2><div class="chips">${ks.map((k) => pil(esc(k.nama), k.id === S.f.kid, 'jualDari', k.id)).join('')}</div>${kolom('Jumlah (ekor)', 'jml', S.f.jml, { ket: `Ada ${titik(H.hidup(db, S.f.kid, kini))} ekor` })}${kolom('Uang diterima (Rp)', 'uang', S.f.uang, { kelas: 'uang' })}${kolom('Tanggal jual', 'tglAyam', S.f.tglAyam, { jenis: 'date', bentuk: 'teks', kelas: 'tanggal', maks: kini })}${besar('Simpan penjualan', 'simpanJual')}${biasa('Batal', 'buka', 'data-nilai="Ayam"')}</div>`;
  }
  function layarUbahKandang() {
    return `<div class="sempit">${kolom('Nama kandang', 'nk', S.f.nk, { mode: 'text', bentuk: 'teks', kelas: 'teks' })}${besar('Simpan nama', 'simpanKandang')}${biasa('Batal', 'buka', 'data-nilai="Ayam"')}${biasa('Hapus kandang ini', 'hapusKandang', 'data-bahaya="1"')}${ket('Jumlah ayam salah? Perbaiki lewat tombol Ubah di "Catatan beli dan jual".')}</div>`;
  }
  function layarUbahHarga() {
    return `<div class="sempit">${kolom('Harga pakan 1 kg', 'hp', S.f.hp)}${kolom('Harga telur 1 kg', 'ht', S.f.ht)}${kolom('Berlaku mulai', 'tglAyam', S.f.tglAyam, { jenis: 'date', bentuk: 'teks', kelas: 'tanggal', maks: kini })}${besar('Simpan perubahan', 'simpanUbahHarga')}${biasa('Batal', 'layar', 'data-nilai="Harga"')}${db.harga.length > 1 ? biasa('Hapus harga ini', 'hapusHarga', 'data-bahaya="1"') : ''}</div>`;
  }
  /* Memperbaiki catatan beli atau jual yang sudah tersimpan. */
  function layarUbah() {
    const a = db.ayam.find((x) => x.id === S.f.id);
    if (!a) return biasa('Kembali', 'buka', 'data-nilai="Ayam"');
    const beli = a.jenis === 'beli', k = db.kandang.find((x) => x.id === a.kandang);
    return `<div class="sempit"><h2>${beli ? 'Beli ayam' : 'Jual ayam afkir'} · ${esc(k.nama)}</h2>${kolom('Jumlah ayam', 'jml', S.f.jml)}${beli ? kolom('Harga 1 ayam (Rp)', 'harga', S.f.harga, { ket: `<span id="totalBeli">${totalBeli()}</span>`, kelas: 'uang' }) : kolom('Uang diterima (Rp)', 'uang', S.f.uang, { kelas: 'uang' })}${kolom(beli ? 'Tanggal beli' : 'Tanggal jual', 'tglAyam', S.f.tglAyam, { jenis: 'date', bentuk: 'teks', kelas: 'tanggal', maks: kini })}${besar('Simpan perubahan', 'simpanUbah')}${biasa('Batal', 'buka', 'data-nilai="Ayam"')}${biasa('Hapus catatan ini', 'hapusAyam', `data-nilai="${esc(a.id)}" data-bahaya="1"`)}</div>`;
  }
  function simpanUbah() {
    const a = db.ayam.find((x) => x.id === S.f.id), beli = a.jenis === 'beli', n = bulat(S.f.jml), h = bulat(S.f.harga), tgl = S.f.tglAyam, nama = db.kandang.find((x) => x.id === a.kandang).nama;
    if (!n) return toast('Isi dulu jumlah ayam.', true);
    if (beli && !h) return toast('Isi dulu harga 1 ayam.', true);
    if (!beli && !isi(S.f.uang)) return toast('Isi dulu uang yang diterima. Tulis 0 kalau tidak ada.', true);
    if (!tglSah(tgl)) return toast('Tanggalnya belum benar.', true);
    const lama = { ...a }, ganti = (v) => (x) => { x.ayam = x.ayam.map((y) => (y.id === a.id ? v : y)); };
    if (!ubah(ganti({ ...lama, ekor: n, tgl, uang: beli ? n * h : bulat(S.f.uang) }))) return;
    const awal = db.ayam.filter((x) => x.kandang === a.kandang && x.jenis === 'beli').map((x) => x.tgl).sort()[0];
    const telat = beli && Object.keys(db.harian).some((t) => t < awal && db.harian[t][a.kandang]);
    if (telat || H.kelompok(db, a.kandang).kurang) {
      ubah(ganti(lama));
      return toast(telat ? `Tidak bisa, karena ${nama} sudah punya catatan telur sebelum tanggal itu.` : `Tidak bisa, karena ayam ${nama} yang mati atau terjual jadi lebih banyak dari yang ada.`, true);
    }
    S.layar = 'Ayam'; toast('Perubahan tersimpan.'); gambar(true);
  }
  const tglSah = (t) => (/^\d{4}-\d{2}-\d{2}$/.test(t || '') && t <= kini && t >= '2015-01-01');
  function simpanBeli() {
    const lama = S.f.kid && S.f.kid !== 'baru' ? db.kandang.find((x) => x.id === S.f.kid) : null, nama = lama ? lama.nama : (S.f.nk || '').trim(), n = bulat(S.f.jml), h = bulat(S.f.harga), tgl = S.f.tglAyam;
    if (!nama) return toast('Tulis dulu nama kandangnya.', true), false;
    if (!n) return toast('Isi dulu jumlah ayam.', true), false;
    if (!h) return toast('Isi dulu harga 1 ekor ayam.', true), false;
    if (!tglSah(tgl)) return toast('Tanggal beli belum benar.', true), false;
    if (!lama && cariKandang(nama)) return toast(`${nama} sudah ada. Pilih di daftar kandang, atau pakai nama lain.`, true), false;
    let k = lama;
    return ubah((x) => { if (!k) { k = { id: idBaru(), nama }; x.kandang.push(k); } x.ayam.push({ id: idBaru(), tgl, kandang: k.id, jenis: 'beli', ekor: n, uang: n * h }); });
  }
  function simpanJual() {
    const n = bulat(S.f.jml), tgl = S.f.tglAyam, k = db.kandang.find((x) => x.id === S.f.kid);
    if (!n) return toast('Isi dulu jumlah ayam.', true);
    if (!isi(S.f.uang)) return toast('Isi dulu uang yang diterima. Tulis 0 kalau tidak ada.', true);
    if (!tglSah(tgl)) return toast('Tanggal jual belum benar.', true);
    const id = idBaru();
    if (!ubah((x) => { x.ayam.push({ id, tgl, kandang: k.id, jenis: 'jual', ekor: n, uang: bulat(S.f.uang) }); })) return;
    if (H.kelompok(db, k.id).kurang) { ubah((x) => { x.ayam = x.ayam.filter((a) => a.id !== id); }); return toast(`Ayam di ${k.nama} tidak sebanyak itu pada tanggal tersebut.`, true); }
    S.layar = 'Ayam'; toast(`${titik(n)} ayam ${k.nama} terjual.`); gambar(true);
  }

  /* ---------- pasang di layar HP & ukuran huruf ---------- */
  const HURUF = 'catat-telur-huruf';
  let undangan = null, huruf = '';
  const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function pasangHuruf(n) { huruf = n === 'besar' ? 'besar' : ''; document.body.classList.toggle('huruf-besar', !!huruf); }
  try { pasangHuruf(localStorage.getItem(HURUF)); } catch (e) { /* tidak apa-apa */ }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); undangan = e; if (db.kandang.length && S.layar === 'Catat' && S.mode === 'daftar') gambar(); });
  window.addEventListener('appinstalled', () => { undangan = null; toast('Sudah terpasang. Cari gambar telur di layar HP.'); gambar(); });
  const kartuPasang = () => (undangan && !terpasang() ? `<div class="beres"><strong>Pasang di layar HP</strong><span>Supaya besok tinggal ketuk gambar telur, tidak perlu mencari alamatnya.</span>${biasa('Pasang sekarang', 'pasang')}</div>` : '');

  /* ---------- ATUR ---------- */
  function layarAtur() {
    const iphone = /iPhone|iPad/.test(navigator.userAgent) && !terpasang();
    return dua(`<h2>Ukuran huruf</h2><div class="dua-pilih">${pil('Biasa', !huruf, 'huruf', 'biasa', 'kotak')}${pil('Besar', !!huruf, 'huruf', 'besar', 'kotak')}</div>${kartuPasang()}${iphone ? ket('Supaya muncul di layar HP: ketuk tombol Bagikan di bawah browser, lalu pilih "Tambah ke Layar Utama".') : ''}<h2>Tabungan ganti ayam</h2>${ket('Ayam petelur akan tua dan harus diganti. Aplikasi menyisihkan biayanya sedikit demi sedikit setiap hari. Kerugian ayam mati ikut dihitung.')}${kolom('Harga jual afkir', 'hj', titik(db.atur.hj), { ket: 'per ekor' })}${kolom('Lama bertelur', 'bln', titik(db.atur.bln), { ket: 'dalam bulan' })}${ket('Angka di atas tersimpan sendiri begitu diganti.')}${kartu(`<div class="garis"><span>Disisihkan per hari</span><strong id="sisih">${rp(H.sisihHari(db, kini))}</strong></div>`)}`,
      `<h2>Data</h2>${biasa('Ayam saya', 'buka', 'data-nilai="Ayam"')}${biasa('Simpan salinan data', 'cadangkan')}${biasa('Buka salinan data', 'pulihkan')}${ket(`Salinan terakhir: <strong>${db.cadangan ? namaTgl(db.cadangan) : 'belum pernah'}</strong>. Data hanya ada di HP ini. Simpan salinannya ke Google Drive atau kirim ke WhatsApp sendiri, minimal seminggu sekali.`)}${biasa('Hapus semua data', 'hapusSemua', 'data-bahaya="1"')}${ket('Versi aplikasi: ' + VERSI)}`);
  }
  async function cadangkan() {
    if (db.contoh) return toast('Ini masih data contoh, tidak perlu disalin.', true);
    const teks = JSON.stringify({ ...db, cadangan: kini }), nama = `catat-telur-${kini}.txt`, file = new File([teks], nama, { type: 'text/plain' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) await navigator.share({ files: [file], title: nama });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    } catch (e) { return toast(e && e.name === 'AbortError' ? 'Salinan batal disimpan.' : 'Salinan gagal dibuat. Coba lagi.', true); }
    ubah((x) => { x.cadangan = kini; }); toast('Salinan dibuat. Pastikan file-nya tersimpan.'); gambar();
  }
  $('berkas').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    let d = null;
    try { d = H.periksa(JSON.parse(await f.text())); } catch (x) { /* bukan file cadangan */ }
    if (!d) return toast('File ini bukan salinan data Catat Telur.', true);
    const hari = Object.keys(d.harian).sort();
    const isiFile = hari.length ? `Isinya ${hari.length} hari catatan, terakhir ${namaTgl(hari[hari.length - 1])}.` : 'Isinya belum ada catatan telur.';
    if (!(await tanya('Pakai salinan ini?', isiFile + (db.kandang.length ? ' Semua data yang ada sekarang akan diganti.' : ''), 'Ya, pakai'))) return;
    if (ubah(() => { db = d; })) { S.d = {}; simpanDraf(); S.kid = null; S.layar = 'Catat'; S.gk = 'Semua'; toast('Data sudah dikembalikan.'); gambar(true); }
  });

  /* ---------- layar awal ---------- */
  const formAwal = () => { if (S.f.awal) return; S.f = { awal: true, nk: 'Kandang A', jml: '', harga: '', tglAyam: kini, hp: '', ht: '' }; };
  const LANGKAH = ['', 'Ayamnya ada berapa?', 'Dulu belinya berapa?', 'Harga sekarang berapa?'];
  function layarAwal() {
    formAwal();
    const n = S.langkah;
    if (!n) return `<div class="sempit sambut"><img src="ikon/ikon-192.png" alt="" width="112" height="112"><h2>Catat telur setiap hari, langsung tahu untung atau rugi.</h2><p>Untuk peternak ayam petelur. Bisa dipakai tanpa internet.</p>${besar('Mulai', 'langkah', 'data-nilai="1"')}${biasa('Lihat contoh dulu', 'contoh')}<button class="tautan" data-aksi="pulihkan">Saya punya salinan data</button></div>`;
    const isian = [
      kolom('Nama kandang', 'nk', S.f.nk, { mode: 'text', bentuk: 'teks', kelas: 'teks' }) + kolom('Jumlah ayam', 'jml', S.f.jml, { ket: 'yang masih hidup' }) + ket('Punya kandang lain? Bisa ditambah nanti.'),
      kolom('Harga 1 ayam (Rp)', 'harga', S.f.harga, { kelas: 'uang', ket: `<span id="totalBeli">${totalBeli()}</span>` }) + kolom('Tanggal beli', 'tglAyam', S.f.tglAyam, { jenis: 'date', bentuk: 'teks', kelas: 'tanggal', maks: kini }) + ket('Kalau lupa, isi perkiraan saja. Dipakai untuk menghitung kapan modal kembali.'),
      kolom('Pakan 1 kg (Rp)', 'hp', S.f.hp) + kolom('Telur 1 kg (Rp)', 'ht', S.f.ht) + ket('Kalau harganya berubah, tinggal diganti di menu Harga.')
    ][n - 1];
    return `<div class="sempit"><div class="maju" role="img" aria-label="Langkah ${n} dari 3">${[1, 2, 3].map((x) => `<i class="${x <= n ? 'isi-maju' : ''}"></i>`).join('')}</div><h2 class="tanya">${LANGKAH[n]}</h2>${isian}${n < 3 ? besar('Lanjut', 'langkah', `data-nilai="${n + 1}"`) : besar('Selesai, mulai mencatat', 'mulai')}${biasa('Kembali', 'langkah', `data-nilai="${n - 1}"`)}</div>`;
  }
  function keLangkah(n) {
    if (n > S.langkah) {
      if (S.langkah === 1 && !(S.f.nk || '').trim()) return toast('Tulis dulu nama kandangnya.', true);
      if (S.langkah === 1 && !bulat(S.f.jml)) return toast('Isi dulu jumlah ayam.', true);
      if (S.langkah === 2 && !bulat(S.f.harga)) return toast('Isi dulu harga 1 ayam. Perkiraan juga boleh.', true);
      if (S.langkah === 2 && !tglSah(S.f.tglAyam)) return toast('Tanggal beli belum benar.', true);
    }
    S.langkah = n; gambar(true);
  }
  function mulai() {
    const hp = bulat(S.f.hp), ht = bulat(S.f.ht);
    if (!hp || !ht) return toast('Isi dulu harga pakan dan harga telur.', true);
    if (!simpanBeli()) return;
    ubah((x) => { x.harga = [{ tgl: S.f.tglAyam, hp, ht }]; });
    S.f = {}; S.layar = 'Catat'; S.tgl = kini; toast('Siap. Catat telur hari ini.'); gambar(true);
  }

  /* ---------- kerangka ---------- */
  const LAYAR = { Catat: layarCatat, Riwayat: layarRiwayat, Biaya: layarBiaya, Harga: layarHarga, Ayam: layarAyam, Tambah: layarTambah, Jual: layarJual, Ubah: layarUbah, UbahKandang: layarUbahKandang, UbahHarga: layarUbahHarga, Atur: layarAtur };
  function kepala() {
    const ekor = titik(H.totalHidup(db, kini)) + ' ekor ayam';
    if (S.layar === 'Catat') { const k = S.mode !== 'daftar' && db.kandang.find((x) => x.id === S.kid); return k ? [`${k.nama} · ${titik(ayamForm())} ekor${S.tgl === kini ? '' : ' · ' + pendek(S.tgl)}`, S.mode === 'form' ? 'Ubah catatan' : 'Catat telur'] : [ekor, 'Catat telur']; }
    return { Riwayat: ['Telur, ayam, dan uang', 'Laporan'], Biaya: ['Selain pakan', 'Biaya'], Harga: ['Ubah harga, lihat hasilnya', 'Cek Harga'], Ayam: [ekor, 'Ayam saya'], Tambah: [ekor, 'Tambah ayam'], Jual: [ekor, 'Jual ayam afkir'], Ubah: [ekor, 'Ubah catatan'], UbahKandang: [ekor, 'Ubah kandang'], UbahHarga: ['Harga yang disimpan', 'Ubah harga'], Atur: [ekor, 'Atur'] }[S.layar];
  }
  /* Tombol kembali di HP pindah ke layar sebelumnya, tidak langsung menutup aplikasi. */
  const UTAMA = ['Catat', 'Riwayat', 'Biaya', 'Harga'], INDUK = { Tambah: 'Ayam', Jual: 'Ayam', Ubah: 'Ayam', UbahKandang: 'Ayam', UbahHarga: 'Harga', Ayam: 'Catat', Atur: 'Catat' };
  let mundur = false;
  const mode = () => (S.layar === 'Catat' && db.kandang.length ? S.mode + (S.mode === 'tanya' ? S.q : '') : '');
  const jejak = () => ({ l: S.layar, tgl: S.tgl, n: db.kandang.length ? -1 : S.langkah, m: mode(), kid: S.kid });
  function catatJejak() {
    const a = history.state, b = jejak();
    if (mundur) return;
    const sama = a && a.l === b.l && a.n === b.n && (a.m || '') === b.m, selesai = a && ((b.m === 'daftar' && a.l === 'Catat') || INDUK[a.l] === b.l || (UTAMA.includes(a.l) && a.l !== 'Catat' && UTAMA.includes(b.l)));
    try { if (!a || sama || selesai) history.replaceState(b, ''); else history.pushState(b, ''); } catch (e) { /* tidak didukung */ }
  }
  window.addEventListener('popstate', (e) => {
    if ($('dialog').open) $('dialog').close('');
    const s = e.state; if (!s) return;
    const dari = jejak();
    S.layar = ['Tambah', 'Jual', 'Ubah', 'UbahKandang', 'UbahHarga'].includes(s.l) ? INDUK[s.l] : LAYAR[s.l] ? s.l : 'Catat'; S.tgl = s.tgl > kini ? kini : s.tgl;
    if (!db.kandang.length && s.n >= 0) S.langkah = s.n;
    S.mode = s.m && s.m.startsWith('tanya') && S.mode === 'tanya' ? 'tanya' : 'daftar'; if (S.mode === 'tanya') S.q = +s.m.slice(5); S.isian = false; S.balikCek = false;
    S.kid = S.mode === 'tanya' ? s.kid : null; S.buka = null; S.wa = false;
    mundur = true; gambar(true); mundur = false;
    const t = jejak(); if (dari.l === t.l && dari.n === t.n && dari.tgl === t.tgl && dari.m === t.m) history.back();
  });
  function gambar(atas) {
    const awal = !db.kandang.length, isiLayar = awal ? layarAwal() : LAYAR[S.layar](), [a, b] = awal ? [S.langkah ? `Langkah ${S.langkah} dari 3` : 'Selamat datang di', 'Catat Telur'] : kepala();
    document.body.classList.toggle('awal', awal);
    $('sub').textContent = a; $('judul').textContent = b;
    $('contoh').hidden = !db.contoh;
    $('isi').innerHTML = isiLayar;
    const induk = { Ayam: 'Catat', Tambah: 'Catat', Jual: 'Catat', Ubah: 'Catat', UbahKandang: 'Catat', UbahHarga: 'Harga' }[S.layar] || S.layar;
    document.querySelectorAll('[data-menu]').forEach((e) => { if (e.dataset.nilai === induk) e.setAttribute('aria-current', 'page'); else e.removeAttribute('aria-current'); });
    $('balik').hidden = awal ? !S.langkah : UTAMA.includes(S.layar) && (S.layar !== 'Catat' || S.mode === 'daftar');
    if (atas) { $('gulir').scrollTop = 0; catatJejak(); }
  }
  function pindah(l) {
    S.layar = l; S.wa = false; S.ayam = false; S.buka = null; S.batang = null; S.hp = S.ht = null;
    if (l === 'Catat' || l === 'Biaya') S.tgl = kini;
    if (l === 'Catat') { S.kid = null; S.mode = 'daftar'; }
    if (l === 'Tambah') S.f = { kid: null, nk: namaBaru(), jml: '', harga: '', tglAyam: kini };
    if (l === 'Jual') S.f = { kid: null, jml: '', uang: '', tglAyam: kini };
    gambar(true);
  }

  const AKSI = {
    balik: () => { if (!db.kandang.length) keLangkah(S.langkah - 1); else if (S.layar === 'Catat' && S.mode === 'form') AKSI.batalUbah(); else if (S.layar === 'Catat' && S.mode === 'tanya') { S.balikCek = false; if (S.isian) { S.isian = false; gambar(); } else if (S.q) { S.q = S.q === 4 && !bulat(draf().butir) ? 2 : S.q - 1; gambar(true); } else { S.mode = 'daftar'; gambar(true); } } else pindah(INDUK[S.layar] || 'Catat'); },
    layar: (n) => pindah(n), buka: (n) => pindah(n),
    tgl: (n) => { const t = H.geser(S.tgl, +n); if (t <= kini) { S.tgl = t; gambar(); } },
    mulaiCatat: (n) => { S.kid = n; S.mode = 'tanya'; S.q = 0; S.isian = false; S.balikCek = false; gambar(true); fokus(); },
    ubahCatat: (n) => { S.kid = n; S.mode = 'form'; gambar(true); },
    batalUbah: () => { delete S.d[kunciDraf()]; simpanDraf(); S.mode = 'daftar'; gambar(true); },
    lanjut, pakanSama: () => { const x = H.terakhir(db, S.kid, H.geser(S.tgl, -1), 7); jawab('pakan', teksKg(x.pakan)); lanjut(); },
    takMati: () => { jawab('mati', ''); keTanya(bulat(draf().butir) ? 3 : 4); },
    belumTimbang: () => { jawab('kg', ''); keTanya(4); },
    bukaIsian: () => { S.isian = true; gambar(); fokus(); },
    keTanya: (n) => { S.q = +n; S.balikCek = true; S.isian = false; gambar(true); fokus(); },
    simpanCatat,
    hapusCatat: async () => {
      const t = S.tgl, k = S.kid;
      if (!(await tanya('Hapus catatan ini?', namaTgl(t), 'Ya, hapus'))) return;
      ubah((x) => { delete x.harian[t][k]; if (!Object.keys(x.harian[t]).length) delete x.harian[t]; });
      delete S.d[t + '|' + k]; simpanDraf(); S.mode = 'daftar'; toast('Catatan dihapus.'); gambar(true);
    },
    simpanBiaya: () => {
      const d = drafBiaya(), t = totalDraf();
      if (!t) return toast('Belum ada biaya yang diisi.', true);
      if (ubah((x) => H.KATEGORI.forEach((k) => { const n = bulat(d[k[0]]); if (n) x.biaya.push({ id: idBaru(), tgl: S.tgl, kat: k[0], rp: n }); }))) { delete S.d[kunciBiaya()]; simpanDraf(); toast(`Biaya ${rp(t)} tersimpan.`); gambar(); }
    },
    hapusBiaya: async (n) => { const b = db.biaya.find((x) => x.id === n); if (b && await tanya('Hapus biaya ini?', H.KATEGORI.find((k) => k[0] === b.kat)[1] + ' ' + rp(b.rp), 'Ya, hapus')) { ubah((x) => { x.biaya = x.biaya.filter((y) => y.id !== n); }); toast('Biaya dihapus.'); gambar(); } },
    ubahBiaya: async (n) => {
      const b = db.biaya.find((x) => x.id === n), v = await tanya(H.KATEGORI.find((k) => k[0] === b.kat)[1] + ' (Rp)', '', 'Simpan', 'Batal', titik(b.rp), 'numeric');
      if (v == null) return;
      if (!bulat(v)) return toast('Jumlahnya belum diisi. Kalau mau dihapus, tekan Hapus.', true);
      ubah((x) => { x.biaya.find((y) => y.id === n).rp = bulat(v); }); toast('Perubahan tersimpan.'); gambar();
    },
    simpanHarga: () => {
      const g = hargaDraf();
      if (!g.hp || !g.ht) return toast('Isi dulu harga pakan dan harga telur.', true);
      if (!g.beda) return toast('Harganya masih sama.');
      if (ubah((x) => { x.harga = x.harga.filter((h) => h.tgl !== kini).concat({ tgl: kini, hp: g.hp, ht: g.ht }); })) { S.hp = S.ht = null; toast('Harga baru berlaku mulai hari ini.'); gambar(); }
    },
    jangka: (n) => { S.jangka = n; S.buka = null; S.batang = null; S.wa = false; gambar(); },
    pilihBulan: () => { S.pilihBulan = !S.pilihBulan; gambar(); },
    bukaBulan: (n) => { const atas = S.jangka !== 'Sebulan'; S.jangka = 'Sebulan'; S.bulan = n; S.pilihBulan = false; S.buka = null; S.batang = null; S.wa = false; gambar(atas); },
    item: (n) => { S.buka = S.buka === n ? null : n; gambar(); },
    batang: (n) => { S.batang = +n; gambar(); },
    grafikKandang: (n) => { S.gk = n; S.batang = null; gambar(); },
    hitung: () => { S.hitung = !S.hitung; gambar(); },
    huruf: (n) => { try { localStorage.setItem(HURUF, n); } catch (e) { /* tidak apa-apa */ } pasangHuruf(n); gambar(); },
    pasang: async () => { const p = undangan; undangan = null; if (p) { p.prompt(); await p.userChoice.catch(() => {}); } gambar(); },
    lihatUntung: () => { S.jangka = 'Sehari'; pindah('Riwayat'); },
    rincBiaya: () => { S.rincBiaya = !S.rincBiaya; gambar(); },
    lihatAyam: () => { S.ayam = !S.ayam; gambar(); },
    wa: () => { S.wa = !S.wa; gambar(); },
    perbaiki: (n) => { S.layar = 'Catat'; S.tgl = n; S.kid = null; S.mode = 'daftar'; gambar(true); },
    biayaTgl: (n) => { S.layar = 'Biaya'; S.tgl = n; gambar(true); },
    simpanBeli: () => { if (simpanBeli()) { const n = db.kandang.find((k) => k.id === db.ayam[db.ayam.length - 1].kandang).nama, j = bulat(S.f.jml); S.layar = 'Ayam'; toast(`${titik(j)} ayam masuk ke ${n}.`); gambar(true); } },
    beliKe: (n) => { S.f.kid = n; gambar(); },
    jualDari: (n) => { S.f.kid = n; gambar(); },
    simpanJual,
    ubahAyam: (n) => {
      const a = db.ayam.find((x) => x.id === n);
      S.f = { id: n, jml: titik(a.ekor), harga: a.ekor ? titik(a.uang / a.ekor) : '', uang: titik(a.uang), tglAyam: a.tgl };
      S.layar = 'Ubah'; gambar(true);
    },
    simpanUbah,
    hapusAyam: async (n) => {
      const a = db.ayam.find((x) => x.id === n);
      if (!a || !(await tanya('Hapus catatan ini?', `${a.jenis === 'beli' ? 'Beli' : 'Jual'} ${titik(a.ekor)} ekor, ${namaTgl(a.tgl)}`, 'Ya, hapus'))) return;
      ubah((x) => { x.ayam = x.ayam.filter((y) => y.id !== n); });
      const k = H.kelompok(db, a.kandang), dipakai = db.ayam.some((x) => x.kandang === a.kandang), adaTelur = Object.values(db.harian).some((h) => h[a.kandang]);
      if (k.kurang || (!dipakai && adaTelur)) { ubah((x) => { x.ayam.push(a); }); return toast('Tidak bisa dihapus, karena kandang ini sudah punya catatan telur, ayam mati, atau penjualan. Kalau jumlahnya salah, ganti angkanya saja.', true); }
      if (!dipakai) ubah((x) => { x.kandang = x.kandang.filter((y) => y.id !== a.kandang); });
      S.layar = 'Ayam'; toast('Catatan dihapus.'); gambar(true);
    },
    ubahKandang: (n) => { S.f = { id: n, nk: db.kandang.find((x) => x.id === n).nama }; S.layar = 'UbahKandang'; gambar(true); },
    simpanKandang: () => {
      const baru = (S.f.nk || '').trim(), sama = baru && cariKandang(baru);
      if (!baru) return toast('Tulis dulu nama kandangnya.', true);
      if (sama && sama.id !== S.f.id) return toast('Nama itu sudah dipakai kandang lain.', true);
      ubah((x) => { x.kandang.find((y) => y.id === S.f.id).nama = baru; }); S.layar = 'Ayam'; toast('Perubahan tersimpan.'); gambar(true);
    },
    hapusKandang: async () => {
      const id = S.f.id, k = db.kandang.find((x) => x.id === id), hari = Object.values(db.harian).filter((h) => h[id]).length;
      if (!(await tanya(`Hapus ${k.nama}?`, `${hari ? hari + ' hari catatan telurnya' : 'Catatan'} serta catatan beli dan jual ayamnya ikut terhapus dan tidak bisa dikembalikan. Kalau ayamnya dijual, pakai "Jual ayam afkir" saja supaya catatannya tetap ada.`, 'Ya, hapus kandang'))) return;
      ubah((x) => {
        x.kandang = x.kandang.filter((y) => y.id !== id); x.ayam = x.ayam.filter((y) => y.kandang !== id);
        for (const t in x.harian) { delete x.harian[t][id]; if (!Object.keys(x.harian[t]).length) delete x.harian[t]; }
      });
      if (S.gk === id) S.gk = 'Semua';
      for (const q in S.d) if (q.endsWith('|' + id)) delete S.d[q];
      simpanDraf(); S.kid = null; S.f = {}; S.langkah = 0; S.layar = db.kandang.length ? 'Ayam' : 'Catat'; toast(`${k.nama} dihapus.`); gambar(true);
    },
    kandangBaru: () => { pindah('Tambah'); S.f.kid = 'baru'; gambar(); },
    isiBerat: (n) => { const [t, k] = n.split('|'); return isiBerat(t, k); },
    hariIni: () => { S.tgl = kini; S.kid = null; gambar(true); },
    ubahHarga: (n) => { const h = db.harga.find((x) => x.tgl === n); S.f = { id: n, hp: titik(h.hp), ht: titik(h.ht), tglAyam: n }; S.layar = 'UbahHarga'; gambar(true); },
    simpanUbahHarga: () => {
      const hp = bulat(S.f.hp), ht = bulat(S.f.ht), tgl = S.f.tglAyam, id = S.f.id;
      if (!hp || !ht) return toast('Isi dulu harga pakan dan harga telur.', true);
      if (!tglSah(tgl)) return toast('Tanggalnya belum benar.', true);
      if (tgl !== id && db.harga.some((x) => x.tgl === tgl)) return toast('Sudah ada harga lain yang mulai di tanggal itu.', true);
      ubah((x) => { x.harga = x.harga.filter((h) => h.tgl !== id).concat({ tgl, hp, ht }); }); S.layar = 'Harga'; toast('Perubahan tersimpan.'); gambar(true);
    },
    hapusHarga: async () => {
      if (!(await tanya('Hapus harga ini?', 'Tanggal-tanggal itu akan memakai harga sebelumnya.', 'Ya, hapus'))) return;
      const id = S.f.id; ubah((x) => { x.harga = x.harga.filter((h) => h.tgl !== id); }); S.layar = 'Harga'; toast('Harga dihapus.'); gambar(true);
    },
    cadangkan, pulihkan: () => $('berkas').click(),
    hapusSemua: async () => {
      if (!(await tanya('Hapus semua data?', 'Semua catatan telur, biaya, dan ayam akan hilang dan tidak bisa dikembalikan.', 'Ya, hapus semua'))) return;
      if (!db.contoh && !(await tanya('Yakin sekali lagi?', 'Pastikan salinan data sudah tersimpan.', 'Hapus sekarang'))) return;
      ubah(() => { db = H.kosong(); }); S.d = {}; simpanDraf(); S.f = {}; S.kid = null; S.gk = 'Semua'; S.layar = 'Catat'; S.langkah = 0; gambar(true);
    },
    langkah: (n) => keLangkah(+n), mulai, contoh: () => { ubah(() => { db = H.buatContoh(kini); }); S.f = {}; S.d = {}; simpanDraf(); S.layar = 'Catat'; gambar(true); },
    selesaiContoh: async () => { if (!(await tanya('Mulai pakai data sendiri?', 'Data contoh akan dihapus, lalu isi data kandang sendiri.', 'Ya, mulai', 'Nanti dulu'))) return; ubah(() => { db = H.kosong(); }); S.f = {}; S.d = {}; simpanDraf(); S.kid = null; S.gk = 'Semua'; S.layar = 'Catat'; S.langkah = 1; gambar(true); }
  };
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-aksi]'); if (t && !t.disabled) AKSI[t.dataset.aksi](t.dataset.nilai); });

  /* Kolom isian: beri titik ribuan tanpa menggeser kursor, lalu perbarui hasil yang ikut berubah. */
  document.addEventListener('input', (e) => {
    const t = e.target, q = t.name;
    if (!q || !(($('isi').contains(t)) || $('dialog').contains(t))) return;
    if (t.dataset.bentuk === 'bulat') {
      const kanan = t.value.slice(t.selectionStart).replace(/\D/g, '').length, baru = isi(t.value) ? titik(bulat(t.value)) : '';
      t.value = baru;
      let p = baru.length; for (let n = 0; p > 0 && n < kanan; p--) if (/\d/.test(baru[p - 1])) n++;
      t.setSelectionRange(p, p);
    } else if (t.dataset.bentuk === 'desimal') { const b = t.value.replace(/[^\d.,]/g, ''); if (b !== t.value) t.value = b; }
    if ($('dialog').contains(t)) return;
    const v = t.value;
    if (!db.kandang.length || ['Tambah', 'Jual', 'Ubah', 'UbahKandang', 'UbahHarga'].includes(S.layar)) { S.f[q] = v; if ($('totalBeli')) $('totalBeli').textContent = totalBeli(); }
    else if (S.layar === 'Catat') { draf()[q] = v; draf().diketik = 1; simpanDraf(); if ($('nilai')) $('nilai').innerHTML = nilai(); }
    else if (S.layar === 'Biaya') { drafBiaya()[q] = v; drafBiaya().diketik = 1; simpanDraf(); $('tombolBiaya').textContent = teksBiaya(); }
    else if (S.layar === 'Harga') { S[q] = v; $('hasilHarga').innerHTML = hasilHarga(); $('belumHarga').innerHTML = belumHarga(); }
    else if (S.layar === 'Atur') { if (q === 'bln' && !bulat(v)) return; ubah((x) => { x.atur[q] = bulat(v); }); $('sisih').textContent = rp(H.sisihHari(db, kini)); }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'pilihTgl' && tglSah(e.target.value)) { S.tgl = e.target.value; S.kid = null; S.mode = 'daftar'; gambar(); } });
  /* Enter pindah ke kolom berikutnya. */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !$('isi').contains(e.target) || e.target.tagName !== 'INPUT') return;
    if (S.layar === 'Catat' && S.mode === 'tanya') { e.preventDefault(); return lanjut(); }
    const semua = [...$('isi').querySelectorAll('input')], n = semua[semua.indexOf(e.target) + 1];
    e.preventDefault(); if (n) n.focus(); else e.target.blur();
  });

  /* Ganti hari saat aplikasi dibiarkan terbuka, dan ikuti perubahan dari tab lain. */
  document.addEventListener('visibilitychange', () => { const t = H.teksTgl(new Date()); if (!document.hidden && t !== kini) { if (S.tgl === kini) { S.tgl = t; S.kid = null; } kini = t; gambar(); } });
  window.addEventListener('storage', (e) => { if (e.key === KUNCI) { db = baca(); gambar(); } });

  gambar(true);
  if (!bisaSimpan) toast('Browser ini tidak mengizinkan penyimpanan. Catatan akan hilang saat ditutup.', true);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const pernah = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!pernah) return; const sibuk = $('dialog').open || $('isi').contains(document.activeElement) || !db.kandang.length && S.langkah; if (sibuk) toast('Versi baru sudah siap. Tutup lalu buka lagi aplikasinya.'); else location.reload(); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
