// =====================================================
//  ARENA LEGENDS - MOBA 5v5 sederhana (Canvas)
//  Urutan: 1 Konfigurasi, 2 Data, 3 Membuat unit,
//          4 Pertempuran, 5 AI, 6 Update, 7 Gambar,
//          8 Input, 9 Loop
// =====================================================

// ---------- 1. KONFIGURASI ----------
const UKURAN_PETA = 2400;
const WARNA = ['#4aa8ff', '#ff5a6a'];   // tim 0 = biru (kamu), tim 1 = merah
const BASE = [{ x: 260, y: 2140 }, { x: 2140, y: 260 }];

// Tiga jalur dari base biru ke base merah
const LANES = [
  [[260, 2140], [230, 1200], [230, 230], [1200, 230], [2140, 260]],       // atas
  [[260, 2140], [1200, 1200], [2140, 260]],                                // tengah
  [[260, 2140], [1200, 2170], [2170, 2170], [2170, 1200], [2140, 260]],   // bawah
];

// Statistik tiap jenis unit (range > 120 = serangan jarak jauh)
const STAT = {
  hero:   { hp: 900,  r: 18, range: 230, dmg: 55,  speed: 185, cd: 0.85 },
  minion: { hp: 230,  r: 11, range: 80,  dmg: 16,  speed: 85,  cd: 1.1 },
  archer: { hp: 170,  r: 10, range: 200, dmg: 20,  speed: 85,  cd: 1.3 },
  tower:  { hp: 1800, r: 26, range: 290, dmg: 85,  speed: 0,   cd: 1.3 },
  base:   { hp: 3600, r: 52, range: 320, dmg: 110, speed: 0,   cd: 1.4 },
};
const XP_DARI = { hero: 120, minion: 25, archer: 30, tower: 150, base: 0 };
const DURASI_GELOMBANG = 22;   // detik antar gelombang minion

// ---------- 2. DATA GAME ----------
const kanvas = document.getElementById('game');
const ctx = kanvas.getContext('2d');
const hud = document.getElementById('hud');
const layar = document.getElementById('layar');

let lebar, tinggi, skala, dpr;
let units, peluru, efek, antrian;
let waktu, waktuGelombang, kill, pemenang, pemain;
let berjalan = false;
let waktuTerakhir = 0;

const tombol = {};                 // tombol keyboard yang sedang ditekan
const joystick = { x: 0, y: 0 };   // -1 .. 1

// Fungsi bantu kecil
const jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const acak = (min, max) => min + Math.random() * (max - min);
const dalamPeta = (v) => Math.max(20, Math.min(UKURAN_PETA - 20, v));
const isStruktur = (u) => u.jenis === 'tower' || u.jenis === 'base';
const jalurTim = (lane, tim) => (tim === 1 ? [...lane].reverse() : lane);

function ubahUkuran() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  lebar = innerWidth;
  tinggi = innerHeight;
  kanvas.width = lebar * dpr;
  kanvas.height = tinggi * dpr;
  skala = Math.max(0.5, Math.min(lebar, tinggi) / 700);
}

// Titik pada jalur: t = 0 (awal) sampai 1 (akhir)
function titikDiJalur(jalur, t) {
  const panjang = [];
  let total = 0;
  for (let i = 1; i < jalur.length; i++) {
    const p = Math.hypot(jalur[i][0] - jalur[i - 1][0], jalur[i][1] - jalur[i - 1][1]);
    panjang.push(p);
    total += p;
  }
  let sisa = t * total;
  for (let i = 0; i < panjang.length; i++) {
    if (sisa <= panjang[i]) {
      const k = sisa / panjang[i];
      return {
        x: jalur[i][0] + (jalur[i + 1][0] - jalur[i][0]) * k,
        y: jalur[i][1] + (jalur[i + 1][1] - jalur[i][1]) * k,
      };
    }
    sisa -= panjang[i];
  }
  const akhir = jalur[jalur.length - 1];
  return { x: akhir[0], y: akhir[1] };
}

// ---------- 3. MEMBUAT UNIT ----------
function buatUnit(tim, jenis, x, y, tambahan = {}) {
  const s = STAT[jenis];
  const u = {
    tim, jenis, x, y,
    hp: s.hp, maxHp: s.hp, r: s.r,
    range: s.range, dmg: s.dmg, speed: s.speed, cd: s.cd,
    timer: 0,        // cooldown serangan
    lv: 1, xp: 0,
    mati: false,
    hadap: 0,        // arah hadap (radian)
    ...tambahan,
  };
  units.push(u);
  return u;
}

function pasangMenara(tim, lane, t) {
  const p = titikDiJalur(lane, t);
  buatUnit(tim, 'tower', p.x, p.y);
}

function buatHero(tim, nomorLane) {
  const b = BASE[tim];
  return buatUnit(tim, 'hero', b.x + acak(-60, 60), b.y + acak(-60, 60), {
    jalur: jalurTim(LANES[nomorLane], tim),
    idx: 1,              // titik jalur yang sedang dituju
    skill: [0, 0, 0],    // sisa cooldown tiap skill
    boost: 0,            // sisa waktu speed boost
    respawn: 0,
    mundur: false,
  });
}

function mulaiGame() {
  units = []; peluru = []; efek = []; antrian = [];
  waktu = 0; waktuGelombang = 0; kill = [0, 0]; pemenang = 0;

  buatUnit(0, 'base', BASE[0].x, BASE[0].y);
  buatUnit(1, 'base', BASE[1].x, BASE[1].y);

  for (const lane of LANES) {
    [0.22, 0.36].forEach((t) => pasangMenara(0, lane, t));
    [0.64, 0.78].forEach((t) => pasangMenara(1, lane, t));
  }

  // Kamu di jalur tengah. Sisanya tersebar di tiga jalur.
  pemain = buatHero(0, 1);
  pemain.pemain = true;
  [0, 2, 0, 2].forEach((n) => buatHero(0, n));
  [0, 1, 2, 0, 2].forEach((n) => buatHero(1, n));
}

// Tiap gelombang: 2 minion + 1 archer per jalur per tim
function spawnGelombang() {
  for (const lane of LANES) {
    for (const tim of [0, 1]) {
      const jalur = jalurTim(lane, tim);
      for (let i = 0; i < 3; i++) {
        antrian.push({
          waktu: waktu + i * 0.8,
          jalankan: () => buatUnit(
            tim, i === 2 ? 'archer' : 'minion',
            jalur[0][0] + acak(-15, 15), jalur[0][1] + acak(-15, 15),
            { jalur, idx: 1 }
          ),
        });
      }
    }
  }
}

// ---------- 4. PERTEMPURAN ----------
function dmgUnit(u) {
  return u.jenis === 'hero' ? u.dmg * (1 + 0.12 * (u.lv - 1)) : u.dmg;
}

// Cari musuh terdekat dalam jangkauan. Menara/base lebih suka menyerang minion.
function cariTarget(u, jangkauan) {
  let terbaik = null;
  let skorTerbaik = Infinity;
  for (const o of units) {
    if (o.mati || o.tim === u.tim) continue;
    const d = jarak(u, o);
    if (d - o.r > jangkauan) continue;
    const skor = d + (isStruktur(u) && o.jenis === 'hero' ? 800 : 0);
    if (skor < skorTerbaik) { skorTerbaik = skor; terbaik = o; }
  }
  return terbaik;
}

function serang(u, target) {
  if (u.timer > 0) return;
  u.timer = u.cd;
  const dmg = dmgUnit(u);
  if (u.range > 120) {
    peluru.push({
      x: u.x, y: u.y, target, dmg, asal: u,
      kecepatan: isStruktur(u) ? 600 : 430,
      warna: WARNA[u.tim],
    });
  } else {
    kenaDamage(target, dmg, u);
  }
}

function kenaDamage(target, dmg, penyerang) {
  if (target.mati || pemenang) return;
  target.hp -= dmg;
  if (target.hp <= 0) matiUnit(target, penyerang);
}

function matiUnit(u, pembunuh) {
  u.mati = true;
  tambahEfek(u.x, u.y, u.r * 2.5, 0.4, '#fff');
  if (pembunuh && pembunuh.jenis === 'hero') tambahXp(pembunuh, XP_DARI[u.jenis]);
  if (u.jenis === 'hero') {
    u.respawn = 5 + u.lv * 1.5;
    kill[1 - u.tim]++;
  }
  if (u.jenis === 'base') pemenang = u.tim === 1 ? 1 : -1;   // 1 = kamu menang
}

function tambahXp(hero, jumlah) {
  hero.xp += jumlah;
  while (hero.xp >= hero.lv * 100) {
    hero.xp -= hero.lv * 100;
    hero.lv++;
    hero.maxHp = Math.round(hero.maxHp * 1.1);
    hero.hp = Math.min(hero.maxHp, hero.hp + hero.maxHp * 0.15);
    tambahEfek(hero.x, hero.y, 60, 0.6, '#ffe27a');
  }
}

function tambahEfek(x, y, radius, durasi, warna) {
  efek.push({ x, y, radius, durasi, sisa: durasi, warna });
}

// Damage area di sekitar titik
function ledakan(u, radius, dmg, warna) {
  tambahEfek(u.x, u.y, radius, 0.35, warna);
  for (const o of units) {
    if (!o.mati && o.tim !== u.tim && jarak(o, u) <= radius + o.r) kenaDamage(o, dmg, u);
  }
}

function dash(h) {
  const a = arahInput();
  const sudut = h.pemain && Math.hypot(a.x, a.y) > 0.1 ? Math.atan2(a.y, a.x) : h.hadap;
  tambahEfek(h.x, h.y, 30, 0.3, '#cfe');
  h.x = dalamPeta(h.x + Math.cos(sudut) * 230);
  h.y = dalamPeta(h.y + Math.sin(sudut) * 230);
  h.boost = 2;
}

// Daftar skill: nama, cooldown (detik), dan efeknya
const SKILL = [
  { nama: 'Nova', cd: 4,  pakai: (h) => ledakan(h, 170, 110 + 25 * h.lv, '#99ddff') },
  { nama: 'Dash', cd: 6,  pakai: dash },
  { nama: 'ULT',  cd: 22, pakai: (h) => {
      ledakan(h, 320, 260 + 60 * h.lv, '#ffdd66');
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.15);
  } },
];

function pakaiSkill(h, no) {
  if (!h || h.mati || h.skill[no] > 0 || pemenang) return;
  h.skill[no] = SKILL[no].cd;
  SKILL[no].pakai(h);
}

// ---------- 5. GERAK & AI ----------
function gerakKe(u, x, y, dt) {
  const dx = x - u.x, dy = y - u.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const langkah = Math.min(d, u.speed * (u.boost > 0 ? 1.4 : 1) * dt);
  u.x = dalamPeta(u.x + (dx / d) * langkah);
  u.y = dalamPeta(u.y + (dy / d) * langkah);
  u.hadap = Math.atan2(dy, dx);
}

function ikutiJalur(u, dt) {
  const titik = u.jalur[u.idx];
  if (!titik) return;
  const tujuan = { x: titik[0], y: titik[1] };
  if (jarak(u, tujuan) < 50 && u.idx < u.jalur.length - 1) u.idx++;
  gerakKe(u, tujuan.x, tujuan.y, dt);
}

// Menara musuh yang mengancam, jika tidak ada minion sekutu di dekatnya
function menaraBahaya(h) {
  const menara = units.find((o) =>
    !o.mati && o.tim !== h.tim && isStruktur(o) && jarak(o, h) < o.range + 40);
  if (!menara) return null;
  const adaPelindung = units.some((o) =>
    !o.mati && o.tim === h.tim && (o.jenis === 'minion' || o.jenis === 'archer') &&
    jarak(o, menara) < o.range + 20);
  return adaPelindung ? null : menara;
}

function aiHero(h, dt) {
  const rumah = BASE[h.tim];

  // 1. Darah tipis: mundur ke base sampai pulih
  if (h.hp < h.maxHp * 0.3) h.mundur = true;
  if (h.mundur) {
    if (h.hp > h.maxHp * 0.8) h.mundur = false;
    else { gerakKe(h, rumah.x, rumah.y, dt); return; }
  }

  // 2. Tidak ada musuh: jalan di jalur
  const target = cariTarget(h, 420);
  if (!target) { ikutiJalur(h, dt); return; }

  // 3. Jangan nekat masuk menara musuh
  const menara = menaraBahaya(h);
  if (menara) { gerakKe(h, h.x * 2 - menara.x, h.y * 2 - menara.y, dt); return; }

  // 4. Kejar dan serang
  const d = jarak(h, target);
  if (d > h.range * 0.85) gerakKe(h, target.x, target.y, dt);
  if (d <= h.range + target.r) serang(h, target);

  // 5. Pakai skill
  const musuhHero = target.jenis === 'hero';
  if (d < 170) pakaiSkill(h, 0);
  if (musuhHero && d < 280 && target.hp < 400 + h.lv * 60) pakaiSkill(h, 2);
  if (musuhHero && d > 200 && d < 400 && h.hp > h.maxHp * 0.6) pakaiSkill(h, 1);
}

// ---------- 6. UPDATE ----------
function arahInput() {
  let x = (tombol.d || tombol.arrowright ? 1 : 0) - (tombol.a || tombol.arrowleft ? 1 : 0) + joystick.x;
  let y = (tombol.s || tombol.arrowdown ? 1 : 0) - (tombol.w || tombol.arrowup ? 1 : 0) + joystick.y;
  const panjang = Math.hypot(x, y);
  if (panjang > 1) { x /= panjang; y /= panjang; }
  return { x, y };
}

function gerakPemain(h, dt) {
  const a = arahInput();
  if (Math.hypot(a.x, a.y) > 0.05) {
    const speed = h.speed * (h.boost > 0 ? 1.4 : 1);
    h.x = dalamPeta(h.x + a.x * speed * dt);
    h.y = dalamPeta(h.y + a.y * speed * dt);
    h.hadap = Math.atan2(a.y, a.x);
  }
  const target = cariTarget(h, h.range);   // serangan dasar otomatis
  if (target) serang(h, target);
}

function updateHero(h, dt) {
  if (h.mati) {
    h.respawn -= dt;
    if (h.respawn <= 0) {
      const b = BASE[h.tim];
      Object.assign(h, { mati: false, hp: h.maxHp, idx: 1, mundur: false,
                         x: b.x + acak(-50, 50), y: b.y + acak(-50, 50) });
    }
    return;
  }
  for (let i = 0; i < 3; i++) h.skill[i] = Math.max(0, h.skill[i] - dt);
  h.boost = Math.max(0, h.boost - dt);

  // Regenerasi: cepat di base, pelan di luar
  const dekatBase = jarak(h, BASE[h.tim]) < 200;
  h.hp = Math.min(h.maxHp, h.hp + h.maxHp * (dekatBase ? 0.08 : 0.004) * dt);

  if (h.pemain) gerakPemain(h, dt);
  else aiHero(h, dt);
}

// Minion, archer, menara, dan base
function updateUnitBiasa(u, dt) {
  const jangkauanCari = isStruktur(u) ? u.range : 260;
  const target = cariTarget(u, jangkauanCari);
  if (target) {
    if (jarak(u, target) <= u.range + target.r) serang(u, target);
    else if (u.speed) gerakKe(u, target.x, target.y, dt);
  } else if (u.jalur) {
    ikutiJalur(u, dt);
  }
}

function updatePeluru(dt) {
  peluru = peluru.filter((p) => {
    if (p.target.mati) return false;
    const d = jarak(p, p.target);
    const langkah = p.kecepatan * dt;
    if (d <= langkah + p.target.r * 0.5) {
      kenaDamage(p.target, p.dmg, p.asal);
      return false;
    }
    p.x += ((p.target.x - p.x) / d) * langkah;
    p.y += ((p.target.y - p.y) / d) * langkah;
    return true;
  });
}

function update(dt) {
  waktu += dt;

  if (waktu > waktuGelombang) {
    waktuGelombang = waktu + DURASI_GELOMBANG;
    spawnGelombang();
  }
  for (let i = antrian.length - 1; i >= 0; i--) {
    if (antrian[i].waktu <= waktu) { antrian[i].jalankan(); antrian.splice(i, 1); }
  }

  for (const u of units.slice()) {
    if (u.mati && u.jenis !== 'hero') continue;
    u.timer -= dt;
    if (u.jenis === 'hero') updateHero(u, dt);
    else updateUnitBiasa(u, dt);
  }

  updatePeluru(dt);
  efek = efek.filter((e) => (e.sisa -= dt) > 0);
  units = units.filter((u) => !u.mati || u.jenis === 'hero');   // hero tetap untuk respawn
}

// ---------- 7. GAMBAR ----------
function gambarPeta() {
  ctx.fillStyle = '#1b3a26';
  ctx.fillRect(0, 0, UKURAN_PETA, UKURAN_PETA);

  // Jalur: garis tebal gelap lalu garis lebih terang di atasnya
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [tebal, warna] of [[130, '#6b5f40'], [100, '#8a7b55']]) {
    ctx.strokeStyle = warna;
    ctx.lineWidth = tebal;
    for (const lane of LANES) {
      ctx.beginPath();
      lane.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke();
    }
  }

  // Area base
  BASE.forEach((b, tim) => {
    ctx.fillStyle = WARNA[tim] + '30';
    ctx.beginPath(); ctx.arc(b.x, b.y, 200, 0, 7); ctx.fill();
  });

  ctx.strokeStyle = '#ffffff30';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, UKURAN_PETA, UKURAN_PETA);
}

function gambarBarDarah(x, y, lebarBar, persen, warna) {
  ctx.fillStyle = '#000a';
  ctx.fillRect(x - lebarBar / 2 - 1, y - 1, lebarBar + 2, 6);
  ctx.fillStyle = warna;
  ctx.fillRect(x - lebarBar / 2, y, lebarBar * Math.max(0, persen), 4);
}

function gambarUnit(u) {
  ctx.fillStyle = WARNA[u.tim];
  ctx.strokeStyle = u.pemain ? '#fff' : '#0008';
  ctx.lineWidth = u.pemain ? 4 : 2;

  if (u.pemain) {   // lingkaran jangkauan serangan
    ctx.strokeStyle = '#ffffff22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(u.x, u.y, u.range, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
  }

  if (u.jenis === 'tower') {
    ctx.fillRect(u.x - u.r, u.y - u.r, u.r * 2, u.r * 2);
    ctx.strokeRect(u.x - u.r, u.y - u.r, u.r * 2, u.r * 2);
  } else {
    ctx.beginPath(); ctx.arc(u.x, u.y, u.r, 0, 7); ctx.fill(); ctx.stroke();
  }

  if (u.jenis === 'hero') {   // titik arah hadap + level
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(u.x + Math.cos(u.hadap) * u.r * 0.6, u.y + Math.sin(u.hadap) * u.r * 0.6, 4, 0, 7);
    ctx.fill();
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Lv' + u.lv, u.x, u.y - u.r - 14);
  }
  gambarBarDarah(u.x, u.y - u.r - 9, u.r * 2.4, u.hp / u.maxHp, u.tim ? '#ff6666' : '#66ccff');
}

function gambarMinimap() {
  const ukuran = Math.min(140, lebar * 0.3);
  const x0 = lebar - ukuran - 8, y0 = 44;
  ctx.fillStyle = '#000a';
  ctx.fillRect(x0, y0, ukuran, ukuran);
  ctx.strokeStyle = '#fff4'; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, ukuran, ukuran);

  for (const u of units) {
    if (u.mati) continue;
    const besar = u.jenis === 'hero' || isStruktur(u);
    const s = besar ? 6 : 2;
    ctx.fillStyle = u.pemain ? '#fff' : WARNA[u.tim];
    ctx.fillRect(x0 + (u.x / UKURAN_PETA) * ukuran - s / 2, y0 + (u.y / UKURAN_PETA) * ukuran - s / 2, s, s);
  }
}

function persenBase(tim) {
  const b = units.find((u) => u.jenis === 'base' && u.tim === tim);
  return b ? Math.round((b.hp / b.maxHp) * 100) : 0;
}

function gambarHud() {
  const d = Math.floor(waktu);
  const menit = Math.floor(d / 60), detik = String(d % 60).padStart(2, '0');
  hud.textContent = `Biru ${kill[0]} - ${kill[1]} Merah | ${menit}:${detik} | ` +
                    `Base ${persenBase(0)}% vs ${persenBase(1)}% | Lv ${pemain.lv}`;

  // Tombol skill menampilkan sisa cooldown
  document.querySelectorAll('[data-skill]').forEach((el) => {
    const no = Number(el.dataset.skill);
    const sisa = pemain.skill[no];
    el.disabled = sisa > 0 || pemain.mati;
    el.textContent = sisa > 0 ? Math.ceil(sisa) : SKILL[no].nama;
  });

  if (pemain.mati) {
    ctx.fillStyle = '#000a';
    ctx.fillRect(0, 0, lebar, tinggi);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Respawn ' + Math.ceil(pemain.respawn) + ' detik', lebar / 2, tinggi / 2);
  }
}

function gambar() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, lebar, tinggi);

  // Kamera mengikuti pemain
  ctx.translate(lebar / 2, tinggi / 2);
  ctx.scale(skala, skala);
  ctx.translate(-pemain.x, -pemain.y);

  gambarPeta();
  [...units].sort((a, b) => a.y - b.y).forEach((u) => { if (!u.mati) gambarUnit(u); });

  for (const p of peluru) {
    ctx.fillStyle = p.warna;
    ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill();
  }
  for (const e of efek) {
    const k = e.sisa / e.durasi;
    ctx.globalAlpha = k;
    ctx.strokeStyle = e.warna;
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (1.1 - 0.6 * k), 0, 7); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Tampilan layar (tanpa kamera)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  gambarMinimap();
  gambarHud();
}

// ---------- 8. INPUT ----------
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  tombol[k] = true;
  if (k === 'q' || k === '1') pakaiSkill(pemain, 0);
  if (k === 'e' || k === '2') pakaiSkill(pemain, 1);
  if (k === 'r' || k === '3') pakaiSkill(pemain, 2);
});
addEventListener('keyup', (e) => { tombol[e.key.toLowerCase()] = false; });

document.querySelectorAll('[data-skill]').forEach((el) => {
  el.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    pakaiSkill(pemain, Number(el.dataset.skill));
  });
});

// Joystick: sentuh separuh kiri layar, geser untuk bergerak
const joyEl = document.getElementById('joystick');
const knobEl = document.getElementById('knob');
const JARAK_MAKS = 50;
let joyId = null;
let joyAwal = null;

addEventListener('pointerdown', (e) => {
  if (joyId !== null || e.clientX > lebar * 0.55) return;
  if (e.target.closest('#tombol-skill, #layar')) return;
  joyId = e.pointerId;
  joyAwal = { x: e.clientX, y: e.clientY };
  joyEl.style.display = 'block';
  joyEl.style.left = joyAwal.x + 'px';
  joyEl.style.top = joyAwal.y + 'px';
});

addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyId) return;
  let dx = e.clientX - joyAwal.x, dy = e.clientY - joyAwal.y;
  const d = Math.hypot(dx, dy);
  if (d > JARAK_MAKS) { dx *= JARAK_MAKS / d; dy *= JARAK_MAKS / d; }
  joystick.x = dx / JARAK_MAKS;
  joystick.y = dy / JARAK_MAKS;
  knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
});

function lepasJoystick(e) {
  if (e.pointerId !== joyId) return;
  joyId = null;
  joystick.x = joystick.y = 0;
  joyEl.style.display = 'none';
  knobEl.style.transform = '';
}
addEventListener('pointerup', lepasJoystick);
addEventListener('pointercancel', lepasJoystick);

// ---------- 9. LOOP UTAMA ----------
function tampilkanAkhir() {
  berjalan = false;
  document.getElementById('judul').textContent = pemenang > 0 ? 'MENANG!' : 'KALAH';
  document.getElementById('pesan').textContent =
    pemenang > 0 ? 'Base merah hancur. Kerja bagus!' : 'Base birumu hancur. Coba lagi!';
  document.getElementById('mulai').textContent = 'Main lagi';
  layar.style.display = 'flex';
}

function loop(sekarang) {
  const dt = Math.min(0.05, (sekarang - waktuTerakhir) / 1000 || 0);
  waktuTerakhir = sekarang;
  if (berjalan) {
    if (!pemenang) update(dt);
    gambar();
    if (pemenang) tampilkanAkhir();
  }
  requestAnimationFrame(loop);
}

document.getElementById('mulai').onclick = () => {
  mulaiGame();
  layar.style.display = 'none';
  berjalan = true;
};

addEventListener('resize', ubahUkuran);
ubahUkuran();
mulaiGame();
requestAnimationFrame(loop);
