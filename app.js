require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');   // tambahkan di antara require lainnya

const logger = require('./middlewares/logger');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const designRoutes = require('./routes/designRoutes');
const adminDesignRoutes = require('./routes/adminDesignRoutes');
const purchaseRoutes = require('./routes/purchaseRoutes');
const adminPurchaseRoutes = require('./routes/adminPurchaseRoutes');
const authRoutes = require('./routes/authRoutes');

const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (Buffer.byteLength(process.env.JWT_SECRET || '') < 32) {
  console.error('JWT_SECRET harus diisi dengan secret acak minimal 32 byte');
  process.exit(1);
}
if (corsOrigins.length === 0 || corsOrigins.some((origin) => {
  try {
    const url = new URL(origin);
    return !['http:', 'https:'].includes(url.protocol) || url.origin !== origin;
  } catch {
    return true;
  }
})) {
  console.error('CORS_ORIGIN harus berisi satu atau beberapa origin URL valid, dipisahkan koma');
  process.exit(1);
}
const app = express();
const PORT = process.env.PORT || 3000;

// ---------- Middleware global ----------
app.use(logger);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || corsOrigins.includes(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600,
}));
app.use(express.json({ limit: '32kb' }));
// Express 5: req.body bernilai undefined bila request tidak membawa body JSON
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    const error = new Error('Body harus berupa object JSON');
    error.status = 400;
    return next(error);
  }
  next();
});

// ---------- Route dasar ----------
app.get('/', (req, res) => {
  res.send('Server Express.js berjalan!');
});

// ---------- Route per modul ----------
app.use('/api/designs', designRoutes);
app.use('/api/admin/designs', adminDesignRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/admin/purchases', adminPurchaseRoutes);
app.use('/api/auth', authRoutes);
// ---------- Handler 404 dan error handler (paling bawah) ----------
app.use(notFoundHandler);
app.use(errorHandler);

mongoose.connect(process.env.DB_URI)
  .then(() => {
    console.log('Terhubung ke MongoDB');
    app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Gagal terhubung:', err.message);
    process.exit(1);
  });