/**
 * Error yang membawa kode status HTTP.
 * Service melempar AppError, lalu errorHandler yang menentukan bentuk jawabannya.
 */
class AppError extends Error {
  constructor(statusCode, message, errors = []) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

module.exports = AppError;
