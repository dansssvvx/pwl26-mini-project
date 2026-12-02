const orderService = require('../services/order.service');

async function list(req, res) {
  const query = req.validatedQuery || req.query;
  const { data, meta } = await orderService.list(query);

  res.status(200).json({
    status: 'success',
    message: 'Daftar order berhasil diambil',
    data,
    meta,
  });
}

async function detail(req, res) {
  const order = await orderService.findById(req.params.id);

  res.status(200).json({
    status: 'success',
    message: 'Detail order berhasil diambil',
    data: order,
  });
}

async function create(req, res) {
  const order = await orderService.create(req.body);

  res.status(201).json({
    status: 'success',
    message: 'Order berhasil dibuat dan stok produk sudah dikurangi',
    data: order,
  });
}

module.exports = { list, detail, create };
