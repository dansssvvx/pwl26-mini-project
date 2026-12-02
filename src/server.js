// dotenv harus dimuat sebelum app, karena Prisma membaca DATABASE_URL saat dibuat
require('dotenv').config();

const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
