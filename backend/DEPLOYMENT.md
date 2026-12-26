# Installation & Deployment Guide — College NAAC Portal

## 1. Prerequisites
- **Node.js** 18+ (tested on Node.js 26)
- **MySQL** 5.7+ / 8.0+ / MariaDB 10.3+
- Optional: **Cloudinary** account (portal automatically uses local `backend/uploads/` and `backend/private_uploads/` when Cloudinary env variables are left empty)

## 2. Environment Setup
1. Copy `backend/.env.example` to `backend/.env`:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Configure dedicated MySQL database credentials (do NOT reuse or overwrite any school database):
   - `DB_NAME=college_naac_portal`
   - Set a strong random `JWT_SECRET` (at least 32 characters in production).
   - Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` temporarily for initial setup if no admin exists yet.
   - Set `ALLOWED_ORIGINS` and `FRONTEND_URL` to your domain.

## 3. Database Installation, Migrations & Demonstration Seed
From `backend/`:
```bash
npm install
npm run db:setup       # Creates college_naac_portal DB, runs migrations, bootstraps Super Admin (from .env), seeds demo data
# Or reset demo data cleanly:
node scripts/setup-db.js --fresh
```
SQL scripts are also available for manual import:
- Full schema: `backend/database/college_naac_portal.sql`
- Incremental migrations: `backend/database/migrations/*.sql` (tracked in `_migrations`)

## 4. Running Locally
From `backend/`:
```bash
npm start              # Runs Express serving BOTH /api/* and frontend HTML/CSS/JS on http://localhost:5000
```
- Public Portal: `http://localhost:5000/`
- Admin Dashboard: `http://localhost:5000/admin` (or `http://localhost:5000/admin.html`)

## 5. Production & cPanel / Apache Deployment
- **PM2:** Run `npm run start:prod` using `backend/ecosystem.config.js` (`college-naac-backend`).
- **cPanel Node.js Selector:** Point application startup file to `backend/server.js` (Phusion Passenger auto-binds; `server.js` detects `PhusionPassenger`).
- **Split Hosting (Apache frontend + Node API proxy):** Ensure `frontend/.htaccess` routes `/api/*` and `/uploads/*` appropriately to the Node backend, and NEVER expose `backend/private_uploads/` via any public web directory.
