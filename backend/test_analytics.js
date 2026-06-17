import mongoose from 'mongoose';
import 'dotenv/config';
import { connectDB } from './src/config/db.js';
import { Request } from './src/models/index.js';

async function test() {
  await connectDB(process.env.MONGO_URI);
  
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 30);
  const toISO = (d) => d.toISOString().slice(0, 10);
  
  const startDate = toISO(start);
  const endDate = toISO(end);
  console.log(`Testing range: ${startDate} to ${endDate}`);

  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) range.$lte = new Date(endDate);

  const filter = { createdAt: range };
  console.log('Filter:', filter);
  
  const count = await Request.countDocuments(filter);
  console.log('Count with strict new Date(endDate):', count);
  
  const rangeFixed = {};
  if (startDate) rangeFixed.$gte = new Date(startDate);
  if (endDate) {
    const d = new Date(endDate);
    d.setUTCHours(23, 59, 59, 999);
    rangeFixed.$lte = d;
  }
  const countFixed = await Request.countDocuments({ createdAt: rangeFixed });
  console.log('Count with fixed end date:', countFixed);

  const total = await Request.countDocuments({});
  console.log('Total in DB:', total);

  await mongoose.disconnect();
}

test().catch(console.error);
