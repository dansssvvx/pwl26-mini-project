const Joi = require('joi');

const listQuery = Joi.object({
  halaman: Joi.number().integer().min(1).default(1),
  ukuran: Joi.number().integer().min(1).max(50).default(5),
});

const idParam = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'number.base': 'id harus berupa angka',
  }),
});

const createBody = Joi.object({
  product_id: Joi.number().integer().positive().required().messages({
    'number.base': 'product_id harus berupa angka',
    'any.required': 'product_id wajib diisi',
  }),
  customer_name: Joi.string().trim().min(3).max(100).required().messages({
    'string.empty': 'customer_name tidak boleh kosong',
    'any.required': 'customer_name wajib diisi',
  }),
  customer_nim: Joi.string().trim().alphanum().min(8).max(20).required().messages({
    'string.alphanum': 'customer_nim hanya boleh huruf dan angka',
    'any.required': 'customer_nim wajib diisi',
  }),
  quantity: Joi.number().integer().min(1).required().messages({
    'number.base': 'quantity harus berupa angka',
    'number.min': 'quantity minimal 1',
    'any.required': 'quantity wajib diisi',
  }),
});

module.exports = { listQuery, idParam, createBody };
