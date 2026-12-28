# Kopdes Merah Putih — Simulasi Server Side (LKS Web Technologies)

Studi kasus **Koperasi Desa**: anggota belanja di toko koperasi, menabung (simpanan pokok/wajib/sukarela),
dan mengajukan pinjaman. Admin mengelola lewat **Admin Dashboard (Blade, session)**, anggota memakai
**Customer Platform (React, token Sanctum)**. Seluruh 8 poin kisi-kisi REST API + 3 poin Frontend ada di sini.

```
kopdes/
├── backend/    <- "overlay" Laravel 11 (file yang ditimpa/ditambah ke project Laravel baru)
├── frontend/   <- React + Vite (Customer Platform)
├── setup.sh    <- setup otomatis (Linux/macOS)
└── README.md
```

> **Catatan jujur:** zip ini dibuat di lingkungan tanpa PHP/Composer, jadi kode backend **belum dijalankan**
> (hanya dicek keseimbangan sintaks). Frontend sudah lolos parse JSX. Jika ada error saat `migrate`/request,
> kirim pesan errornya ke chat dan kita perbaiki bersama — itu juga latihan debugging yang bagus.

---

## 1. Cara menjalankan

### Backend (Laravel 11)
```bash
composer create-project laravel/laravel:^11.0 api
cd api
php artisan install:api            # memasang Sanctum + routes/api.php (jawab "yes" jika ditanya migrate)
# salin isi folder backend/ ke dalam folder api/ (timpa jika ditanya)
php artisan migrate:fresh --seed
php artisan serve                  # http://localhost:8000
```
Database default SQLite. Untuk MySQL (XAMPP) ubah `.env`:
```
DB_CONNECTION=mysql
DB_DATABASE=kopdes        # buat dulu di phpMyAdmin
DB_USERNAME=root
DB_PASSWORD=
```
`APP_TIMEZONE` biarkan `UTC` (sengaja, lihat poin Timezone).

### Frontend (React)
```bash
cd frontend
cp .env.example .env               # VITE_API_URL=http://localhost:8000/api
npm install
npm run dev                        # http://localhost:5173
```

### Akun seed (password semua: `password`)
| Email | Role | Keterangan |
|---|---|---|
| admin@kopdes.test | admin | login Dashboard `http://localhost:8000/admin` |
| budi@kopdes.test | user | anggota 8 bulan, simpanan Rp 1,2 jt, layak pinjam |
| siti@kopdes.test | user | anggota baru (10 hari) → **tidak layak pinjam** |
| dewi@kopdes.test | user | punya 1 pinjaman `pending` (untuk di-approve admin) |

---

## 2. Peta kisi-kisi → lokasi kode

| # | Kisi-kisi | Di mana | Intinya |
|---|---|---|---|
| 1 | Table Relation & Pivot (many-to-many) | `Models/Product.php`, `Order.php`, migration `create_kopdes_tables` | `category_product` (pivot polos) dan `order_items` (pivot + `qty`,`price`); `sync()`, `attach()`, `withPivot()` |
| 2 | Query Aggregation & Filtering | `ProductController@index`, `OrderController@index`, `SavingController@index`, `Services/ReportService.php` | `when()`, `whereHas`, subquery `sold_qty`, `groupBy`+`SUM`, `join` lewat pivot, whitelist sort |
| 3 | Dual-Auth Separation | `routes/web.php` + `Web/AdminAuthController` (session) vs `routes/api.php` + `Api/AuthController` (token) | Admin Dashboard: guard `web`, cookie, CSRF, hanya role admin bisa login. API: `auth:sanctum`, Bearer token, `statefulApi()` tidak diaktifkan |
| 4 | RBAC | `Middleware/RoleMiddleware.php`, alias di `bootstrap/app.php`, grup di `routes/api.php` | `role:user` (belanja/simpanan/pinjam), `role:admin` (CRUD produk, status, laporan). 401 vs 403 |
| 5 | Transaction & Locking | `OrderController@store/transition`, `SavingController`, `LoanController` | `DB::transaction` + `lockForUpdate()` pada produk/user/order/loan, urut id agar tak deadlock |
| 6 | Custom Reference Code | `Support/ReferenceCode.php` | `ORD-20261125-0001`, `SIM-...`, `PJM-...`; counter per hari dikunci di tabel `reference_counters` |
| 7 | State & Eligibility Guard | `Order::TRANSITIONS`, `Loan::TRANSITIONS`, `LoanController@store` | State machine + syarat pinjaman berlapis (lihat tabel status code) |
| 8 | Timezone & Formatting | `Support/Fmt.php`, `Http/Resources/*`, `config/kopdes.php` | DB = UTC; response = `{iso, local, human}` Asia/Jakarta; filter tanggal user dikonversi Jakarta→UTC; uang `"68000.00"` |
| F1 | Consuming API & Auth State | `frontend/src/api.js`, `context/AuthContext.jsx`, `App.jsx` | interceptor Bearer, `/me` saat load, route guard, auto-logout saat 401 |
| F2 | UI Data Formatting | `frontend/src/utils/format.js` | `Intl.NumberFormat` rupiah, `Intl.DateTimeFormat` Asia/Jakarta, badge status |
| F3 | Template Integration | `components/Layout.jsx`, `styles/kopdes.css`, `components/*` | template dipecah jadi komponen, menu dinamis login/logout, state loading/kosong/error |

---

## 3. Endpoint REST API (`/api`)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/register`, `/login` | publik | mengembalikan `token` + `user` |
| GET | `/products` | publik | filter: `search, category, min_price, max_price, in_stock, sort_by(name,price,stock,created_at,sold_qty), sort_dir, page, per_page` |
| GET | `/categories` | publik | + `products_count` |
| POST | `/logout`, GET `/me` | token | |
| GET | `/orders`, `/orders/{id}` | token | admin: semua; user: miliknya. Ada `summary` per status. Filter `status, search, from, to` |
| POST | `/orders` | **user** | checkout `{items:[{product_id,qty}]}` → 201 / 409 stok kurang |
| POST | `/orders/{id}/cancel` | **user** | hanya order sendiri & `pending` |
| GET | `/savings` | **user** | saldo, `by_type`, riwayat (filter `type, from, to`) |
| POST | `/savings/deposit` | **user** | `{type: pokok|wajib|sukarela, amount}` |
| POST | `/savings/withdraw` | **user** | hanya sukarela |
| GET | `/loans`, `/loans/{id}` | token | admin: semua; user: miliknya |
| POST | `/loans` | **user** | `{amount, tenor_months, purpose}` + eligibility guard |
| POST | `/loans/{id}/pay` | **user** | `disbursed → paid` |
| POST/PUT/DELETE | `/admin/products[/{id}]` | **admin** | `category_ids[]` disinkronkan ke pivot |
| PATCH | `/admin/orders/{id}/status` | **admin** | `paid | completed | cancelled` |
| PATCH | `/admin/loans/{id}/status` | **admin** | `approved | rejected(+note) | disbursed` |
| GET | `/admin/reports/summary`, `/admin/members` | **admin** | agregasi |

### Pegangan status code
| Kode | Dipakai untuk |
|---|---|
| 200 / 201 | sukses / sukses membuat data |
| 401 | belum login / token salah |
| 403 | sudah login tapi tidak berhak (role salah, order orang lain, **belum memenuhi syarat anggota**) |
| 409 | konflik state: stok kurang, transisi status tidak valid, pinjaman aktif, simpanan pokok dobel, saldo kurang |
| 422 | validasi gagal (termasuk plafon pinjaman > 3× simpanan, error per field) |

### Alur status
```
Order : pending → paid → completed        (pending/paid → cancelled, stok dikembalikan)
Loan  : pending → approved → disbursed → paid      (pending → rejected)
```

### Syarat pinjaman (eligibility guard, urut pengecekan)
1. Anggota ≥ 90 hari → jika tidak **403**
2. Simpanan pokok sudah dibayar → jika tidak **403**
3. Tidak ada pinjaman `pending/approved/disbursed` → jika ada **409**
4. Nominal ≤ 3 × total simpanan → jika lebih **422**
5. Tenor 3–24 bulan, nominal ≥ Rp 100.000 → **422**

---

## 4. Skenario uji manual (curl) — buktikan tiap kisi-kisi

```bash
API=http://localhost:8000/api
H='-H Accept:application/json -H Content-Type:application/json'

# login -> ambil token
TOKEN=$(curl -s $H -X POST $API/login -d '{"email":"budi@kopdes.test","password":"password"}' | python3 -c "import sys,json;print(json.load(sys.stdin)['token'])")

# 2. filtering + agregasi (produk terlaris kategori sembako)
curl -s "$API/products?category=sembako&sort_by=sold_qty&sort_dir=desc"

# 5. + 7. stok gas elpiji hanya 5 -> 409
curl -s $H -H "Authorization: Bearer $TOKEN" -X POST $API/orders -d '{"items":[{"product_id":10,"qty":6}]}'

# 6. checkout sukses -> perhatikan format code ORD-YYYYMMDD-000N
curl -s $H -H "Authorization: Bearer $TOKEN" -X POST $API/orders -d '{"items":[{"product_id":1,"qty":2},{"product_id":2,"qty":1}]}'

# 4. RBAC: anggota membuka endpoint admin -> 403 ; tanpa token -> 401
curl -s $H -H "Authorization: Bearer $TOKEN" $API/admin/reports/summary
curl -s $H $API/admin/reports/summary

# 7. eligibility: plafon Budi = 3 x 1.200.000 = 3.600.000
curl -s $H -H "Authorization: Bearer $TOKEN" -X POST $API/loans -d '{"amount":5000000,"tenor_months":6}'   # 422
curl -s $H -H "Authorization: Bearer $TOKEN" -X POST $API/loans -d '{"amount":3000000,"tenor_months":6}'   # 201
curl -s $H -H "Authorization: Bearer $TOKEN" -X POST $API/loans -d '{"amount":1000000,"tenor_months":6}'   # 409 (masih ada pinjaman aktif)

# 5. tarik simpanan: sukarela Budi Rp 500.000 (tapi sekarang ada pinjaman aktif -> 409)
curl -s $H -H "Authorization: Bearer $TOKEN" -X POST $API/savings/withdraw -d '{"amount":200000}'

# 8. filter tanggal memakai zona Jakarta
curl -s $H -H "Authorization: Bearer $TOKEN" "$API/orders?from=2026-11-25&to=2026-11-25"
```

**Uji dual-auth:** buka `http://localhost:8000/admin/login`, masuk `admin@kopdes.test`. Coba login
`budi@kopdes.test` di halaman yang sama → ditolak (bukan admin). Lalu pakai token admin dari `POST /api/login`
untuk `PATCH /api/admin/loans/{id}/status` → berhasil; kirim dua kali → **409**.

**Uji race condition (locking):** jalankan dua `curl` checkout stok terakhir hampir bersamaan di MySQL —
hanya satu yang 201, satunya 409. (SQLite mengabaikan `lockForUpdate`, jadi uji ini hanya bermakna di MySQL.)

---

## 5. Integrasi template HTML dari soal (poin Frontend 3)

1. Salin `css/`, `img/`, `js/` template ke `frontend/public/` (atau gabungkan CSS ke `src/styles/`).
2. Pecah HTML menjadi komponen: `Navbar`, `Footer`, `Card`, `Layout` (contoh: `components/Layout.jsx`).
3. `class` → `className`, `for` → `htmlFor`, tutup semua tag (`<img />`, `<input />`), atribut inline `style="..."` → `style={{...}}`.
4. Ganti data statis dengan `.map()` dari API, dan tampilkan state **loading / kosong / error**.
5. Menu dinamis: tampilkan Masuk/Daftar bila `!user`, tampilkan nama + Keluar bila `user`.

## 6. Ide latihan lanjutan
- Tambah endpoint `PUT /api/me` (ubah profil) + form di React.
- Buat `GET /api/admin/reports/sales?from=&to=` dengan `groupBy` per hari (konversi timezone di SQL).
- Tambah `Policy` untuk `Order`/`Loan` menggantikan cek `user_id` manual.
- Tulis Feature Test (`php artisan make:test`) untuk skenario 409/403/422 di atas.
