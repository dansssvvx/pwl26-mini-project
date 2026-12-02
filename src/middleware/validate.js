const AppError = require('../utils/AppError');

/**
 * Middleware validasi Joi.
 *
 * source = 'body'   -> hasil validasi menggantikan req.body
 * source = 'params' -> hasil validasi menggantikan req.params (id jadi number)
 * source = 'query'  -> hasil validasi disimpan di req.validatedQuery,
 *                      karena req.query di Express tidak aman ditimpa.
 */
function validate(schema, source = 'body') {
  return (req, res, next) => {
    const nilai = req[source] ?? {};
    const { error, value } = schema.validate(nilai, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      return next(new AppError(422, 'Data yang dikirim tidak valid', errors));
    }

    if (source === 'query') {
      req.validatedQuery = value;
    } else {
      req[source] = value;
    }

    return next();
  };
}

module.exports = validate;
