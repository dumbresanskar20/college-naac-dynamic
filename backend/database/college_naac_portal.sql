-- ============================================================
-- Database: college_naac_portal
-- NAAC-Supported Dynamic College Website Portal
-- Compatible with MySQL 5.7+, MySQL 8.0+, MariaDB 10.3+
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- ============================================================
-- 1. SECURITY & RBAC TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(60) NOT NULL UNIQUE,
  `name` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `is_system` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `permissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `slug` VARCHAR(100) NOT NULL UNIQUE,
  `module` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `role_permissions` (
  `role_id` INT NOT NULL,
  `permission_id` INT NOT NULL,
  PRIMARY KEY (`role_id`, `permission_id`),
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rp_perm` FOREIGN KEY (`permission_id`) REFERENCES `permissions`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL DEFAULT 'Portal User',
  `role` VARCHAR(50) NOT NULL DEFAULT 'super_admin',
  `department_id` INT DEFAULT NULL,
  `designation` VARCHAR(150) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `last_login_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_users_role` (`role`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` INT DEFAULT NULL,
  `user_email` VARCHAR(191) DEFAULT NULL,
  `user_role` VARCHAR(50) DEFAULT NULL,
  `action` VARCHAR(50) NOT NULL,
  `module` VARCHAR(100) NOT NULL,
  `entity_id` VARCHAR(100) DEFAULT NULL,
  `summary` VARCHAR(500) NOT NULL,
  `details_json` LONGTEXT DEFAULT NULL,
  `ip_address` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_audit_module` (`module`, `created_at`),
  KEY `idx_audit_user` (`user_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 2. ACADEMIC MANAGEMENT TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS `departments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(200) NOT NULL,
  `code` VARCHAR(40) NOT NULL UNIQUE,
  `slug` VARCHAR(191) NOT NULL UNIQUE,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `establishment_year` VARCHAR(20) DEFAULT NULL,
  `hod_name` VARCHAR(200) DEFAULT NULL,
  `hod_photo_url` TEXT DEFAULT NULL,
  `hod_cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `hod_message` TEXT DEFAULT NULL,
  `vision` TEXT DEFAULT NULL,
  `mission` TEXT DEFAULT NULL,
  `contact_info` VARCHAR(255) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `status` VARCHAR(40) DEFAULT 'active',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_dept_order` (`is_active`, `order_num`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `programmes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `slug` VARCHAR(191) NOT NULL UNIQUE,
  `department_id` INT DEFAULT NULL,
  `programme_type` VARCHAR(40) NOT NULL DEFAULT 'UG',
  `degree_type` VARCHAR(80) DEFAULT NULL,
  `duration` VARCHAR(80) DEFAULT NULL,
  `semesters_count` INT DEFAULT 6,
  `eligibility` TEXT DEFAULT NULL,
  `intake_capacity` INT DEFAULT 60,
  `description` TEXT DEFAULT NULL,
  `career_opportunities` TEXT DEFAULT NULL,
  `fee_info` VARCHAR(255) DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `syllabus_url` TEXT DEFAULT NULL,
  `syllabus_public_id` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `status` VARCHAR(40) DEFAULT 'active',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_prog_type` (`programme_type`, `is_active`),
  KEY `idx_prog_dept` (`department_id`),
  CONSTRAINT `fk_prog_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `academic_years` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `year_label` VARCHAR(40) NOT NULL UNIQUE,
  `start_date` VARCHAR(30) DEFAULT NULL,
  `end_date` VARCHAR(30) DEFAULT NULL,
  `is_current` TINYINT(1) DEFAULT 0,
  `status` VARCHAR(40) DEFAULT 'active',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `semesters` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `semester_number` INT NOT NULL DEFAULT 1,
  `programme_type` VARCHAR(40) DEFAULT 'UG',
  `academic_year_id` INT DEFAULT NULL,
  `term_label` VARCHAR(40) DEFAULT 'Odd',
  `start_date` VARCHAR(30) DEFAULT NULL,
  `end_date` VARCHAR(30) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_sem_year` FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faculty` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `designation` VARCHAR(255) NOT NULL,
  `staff_category` VARCHAR(40) NOT NULL DEFAULT 'teaching',
  `department_id` INT DEFAULT NULL,
  `department` VARCHAR(150) DEFAULT NULL,
  `qualification` VARCHAR(255) DEFAULT NULL,
  `specialization` VARCHAR(255) DEFAULT NULL,
  `teaching_experience` VARCHAR(100) DEFAULT NULL,
  `industry_experience` VARCHAR(100) DEFAULT NULL,
  `research_experience` VARCHAR(100) DEFAULT NULL,
  `experience` VARCHAR(100) DEFAULT NULL,
  `biography` TEXT DEFAULT NULL,
  `research_interests` TEXT DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `profile_doc_url` TEXT DEFAULT NULL,
  `profile_doc_public_id` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `status` VARCHAR(40) DEFAULT 'active',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_faculty_dept` (`department_id`, `staff_category`, `is_active`),
  KEY `idx_faculty_order` (`is_active`, `order_num`),
  CONSTRAINT `fk_faculty_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `academic_documents` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `doc_type` VARCHAR(60) NOT NULL DEFAULT 'syllabus',
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `programme_id` INT DEFAULT NULL,
  `programme_name` VARCHAR(150) DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `semester` VARCHAR(60) DEFAULT NULL,
  `category` VARCHAR(80) DEFAULT NULL,
  `event_date` VARCHAR(50) DEFAULT NULL,
  `exam_type` VARCHAR(80) DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `file_size` INT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_acad_docs_type` (`doc_type`, `is_active`),
  KEY `idx_acad_docs_dept` (`department_id`, `programme_id`),
  CONSTRAINT `fk_acad_docs_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_acad_docs_prog` FOREIGN KEY (`programme_id`) REFERENCES `programmes`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. WEBSITE CONTENT & INSTITUTIONAL PROFILE TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS `homepage_banners` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `badge_text` VARCHAR(120) DEFAULT NULL,
  `title` VARCHAR(255) NOT NULL,
  `subtitle` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `primary_cta_label` VARCHAR(80) DEFAULT NULL,
  `primary_cta_url` VARCHAR(255) DEFAULT NULL,
  `secondary_cta_label` VARCHAR(80) DEFAULT NULL,
  `secondary_cta_url` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_banners_active` (`is_active`, `order_num`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `content` TEXT NOT NULL,
  `category` VARCHAR(60) DEFAULT 'general',
  `priority` VARCHAR(50) DEFAULT 'medium',
  `expires_at` VARCHAR(50) DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_announcements_active` (`is_active`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ticker_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `text` TEXT NOT NULL,
  `link` VARCHAR(500) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_ticker_active` (`is_active`, `order_num`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `upcoming_events` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `type` VARCHAR(50) DEFAULT 'general',
  `department_id` INT DEFAULT NULL,
  `event_date` VARCHAR(50) NOT NULL,
  `event_time` VARCHAR(50) DEFAULT NULL,
  `venue` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_events_active` (`is_active`, `event_date`),
  CONSTRAINT `fk_events_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `principal_messages` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `principal_name` VARCHAR(255) NOT NULL,
  `qualification` VARCHAR(255) DEFAULT NULL,
  `designation` VARCHAR(150) DEFAULT 'Principal',
  `photo_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `title` VARCHAR(255) DEFAULT NULL,
  `quote` TEXT DEFAULT NULL,
  `message` LONGTEXT NOT NULL,
  `tenure_from` VARCHAR(50) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `governing_body` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `designation` VARCHAR(255) NOT NULL,
  `member_group` VARCHAR(60) NOT NULL DEFAULT 'governing_body',
  `organization_role` VARCHAR(255) DEFAULT NULL,
  `qualification` VARCHAR(255) DEFAULT NULL,
  `bio` TEXT DEFAULT NULL,
  `photo_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_gov_group` (`member_group`, `is_active`, `order_num`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `institutional_milestones` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `year_label` VARCHAR(50) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `category` VARCHAR(80) DEFAULT 'milestone',
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `gallery` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'campus',
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `images_json` LONGTEXT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_gallery_cat` (`category`, `is_active`),
  CONSTRAINT `fk_gallery_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `circulars_holidays` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `type` VARCHAR(50) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `event_date` VARCHAR(50) DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. NAAC ACCREDITATION TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS `accreditation_frameworks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `code` VARCHAR(60) NOT NULL UNIQUE,
  `version` VARCHAR(60) DEFAULT NULL,
  `institution_type` VARCHAR(120) DEFAULT 'Affiliated College',
  `description` TEXT DEFAULT NULL,
  `is_default` TINYINT(1) DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `accreditation_cycles` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `framework_id` INT NOT NULL,
  `cycle_name` VARCHAR(120) NOT NULL,
  `cycle_number` INT DEFAULT 1,
  `accreditation_status` VARCHAR(100) DEFAULT 'Preparation / Self-Assessment',
  `grade_or_level` VARCHAR(120) DEFAULT NULL,
  `cgpa` VARCHAR(40) DEFAULT NULL,
  `accreditation_date` VARCHAR(50) DEFAULT NULL,
  `validity_period` VARCHAR(120) DEFAULT NULL,
  `remarks` TEXT DEFAULT NULL,
  `is_current` TINYINT(1) DEFAULT 0,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_cycle_fw` FOREIGN KEY (`framework_id`) REFERENCES `accreditation_frameworks`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `naac_criteria` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `framework_id` INT NOT NULL,
  `criterion_number` INT NOT NULL,
  `criterion_code` VARCHAR(30) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `short_name` VARCHAR(120) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `weightage` VARCHAR(50) DEFAULT NULL,
  `display_order` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_naac_crit_fw` (`framework_id`, `display_order`),
  CONSTRAINT `fk_crit_fw` FOREIGN KEY (`framework_id`) REFERENCES `accreditation_frameworks`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `naac_key_indicators` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `criterion_id` INT NOT NULL,
  `indicator_code` VARCHAR(40) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `display_order` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_ki_crit` (`criterion_id`, `display_order`),
  CONSTRAINT `fk_ki_crit` FOREIGN KEY (`criterion_id`) REFERENCES `naac_criteria`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `naac_metrics` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `framework_id` INT NOT NULL,
  `cycle_id` INT DEFAULT NULL,
  `criterion_id` INT NOT NULL,
  `key_indicator_id` INT DEFAULT NULL,
  `metric_number` VARCHAR(60) NOT NULL,
  `metric_title` VARCHAR(500) NOT NULL,
  `metric_type` VARCHAR(20) DEFAULT 'QnM',
  `metric_description` TEXT DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `department_id` INT DEFAULT NULL,
  `coordinator_name` VARCHAR(200) DEFAULT NULL,
  `external_links_json` TEXT DEFAULT NULL,
  `supporting_docs_json` LONGTEXT DEFAULT NULL,
  `internal_status` VARCHAR(40) DEFAULT 'draft',
  `publication_status` VARCHAR(40) DEFAULT 'published',
  `display_order` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_metrics_filter` (`framework_id`, `cycle_id`, `criterion_id`, `publication_status`),
  CONSTRAINT `fk_metric_fw` FOREIGN KEY (`framework_id`) REFERENCES `accreditation_frameworks`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_metric_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `accreditation_cycles`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_metric_crit` FOREIGN KEY (`criterion_id`) REFERENCES `naac_criteria`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_metric_ki` FOREIGN KEY (`key_indicator_id`) REFERENCES `naac_key_indicators`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_metric_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `naac_reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `report_type` VARCHAR(30) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `cycle_id` INT DEFAULT NULL,
  `criterion_id` INT DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `submission_year` VARCHAR(40) DEFAULT NULL,
  `publication_date` VARCHAR(40) DEFAULT NULL,
  `summary` TEXT DEFAULT NULL,
  `aggregate_metrics_json` LONGTEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `external_url` VARCHAR(500) DEFAULT NULL,
  `visibility` VARCHAR(30) DEFAULT 'public',
  `publication_status` VARCHAR(40) DEFAULT 'published',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_naac_reports_type` (`report_type`, `publication_status`, `visibility`),
  CONSTRAINT `fk_report_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `accreditation_cycles`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_report_crit` FOREIGN KEY (`criterion_id`) REFERENCES `naac_criteria`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `accreditation_certificates` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `authority` VARCHAR(255) NOT NULL DEFAULT 'NAAC',
  `cycle_id` INT DEFAULT NULL,
  `cycle_label` VARCHAR(100) DEFAULT NULL,
  `grade_or_level` VARCHAR(100) DEFAULT NULL,
  `cgpa` VARCHAR(40) DEFAULT NULL,
  `accreditation_date` VARCHAR(50) DEFAULT NULL,
  `validity_period` VARCHAR(120) DEFAULT NULL,
  `certificate_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `remarks` TEXT DEFAULT NULL,
  `publication_status` VARCHAR(40) DEFAULT 'published',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_cert_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `accreditation_cycles`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. DOCUMENT MANAGEMENT TABLES (Needed before naac_documents FK)
-- ============================================================

CREATE TABLE IF NOT EXISTS `document_categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(150) NOT NULL,
  `slug` VARCHAR(120) NOT NULL UNIQUE,
  `description` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documents` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `document_key` VARCHAR(100) NOT NULL UNIQUE,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `category_id` INT DEFAULT NULL,
  `category_slug` VARCHAR(120) DEFAULT 'general',
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `department_id` INT DEFAULT NULL,
  `cycle_id` INT DEFAULT NULL,
  `criterion_id` INT DEFAULT NULL,
  `metric_id` INT DEFAULT NULL,
  `file_url` TEXT NOT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `file_name` VARCHAR(255) DEFAULT NULL,
  `mime_type` VARCHAR(150) DEFAULT NULL,
  `file_size` INT DEFAULT NULL,
  `version_number` INT DEFAULT 1,
  `visibility` VARCHAR(30) DEFAULT 'public',
  `publication_status` VARCHAR(40) DEFAULT 'published',
  `uploaded_by` INT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_docs_filters` (`category_slug`, `academic_year`, `visibility`, `publication_status`),
  KEY `idx_docs_naac` (`cycle_id`, `criterion_id`, `metric_id`),
  CONSTRAINT `fk_doc_cat` FOREIGN KEY (`category_id`) REFERENCES `document_categories`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_doc_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_doc_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `accreditation_cycles`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_doc_crit` FOREIGN KEY (`criterion_id`) REFERENCES `naac_criteria`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_doc_metric` FOREIGN KEY (`metric_id`) REFERENCES `naac_metrics`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `document_versions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `document_id` INT NOT NULL,
  `version_number` INT NOT NULL,
  `file_url` TEXT NOT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `file_name` VARCHAR(255) DEFAULT NULL,
  `mime_type` VARCHAR(150) DEFAULT NULL,
  `file_size` INT DEFAULT NULL,
  `change_notes` VARCHAR(500) DEFAULT NULL,
  `uploaded_by` INT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_doc_ver` (`document_id`, `version_number`),
  CONSTRAINT `fk_doc_ver_doc` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `document_relationships` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `document_id` INT NOT NULL,
  `entity_type` VARCHAR(80) NOT NULL,
  `entity_id` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_doc_rel_entity` (`entity_type`, `entity_id`),
  CONSTRAINT `fk_doc_rel_doc` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `naac_documents` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `metric_id` INT DEFAULT NULL,
  `criterion_id` INT DEFAULT NULL,
  `cycle_id` INT DEFAULT NULL,
  `department_id` INT DEFAULT NULL,
  `document_id` INT DEFAULT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `external_url` VARCHAR(500) DEFAULT NULL,
  `visibility` VARCHAR(30) DEFAULT 'public',
  `publication_status` VARCHAR(40) DEFAULT 'published',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_naac_docs_pub` (`criterion_id`, `cycle_id`, `visibility`, `publication_status`),
  CONSTRAINT `fk_ndoc_metric` FOREIGN KEY (`metric_id`) REFERENCES `naac_metrics`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ndoc_crit` FOREIGN KEY (`criterion_id`) REFERENCES `naac_criteria`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ndoc_cycle` FOREIGN KEY (`cycle_id`) REFERENCES `accreditation_cycles`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ndoc_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_ndoc_doc` FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 6. IQAC MANAGEMENT TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS `iqac_members` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `photo_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `designation` VARCHAR(200) NOT NULL,
  `department` VARCHAR(150) DEFAULT NULL,
  `iqac_role` VARCHAR(120) NOT NULL,
  `appointment_date` VARCHAR(40) DEFAULT NULL,
  `tenure` VARCHAR(80) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `status` VARCHAR(40) DEFAULT 'active',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `iqac_meetings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `meeting_date` VARCHAR(40) NOT NULL,
  `academic_year` VARCHAR(40) NOT NULL,
  `venue` VARCHAR(200) DEFAULT NULL,
  `agenda` TEXT DEFAULT NULL,
  `participants` TEXT DEFAULT NULL,
  `notice_url` TEXT DEFAULT NULL,
  `notice_public_id` VARCHAR(255) DEFAULT NULL,
  `supporting_doc_url` TEXT DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `iqac_minutes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `meeting_id` INT DEFAULT NULL,
  `title` VARCHAR(255) NOT NULL,
  `meeting_date` VARCHAR(40) DEFAULT NULL,
  `academic_year` VARCHAR(40) NOT NULL,
  `minutes_summary` TEXT DEFAULT NULL,
  `decisions` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_min_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `iqac_meetings`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `iqac_action_reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `meeting_id` INT DEFAULT NULL,
  `academic_year` VARCHAR(40) NOT NULL,
  `action_item` VARCHAR(500) NOT NULL,
  `responsible_department` VARCHAR(150) DEFAULT NULL,
  `target_date` VARCHAR(40) DEFAULT NULL,
  `completion_date` VARCHAR(40) DEFAULT NULL,
  `progress_status` VARCHAR(40) DEFAULT 'completed',
  `remarks` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_atr_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `iqac_meetings`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `iqac_activities` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `activity_date` VARCHAR(40) NOT NULL,
  `category` VARCHAR(80) DEFAULT 'Workshop',
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `outcomes` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `images_json` LONGTEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `doc_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `best_practices` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `objectives` TEXT DEFAULT NULL,
  `context` TEXT DEFAULT NULL,
  `practice_description` TEXT DEFAULT NULL,
  `evidence_of_success` TEXT DEFAULT NULL,
  `challenges` TEXT DEFAULT NULL,
  `resources_required` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `images_json` LONGTEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `doc_public_id` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `institutional_distinctiveness` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `institutional_priority` VARCHAR(255) DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `objectives` TEXT DEFAULT NULL,
  `activities` TEXT DEFAULT NULL,
  `outcomes` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `images_json` LONGTEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `doc_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `audit_type` VARCHAR(80) NOT NULL DEFAULT 'Academic Audit',
  `academic_year` VARCHAR(40) NOT NULL,
  `audit_date` VARCHAR(40) DEFAULT NULL,
  `auditors` VARCHAR(255) DEFAULT NULL,
  `summary` TEXT DEFAULT NULL,
  `recommendations` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 7. RESEARCH & COLLABORATIONS TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS `research_publications` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(500) NOT NULL,
  `authors` VARCHAR(500) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `publication_type` VARCHAR(80) DEFAULT 'Journal Article',
  `journal_or_conference` VARCHAR(255) DEFAULT NULL,
  `publication_year` VARCHAR(20) NOT NULL,
  `doi` VARCHAR(150) DEFAULT NULL,
  `publication_link` VARCHAR(500) DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_pub_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `research_projects` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(350) NOT NULL,
  `principal_investigator` VARCHAR(200) NOT NULL,
  `co_investigators` VARCHAR(255) DEFAULT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `funding_agency` VARCHAR(200) DEFAULT NULL,
  `funding_amount` VARCHAR(100) DEFAULT NULL,
  `start_date` VARCHAR(40) DEFAULT NULL,
  `end_date` VARCHAR(40) DEFAULT NULL,
  `project_status` VARCHAR(40) DEFAULT 'ongoing',
  `summary` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_proj_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `research_grants` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(350) NOT NULL,
  `recipient_name` VARCHAR(200) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `granting_agency` VARCHAR(200) NOT NULL,
  `grant_type` VARCHAR(80) DEFAULT 'Research Grant',
  `amount` VARCHAR(100) DEFAULT NULL,
  `sanction_year` VARCHAR(30) DEFAULT NULL,
  `duration` VARCHAR(80) DEFAULT NULL,
  `status` VARCHAR(40) DEFAULT 'sanctioned',
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_grant_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `patents` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(350) NOT NULL,
  `inventors` VARCHAR(350) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `application_number` VARCHAR(120) DEFAULT NULL,
  `filing_date` VARCHAR(40) DEFAULT NULL,
  `grant_date` VARCHAR(40) DEFAULT NULL,
  `patent_status` VARCHAR(40) DEFAULT 'filed',
  `summary` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_patent_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `research_activities` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `activity_type` VARCHAR(80) DEFAULT 'Workshop',
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `activity_date` VARCHAR(40) DEFAULT NULL,
  `resource_person` VARCHAR(200) DEFAULT NULL,
  `participants_count` INT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `outcomes` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `doc_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_ract_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `mou_collaborations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `organization_name` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `collaboration_type` VARCHAR(80) DEFAULT 'Academic',
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `signing_date` VARCHAR(40) DEFAULT NULL,
  `validity` VARCHAR(80) DEFAULT NULL,
  `objectives` TEXT DEFAULT NULL,
  `activities` TEXT DEFAULT NULL,
  `outcomes` TEXT DEFAULT NULL,
  `mou_doc_url` TEXT DEFAULT NULL,
  `mou_doc_public_id` VARCHAR(255) DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `images_json` LONGTEXT DEFAULT NULL,
  `status` VARCHAR(40) DEFAULT 'active',
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_mou_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 8. PLACEMENTS, STUDENT SUPPORT, COMMITTEES, INFRASTRUCTURE
-- ============================================================

CREATE TABLE IF NOT EXISTS `recruiters` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `company_name` VARCHAR(255) NOT NULL,
  `industry_sector` VARCHAR(120) DEFAULT NULL,
  `website` VARCHAR(255) DEFAULT NULL,
  `logo_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `hiring_roles` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `placements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `academic_year` VARCHAR(40) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `programme_name` VARCHAR(150) NOT NULL,
  `students_eligible` INT DEFAULT 0,
  `students_placed` INT NOT NULL DEFAULT 0,
  `highest_package` VARCHAR(60) DEFAULT NULL,
  `average_package` VARCHAR(60) DEFAULT NULL,
  `median_package` VARCHAR(60) DEFAULT NULL,
  `recruiter_names` TEXT DEFAULT NULL,
  `report_url` TEXT DEFAULT NULL,
  `report_public_id` VARCHAR(255) DEFAULT NULL,
  `confidential_notes` TEXT DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_place_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `training_activities` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(80) DEFAULT 'Technical',
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `activity_date` VARCHAR(40) DEFAULT NULL,
  `trainer_name` VARCHAR(200) DEFAULT NULL,
  `participants_count` INT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `outcomes` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `internships` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `organization_name` VARCHAR(255) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `programme_name` VARCHAR(150) DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `duration` VARCHAR(80) DEFAULT NULL,
  `stipend_info` VARCHAR(120) DEFAULT NULL,
  `students_count` INT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `apply_link` VARCHAR(500) DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `status` VARCHAR(40) DEFAULT 'open',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_intern_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `scholarships` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `provider_type` VARCHAR(80) DEFAULT 'Government',
  `eligibility` TEXT DEFAULT NULL,
  `benefit_amount` VARCHAR(120) DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `deadline` VARCHAR(60) DEFAULT NULL,
  `application_process` TEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `doc_public_id` VARCHAR(255) DEFAULT NULL,
  `external_link` VARCHAR(500) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_achievements` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `recipient_type` VARCHAR(30) DEFAULT 'student',
  `student_name` VARCHAR(255) DEFAULT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `programme_semester` VARCHAR(120) DEFAULT NULL,
  `category` VARCHAR(80) DEFAULT 'academic',
  `achievement_date` VARCHAR(40) DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_ach_cat` (`category`, `is_active`),
  CONSTRAINT `fk_ach_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `university_toppers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_name` VARCHAR(255) NOT NULL,
  `programme_name` VARCHAR(150) NOT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `semester_or_year` VARCHAR(80) DEFAULT NULL,
  `percentage` VARCHAR(40) NOT NULL,
  `cgpa` VARCHAR(30) DEFAULT NULL,
  `total_marks` VARCHAR(60) DEFAULT NULL,
  `rank_num` INT DEFAULT 1,
  `academic_year` VARCHAR(40) NOT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `remarks` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_toppers_year` (`academic_year`, `rank_num`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_life` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(80) NOT NULL DEFAULT 'sports',
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `activity_date` VARCHAR(40) DEFAULT NULL,
  `venue` VARCHAR(200) DEFAULT NULL,
  `participants_count` INT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `outcomes` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `images_json` LONGTEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_sl_cat` (`category`, `is_active`),
  CONSTRAINT `fk_sl_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `committees` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(191) NOT NULL UNIQUE,
  `category` VARCHAR(80) DEFAULT 'Statutory',
  `description` TEXT DEFAULT NULL,
  `objectives` TEXT DEFAULT NULL,
  `functions` TEXT DEFAULT NULL,
  `chairperson_name` VARCHAR(200) DEFAULT NULL,
  `chairperson_designation` VARCHAR(200) DEFAULT NULL,
  `coordinator_name` VARCHAR(200) DEFAULT NULL,
  `coordinator_email` VARCHAR(191) DEFAULT NULL,
  `official_email` VARCHAR(191) DEFAULT NULL,
  `office_location` VARCHAR(200) DEFAULT NULL,
  `appointment_order_url` TEXT DEFAULT NULL,
  `appointment_order_public_id` VARCHAR(255) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `committee_members` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `committee_id` INT NOT NULL,
  `member_name` VARCHAR(200) NOT NULL,
  `designation` VARCHAR(200) DEFAULT NULL,
  `department` VARCHAR(150) DEFAULT NULL,
  `committee_role` VARCHAR(100) NOT NULL DEFAULT 'Member',
  `contact_info` VARCHAR(191) DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_cm_comm` FOREIGN KEY (`committee_id`) REFERENCES `committees`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `committee_reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `committee_id` INT NOT NULL,
  `report_type` VARCHAR(50) NOT NULL DEFAULT 'activity',
  `title` VARCHAR(255) NOT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `event_date` VARCHAR(40) DEFAULT NULL,
  `summary` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `visibility` VARCHAR(30) DEFAULT 'public',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_cr_comm` FOREIGN KEY (`committee_id`) REFERENCES `committees`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `infrastructure` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `capacity` VARCHAR(100) DEFAULT NULL,
  `area_sqft` VARCHAR(80) DEFAULT NULL,
  `equipment_info` TEXT DEFAULT NULL,
  `timings` VARCHAR(120) DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `images_json` LONGTEXT DEFAULT NULL,
  `doc_url` TEXT DEFAULT NULL,
  `order_num` INT DEFAULT 0,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_infra_cat` (`category`, `is_active`),
  CONSTRAINT `fk_infra_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `institutional_policies` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'Academic Regulations',
  `description` TEXT DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `publication_date` VARCHAR(40) DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `external_link` VARCHAR(500) DEFAULT NULL,
  `status` VARCHAR(40) DEFAULT 'published',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `institutional_disclosures` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'Mandatory Disclosure',
  `description` TEXT DEFAULT NULL,
  `academic_year` VARCHAR(40) DEFAULT NULL,
  `publication_date` VARCHAR(40) DEFAULT NULL,
  `reference_code` VARCHAR(100) DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `external_link` VARCHAR(500) DEFAULT NULL,
  `status` VARCHAR(40) DEFAULT 'published',
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 9. ENQUIRIES, ALUMNI, FEEDBACK & GRIEVANCES TABLES
-- ============================================================

CREATE TABLE IF NOT EXISTS `admission_enquiries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `student_name` VARCHAR(255) NOT NULL,
  `mobile_number` VARCHAR(50) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `city` VARCHAR(120) DEFAULT NULL,
  `state` VARCHAR(120) DEFAULT NULL,
  `interested_programme` VARCHAR(200) NOT NULL,
  `previous_qualification` VARCHAR(200) DEFAULT NULL,
  `passing_year` VARCHAR(20) DEFAULT NULL,
  `message` TEXT DEFAULT NULL,
  `consent_accepted` TINYINT(1) NOT NULL DEFAULT 1,
  `status` VARCHAR(50) DEFAULT 'new',
  `admin_notes` TEXT DEFAULT NULL,
  `submitted_from` VARCHAR(255) DEFAULT NULL,
  `ip_address` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_adm_status` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `contact_inquiries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `status` VARCHAR(50) DEFAULT 'new',
  `admin_notes` TEXT DEFAULT NULL,
  `submitted_from` VARCHAR(255) DEFAULT NULL,
  `ip_address` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_contact_status` (`status`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `alumni_registrations` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(255) NOT NULL,
  `programme` VARCHAR(150) DEFAULT NULL,
  `department` VARCHAR(150) DEFAULT NULL,
  `passing_year` VARCHAR(30) DEFAULT NULL,
  `email` VARCHAR(191) NOT NULL,
  `mobile_number` VARCHAR(50) DEFAULT NULL,
  `current_organization` VARCHAR(255) DEFAULT NULL,
  `designation` VARCHAR(200) DEFAULT NULL,
  `city` VARCHAR(120) DEFAULT NULL,
  `message` TEXT DEFAULT NULL,
  `consent_accepted` TINYINT(1) NOT NULL DEFAULT 1,
  `status` VARCHAR(50) DEFAULT 'new',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `alumni_stories_contributions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `entry_type` VARCHAR(50) NOT NULL DEFAULT 'testimonial',
  `title` VARCHAR(255) NOT NULL,
  `alumni_name` VARCHAR(200) DEFAULT NULL,
  `batch_year` VARCHAR(40) DEFAULT NULL,
  `programme_dept` VARCHAR(150) DEFAULT NULL,
  `designation_org` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `feedback_responses` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `stakeholder_type` VARCHAR(40) NOT NULL,
  `academic_year` VARCHAR(40) NOT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `programme_name` VARCHAR(150) DEFAULT NULL,
  `respondent_name` VARCHAR(200) DEFAULT NULL,
  `respondent_email` VARCHAR(191) DEFAULT NULL,
  `organization_name` VARCHAR(200) DEFAULT NULL,
  `ratings_json` LONGTEXT NOT NULL,
  `overall_rating` DECIMAL(3,2) DEFAULT NULL,
  `suggestions` TEXT DEFAULT NULL,
  `consent_accepted` TINYINT(1) NOT NULL DEFAULT 1,
  `ip_address` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY `idx_fb_filter` (`stakeholder_type`, `academic_year`, `department_id`),
  CONSTRAINT `fk_fb_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `feedback_reports` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `stakeholder_type` VARCHAR(40) DEFAULT 'all',
  `report_type` VARCHAR(50) NOT NULL DEFAULT 'analysis_report',
  `title` VARCHAR(255) NOT NULL,
  `academic_year` VARCHAR(40) NOT NULL,
  `department_name` VARCHAR(150) DEFAULT 'All Departments',
  `summary` TEXT DEFAULT NULL,
  `file_url` TEXT DEFAULT NULL,
  `cloudinary_public_id` VARCHAR(255) DEFAULT NULL,
  `is_published` TINYINT(1) DEFAULT 1,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `grievances` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `reference_number` VARCHAR(60) NOT NULL UNIQUE,
  `category` VARCHAR(100) NOT NULL,
  `is_anonymous` TINYINT(1) DEFAULT 0,
  `complainant_name` VARCHAR(200) DEFAULT NULL,
  `contact_email` VARCHAR(191) DEFAULT NULL,
  `contact_phone` VARCHAR(50) DEFAULT NULL,
  `department_id` INT DEFAULT NULL,
  `department_name` VARCHAR(150) DEFAULT NULL,
  `description` TEXT NOT NULL,
  `attachment_url` TEXT DEFAULT NULL,
  `attachment_public_id` VARCHAR(255) DEFAULT NULL,
  `consent_accepted` TINYINT(1) NOT NULL DEFAULT 1,
  `status` VARCHAR(40) DEFAULT 'submitted',
  `assigned_to_user_id` INT DEFAULT NULL,
  `assigned_to_name` VARCHAR(200) DEFAULT NULL,
  `resolution_notes` TEXT DEFAULT NULL,
  `resolved_at` DATETIME DEFAULT NULL,
  `ip_address` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY `idx_grv_status` (`status`, `category`, `created_at`),
  CONSTRAINT `fk_grv_dept` FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_grv_user` FOREIGN KEY (`assigned_to_user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
