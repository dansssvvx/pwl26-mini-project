const Joi = require('joi');

const listQuery = Joi.object({
  halaman: Joi.number().integer().min(1).default(1).messages({
    'number.base': 'halaman harus berupa angka',
    'number.min': 'halaman minimal 1',
  }),
  ukuran: Joi.number().integer().min(1).max(50).default(5).messages({
    'number.base': 'ukuran harus berupa angka',
    'number.max': 'ukuran maksimal 50',
  }),
  kategori: Joi.string().trim().max(60).optional(),
});

const idParam = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'number.base': 'id harus berupa angka',
    'number.positive': 'id harus lebih besar dari 0',
  }),
});

const createBody = Joi.object({
  name: Joi.string().trim().min(3).max(120).required().messages({
    'string.empty': 'name tidak boleh kosong',
    'any.required': 'name wajib diisi',
  }),
  category: Joi.string().trim().min(2).max(60).required().messages({
    'string.empty': 'category tidak boleh kosong',
    'any.required': 'category wajib diisi',
  }),
  price: Joi.number().integer().min(0).required().messages({
    'number.base': 'price harus berupa angka',
    'any.required': 'price wajib diisi',
  }),
  stock: Joi.number().integer().min(0).required().messages({
    'number.base': 'stock harus berupa angka',
    'any.required': 'stock wajib diisi',
  }),
  description: Joi.string().trim().max(500).allow('', null).optional(),
});

// PUT mengganti seluruh data, jadi field yang wajib sama dengan POST.
const updateBody = createBody;

module.exports = { listQuery, idParam, createBody, updateBody };
