const prismaDefault = require('../data/prisma');
const AppError = require('../utils/AppError');

/**
 * Menampilkan produk dengan paginasi dan filter kategori.
 * Parameter db bisa diganti saat pengujian tanpa MySQL.
 */
async function list({ halaman, ukuran, kategori }, db = prismaDefault) {
  const where = kategori ? { category: kategori } : {};
  const skip = (halaman - 1) * ukuran;

  const [total, data] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      orderBy: { id: 'asc' },
      skip,
      take: ukuran,
    }),
  ]);

  return {
    data,
    meta: {
      halaman,
      ukuran,
      total,
      totalHalaman: Math.ceil(total / ukuran),
    },
  };
}

async function findById(id, db = prismaDefault) {
  const product = await db.product.findUnique({ where: { id } });

  if (!product) {
    throw new AppError(404, `Produk dengan id ${id} tidak ditemukan`);
  }

  return product;
}

async function create(payload, db = prismaDefault) {
  // Nama unik dijaga database. Pelanggarannya ditangkap errorHandler (P2002 -> 409).
  return db.product.create({ data: payload });
}

async function update(id, payload, db = prismaDefault) {
  const existing = await db.product.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, `Produk dengan id ${id} tidak ditemukan`);
  }

  // Cek nama milik produk lain sebelum update, supaya pesannya jelas.
  const duplicate = await db.product.findFirst({
    where: { name: payload.name, NOT: { id } },
  });

  if (duplicate) {
    throw new AppError(409, `Nama produk "${payload.name}" sudah dipakai produk lain`);
  }

  return db.product.update({ where: { id }, data: payload });
}

async function remove(id, db = prismaDefault) {
  const existing = await db.product.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError(404, `Produk dengan id ${id} tidak ditemukan`);
  }

  await db.product.delete({ where: { id } });
}

module.exports = { list, findById, create, update, remove };
