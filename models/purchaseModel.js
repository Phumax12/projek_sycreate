const mongoose = require('mongoose');

const purchaseItemSchema = new mongoose.Schema({
  designId: { type: mongoose.Schema.Types.ObjectId, ref: 'Design', required: true },
  title: { type: String, required: true },
  slug: { type: String, required: true },
  unitPrice: { type: Number, required: true, min: 1 },
}, { _id: false });

const purchaseSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  customerEmail: { type: String, required: true, trim: true, lowercase: true },
  customerPhone: { type: String, trim: true },
  items: { type: [purchaseItemSchema], required: true, validate: [(items) => items.length > 0, 'keranjang tidak boleh kosong'] },
  totalAmount: { type: Number, required: true, min: 1 },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'cancelled', 'refunded'],
    default: 'pending',
    index: true,
  },
  deliveryEmailStatus: {
    type: String,
    enum: ['pending', 'sending', 'sent', 'failed'],
    default: 'pending',
    index: true,
  },
  deliveryEmailSentAt: { type: Date },
  midtransTransactionId: { type: String },
  snapToken: { type: String, select: false },
  snapRedirectUrl: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Purchase', purchaseSchema);
