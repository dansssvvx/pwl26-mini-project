const express = require('express');

const logger = require('./middleware/logger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');

const app = express();

// Body parser harus dipasang sebelum route yang membaca req.body
app.use(express.json());

// Logger dicatat untuk semua request, termasuk yang berakhir error
app.use(logger);

app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'ETS Mini Project REST API - Ahmad Ramadhani R (F1D02310102)',
    data: {
      endpoints: {
        listProducts: 'GET /api/products?halaman=1&ukuran=5&kategori=Elektronik',
        detailProduct: 'GET /api/products/:id',
        createProduct: 'POST /api/products',
        updateProduct: 'PUT /api/products/:id',
        deleteProduct: 'DELETE /api/products/:id',
        listOrders: 'GET /api/orders?halaman=1&ukuran=5',
        detailOrder: 'GET /api/orders/:id',
        createOrder: 'POST /api/orders',
      },
    },
  });
});

app.use('/api', routes);

// Dua middleware ini wajib paling akhir dan berurutan
app.use(notFound);
app.use(errorHandler);

module.exports = app;
