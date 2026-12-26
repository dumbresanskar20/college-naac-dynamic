-- Migration 002: Seed System Roles, Permissions, Document Categories, and Default Accreditation Frameworks

INSERT IGNORE INTO `roles` (`slug`, `name`, `description`, `is_system`) VALUES
  ('super_admin', 'Super Admin', 'Full portal administration, RBAC, and audit access', 1),
  ('principal', 'Principal', 'Institutional head with full review, publication, and oversight access', 1),
  ('iqac_coordinator', 'IQAC Coordinator', 'Manages IQAC records, NAAC accreditation, audits, and quality reports', 1),
  ('naac_coordinator', 'NAAC Coordinator', 'Manages NAAC frameworks, cycles, criteria, metrics, SSR, AQAR, IIQA, DVV, and SSS', 1),
  ('hod', 'Head of Department (HOD)', 'Manages departmental programmes, faculty, syllabus, research, and NAAC evidence drafts', 1),
  ('faculty', 'Faculty Member', 'Submits research publications, projects, grants, patents, and supporting documents', 1),
  ('office_staff', 'Office Staff', 'Manages admission enquiries, contact messages, student downloads, and circulars', 1),
  ('placement_officer', 'Placement Officer', 'Manages recruiters, placement records, training activities, and internships', 1);

INSERT IGNORE INTO `permissions` (`slug`, `module`, `description`) VALUES
  ('dashboard.view', 'Dashboard', 'View dashboard KPIs and summaries'),
  ('website.manage', 'Website Content', 'Manage banners, announcements, ticker, events, gallery, profile'),
  ('academics.manage', 'Academic Management', 'Manage departments, programmes, years, semesters, faculty, syllabus, timetable, calendar'),
  ('naac.manage', 'NAAC Management', 'Manage frameworks, cycles, criteria, metrics, evidence, SSR/AQAR/IIQA/DVV/SSS'),
  ('naac.publish', 'NAAC Review & Publish', 'Approve and publish NAAC metrics, reports, and evidence publicly'),
  ('iqac.manage', 'IQAC Management', 'Manage IQAC members, meetings, minutes, ATRs, activities, best practices, audits'),
  ('research.manage', 'Research Management', 'Manage publications, projects, grants, patents, activities, collaborations'),
  ('placements.manage', 'Placement Management', 'Manage recruiters, placement stats, training activities, internships'),
  ('students.manage', 'Student Support', 'Manage scholarships, achievements, toppers, NSS, NCC, sports, cultural, downloads'),
  ('committees.manage', 'Committees & Cells', 'Manage committees, members, and reports'),
  ('infrastructure.manage', 'Infrastructure', 'Manage campus infrastructure records'),
  ('enquiries.manage', 'Enquiries & Alumni', 'Manage admission enquiries, contact inquiries, and alumni records'),
  ('feedback.manage', 'Feedback Management', 'View private feedback responses, analytics, and publish feedback reports'),
  ('grievances.manage', 'Grievance Management', 'View, assign, update, and resolve confidential grievances'),
  ('governance.manage', 'Policies & Disclosures', 'Manage institutional policies, mandatory disclosures, NIRF, approvals'),
  ('documents.manage', 'Document Management', 'Upload, version, categorize, and manage documents'),
  ('reports.view', 'Reports', 'View and export module summary reports'),
  ('users.manage', 'Users & Permissions', 'Create, edit, deactivate users and assign roles'),
  ('audit.view', 'Audit Logs', 'View administrative audit logs');

-- Super Admin gets all permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r CROSS JOIN `permissions` p WHERE r.slug = 'super_admin';

-- Principal gets all except users.manage
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r CROSS JOIN `permissions` p WHERE r.slug = 'principal' AND p.slug <> 'users.manage';

-- IQAC Coordinator
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r JOIN `permissions` p ON p.slug IN (
  'dashboard.view', 'website.manage', 'academics.manage', 'naac.manage', 'naac.publish',
  'iqac.manage', 'research.manage', 'committees.manage', 'infrastructure.manage',
  'feedback.manage', 'governance.manage', 'documents.manage', 'reports.view', 'audit.view'
) WHERE r.slug = 'iqac_coordinator';

-- NAAC Coordinator
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r JOIN `permissions` p ON p.slug IN (
  'dashboard.view', 'naac.manage', 'naac.publish', 'iqac.manage', 'research.manage',
  'documents.manage', 'governance.manage', 'reports.view'
) WHERE r.slug = 'naac_coordinator';

-- HOD
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r JOIN `permissions` p ON p.slug IN (
  'dashboard.view', 'academics.manage', 'research.manage', 'students.manage',
  'naac.manage', 'documents.manage', 'reports.view'
) WHERE r.slug = 'hod';

-- Faculty
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r JOIN `permissions` p ON p.slug IN (
  'dashboard.view', 'research.manage', 'students.manage', 'documents.manage'
) WHERE r.slug = 'faculty';

-- Office Staff
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r JOIN `permissions` p ON p.slug IN (
  'dashboard.view', 'website.manage', 'enquiries.manage', 'students.manage',
  'committees.manage', 'infrastructure.manage', 'grievances.manage', 'governance.manage',
  'documents.manage', 'reports.view'
) WHERE r.slug = 'office_staff';

-- Placement Officer
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.id, p.id FROM `roles` r JOIN `permissions` p ON p.slug IN (
  'dashboard.view', 'placements.manage', 'enquiries.manage', 'documents.manage', 'reports.view'
) WHERE r.slug = 'placement_officer';

-- Document Categories
INSERT IGNORE INTO `document_categories` (`name`, `slug`, `description`, `order_num`) VALUES
  ('NAAC Supporting Evidence', 'naac-evidence', 'Metric-wise evidence and verification documents for NAAC', 1),
  ('SSR & AQAR Reports', 'ssr-aqar', 'Self-Study Reports and Annual Quality Assurance Reports', 2),
  ('IQAC Minutes & ATR', 'iqac-records', 'IQAC meeting notices, minutes, and action taken reports', 3),
  ('Syllabus & Curriculum', 'syllabus', 'Department and programme-wise approved syllabi', 4),
  ('Timetables & Academic Calendar', 'timetable-calendar', 'Semester timetables, exam schedules, and academic calendars', 5),
  ('Institutional Policies', 'policies', 'Official college regulations, codes of conduct, and policy circulars', 6),
  ('Mandatory Disclosures & Approvals', 'disclosures', 'Affiliations, statutory approvals, NIRF, and mandatory disclosures', 7),
  ('Research & Collaborations', 'research-mous', 'MoUs, project sanctions, and research documentation', 8),
  ('Student Support & Circulars', 'student-circulars', 'Scholarship circulars, forms, and student handbooks', 9),
  ('Committee & Audit Reports', 'committee-audits', 'Statutory committee reports and academic/administrative audits', 10);

-- Default Accreditation Frameworks (Traditional 7-Criteria + Reformed Binary/MBGL 10-Attributes)
INSERT IGNORE INTO `accreditation_frameworks` (`name`, `code`, `version`, `institution_type`, `description`, `is_default`, `is_active`) VALUES
  ('NAAC Revised Accreditation Framework (7 Criteria)', 'RAF_7C', 'RAF-2023/24', 'Affiliated / Constituent College', 'Traditional seven-criteria NAAC evaluation framework covering Curricular Aspects through Institutional Values and Best Practices. Verify applicable manuals on naac.gov.in.', 1, 1),
  ('NAAC Binary & MBGL Reformed Framework (10 Attributes)', 'MBGL_10A', 'NEP-2020-Reformed', 'Affiliated / Constituent College', 'Configurable assessment framework aligned with NAAC Binary Accreditation and Maturity-Based Graded Levels (Levels 1-5) organized across 10 quality attributes.', 0, 1);
