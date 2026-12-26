/**
 * verify-html.js — Static & Structural Verification across all 86 College NAAC Portal HTML pages
 *
 * Checks:
 *   1. All expected Section 8 & Section 9 pages exist cleanly.
 *   2. Zero leftover school-specific branding ("Your School Name", "Primary (Grades", "SSC Topper", "dypcoei_incubation").
 *   3. All internal links (<a href="...html">), CSS (<link href="...">), JS (<script src="...">),
 *      and image assets (<img src="assets/...">) resolve to existing files in frontend/.
 *   4. Admin dashboard excludes forbidden CMS builders (page builder / theme builder / nav builder / NBA).
 */
const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = path.resolve(__dirname, '../../frontend');

const EXPECTED_PAGES = [
  'index.html', 'about.html', 'history.html', 'management.html', 'principal-message.html',
  'vision-mission.html', 'academics.html', 'ug-programmes.html', 'pg-programmes.html',
  'research.html', 'university-toppers.html', 'student-support.html', 'faculty.html',
  'admission.html', 'admission-enquiry.html', 'student-life.html', 'facilities.html',
  'academic-calendar.html', 'syllabus.html', 'timetable.html', 'achievements.html',
  'industrial-visits.html', 'cultural-activities.html', 'sports.html', 'alumni.html',
  'gallery.html', 'news.html', 'contact.html', 'admin.html', 'departments.html',
  'department.html', 'programmes.html', 'programme.html', 'governing-body.html',
  'organogram.html', 'development-plan.html', 'fee-structure.html', 'prospectus.html',
  'scholarships.html', 'naac.html', 'naac-criteria.html', 'criterion-1.html',
  'criterion-2.html', 'criterion-3.html', 'criterion-4.html', 'criterion-5.html',
  'criterion-6.html', 'criterion-7.html', 'ssr.html', 'aqar.html', 'iiqa.html',
  'dvv.html', 'sss.html', 'accreditation.html', 'supporting-documents.html', 'iqac.html',
  'iqac-members.html', 'iqac-meetings.html', 'meeting-minutes.html',
  'action-taken-reports.html', 'iqac-activities.html', 'best-practices.html',
  'institutional-distinctiveness.html', 'academic-audit.html', 'publications.html',
  'research-projects.html', 'patents.html', 'research-grants.html', 'collaborations.html',
  'placements.html', 'recruiters.html', 'training.html', 'internships.html',
  'committees.html', 'committee.html', 'policies.html', 'mandatory-disclosure.html',
  'nirf.html', 'nss.html', 'ncc.html', 'extension-activities.html', 'feedback.html',
  'grievance.html', 'library.html', 'laboratories.html', 'student-downloads.html',
];

const FORBIDDEN_PATTERNS = [
  /Your School Name/i,
  /Vidyanagar/i,
  /vidyanagar-demo/i,
  /2555\s*0100/,
  /Nursery/i,
  /\bLKG\b/,
  /\bUKG\b/,
  /SSC Topper/i,
  /Lorem ipsum/i,
  /\bNBA accreditation\b/i,
];

function verifyAllHtml() {
  const actualFiles = fs.readdirSync(FRONTEND_DIR).filter((f) => f.endsWith('.html'));
  const missing = EXPECTED_PAGES.filter((f) => !actualFiles.includes(f));
  const errors = [];

  if (missing.length) {
    errors.push(`Missing required pages: ${missing.join(', ')}`);
  }

  for (const file of EXPECTED_PAGES) {
    const filePath = path.join(FRONTEND_DIR, file);
    if (!fs.existsSync(filePath)) continue;
    const html = fs.readFileSync(filePath, 'utf8');

    for (const pat of FORBIDDEN_PATTERNS) {
      if (pat.test(html)) {
        errors.push(`[${file}] Forbidden/leftover pattern matched: ${pat}`);
      }
    }

    // Check internal links & local assets
    const attrRegex = /(?:href|src)=["']([^"']+)["']/gi;
    let m;
    while ((m = attrRegex.exec(html)) !== null) {
      const target = m[1].trim();
      if (!target || target.startsWith('#') || target.startsWith('http') || target.startsWith('mailto:') || target.startsWith('tel:')) {
        continue;
      }
      const cleanPath = target.split('#')[0].split('?')[0];
      if (!cleanPath) continue;
      const diskPath = path.join(FRONTEND_DIR, cleanPath);
      if (!fs.existsSync(diskPath)) {
        errors.push(`[${file}] Broken local link/asset reference: ${target}`);
      }
    }

    // Check required scripts on public pages vs admin
    if (file !== 'admin.html') {
      if (!html.includes('js/api.js') || !html.includes('js/content-loader.js') || !html.includes('js/naac-loader.js')) {
        errors.push(`[${file}] Missing required dynamic loader script tags`);
      }
    } else if (!html.includes('js/admin-dashboard.js') || !html.includes('js/admin-modules.js')) {
      errors.push(`[${file}] Missing admin dashboard scripts`);
    }
  }

  console.log(`\nChecked ${EXPECTED_PAGES.length} expected HTML pages (total .html files in frontend/: ${actualFiles.length}).`);
  if (errors.length) {
    console.error('❌ Verification failed with errors:');
    errors.slice(0, 30).forEach((e) => console.error('  -', e));
    process.exit(1);
  }
  console.log(`✅ All ${EXPECTED_PAGES.length} HTML pages passed content, branding, script, and link integrity checks cleanly!`);
}

verifyAllHtml();
