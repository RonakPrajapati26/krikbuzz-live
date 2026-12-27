import mongoose from 'mongoose';

export const User = mongoose.model('User', new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  name: String, hash: String, role: { type: String, default: 'fan' }
}));
// Old balls delete themselves after 2 days, so the free database does not fill up
export const Ball = mongoose.model('Ball', new mongoose.Schema({
  seq: { type: Number, unique: true },
  createdAt: { type: Date, default: Date.now, expires: 172800 }
}, { strict: false, versionKey: false }));

export async function connectDb(uri) {
  if (!uri) throw new Error('MONGODB_URI is missing');
  await mongoose.connect(uri);
  await Promise.all([User.init(), Ball.init()]);
}
