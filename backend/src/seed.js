import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Department, User, Announcement } from './models/index.js';

const SEED_PASSWORD = 'Demo@1234';

const departments = [
  {
    name: 'Department of Infrastructure',
    code: 'INF',
    description: 'Roads, utilities, waste management, public works.',
  },
  {
    name: 'Department of Permits & Licensing',
    code: 'PRM',
    description: 'Construction permits, event permits, business license renewals.',
  },
  {
    name: 'Department of Public Safety',
    code: 'SAF',
    description: 'Emergency reporting, incident tracking, public safety response.',
  },
];

async function ensureUser({ name, email, role, departmentCode, staffId, twoFactorEnabled }) {
  const departmentDoc = departmentCode
    ? await Department.findOne({ code: departmentCode })
    : null;
  let user = await User.findOne({ email });
  if (!user) {
    user = new User({
      name,
      email,
      role,
      department: departmentDoc ? departmentDoc._id : null,
      staffId: staffId || null,
      isVerified: true,
      twoFactorEnabled: !!twoFactorEnabled,
    });
    await user.setPassword(SEED_PASSWORD);
    await user.save();
    console.log(`[seed] created user ${email} (${role})`);
  } else {
    console.log(`[seed] user ${email} already exists, skipping`);
  }
  return user;
}

async function run() {
  await connectDB(process.env.MONGO_URI);

  console.log('[seed] upserting departments...');
  for (const dept of departments) {
    await Department.updateOne(
      { code: dept.code },
      { $set: dept },
      { upsert: true }
    );
  }

  console.log('[seed] creating users...');
  const superAdmin = await ensureUser({
    name: 'Super Admin',
    email: 'super.admin@gmail.com',
    role: 'super_admin',
    twoFactorEnabled: true,
  });

  await ensureUser({
    name: 'Infra Admin',
    email: 'admin.infra@gmail.com',
    role: 'dept_admin',
    departmentCode: 'INF',
    twoFactorEnabled: true,
  });
  await ensureUser({
    name: 'Permits Admin',
    email: 'admin.permits@gmail.com',
    role: 'dept_admin',
    departmentCode: 'PRM',
    twoFactorEnabled: true,
  });
  await ensureUser({
    name: 'Safety Admin',
    email: 'admin.safety@gmail.com',
    role: 'dept_admin',
    departmentCode: 'SAF',
    twoFactorEnabled: true,
  });

  await ensureUser({
    name: 'Infra Staff',
    email: 'staff.infra@gmail.com',
    role: 'staff',
    departmentCode: 'INF',
    staffId: 'STF-INF-001',
  });
  await ensureUser({
    name: 'Permits Staff',
    email: 'staff.permits@gmail.com',
    role: 'staff',
    departmentCode: 'PRM',
    staffId: 'STF-PRM-001',
  });
  await ensureUser({
    name: 'Safety Staff',
    email: 'staff.safety@gmail.com',
    role: 'staff',
    departmentCode: 'SAF',
    staffId: 'STF-SAF-001',
  });

  await ensureUser({
    name: 'Aisha Khan',
    email: 'aisha.resident@gmail.com',
    role: 'resident',
  });
  await ensureUser({
    name: 'Omar Siddiqui',
    email: 'omar.resident@gmail.com',
    role: 'resident',
  });

  console.log('[seed] seeding sample announcement...');
  const announcementExists = await Announcement.findOne({ title: 'Welcome to CivicConnect' });
  if (!announcementExists) {
    await Announcement.create({
      title: 'Welcome to CivicConnect',
      body: 'Submit civic requests, apply for permits, and stay informed about your city. This portal is your single gateway to city services.',
      priority: 'normal',
      publishedBy: superAdmin._id,
      publishedAt: new Date(),
    });
    console.log('[seed] sample announcement created');
  }

  console.log('\n[seed] ✓ done.');
  console.log('\nSeed login credentials (password for ALL accounts): ' + SEED_PASSWORD);
  console.log('  super.admin@gmail.com      (super_admin)');
  console.log('  admin.infra@gmail.com      (dept_admin, INF)');
  console.log('  admin.permits@gmail.com    (dept_admin, PRM)');
  console.log('  admin.safety@gmail.com     (dept_admin, SAF)');
  console.log('  staff.infra@gmail.com      (staff, INF)');
  console.log('  staff.permits@gmail.com    (staff, PRM)');
  console.log('  staff.safety@gmail.com     (staff, SAF)');
  console.log('  aisha.resident@gmail.com        (resident)');
  console.log('  omar.resident@gmail.com         (resident)');

  await mongoose.connection.close();
  process.exit(0);
}

run().catch(async (err) => {
  console.error('[seed] failed:', err);
  await mongoose.connection.close();
  process.exit(1);
});
