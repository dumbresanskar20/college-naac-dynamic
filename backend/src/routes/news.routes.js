/**
 * news.routes.js — Announcements, Ticker, Circulars & Holidays Routes
 */
const { Router } = require('express');
const newsController = require('../controllers/news.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');
const {
  createAnnouncementRules, updateAnnouncementRules,
  createTickerRules, updateTickerRules,
  createCircularRules, updateCircularRules,
  createHolidayRules, updateHolidayRules,
} = require('../validators/news.validator');

const router = Router();
const perm = requirePermission('website.manage', 'enquiries.manage');
const singleFile = mixedUpload.single('file');

// Announcements
router.get('/announcements', newsController.listAnnouncements);
router.get('/announcements/all', verifyToken, perm, newsController.getAllAnnouncements);
router.get('/announcements/:id', verifyToken, perm, idParamRule, validate, newsController.getAnnouncementById);
router.post('/announcements', verifyToken, perm, singleFile, verifyUploadedFiles, createAnnouncementRules, validate, newsController.createAnnouncement);
router.put('/announcements/:id', verifyToken, perm, singleFile, verifyUploadedFiles, idParamRule, updateAnnouncementRules, validate, newsController.updateAnnouncement);
router.delete('/announcements/:id', verifyToken, perm, idParamRule, validate, newsController.deleteAnnouncement);

// Ticker Items
router.get('/ticker', newsController.listTicker);
router.get('/ticker/all', verifyToken, perm, newsController.getAllTicker);
router.get('/ticker/:id', verifyToken, perm, idParamRule, validate, newsController.getTickerById);
router.post('/ticker', verifyToken, perm, createTickerRules, validate, newsController.createTicker);
router.put('/ticker/:id', verifyToken, perm, idParamRule, updateTickerRules, validate, newsController.updateTicker);
router.delete('/ticker/:id', verifyToken, perm, idParamRule, validate, newsController.deleteTicker);

// Circulars
router.get('/circulars', newsController.listCirculars);
router.get('/circulars/all', verifyToken, perm, newsController.getAllCirculars);
router.get('/circulars/:id', verifyToken, perm, idParamRule, validate, newsController.getCircularById);
router.post('/circulars', verifyToken, perm, singleFile, verifyUploadedFiles, createCircularRules, validate, newsController.createCircular);
router.put('/circulars/:id', verifyToken, perm, singleFile, verifyUploadedFiles, idParamRule, updateCircularRules, validate, newsController.updateCircular);
router.delete('/circulars/:id', verifyToken, perm, idParamRule, validate, newsController.deleteCircular);

// Holidays
router.get('/holidays', newsController.listHolidays);
router.get('/holidays/all', verifyToken, perm, newsController.getAllHolidays);
router.get('/holidays/:id', verifyToken, perm, idParamRule, validate, newsController.getHolidayById);
router.post('/holidays', verifyToken, perm, createHolidayRules, validate, newsController.createHoliday);
router.put('/holidays/:id', verifyToken, perm, idParamRule, updateHolidayRules, validate, newsController.updateHoliday);
router.delete('/holidays/:id', verifyToken, perm, idParamRule, validate, newsController.deleteHoliday);

module.exports = router;
