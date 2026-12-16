import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './app.js';

const { MONGO_URI, PORT = 5000 } = process.env;

try {
  if (!MONGO_URI) throw new Error('MONGO_URI is missing. Copy .env.example to .env');
  await mongoose.connect(MONGO_URI);
  app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
} catch (error) {
  console.error('Startup failed:', error.message);
  process.exit(1);
}
