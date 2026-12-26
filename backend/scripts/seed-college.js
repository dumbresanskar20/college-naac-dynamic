/**
 * seed-college.js — Comprehensive Demonstration Data Seed Script for college_naac_portal
 *
 * Strictly uses clearly labelled fictional institutional records, sample reports,
 * placeholder metric entries, and sample PDF files (no fabricated DOIs, patents,
 * or real NAAC grades/certificates).
 *
 * Usage:
 *   node scripts/seed-college.js          (seeds only if departments/naac_criteria empty)
 *   node scripts/seed-college.js --fresh  (resets demo content tables & re-seeds cleanly)
 */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { initDatabase, db } = require('../src/config/database');
const { runMigrations } = require('./migrate');

const ROOT_DIR = path.join(__dirname, '../..');
const ASSETS_DIR = path.join(ROOT_DIR, 'frontend/assets');
const UPLOADS_DIR = path.join(__dirname, '../uploads');
const PRIVATE_UPLOADS_DIR = path.join(__dirname, '../private_uploads');

/**
 * Generates a valid, minimal PDF binary buffer containing readable text so
 * sample report downloads open cleanly in any PDF viewer.
 */
function createSamplePdfBuffer(title, subtitle, bodyLines = []) {
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/[^\x20-\x7E]/g, ' ');
  const lines = [
    'YOUR COLLEGE NAME (DEMONSTRATION PORTAL)',
    title,
    subtitle,
    '------------------------------------------------------------------------',
    ...bodyLines,
    '------------------------------------------------------------------------',
    'NOTICE: This is a fictional demonstration sample document generated for',
    'portal testing and showcase purposes. Do not treat as an official',
    'regulatory, accreditation, or statutory certificate.',
  ];

  const textOps = ['BT', '/F1 11 Tf', '50 750 Td', '16 TL'];
  lines.forEach((line, idx) => {
    textOps.push(`(${esc(line.slice(0, 88))}) Tj`);
    if (idx < lines.length - 1) textOps.push('T*');
  });
  textOps.push('ET');
  const stream = textOps.join('\n');

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(stream, 'ascii')} >> stream\n${stream}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += `${obj}\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}

function ensureSampleAssets() {
  const dirs = [
    'banners', 'leadership', 'departments', 'programmes', 'faculty',
    'gallery', 'announcements', 'circulars', 'events', 'syllabus',
    'timetable', 'calendar', 'exam_schedule', 'prospectus', 'fee_structure',
    'student_download', 'naac-docs', 'naac-reports', 'naac-certificates',
    'iqac-meetings', 'iqac-minutes', 'iqac-atr', 'iqac-activities',
    'best-practices', 'distinctiveness', 'audit-reports', 'publications',
    'projects', 'grants', 'patents', 'mous', 'recruiters', 'placements',
    'internships', 'scholarships', 'student-life', 'achievements', 'toppers',
    'committees', 'committee-reports', 'infrastructure', 'policies',
    'disclosures', 'feedback-reports', 'documents', 'alumni', 'alumni-reports',
  ];
  for (const d of dirs) {
    fs.mkdirSync(path.join(UPLOADS_DIR, d), { recursive: true });
  }
  fs.mkdirSync(path.join(PRIVATE_UPLOADS_DIR, 'documents'), { recursive: true });
  fs.mkdirSync(path.join(PRIVATE_UPLOADS_DIR, 'grievances'), { recursive: true });

  const copies = [
    ['demo-campus.png', 'gallery/demo-campus.png'],
    ['demo-campus.png', 'banners/hero-campus.png'],
    ['demo-science.png', 'banners/hero-science.png'],
    ['demo-books.png', 'banners/hero-library.png'],
    ['college_campus_hero.jpg', 'banners/hero-campus.jpg'],
    ['college_classroom.jpg', 'banners/hero-science.jpg'],
    ['college_sports.jpg', 'banners/hero-sports.jpg'],
    ['demo-portrait.png', 'leadership/principal.png'],
    ['demo-portrait.png', 'leadership/chairperson.png'],
    ['demo-portrait.png', 'faculty/faculty-default.png'],
    ['demo-science.png', 'departments/cs-dept.png'],
    ['demo-books.png', 'departments/commerce-dept.png'],
    ['demo-field.png', 'departments/physics-dept.png'],
    ['demo-art.png', 'departments/english-dept.png'],
    ['demo-campus.png', 'departments/math-dept.png'],
    ['demo-science.png', 'infrastructure/cs-lab.png'],
    ['demo-books.png', 'infrastructure/central-library.png'],
    ['demo-campus.png', 'infrastructure/main-building.png'],
    ['demo-field.png', 'student-life/nss-camp.png'],
    ['demo-art.png', 'student-life/cultural-fest.png'],
    ['demo-logo.png', 'recruiters/recruiter-sample.png'],
    ['demo-portrait.png', 'toppers/topper-sample.png'],
    ['demo-science.png', 'achievements/ach-sample.png'],
    ['demo-campus.png', 'events/event-seminar.png'],
  ];

  for (const [srcName, destRel] of copies) {
    const src = path.join(ASSETS_DIR, srcName);
    const dest = path.join(UPLOADS_DIR, destRel);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
    }
  }

  const pdfSpecs = [
    ['documents/sample-ssr-draft.pdf', 'Sample Self-Study Report (SSR) Summary', 'Cycle 1 Internal Demonstration Draft', [
      'Contains executive institutional summary across Seven Criteria.',
      'Compiled by IQAC Demonstration Cell for Academic Showcase.',
    ]],
    ['naac-reports/sample-aqar-2024-25.pdf', 'Sample Annual Quality Assurance Report (AQAR 2024-25)', 'Internal Demonstration Quality Report', [
      'Academic Year: 2024-2025 | Part A & Part B Summary.',
      'Curriculum enrichment, mentoring outcomes & quality initiatives.',
    ]],
    ['naac-reports/sample-iiqa-doc.pdf', 'Sample IIQA Reference Dossier', 'Institutional Information for Quality Assessment (Demo)', [
      'Illustrative template for university affiliation & statutory compliance.',
    ]],
    ['naac-reports/sample-dvv-clarification.pdf', 'Sample DVV Clarification Response Template', 'Data Validation & Verification (Demo)', [
      'Shows structured metric-wise data verification responses.',
    ]],
    ['naac-reports/sample-sss-summary.pdf', 'Sample Student Satisfaction Survey (SSS) Aggregate Report', 'Aggregate Institutional Summary 2024-25', [
      'Overall Satisfaction Index (Sample): 4.28 / 5.00.',
      'Individual respondent identities remain confidential.',
    ]],
    ['naac-certificates/sample-certificate-format.pdf', 'Sample Accreditation Certificate Format (Illustrative)', 'Demonstration Placeholder Only', [
      'Do not represent this demo file as an official NAAC certificate.',
    ]],
    ['naac-docs/sample-c1-curriculum-evidence.pdf', 'Criterion 1 Supporting Evidence (Sample)', 'CBCS Syllabus Revision & Academic Flexibility', [
      'Curriculum delivery plan, add-on courses & feedback integration.',
    ]],
    ['naac-docs/sample-c2-tle-evidence.pdf', 'Criterion 2 Supporting Evidence (Sample)', 'Experiential Teaching-Learning & Result Analysis', [
      'Mentor-mentee ratio, ICT classrooms & continuous internal assessment.',
    ]],
    ['iqac-minutes/sample-iqac-minutes-q1.pdf', 'IQAC Quarterly Meeting Minutes (Sample)', 'Academic Year 2025-26 Meeting #1', [
      'Agenda: Academic Calendar review, AAA scheduling & green audit.',
    ]],
    ['iqac-atr/sample-iqac-atr-2025.pdf', 'IQAC Action Taken Report (ATR) Sample', 'Follow-up on IQAC Meeting Resolutions', [
      'Action completed: LMS training workshop & research seed grant call.',
    ]],
    ['syllabus/sample-bsc-cs-syllabus.pdf', 'B.Sc. Computer Science CBCS Syllabus (Sample)', 'Semesters I to VI Core & Elective Courses', [
      'Programming, Data Structures, DBMS, OS, Networks & AI Electives.',
    ]],
    ['timetable/sample-odd-sem-timetable.pdf', 'Odd Semester Master Timetable (Sample)', 'Academic Year 2025-26', [
      'Includes lecture hours, laboratory batches & tutorial slots.',
    ]],
    ['prospectus/sample-college-prospectus.pdf', 'College Admission Prospectus 2026-27 (Sample)', 'UG & PG Programmes Guide', [
      'Eligibility, intake capacity, scholarships & code of conduct.',
    ]],
    ['fee_structure/sample-fee-structure.pdf', 'Approved Fee Structure 2026-27 (Sample)', 'Tuition, Laboratory & Library Fees', [
      'Transparent breakdown for Aided / Self-Financed UG & PG programmes.',
    ]],
    ['policies/sample-code-of-conduct.pdf', 'Institutional Code of Conduct & Ethics Policy (Sample)', 'Students, Faculty & Staff Policy Document', [
      'Academic integrity, campus discipline & anti-discrimination guidelines.',
    ]],
    ['policies/sample-green-policy.pdf', 'Green Campus & Energy Conservation Policy (Sample)', 'Environmental Sustainability Initiative', [
      'Plastic-free campus, rainwater harvesting, LED & solar adoption.',
    ]],
    ['disclosures/sample-mandatory-disclosure.pdf', 'Mandatory Public Disclosure Dossier (Sample)', 'Institutional Governance & Infrastructure Summary', [
      'Affiliating university details, faculty roster & grievance cells.',
    ]],
    ['disclosures/sample-nirf-2025.pdf', 'Sample NIRF College Category Submission Summary', 'Illustrative Data Template 2025', [
      'Student strength, placement median package & IPR summary.',
    ]],
    ['feedback-reports/sample-feedback-analysis-2024-25.pdf', 'Stakeholder Feedback Analysis & ATR (Sample)', 'Students, Faculty, Alumni & Employers', [
      'Key recommendations adopted in curriculum enrichment.',
    ]],
    ['audit-reports/sample-aaa-report-2024-25.pdf', 'Academic & Administrative Audit (AAA) Report (Sample)', 'External Peer Audit Summary', [
      'Departmental evaluation, library usage & governance observations.',
    ]],
  ];

  for (const [rel, title, sub, lines] of pdfSpecs) {
    fs.writeFileSync(path.join(UPLOADS_DIR, rel), createSamplePdfBuffer(title, sub, lines));
  }

  // Private demonstration files (must NOT live under /uploads)
  fs.writeFileSync(
    path.join(PRIVATE_UPLOADS_DIR, 'documents/sample-internal-audit-working-notes.pdf'),
    createSamplePdfBuffer('Internal Verification Working Notes (CONFIDENTIAL)', 'Admin & IQAC Internal Access Only', [
      'Strictly restricted internal document stored outside public web directories.',
    ])
  );
  fs.writeFileSync(
    path.join(PRIVATE_UPLOADS_DIR, 'grievances/sample-grievance-attachment.pdf'),
    createSamplePdfBuffer('Sample Grievance Supporting Attachment (CONFIDENTIAL)', 'Grievance Redressal Committee Review Only', [
      'Restricted file access verified through authenticated grievance route.',
    ])
  );
}

async function clearDemoTables() {
  const tablesToReset = [
    'audit_logs', 'grievances', 'feedback_reports', 'feedback_responses',
    'alumni_stories_contributions', 'alumni_registrations', 'contact_inquiries',
    'admission_enquiries', 'institutional_disclosures', 'institutional_policies',
    'infrastructure', 'committee_reports', 'committee_members', 'committees',
    'student_life', 'university_toppers', 'student_achievements', 'scholarships',
    'internships', 'training_activities', 'placements', 'recruiters',
    'mou_collaborations', 'research_activities', 'patents', 'research_grants',
    'research_projects', 'research_publications', 'audit_reports',
    'institutional_distinctiveness', 'best_practices', 'iqac_activities',
    'iqac_action_reports', 'iqac_minutes', 'iqac_meetings', 'iqac_members',
    'naac_documents', 'document_relationships', 'document_versions', 'documents',
    'accreditation_certificates', 'naac_reports', 'naac_metrics',
    'naac_key_indicators', 'naac_criteria', 'accreditation_cycles',
    'circulars_holidays', 'gallery', 'institutional_milestones', 'governing_body',
    'principal_messages', 'upcoming_events', 'ticker_items', 'announcements',
    'homepage_banners', 'academic_documents', 'faculty', 'semesters',
    'academic_years', 'programmes', 'departments',
  ];
  await db.run('SET FOREIGN_KEY_CHECKS = 0');
  for (const tbl of tablesToReset) {
    await db.run(`TRUNCATE TABLE \`${tbl}\``);
  }
  await db.run('SET FOREIGN_KEY_CHECKS = 1');
}

async function insertMany(table, rows) {
  const ids = [];
  for (const row of rows) {
    const cols = Object.keys(row);
    const placeholders = cols.map(() => '?').join(', ');
    const sql = `INSERT INTO \`${table}\` (\`${cols.join('`, `')}\`) VALUES (${placeholders})`;
    const res = await db.run(sql, Object.values(row));
    ids.push(res.lastID);
  }
  return ids;
}

async function seedCollegeData({ reset = false } = {}) {
  await runMigrations();
  await initDatabase();
  ensureSampleAssets();

  if (reset) {
    await clearDemoTables();
    console.log('🧹 Cleared existing college demo tables for fresh seed.');
  }

  const existingDepts = await db.get('SELECT COUNT(*) AS cnt FROM departments');
  if (!reset && Number(existingDepts?.cnt || 0) > 0) {
    console.log('✓ College demonstration data already present. Pass --fresh to reset & re-seed.');
    return;
  }

  console.log('🌱 Seeding Your College Name demonstration records...');

  // 1. Academic Years
  const yearIds = await insertMany('academic_years', [
    { year_label: '2023-2024', start_date: '2023-06-15', end_date: '2024-04-30', is_current: 0, status: 'completed', is_active: 1 },
    { year_label: '2024-2025', start_date: '2024-06-15', end_date: '2025-04-30', is_current: 0, status: 'completed', is_active: 1 },
    { year_label: '2025-2026', start_date: '2025-06-16', end_date: '2026-04-30', is_current: 1, status: 'active', is_active: 1 },
  ]);

  // 2. Semesters
  await insertMany('semesters', [
    { name: 'Semester I (UG)', semester_number: 1, programme_type: 'UG', academic_year_id: yearIds[2], term_label: 'Odd', start_date: '2025-06-20', end_date: '2025-11-15', is_active: 1 },
    { name: 'Semester II (UG)', semester_number: 2, programme_type: 'UG', academic_year_id: yearIds[2], term_label: 'Even', start_date: '2025-12-01', end_date: '2026-04-25', is_active: 1 },
    { name: 'Semester III (UG)', semester_number: 3, programme_type: 'UG', academic_year_id: yearIds[2], term_label: 'Odd', start_date: '2025-06-20', end_date: '2025-11-15', is_active: 1 },
    { name: 'Semester IV (UG)', semester_number: 4, programme_type: 'UG', academic_year_id: yearIds[2], term_label: 'Even', start_date: '2025-12-01', end_date: '2026-04-25', is_active: 1 },
    { name: 'Semester V (UG)', semester_number: 5, programme_type: 'UG', academic_year_id: yearIds[2], term_label: 'Odd', start_date: '2025-06-20', end_date: '2025-11-15', is_active: 1 },
    { name: 'Semester VI (UG)', semester_number: 6, programme_type: 'UG', academic_year_id: yearIds[2], term_label: 'Even', start_date: '2025-12-01', end_date: '2026-04-25', is_active: 1 },
    { name: 'Semester I (PG)', semester_number: 1, programme_type: 'PG', academic_year_id: yearIds[2], term_label: 'Odd', start_date: '2025-07-01', end_date: '2025-11-20', is_active: 1 },
    { name: 'Semester II (PG)', semester_number: 2, programme_type: 'PG', academic_year_id: yearIds[2], term_label: 'Even', start_date: '2025-12-05', end_date: '2026-04-28', is_active: 1 },
  ]);

  // 3. Departments (Computer Science, Commerce, Mathematics, English, Physics)
  const deptIds = await insertMany('departments', [
    {
      name: 'Department of Computer Science',
      code: 'CS',
      slug: 'computer-science',
      image_url: '/uploads/departments/cs-dept.png',
      description: 'Offers undergraduate and postgraduate education in computing, data analytics, software engineering, cloud systems, and applied AI with dedicated laboratories and industry mentoring.',
      establishment_year: '1998',
      hod_name: 'Dr. Arvind Kulkarni',
      hod_photo_url: '/uploads/faculty/faculty-default.png',
      hod_message: 'Our department blends strong theoretical foundations with hands-on software projects, open-source participation, and ethical digital citizenship.',
      vision: 'To nurture technically competent and ethically grounded computing graduates capable of addressing regional and global digital challenges.',
      mission: 'Deliver outcome-based computing education, foster applied research in software systems, and build industry partnerships for internships and placements.',
      contact_info: '90966 22683',
      email: 'dypcoei_incubation@dypatilef.com',
      order_num: 1,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Department of Commerce',
      code: 'COM',
      slug: 'commerce',
      image_url: '/uploads/departments/commerce-dept.png',
      description: 'Prepares students for careers in corporate accounting, taxation, banking, financial markets, and entrepreneurship through case studies and Tally/ERP practical training.',
      establishment_year: '1986',
      hod_name: 'Dr. Sunanda Deshmukh',
      hod_photo_url: '/uploads/faculty/faculty-default.png',
      hod_message: 'We integrate financial literacy, regulatory awareness, and analytical tools so every Commerce graduate enters the profession workforce-ready.',
      vision: 'To be a centre of excellence in commerce, finance, and ethical business leadership.',
      mission: 'Impart conceptual clarity in accounting and management, conduct entrepreneurship workshops, and promote community financial awareness.',
      contact_info: '90966 22683',
      email: 'dypcoei_incubation@dypatilef.com',
      order_num: 2,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Department of Mathematics',
      code: 'MATH',
      slug: 'mathematics',
      image_url: '/uploads/departments/math-dept.png',
      description: 'Focuses on pure and applied mathematics, statistical modelling, operations research, and computational techniques supporting sciences and analytics.',
      establishment_year: '1984',
      hod_name: 'Prof. Raghavendra Joshi',
      hod_photo_url: '/uploads/faculty/faculty-default.png',
      hod_message: 'Mathematics builds precision of thought. We support learners from foundational bridge courses to competitive examination readiness and research.',
      vision: 'To cultivate analytical reasoning and mathematical problem-solving across disciplines.',
      mission: 'Strengthen quantitative literacy, conduct mathematical modelling labs, and mentor students for higher studies.',
      contact_info: '90966 22683',
      email: 'dypcoei_incubation@dypatilef.com',
      order_num: 3,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Department of English',
      code: 'ENG',
      slug: 'english',
      image_url: '/uploads/departments/english-dept.png',
      description: 'Committed to literary appreciation, critical inquiry, business communication, and language laboratory-supported soft skills across all programmes.',
      establishment_year: '1984',
      hod_name: 'Dr. Meera Gokhale',
      hod_photo_url: '/uploads/faculty/faculty-default.png',
      hod_message: 'Language opens doors to empathy, leadership, and lifelong learning. Our language lab empowers students from rural and semi-urban backgrounds.',
      vision: 'To develop articulate, culturally sensitive communicators and critical thinkers.',
      mission: 'Enhance reading, writing, and workplace communication skills alongside literary scholarship and translation studies.',
      contact_info: '90966 22683',
      email: 'dypcoei_incubation@dypatilef.com',
      order_num: 4,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Department of Physics',
      code: 'PHY',
      slug: 'physics',
      image_url: '/uploads/departments/physics-dept.png',
      description: 'Dedicated to experimental and theoretical physics covering electronics, optics, materials science, and renewable energy instrumentation.',
      establishment_year: '1985',
      hod_name: 'Dr. Vikramaditya Patil',
      hod_photo_url: '/uploads/faculty/faculty-default.png',
      hod_message: 'Through inquiry-based experiments and instrumentation projects, students experience scientific discovery firsthand.',
      vision: 'To foster scientific temper, experimental proficiency, and sustainable materials research.',
      mission: 'Maintain modern optics and electronics laboratories and encourage student participation in science exhibitions and minor projects.',
      contact_info: '90966 22683',
      email: 'dypcoei_incubation@dypatilef.com',
      order_num: 5,
      status: 'active',
      is_active: 1,
    },
  ]);

  // 4. Programmes (UG & PG)
  const progIds = await insertMany('programmes', [
    {
      name: 'B.Sc. Computer Science',
      code: 'BSC-CS',
      slug: 'bsc-computer-science',
      department_id: deptIds[0],
      programme_type: 'UG',
      degree_type: 'Bachelor of Science',
      duration: '3 Years (6 Semesters)',
      semesters_count: 6,
      eligibility: '10+2 (Science) with Mathematics or equivalent from a recognized Board.',
      intake_capacity: 120,
      description: 'Three-year Choice Based Credit System (CBCS) undergraduate degree covering C/C++, Python, Data Structures, Operating Systems, DBMS, Web Technologies, and Cloud Fundamentals.',
      career_opportunities: 'Software Developer, QA Analyst, Systems Administrator, Data Analyst, MCA/M.Sc. Progression.',
      fee_info: 'As per approved fee structure (approx. Rs. 24,500/year demo figure)',
      image_url: '/uploads/departments/cs-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 1,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Bachelor of Computer Applications (BCA)',
      code: 'BCA',
      slug: 'bca',
      department_id: deptIds[0],
      programme_type: 'UG',
      degree_type: 'Bachelor of Computer Applications',
      duration: '3 Years (6 Semesters)',
      semesters_count: 6,
      eligibility: '10+2 in any stream with minimum 45% aggregate marks (40% for reserved categories as per norms).',
      intake_capacity: 120,
      description: 'Application-oriented degree focusing on full-stack web development, mobile applications, enterprise software engineering, and industry capstone project.',
      career_opportunities: 'Full-Stack Developer, UI/UX Engineer, IT Support Analyst, Application Consultant.',
      fee_info: 'Rs. 26,000/year (sample fee figure)',
      image_url: '/uploads/departments/cs-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 2,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'B.Com. (Accounting & Finance)',
      code: 'BCOM',
      slug: 'bcom-accounting-finance',
      department_id: deptIds[1],
      programme_type: 'UG',
      degree_type: 'Bachelor of Commerce',
      duration: '3 Years (6 Semesters)',
      semesters_count: 6,
      eligibility: '10+2 in Commerce or any stream from a recognized Higher Secondary Board.',
      intake_capacity: 240,
      description: 'Comprehensive commerce curriculum covering Corporate Accounting, Costing, Direct & Indirect Taxation (GST), Auditing, Financial Management, and Business Law.',
      career_opportunities: 'Tax Consultant, Accounts Executive, Banking & Insurance Officer, CA/CMA/MBA Aspirant.',
      fee_info: 'Rs. 11,800/year (sample fee figure)',
      image_url: '/uploads/departments/commerce-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 3,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'B.A. (English Literature)',
      code: 'BA-ENG',
      slug: 'ba-english-literature',
      department_id: deptIds[3],
      programme_type: 'UG',
      degree_type: 'Bachelor of Arts',
      duration: '3 Years (6 Semesters)',
      semesters_count: 6,
      eligibility: '10+2 or equivalent examination in Arts, Commerce, or Science stream.',
      intake_capacity: 120,
      description: 'Explores British, Indian Writing in English, Postcolonial Literature, Linguistics, Journalism, and Creative Writing under CBCS.',
      career_opportunities: 'Content Strategist, Educator, Media & Publishing, Civil Services, Public Relations.',
      fee_info: 'Rs. 9,500/year (sample fee figure)',
      image_url: '/uploads/departments/english-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 4,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'B.Sc. (Physics & Mathematics)',
      code: 'BSC-PM',
      slug: 'bsc-physics-mathematics',
      department_id: deptIds[4],
      programme_type: 'UG',
      degree_type: 'Bachelor of Science',
      duration: '3 Years (6 Semesters)',
      semesters_count: 6,
      eligibility: '10+2 Science with Physics and Mathematics.',
      intake_capacity: 90,
      description: 'Foundation in classical mechanics, quantum physics, electronics, differential equations, linear algebra, and laboratory instrumentation.',
      career_opportunities: 'Scientific Assistant, Lab Technologist, Teaching, M.Sc. & Research Fellowships.',
      fee_info: 'Rs. 14,200/year (sample fee figure)',
      image_url: '/uploads/departments/physics-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 5,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'M.Sc. Computer Science',
      code: 'MSC-CS',
      slug: 'msc-computer-science',
      department_id: deptIds[0],
      programme_type: 'PG',
      degree_type: 'Master of Science',
      duration: '2 Years (4 Semesters)',
      semesters_count: 4,
      eligibility: 'B.Sc. (Computer Science/IT) or BCA with minimum 50% aggregate marks.',
      intake_capacity: 60,
      description: 'Postgraduate specialization in Distributed Systems, Machine Learning, Cybersecurity, Advanced Algorithms, and one-semester Industry Internship/Dissertation.',
      career_opportunities: 'Software Architect, ML Engineer, Security Analyst, Doctoral Research & Academic Teaching.',
      fee_info: 'Rs. 36,000/year (sample fee figure)',
      image_url: '/uploads/departments/cs-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 6,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'M.Com. (Advanced Accounting & Finance)',
      code: 'MCOM',
      slug: 'mcom-accounting-finance',
      department_id: deptIds[1],
      programme_type: 'PG',
      degree_type: 'Master of Commerce',
      duration: '2 Years (4 Semesters)',
      semesters_count: 4,
      eligibility: 'B.Com. / BBA graduate from a recognized university with minimum 45% aggregate.',
      intake_capacity: 60,
      description: 'Postgraduate research-informed curriculum in International Finance, Strategic Cost Management, Corporate Governance, and Business Analytics.',
      career_opportunities: 'Financial Controller, Investment Analyst, Audit Associate, NET/SET Academic Track.',
      fee_info: 'Rs. 18,500/year (sample fee figure)',
      image_url: '/uploads/departments/commerce-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 7,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'M.Sc. Physics',
      code: 'MSC-PHY',
      slug: 'msc-physics',
      department_id: deptIds[4],
      programme_type: 'PG',
      degree_type: 'Master of Science',
      duration: '2 Years (4 Semesters)',
      semesters_count: 4,
      eligibility: 'B.Sc. with Physics as a principal subject (min. 50% aggregate).',
      intake_capacity: 30,
      description: 'Advanced theory and research training in Solid State Physics, Photonics, Embedded Instrumentation, and Computational Physics.',
      career_opportunities: 'R&D Scientist, Metrology Engineer, Junior Research Fellow, Higher Education Faculty.',
      fee_info: 'Rs. 28,000/year (sample fee figure)',
      image_url: '/uploads/departments/physics-dept.png',
      syllabus_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      order_num: 8,
      status: 'active',
      is_active: 1,
    },
  ]);

  // 5. Faculty & Non-Teaching Staff
  await insertMany('faculty', [
    {
      name: 'Dr. Arvind Kulkarni',
      designation: 'Professor & HOD',
      staff_category: 'teaching',
      department_id: deptIds[0],
      department: 'Department of Computer Science',
      qualification: 'Ph.D. (Computer Science), M.Sc. (CS), NET',
      specialization: 'Distributed Computing & Data Mining',
      teaching_experience: '19 Years',
      industry_experience: '3 Years',
      research_experience: '14 Years',
      experience: '22 Years',
      biography: 'Dr. Arvind Kulkarni leads the Computer Science department and coordinates departmental curriculum revision and academic audit initiatives.',
      research_interests: 'Educational Data Analytics, Cloud Architecture, Ethical AI',
      email: 'dypcoei_incubation@dypatilef.com',
      phone: '90966 22683',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 1,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Prof. Sneha Deshpande',
      designation: 'Assistant Professor',
      staff_category: 'teaching',
      department_id: deptIds[0],
      department: 'Department of Computer Science',
      qualification: 'M.Tech. (IT), SET',
      specialization: 'Web Engineering & Software Testing',
      teaching_experience: '9 Years',
      industry_experience: '2 Years',
      research_experience: '5 Years',
      experience: '11 Years',
      biography: 'Mentors undergraduate capstone projects and oversees industry-aligned coding bootcamps and LMS administration.',
      research_interests: 'Automated Software Testing, Progressive Web Apps',
      email: 'dypcoei_incubation@dypatilef.com',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 2,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Dr. Sunanda Deshmukh',
      designation: 'Associate Professor & HOD',
      staff_category: 'teaching',
      department_id: deptIds[1],
      department: 'Department of Commerce',
      qualification: 'Ph.D. (Commerce), M.Com., SET',
      specialization: 'Corporate Accounting & GST',
      teaching_experience: '17 Years',
      industry_experience: '2 Years',
      research_experience: '11 Years',
      experience: '19 Years',
      biography: 'Heads Commerce studies, coordinates MSME entrepreneurship clinics, and serves on the IQAC steering committee.',
      research_interests: 'MSME Financial Inclusion, Digital Taxation Compliance',
      email: 'dypcoei_incubation@dypatilef.com',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 3,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Prof. Raghavendra Joshi',
      designation: 'Associate Professor & HOD',
      staff_category: 'teaching',
      department_id: deptIds[2],
      department: 'Department of Mathematics',
      qualification: 'M.Sc. (Mathematics), M.Phil., NET',
      specialization: 'Functional Analysis & Operations Research',
      teaching_experience: '16 Years',
      industry_experience: '0 Years',
      research_experience: '9 Years',
      experience: '16 Years',
      biography: 'Coordinates remedial mathematics clinics, Vedic & competitive mathematics clubs, and numerical computation workshops.',
      research_interests: 'Optimization Models, Graph Theory',
      email: 'dypcoei_incubation@dypatilef.com',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 4,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Dr. Meera Gokhale',
      designation: 'Professor & HOD',
      staff_category: 'teaching',
      department_id: deptIds[3],
      department: 'Department of English',
      qualification: 'Ph.D. (English Literature), M.A., NET',
      specialization: 'Indian Literature & ELT',
      teaching_experience: '20 Years',
      industry_experience: '1 Year',
      research_experience: '15 Years',
      experience: '21 Years',
      biography: 'Chief Editor of the annual college magazine and convener of the Language & Soft Skills Development Cell.',
      research_interests: 'Translation Studies, Rural Learner ESL Pedagogy',
      email: 'dypcoei_incubation@dypatilef.com',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 5,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Dr. Vikramaditya Patil',
      designation: 'Associate Professor & HOD',
      staff_category: 'teaching',
      department_id: deptIds[4],
      department: 'Department of Physics',
      qualification: 'Ph.D. (Physics), M.Sc., GATE',
      specialization: 'Thin Films & Solar Energy Materials',
      teaching_experience: '15 Years',
      industry_experience: '1 Year',
      research_experience: '12 Years',
      experience: '16 Years',
      biography: 'Coordinates Campus Green & Energy Audit and guides undergraduate and postgraduate research projects in renewable materials.',
      research_interests: 'Photovoltaics, Optical Sensors',
      email: 'dypcoei_incubation@dypatilef.com',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 6,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Shri Pravin Sawant',
      designation: 'Office Superintendent',
      staff_category: 'non_teaching',
      department_id: null,
      department: 'Administration Office',
      qualification: 'M.Com., Diploma in Office Management',
      specialization: 'Student Scholarships & University Affiliation',
      teaching_experience: '0 Years',
      industry_experience: '14 Years',
      research_experience: '0 Years',
      experience: '14 Years',
      biography: 'Oversees admissions verification, scholarship desk operations, and statutory documentation.',
      email: 'dypcoei_incubation@dypatilef.com',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 7,
      status: 'active',
      is_active: 1,
    },
    {
      name: 'Smt. Kavita Nambiar',
      designation: 'Chief Librarian',
      staff_category: 'non_teaching',
      department_id: null,
      department: 'Central Library & Learning Resources',
      qualification: 'M.Lib.I.Sc., NET',
      specialization: 'Digital Library & INFLIBNET/N-LIST',
      teaching_experience: '4 Years',
      industry_experience: '12 Years',
      research_experience: '3 Years',
      experience: '16 Years',
      biography: 'Manages physical and digital library collections, KOHA automation, and plagiarism-checking support.',
      email: 'dypcoei_incubation@dypatilef.com',
      image_url: '/uploads/faculty/faculty-default.png',
      order_num: 8,
      status: 'active',
      is_active: 1,
    },
  ]);

  // 6. Academic Documents (Syllabus, Timetable, Calendar, Exam Schedule, Prospectus, Fee Structure, Student Downloads)
  await insertMany('academic_documents', [
    {
      doc_type: 'syllabus',
      title: 'B.Sc. Computer Science Complete CBCS Syllabus',
      description: 'Approved curriculum structure for Semesters I–VI including practical labs and electives.',
      department_id: deptIds[0],
      department_name: 'Department of Computer Science',
      programme_id: progIds[0],
      programme_name: 'B.Sc. Computer Science',
      academic_year: '2025-2026',
      semester: 'All Semesters',
      file_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      is_active: 1,
    },
    {
      doc_type: 'syllabus',
      title: 'B.Com. (Accounting & Finance) Syllabus 2025-26',
      description: 'Semester-wise syllabus covering Financial Accounting, Corporate Law, GST, and Auditing.',
      department_id: deptIds[1],
      department_name: 'Department of Commerce',
      programme_id: progIds[2],
      programme_name: 'B.Com. (Accounting & Finance)',
      academic_year: '2025-2026',
      semester: 'All Semesters',
      file_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      is_active: 1,
    },
    {
      doc_type: 'syllabus',
      title: 'M.Sc. Computer Science Curriculum & Dissertation Guidelines',
      description: 'Two-year PG syllabus including AI/ML tracks and Semester IV project rubrics.',
      department_id: deptIds[0],
      department_name: 'Department of Computer Science',
      programme_id: progIds[5],
      programme_name: 'M.Sc. Computer Science',
      academic_year: '2025-2026',
      semester: 'Sem I–IV',
      file_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf',
      is_active: 1,
    },
    {
      doc_type: 'timetable',
      title: 'Odd Semester Master Timetable — Science & Computing',
      description: 'Lecture and practical laboratory schedule for B.Sc. CS, BCA, and M.Sc. CS divisions.',
      department_id: deptIds[0],
      department_name: 'Department of Computer Science',
      programme_id: progIds[0],
      programme_name: 'B.Sc. Computer Science',
      academic_year: '2025-2026',
      semester: 'Semester I, III, V',
      file_url: '/uploads/timetable/sample-odd-sem-timetable.pdf',
      is_active: 1,
    },
    {
      doc_type: 'timetable',
      title: 'Commerce & Humanities Consolidated Timetable',
      description: 'Classrooms, tutorial batches, and skill-enhancement slots for B.Com. and B.A. programmes.',
      department_id: deptIds[1],
      department_name: 'Department of Commerce',
      programme_id: progIds[2],
      programme_name: 'B.Com. (Accounting & Finance)',
      academic_year: '2025-2026',
      semester: 'Semester I–VI',
      file_url: '/uploads/timetable/sample-odd-sem-timetable.pdf',
      is_active: 1,
    },
    {
      doc_type: 'calendar',
      title: 'Commencement of Odd Semester Lectures & Induction',
      description: 'Orientation for FY UG/PG students followed by regular academic sessions and mentor allocation.',
      academic_year: '2025-2026',
      semester: 'Odd Semester',
      category: 'academic',
      event_date: '2025-06-20',
      file_url: '/uploads/timetable/sample-odd-sem-timetable.pdf',
      is_active: 1,
    },
    {
      doc_type: 'calendar',
      title: 'Internal Continuous Assessment (CIE-I) & Project Synopsis Review',
      description: 'First internal unit tests, seminar presentations, and laboratory viva across departments.',
      academic_year: '2025-2026',
      semester: 'Odd Semester',
      category: 'exam',
      event_date: '2025-09-12',
      is_active: 1,
    },
    {
      doc_type: 'calendar',
      title: 'IQAC Academic Audit & Annual Cultural/Research Week',
      description: 'Inter-collegiate paper presentations, science exhibition, and internal quality review.',
      academic_year: '2025-2026',
      semester: 'Even Semester',
      category: 'event',
      event_date: '2026-02-14',
      is_active: 1,
    },
    {
      doc_type: 'exam_schedule',
      title: 'University End-Semester Practical & Theory Examination Schedule',
      description: 'Consolidated exam time slots and seat verification instructions.',
      academic_year: '2025-2026',
      semester: 'Even Semester',
      exam_type: 'University Final',
      event_date: '2026-04-06',
      file_url: '/uploads/timetable/sample-odd-sem-timetable.pdf',
      is_active: 1,
    },
    {
      doc_type: 'prospectus',
      title: 'College Prospectus & Information Brochure 2026-27 (Sample)',
      description: 'Complete admission guide covering programmes, eligibility, facilities, cells, and campus regulations.',
      academic_year: '2026-2027',
      file_url: '/uploads/prospectus/sample-college-prospectus.pdf',
      is_active: 1,
    },
    {
      doc_type: 'fee_structure',
      title: 'Approved Undergraduate & Postgraduate Fee Structure 2026-27 (Sample)',
      description: 'Programme-wise tuition, laboratory, library, and exam fee schedule for demonstration.',
      academic_year: '2026-2027',
      file_url: '/uploads/fee_structure/sample-fee-structure.pdf',
      is_active: 1,
    },
    {
      doc_type: 'student_download',
      title: 'Bonafide Certificate & Transcript Application Form',
      description: 'Printable student requisition form for bonafide certificate, transfer certificate, or transcript.',
      academic_year: '2025-2026',
      category: 'Administrative Forms',
      file_url: '/uploads/prospectus/sample-college-prospectus.pdf',
      is_active: 1,
    },
    {
      doc_type: 'student_download',
      title: 'Student Handbook & Anti-Ragging Undertaking Format',
      description: 'Campus guidelines, library membership rules, and statutory undertaking form.',
      academic_year: '2025-2026',
      category: 'Handbooks',
      file_url: '/uploads/policies/sample-code-of-conduct.pdf',
      is_active: 1,
    },
  ]);

  // 7. Homepage Banners
  await insertMany('homepage_banners', [
    {
      badge_text: 'Quality Higher Education & Institutional Excellence',
      title: 'Your College Name',
      subtitle: 'Empowering holistic undergraduate and postgraduate learning through outcome-based curricula, IQAC quality benchmarks, applied research, and inclusive student support.',
      image_url: '/uploads/banners/hero-campus.jpg',
      primary_cta_label: 'Explore Programmes',
      primary_cta_url: 'programmes.html',
      secondary_cta_label: 'NAAC & IQAC Portal',
      secondary_cta_url: 'naac.html',
      order_num: 1,
      is_active: 1,
    },
    {
      badge_text: 'IQAC & Accreditation Readiness Culture',
      title: 'Structured Quality Assurance & Transparent Governance',
      subtitle: 'Explore seven-criteria NAAC documentation templates, AQAR & SSR demonstration archives, best practices, and stakeholder feedback action taken reports.',
      image_url: '/uploads/banners/hero-science.jpg',
      primary_cta_label: 'View NAAC Criteria',
      primary_cta_url: 'naac-criteria.html',
      secondary_cta_label: 'About IQAC',
      secondary_cta_url: 'iqac.html',
      order_num: 2,
      is_active: 1,
    },
    {
      badge_text: 'Innovation, Internships & Campus Life',
      title: 'Fostering Research, Industry Partnerships & Careers',
      subtitle: 'Modern computing and science laboratories, active MoUs, NSS/NCC outreach, and dedicated Training & Placement guidance across all streams.',
      image_url: '/uploads/banners/hero-sports.jpg',
      primary_cta_label: 'Placements & Training',
      primary_cta_url: 'placements.html',
      secondary_cta_label: 'Admission Enquiry',
      secondary_cta_url: 'admission-enquiry.html',
      order_num: 3,
      is_active: 1,
    },
  ]);

  // 8. Announcements, Ticker Items, Upcoming Events, Circulars & Holidays
  await insertMany('announcements', [
    {
      title: 'UG & PG Admission Enquiries Open for Academic Year 2026-27',
      content: 'Prospective students seeking admission to B.Sc., BCA, B.Com., B.A., M.Sc., and M.Com. programmes can view eligibility guidelines and submit online admission enquiries.',
      category: 'admissions',
      priority: 'high',
      file_url: '/uploads/prospectus/sample-college-prospectus.pdf',
      is_active: 1,
    },
    {
      title: 'IQAC Stakeholder Feedback Portal Open for AY 2025-26',
      content: 'Students, faculty members, alumni, and employers are invited to submit curriculum and institutional quality feedback to support IQAC continuous improvement.',
      category: 'iqac',
      priority: 'high',
      is_active: 1,
    },
    {
      title: 'Department of Computer Science Industry Hackathon & Seminar',
      content: 'Two-day coding workshop and capstone demonstration scheduled in Auditorium Block B. Open for all FY/SY/TY Science and BCA learners.',
      category: 'academics',
      priority: 'medium',
      is_active: 1,
    },
  ]);

  await insertMany('ticker_items', [
    { text: 'Admissions 2026-27 Enquiry Portal Now Open for UG & PG Programmes', link: 'admission-enquiry.html', order_num: 1, is_active: 1 },
    { text: 'NAAC Sample Criteria & IQAC AQAR Demonstration Reports Published', link: 'naac.html', order_num: 2, is_active: 1 },
    { text: 'Submit Student, Faculty, Alumni & Employer Feedback for AY 2025-26', link: 'feedback.html', order_num: 3, is_active: 1 },
    { text: 'Download Odd/Even Semester Syllabi & Academic Calendar', link: 'syllabus.html', order_num: 4, is_active: 1 },
  ]);

  await insertMany('upcoming_events', [
    {
      title: 'National Conference on Sustainable Computing & Commerce Analytics',
      type: 'conference',
      department_id: deptIds[0],
      event_date: '2026-08-22',
      event_time: '09:30 AM',
      venue: 'Dr. C. V. Raman Auditorium',
      description: 'Inter-disciplinary paper presentations and keynote sessions on AI ethics, green IT, and fintech compliance.',
      image_url: '/uploads/events/event-seminar.png',
      is_active: 1,
    },
    {
      title: 'Campus Placement Drive & Pre-Placement Aptitude Bootcamp',
      type: 'placement',
      department_id: null,
      event_date: '2026-09-10',
      event_time: '10:00 AM',
      venue: 'Placement & Career Guidance Hall',
      description: 'Mock technical interviews, resume clinics, and recruiter interactions for final-year UG and PG cohorts.',
      image_url: '/uploads/banners/hero-campus.jpg',
      is_active: 1,
    },
    {
      title: 'Annual Alumni Homecoming & Mentoring Conclave',
      type: 'alumni',
      department_id: null,
      event_date: '2026-10-18',
      event_time: '04:00 PM',
      venue: 'Main Seminar Hall',
      description: 'Interactive career panel with alumni leaders across technology, banking, civil services, and research.',
      image_url: '/uploads/gallery/demo-campus.png',
      is_active: 1,
    },
  ]);

  await insertMany('circulars_holidays', [
    { type: 'circular', title: 'Anti-Ragging Affidavit & Campus Conduct Compliance Circular', event_date: '2026-06-18', file_url: '/uploads/policies/sample-code-of-conduct.pdf', description: 'All admitted UG and PG students must submit mandatory anti-ragging undertakings within 15 days of commencement.', is_active: 1 },
    { type: 'circular', title: 'Post-Matric & Merit Scholarship Renewal Notice', event_date: '2026-07-05', file_url: '/uploads/prospectus/sample-college-prospectus.pdf', description: 'Guidelines and verification checklist for state and institutional scholarships.', is_active: 1 },
    { type: 'holiday', title: 'Independence Day Flag Hoisting & Cultural Tribute', event_date: '2026-08-15', description: 'Ceremonial morning assembly by NCC & NSS units followed by patriotic cultural programme.', is_active: 1 },
    { type: 'holiday', title: 'Mid-Term Winter Recess', event_date: '2026-11-09', description: 'Two-week academic recess prior to odd-semester university examinations.', is_active: 1 },
  ]);

  // 9. Principal's Message, Governing Body, Milestones, Gallery
  await insertMany('principal_messages', [
    {
      principal_name: 'Dr. Sharadchandra Narayanan',
      qualification: 'M.Sc., Ph.D. (Physics), F.I.E.T.E.',
      designation: 'Principal',
      photo_url: '/uploads/leadership/principal.png',
      title: 'Building Academic Rigour with Social Responsibility',
      quote: 'True higher education transforms curiosity into competence and knowledge into compassionate service.',
      message: 'Welcome to Your College Name. Over four decades, our institution has endeavoured to combine strong academic foundations with accessible opportunities for learners from diverse backgrounds.\n\nAligned with the quality benchmarks of our Internal Quality Assurance Cell (IQAC) and National Assessment and Accreditation Council (NAAC) frameworks, our departments emphasize student-centric pedagogy, practical laboratory inquiry, interdisciplinary research, and transparent governance.\n\nWe invite students, parents, alumni, and academic partners to explore our programmes, research activities, and quality initiatives through this portal.',
      tenure_from: '2021',
      email: 'dypcoei_incubation@dypatilef.com',
      is_active: 1,
    },
  ]);

  await insertMany('governing_body', [
    {
      name: 'Shri Madhukar Deshpande',
      designation: 'Chairman, Your College Name Trust',
      member_group: 'governing_body',
      organization_role: 'President / Trust Nominee',
      qualification: 'M.E., Industrialist & Philanthropist',
      bio: 'Guides institutional infrastructure expansion, scholarship endowments, and governance transparency.',
      photo_url: '/uploads/leadership/chairperson.png',
      order_num: 1,
      is_active: 1,
    },
    {
      name: 'Adv. Sulabha Chitale',
      designation: 'Secretary, Governing Council',
      member_group: 'governing_body',
      organization_role: 'Management Nominee (Legal & Governance)',
      qualification: 'B.Com., LL.M.',
      bio: 'Advises on statutory compliance, institutional ethics policies, and staff welfare norms.',
      photo_url: '/uploads/leadership/chairperson.png',
      order_num: 2,
      is_active: 1,
    },
    {
      name: 'Dr. Sharadchandra Narayanan',
      designation: 'Principal & Ex-Officio Member Secretary',
      member_group: 'governing_body',
      organization_role: 'Head of Institution',
      qualification: 'M.Sc., Ph.D.',
      bio: 'Leads academic execution, IQAC coordination, and university statutory compliance.',
      photo_url: '/uploads/leadership/principal.png',
      order_num: 3,
      is_active: 1,
    },
    {
      name: 'Dr. Sunanda Deshmukh',
      designation: 'Senior Faculty Representative',
      member_group: 'management',
      organization_role: 'Teachers Nominee (Governing Council)',
      qualification: 'M.Com., Ph.D.',
      bio: 'Represents faculty perspectives on curriculum enrichment and student welfare initiatives.',
      photo_url: '/uploads/faculty/faculty-default.png',
      order_num: 4,
      is_active: 1,
    },
    {
      name: 'Prof. Arvind Kulkarni',
      designation: 'IQAC Coordinator (Special Invitee)',
      member_group: 'management',
      organization_role: 'Quality Assurance Representative',
      qualification: 'Ph.D. (CS)',
      bio: 'Presents annual quality benchmarks, academic audit actions, and accreditation documentation readiness.',
      photo_url: '/uploads/faculty/faculty-default.png',
      order_num: 5,
      is_active: 1,
    },
  ]);

  await insertMany('institutional_milestones', [
    { year_label: '1984', title: 'Foundation of College Campus', description: 'Established by Your College Name Trust offering foundational Arts and Commerce programmes to serve regional learners.', category: 'foundation', order_num: 1, is_active: 1 },
    { year_label: '1992', title: 'Expansion of Science & Laboratories Wing', description: 'Inauguration of dedicated Physics, Chemistry, and Mathematics wings along with the Central Reference Library.', category: 'academic', order_num: 2, is_active: 1 },
    { year_label: '1998', title: 'Introduction of Computer Science & IT Stream', description: 'Launched B.Sc. Computer Science and Campus Computer Centre to meet emerging digital workforce demand.', category: 'academic', order_num: 3, is_active: 1 },
    { year_label: '2014', title: 'Postgraduate & Research Enrichment Phase', description: 'Commenced M.Sc. Computer Science, M.Com., and institutionalized structured faculty research promotion.', category: 'research', order_num: 4, is_active: 1 },
    { year_label: '2022', title: 'Solar Green Campus & Digital LMS Modernization', description: 'Commissioned rooftop solar microgrid, rainwater harvesting, KOHA digital library, and outcome-based digital portal.', category: 'infrastructure', order_num: 5, is_active: 1 },
  ]);

  await insertMany('gallery', [
    { title: 'Main Academic Building & Courtyard', category: 'campus', image_url: '/uploads/gallery/demo-campus.png', description: 'Administrative wing and lush green courtyard.', is_active: 1 },
    { title: 'Computer Science Advanced Programming Lab', category: 'laboratories', department_id: deptIds[0], department_name: 'Department of Computer Science', image_url: '/uploads/infrastructure/cs-lab.png', description: 'High-speed workstation laboratory for UG and PG practicals.', is_active: 1 },
    { title: 'Central Reading Hall & N-LIST Access Desk', category: 'library', image_url: '/uploads/infrastructure/central-library.png', description: 'Quiet study hall equipped with digital resource terminals.', is_active: 1 },
    { title: 'NSS Village Cleanliness & Tree Plantation Drive', category: 'nss_ncc', image_url: '/uploads/student-life/nss-camp.png', description: 'Student volunteers participating in annual community outreach.', is_active: 1 },
    { title: 'Annual Cultural Youth Festival Stage', category: 'cultural', image_url: '/uploads/student-life/cultural-fest.png', description: 'Folk arts, debate, and classical music performances.', is_active: 1 },
  ]);

  // 10. NAAC Frameworks, Cycles, Traditional 7 Criteria + Reformed 10 Attributes, Key Indicators, Metrics, Documents, Reports & Certificates
  const fw7Row = await db.get("SELECT id FROM accreditation_frameworks WHERE code = 'RAF_7C' LIMIT 1");
  const fw10Row = await db.get("SELECT id FROM accreditation_frameworks WHERE code = 'MBGL_10A' LIMIT 1");
  const fw7Id = fw7Row.id;
  const fw10Id = fw10Row.id;

  const cycleIds = await insertMany('accreditation_cycles', [
    {
      framework_id: fw7Id,
      cycle_name: 'Sample Cycle 1 — Internal Demonstration (RAF 7 Criteria)',
      cycle_number: 1,
      accreditation_status: 'Sample Demonstration Record (Preparation & SSR Documentation)',
      grade_or_level: 'Sample Placeholder (Not an Official NAAC Grade)',
      cgpa: 'N/A (Demo)',
      accreditation_date: '2026-01-15',
      validity_period: 'Demonstration Cycle Only',
      remarks: 'Clearly labelled demonstration cycle illustrating how institutional cycles, metrics, and supporting evidence are organized. Verify current manuals on naac.gov.in.',
      is_current: 1,
      is_published: 1,
      is_active: 1,
    },
    {
      framework_id: fw10Id,
      cycle_name: 'Sample Reformed Framework Preview (Binary & MBGL)',
      cycle_number: 2,
      accreditation_status: 'Sample Demonstration Mapping (10 Quality Attributes)',
      grade_or_level: 'Sample Readiness Preview',
      cgpa: 'N/A',
      accreditation_date: '2026-06-01',
      validity_period: 'Demonstration Template Only',
      remarks: 'Illustrates configurable portal support for NEP-2020 reformed Binary & Maturity-Based Graded Levels (MBGL) alongside traditional 7 Criteria.',
      is_current: 0,
      is_published: 1,
      is_active: 1,
    },
  ]);

  // 7 Traditional NAAC Criteria
  const crit7Ids = await insertMany('naac_criteria', [
    { framework_id: fw7Id, criterion_number: 1, criterion_code: 'C1', title: 'Criterion 1: Curricular Aspects', short_name: 'Curricular Aspects', description: 'Focuses on effective curriculum planning, CBCS academic flexibility, cross-cutting issues (gender, environment, ethics), add-on certificate courses, and structured stakeholder feedback.', weightage: '100', display_order: 1, is_active: 1 },
    { framework_id: fw7Id, criterion_number: 2, criterion_code: 'C2', title: 'Criterion 2: Teaching, Learning and Evaluation', short_name: 'Teaching-Learning & Evaluation', description: 'Evaluates student enrolment diversity, mentor-mentee support, ICT-enabled student-centric pedagogy, faculty qualifications, transparent examination reforms, and attainment of Programme/Course Outcomes (PO/CO).', weightage: '350', display_order: 2, is_active: 1 },
    { framework_id: fw7Id, criterion_number: 3, criterion_code: 'C3', title: 'Criterion 3: Research, Innovations and Extension', short_name: 'Research, Innovations & Extension', description: 'Captures research mobilization grants, incubation ecosystem, peer-reviewed publications, institutional extension/outreach through NSS & NCC, and active functional MoUs.', weightage: '110', display_order: 3, is_active: 1 },
    { framework_id: fw7Id, criterion_number: 4, criterion_code: 'C4', title: 'Criterion 4: Infrastructure and Learning Resources', short_name: 'Infrastructure & Learning Resources', description: 'Addresses adequacy of classrooms, ICT seminar halls, laboratories, library automation (KOHA/N-LIST), campus bandwidth, IT upgrades, and maintenance procedures.', weightage: '100', display_order: 4, is_active: 1 },
    { framework_id: fw7Id, criterion_number: 5, criterion_code: 'C5', title: 'Criterion 5: Student Support and Progression', short_name: 'Student Support & Progression', description: 'Measures government & institutional scholarships, capability enhancement schemes, placement & higher-education progression, transparent grievance redressal, and alumni engagement.', weightage: '140', display_order: 5, is_active: 1 },
    { framework_id: fw7Id, criterion_number: 6, criterion_code: 'C6', title: 'Criterion 6: Governance, Leadership and Management', short_name: 'Governance, Leadership & Management', description: 'Assesses institutional vision & decentralized leadership, strategic institutional development plans, e-governance adoption, faculty empowerment, financial audits, and IQAC effectiveness.', weightage: '100', display_order: 6, is_active: 1 },
    { framework_id: fw7Id, criterion_number: 7, criterion_code: 'C7', title: 'Criterion 7: Institutional Values and Best Practices', short_name: 'Institutional Values & Best Practices', description: 'Showcases gender equity, campus energy & environmental sustainability audits, differently-abled accessibility, constitutional values, two flagship Best Practices, and Institutional Distinctiveness.', weightage: '100', display_order: 7, is_active: 1 },
  ]);

  // 10 Reformed Attributes (MBGL preview framework)
  await insertMany('naac_criteria', [
    { framework_id: fw10Id, criterion_number: 1, criterion_code: 'A1', title: 'Attribute 1: Curriculum Design & Pedagogical Flexibility', short_name: 'Curriculum Design', description: 'Outcome-based multidisciplinary curricula aligned with NEP-2020 credit mobility and skill integration.', weightage: '10%', display_order: 1, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 2, criterion_code: 'A2', title: 'Attribute 2: Faculty Competence & Academic Culture', short_name: 'Faculty Competence', description: 'Faculty development, continuous mentoring, and pedagogical innovation.', weightage: '10%', display_order: 2, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 3, criterion_code: 'A3', title: 'Attribute 3: Student Learning Outcomes & Assessment', short_name: 'Learning Outcomes', description: 'Continuous formative evaluation, project work, and documented competency attainment.', weightage: '10%', display_order: 3, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 4, criterion_code: 'A4', title: 'Attribute 4: Research, Innovation & Knowledge Creation', short_name: 'Research & Innovation', description: 'Institutional research output, funded projects, IPR awareness, and problem solving.', weightage: '10%', display_order: 4, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 5, criterion_code: 'A5', title: 'Attribute 5: Physical, Digital & Green Infrastructure', short_name: 'Digital & Green Infra', description: 'Smart learning spaces, LMS infrastructure, accessibility, and ecological campus stewardship.', weightage: '10%', display_order: 5, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 6, criterion_code: 'A6', title: 'Attribute 6: Governance, Transparency & Leadership', short_name: 'Governance & Leadership', description: 'Statutory councils, e-governance workflows, financial stewardship, and grievance systems.', weightage: '10%', display_order: 6, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 7, criterion_code: 'A7', title: 'Attribute 7: Internal Quality Assurance System', short_name: 'IQAC Systems', description: 'Self-study maturity, stakeholder feedback loops, and academic audits.', weightage: '10%', display_order: 7, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 8, criterion_code: 'A8', title: 'Attribute 8: Student Welfare, Career Progression & Inclusivity', short_name: 'Student Progression', description: 'Scholarships, placements, entrepreneurship support, and inclusive campus equity.', weightage: '10%', display_order: 8, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 9, criterion_code: 'A9', title: 'Attribute 9: Community Outreach & Social Impact', short_name: 'Community Outreach', description: 'NSS/NCC extension, adopted village partnerships, and civic education.', weightage: '10%', display_order: 9, is_active: 1 },
    { framework_id: fw10Id, criterion_number: 10, criterion_code: 'A10', title: 'Attribute 10: Institutional Sustainability & Best Practices', short_name: 'Best Practices', description: 'Distinctive mission alignment and replicable institutional best practices.', weightage: '10%', display_order: 10, is_active: 1 },
  ]);

  // Key Indicators for C1..C7
  const kiIds = await insertMany('naac_key_indicators', [
    { criterion_id: crit7Ids[0], indicator_code: '1.1', title: 'Curricular Planning and Implementation', description: 'Academic calendar execution, lesson planning & effective delivery.', display_order: 1, is_active: 1 },
    { criterion_id: crit7Ids[0], indicator_code: '1.3', title: 'Curriculum Enrichment', description: 'Cross-cutting issues & experiential project/field work.', display_order: 2, is_active: 1 },
    { criterion_id: crit7Ids[0], indicator_code: '1.4', title: 'Feedback System', description: 'Structured stakeholder feedback on curriculum.', display_order: 3, is_active: 1 },
    { criterion_id: crit7Ids[1], indicator_code: '2.3', title: 'Teaching-Learning Process', description: 'Experiential, participative & ICT-enabled learning.', display_order: 1, is_active: 1 },
    { criterion_id: crit7Ids[1], indicator_code: '2.6', title: 'Student Performance and Learning Outcomes', description: 'PO/CO communication & examination outcomes.', display_order: 2, is_active: 1 },
    { criterion_id: crit7Ids[2], indicator_code: '3.3', title: 'Research Publications and Awards', description: 'Departmental peer-reviewed scholarship.', display_order: 1, is_active: 1 },
    { criterion_id: crit7Ids[2], indicator_code: '3.5', title: 'Collaborations & MoUs', description: 'Functional linkages for internships & academic exchange.', display_order: 2, is_active: 1 },
    { criterion_id: crit7Ids[3], indicator_code: '4.1', title: 'Physical Facilities', description: 'Classrooms, labs, sports & accessibility facilities.', display_order: 1, is_active: 1 },
    { criterion_id: crit7Ids[3], indicator_code: '4.2', title: 'Library as a Learning Resource', description: 'Automation, N-LIST e-resources & reading room utilization.', display_order: 2, is_active: 1 },
    { criterion_id: crit7Ids[4], indicator_code: '5.1', title: 'Student Support', description: 'Scholarships, soft-skills & competitive coaching.', display_order: 1, is_active: 1 },
    { criterion_id: crit7Ids[4], indicator_code: '5.2', title: 'Student Progression', description: 'Placements and progression to higher studies.', display_order: 2, is_active: 1 },
    { criterion_id: crit7Ids[5], indicator_code: '6.5', title: 'Internal Quality Assurance System (IQAC)', description: 'IQAC meetings, academic audits & quality culture.', display_order: 1, is_active: 1 },
    { criterion_id: crit7Ids[6], indicator_code: '7.1', title: 'Institutional Values and Social Responsibilities', description: 'Gender equity, energy & environmental sustainability.', display_order: 1, is_active: 1 },
    { criterion_id: crit7Ids[6], indicator_code: '7.2', title: 'Best Practices', description: 'Two institutionally documented best practices.', display_order: 2, is_active: 1 },
  ]);

  // Metrics across all 7 Criteria (including published + under_review/draft for dashboard tracking)
  const metricIds = await insertMany('naac_metrics', [
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[0], key_indicator_id: kiIds[0],
      metric_number: 'Sample 1.1.1', metric_title: 'Effective Curriculum Delivery through Structured Academic Calendar & Teaching Plans',
      metric_type: 'QlM', metric_description: 'Demonstration metric documenting preparation of semester teaching plans, syllabus tracking, and CIE schedules. (Sample Template)',
      academic_year: '2025-2026', department_id: deptIds[0], coordinator_name: 'Dr. Arvind Kulkarni',
      external_links_json: JSON.stringify([{ label: 'Academic Calendar', url: 'academic-calendar.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 1, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[0], key_indicator_id: kiIds[2],
      metric_number: 'Sample 1.4.1', metric_title: 'Structured Feedback on Syllabus & Action Taken Report',
      metric_type: 'QnM', metric_description: 'Sample evidence of annual collection and analysis of feedback from students, faculty, alumni, and employers.',
      academic_year: '2024-2025', department_id: deptIds[1], coordinator_name: 'Dr. Sunanda Deshmukh',
      external_links_json: JSON.stringify([{ label: 'Feedback Portal', url: 'feedback.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 2, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[1], key_indicator_id: kiIds[3],
      metric_number: 'Sample 2.3.1', metric_title: 'Student-Centric Methods: Experiential, Participative & ICT-Enabled Learning',
      metric_type: 'QlM', metric_description: 'Illustrates departmental hackathons, case-study pedagogy, LMS blended modules, and mentoring documentation.',
      academic_year: '2025-2026', department_id: deptIds[0], coordinator_name: 'Prof. Sneha Deshpande',
      external_links_json: JSON.stringify([{ label: 'Departments', url: 'departments.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 1, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[2], key_indicator_id: kiIds[5],
      metric_number: 'Sample 3.3.1', metric_title: 'Research Publications, Workshops & Seed Grant Activities Summary',
      metric_type: 'QnM', metric_description: 'Consolidated departmental research output compilation across Science, Commerce, and Humanities.',
      academic_year: '2024-2025', department_id: deptIds[4], coordinator_name: 'Dr. Vikramaditya Patil',
      external_links_json: JSON.stringify([{ label: 'Publications', url: 'publications.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 1, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[3], key_indicator_id: kiIds[8],
      metric_number: 'Sample 4.2.1', metric_title: 'Library Automation using Integrated Library Management System & E-Resources',
      metric_type: 'QlM', metric_description: 'Documents OPAC cataloguing, e-journal access, and annual library expenditure demonstration record.',
      academic_year: '2025-2026', coordinator_name: 'Smt. Kavita Nambiar',
      external_links_json: JSON.stringify([{ label: 'Central Library', url: 'library.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 1, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[4], key_indicator_id: kiIds[9],
      metric_number: 'Sample 5.1.1', metric_title: 'Scholarships, Fee Concessions & Capability Building Guidance',
      metric_type: 'QnM', metric_description: 'Demonstrates scholarship beneficiaries and career/competitive guidance sessions.',
      academic_year: '2024-2025', coordinator_name: 'Shri Pravin Sawant',
      external_links_json: JSON.stringify([{ label: 'Scholarships', url: 'scholarships.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 1, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[5], key_indicator_id: kiIds[11],
      metric_number: 'Sample 6.5.2', metric_title: 'IQAC Quality Initiatives: Academic & Administrative Audits & Collaborations',
      metric_type: 'QlM', metric_description: 'Regular IQAC meetings, AAA follow-ups, feedback action reports, and quality training.',
      academic_year: '2025-2026', coordinator_name: 'Dr. Arvind Kulkarni',
      external_links_json: JSON.stringify([{ label: 'IQAC Portal', url: 'iqac.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 1, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[6], key_indicator_id: kiIds[12],
      metric_number: 'Sample 7.1.2', metric_title: 'Alternate Energy Initiatives, Rainwater Harvesting & Green Campus Audit',
      metric_type: 'QnM', metric_description: 'Covers campus solar generation, LED conservation, waste segregation, and green audit certificate template.',
      academic_year: '2025-2026', department_id: deptIds[4], coordinator_name: 'Dr. Vikramaditya Patil',
      external_links_json: JSON.stringify([{ label: 'Best Practices', url: 'best-practices.html' }]),
      internal_status: 'verified', publication_status: 'published', display_order: 1, is_active: 1,
    },
    {
      framework_id: fw7Id, cycle_id: cycleIds[0], criterion_id: crit7Ids[2], key_indicator_id: kiIds[6],
      metric_number: 'Sample 3.5.1', metric_title: 'Functional MoUs & Collaborative Activities Verification (Pending Review)',
      metric_type: 'QnM', metric_description: 'Internal verification draft pending IQAC final sign-off before public publication.',
      academic_year: '2025-2026', department_id: deptIds[0], coordinator_name: 'Prof. Sneha Deshpande',
      internal_status: 'under_review', publication_status: 'under_review', display_order: 2, is_active: 1,
    },
  ]);

  // 11. Central Documents Registry + Document Versions + NAAC Documents
  const docIds = await insertMany('documents', [
    {
      document_key: 'sample-ssr-summary-cycle1',
      title: 'Sample Self-Study Report (SSR) Summary Dossier',
      description: 'Clearly labelled sample SSR compilation illustrating seven-criteria institutional reporting.',
      category_slug: 'ssr-aqar',
      academic_year: '2025-2026',
      cycle_id: cycleIds[0],
      criterion_id: crit7Ids[0],
      metric_id: metricIds[0],
      file_url: '/uploads/documents/sample-ssr-draft.pdf',
      file_name: 'sample-ssr-draft.pdf',
      mime_type: 'application/pdf',
      file_size: 2048,
      version_number: 1,
      visibility: 'public',
      publication_status: 'published',
      is_active: 1,
    },
    {
      document_key: 'sample-c1-curriculum-dossier',
      title: 'Criterion 1 — Curriculum Delivery & Feedback Evidence (Sample)',
      description: 'Sample supporting evidence file for Criterion 1 metrics.',
      category_slug: 'naac-evidence',
      academic_year: '2025-2026',
      department_id: deptIds[0],
      cycle_id: cycleIds[0],
      criterion_id: crit7Ids[0],
      metric_id: metricIds[0],
      file_url: '/uploads/naac-docs/sample-c1-curriculum-evidence.pdf',
      file_name: 'sample-c1-curriculum-evidence.pdf',
      mime_type: 'application/pdf',
      file_size: 1920,
      version_number: 1,
      visibility: 'public',
      publication_status: 'published',
      is_active: 1,
    },
    {
      document_key: 'sample-internal-audit-restricted',
      title: 'Internal Quality Working Notes — Restricted DVV Draft (Sample Private File)',
      description: 'Strictly confidential internal verification notes stored outside static web directories.',
      category_slug: 'naac-evidence',
      academic_year: '2025-2026',
      cycle_id: cycleIds[0],
      file_url: 'private:documents/sample-internal-audit-working-notes.pdf',
      cloudinary_public_id: 'private:documents/sample-internal-audit-working-notes.pdf',
      file_name: 'sample-internal-audit-working-notes.pdf',
      mime_type: 'application/pdf',
      file_size: 1850,
      version_number: 1,
      visibility: 'private',
      publication_status: 'draft',
      is_active: 1,
    },
  ]);

  await insertMany('document_versions', [
    {
      document_id: docIds[0],
      version_number: 1,
      file_url: '/uploads/documents/sample-ssr-draft.pdf',
      file_name: 'sample-ssr-draft.pdf',
      mime_type: 'application/pdf',
      file_size: 2048,
      change_notes: 'Initial demonstration upload',
    },
  ]);

  await insertMany('naac_documents', [
    {
      metric_id: metricIds[0], criterion_id: crit7Ids[0], cycle_id: cycleIds[0], department_id: deptIds[0],
      document_id: docIds[1], title: 'Sample C1 — Academic Calendar & Course Plan Evidence',
      description: 'Demonstration evidence showing CBCS timetable and syllabus compliance.', academic_year: '2025-2026',
      file_url: '/uploads/naac-docs/sample-c1-curriculum-evidence.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      metric_id: metricIds[2], criterion_id: crit7Ids[1], cycle_id: cycleIds[0], department_id: deptIds[0],
      title: 'Sample C2 — Experiential Learning & ICT Pedagogy Evidence',
      description: 'Demonstration compilation of LMS usage, mentoring logs, and CIE evaluations.', academic_year: '2025-2026',
      file_url: '/uploads/naac-docs/sample-c2-tle-evidence.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      metric_id: metricIds[6], criterion_id: crit7Ids[5], cycle_id: cycleIds[0],
      title: 'Sample C6 — Academic & Administrative Audit (AAA) Report',
      description: 'External quality audit demonstration document.', academic_year: '2024-2025',
      file_url: '/uploads/audit-reports/sample-aaa-report-2024-25.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      metric_id: metricIds[7], criterion_id: crit7Ids[6], cycle_id: cycleIds[0], department_id: deptIds[4],
      title: 'Sample C7 — Green Campus & Energy Policy Document',
      description: 'Environmental conservation and solar utilization documentation.', academic_year: '2025-2026',
      file_url: '/uploads/policies/sample-green-policy.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
  ]);

  await insertMany('naac_reports', [
    {
      report_type: 'SSR', title: 'Sample Self-Study Report (SSR) — Complete Institutional Draft',
      cycle_id: cycleIds[0], submission_year: '2026', publication_date: '2026-01-20',
      summary: 'Comprehensive sample Self-Study Report template compiled by IQAC covering Curricular Aspects through Institutional Values.',
      file_url: '/uploads/documents/sample-ssr-draft.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      report_type: 'AQAR', title: 'Annual Quality Assurance Report (AQAR) 2024-2025 (Sample)',
      cycle_id: cycleIds[0], academic_year: '2024-2025', publication_date: '2025-09-15',
      summary: 'Sample AQAR detailing academic outcomes, research workshops, student support, and IQAC initiatives during 2024-25.',
      file_url: '/uploads/naac-reports/sample-aqar-2024-25.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      report_type: 'AQAR', title: 'Annual Quality Assurance Report (AQAR) 2023-2024 (Sample)',
      cycle_id: cycleIds[0], academic_year: '2023-2024', publication_date: '2024-09-10',
      summary: 'Archive sample AQAR for Academic Year 2023-2024.',
      file_url: '/uploads/naac-reports/sample-aqar-2024-25.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      report_type: 'IIQA', title: 'Sample IIQA Institutional Information Reference Dossier',
      cycle_id: cycleIds[0], submission_year: '2025', publication_date: '2025-11-05',
      summary: 'Illustrative Institutional Information for Quality Assessment (IIQA) eligibility & affiliation document checklist.',
      file_url: '/uploads/naac-reports/sample-iiqa-doc.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      report_type: 'DVV', title: 'Sample DVV Clarification Summary Template (Approved Public Version)',
      cycle_id: cycleIds[0], submission_year: '2026', publication_date: '2026-02-01',
      summary: 'Shows how DVV clarification summaries and metric-level reconciliations are tracked. Confidential verification working notes remain private.',
      file_url: '/uploads/naac-reports/sample-dvv-clarification.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
    {
      report_type: 'DVV', title: 'Internal Confidential DVV Verification Worksheet (Private)',
      cycle_id: cycleIds[0], submission_year: '2026',
      summary: 'Restricted working notes excluded from public DVV listing.',
      file_url: 'private:documents/sample-internal-audit-working-notes.pdf',
      cloudinary_public_id: 'private:documents/sample-internal-audit-working-notes.pdf',
      visibility: 'private', publication_status: 'draft', is_active: 1,
    },
    {
      report_type: 'SSS', title: 'Sample Student Satisfaction Survey (SSS) Aggregate Report 2024-25',
      cycle_id: cycleIds[0], academic_year: '2024-2025', publication_date: '2025-05-12',
      summary: 'Anonymized aggregate findings from internal institutional survey covering teaching quality, mentoring, library resources, and campus learning environment.',
      aggregate_metrics_json: JSON.stringify({
        totalRespondents: 642,
        overallMeanScore: '4.28 / 5.00',
        curriculumSatisfaction: '88%',
        teachingEffectiveness: '91%',
        mentoringSupport: '86%',
        note: 'Sample Demonstration Aggregate Only — Individual student responses are never displayed publicly.',
      }),
      file_url: '/uploads/naac-reports/sample-sss-summary.pdf', visibility: 'public', publication_status: 'published', is_active: 1,
    },
  ]);

  await insertMany('accreditation_certificates', [
    {
      title: 'Sample Accreditation Certificate Format (Demonstration Placeholder Only)',
      authority: 'NAAC Demonstration Template (Not an Official Award)',
      cycle_id: cycleIds[0],
      cycle_label: 'Sample Cycle 1 (Illustrative)',
      grade_or_level: 'Sample Placeholder',
      cgpa: 'N/A (Demo)',
      accreditation_date: '2026-01-15',
      validity_period: 'Illustrative Demonstration Document Only',
      certificate_url: '/uploads/naac-certificates/sample-certificate-format.pdf',
      remarks: 'Portal demonstration placeholder showing how published institutional accreditation certificates appear once obtained.',
      publication_status: 'published',
      is_active: 1,
    },
  ]);

  // 12. IQAC Members, Meetings, Minutes, ATRs, Activities, Best Practices, Institutional Distinctiveness, Audits
  await insertMany('iqac_members', [
    { name: 'Dr. Sharadchandra Narayanan', photo_url: '/uploads/leadership/principal.png', designation: 'Principal', department: 'Administration', iqac_role: 'Chairperson', appointment_date: '2024-06-15', tenure: '2024–2026', email: 'dypcoei_incubation@dypatilef.com', order_num: 1, is_active: 1 },
    { name: 'Dr. Arvind Kulkarni', photo_url: '/uploads/faculty/faculty-default.png', designation: 'Professor & HOD (Computer Science)', department: 'Department of Computer Science', iqac_role: 'IQAC Coordinator', appointment_date: '2024-06-15', tenure: '2024–2026', email: 'dypcoei_incubation@dypatilef.com', order_num: 2, is_active: 1 },
    { name: 'Dr. Sunanda Deshmukh', photo_url: '/uploads/faculty/faculty-default.png', designation: 'Associate Professor & HOD', department: 'Department of Commerce', iqac_role: 'Teacher Representative', appointment_date: '2024-06-15', tenure: '2024–2026', order_num: 3, is_active: 1 },
    { name: 'Dr. Meera Gokhale', photo_url: '/uploads/faculty/faculty-default.png', designation: 'Professor & HOD', department: 'Department of English', iqac_role: 'Teacher Representative', appointment_date: '2024-06-15', tenure: '2024–2026', order_num: 4, is_active: 1 },
    { name: 'Dr. Vikramaditya Patil', photo_url: '/uploads/faculty/faculty-default.png', designation: 'Associate Professor & HOD', department: 'Department of Physics', iqac_role: 'Teacher Representative', appointment_date: '2024-06-15', tenure: '2024–2026', order_num: 5, is_active: 1 },
    { name: 'Shri Madhukar Deshpande', photo_url: '/uploads/leadership/chairperson.png', designation: 'Chairman, Your College Name Trust', department: 'Management', iqac_role: 'Management Representative', appointment_date: '2024-06-15', tenure: '2024–2026', order_num: 6, is_active: 1 },
    { name: 'Shri Pravin Sawant', photo_url: '/uploads/faculty/faculty-default.png', designation: 'Office Superintendent', department: 'Administration', iqac_role: 'Senior Administrative Officer', appointment_date: '2024-06-15', tenure: '2024–2026', order_num: 7, is_active: 1 },
    { name: 'Ms. Ananya Ranade', photo_url: '/uploads/faculty/faculty-default.png', designation: 'Senior Engineering Manager (Alumnus)', department: 'Alumni Representative', iqac_role: 'External Stakeholder / Alumni', appointment_date: '2024-06-15', tenure: '2024–2026', order_num: 8, is_active: 1 },
  ]);

  const meetingIds = await insertMany('iqac_meetings', [
    {
      title: 'First Quarterly IQAC Meeting — AY 2025-26 Planning',
      meeting_date: '2025-07-12',
      academic_year: '2025-2026',
      venue: 'IQAC Board Room',
      agenda: '1. Review of 2024-25 AQAR compilation\n2. Approval of Academic Calendar & CIE schedule\n3. Planning FDP on Outcome-Based Education\n4. Green Campus & Energy Audit scheduling',
      participants: 'Dr. S. Narayanan, Dr. A. Kulkarni, Dr. S. Deshmukh, Dr. M. Gokhale, Dr. V. Patil, Shri P. Sawant, Ms. A. Ranade',
      notice_url: '/uploads/iqac-minutes/sample-iqac-minutes-q1.pdf',
      is_published: 1,
      is_active: 1,
    },
    {
      title: 'Second Quarterly IQAC Review — Mid-Year Quality Audit',
      meeting_date: '2025-11-18',
      academic_year: '2025-2026',
      venue: 'IQAC Board Room',
      agenda: '1. Review of departmental research publications & MoUs\n2. Analysis of odd-semester student feedback\n3. Preparations for Academic & Administrative Audit (AAA)',
      participants: 'All IQAC Core Members & Department HODs',
      notice_url: '/uploads/iqac-minutes/sample-iqac-minutes-q1.pdf',
      is_published: 1,
      is_active: 1,
    },
  ]);

  await insertMany('iqac_minutes', [
    {
      meeting_id: meetingIds[0],
      title: 'Minutes of First Quarterly IQAC Meeting (AY 2025-26)',
      meeting_date: '2025-07-12',
      academic_year: '2025-2026',
      minutes_summary: 'Reviewed criterion-wise data capture workflow across departments and approved the 2025-26 academic calendar.',
      decisions: 'Resolved to launch a centralized LMS module repository, mandate course outcome mapping in syllabus plans, and conduct an interdisciplinary research methodology FDP.',
      file_url: '/uploads/iqac-minutes/sample-iqac-minutes-q1.pdf',
      is_published: 1,
      is_active: 1,
    },
    {
      meeting_id: meetingIds[1],
      title: 'Minutes of Second Quarterly IQAC Review Meeting',
      meeting_date: '2025-11-18',
      academic_year: '2025-2026',
      minutes_summary: 'Evaluated mid-semester feedback trends and verified supporting evidence uploads for NAAC Criterion 1–7.',
      decisions: 'Recommended additional aptitude & soft-skill sessions for final-year UG/PG students and authorized External AAA visit in February.',
      file_url: '/uploads/iqac-minutes/sample-iqac-minutes-q1.pdf',
      is_published: 1,
      is_active: 1,
    },
  ]);

  await insertMany('iqac_action_reports', [
    {
      meeting_id: meetingIds[0],
      academic_year: '2025-2026',
      action_item: 'Conduct 3-day Faculty Development Programme on Outcome-Based Education (OBE) & CO-PO Attainment',
      responsible_department: 'IQAC & Department of Computer Science',
      target_date: '2025-09-15',
      completion_date: '2025-09-12',
      progress_status: 'completed',
      remarks: '42 faculty members participated; department-level CO-PO mapping sheets adopted.',
      file_url: '/uploads/iqac-atr/sample-iqac-atr-2025.pdf',
      is_published: 1,
      is_active: 1,
    },
    {
      meeting_id: meetingIds[1],
      academic_year: '2025-2026',
      action_item: 'Expand Career Guidance & Pre-Placement Aptitude Coaching for TY UG and PG students',
      responsible_department: 'Training & Placement Cell',
      target_date: '2026-01-31',
      completion_date: '2026-01-24',
      progress_status: 'completed',
      remarks: 'Six technical & soft-skills workshops delivered across Science, Commerce, and Humanities.',
      file_url: '/uploads/iqac-atr/sample-iqac-atr-2025.pdf',
      is_published: 1,
      is_active: 1,
    },
  ]);

  await insertMany('iqac_activities', [
    {
      title: 'National Workshop on NAAC Accreditation & Digital Documentation',
      activity_date: '2025-08-23',
      category: 'Quality Seminar',
      academic_year: '2025-2026',
      description: 'Oriented department coordinators and administrative staff on systematic metric indexing, document version control, and DVV accuracy.',
      outcomes: 'Standardized evidence templates implemented across all five departments.',
      image_url: '/uploads/events/event-seminar.png',
      doc_url: '/uploads/iqac-atr/sample-iqac-atr-2025.pdf',
      is_published: 1,
      is_active: 1,
    },
    {
      title: 'Faculty Development Programme on Outcome-Based Teaching & ICT Tools',
      activity_date: '2025-09-10',
      category: 'FDP',
      academic_year: '2025-2026',
      description: 'Hands-on training on blended LMS delivery, interactive quizzes, and Bloom Taxonomy alignment.',
      outcomes: 'Increased adoption of LMS continuous assessment modules by 85%.',
      image_url: '/uploads/banners/hero-science.jpg',
      doc_url: '/uploads/iqac-atr/sample-iqac-atr-2025.pdf',
      is_published: 1,
      is_active: 1,
    },
  ]);

  await insertMany('best_practices', [
    {
      title: 'Best Practice 1: Digital Learning & Blended LMS Equity Programme (Sample Practice)',
      academic_year: '2025-2026',
      objectives: '1. Ensure uninterrupted access to bilingual digital study notes, recorded demonstrations, and e-library resources.\n2. Bridge digital literacy gaps among first-generation and rural students.',
      context: 'Many students commute from nearby semi-urban and rural blocks where continuous campus presence outside class hours or costly reference books can constrain learning.',
      practice_description: 'Every department maintains structured digital course repositories integrated with open educational resources, N-LIST e-books, weekly online self-assessment quizzes, and Computer Centre open-access lab hours after lectures.',
      evidence_of_success: 'Over 92% active student login participation across odd and even semesters, measurable improvement in internal assignment submission timeliness, and positive feedback in Student Satisfaction Surveys.',
      challenges: 'Initial device/bandwidth variations among incoming first-year cohorts addressed through dedicated Campus Computer Centre open hours and downloadable low-bandwidth PDFs.',
      resources_required: 'Campus Wi-Fi, 120-workstation open access Computer Lab, INFLIBNET N-LIST subscription, and faculty orientation hours.',
      image_url: '/uploads/infrastructure/cs-lab.png',
      doc_url: '/uploads/naac-docs/sample-c2-tle-evidence.pdf',
      order_num: 1,
      is_published: 1,
      is_active: 1,
    },
    {
      title: 'Best Practice 2: Green Campus & Environmental Stewardship Initiative (Sample Practice)',
      academic_year: '2025-2026',
      objectives: '1. Minimize campus carbon footprint through solar energy and LED conservation.\n2. Cultivate student ecological responsibility via rainwater harvesting, e-waste recycling, and biodiversity audits.',
      context: 'Higher education institutions play an instrumental role in modelling climate-conscious daily habits and sustainable resource management.',
      practice_description: 'The college enforces a Single-Use Plastic Free Campus policy, operates rooftop solar arrays, conducts annual Green & Energy Audits jointly with Physics faculty and NSS volunteers, and maintains medicinal & native botanical plots.',
      evidence_of_success: 'Reduction in grid electricity consumption, active rainwater recharge pits across campus buildings, and participation of 300+ students in annual Van Mahotsav plantation drives.',
      challenges: 'Sustaining daily segregation habits across canteen and event spaces resolved through Eco-Club student ambassadors and clear signage.',
      resources_required: 'Solar PV panels, rainwater filtration tanks, vermicomposting pit, and Eco-Club monitoring team.',
      image_url: '/uploads/student-life/nss-camp.png',
      doc_url: '/uploads/policies/sample-green-policy.pdf',
      order_num: 2,
      is_published: 1,
      is_active: 1,
    },
  ]);

  await insertMany('institutional_distinctiveness', [
    {
      title: 'Empowering First-Generation & Rural Learners through Skill-Integrated Higher Education (Sample)',
      institutional_priority: 'Accessible, Inclusive & Employable Higher Education for Regional Youth',
      academic_year: '2025-2026',
      description: 'Positioned at the intersection of foundational liberal arts/sciences and practical workplace readiness, our college prioritizes systematic upliftment of first-generation learners without compromising academic depth.',
      objectives: 'Combine affordable university degrees with free Language Lab fluency coaching, Tally/Python add-on skills, zero-fee scholarship guidance desk, and community-rooted extension fieldwork.',
      activities: 'Diagnostic bridge workshops in Semester I, bilingual mentor-mentee groups, Earn-While-You-Learn library assistantships, and rural financial/digital literacy camps.',
      outcomes: 'Consistent university pass outcomes, rising female enrolment exceeding 54%, and steady progression into regional IT, banking, teaching, and public service careers.',
      image_url: '/uploads/gallery/demo-campus.png',
      doc_url: '/uploads/documents/sample-ssr-draft.pdf',
      is_published: 1,
      is_active: 1,
    },
  ]);

  await insertMany('audit_reports', [
    {
      title: 'Annual Academic and Administrative Audit (AAA) Report 2024-25 (Sample)',
      audit_type: 'Academic & Administrative Audit',
      academic_year: '2024-2025',
      audit_date: '2025-03-22',
      auditors: 'External Peer Review Panel (Two University Academic Auditors)',
      summary: 'Evaluated teaching plans, examination records, library holdings, departmental documentation, and administrative workflows.',
      recommendations: 'Further expand interdisciplinary certificate add-on courses and digitize alumni feedback tracking.',
      file_url: '/uploads/audit-reports/sample-aaa-report-2024-25.pdf',
      is_published: 1,
      is_active: 1,
    },
    {
      title: 'Campus Green, Energy & Environmental Audit Report 2024-25 (Sample)',
      audit_type: 'Green & Energy Audit',
      academic_year: '2024-2025',
      audit_date: '2025-02-14',
      auditors: 'Dept. of Physics & Accredited Environmental Assessment Cell (Demo)',
      summary: 'Measured campus electricity load, solar generation share, e-waste disposal compliance, and green cover density.',
      recommendations: 'Install motion-sensor lighting in corridor wings and upgrade lab UPS efficiency.',
      file_url: '/uploads/policies/sample-green-policy.pdf',
      is_published: 1,
      is_active: 1,
    },
  ]);

  // 13. Research & MoUs (Using safe fictional sample IDs — NO real DOIs or real patent numbers)
  await insertMany('research_publications', [
    {
      title: 'Low-Cost IoT Micro-Weather Telemetry for Rural Agricultural Campuses (Sample Record)',
      authors: 'Dr. Arvind Kulkarni, Prof. Sneha Deshpande',
      department_id: deptIds[0], department_name: 'Department of Computer Science',
      publication_type: 'Journal Article', journal_or_conference: 'Journal of Applied Computing Systems (Sample Journal)',
      publication_year: '2025', doi: 'Sample Ref: DEMO-PUB-2025-01',
      file_url: '/uploads/audit-reports/sample-aaa-report-2024-25.pdf',
      is_published: 1, is_active: 1,
    },
    {
      title: 'Digital Accounting & GST Adoption Challenges among Semi-Urban MSMEs (Sample Record)',
      authors: 'Dr. Sunanda Deshmukh',
      department_id: deptIds[1], department_name: 'Department of Commerce',
      publication_type: 'Journal Article', journal_or_conference: 'Review of Regional Commerce & Finance (Sample Journal)',
      publication_year: '2025', doi: 'Sample Ref: DEMO-PUB-2025-02',
      is_published: 1, is_active: 1,
    },
    {
      title: 'Thin-Film Metal Oxide Sensors for Ambient Ammonia Detection (Sample Record)',
      authors: 'Dr. Vikramaditya Patil',
      department_id: deptIds[4], department_name: 'Department of Physics',
      publication_type: 'Conference Proceedings', journal_or_conference: 'National Symposium on Materials & Photonics (Sample)',
      publication_year: '2024', doi: 'Sample Ref: DEMO-PUB-2024-03',
      is_published: 1, is_active: 1,
    },
    {
      title: 'Pedagogical Translanguaging in Undergraduate Communication Classrooms (Sample Record)',
      authors: 'Dr. Meera Gokhale',
      department_id: deptIds[3], department_name: 'Department of English',
      publication_type: 'Book Chapter', journal_or_conference: 'Contemporary Perspectives in Indian ELT (Sample Volume)',
      publication_year: '2024', doi: 'Sample Ref: DEMO-PUB-2024-04',
      is_published: 1, is_active: 1,
    },
  ]);

  await insertMany('research_projects', [
    {
      title: 'Solar-Powered Automated Drip Advisory Prototype for Botanical Gardens (Sample Minor Project)',
      principal_investigator: 'Dr. Vikramaditya Patil',
      co_investigators: 'Dr. Arvind Kulkarni',
      department_id: deptIds[4], department_name: 'Department of Physics',
      funding_agency: 'Institutional Seed Research Fund (Sample)',
      funding_amount: 'Rs. 1,45,000',
      start_date: '2024-08-01', end_date: '2026-03-31',
      project_status: 'ongoing',
      summary: 'Interdisciplinary Physics-CS minor project developing moisture & solar sensing modules tested in the college medicinal garden.',
      is_published: 1, is_active: 1,
    },
    {
      title: 'Financial Literacy & Micro-Enterprise Recordkeeping Assessment in Regional Block (Sample)',
      principal_investigator: 'Dr. Sunanda Deshmukh',
      department_id: deptIds[1], department_name: 'Department of Commerce',
      funding_agency: 'Your College Name Research Endowment (Sample)',
      funding_amount: 'Rs. 85,000',
      start_date: '2023-07-01', end_date: '2024-06-30',
      project_status: 'completed',
      summary: 'Field survey of 180 micro-retailers leading to free bilingual bookkeeping templates.',
      is_published: 1, is_active: 1,
    },
  ]);

  await insertMany('research_grants', [
    {
      title: 'Institutional Faculty Seed Grant for Interdisciplinary Prototyping',
      recipient_name: 'Dr. Arvind Kulkarni & Team',
      department_id: deptIds[0], department_name: 'Department of Computer Science',
      granting_agency: 'College Research & Development Cell (Sample)',
      grant_type: 'Seed Grant',
      amount: 'Rs. 1,20,000',
      sanction_year: '2025-2026',
      duration: '12 Months',
      status: 'sanctioned',
      is_published: 1, is_active: 1,
    },
    {
      title: 'National Seminar Travel & Publication Support Grant',
      recipient_name: 'Dr. Meera Gokhale',
      department_id: deptIds[3], department_name: 'Department of English',
      granting_agency: 'Institutional Academic Support Fund (Sample)',
      grant_type: 'Seminar Grant',
      amount: 'Rs. 60,000',
      sanction_year: '2024-2025',
      duration: '1 Event Cycle',
      status: 'utilized',
      is_published: 1, is_active: 1,
    },
  ]);

  await insertMany('patents', [
    {
      title: 'Low-Cost Optical Turbidity Reader for Student Chemistry & Water Quality Labs (Sample Entry)',
      inventors: 'Dr. Vikramaditya Patil, Dr. Arvind Kulkarni',
      department_id: deptIds[4], department_name: 'Department of Physics',
      application_number: 'SAMPLE-APP-2025-001 (Illustrative Only)',
      filing_date: '2025-02-18',
      patent_status: 'Sample Demonstration Entry',
      summary: 'Illustrative demonstration record showing patent/IPR tracking layout without inventing any official patent registry number.',
      is_published: 1, is_active: 1,
    },
    {
      title: 'Tactile Braille-Assisted Laboratory Resistor Board (Sample Entry)',
      inventors: 'Prof. Sneha Deshpande, Dr. Vikramaditya Patil',
      department_id: deptIds[0], department_name: 'Department of Computer Science',
      application_number: 'SAMPLE-APP-2024-002 (Illustrative Only)',
      filing_date: '2024-09-05',
      patent_status: 'Sample Demonstration Entry',
      summary: 'Illustrative accessibility hardware design entry for demonstration portal.',
      is_published: 1, is_active: 1,
    },
  ]);

  await insertMany('research_activities', [
    {
      title: 'Two-Day Workshop on Research Methodology, Academic Integrity & Plagiarism Ethics',
      activity_type: 'Workshop',
      department_id: deptIds[0], department_name: 'Department of Computer Science',
      activity_date: '2025-09-19',
      resource_person: 'Dr. R. Subramanian (Visiting Research Mentor)',
      participants_count: 95,
      description: 'Covered citation tools, research design, and open-source data analysis for PG students and faculty.',
      outcomes: 'All PG dissertation topics reviewed through Research Committee ethics checklist.',
      image_url: '/uploads/events/event-seminar.png',
      is_published: 1, is_active: 1,
    },
    {
      title: 'Interdisciplinary Student Research Poster & Innovation Expo (Avishkar Prep)',
      activity_type: 'Competition & Seminar',
      department_id: deptIds[4], department_name: 'Department of Physics',
      activity_date: '2025-12-06',
      resource_person: 'College Research & Innovation Cell',
      participants_count: 140,
      description: '36 student teams showcased working models across Commerce Analytics, Green Chemistry, and Computing.',
      outcomes: 'Top 6 student teams shortlisted for inter-university innovation convention.',
      image_url: '/uploads/achievements/ach-sample.png',
      is_published: 1, is_active: 1,
    },
  ]);

  await insertMany('mou_collaborations', [
    {
      organization_name: 'Sahyadri Digital Systems Pvt. Ltd. (Sample Industry Partner)',
      title: 'Industry Training, Web Development Internships & Guest Lecture MoU',
      collaboration_type: 'Industry',
      department_id: deptIds[0], department_name: 'Department of Computer Science',
      signing_date: '2024-07-10',
      validity: '3 Years (2024–2027)',
      objectives: 'Bridge academic computing curriculum with live software development workflows and provide summer internships.',
      activities: 'Conducted 40-hour Full-Stack Bootcamp, project mentoring, and 18 student internships.',
      outcomes: 'Improved final-year technical placement readiness.',
      image_url: '/uploads/infrastructure/cs-lab.png',
      status: 'active', is_published: 1, is_active: 1,
    },
    {
      organization_name: 'Pragati Chartered Accountancy & Tax Advisory Forum (Sample Partner)',
      title: 'Academic-Professional Collaboration in Tally, GST & Audit Practice',
      collaboration_type: 'Professional Body',
      department_id: deptIds[1], department_name: 'Department of Commerce',
      signing_date: '2024-08-22',
      validity: '5 Years (2024–2029)',
      objectives: 'Provide Commerce students practical exposure to return filing, audit working papers, and internship mentorship.',
      activities: 'Practical GST filing clinic and annual union budget analysis panel.',
      outcomes: '22 B.Com. & M.Com. students placed in regional finance internships.',
      image_url: '/uploads/departments/commerce-dept.png',
      status: 'active', is_published: 1, is_active: 1,
    },
  ]);

  // 14. Recruiters, Placements, Training Activities, Internships
  await insertMany('recruiters', [
    { company_name: 'Sahyadri Digital Systems (Demo)', industry_sector: 'IT & Software', website: 'https://example.com', logo_url: '/uploads/recruiters/recruiter-sample.png', hiring_roles: 'Junior Software Developer, QA Engineer', description: 'Campus software recruitment partner.', order_num: 1, is_active: 1 },
    { company_name: 'Deccan FinServe Ltd. (Demo)', industry_sector: 'Banking & Finance', website: 'https://example.com', logo_url: '/uploads/recruiters/recruiter-sample.png', hiring_roles: 'Accounts Associate, Financial Analyst', description: 'Recruits B.Com. and M.Com. graduates.', order_num: 2, is_active: 1 },
    { company_name: 'Konkan Cloud & Data Solutions (Demo)', industry_sector: 'Analytics & Cloud', website: 'https://example.com', logo_url: '/uploads/recruiters/recruiter-sample.png', hiring_roles: 'Associate Data Analyst, Cloud Support', description: 'Recruits BCA and M.Sc. Computer Science graduates.', order_num: 3, is_active: 1 },
    { company_name: 'Navbharat Media & Publishing (Demo)', industry_sector: 'Media & Communication', website: 'https://example.com', logo_url: '/uploads/recruiters/recruiter-sample.png', hiring_roles: 'Editorial Trainee, Content Associate', description: 'Recruits B.A. English Literature graduates.', order_num: 4, is_active: 1 },
  ]);

  await insertMany('placements', [
    {
      academic_year: '2024-2025', department_id: deptIds[0], department_name: 'Department of Computer Science',
      programme_name: 'B.Sc. Computer Science & BCA', students_eligible: 148, students_placed: 94,
      highest_package: '6.2 LPA (Sample)', average_package: '3.6 LPA (Sample)', median_package: '3.4 LPA (Sample)',
      recruiter_names: 'Sahyadri Digital Systems, Konkan Cloud Solutions',
      report_url: '/uploads/disclosures/sample-nirf-2025.pdf',
      confidential_notes: 'Internal student-wise offer letter verification log (hidden from public).',
      is_published: 1, is_active: 1,
    },
    {
      academic_year: '2024-2025', department_id: deptIds[1], department_name: 'Department of Commerce',
      programme_name: 'B.Com. & M.Com.', students_eligible: 185, students_placed: 102,
      highest_package: '4.8 LPA (Sample)', average_package: '3.1 LPA (Sample)', median_package: '3.0 LPA (Sample)',
      recruiter_names: 'Deccan FinServe Ltd., Pragati Advisory Forum',
      report_url: '/uploads/disclosures/sample-nirf-2025.pdf',
      is_published: 1, is_active: 1,
    },
    {
      academic_year: '2023-2024', department_id: deptIds[0], department_name: 'Department of Computer Science',
      programme_name: 'M.Sc. Computer Science', students_eligible: 48, students_placed: 39,
      highest_package: '7.0 LPA (Sample)', average_package: '4.4 LPA (Sample)', median_package: '4.2 LPA (Sample)',
      recruiter_names: 'Sahyadri Digital Systems, Konkan Cloud Solutions',
      is_published: 1, is_active: 1,
    },
  ]);

  await insertMany('training_activities', [
    {
      title: 'Quantitative Aptitude, Coding & Technical Interview Readiness Camp',
      category: 'Technical & Aptitude', academic_year: '2025-2026', department_name: 'All Final Year Departments',
      activity_date: '2025-09-25', trainer_name: 'T&P Cell & Industry Mentors', participants_count: 210,
      description: '30-hour structured training covering problem solving, DBMS fundamentals, communication etiquette, and mock GD/PI rounds.',
      outcomes: '92% students cleared mock baseline assessment.',
      image_url: '/uploads/banners/hero-campus.jpg', is_active: 1,
    },
    {
      title: 'Workplace Communication & Resume Portfolio Workshop',
      category: 'Soft Skills', academic_year: '2025-2026', department_name: 'Department of English & T&P Cell',
      activity_date: '2025-10-14', trainer_name: 'Dr. Meera Gokhale', participants_count: 165,
      description: 'Interactive workshop on ATS-friendly resumes, LinkedIn profiles, and professional email etiquette.',
      outcomes: 'Every participant finalized a verified placement portfolio.',
      image_url: '/uploads/departments/english-dept.png', is_active: 1,
    },
  ]);

  await insertMany('internships', [
    {
      title: 'Summer Web & Cloud Engineering Internship Cohort (Sample)',
      organization_name: 'Sahyadri Digital Systems Pvt. Ltd.',
      department_id: deptIds[0], department_name: 'Department of Computer Science',
      programme_name: 'B.Sc. CS / BCA / M.Sc. CS', academic_year: '2025-2026',
      duration: '8 Weeks (May–June)', stipend_info: 'Stipend Provided (Sample)',
      students_count: 25, description: 'Hands-on sprint working on REST APIs, database schemas, and QA test suites under senior mentors.',
      status: 'open', is_active: 1,
    },
    {
      title: 'Taxation, GST Compliance & Audit Practice Internship (Sample)',
      organization_name: 'Pragati Chartered Accountancy Forum',
      department_id: deptIds[1], department_name: 'Department of Commerce',
      programme_name: 'B.Com. / M.Com.', academic_year: '2025-2026',
      duration: '6 Weeks', stipend_info: 'Certificate + Allowance',
      students_count: 30, description: 'Practical training on Tally Prime, TDS returns, and statutory audit documentation.',
      status: 'open', is_active: 1,
    },
  ]);

  // 15. Scholarships, Achievements, Toppers, Student Life
  await insertMany('scholarships', [
    {
      title: 'State Government Post-Matric Scholarship Scheme (Demo Info)',
      provider_type: 'Government', eligibility: 'Domicile UG/PG students meeting statutory family income and attendance criteria.',
      benefit_amount: 'Full / Partial Tuition & Exam Fee Reimbursement', academic_year: '2025-2026',
      deadline: '2026-03-31', application_process: 'Apply through the state scholarship portal and submit verified printout at College Scholarship Desk.',
      doc_url: '/uploads/prospectus/sample-college-prospectus.pdf', is_active: 1,
    },
    {
      title: 'Institutional Merit-cum-Means Endowment Freeship (Sample Scheme)',
      provider_type: 'Institutional', eligibility: 'Top 5% academic performers in each stream with annual family income below institutional threshold.',
      benefit_amount: 'Rs. 5,000 – Rs. 10,000 Annual Grant (Sample)', academic_year: '2025-2026',
      deadline: '2026-02-28', application_process: 'Apply via Office Staff Scholarship Counter with previous semester marksheet.',
      doc_url: '/uploads/fee_structure/sample-fee-structure.pdf', is_active: 1,
    },
    {
      title: 'Dr. C. V. Raman Science Talent Support Grant (Sample Non-Govt)',
      provider_type: 'Philanthropic / Trust', eligibility: 'First-generation female learners enrolled in B.Sc. Physics, Mathematics, or Computer Science.',
      benefit_amount: 'Rs. 8,000/year Book & Lab Grant (Sample)', academic_year: '2025-2026',
      deadline: '2026-01-31', application_process: 'Recommended by Department HOD and ratified by Student Welfare Committee.',
      is_active: 1,
    },
  ]);

  await insertMany('university_toppers', [
    { student_name: 'Aishwarya Deshmukh', programme_name: 'B.Sc. Computer Science', department_name: 'Department of Computer Science', semester_or_year: 'TY Semester VI', percentage: '94.60%', cgpa: '9.82', rank_num: 1, academic_year: '2024-2025', image_url: '/uploads/toppers/topper-sample.png', remarks: 'University First Rank in Computer Science (Sample)', is_active: 1 },
    { student_name: 'Omkar Shirke', programme_name: 'M.Com. (Accounting & Finance)', department_name: 'Department of Commerce', semester_or_year: 'Part II Sem IV', percentage: '91.80%', cgpa: '9.54', rank_num: 2, academic_year: '2024-2025', image_url: '/uploads/toppers/topper-sample.png', remarks: 'Gold Medallist in Advanced Cost Accounting (Sample)', is_active: 1 },
    { student_name: 'Tanvi Nadkarni', programme_name: 'B.A. English Literature', department_name: 'Department of English', semester_or_year: 'TY Semester VI', percentage: '89.40%', cgpa: '9.30', rank_num: 3, academic_year: '2024-2025', image_url: '/uploads/toppers/topper-sample.png', remarks: 'Highest Aggregate in Humanities Stream (Sample)', is_active: 1 },
  ]);

  await insertMany('student_achievements', [
    { title: 'First Prize at Inter-University Smart Water Monitoring Hackathon (Sample)', recipient_type: 'student', student_name: 'Rohan Phadke & Team', department_id: deptIds[0], department_name: 'Department of Computer Science', programme_semester: 'TY B.Sc. CS', category: 'innovation', achievement_date: '2025-11-22', academic_year: '2025-2026', description: 'Designed an open-hardware campus water tank overflow prevention dashboard.', image_url: '/uploads/achievements/ach-sample.png', is_active: 1 },
    { title: 'Best Research Paper Award at State Commerce Colloquium (Sample)', recipient_type: 'faculty', student_name: 'Dr. Sunanda Deshmukh', department_id: deptIds[1], department_name: 'Department of Commerce', programme_semester: 'Faculty Research', category: 'award', achievement_date: '2025-10-08', academic_year: '2025-2026', description: 'Recognized for empirical study on rural SHG digital bookkeeping.', image_url: '/uploads/achievements/ach-sample.png', is_active: 1 },
    { title: 'Inter-Collegiate Athletics 400m Gold Medal (Sample)', recipient_type: 'student', student_name: 'Siddharth Pawar', department_id: deptIds[4], department_name: 'Department of Physics', programme_semester: 'SY B.Sc.', category: 'sports', achievement_date: '2025-12-12', academic_year: '2025-2026', description: 'Represented the college at zonal inter-university sports meet.', image_url: '/uploads/achievements/ach-sample.png', is_active: 1 },
  ]);

  await insertMany('student_life', [
    { title: '7-Day NSS Special Winter Village Camp — Cleanliness & Digital Literacy', category: 'nss', activity_date: '2025-12-20', venue: 'Adopted Village Pimpalgaon', participants_count: 100, description: 'Water conservation check-dams, health awareness rally, and Gram Panchayat digital literacy clinics.', outcomes: 'Constructed 3 contour bunds and trained 140 villagers on UPI safety.', image_url: '/uploads/student-life/nss-camp.png', is_active: 1 },
    { title: 'NCC Republic Day Combined Annual Training & Blood Donation Drive', category: 'ncc', activity_date: '2026-01-26', venue: 'College Parade Ground', participants_count: 85, description: 'Ceremonial guard of honour followed by campus voluntary blood donation camp collecting 112 units.', outcomes: 'Honoured by District Blood Bank for sustained youth civic service.', image_url: '/uploads/gallery/demo-campus.png', is_active: 1 },
    { title: 'Annual Inter-Collegiate Sports & Gymkhana Tournament', category: 'sports', activity_date: '2025-12-18', venue: 'College Sports Complex', participants_count: 320, description: 'Competitions across athletics, badminton, table tennis, chess, volleyball, and kabaddi.', outcomes: 'Selected 18 athletes for university zonal championships.', image_url: '/uploads/banners/hero-campus.png', is_active: 1 },
    { title: 'Spandan — Annual Cultural Youth Festival & Classical Arts', category: 'cultural', activity_date: '2026-01-17', venue: 'Main Auditorium', participants_count: 410, description: 'Three days of classical vocal, folk dance, one-act plays, debate, and fine arts exhibitions.', outcomes: 'Fosters artistic expression and cross-departmental camaraderie.', image_url: '/uploads/student-life/cultural-fest.png', is_active: 1 },
    { title: 'Industrial Field Visit to Software Technology Park & Instrumentation Unit', category: 'industrial_visits', department_id: deptIds[0], department_name: 'Department of Computer Science', activity_date: '2025-09-28', venue: 'Regional IT & Manufacturing Cluster', participants_count: 72, description: 'Guided factory and data-centre walkthrough observing Agile devops workflows and QA automation.', outcomes: 'Connected final-year students with capstone mentors.', image_url: '/uploads/infrastructure/cs-lab.png', is_active: 1 },
    { title: 'Community Extension: Senior Citizen Cyber Safety & Financial Awareness', category: 'extension', activity_date: '2025-11-11', venue: 'Campus Auditorium Hall', participants_count: 60, description: 'Students of Commerce and Computer Science demonstrated OTP safety, passbook digitization, and grievance helplines.', outcomes: 'Reached 220 local citizens with bilingual safety booklets.', image_url: '/uploads/student-life/nss-camp.png', is_active: 1 },
  ]);

  // 16. Statutory & Institutional Committees (10 Categories from Section 28)
  const commIds = await insertMany('committees', [
    { name: 'Anti-Ragging Committee & Squad', slug: 'anti-ragging-committee', category: 'Statutory', description: 'Ensures a completely ragging-free, safe, and respectful learning environment across classrooms, hostels, and common spaces in compliance with UGC regulations.', objectives: 'Zero tolerance toward ragging; immediate inquiry into complaints; preventive campus sensitization.', functions: 'Verify anti-ragging undertakings, conduct surprise campus visits, counsel fresher batches.', chairperson_name: 'Dr. Sharadchandra Narayanan', chairperson_designation: 'Principal', coordinator_name: 'Prof. Raghavendra Joshi', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Principal Office Wing', order_num: 1, is_active: 1 },
    { name: 'Internal Complaints Committee (ICC)', slug: 'internal-complaints-committee', category: 'Statutory', description: 'Constituted in accordance with the Sexual Harassment of Women at Workplace Act to uphold dignity, gender equality, and confidential redressal.', objectives: 'Provide confidential, time-bound, and impartial redressal while conducting gender-sensitization workshops.', functions: 'Receive confidential complaints, conduct inquiry proceedings, recommend preventive measures.', chairperson_name: 'Dr. Sunanda Deshmukh', chairperson_designation: 'Presiding Officer', coordinator_name: 'Dr. Meera Gokhale', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Room 108, Women Welfare Cell', order_num: 2, is_active: 1 },
    { name: 'Grievance Redressal Committee (SGRC)', slug: 'grievance-redressal-committee', category: 'Statutory', description: 'Addresses academic, administrative, examination, and campus facility grievances submitted by students or staff fairly and transparently.', objectives: 'Ensure accessible and accountable resolution within 15 working days.', functions: 'Scrutinize online/offline grievances, coordinate departmental resolution, maintain confidential logs.', chairperson_name: 'Dr. Sharadchandra Narayanan', chairperson_designation: 'Chairperson', coordinator_name: 'Dr. Meera Gokhale', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Student Support Centre', order_num: 3, is_active: 1 },
    { name: 'Examination Committee', slug: 'examination-committee', category: 'Academic', description: 'Supervises continuous internal evaluation (CIE), practical schedules, university exam logistics, and result grievance scrutiny.', objectives: 'Uphold strict confidentiality, fairness, and timely declaration of internal assessment marks.', functions: 'Schedule unit tests, publish exam timetables, monitor exam halls.', chairperson_name: 'Prof. Raghavendra Joshi', chairperson_designation: 'Controller of Examinations (Internal)', coordinator_name: 'Prof. Sneha Deshpande', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Examination Control Room', order_num: 4, is_active: 1 },
    { name: 'Library Advisory Committee', slug: 'library-committee', category: 'Academic', description: 'Recommends annual book/e-journal procurement, digital database renewals (N-LIST), and reading room upgrades.', objectives: 'Align learning resource acquisition with departmental curricula and student demand.', functions: 'Approve departmental book indents, review library footfall & feedback.', chairperson_name: 'Dr. Meera Gokhale', chairperson_designation: 'Convener', coordinator_name: 'Smt. Kavita Nambiar', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Central Library', order_num: 5, is_active: 1 },
    { name: 'Research & Innovation Committee', slug: 'research-committee', category: 'Academic', description: 'Promotes faculty publications, institutional seed grants, ethics review, patents awareness, and industry-academia MoUs.', objectives: 'Strengthen research culture across UG and PG departments.', functions: 'Scrutinize seed-grant proposals, organize IPR/research workshops.', chairperson_name: 'Dr. Vikramaditya Patil', chairperson_designation: 'Research Dean / Convener', coordinator_name: 'Dr. Arvind Kulkarni', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Science Wing, R&D Cell', order_num: 6, is_active: 1 },
    { name: 'Admission Committee', slug: 'admission-committee', category: 'Administrative', description: 'Executes merit-based transparent admissions in alignment with affiliating university and state reservation norms.', objectives: 'Guide applicants on eligibility, fee concessions, and document verification.', functions: 'Verify qualifying marksheets, counsel applicants, publish merit lists.', chairperson_name: 'Dr. Sunanda Deshmukh', chairperson_designation: 'Admission Convener', coordinator_name: 'Shri Pravin Sawant', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Admission Helpdesk', order_num: 7, is_active: 1 },
    { name: 'Student Welfare Committee', slug: 'student-welfare-committee', category: 'Student Support', description: 'Coordinates student council activities, Earn-While-You-Learn schemes, anti-addiction drives, and mentoring support.', objectives: 'Support overall student wellbeing and inclusive campus integration.', functions: 'Review freeship needs, coordinate orientation and counselling.', chairperson_name: 'Dr. Meera Gokhale', chairperson_designation: 'Student Development Officer', coordinator_name: 'Prof. Sneha Deshpande', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Student Support Hall', order_num: 8, is_active: 1 },
    { name: 'Sports Committee', slug: 'sports-committee', category: 'Student Support', description: 'Organizes annual college athletics, indoor games, yoga sessions, and university team selection trials.', objectives: 'Encourage physical fitness and sportsmanship across all programmes.', functions: 'Maintain gymkhana equipment, schedule coaching camps.', chairperson_name: 'Dr. Vikramaditya Patil', chairperson_designation: 'Gymkhana Chairperson', coordinator_name: 'Director of Physical Education', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Sports Gymkhana', order_num: 9, is_active: 1 },
    { name: 'Cultural Committee', slug: 'cultural-committee', category: 'Student Support', description: 'Curates Spandan cultural fest, theatre, debate, literary clubs, and regional youth festival contingents.', objectives: 'Nurture creative talent, cultural harmony, and public speaking confidence.', functions: 'Conduct auditions, prepare youth festival teams, coordinate stage events.', chairperson_name: 'Dr. Meera Gokhale', chairperson_designation: 'Cultural Convener', coordinator_name: 'Prof. Sneha Deshpande', official_email: 'dypcoei_incubation@dypatilef.com', office_location: 'Auditorium Cultural Wing', order_num: 10, is_active: 1 },
  ]);

  await insertMany('committee_members', [
    { committee_id: commIds[0], member_name: 'Dr. Sharadchandra Narayanan', designation: 'Principal', department: 'Administration', committee_role: 'Chairperson', order_num: 1, is_active: 1 },
    { committee_id: commIds[0], member_name: 'Prof. Raghavendra Joshi', designation: 'HOD Mathematics', department: 'Mathematics', committee_role: 'Coordinator', order_num: 2, is_active: 1 },
    { committee_id: commIds[1], member_name: 'Dr. Sunanda Deshmukh', designation: 'HOD Commerce', department: 'Commerce', committee_role: 'Presiding Officer', order_num: 1, is_active: 1 },
    { committee_id: commIds[1], member_name: 'Dr. Meera Gokhale', designation: 'HOD English', department: 'English', committee_role: 'Senior Faculty Member', order_num: 2, is_active: 1 },
    { committee_id: commIds[2], member_name: 'Dr. Meera Gokhale', designation: 'Professor', department: 'English', committee_role: 'Grievance Coordinator', order_num: 1, is_active: 1 },
  ]);

  await insertMany('committee_reports', [
    { committee_id: commIds[0], report_type: 'minutes', title: 'Anti-Ragging Orientation & Zero-Incident Annual Compliance Report (Sample)', academic_year: '2025-2026', event_date: '2025-07-25', summary: 'All first-year orientation sessions completed; zero ragging incidents recorded.', file_url: '/uploads/policies/sample-code-of-conduct.pdf', visibility: 'public', is_active: 1 },
    { committee_id: commIds[2], report_type: 'minutes', title: 'SGRC Confidential Investigation Inquiry Log (Private — Not Public)', academic_year: '2025-2026', event_date: '2025-10-05', summary: 'Confidential case deliberation records restricted to Grievance Committee admins.', visibility: 'private', is_active: 1 },
  ]);

  // 17. Infrastructure (covering all Section 29 categories)
  await insertMany('infrastructure', [
    { name: 'Central Knowledge Library & Digital Reading Hall', category: 'Library', description: '28,500+ reference textbooks, 65 peer-reviewed print journals, INFLIBNET N-LIST e-resources, KOHA automated OPAC terminals, and 150-seat silent reading room.', capacity: '150 Readers', area_sqft: '4,800 sq.ft.', equipment_info: 'KOHA ILMS, Barcode Issue/Return, 16 E-Resource Terminals, Plagiarism Check Desk', timings: '8:00 AM – 6:30 PM (Mon–Sat)', image_url: '/uploads/infrastructure/central-library.png', order_num: 1, is_active: 1 },
    { name: 'Advanced Computing & Software Engineering Laboratory', category: 'Laboratories', department_id: deptIds[0], department_name: 'Department of Computer Science', description: 'Equipped with 60 networked workstations, dual-OS environments, high-speed leased line, smart board projection, and server rack.', capacity: '60 Systems', area_sqft: '1,650 sq.ft.', equipment_info: 'Intel Core i5/i7 Workstations, Linux & Windows, Projectors, Gigabit LAN', timings: '8:30 AM – 5:30 PM', image_url: '/uploads/infrastructure/cs-lab.png', order_num: 2, is_active: 1 },
    { name: 'Optics, Solid-State Physics & Electronics Laboratory', category: 'Laboratories', department_id: deptIds[4], department_name: 'Department of Physics', description: 'Dark room for spectrometry, CRO stations, laser interferometry kits, and microcontroller prototyping benches.', capacity: '40 Students/Batch', area_sqft: '1,800 sq.ft.', equipment_info: 'Digital Oscilloscopes, Spectrometers, Hall Effect Apparatus, Solar Kits', timings: '9:00 AM – 5:00 PM', image_url: '/uploads/departments/physics-dept.png', order_num: 3, is_active: 1 },
    { name: 'ICT-Enabled Smart Classrooms (24 Rooms)', category: 'Classrooms', description: 'Well-ventilated gallery and standard classrooms fitted with ceiling LCD projectors, green boards, podium audio, and Wi-Fi access.', capacity: '60–100 Seats/Room', area_sqft: '22,000 sq.ft. total', equipment_info: 'LCD Projectors, Smart Lecterns, Podium Microphones, Acoustic Panels', timings: '7:30 AM – 5:30 PM', image_url: '/uploads/infrastructure/main-building.png', order_num: 4, is_active: 1 },
    { name: 'Campus Computer Centre & Language Lab', category: 'Computer Centre', description: 'Open-access student computing centre paired with 30-booth interactive English communication & phonetics language lab.', capacity: '90 Terminals', area_sqft: '2,100 sq.ft.', equipment_info: 'Headset Booths, Language Software, High-Speed Wi-Fi, Printers', timings: '8:30 AM – 6:00 PM', image_url: '/uploads/infrastructure/cs-lab.png', order_num: 5, is_active: 1 },
    { name: 'IQAC & Academic Seminar Hall', category: 'Seminar Halls', description: 'Air-conditioned 180-seat seminar hall for IQAC conferences, FDP workshops, and guest lectures.', capacity: '180 Seats', area_sqft: '2,200 sq.ft.', equipment_info: 'Dual 4K Projection, Hybrid Conferencing Camera, Dolby Sound', timings: 'By Schedule', image_url: '/uploads/events/event-seminar.png', order_num: 6, is_active: 1 },
    { name: 'Dr. C. V. Raman Main Auditorium', category: 'Auditorium', description: 'Acoustic multipurpose auditorium hosting convocations, cultural festivals, induction ceremonies, and placement drives.', capacity: '650 Seats', area_sqft: '6,500 sq.ft.', equipment_info: 'Stage Lighting, Acoustic Treatment, Green Rooms, Live Streaming Setup', timings: 'By Institutional Booking', image_url: '/uploads/student-life/cultural-fest.png', order_num: 7, is_active: 1 },
    { name: 'Outdoor Athletics Track & Indoor Gymkhana', category: 'Sports Facilities', description: '200m track, volleyball & kabaddi courts, indoor badminton hall, fitness gymnasium, and yoga pavilion.', capacity: 'Multi-sport Complex', area_sqft: '32,000 sq.ft.', equipment_info: 'Fitness Stations, Table Tennis Boards, Chess & Carrom Sets, Floodlights', timings: '6:30 AM – 7:00 PM', image_url: '/uploads/banners/hero-campus.png', order_num: 8, is_active: 1 },
    { name: 'Divyangjan-Friendly Accessibility Infrastructure', category: 'Accessibility Facilities', description: 'Barrier-free campus with tactile pathways, gentle ramps at all building entrances, elevator access, and disabled-friendly washrooms.', capacity: 'All Academic Blocks', area_sqft: 'Campus-wide', equipment_info: 'Wheelchair Ramps, Passenger Lift, Screen-Reader Terminals in Library, Tactile Signage', timings: 'All Working Hours', image_url: '/uploads/infrastructure/main-building.png', order_num: 9, is_active: 1 },
    { name: 'Residential Hostel, Hygienic Canteen & Bus Transport', category: 'Hostel, Canteen & Transport', description: 'Supervised women hostel annex, FSSAI-compliant affordable campus canteen, RO drinking water stations, and scheduled college buses.', capacity: '120 Hostel Seats | 180 Canteen Seats', equipment_info: '24x7 Security, Solar Water Heating, Subsidized Meal Counters, 4 Campus Buses', timings: 'Daily Operational Hours', image_url: '/uploads/gallery/demo-campus.png', order_num: 10, is_active: 1 },
  ]);

  // 18. Institutional Policies & Mandatory Disclosures
  await insertMany('institutional_policies', [
    { title: 'Institutional Code of Conduct & Academic Integrity Policy (Sample)', category: 'Code of Conduct', description: 'Expectations of ethical conduct for students, teaching faculty, and administrative staff.', academic_year: '2025-2026', publication_date: '2025-07-01', file_url: '/uploads/policies/sample-code-of-conduct.pdf', status: 'published', is_active: 1 },
    { title: 'Green Campus, Energy Conservation & E-Waste Management Policy (Sample)', category: 'Environmental Policy', description: 'Guidelines for single-use plastic prohibition, solar maintenance, water harvesting, and certified e-waste disposal.', academic_year: '2025-2026', publication_date: '2025-07-10', file_url: '/uploads/policies/sample-green-policy.pdf', status: 'published', is_active: 1 },
    { title: 'Research Promotion, Seed Grant & Plagiarism Prevention Regulations (Sample)', category: 'Research Policy', description: 'Eligibility criteria for institutional seed grants, seminar travel support, and mandatory similarity checks.', academic_year: '2025-2026', publication_date: '2025-08-05', file_url: '/uploads/documents/sample-ssr-draft.pdf', status: 'published', is_active: 1 },
    { title: 'Examination, Internal Assessment & Attendance Regulations (Sample)', category: 'Academic Regulations', description: 'Transparent norms governing CIE marks, re-evaluation, and university attendance thresholds.', academic_year: '2025-2026', publication_date: '2025-06-25', file_url: '/uploads/syllabus/sample-bsc-cs-syllabus.pdf', status: 'published', is_active: 1 },
  ]);

  await insertMany('institutional_disclosures', [
    { title: 'Mandatory Public Disclosure Statement (Illustrative College Dossier)', category: 'Mandatory Disclosure', description: 'Summary of college trust registration, governing body, faculty qualifications, fee structure, and statutory committees.', academic_year: '2025-2026', publication_date: '2025-08-12', reference_code: 'SAMPLE-DISC-2025-01', file_url: '/uploads/disclosures/sample-mandatory-disclosure.pdf', status: 'published', is_active: 1 },
    { title: 'Sample University Affiliation & Programme Continuation Reference', category: 'Affiliations & Approvals', description: 'Illustrative demonstration placeholder showing how affiliation extensions and UGC recognition records are documented.', academic_year: '2025-2026', publication_date: '2025-06-30', reference_code: 'SAMPLE-AFFIL-DEMO', file_url: '/uploads/disclosures/sample-mandatory-disclosure.pdf', status: 'published', is_active: 1 },
    { title: 'NIRF 2025 College Category Institutional Data Dossier (Sample)', category: 'NIRF', description: 'Sample National Institutional Ranking Framework (NIRF) data template displaying student intake, graduation outcomes, and faculty details.', academic_year: '2024-2025', publication_date: '2025-03-01', reference_code: 'SAMPLE-NIRF-2025', file_url: '/uploads/disclosures/sample-nirf-2025.pdf', status: 'published', is_active: 1 },
  ]);

  // 19. Alumni Content, Enquiries, Feedback Responses/Reports, Grievances
  await insertMany('alumni_stories_contributions', [
    { entry_type: 'committee', title: 'Alumni Association Executive Committee (AY 2025-26)', alumni_name: 'Ms. Ananya Ranade (President) & Shri Kedar Patwardhan (Secretary)', batch_year: '2014 / 2016', programme_dept: 'Computer Science & Commerce', designation_org: 'Registered Alumni Body', description: 'Coordinates alumni reunions, student mentoring pairs, and annual merit endowments.', is_published: 1, is_active: 1 },
    { entry_type: 'testimonial', title: 'Strong Foundations Built at Computer Science Department', alumni_name: 'Ananya Ranade', batch_year: '2014', programme_dept: 'B.Sc. Computer Science', designation_org: 'Engineering Lead, Pune (Demo Profile)', description: 'Hands-on laboratory mentorship and student seminar opportunities gave me confidence to transition smoothly into enterprise software architecture.', image_url: '/uploads/faculty/faculty-default.png', is_published: 1, is_active: 1 },
    { entry_type: 'contribution', title: 'Alumni Book Bank & Competitive Exam Corner Contribution', alumni_name: 'Batch of 2015 Commerce & CS Alumni', batch_year: '2015', programme_dept: 'Interdisciplinary', designation_org: 'Alumni Endowment Group', description: 'Donated 140 reference volumes on UPSC/MPSC, CA Foundation, and GATE preparation to the Central Library.', is_published: 1, is_active: 1 },
    { entry_type: 'report', title: 'Annual Alumni Engagement & Mentoring Report 2024-25 (Sample)', alumni_name: 'Alumni Association Cell', batch_year: '2024-25', programme_dept: 'All Streams', description: 'Summary of 12 alumni career guest talks and mock interview drives.', file_url: '/uploads/iqac-atr/sample-iqac-atr-2025.pdf', is_published: 1, is_active: 1 },
  ]);

  await insertMany('admission_enquiries', [
    { student_name: 'Riya Kulkarni (Sample)', mobile_number: '9822001122', email: 'riya.demo@example.invalid', city: 'Pune', state: 'Maharashtra', interested_programme: 'B.Sc. Computer Science', previous_qualification: '12th Science (86%)', passing_year: '2026', message: 'Would like information on admission schedule and Computer Lab orientation.', consent_accepted: 1, status: 'new' },
    { student_name: 'Aditya Deshmukh (Sample)', mobile_number: '9822003344', email: 'aditya.demo@example.invalid', city: 'Satara', state: 'Maharashtra', interested_programme: 'B.Com. (Accounting & Finance)', previous_qualification: '12th Commerce (82%)', passing_year: '2026', message: 'Inquiring about hostel availability and state scholarship desk.', consent_accepted: 1, status: 'contacted' },
  ]);

  await insertMany('contact_inquiries', [
    { name: 'Prof. S. K. Sharma (Sample)', email: 'visitor.demo@example.invalid', phone: '9823004455', subject: 'Inter-Collegiate Academic Exchange Inquiry', message: 'Requesting contact details of the Department of Physics regarding joint seminar participation.', status: 'new' },
  ]);

  await insertMany('alumni_registrations', [
    { full_name: 'Kedar Patwardhan (Sample)', programme: 'M.Com.', department: 'Department of Commerce', passing_year: '2016', email: 'kedar.alumni@example.invalid', mobile_number: '9822112233', current_organization: 'Deccan FinServe Ltd.', designation: 'Senior Audit Manager', city: 'Pune', message: 'Happy to mentor final-year M.Com. students in taxation audits.', consent_accepted: 1, status: 'verified' },
  ]);

  await insertMany('feedback_responses', [
    { stakeholder_type: 'student', academic_year: '2025-2026', department_id: deptIds[0], department_name: 'Department of Computer Science', programme_name: 'B.Sc. Computer Science', respondent_name: 'Sample Student 1', ratings_json: JSON.stringify({ curriculumRelevance: 5, teachingQuality: 5, labResources: 4, mentoring: 5 }), overall_rating: 4.75, suggestions: 'Add an extra elective workshop on container basics.', consent_accepted: 1 },
    { stakeholder_type: 'faculty', academic_year: '2025-2026', department_id: deptIds[1], department_name: 'Department of Commerce', respondent_name: 'Sample Faculty 1', ratings_json: JSON.stringify({ syllabusFlexibility: 4, ictSupport: 5, researchSupport: 4, libraryAccess: 5 }), overall_rating: 4.50, suggestions: 'Expand subscription access to business financial databases.', consent_accepted: 1 },
    { stakeholder_type: 'alumni', academic_year: '2024-2025', department_id: deptIds[0], department_name: 'Department of Computer Science', programme_name: 'BCA', respondent_name: 'Sample Alumni 1', ratings_json: JSON.stringify({ industryPreparedness: 4, communicationSkills: 4, placementGuidance: 5, ethicsValues: 5 }), overall_rating: 4.50, suggestions: 'Increase mock system-design interviews.', consent_accepted: 1 },
    { stakeholder_type: 'employer', academic_year: '2024-2025', department_id: deptIds[0], department_name: 'Department of Computer Science', respondent_name: 'Sample HR Lead', organization_name: 'Sahyadri Digital Systems (Demo)', ratings_json: JSON.stringify({ technicalSkill: 4, teamwork: 5, adaptability: 5, workplaceEthics: 5 }), overall_rating: 4.75, suggestions: 'Graduates demonstrate commendable work ethic and foundational SQL/JS clarity.', consent_accepted: 1 },
  ]);

  await insertMany('feedback_reports', [
    { stakeholder_type: 'all', report_type: 'analysis_report', title: 'Consolidated Stakeholder Feedback Analysis & ATR 2024-25 (Sample)', academic_year: '2024-2025', department_name: 'All Departments', summary: 'Aggregate findings from Student, Faculty, Alumni & Employer curriculum feedback alongside IQAC Action Taken outcomes.', file_url: '/uploads/feedback-reports/sample-feedback-analysis-2024-25.pdf', is_published: 1, is_active: 1 },
  ]);

  await insertMany('grievances', [
    {
      reference_number: 'GRV-DEMO-2026-0001',
      category: 'Library & Learning Resources',
      is_anonymous: 0,
      complainant_name: 'Demo Student Learner',
      contact_email: 'learner.demo@example.invalid',
      contact_phone: '9822998877',
      department_id: deptIds[0],
      department_name: 'Department of Computer Science',
      description: 'Sample confidential grievance entry requesting extended reading hall hours during university exam preparation week.',
      attachment_url: 'private:grievances/sample-grievance-attachment.pdf',
      attachment_public_id: 'private:grievances/sample-grievance-attachment.pdf',
      consent_accepted: 1,
      status: 'under_review',
      assigned_to_name: 'Chief Librarian & Grievance Coordinator',
    },
  ]);

  console.log('✅ Completed full college & NAAC demonstration database seed cleanly!');
}

if (require.main === module) {
  const reset = process.argv.includes('--fresh');
  seedCollegeData({ reset })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedCollegeData, ensureSampleAssets };
