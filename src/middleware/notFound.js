const AppError = require('../utils/AppError');

/**
 * Route yang tidak dikenal tetap keluar lewat errorHandler,
 * jadi bentuk jawabannya sama dengan error lain.
 */
function notFound(req, res, next) {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} tidak ditemukan`));
}

module.exports = notFound;
