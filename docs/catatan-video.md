# Catatan video presentasi (maksimal 15 menit)

NIM `F1D02310102`, digit terakhir **2**, jadi fungsi yang direkam live adalah
**PUT /api/products/:id**, termasuk alur 404 dan 409.

Aturan yang paling mudah membuat nilai hilang:

- Bagian live coding **satu take, tanpa potongan, tanpa dipercepat**, suara sendiri.
- Fungsi PUT harus benar-benar dihapus dulu, lalu ditulis ulang sambil dijelaskan.
- Setelah live coding, wajib ada satu percobaan error yang disengaja lalu dikembalikan.

## Susunan waktu

| Menit | Bagian | Yang ditampilkan |
| --- | --- | --- |
| 0:00 - 1:30 | Pembuka | Nama, NIM, kasus Products & Orders, stack yang dipakai |
| 1:30 - 5:00 | Alur project | Struktur folder, `schema.prisma`, isi `migration.sql`, satu endpoint ditelusuri dari route sampai data |
| 5:00 - 7:30 | Hasil uji | Postman: 200, 201, 204, lalu 404, 409, 422 |
| 7:30 - 13:00 | Live coding PUT | Hapus dulu, tulis ulang route, validasi, controller, service, lapis data, lalu uji |
| 13:00 - 14:00 | Error sengaja | Lempar error di tengah transaksi, tunjukkan akibatnya, kembalikan |
| 14:00 - 15:00 | Kesimpulan | Apa yang dipelajari, bagian yang paling sulit, rencana perbaikan |

## 1. Pembuka (1,5 menit)

Sebutkan: nama, NIM, kasus yang dipilih, dua tabel yang dipakai, dan satu kalimat
tentang apa yang membuat API ini berbeda dari CRUD biasa (ada transaksi yang
mengurangi stok).

## 2. Alur project (3,5 menit)

Urutan yang enak ditunjukkan:

1. Buka folder `src`, sebutkan lima lapisan: routes, controllers, services, data, middleware.
2. Buka `prisma/schema.prisma`: tunjukkan `products`, `orders`, `@unique` di `name`,
   `created_at`, dan relasi `onDelete: Restrict`.
3. Buka `prisma/migrations/20261203000000_init/migration.sql`: tunjukkan DDL tabel,
   unique index `products_name_key`, dan foreign key `orders_product_id_fkey`.
4. Telusuri `GET /api/products` dari atas ke bawah:
   `routes/product.routes.js` (validate query) → `validators/product.validator.js`
   → `controllers/product.controller.js` → `services/product.service.js`
   → `data/prisma.js`.
5. Tunjukkan `middleware/logger.js` sekali, lalu `middleware/errorHandler.js`:
   jelaskan bahwa semua error berakhir di satu tempat, dan error 500 tidak
   mengirim detail ke client.

## 3. Hasil uji di Postman (2,5 menit)

Buka `requests.http` atau koleksi Postman. Tunjukkan berurutan:

- `GET /api/products` 200 dengan `meta` paginasi.
- `GET /api/products?kategori=Aksesoris` 200, jumlah baris berubah.
- `POST /api/products` 201.
- `PUT /api/products/:id` 200.
- `DELETE /api/products/:id` 204, body kosong.
- `GET /api/orders` 200, ada objek `product` di dalam tiap order.
- `PUT` id tidak ada 404, nama duplikat 409, body salah 422.
- `POST /api/orders` 201, lalu tunjukkan stok di phpMyAdmin berkurang.

Sebutkan alasan tiap kode status, jangan cuma membacanya.

## 4. Live coding PUT (5,5 menit, satu take)

### Sebelum merekam

Hapus dulu kode PUT, lalu simpan versi aslinya:

```bash
git add .
git commit -m "sebelum live coding"
git stash push -m "put-product" -- src/routes/product.routes.js src/controllers/product.controller.js src/services/product.service.js src/validators/product.validator.js
```

Setelah rekaman selesai, kembalikan dengan `git stash pop`. Kalau belum memakai git,
salin empat file itu ke folder `backup-put/`, hapus bagian PUT-nya, lalu salin balik.

Yang dihapus: satu baris route PUT, `updateBody` di validator, fungsi `update` di
controller, dan fungsi `update` di service.

### Urutan menulis dan yang diucapkan

**a. Route** di `src/routes/product.routes.js`

```js
router.put(
  '/:id',
  validate(idParam, 'params'),
  validate(updateBody),
  asyncHandler(controller.update)
);
```

Ucapkan: dua validasi dipasang berurutan, pertama untuk `:id` supaya yang masuk ke
controller sudah berupa angka, kedua untuk body. `asyncHandler` dipakai supaya error
dari async function tetap sampai ke `errorHandler`.

**b. Validator** di `src/validators/product.validator.js`

```js
const updateBody = createBody;
```

Ucapkan: PUT mengganti seluruh data, jadi aturan field wajibnya sama dengan POST.
Kalau ingin PUT yang boleh sebagian, itu PATCH, bukan PUT.

**c. Controller** di `src/controllers/product.controller.js`

```js
async function update(req, res) {
  const product = await productService.update(req.params.id, req.body);

  res.status(200).json({
    status: 'success',
    message: 'Produk berhasil diubah',
    data: product,
  });
}
```

Ucapkan: controller tidak menyimpan aturan bisnis, hanya meneruskan ke service dan
memilih kode status.

**d. Service** di `src/services/product.service.js`

```js
async function update(id, payload, db = prismaDefault) {
  const existing = await db.product.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, `Produk dengan id ${id} tidak ditemukan`);
  }

  const duplicate = await db.product.findFirst({
    where: { name: payload.name, NOT: { id } },
  });

  if (duplicate) {
    throw new AppError(409, `Nama produk "${payload.name}" sudah dipakai produk lain`);
  }

  return db.product.update({ where: { id }, data: payload });
}
```

Yang harus dijelaskan sambil menulis:

- **404 dicek lebih dulu.** Kalau produk tidak ada, tidak ada gunanya memeriksa nama.
  `findUnique` yang kosong langsung dilempar sebagai 404.
- **409 dicek dengan `findFirst` dan `NOT: { id }`.** Tujuannya membedakan dua hal:
  nama yang sama dengan produk lain (409) dan nama yang tidak berubah pada produk
  yang sedang diubah (boleh, jadi bukan konflik).
- **`P2002` tetap ditangkap di `errorHandler` sebagai jaring kedua.** Kalau dua
  request datang hampir bersamaan, pemeriksaan `findFirst` bisa lolos, lalu database
  yang menolak lewat unique index. Hasilnya tetap 409, bukan 500.
- **`db` punya nilai default `prisma`.** Itu supaya fungsi yang sama bisa diuji tanpa
  MySQL dengan mengirim client tiruan.

**e. Lapis data.** Tunjukkan `src/data/prisma.js` satu baris: satu instance Prisma
Client dipakai bersama. Perubahan data tetap lewat `db.product.update`.

**f. Uji langsung**, tanpa menghentikan rekaman:

1. `PUT /api/products/6` body lengkap, hasil 200, cek di phpMyAdmin kolom `price`
   berubah.
2. `PUT /api/products/999` hasil 404, pesan "Produk dengan id 999 tidak ditemukan".
3. `PUT /api/products/6` dengan `name` milik produk lain, hasil 409.
4. `PUT /api/products/6` dengan `price: "mahal"`, hasil 422 dan `errors` menunjuk
   field `price`.

## 5. Percobaan error sengaja (1 menit)

Pilih satu, jangan dua-duanya.

**Pilihan A, error di tengah transaksi.** Buka `src/services/order.service.js`, tambahkan
satu baris setelah `tx.order.create`:

```js
throw new Error('uji rollback');
```

Lalu `POST /api/orders`. Hasilnya 500 dengan pesan umum, dan di phpMyAdmin tidak ada
order baru serta stok tidak berkurang. Jelaskan: `throw` di dalam callback transaksi
membuat Prisma rollback, jadi dua langkah itu batal bersama. Hapus baris tersebut,
ulangi request, order kembali 201.

**Pilihan B, urutan middleware salah.** Pindahkan `app.use(errorHandler)` ke atas
`app.use('/api', routes)` di `src/app.js`. Sekarang error tampil sebagai HTML bawaan
Express, bukan JSON, karena request tidak pernah sampai ke handler yang benar.
Kembalikan urutannya setelah menjelaskan.

## 6. Kesimpulan pribadi (1 menit)

Bahas dengan kalimat sendiri, jangan dibacakan:

- Bagian yang paling lama dikerjakan dan kenapa.
- Kesalahan yang sempat terjadi saat mengerjakan, misalnya error 500 karena lupa
  `include` atau karena stok diperiksa di luar transaksi.
- Satu hal yang akan diperbaiki kalau ada waktu, misalnya menambah endpoint
  pembayaran atau memakai `Decimal` untuk harga.

## Checklist sebelum upload

- [ ] Repo GitHub bernama `pwl26-mini-project`, status Public.
- [ ] `node_modules` dan `.env` tidak ikut ter-commit (cek `git status`).
- [ ] Folder `prisma/migrations` ikut ter-commit.
- [ ] Semua screenshot ada di folder `screenshot/` dan namanya sesuai tabel di README.
- [ ] Link video dan link repo sudah diisi di README.
- [ ] Video maksimal 15 menit, bagian live coding tanpa potongan.
- [ ] Video bisa dibuka orang lain (YouTube Unlisted atau Drive siapa saja yang punya tautan).
- [ ] Sudah coba `npm install` dari repo yang bersih, lalu `migrate`, `seed`, `dev`.
