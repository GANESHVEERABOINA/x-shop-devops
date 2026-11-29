import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 1 },
  image: { type: Array, required: true },
  category: { type: String, required: true, trim: true },
  subCategory: { type: String, required: true, trim: true },
  sizes: { type: Array, required: true },
  bestseller: { type: Boolean, default: false },
  soldOut: { type: Boolean, default: false },
  date: { type: Number, required: true },
});

productSchema.index({ category: 1, subCategory: 1 });
productSchema.index({ date: -1 });

const productModel = mongoose.models.product || mongoose.model('product', productSchema);

export default productModel;
