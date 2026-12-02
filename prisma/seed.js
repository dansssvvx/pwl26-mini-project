// Seed idempoten: aman dijalankan berulang tanpa menggandakan data produk.
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const products = [
  {
    name: 'Laptop ASUS Vivobook 14',
    category: 'Elektronik',
    price: 8500000,
    stock: 12,
    description: 'Ryzen 5, RAM 8GB, SSD 512GB',
  },
  {
    name: 'Mouse Logitech M331',
    category: 'Aksesoris',
    price: 189000,
    stock: 40,
    description: 'Wireless silent click',
  },
  {
    name: 'Keyboard Mechanical Keychron K2',
    category: 'Aksesoris',
    price: 1250000,
    stock: 18,
    description: 'Layout 75%, hot-swappable',
  },
  {
    name: 'Monitor LG 24 inch',
    category: 'Elektronik',
    price: 1750000,
    stock: 9,
    description: 'IPS Full HD 75Hz',
  },
  {
    name: 'Flashdisk SanDisk 64GB',
    category: 'Penyimpanan',
    price: 95000,
    stock: 55,
    description: 'USB 3.0',
  },
];

// Order contoh memakai identitas pemilik, jadi screenshot otomatis memuat nama dan NIM.
const orders = [
  { productName: 'Laptop ASUS Vivobook 14', quantity: 1, status: 'paid' },
  { productName: 'Mouse Logitech M331', quantity: 2, status: 'pending' },
  { productName: 'Flashdisk SanDisk 64GB', quantity: 3, status: 'paid' },
];

async function main() {
  for (const product of products) {
    await prisma.product.upsert({
      where: { name: product.name },
      update: product,
      create: product,
    });
  }

  // Order dibuat ulang supaya seed bisa diulang tanpa bentrok.
  // Seed tidak mengubah stok, karena stok di sini hanya data awal.
  await prisma.order.deleteMany();

  for (const order of orders) {
    const product = await prisma.product.findUnique({
      where: { name: order.productName },
    });

    await prisma.order.create({
      data: {
        product_id: product.id,
        customer_name: 'Ahmad Ramadhani R',
        customer_nim: 'F1D02310102',
        quantity: order.quantity,
        total_price: product.price * order.quantity,
        status: order.status,
      },
    });
  }

  console.log(`Seed selesai: ${products.length} produk, ${orders.length} order.`);
}

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
