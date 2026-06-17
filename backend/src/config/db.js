import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) throw new Error('MONGO_URI is not set');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[db] connected to MongoDB');
}

mongoose.connection.on('error', (err) => {
  console.error('[db] connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('[db] disconnected');
});
