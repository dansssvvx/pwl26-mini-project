# ETS Mini Project REST API: Products & Orders

REST API CRUD untuk data produk dan order, dibuat dengan Express.js, MySQL, dan Prisma.

## Identitas

| | |
| --- | --- |
| Nama | Ahmad Ramadhani R |
| NIM | F1D02310102 |
| Mata kuliah | Pemrograman Web Lanjut |
| Program studi | Teknik Informatika, Universitas Mataram |
| Kasus | Products & Orders |

## Deskripsi

API ini mengelola dua tabel yang berelasi satu-ke-banyak. `products` menyimpan data
barang, `orders` mencatat pesanan yang mengacu ke satu produk. Saat order dibuat,
stok produk langsung dikurangi di dalam satu transaksi, sehingga tidak mungkin ada
order tersimpan tanpa pengurangan stok.

Fitur yang tersedia:

- CRUD produk dengan paginasi (`halaman`, `ukuran`) dan filter (`kategori`).
- Daftar dan detail order yang menyertakan data produk (`include`).
- Pembuatan order yang mengubah dua tabel sekaligus di dalam `prisma.$transaction`.
- Middleware logger, validasi Joi, dan error handler terpusat.
- Migrasi Prisma dan seed yang bisa diulang.

## Teknologi

- Node.js 18+
- Express.js 4
- MySQL 8 / MariaDB (XAMPP atau Laragon)
- Prisma 6
- Joi 17
- dotenv

## Struktur folder

```
pwl26-mini-project/
├─ prisma/
│  ├─ schema.prisma
│  ├─ seed.js
│  └─ migrations/
│     ├─ migration_lock.toml
│     └─ 20261203000000_init/
│        └─ migration.sql
├─ src/
│  ├─ app.js
│  ├─ server.js
│  ├─ controllers/
│  ├─ data/prisma.js
│  ├─ middleware/
│  ├─ routes/
│  ├─ services/
│  ├─ utils/
│  └─ validators/
├─ screenshot/
├─ docs/
├─ requests.http
├─ .env.example
├─ package.json
└─ README.md
```

Pembagian tugas per lapisan:

| Lapisan | Tanggung jawab |
| --- | --- |
| `routes` | Menentukan URL, method, dan middleware yang dipakai |
| `controllers` | Menerima request, memanggil service, mengirim response |
| `services` | Aturan bisnis dan satu-satunya pemanggil Prisma |
| `data` | Instance Prisma Client |
| `middleware` | Logger, validasi, error handler, route tidak ditemukan |
| `validators` | Skema Joi untuk body, query, dan parameter |

## Skema database

`products`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT | Primary key, auto increment |
| name | VARCHAR(120) | Unik |
| category | VARCHAR(60) | Dipakai filter |
| price | INT | Harga satuan (rupiah) |
| stock | INT | Dikurangi saat order dibuat |
| description | TEXT | Boleh kosong |
| created_at | DATETIME | Default waktu sekarang |

`orders`

| Kolom | Tipe | Keterangan |
| --- | --- | --- |
| id | INT | Primary key, auto increment |
| product_id | INT | Foreign key ke `products.id` |
| customer_name | VARCHAR(100) | Nama pemesan |
| customer_nim | VARCHAR(20) | NIM pemesan |
| quantity | INT | Jumlah yang dipesan |
| total_price | INT | `price x quantity`, dihitung server |
| status | VARCHAR(20) | Default `pending` |
| order_date | DATETIME | Default waktu sekarang |

Relasi: satu produk punya banyak order (`onDelete: Restrict`, jadi produk yang
masih dipakai order tidak bisa dihapus).

## Cara menjalankan

1. Install dependency.

   ```bash
   npm install
   ```

2. Salin file environment, lalu sesuaikan user dan password MySQL.

   ```bash
   # Windows PowerShell
   Copy-Item .env.example .env
   ```

   Isi `.env`:

   ```
   DATABASE_URL="mysql://root:@localhost:3306/pwl26_mini_project"
   PORT=3000
   ```

3. Pastikan MySQL dari XAMPP/Laragon sudah berjalan. Database `pwl26_mini_project`
   dibuat otomatis oleh migrasi.

4. Jalankan migrasi.

   ```bash
   npm run migrate
   ```

5. Isi data awal.

   ```bash
   npm run seed
   ```

6. Jalankan server.

   ```bash
   npm run dev
   ```

   Server berjalan di `http://localhost:3000`.

## Endpoint

| Method | Endpoint | Keterangan | Sukses | Gagal |
| --- | --- | --- | --- | --- |
| GET | `/api/products` | Daftar produk, paginasi + filter `kategori` | 200 | 422 |
| GET | `/api/products/:id` | Detail produk | 200 | 404, 422 |
| POST | `/api/products` | Tambah produk | 201 | 409, 422 |
| PUT | `/api/products/:id` | Ubah produk | 200 | 404, 409, 422 |
| DELETE | `/api/products/:id` | Hapus produk | 204 | 404, 409 |
| GET | `/api/orders` | Daftar order beserta produk | 200 | 422 |
| GET | `/api/orders/:id` | Detail order beserta produk | 200 | 404, 422 |
| POST | `/api/orders` | Buat order, stok berkurang (transaksi) | 201 | 404, 409, 422 |

Parameter query daftar produk: `halaman` (default 1), `ukuran` (default 5, maksimal 50),
`kategori` (opsional).

### Contoh request

Daftar produk dengan filter:

```
GET http://localhost:3000/api/products?halaman=1&ukuran=5&kategori=Aksesoris
```

```json
{
  "status": "success",
  "message": "Daftar produk berhasil diambil",
  "data": [
    {
      "id": 2,
      "name": "Mouse Logitech M331",
      "category": "Aksesoris",
      "price": 189000,
      "stock": 40,
      "description": "Wireless silent click",
      "created_at": "2026-12-03T01:15:22.000Z"
    }
  ],
  "meta": {
    "halaman": 1,
    "ukuran": 5,
    "total": 1,
    "totalHalaman": 1
  }
}
```

Ubah produk:

```
PUT http://localhost:3000/api/products/6
Content-Type: application/json
```

```json
{
  "name": "SSD Samsung 970 EVO Plus 500GB",
  "category": "Penyimpanan",
  "price": 825000,
  "stock": 18,
  "description": "NVMe M.2, versi Plus"
}
```

Buat order:

```
POST http://localhost:3000/api/orders
Content-Type: application/json
```

```json
{
  "product_id": 1,
  "customer_name": "Ahmad Ramadhani R",
  "customer_nim": "F1D02310102",
  "quantity": 2
}
```

### Bentuk response gagal

Semua error, termasuk 500, memakai bentuk yang sama:

```json
{
  "status": "error",
  "message": "Nama produk \"Laptop ASUS Vivobook 14\" sudah dipakai produk lain",
  "errors": []
}
```

Error validasi menyertakan daftar field:

```json
{
  "status": "error",
  "message": "Data yang dikirim tidak valid",
  "errors": [
    { "field": "price", "message": "price harus berupa angka" }
  ]
}
```

Error 500 hanya mengirim pesan umum. Detail error dicatat di console server,
tidak dikirim ke client.

## Alur transaksi `POST /api/orders`

1. `prisma.$transaction` dibuka, callback menerima `tx`.
2. Produk dicari dengan `tx.product.findUnique`.
3. Stok diperiksa di dalam transaksi. Kalau kurang, dilempar error 409.
4. `tx.order.create` menyimpan order dengan `total_price = price x quantity`.
5. `tx.product.update` mengurangi stok dengan `{ decrement: quantity }`.
6. Kalau salah satu langkah melempar error, Prisma membatalkan seluruh transaksi,
   sehingga order tidak tersimpan dan stok tidak berubah.

## Pengujian

Semua request ada di `requests.http` (ekstensi REST Client di VS Code). File tersebut
berisi kasus berhasil dan kasus gagal: 400, 404, 409, dan 422.

## Screenshot pengujian

Simpan hasil screenshot di folder `screenshot/` dengan nama berikut. Setiap gambar
memuat nama atau NIM pada komentar request atau pada data yang diuji.

| No | Nama file | Isi |
| --- | --- | --- |
| 1 | `01-get-products.png` | Daftar produk, 200, paginasi |
| 2 | `02-get-products-filter.png` | Filter `kategori=Aksesoris`, 200 |
| 3 | `03-get-product-detail.png` | Detail produk, 200 |
| 4 | `04-post-product-201.png` | Tambah produk, 201 |
| 5 | `05-put-product-200.png` | Ubah produk, 200 |
| 6 | `06-put-product-404.png` | Ubah produk id tidak ada, 404 |
| 7 | `07-put-product-409.png` | Ubah produk nama duplikat, 409 |
| 8 | `08-put-product-422.png` | Body tidak valid, 422 |
| 9 | `09-post-product-400.png` | Body JSON rusak, 400 |
| 10 | `10-delete-product-204.png` | Hapus produk, 204 |
| 11 | `11-delete-product-409.png` | Hapus produk yang punya order, 409 |
| 12 | `12-get-orders-include.png` | Daftar order + data produk |
| 13 | `13-post-order-201.png` | Order berhasil, 201 |
| 14 | `14-phpmyadmin-stock.png` | Stok produk sebelum dan sesudah order di phpMyAdmin |
| 15 | `15-post-order-409.png` | Order stok kurang, 409 |
| 16 | `16-phpmyadmin-rollback.png` | Tidak ada order baru setelah 409 |

## Deklarasi penggunaan AI

AI (asisten koding) dipakai untuk tiga hal: menyusun kerangka kode dan penamaan
folder, menulis draf awal README dan catatan presentasi, serta menyiapkan daftar
latihan pertanyaan seputar transaksi dan validasi.

Pemeriksaan yang dilakukan penulis: membaca ulang setiap file sambil mencocokkan
alurnya dengan materi pertemuan, menjalankan `prisma migrate` dan `seed` di MySQL
sendiri, menguji seluruh endpoint lewat REST Client termasuk kasus 404, 409, dan 422,
serta memeriksa hasilnya di phpMyAdmin. Penjelasan pada video dan keputusan akhir
atas kode sepenuhnya menjadi tanggung jawab penulis.

## Link pengumpulan

- Video presentasi: `<isi link YouTube Unlisted atau Google Drive di sini>`
- Repository GitHub: `<isi link repo pwl26-mini-project di sini>`

## Catatan

- `.env` tidak ikut di-commit, hanya `.env.example`.
- Seed memakai `upsert` untuk produk, dan membuat ulang data order. Seed tidak
  mengubah stok, karena stok awal sudah ditentukan di data seed.
- Perintah tambahan: `npm run studio` untuk membuka Prisma Studio.
