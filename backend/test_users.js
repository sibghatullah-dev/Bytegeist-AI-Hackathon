import mongoose from 'mongoose';
import 'dotenv/config';
import { connectDB } from './src/config/db.js';
import { User, Comment } from './src/models/index.js';

async function test() {
  await connectDB(process.env.MONGO_URI);
  
  const users = await User.find({}, 'name email role');
  console.log('--- USERS ---');
  users.forEach(u => console.log(`${u._id} | ${u.name} | ${u.email} | ${u.role}`));
  
  const comments = await Comment.find().populate('author', 'name role');
  console.log('\n--- COMMENTS ---');
  comments.forEach(c => console.log(`${c._id} | Author: ${c.author?.name} (${c.author?.role}) | Body: ${c.body}`));
  
  await mongoose.disconnect();
}

test().catch(console.error);
