/**
 * reports.routes.js — Admin Dashboard Overview KPIs & Module Summary Reports
 */
const { Router } = require('express');
const reportsController = require('../controllers/reports.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');

const router = Router();

router.get('/overview', verifyToken, requirePermission('dashboard.view', 'reports.view'), reportsController.getDashboardOverview);
router.get('/summary', verifyToken, requirePermission('reports.view', 'dashboard.view'), reportsController.getModuleSummaryReport);

module.exports = router;
