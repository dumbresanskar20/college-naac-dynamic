/**
 * ecosystem.config.js — PM2 Process Manager Configuration for College NAAC Portal
 */
module.exports = {
  apps: [
    {
      name: 'college-naac-backend',
      script: 'server.js',
      instances: 'max',
      exec_mode: 'cluster',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 5000,
      max_memory_restart: '350M',
      watch: false,
      ignore_watch: ['node_modules', 'logs', 'uploads', 'private_uploads', '.git'],
      log_file: './logs/pm2-combined.log',
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      env: {
        NODE_ENV: 'development',
        PORT: 5000,
      },
      env_staging: {
        NODE_ENV: 'staging',
        PORT: 5000,
        LOG_LEVEL: 'debug',
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 5000,
        LOG_LEVEL: 'info',
        REQUEST_TIMEOUT_MS: 30000,
        CACHE_MAX_AGE: 300,
      },
    },
  ],
};
