const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { errorHttp } = require('../middlewares/errorHandler');

const SALT_ROUNDS = 10;
const PASSWORD_MIN = 8;
const PASSWORD_MAKS_BYTE = 72; // batas bcrypt: karakter setelah byte ke-72 diabaikan
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.register = async (req, res) => {
  const { username, email, password } = req.body;

  if (typeof username !== 'string' || username.trim().length < 3 || username.trim().length > 30) {
    throw errorHttp(400, 'nama pengguna wajib diisi dengan panjang 3 sampai 30 karakter');
  }
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    throw errorHttp(400, 'alamat email tidak valid');
  }
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
    throw errorHttp(400, `password wajib diisi, minimal ${PASSWORD_MIN} karakter`);
  }
  if (Buffer.byteLength(password) > PASSWORD_MAKS_BYTE) {
    throw errorHttp(400, `password maksimal ${PASSWORD_MAKS_BYTE} byte`);
  }

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  // role TIDAK diambil dari req.body: akun hasil register selalu 'user'
  const user = await User.create({
    username: username.trim(),
    email: email.trim().toLowerCase(),
    password: hashed,
  });
  res.status(201).json({ id: user._id, username: user.username, email: user.email, role: user.role });

};
exports.login = async (req, res) => {
  const { email, password } = req.body;

  // Harus berupa teks: mencegah objek seperti { "$ne": null } masuk ke kueri
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim()) || typeof password !== 'string') {
    throw errorHttp(400, 'email dan password wajib diisi');
  }
  if (Buffer.byteLength(password) > PASSWORD_MAKS_BYTE) {
    throw errorHttp(400, `password maksimal ${PASSWORD_MAKS_BYTE} byte`);
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  const cocok = user ? await bcrypt.compare(password, user.password) : false;
  // Pesan sama untuk "email tidak ada" dan "password salah"
  if (!cocok) throw errorHttp(401, 'Email atau password salah');

  const token = jwt.sign(
    { id: user._id, username: user.username, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
  res.json({ token });
};

// Contoh endpoint yang membaca data pengguna dari token
exports.me = (req, res) => {
  res.json({
    id: req.user.id,
    username: req.user.username,
    email: req.user.email,
    role: req.user.role,
    berlakuSampai: new Date(req.user.exp * 1000),
  });
};