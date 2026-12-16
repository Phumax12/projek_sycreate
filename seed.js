require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/userModel');
const Design = require('./models/designModel');

const USERS = [
  { username: 'admin', email: 'admin@example.com', password: 'Admin12345', role: 'admin' },
  { username: 'pembeli1', email: 'pembeli1@example.com', password: 'User12345', role: 'user' },
  { username: 'pembeli2', email: 'pembeli2@example.com', password: 'User12345', role: 'user' },
];

const DESIGNS = [
  {
    title: 'Template Konten Instagram',
    slug: 'template-konten-instagram',
    description: 'Paket template konten Instagram yang mudah disesuaikan untuk promosi bisnis.',
    category: 'Media Sosial',
    price: 25000,
  },
  {
    title: 'Template Instagram Story',
    slug: 'template-instagram-story',
    description: 'Template Instagram Story untuk pengumuman, promosi, dan informasi produk.',
    category: 'Media Sosial',
    price: 18000,
  },
  {
    title: 'Template Presentasi Bisnis',
    slug: 'template-presentasi-bisnis',
    description: 'Slide presentasi modern untuk proposal dan profil bisnis.',
    category: 'Presentasi',
    price: 45000,
  },
  {
    title: 'Template CV Profesional',
    slug: 'template-cv-profesional',
    description: 'Layout CV sederhana dan profesional yang bisa diedit sesuai kebutuhan.',
    category: 'Dokumen',
    price: 20000,
  },
  {
    title: 'Template Undangan Pernikahan',
    slug: 'template-undangan-pernikahan',
    description: 'Desain undangan digital dengan layout elegan dan mudah disesuaikan.',
    category: 'Undangan',
    price: 35000,
  },
  {
    title: 'Template Poster Promosi',
    slug: 'template-poster-promosi',
    description: 'Template poster untuk promosi acara dan produk.',
    category: 'Promosi',
    price: 22000,
  },
  {
    title: 'Template Menu Kafe',
    slug: 'template-menu-kafe',
    description: 'Layout menu kafe yang rapi untuk daftar makanan dan minuman.',
    category: 'Bisnis',
    price: 30000,
  },
  {
    title: 'Paket Logo Minimalis',
    slug: 'paket-logo-minimalis',
    description: 'Konsep logo minimalis untuk kebutuhan latihan dan demo katalog.',
    category: 'Branding',
    price: 40000,
  },
].map((design) => ({
  ...design,
  previewImageUrl: `https://placehold.co/600x400/png?text=${encodeURIComponent(design.title)}`,
  deliveryUrl: `https://example.com/demo-designs/${design.slug}`,
}));

async function seedUsers() {
  const credentials = [];
  for (const user of USERS) {
    const password = await bcrypt.hash(user.password, 10);
    const existing = await User.findOne({ username: user.username });
    if (existing) {
      await User.updateOne(
        { _id: existing._id },
        { $set: { email: user.email, password, role: user.role } },
        { runValidators: true },
      );
      credentials.push({ username: user.username, created: false });
      continue;
    }

    await User.create({
      username: user.username,
      email: user.email,
      password,
      role: user.role,
    });
    credentials.push({ username: user.username, created: true });
  }
  return credentials;
}

async function seedDesigns() {
  let created = 0;
  for (const design of DESIGNS) {
    const result = await Design.updateOne(
      { slug: design.slug },
      { $setOnInsert: design },
      { upsert: true },
    );
    if (result.upsertedCount) created += 1;
  }
  return created;
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed data demo dinonaktifkan di NODE_ENV=production');
  }
  if (!process.env.DB_URI) throw new Error('DB_URI belum diisi di .env');

  await mongoose.connect(process.env.DB_URI);
  const users = await seedUsers();
  const designsCreated = await seedDesigns();

  const newUsers = users.filter((user) => user.created).length;
  console.log(`Seed selesai: ${newUsers} user baru, ${users.length - newUsers} akun demo diperbarui, ${designsCreated} desain baru.`);
  console.log('Kredensial akun demo telah disinkronkan:');
  console.log('  admin@example.com / Admin12345 (admin)');
  console.log('  pembeli1@example.com / User12345 (user)');
  console.log('  pembeli2@example.com / User12345 (user)');
  console.log('Seed mereset password dan role hanya untuk akun demo di atas. Produk yang sudah ada tidak diubah; tautan preview dan download adalah placeholder untuk demo.');
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error(`Seed gagal: ${err.message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
}

module.exports = { USERS, DESIGNS, main };
