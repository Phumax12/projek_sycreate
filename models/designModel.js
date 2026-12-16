const mongoose = require('mongoose');

const designSchema = new mongoose.Schema({
  title: { type: String, required: [true, 'judul desain wajib diisi'], trim: true },
  slug: { type: String, required: [true, 'slug wajib diisi'], unique: true, trim: true, lowercase: true },
  description: { type: String, required: [true, 'deskripsi wajib diisi'], trim: true },
  category: { type: String, required: [true, 'kategori wajib diisi'], trim: true },
  price: { type: Number, required: [true, 'harga wajib diisi'], min: [1, 'harga minimal Rp1'] },
  previewImageUrl: { type: String, required: [true, 'gambar preview wajib diisi'], trim: true },
  deliveryUrl: { type: String, required: [true, 'tautan file desain wajib diisi'], trim: true, select: false },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Design', designSchema);
