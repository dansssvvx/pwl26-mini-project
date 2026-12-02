const { PrismaClient } = require('@prisma/client');

// Satu instance dipakai seluruh aplikasi supaya koneksi tidak dibuat berulang.
const prisma = new PrismaClient();

module.exports = prisma;
