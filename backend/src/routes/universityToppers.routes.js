/**
 * universityToppers.routes.js — University Merit Rankers & Toppers CRUD
 */
const { Router } = require('express');
const toppersController = require('../controllers/universityToppers.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { imageUpload } = require('../middlewares/upload');

const router = Router();

router.get('/years', toppersController.getYears);
router.get('/latest-top3', toppersController.getLatestTop3);

mountCrudRoutes(router, '/', toppersController, {
  permission: 'students.manage',
  upload: imageUpload.single('image'),
});

module.exports = router;
