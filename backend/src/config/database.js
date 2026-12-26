/**
 * database.js — MySQL Connection Pool & Schema Initialization
 *
 * Connects to the separate College NAAC Portal MySQL database (e.g. college_naac_portal)
 * using environment credentials without modifying any existing school database.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const logger = require('../utils/logger');

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = parseInt(process.env.DB_PORT, 10) || 3306;
const DB_NAME = process.env.DB_NAME || 'college_naac_portal';
const DB_USER = process.env.DB_USER || '';
const DB_PASSWORD = process.env.DB_PASSWORD ?? '';

const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true,
  dateStrings: true,
  timezone: '+00:00',
});

const db = {
  type: 'mysql',
  dbName: DB_NAME,
  raw: pool,

  async run(sql, params = []) {
    const [result] = await pool.query(sql, params);
    return {
      lastID: result.insertId,
      changes: result.affectedRows,
    };
  },

  async get(sql, params = []) {
    const [rows] = await pool.query(sql, params);
    return rows && rows.length > 0 ? rows[0] : null;
  },

  async all(sql, params = []) {
    const [rows] = await pool.query(sql, params);
    return rows || [];
  },

  async exec(sql) {
    await pool.query(sql);
  },

  close(callback) {
    pool.end()
      .then(() => {
        logger.info('✅ MySQL connection pool closed cleanly');
        if (callback) callback();
      })
      .catch((err) => {
        logger.error('⚠️ Error closing MySQL pool:', err.message);
        if (callback) callback(err);
      });
  },
};

/**
 * Ensure the configured target database exists when connecting to a local/privileged MySQL server.
 * Falls back gracefully on managed/cPanel hosts where databases are pre-created.
 */
async function ensureDatabaseExists() {
  try {
    const conn = await pool.getConnection();
    conn.release();
    return;
  } catch (err) {
    if (err.code !== 'ER_BAD_DB_ERROR') {
      throw err;
    }
  }

  // Create database safely if missing (e.g., fresh local installation)
  const adminConn = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
  });
  try {
    await adminConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    logger.info(`✅ Created MySQL database '${DB_NAME}'`);
  } finally {
    await adminConn.end();
  }
}

/**
 * Initialize schema, baseline RBAC/frameworks, and initial super admin (if configured via env)
 */
async function initDatabase() {
  try {
    if (!DB_USER || !DB_NAME) {
      throw new Error('DB_USER and DB_NAME must be configured in environment variables.');
    }

    await ensureDatabaseExists();
    const connection = await pool.getConnection();
    connection.release();
    logger.info(`✅ MySQL Database connected: ${DB_NAME}@${DB_HOST}:${DB_PORT}`);

    const schemaPath = path.join(__dirname, '../../database/college_naac_portal.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schemaSql);

    const seedBaselinePath = path.join(__dirname, '../../database/migrations/002_seed_rbac_and_frameworks.sql');
    if (fs.existsSync(seedBaselinePath)) {
      const seedBaselineSql = fs.readFileSync(seedBaselinePath, 'utf8');
      await pool.query(seedBaselineSql);
    }

    logger.info('✅ MySQL Schema & RBAC baseline verified successfully');

    // Auto-seed initial Super Admin ONLY if users table is empty AND env credentials are supplied
    const [users] = await pool.query('SELECT COUNT(*) AS count FROM users');
    if (users[0].count === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const bcrypt = require('bcryptjs');
      const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
      await pool.query(
        'INSERT INTO users (email, password_hash, name, role, designation, is_active) VALUES (?, ?, ?, ?, ?, 1)',
        [process.env.ADMIN_EMAIL.trim().toLowerCase(), hash, 'Portal Super Admin', 'super_admin', 'System Administrator']
      );
      logger.info(`✅ Initial super_admin created for ${process.env.ADMIN_EMAIL}`);
    }
  } catch (err) {
    logger.error('❌ Failed to initialize MySQL database:', err.message);
    throw err;
  }
}

module.exports = { db, initDatabase };
