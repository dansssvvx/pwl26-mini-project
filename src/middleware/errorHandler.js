const { Prisma } = require('@prisma/client');
const AppError = require('../utils/AppError');

/**
 * Middleware error terpusat.
 * Semua error dari route, service, maupun Prisma berakhir di sini,
 * sehingga bentuk jawaban gagal selalu sama.
 *
 * Wajib 4 parameter: Express mengenali error handler dari jumlah argumennya.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = 'Terjadi kesalahan pada server';
  let errors = [];

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        statusCode = 409;
        message = `Data dengan ${err.meta?.target} sudah terdaftar`;
        break;
      case 'P2025':
        statusCode = 404;
        message = 'Data tidak ditemukan';
        break;
      case 'P2003':
        statusCode = 409;
        message = 'Data tidak bisa dihapus karena masih dipakai tabel lain';
        break;
      default:
        statusCode = 400;
        message = 'Permintaan tidak dapat diproses';
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Struktur data yang dikirim tidak sesuai';
  } else if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    // Body yang dikirim bukan JSON valid
    statusCode = 400;
    message = 'Body JSON tidak valid';
  }

  if (statusCode >= 500) {
    // Hanya dicatat di server, tidak dikirim ke client
    console.error('[ERROR]', err);
  }

  res.status(statusCode).json({ status: 'error', message, errors });
}

module.exports = errorHandler;
