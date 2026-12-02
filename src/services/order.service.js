const prismaDefault = require('../data/prisma');
const AppError = require('../utils/AppError');

async function list({ halaman, ukuran }, db = prismaDefault) {
  const skip = (halaman - 1) * ukuran;

  const [total, data] = await Promise.all([
    db.order.count(),
    db.order.findMany({
      include: { product: true },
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
  const order = await db.order.findUnique({
    where: { id },
    include: { product: true },
  });

  if (!order) {
    throw new AppError(404, `Order dengan id ${id} tidak ditemukan`);
  }

  return order;
}

/**
 * Membuat order sekaligus mengurangi stok produk.
 *
 * Dua perubahan ini harus berhasil bersama. Kalau salah satu gagal,
 * seluruh transaksi dibatalkan supaya tidak ada order tanpa pengurangan stok
 * atau stok berkurang tanpa order.
 */
async function create(payload, db = prismaDefault) {
  const { product_id, customer_name, customer_nim, quantity } = payload;

  return db.$transaction(async (tx) => {
    // tx dipakai, bukan prisma, supaya query ikut di dalam transaksi yang sama.
    const product = await tx.product.findUnique({ where: { id: product_id } });

    if (!product) {
      throw new AppError(404, `Produk dengan id ${product_id} tidak ditemukan`);
    }

    if (product.stock < quantity) {
      // throw di dalam transaksi membuat Prisma melakukan rollback.
      throw new AppError(
        409,
        `Stok produk "${product.name}" tidak cukup. Tersedia ${product.stock}, diminta ${quantity}`
      );
    }

    const order = await tx.order.create({
      data: {
        product_id,
        customer_name,
        customer_nim,
        quantity,
        total_price: product.price * quantity,
        status: 'pending',
      },
    });

    await tx.product.update({
      where: { id: product_id },
      data: { stock: { decrement: quantity } },
    });

    return tx.order.findUnique({
      where: { id: order.id },
      include: { product: true },
    });
  });
}

module.exports = { list, findById, create };
