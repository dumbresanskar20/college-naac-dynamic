/**
 * constants.js — Application-wide constants for College NAAC Portal
 */
const { env } = require('../config/env');

const TABLES = {
  // Security & RBAC
  USERS: 'users',
  ROLES: 'roles',
  PERMISSIONS: 'permissions',
  ROLE_PERMISSIONS: 'role_permissions',
  AUDIT_LOGS: 'audit_logs',

  // Website & Institutional Profile
  HOMEPAGE_BANNERS: 'homepage_banners',
  ANNOUNCEMENTS: 'announcements',
  TICKER_ITEMS: 'ticker_items',
  UPCOMING_EVENTS: 'upcoming_events',
  PRINCIPAL_MESSAGES: 'principal_messages',
  GOVERNING_BODY: 'governing_body',
  INSTITUTIONAL_MILESTONES: 'institutional_milestones',
  GALLERY: 'gallery',
  CIRCULARS_HOLIDAYS: 'circulars_holidays',

  // Academics
  DEPARTMENTS: 'departments',
  PROGRAMMES: 'programmes',
  ACADEMIC_YEARS: 'academic_years',
  SEMESTERS: 'semesters',
  FACULTY: 'faculty',
  STAFF: 'faculty',
  ACADEMIC_DOCUMENTS: 'academic_documents',

  // NAAC Accreditation
  ACCREDITATION_FRAMEWORKS: 'accreditation_frameworks',
  ACCREDITATION_CYCLES: 'accreditation_cycles',
  NAAC_CRITERIA: 'naac_criteria',
  NAAC_KEY_INDICATORS: 'naac_key_indicators',
  NAAC_METRICS: 'naac_metrics',
  NAAC_DOCUMENTS: 'naac_documents',
  NAAC_REPORTS: 'naac_reports',
  ACCREDITATION_CERTIFICATES: 'accreditation_certificates',

  // IQAC
  IQAC_MEMBERS: 'iqac_members',
  IQAC_MEETINGS: 'iqac_meetings',
  IQAC_MINUTES: 'iqac_minutes',
  IQAC_ACTION_REPORTS: 'iqac_action_reports',
  IQAC_ACTIVITIES: 'iqac_activities',
  BEST_PRACTICES: 'best_practices',
  INSTITUTIONAL_DISTINCTIVENESS: 'institutional_distinctiveness',
  AUDIT_REPORTS: 'audit_reports',

  // Research & Collaborations
  RESEARCH_PUBLICATIONS: 'research_publications',
  RESEARCH_PROJECTS: 'research_projects',
  RESEARCH_GRANTS: 'research_grants',
  PATENTS: 'patents',
  RESEARCH_ACTIVITIES: 'research_activities',
  MOU_COLLABORATIONS: 'mou_collaborations',

  // Placements & Student Support
  RECRUITERS: 'recruiters',
  PLACEMENTS: 'placements',
  TRAINING_ACTIVITIES: 'training_activities',
  INTERNSHIPS: 'internships',
  SCHOLARSHIPS: 'scholarships',
  STUDENT_ACHIEVEMENTS: 'student_achievements',
  AWARDS: 'student_achievements',
  UNIVERSITY_TOPPERS: 'university_toppers',
  STUDENT_LIFE: 'student_life',

  // Committees, Infrastructure, Governance
  COMMITTEES: 'committees',
  COMMITTEE_MEMBERS: 'committee_members',
  COMMITTEE_REPORTS: 'committee_reports',
  INFRASTRUCTURE: 'infrastructure',
  INSTITUTIONAL_POLICIES: 'institutional_policies',
  INSTITUTIONAL_DISCLOSURES: 'institutional_disclosures',

  // Submissions, Feedback, Grievances
  ADMISSION_ENQUIRIES: 'admission_enquiries',
  CONTACT_INQUIRIES: 'contact_inquiries',
  ALUMNI_REGISTRATIONS: 'alumni_registrations',
  ALUMNI_CONTENT: 'alumni_stories_contributions',
  FEEDBACK_RESPONSES: 'feedback_responses',
  FEEDBACK_REPORTS: 'feedback_reports',
  GRIEVANCES: 'grievances',

  // Centralized Documents
  DOCUMENTS: 'documents',
  DOCUMENT_CATEGORIES: 'document_categories',
  DOCUMENT_VERSIONS: 'document_versions',
  DOCUMENT_RELATIONSHIPS: 'document_relationships',
};

const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
};

const UPLOAD = {
  MAX_IMAGE_SIZE: Math.min(env.MAX_UPLOAD_SIZE_BYTES, 15 * 1024 * 1024),
  MAX_DOCUMENT_SIZE: env.MAX_UPLOAD_SIZE_BYTES,
  IMAGE_MIME_BY_EXT: {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
  },
  ALLOWED_DOCUMENT_TYPES: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv',
    'application/csv',
    'text/plain',
  ],
  ALLOWED_DOCUMENT_EXTS: ['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv'],
};

const GALLERY_CATEGORIES = [
  'campus', 'academics', 'departments', 'laboratories', 'library',
  'events', 'cultural', 'sports', 'nss', 'ncc', 'research',
  'placements', 'visits', 'convocation', 'other',
];

const STUDENT_LIFE_CATEGORIES = [
  'sports', 'cultural', 'nss', 'ncc', 'extension', 'visits', 'clubs', 'competitions', 'campus-life',
];

const SUBMISSION_STATUS = {
  NEW: 'new',
  READ: 'read',
  CONTACTED: 'contacted',
  COUNSELLED: 'counselled',
  ADMITTED: 'admitted',
  REPLIED: 'replied',
  ARCHIVED: 'archived',
};

const GRIEVANCE_STATUSES = ['submitted', 'under_review', 'assigned', 'resolved', 'closed'];

const PUBLICATION_STATUSES = ['draft', 'under_review', 'published', 'archived'];

module.exports = {
  TABLES,
  COLLECTIONS: TABLES,
  PAGINATION,
  UPLOAD,
  GALLERY_CATEGORIES,
  STUDENT_LIFE_CATEGORIES,
  SUBMISSION_STATUS,
  GRIEVANCE_STATUSES,
  PUBLICATION_STATUSES,
};
