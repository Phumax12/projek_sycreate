const mongoose = require('mongoose');
const Design = require('../models/designModel');
const { errorHttp } = require('../middlewares/errorHandler');

const DESIGN_FIELDS = [
  'title',
  'slug',
  'description',
  'category',
  'price',
  'previewImageUrl',
  'deliveryUrl',
  'isActive',
];
const REQUIRED_TEXT_FIELDS = ['title', 'slug', 'description', 'category'];

function getChanges(body, allowedFields = DESIGN_FIELDS) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw errorHttp(400, 'Body harus berupa object JSON');
  }
  const unexpectedFields = Object.keys(body).filter((field) => !allowedFields.includes(field));
  if (unexpectedFields.length) {
    throw errorHttp(400, `Field tidak diizinkan: ${unexpectedFields.join(', ')}`);
  }
  return Object.fromEntries(allowedFields
    .filter((field) => body[field] !== undefined)
    .map((field) => [field, body[field]]));
}

function validateDesign(changes, requireAll = false) {
  for (const field of REQUIRED_TEXT_FIELDS) {
    if (requireAll || changes[field] !== undefined) {
      if (typeof changes[field] !== 'string' || !changes[field].trim()) {
        throw errorHttp(400, `${field} wajib diisi`);
      }
      changes[field] = changes[field].trim();
    }
  }
  if (requireAll || changes.price !== undefined) {
    if (!Number.isSafeInteger(changes.price) || changes.price < 1) {
      throw errorHttp(400, 'price harus berupa bilangan Rupiah bulat lebih besar dari 0');
    }
  }
  for (const field of ['previewImageUrl', 'deliveryUrl']) {
    if (requireAll || changes[field] !== undefined) {
      if (typeof changes[field] !== 'string' || !changes[field].trim()) {
        throw errorHttp(400, `${field} wajib diisi`);
      }
      try {
        const url = new URL(changes[field]);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Skema URL tidak didukung');
      } catch {
        throw errorHttp(400, `${field} harus berupa URL http atau https yang valid`);
      }
      changes[field] = changes[field].trim();
    }
  }
  if (changes.isActive !== undefined && typeof changes.isActive !== 'boolean') {
    throw errorHttp(400, 'isActive harus berupa boolean');
  }
  if (changes.slug !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(changes.slug)) {
    throw errorHttp(400, 'slug hanya boleh berisi huruf kecil, angka, dan tanda hubung');
  }
}

exports.listPublic = async (req, res) => {
  const filter = { isActive: true };
  if (req.query.category) filter.category = String(req.query.category);
  if (req.query.q) {
    const query = String(req.query.q).trim().slice(0, 100);
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
    ];
  }

  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  const [designs, total] = await Promise.all([
    Design.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Design.countDocuments(filter),
  ]);
  res.json({ data: designs, page, limit, total });
};

exports.listCategories = async (req, res) => {
  const categories = await Design.distinct('category', { isActive: true });
  res.json(categories.sort());
};

exports.getPublicBySlug = async (req, res, next) => {
  const design = await Design.findOne({ slug: req.params.slug, isActive: true });
  if (!design) return next(errorHttp(404, 'Desain tidak ditemukan'));
  res.json(design);
};

exports.listAdmin = async (req, res) => {
  const designs = await Design.find().select('+deliveryUrl').sort({ createdAt: -1 });
  res.json(designs);
};

exports.create = async (req, res) => {
  const changes = getChanges(req.body);
  validateDesign(changes, true);
  const design = await Design.create(changes);
  res.status(201).json(await Design.findById(design._id).select('+deliveryUrl'));
};

exports.update = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(errorHttp(400, 'ID desain tidak valid'));
  }
  const changes = getChanges(req.body);
  if (!Object.keys(changes).length) throw errorHttp(400, 'Minimal satu field harus dikirim');
  validateDesign(changes);

  const design = await Design.findByIdAndUpdate(req.params.id, changes, {
    new: true,
    runValidators: true,
  }).select('+deliveryUrl');
  if (!design) return next(errorHttp(404, 'Desain tidak ditemukan'));
  res.json(design);
};

exports.remove = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(errorHttp(400, 'ID desain tidak valid'));
  }
  const design = await Design.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true },
  );
  if (!design) return next(errorHttp(404, 'Desain tidak ditemukan'));
  res.status(204).send();
};
