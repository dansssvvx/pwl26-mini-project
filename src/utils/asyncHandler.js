/**
 * Pembungkus controller async.
 * Tanpa ini, error di dalam async function tidak sampai ke errorHandler.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
