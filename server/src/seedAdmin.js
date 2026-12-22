require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');

async function seedAdmin() {
  try {
    await connectDB();
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
    let admin = await User.findOne({ email }).select('+password');
    if (admin) {
      admin.role = 'Admin';
      await admin.save();
      console.log('Existing admin account updated');
    } else {
      await User.create({ name: 'Municipal Administrator', email, password: process.env.ADMIN_PASSWORD, role: 'Admin' });
      console.log('Admin account created');
    }
    process.exit(0);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

seedAdmin();
