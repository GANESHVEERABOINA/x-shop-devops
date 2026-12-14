import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    cartData: { type: Object, default: {} },
    wishlist: { type: [String], default: [] },
    addresses: { type: Array, default: [] },
  },
  { minimize: false }
);

const userModel = mongoose.models.user || mongoose.model('user', userSchema);
export default userModel;
