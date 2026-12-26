-- Migration 001: Initial College NAAC Portal Schema
-- Note: Uses CREATE TABLE IF NOT EXISTS so it is safe to run against a fresh database.
-- Full schema maintained in ../college_naac_portal.sql

CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `filename` VARCHAR(191) NOT NULL UNIQUE,
  `applied_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
