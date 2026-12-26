/**
 * reports.controller.js — Admin Dashboard Overview KPIs, Internal NAAC Readiness Breakdown & Summary Reports
 *
 * Note: Internal documentation progress is NEVER presented as an official NAAC score or grade.
 */
const { db } = require('../config/database');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardOverview = asyncHandler(async (req, res) => {
  const [
    departments,
    programmes,
    faculty,
    staff,
    naacMetricsTotal,
    naacMetricsPublished,
    naacMetricsPending,
    naacSupportingDocs,
    docsTotal,
    docsPublished,
    docsPending,
    iqacActivities,
    publications,
    placementRecords,
    studentsPlaced,
    admissionEnquiries,
    pendingAdmissions,
    alumniRegistrations,
    feedbackSubmissions,
    pendingGrievances,
    upcomingEvents,
    criterionReadiness,
    departmentPublications,
  ] = await Promise.all([
    db.get('SELECT COUNT(*) AS count FROM departments WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM programmes WHERE is_active = 1'),
    db.get("SELECT COUNT(*) AS count FROM faculty WHERE is_active = 1 AND staff_category = 'teaching'"),
    db.get("SELECT COUNT(*) AS count FROM faculty WHERE is_active = 1 AND staff_category = 'non_teaching'"),
    db.get('SELECT COUNT(*) AS count FROM naac_metrics WHERE is_active = 1'),
    db.get("SELECT COUNT(*) AS count FROM naac_metrics WHERE is_active = 1 AND publication_status = 'published'"),
    db.get("SELECT COUNT(*) AS count FROM naac_metrics WHERE is_active = 1 AND publication_status <> 'published'"),
    db.get('SELECT COUNT(*) AS count FROM naac_documents WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM documents WHERE is_active = 1'),
    db.get("SELECT COUNT(*) AS count FROM documents WHERE is_active = 1 AND publication_status = 'published'"),
    db.get("SELECT COUNT(*) AS count FROM documents WHERE is_active = 1 AND publication_status <> 'published'"),
    db.get('SELECT COUNT(*) AS count FROM iqac_activities WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM research_publications WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM placements WHERE is_active = 1'),
    db.get('SELECT COALESCE(SUM(students_placed), 0) AS total FROM placements WHERE is_active = 1'),
    db.get('SELECT COUNT(*) AS count FROM admission_enquiries'),
    db.get("SELECT COUNT(*) AS count FROM admission_enquiries WHERE status = 'new'"),
    db.get('SELECT COUNT(*) AS count FROM alumni_registrations'),
    db.get('SELECT COUNT(*) AS count FROM feedback_responses'),
    db.get("SELECT COUNT(*) AS count FROM grievances WHERE status IN ('submitted', 'under_review', 'assigned')"),
    db.get('SELECT COUNT(*) AS count FROM upcoming_events WHERE is_active = 1'),
    db.all(
      `SELECT c.id, c.criterion_number, c.criterion_code, c.title, c.short_name,
              COUNT(m.id) AS total_metrics,
              SUM(CASE WHEN m.publication_status = 'published' THEN 1 ELSE 0 END) AS published_metrics,
              SUM(CASE WHEN m.internal_status = 'verified' THEN 1 ELSE 0 END) AS verified_metrics
       FROM naac_criteria c
       LEFT JOIN accreditation_frameworks f ON f.id = c.framework_id
       LEFT JOIN naac_metrics m ON m.criterion_id = c.id AND m.is_active = 1
       WHERE c.is_active = 1 AND f.is_default = 1
       GROUP BY c.id
       ORDER BY c.display_order ASC`
    ),
    db.all(
      `SELECT COALESCE(department_name, 'General') AS department, COUNT(*) AS count
       FROM research_publications
       WHERE is_active = 1
       GROUP BY department_name
       ORDER BY count DESC
       LIMIT 8`
    ),
  ]);

  ApiResponse.success(res, {
    disclaimer: 'Metrics below reflect internal portal documentation tracking only and do not represent an official NAAC score or accreditation grade.',
    kpis: {
      totalDepartments: Number(departments?.count || 0),
      totalProgrammes: Number(programmes?.count || 0),
      totalFaculty: Number(faculty?.count || 0),
      totalStaff: Number(staff?.count || 0),
      totalNaacMetrics: Number(naacMetricsTotal?.count || 0),
      publishedNaacMetrics: Number(naacMetricsPublished?.count || 0),
      pendingNaacMetrics: Number(naacMetricsPending?.count || 0),
      totalSupportingDocuments: Number(naacSupportingDocs?.count || 0) + Number(docsTotal?.count || 0),
      publishedDocuments: Number(docsPublished?.count || 0),
      pendingDocumentation: Number(docsPending?.count || 0) + Number(naacMetricsPending?.count || 0),
      iqacActivities: Number(iqacActivities?.count || 0),
      researchPublications: Number(publications?.count || 0),
      placementRecords: Number(placementRecords?.count || 0),
      studentsPlaced: Number(studentsPlaced?.total || 0),
      admissionEnquiries: Number(admissionEnquiries?.count || 0),
      pendingAdmissions: Number(pendingAdmissions?.count || 0),
      alumniRegistrations: Number(alumniRegistrations?.count || 0),
      feedbackSubmissions: Number(feedbackSubmissions?.count || 0),
      pendingGrievances: Number(pendingGrievances?.count || 0),
      upcomingEvents: Number(upcomingEvents?.count || 0),
    },
    internalDocumentationBreakdown: criterionReadiness.map((r) => ({
      criterionNumber: r.criterion_number,
      criterionCode: r.criterion_code,
      title: r.short_name || r.title,
      totalMetrics: Number(r.total_metrics || 0),
      publishedMetrics: Number(r.published_metrics || 0),
      verifiedMetrics: Number(r.verified_metrics || 0),
    })),
    researchByDepartment: departmentPublications.map((r) => ({
      department: r.department,
      count: Number(r.count || 0),
    })),
  }, 'Dashboard overview fetched');
});

const getModuleSummaryReport = asyncHandler(async (req, res) => {
  const [
    naacSummary,
    iqacSummary,
    placementSummary,
    feedbackSummary,
    grievanceSummary,
  ] = await Promise.all([
    db.all(
      `SELECT report_type, publication_status, COUNT(*) AS count
       FROM naac_reports WHERE is_active = 1
       GROUP BY report_type, publication_status`
    ),
    db.get(
      `SELECT
         (SELECT COUNT(*) FROM iqac_members WHERE is_active = 1) AS members,
         (SELECT COUNT(*) FROM iqac_meetings WHERE is_active = 1) AS meetings,
         (SELECT COUNT(*) FROM iqac_action_reports WHERE is_active = 1 AND progress_status = 'completed') AS completedAtrs,
         (SELECT COUNT(*) FROM iqac_action_reports WHERE is_active = 1) AS totalAtrs,
         (SELECT COUNT(*) FROM best_practices WHERE is_active = 1) AS bestPractices,
         (SELECT COUNT(*) FROM audit_reports WHERE is_active = 1) AS audits`
    ),
    db.all(
      `SELECT academic_year, SUM(students_eligible) AS eligible, SUM(students_placed) AS placed
       FROM placements WHERE is_active = 1
       GROUP BY academic_year ORDER BY academic_year DESC`
    ),
    db.all(
      `SELECT stakeholder_type, COUNT(*) AS responses, ROUND(AVG(overall_rating), 2) AS avgRating
       FROM feedback_responses
       GROUP BY stakeholder_type`
    ),
    db.all(
      `SELECT status, COUNT(*) AS count
       FROM grievances
       GROUP BY status`
    ),
  ]);

  ApiResponse.success(res, {
    generatedAt: new Date().toISOString(),
    disclaimer: 'Internal portal summary report — does not represent official NAAC accreditation scores.',
    naacReports: naacSummary,
    iqac: iqacSummary,
    placementsByYear: placementSummary,
    feedbackByStakeholder: feedbackSummary,
    grievancesByStatus: grievanceSummary,
  }, 'Institutional summary report generated');
});

module.exports = {
  getDashboardOverview,
  getModuleSummaryReport,
};
