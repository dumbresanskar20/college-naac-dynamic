/**
 * alumniContent.routes.js — Alumni Committee, Activities, Achievements, Contributions, Testimonials, Reports & Events
 */
const { Router } = require('express');
const alumniContentController = require('../controllers/alumniContent.controller');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { mixedUpload, verifyUploadedFiles } = require('../middlewares/upload');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');
const {
  createAlumniStoryRules, updateAlumniStoryRules,
  createAlumniEventRules, updateAlumniEventRules,
} = require('../validators/alumniContent.validator');

const router = Router();
const perm = requirePermission('enquiries.manage', 'website.manage');
const uploadFields = mixedUpload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'file', maxCount: 1 },
]);

// Stories / Committee / Activities / Testimonials / Reports
router.get('/stories', alumniContentController.listStories);
router.get('/stories/all', verifyToken, perm, alumniContentController.getAllStories);
router.get('/stories/:id', verifyToken, perm, idParamRule, validate, alumniContentController.getStoryById);
router.post('/stories', verifyToken, perm, uploadFields, verifyUploadedFiles, createAlumniStoryRules, validate, alumniContentController.createStory);
router.put('/stories/:id', verifyToken, perm, uploadFields, verifyUploadedFiles, idParamRule, updateAlumniStoryRules, validate, alumniContentController.updateStory);
router.delete('/stories/:id', verifyToken, perm, idParamRule, validate, alumniContentController.deleteStory);

// Alumni Events
router.get('/events', alumniContentController.listAlumniEvents);
router.get('/events/all', verifyToken, perm, alumniContentController.getAllAlumniEvents);
router.get('/events/:id', verifyToken, perm, idParamRule, validate, alumniContentController.getAlumniEventById);
router.post('/events', verifyToken, perm, createAlumniEventRules, validate, alumniContentController.createAlumniEvent);
router.put('/events/:id', verifyToken, perm, idParamRule, updateAlumniEventRules, validate, alumniContentController.updateAlumniEvent);
router.delete('/events/:id', verifyToken, perm, idParamRule, validate, alumniContentController.deleteAlumniEvent);

module.exports = router;
