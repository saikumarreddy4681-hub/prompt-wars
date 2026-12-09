require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

const parseArg = (flag) => {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
};

const ensureEnvAdmin = async ({
  name = process.env.ADMIN_NAME || 'Project Administrator',
  email = process.env.ADMIN_EMAIL || '',
  password = process.env.ADMIN_PASSWORD || '',
} = {}) => {
  const cleanEmail = String(email).trim().toLowerCase();
  if (!cleanEmail || !password) return null;

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) {
    if (existing.role === 'admin') {
      return { status: 'exists', user: existing };
    }
    return { status: 'conflict', email: cleanEmail };
  }

  const admin = await User.create({
    name: String(name).trim(),
    email: cleanEmail,
    password,
    role: 'admin',
    registrationNumber: 'ADM-AURORA-01',
    department: 'Campus Security & Lost-Found Administration',
    yearOfStudy: 'Staff',
    isActive: true,
    isDemo: false,
    contactInfo: {
      campusId: 'ADM-AURORA-01',
      department: 'Campus Security & Lost-Found Administration',
      preferredContact: 'email',
    },
  });

  return { status: 'created', user: admin };
};

const createAdmin = async () => {
  const name = (parseArg('--name') || process.env.ADMIN_NAME || 'Project Administrator').trim();
  const email = (parseArg('--email') || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = parseArg('--password') || process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables (or --email/--password) are required.');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('Error: ADMIN_PASSWORD must be at least 8 characters long.');
    process.exit(1);
  }

  await connectDB();

  try {
    const result = await ensureEnvAdmin({ name, email, password });
    if (result?.status === 'exists') {
      console.log(`Administrator account already exists for ${email} (no duplicate created).`);
    } else if (result?.status === 'conflict') {
      console.error(`Error: A non-admin account already exists with email ${email}. Refusing to overwrite.`);
      process.exitCode = 1;
    } else if (result?.status === 'created') {
      console.log(`Administrator created successfully: ${result.user.email} (ID: ${result.user._id})`);
    }
  } finally {
    await disconnectDB();
  }
};

if (require.main === module) {
  createAdmin().catch((err) => {
    console.error('Failed to create administrator:', err.message);
    process.exit(1);
  });
}

module.exports = { createAdmin, ensureEnvAdmin };
