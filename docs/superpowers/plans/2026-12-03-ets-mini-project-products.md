# ETS Mini Project REST API (Products & Orders): Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** REST API CRUD Express.js + MySQL/Prisma untuk `products` dan `orders`, lengkap dengan paginasi, filter, transaksi, tiga middleware, migrasi, seed, README, dan bahan video.

**Architecture:** Express 4 dengan lapisan routes → controllers → services → data. Controller hanya mengurus HTTP, service memegang aturan bisnis dan satu-satunya pemanggil Prisma, middleware menangani logging, validasi, dan error terpusat.

**Tech Stack:** Node 18+, Express 4, Prisma 6, MySQL, Joi 17, dotenv.

**Spec:** `docs/superpowers/specs/2026-12-03-ets-mini-project-products-design.md`

## Global Constraints

- Bahasa komentar dan pesan API: Indonesia. Nama variabel dan kolom: Inggris, kecuali parameter query `halaman`, `ukuran`, `kategori`.
- Respons sukses selalu `{ status: 'success', message, data }`, daftar menambah `meta`. Respons gagal selalu `{ status: 'error', message, errors }`.
- Kode status: 200, 201, 204, 400, 404, 409, 422, 500.
- `errorHandler` tidak boleh mengirim stack atau pesan Prisma mentah untuk status 500.
- Service menerima parameter kedua `db = prisma` supaya bisa diuji dengan Prisma tiruan.
- Identitas pemilik: `Ahmad Ramadhani R`, NIM `F1D02310102`.
- `.env` tidak di-commit; `.env.example` disertakan.

## Review Focus

- Nama produk duplikat saat `PUT` harus 409, bukan 500: periksa dulu, tangkap `P2002` sebagai jaring kedua.
- `DELETE` produk yang masih punya order harus 409 lewat `P2003`, bukan 500.
- Body JSON rusak harus 400, bukan 500.
- Query string selalu berupa teks: `halaman`, `ukuran`, `kategori` harus dikonversi Joi sebelum dipakai.
- `POST /orders` dengan stok kurang harus 409 dan kedua tabel tidak berubah.

---

### Task 1: Scaffold dan konfigurasi

**Files:**
- Create: `package.json`, `.gitignore`, `.env.example`, `prisma/schema.prisma`

**Interfaces:**
- Produces: `Product` dan `Order` di Prisma Client, `DATABASE_URL`, `PORT`.

- [ ] **Step 1:** `npm init -y`, lalu `npm i express@^4.19.2 joi@^17.13.3 dotenv@^16.4.5 @prisma/client@^6`, lalu `npm i -D prisma@^6`. Set `scripts`: `start` = `node src/server.js`, `dev` = `node --watch src/server.js`, `seed` = `node prisma/seed.js`, `migrate` = `prisma migrate dev`, `studio` = `prisma studio`.
- [ ] **Step 2:** `.gitignore` berisi `node_modules/`, `.env`, `*.log`, `.DS_Store`.
- [ ] **Step 3:** `.env.example` berisi `DATABASE_URL="mysql://root:@localhost:3306/pwl26_mini_project"` dan `PORT=3000`.
- [ ] **Step 4:** Tulis `prisma/schema.prisma` dengan model persis seperti tabel di spec: `Product` (name `@unique @db.VarChar(120)`, `created_at DateTime @default(now())`), `Order` (`product_id Int`, relasi `onDelete: Restrict`, `total_price Int`, `order_date DateTime @default(now())`), keduanya `@@map` ke `products` dan `orders`.
- [ ] **Step 5:** `npx prisma validate` → "The schema at prisma\schema.prisma is valid".
- [ ] **Step 6:** Commit.

### Task 2: Data, error helper, dan middleware

**Files:**
- Create: `src/data/prisma.js`, `src/utils/AppError.js`, `src/utils/asyncHandler.js`, `src/middleware/logger.js`, `src/middleware/validate.js`, `src/middleware/errorHandler.js`, `src/middleware/notFound.js`

**Interfaces:**
- Produces: `prisma` (PrismaClient tunggal), `class AppError(statusCode, message, errors = [])`, `asyncHandler(fn)`, `logger(req,res,next)`, `validate(schema, source = 'body')` yang menaruh hasil query di `req.validatedQuery`, `errorHandler(err,req,res,next)`, `notFound`.

- [ ] **Step 1:** `src/data/prisma.js` mengekspor satu instance `new PrismaClient()`.
- [ ] **Step 2:** `AppError` menyimpan `statusCode`, `message`, `errors`, `name = 'AppError'`.
- [ ] **Step 3:** `asyncHandler` mengembalikan `(req,res,next) => Promise.resolve(fn(req,res,next)).catch(next)`.
- [ ] **Step 4:** `logger` mencatat `method`, `originalUrl`, `statusCode`, dan durasi ms lewat event `finish`.
- [ ] **Step 5:** `validate` memakai `schema.validate(value, { abortEarly: false, stripUnknown: true })`. Gagal → `AppError(422, 'Data yang dikirim tidak valid', [{field, message}])`. `source === 'query'` → simpan ke `req.validatedQuery`; selain itu → `req[source] = value`.
- [ ] **Step 6:** `errorHandler` (4 argumen): `AppError` → statusnya sendiri; `Prisma.PrismaClientKnownRequestError` `P2002`→409, `P2025`→404, `P2003`→409, lain→400; `SyntaxError` dengan `status === 400` → 400 "Body JSON tidak valid"; sisanya 500 "Terjadi kesalahan pada server" dan `console.error(err)` hanya untuk 500. Selalu kirim `errors`.
- [ ] **Step 7:** `notFound` → `AppError(404, 'Route ... tidak ditemukan')`.
- [ ] **Step 8:** `node --check` semua file, commit.

### Task 3: Validator Joi

**Files:**
- Create: `src/validators/product.validator.js`, `src/validators/order.validator.js`

**Interfaces:**
- Produces: `productValidator = { listQuery, idParam, createBody, updateBody }`, `orderValidator = { listQuery, idParam, createBody }`. `updateBody` sama dengan `createBody` (PUT mengganti seluruh field).

- [ ] **Step 1:** `listQuery` produk: `halaman` integer min 1 default 1, `ukuran` integer 1..50 default 5, `kategori` string trim opsional. `idParam`: `id` integer positif wajib.
- [ ] **Step 2:** `createBody` produk: `name` 3..120 wajib, `category` 2..60 wajib, `price` integer min 0 wajib, `stock` integer min 0 wajib, `description` string max 500 boleh kosong.
- [ ] **Step 3:** `createBody` order: `product_id` integer positif wajib, `customer_name` 3..100 wajib, `customer_nim` alphanum 8..20 wajib, `quantity` integer min 1 wajib. `listQuery` order: `halaman`, `ukuran` seperti produk.
- [ ] **Step 4:** `node --check`, commit.

### Task 4: Service produk

**Files:**
- Create: `src/services/product.service.js`

**Interfaces:**
- Consumes: `prisma`, `AppError`.
- Produces: `list(query, db) -> { data, meta }`, `findById(id, db) -> Product`, `create(payload, db) -> Product`, `update(id, payload, db) -> Product`, `remove(id, db) -> undefined`.

- [ ] **Step 1:** `list` memakai `count` + `findMany` paralel, `where` `{ category: kategori }` bila filter ada, `skip = (halaman-1)*ukuran`, urut `id asc`, `meta = { halaman, ukuran, total, totalHalaman: Math.ceil(total/ukuran) }`.
- [ ] **Step 2:** `findById` melempar 404 `Produk dengan id ${id} tidak ditemukan` bila kosong.
- [ ] **Step 3:** `create` langsung `db.product.create`; duplikat ditangani `P2002` di `errorHandler`.
- [ ] **Step 4:** `update` memeriksa 404 dulu, lalu `findFirst({ where: { name, NOT: { id } } })` → 409 `Nama produk "..." sudah dipakai produk lain`, baru `update`.
- [ ] **Step 5:** `remove` memeriksa 404 lalu `delete`. `P2003` dibiarkan naik ke `errorHandler` → 409.
- [ ] **Step 6:** Commit.

### Task 5: Service order dengan transaksi

**Files:**
- Create: `src/services/order.service.js`

**Interfaces:**
- Produces: `list(query, db) -> { data, meta }` (setiap order `include: { product: true }`), `findById(id, db) -> Order`, `create(payload, db) -> Order`.

- [ ] **Step 1:** `list` dan `findById` selalu `include: { product: true }`; `findById` 404 `Order dengan id ... tidak ditemukan`.
- [ ] **Step 2:** `create` mengembalikan `db.$transaction(async (tx) => { ... })` berisi: cari produk (`tx.product.findUnique`) → 404 bila tidak ada; `product.stock < quantity` → `AppError(409, 'Stok produk "..." tidak cukup. Tersedia X, diminta Y')`; `tx.order.create` dengan `total_price: product.price * quantity`; `tx.product.update` dengan `stock: { decrement: quantity }`; kembalikan `tx.order.findUnique({ include: { product: true } })`.
- [ ] **Step 3:** Commit.

### Task 6: Controller, route, app, server

**Files:**
- Create: `src/controllers/product.controller.js`, `src/controllers/order.controller.js`, `src/routes/product.routes.js`, `src/routes/order.routes.js`, `src/routes/index.js`, `src/app.js`, `src/server.js`

**Interfaces:**
- Produces: `app` (Express), server di `process.env.PORT || 3000`, route `/api/products` dan `/api/orders`.

- [ ] **Step 1:** Controller produk: `list` (200 + meta), `detail` (200), `create` (201), `update` (200), `destroy` (204 `send()`). Controller order: `list`, `detail`, `create` (201). Semua dibungkus `asyncHandler`, query dibaca dari `req.validatedQuery || req.query`, id dari `req.params.id`.
- [ ] **Step 2:** Route produk: `GET /`, `GET /:id`, `POST /`, `PUT /:id` (idParam lalu updateBody), `DELETE /:id`. Route order: `GET /`, `GET /:id`, `POST /`.
- [ ] **Step 3:** `src/routes/index.js` memasang `/products` dan `/orders`.
- [ ] **Step 4:** `app.js`: `express.json()`, `logger`, `GET /` berisi identitas dan daftar endpoint, `app.use('/api', routes)`, `notFound`, `errorHandler` (urutan ini wajib).
- [ ] **Step 5:** `server.js`: `require('dotenv').config()` sebelum `require('./app')`, lalu `listen`.
- [ ] **Step 6:** `node --check` semua file, commit.

### Task 7: Migrasi dan seed

**Files:**
- Create: `prisma/migrations/<timestamp>_init/migration.sql`, `prisma/migrations/migration_lock.toml`, `prisma/seed.js`, `.env`

**Interfaces:**
- Produces: database `pwl26_mini_project` dengan 5 produk dan 3 order milik `Ahmad Ramadhani R` / `F1D02310102`.

- [ ] **Step 1:** `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script` → simpan ke `prisma/migrations/20261203000000_init/migration.sql`; `migration_lock.toml` berisi `provider = "mysql"`.
- [ ] **Step 2:** `npx prisma generate`.
- [ ] **Step 3:** `prisma/seed.js`: `upsert` 5 produk berdasarkan `name`, lalu `order.deleteMany({})` dan buat 3 order dengan `customer_name` dan `customer_nim` pemilik, produk dicari lewat `findUnique({ where: { name } })`. Tanpa mengubah `stock`.
- [ ] **Step 4:** Salin `.env.example` menjadi `.env` (lokal saja).
- [ ] **Step 5:** Verifikasi SQL migrasi memuat tabel `products` dan `orders` beserta unique index `products_name_key` dan foreign key `orders_product_id_fkey`.

### Task 8: Bukti uji tanpa MySQL

**Files:**
- Create (sementara, di luar repo): `<temp>/check-services.js`

- [ ] **Step 1:** Skrip membuat `db` tiruan dengan `product.findUnique/findFirst/findMany/count/create/update/delete` dan `order.*` serta `$transaction(fn)` yang meneruskan `tx` dan membatalkan perubahan bila callback melempar.
- [ ] **Step 2:** Kasus yang diuji: `findById(99)` → 404; `update` ke nama yang sudah dipakai → 409 dan data lama tidak berubah; `update` id tidak ada → 404; `create` order dengan stok cukup → stok berkurang tepat sebanyak `quantity` dan `total_price = price * quantity`; `create` order dengan stok kurang → 409 dan tidak ada order baru serta stok tidak berubah.
- [ ] **Step 3:** Jalankan `node <temp>/check-services.js`; semua assert lulus.

### Task 9: requests.http, README, folder screenshot

**Files:**
- Create: `requests.http`, `README.md`, `screenshot/.gitkeep`

**Interfaces:**
- Produces: dokumen yang bisa langsung dipakai mengambil screenshot.

- [ ] **Step 1:** `requests.http` diawali komentar `# Ahmad Ramadhani R - F1D02310102 - ETS PWL`, variabel `@base`, lalu request: daftar produk (plus `kategori` dan halaman 2), detail, tambah, ubah, hapus, daftar order, detail order, buat order berhasil, buat order stok kurang, nama duplikat, id tidak ada, body tidak valid.
- [ ] **Step 2:** README memuat: identitas, deskripsi, stack, struktur folder, cara menjalankan (install, `.env`, `prisma migrate dev`, `npm run seed`, `npm run dev`), tabel endpoint + status, contoh request/response, tabel daftar screenshot yang harus diambil beserta nama file dan endpoint-nya, deklarasi penggunaan AI, tempat link video dan repo.
- [ ] **Step 3:** Deklarasi AI ditulis jujur dan proporsional: AI dipakai untuk menyusun kerangka kode, README, dan bahan latihan presentasi; pemilik membaca ulang, menjalankan sendiri, dan menguji semua endpoint.
- [ ] **Step 4:** Commit.

### Task 10: Catatan video

**Files:**
- Create: `docs/catatan-video.md`

- [ ] **Step 1:** Timeline 15 menit: pembuka, alur project (folder, schema, migrasi, route-controller-service-data), demo Postman sukses dan gagal, live coding `PUT /products/:id` dari nol, demo error sengaja, kesimpulan.
- [ ] **Step 2:** Bagian live coding memuat urutan yang harus diucapkan: kenapa 404 dicek sebelum update, kenapa 409 perlu pemeriksaan nama sendiri sebelum `update`, kenapa `P2002` tetap ditangkap sebagai jaring kedua, apa isi `tx`.
- [ ] **Step 3:** Demo error sengaja: dua pilihan, `throw new Error('gagal uji')` setelah `tx.order.create` lalu tunjukkan order tidak tersimpan, atau memasang `errorHandler` sebelum route sehingga error jadi HTML. Sertakan cara mengembalikan.
- [ ] **Step 4:** Checklist screenshot dan checklist sebelum upload.

### Task 11: Verifikasi akhir

- [ ] `npx prisma validate` → valid.
- [ ] `node --check` setiap file JS → tanpa error.
- [ ] Skrip bukti Task 8 lulus.
- [ ] `git init`, commit awal, `git status` bersih, `.env` dan `node_modules` tidak ikut.
