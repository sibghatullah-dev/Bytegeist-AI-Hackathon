import mongoose from 'mongoose';
import 'dotenv/config';
import { connectDB } from './src/config/db.js';
import { Comment, Request } from './src/models/index.js';

async function test() {
  await connectDB(process.env.MONGO_URI);
  
  // Find a request
  const req = await Request.findOne();
  if (!req) return console.log('No requests');
  
  // Find comments for this request
  const allComments = await Comment.find({ request: req._id });
  console.log('All comments:', allComments.map(c => ({ id: c._id, isInternal: c.isInternal })));
  
  const falseComments = await Comment.find({ request: req._id, isInternal: false });
  console.log('isInternal: false ->', falseComments.map(c => ({ id: c._id, isInternal: c.isInternal })));

  const neTrueComments = await Comment.find({ request: req._id, isInternal: { $ne: true } });
  console.log('isInternal: { $ne: true } ->', neTrueComments.map(c => ({ id: c._id, isInternal: c.isInternal })));
  
  await mongoose.disconnect();
}

test().catch(console.error);
