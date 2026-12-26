/**
 * rbac.js — Role-Based Access Control definitions and helpers
 */

const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin', // legacy alias for super_admin
  PRINCIPAL: 'principal',
  IQAC_COORDINATOR: 'iqac_coordinator',
  NAAC_COORDINATOR: 'naac_coordinator',
  HOD: 'hod',
  FACULTY: 'faculty',
  OFFICE_STAFF: 'office_staff',
  PLACEMENT_OFFICER: 'placement_officer',
};

const ALL_DASHBOARD_ROLES = Object.values(ROLES);

const PERMISSIONS = [
  { slug: 'dashboard.view', module: 'Dashboard', description: 'View dashboard KPIs and summaries' },
  { slug: 'website.manage', module: 'Website Content', description: 'Manage banners, announcements, ticker, events, gallery, profile' },
  { slug: 'academics.manage', module: 'Academic Management', description: 'Manage departments, programmes, years, semesters, faculty, syllabus, timetable, calendar' },
  { slug: 'naac.manage', module: 'NAAC Management', description: 'Manage frameworks, cycles, criteria, metrics, evidence, SSR/AQAR/IIQA/DVV/SSS' },
  { slug: 'naac.publish', module: 'NAAC Review & Publish', description: 'Approve and publish NAAC metrics, reports, and evidence publicly' },
  { slug: 'iqac.manage', module: 'IQAC Management', description: 'Manage IQAC members, meetings, minutes, ATRs, activities, best practices, audits' },
  { slug: 'research.manage', module: 'Research Management', description: 'Manage publications, projects, grants, patents, activities, collaborations' },
  { slug: 'placements.manage', module: 'Placement Management', description: 'Manage recruiters, placement stats, training activities, internships' },
  { slug: 'students.manage', module: 'Student Support', description: 'Manage scholarships, achievements, toppers, NSS, NCC, sports, cultural, downloads' },
  { slug: 'committees.manage', module: 'Committees & Cells', description: 'Manage committees, members, and reports' },
  { slug: 'infrastructure.manage', module: 'Infrastructure', description: 'Manage campus infrastructure records' },
  { slug: 'enquiries.manage', module: 'Enquiries & Alumni', description: 'Manage admission enquiries, contact inquiries, and alumni records' },
  { slug: 'feedback.manage', module: 'Feedback Management', description: 'View private feedback responses, analytics, and publish feedback reports' },
  { slug: 'grievances.manage', module: 'Grievance Management', description: 'View, assign, update, and resolve confidential grievances' },
  { slug: 'governance.manage', module: 'Policies & Disclosures', description: 'Manage institutional policies, mandatory disclosures, NIRF, approvals' },
  { slug: 'documents.manage', module: 'Document Management', description: 'Upload, version, categorize, and manage documents' },
  { slug: 'reports.view', module: 'Reports', description: 'View and export module summary reports' },
  { slug: 'users.manage', module: 'Users & Permissions', description: 'Create, edit, deactivate users and assign roles' },
  { slug: 'audit.view', module: 'Audit Logs', description: 'View administrative audit logs' },
];

const ALL_PERMISSION_SLUGS = PERMISSIONS.map((p) => p.slug);

const ROLE_PERMISSION_MAP = {
  [ROLES.SUPER_ADMIN]: ALL_PERMISSION_SLUGS,
  [ROLES.ADMIN]: ALL_PERMISSION_SLUGS,
  [ROLES.PRINCIPAL]: ALL_PERMISSION_SLUGS.filter((p) => p !== 'users.manage'),
  [ROLES.IQAC_COORDINATOR]: [
    'dashboard.view', 'website.manage', 'academics.manage', 'naac.manage', 'naac.publish',
    'iqac.manage', 'research.manage', 'committees.manage', 'infrastructure.manage',
    'feedback.manage', 'governance.manage', 'documents.manage', 'reports.view', 'audit.view',
  ],
  [ROLES.NAAC_COORDINATOR]: [
    'dashboard.view', 'naac.manage', 'naac.publish', 'iqac.manage', 'research.manage',
    'documents.manage', 'governance.manage', 'reports.view',
  ],
  [ROLES.HOD]: [
    'dashboard.view', 'academics.manage', 'research.manage', 'students.manage',
    'naac.manage', 'documents.manage', 'reports.view',
  ],
  [ROLES.FACULTY]: [
    'dashboard.view', 'research.manage', 'students.manage', 'documents.manage',
  ],
  [ROLES.OFFICE_STAFF]: [
    'dashboard.view', 'website.manage', 'enquiries.manage', 'students.manage',
    'committees.manage', 'infrastructure.manage', 'grievances.manage', 'governance.manage',
    'documents.manage', 'reports.view',
  ],
  [ROLES.PLACEMENT_OFFICER]: [
    'dashboard.view', 'placements.manage', 'enquiries.manage', 'documents.manage', 'reports.view',
  ],
};

function normalizeRole(role) {
  if (!role) return '';
  const r = String(role).trim().toLowerCase();
  return r === 'admin' ? ROLES.SUPER_ADMIN : r;
}

function getPermissionsForRole(role) {
  const normalized = normalizeRole(role);
  return ROLE_PERMISSION_MAP[normalized] || ROLE_PERMISSION_MAP[role] || [];
}

function hasPermission(user, requiredPermission) {
  if (!user) return false;
  const normalized = normalizeRole(user.role);
  if (normalized === ROLES.SUPER_ADMIN || user.isAdmin === true && !user.role) {
    return true;
  }
  const perms = Array.isArray(user.permissions) ? user.permissions : getPermissionsForRole(user.role);
  return perms.includes(requiredPermission);
}

function isDashboardRole(role) {
  return ALL_DASHBOARD_ROLES.includes(String(role || '').toLowerCase());
}

module.exports = {
  ROLES,
  ALL_DASHBOARD_ROLES,
  PERMISSIONS,
  ROLE_PERMISSION_MAP,
  normalizeRole,
  getPermissionsForRole,
  hasPermission,
  isDashboardRole,
};
