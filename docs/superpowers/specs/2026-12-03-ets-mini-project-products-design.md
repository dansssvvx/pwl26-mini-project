# ETS Mini Project REST API: Products & Orders

Tanggal: 2026-12-03
Pemilik: Ahmad Ramadhani R (F1D02310102)
Matkul: Pemrograman Web Lanjut, Teknik Informatika Universitas Mataram

## Intent

Memenuhi ETS: REST API CRUD Express.js + MySQL lewat Prisma dengan struktur
berlapis, dua tabel berelasi, paginasi + filter, satu operasi lintas tabel di
dalam `$transaction`, tiga middleware, migrasi dan seed, plus bahan presentasi
15 menit. Digit terakhir NIM `2`, jadi fungsi live coding yang direkam adalah
`PUT /products/:id` termasuk alur 404 dan 409.

## Goals

- Semua ketentuan penilaian terpenuhi dan mudah ditunjukkan satu per satu.
- Kode cukup sederhana untuk dijelaskan ulang di depan kamera.
- Identitas (nama + NIM) muncul di data uji dan di screenshot.
- Bisa dijalankan orang lain dengan tiga perintah: migrate, seed, dev.

## Non-goals

- Autentikasi, otorisasi, upload file, deploy.
- Test suite lengkap. Hanya ada pemeriksaan logika service tanpa DB.

## Constraints

- MySQL (XAMPP/Laragon), Prisma sebagai satu-satunya akses DB.
- Express 4, Joi, dotenv. Tanpa TypeScript.
- `.env` tidak di-commit, `.env.example` disertakan.
- Repo GitHub bernama `pwl26-mini-project`, public.

## Approaches

1. **Products + Orders** (dipilih). `POST /orders` membuat baris order sekaligus
   mengurangi `stock` produk di dalam satu transaksi. `PUT /products/:id`
   memicu 409 lewat `name` unik. Trade-off: transaksinya sederhana, tapi justru
   itu yang membuatnya bisa dijelaskan tuntas dalam 15 menit.
2. Books + Loans. Sama enaknya, tapi tabel `loans` butuh tanggal jatuh tempo
   yang menambah kolom tanpa menambah nilai penilaian.
3. Students + Courses. Relasi many-to-many menarik, tetapi tidak ada angka yang
   wajar dikurangi, sehingga syarat transaksi jadi dipaksakan.

## Data model

`products`

| kolom | tipe | catatan |
| --- | --- | --- |
| id | Int, autoincrement | PK |
| name | String, unik | pemicu 409 |
| category | String | dipakai filter |
| price | Int | harga satuan, rupiah |
| stock | Int | dikurangi di transaksi |
| description | String? | opsional |
| created_at | DateTime, default now | kolom tanggal |

`orders`

| kolom | tipe | catatan |
| --- | --- | --- |
| id | Int, autoincrement | PK |
| product_id | Int, FK ke products.id | relasi satu-ke-banyak |
| customer_name | String | diisi "Ahmad Ramadhani R" |
| customer_nim | String | diisi "F1D02310102" |
| quantity | Int | > 0 |
| total_price | Int | price x quantity, dihitung server |
| order_date | DateTime, default now | kolom tanggal |
| status | String, default "pending" | pending / paid / cancelled |

## API

| Method | Path | Sukses | Gagal yang wajib terlihat |
| --- | --- | --- | --- |
| GET | /api/products?halaman=1&ukuran=5&kategori=... | 200 | 422 kalau `ukuran` bukan angka |
| GET | /api/products/:id | 200 | 404 |
| POST | /api/products | 201 | 422, 409 (nama sudah ada) |
| PUT | /api/products/:id | 200 | 404, 409, 422 |
| DELETE | /api/products/:id | 204 | 404, 409 (masih punya order) |
| GET | /api/orders | 200 | 422 |
| GET | /api/orders/:id | 200, include product | 404 |
| POST | /api/orders | 201 | 404 (produk), 409 (stok kurang), 422 |

Format sukses:

```json
{ "status": "success", "message": "...", "data": {}, "meta": {} }
```

Format gagal (selalu bentuk ini, termasuk 500):

```json
{ "status": "error", "message": "...", "errors": [{ "field": "name", "message": "..." }] }
```

`meta` hanya ada di endpoint daftar: `{ halaman, ukuran, total, totalHalaman }`.

## Transaksi `POST /api/orders`

1. Buka `prisma.$transaction(async (tx) => ...)`.
2. `tx.product.findUnique`; kalau tidak ada, lempar 404.
3. Kalau `product.stock < quantity`, lempar 409. Pemeriksaan stok ada di dalam
   transaksi supaya angka yang dibaca dan diubah adalah angka yang sama.
4. `tx.order.create` dengan `total_price = product.price * quantity`.
5. `tx.product.update` dengan `stock: { decrement: quantity }`.
6. Kalau ada `throw` di langkah mana pun, Prisma membatalkan seluruh transaksi,
   sehingga tidak ada order tanpa pengurangan stok.

## Middleware

- `logger`: method, url, status, durasi ms, waktu. Dipasang sebelum route.
- `validate(schema, source)`: Joi, `abortEarly: false`, hasil 422 dengan daftar
  field yang salah. Dipakai untuk body dan query.
- `errorHandler`: dipasang paling akhir. Menerjemahkan `AppError`, error Joi,
  dan kode Prisma (`P2002` jadi 409, `P2025` jadi 404, `P2003` jadi 409);
  sisanya 500 dengan pesan umum tanpa stack.
- `notFound`: route tak dikenal jadi 404 lewat `errorHandler`.

## Struktur folder

```
prisma/{schema.prisma,migrations/,seed.js}
src/app.js, src/server.js
src/routes/, src/controllers/, src/services/, src/data/
src/middleware/, src/validators/, src/utils/
requests.http, README.md, .env.example, screenshot/, docs/
```

## Seed

Idempoten dengan `upsert` berdasarkan `name` produk dan `id` order tetap.
Isi: 5 produk lintas kategori, 3 order dengan `customer_name`
"Ahmad Ramadhani R" dan `customer_nim` "F1D02310102". Seed tidak mengubah
`stock`, dan itu ditulis di README supaya tidak jadi pertanyaan saat presentasi.

## Verifikasi

- `npx prisma validate`, `npx prisma generate`, `node --check` semua file.
- SQL migrasi dibuat dengan `prisma migrate diff --from-empty --to-schema-datamodel`,
  jadi folder `prisma/migrations` sudah ada sebelum dijalankan di MySQL.
- Pemeriksaan logika service (404, 409, stok berkurang, rollback) memakai
  Prisma tiruan di luar repo, karena MySQL tidak terpasang di mesin penyusun.
- Uji HTTP sungguhan dan screenshot dilakukan pemilik di mesinnya sendiri.

## Yang diserahkan ke pemilik

- Migrate, seed, jalankan server, ambil screenshot sesuai daftar di README.
- Rekam video mengikuti `docs/catatan-video.md`.
- Isi link video dan link repo di README sebelum kumpul.
