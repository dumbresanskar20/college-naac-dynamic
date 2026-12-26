/**
 * setup-db.js — Full College Database Setup (Schema + Migrations + Optional Admin User + Demo Seed)
 *
 * Usage:
 *   node scripts/setup-db.js          (creates DB/tables, runs migrations, seeds demo data if empty)
 *   node scripts/setup-db.js --fresh  (resets demo records and re-seeds cleanly)
 */
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { initDatabase, db } = require('../src/config/database');
const { seedCollegeData } = require('./seed-college');

async function ensureDemoAdminAccounts() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    const existing = await db.get('SELECT id FROM users WHERE LOWER(email) = LOWER(?)', [adminEmail]);
    if (!existing) {
      const hash = await bcrypt.hash(adminPassword, 12);
      await db.run(
        `INSERT INTO users (email, password_hash, name, role, designation, is_active)
         VALUES (?, ?, ?, 'super_admin', 'Portal Super Administrator', 1)`,
        [adminEmail.toLowerCase(), hash, process.env.ADMIN_NAME || 'College Portal Super Admin']
      );
      console.log(`✅ Created Super Admin from environment configuration: ${adminEmail}`);
    } else {
      console.log(`✓ Admin account already exists: ${adminEmail}`);
    }
  } else {
    console.log('ℹ️  Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env to bootstrap a Super Admin account.');
  }
}

async function runSetup() {
  const reset = process.argv.includes('--fresh');
  await initDatabase();
  await ensureDemoAdminAccounts();
  await seedCollegeData({ reset });
}

if (require.main === module) {
  runSetup()
    .then(() => {
      console.log('🎓 College NAAC Portal database setup complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Database setup error:', err.message);
      process.exit(1);
    });
}

module.exports = { runSetup };
