/**
 * college.routes.js — College Profile, Banners, Principal's Message, Governing Body & Milestones
 */
const { Router } = require('express');
const collegeController = require('../controllers/college.controller');
const { mountCrudRoutes } = require('./crudRouteFactory');
const { imageUpload } = require('../middlewares/upload');

const router = Router();

router.get('/overview', collegeController.getPublicOverview);

mountCrudRoutes(router, '/banners', collegeController.banners, {
  permission: 'website.manage',
  upload: imageUpload.single('image'),
});

mountCrudRoutes(router, '/principal-messages', collegeController.principalMessages, {
  permissions: ['website.manage', 'governance.manage'],
  upload: imageUpload.single('photo'),
});

mountCrudRoutes(router, '/governing-body', collegeController.governingBody, {
  permissions: ['website.manage', 'governance.manage'],
  upload: imageUpload.single('photo'),
});

mountCrudRoutes(router, '/milestones', collegeController.milestones, {
  permission: 'website.manage',
});

module.exports = router;
