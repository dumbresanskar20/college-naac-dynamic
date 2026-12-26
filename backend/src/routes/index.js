/**
 * routes/index.js — Central API Route Aggregator
 *
 * Mounts all API route modules under /api/*
 */
const { Router } = require('express');

const authRoutes = require('./auth.routes');
const collegeRoutes = require('./college.routes');
const departmentsRoutes = require('./departments.routes');
const programmesRoutes = require('./programmes.routes');
const academicYearsRoutes = require('./academicYears.routes');
const semestersRoutes = require('./semesters.routes');
const academicsRoutes = require('./academics.routes');
const facultyRoutes = require('./faculty.routes');
const staffRoutes = require('./staff.routes');
const naacRoutes = require('./naac.routes');
const iqacRoutes = require('./iqac.routes');
const researchRoutes = require('./research.routes');
const collaborationsRoutes = require('./collaborations.routes');
const placementsRoutes = require('./placements.routes');
const recruitersRoutes = require('./recruiters.routes');
const committeesRoutes = require('./committees.routes');
const infrastructureRoutes = require('./infrastructure.routes');
const scholarshipsRoutes = require('./scholarships.routes');
const policiesRoutes = require('./policies.routes');
const disclosuresRoutes = require('./disclosures.routes');
const toppersRoutes = require('./universityToppers.routes');
const achievementsRoutes = require('./achievements.routes');
const awardsRoutes = require('./awards.routes');
const studentLifeRoutes = require('./studentLife.routes');
const galleryRoutes = require('./gallery.routes');
const newsRoutes = require('./news.routes');
const tickerRoutes = require('./ticker.routes');
const eventsRoutes = require('./events.routes');
const admissionRoutes = require('./admission.routes');
const contactRoutes = require('./contact.routes');
const alumniRoutes = require('./alumni.routes');
const alumniContentRoutes = require('./alumniContent.routes');
const feedbackRoutes = require('./feedback.routes');
const grievancesRoutes = require('./grievances.routes');
const documentsRoutes = require('./documents.routes');
const usersRoutes = require('./users.routes');
const reportsRoutes = require('./reports.routes');
const downloadsRoutes = require('./downloads.routes');

const router = Router();

// API Health & Metadata
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'College NAAC Portal API is running',
    timestamp: new Date().toISOString(),
  });
});

// Authentication
router.use('/auth', authRoutes);

// College Profile & Website Content
router.use('/college', collegeRoutes);
router.use('/gallery', galleryRoutes);
router.use('/news', newsRoutes);
router.use('/ticker', tickerRoutes);
router.use('/events', eventsRoutes);

// Academics & Departments
router.use('/departments', departmentsRoutes);
router.use('/programmes', programmesRoutes);
router.use('/academic-years', academicYearsRoutes);
router.use('/semesters', semestersRoutes);
router.use('/academics', academicsRoutes);
router.use('/faculty', facultyRoutes);
router.use('/staff', staffRoutes);
router.use('/downloads', downloadsRoutes);

// NAAC & IQAC Quality Assurance
router.use('/naac', naacRoutes);
router.use('/iqac', iqacRoutes);

// Research, Placements, Committees & Infrastructure
router.use('/research', researchRoutes);
router.use('/collaborations', collaborationsRoutes);
router.use('/placements', placementsRoutes);
router.use('/recruiters', recruitersRoutes);
router.use('/committees', committeesRoutes);
router.use('/infrastructure', infrastructureRoutes);

// Student Support & Achievements
router.use('/scholarships', scholarshipsRoutes);
router.use('/toppers', toppersRoutes);
router.use('/achievements', achievementsRoutes);
router.use('/awards', awardsRoutes);
router.use('/student-life', studentLifeRoutes);

// Policies & Mandatory Disclosures
router.use('/policies', policiesRoutes);
router.use('/disclosures', disclosuresRoutes);

// Public Submissions & Enquiries
router.use('/admissions', admissionRoutes);
router.use('/contact', contactRoutes);
router.use('/alumni', alumniRoutes);
router.use('/alumni-content', alumniContentRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/grievances', grievancesRoutes);

// Document Repository, RBAC Users & Reports
router.use('/documents', documentsRoutes);
router.use('/users', usersRoutes);
router.use('/reports', reportsRoutes);

module.exports = router;
