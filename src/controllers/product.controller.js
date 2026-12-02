const productService = require('../services/product.service');

async function list(req, res) {
  const query = req.validatedQuery || req.query;
  const { data, meta } = await productService.list(query);

  res.status(200).json({
    status: 'success',
    message: 'Daftar produk berhasil diambil',
    data,
    meta,
  });
}

async function detail(req, res) {
  const product = await productService.findById(req.params.id);

  res.status(200).json({
    status: 'success',
    message: 'Detail produk berhasil diambil',
    data: product,
  });
}

async function create(req, res) {
  const product = await productService.create(req.body);

  res.status(201).json({
    status: 'success',
    message: 'Produk berhasil ditambahkan',
    data: product,
  });
}

async function update(req, res) {
  const product = await productService.update(req.params.id, req.body);

  res.status(200).json({
    status: 'success',
    message: 'Produk berhasil diubah',
    data: product,
  });
}

async function destroy(req, res) {
  await productService.remove(req.params.id);

  // 204 tidak boleh punya body
  res.status(204).send();
}

module.exports = { list, detail, create, update, destroy };
