/**
 * crudRouteFactory.js — Shared helper to mount standard public/admin CRUD routes cleanly
 */
const { Router } = require('express');
const { verifyToken, requirePermission } = require('../middlewares/auth');
const { verifyUploadedFiles } = require('../middlewares/upload');
const { idParamRule } = require('../validators/common.validator');
const validate = require('../middlewares/validator');

/**
 * Mounts CRUD endpoints on a router (or creates a standalone router).
 *
 * Route order:
 *   GET    /         (optional public handler, or protected if publicList === false)
 *   GET    /all      (protected paginated admin list)
 *   GET    /:id      (protected single record)
 *   POST   /         (protected create)
 *   PUT    /:id      (protected update)
 *   DELETE /:id      (protected delete)
 */
function mountCrudRoutes(router, basePath, controller, options = {}) {
  const {
    permission,
    permissions,
    publicList = true,
    upload = null,
    createRules = [],
    updateRules = [],
  } = options;

  const permList = Array.isArray(permissions) ? permissions : permission ? [permission] : [];
  const authChain = permList.length > 0
    ? [verifyToken, requirePermission(...permList)]
    : [verifyToken];

  const uploadChain = upload ? [upload, verifyUploadedFiles] : [];
  const prefix = basePath === '/' ? '' : basePath;

  if (publicList && controller.list) {
    router.get(`${prefix}/`, controller.list);
  }

  router.get(`${prefix}/all`, ...authChain, controller.getAll);
  router.get(`${prefix}/:id`, ...authChain, idParamRule, validate, controller.getById);

  router.post(
    `${prefix}/`,
    ...authChain,
    ...uploadChain,
    ...createRules,
    ...(createRules.length ? [validate] : []),
    controller.create
  );

  router.put(
    `${prefix}/:id`,
    ...authChain,
    ...uploadChain,
    idParamRule,
    ...updateRules,
    validate,
    controller.update
  );

  router.delete(`${prefix}/:id`, ...authChain, idParamRule, validate, controller.remove);
  return router;
}

function createCrudRouter(controller, options = {}) {
  const router = Router();
  return mountCrudRoutes(router, '/', controller, options);
}

module.exports = { mountCrudRoutes, createCrudRouter };
