import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { ProjectController } from '../controllers/project.controller';
import { validate } from '../middleware/validate.middleware';

const router = Router();
const controller = new ProjectController();

// GET /projects
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isString(),
], validate, controller.list.bind(controller));

// GET /projects/:id
router.get('/:id', [
  param('id').isUUID(),
], validate, controller.getById.bind(controller));

// POST /projects
router.post('/', [
  body('title').isString().isLength({ min: 3, max: 200 }),
  body('description').isString().isLength({ min: 10, max: 5000 }),
  body('totalBudget').isFloat({ min: 0 }),
  body('currency').optional().isString(),
  body('visibility').optional().isIn(['public', 'private', 'invite_only']),
  body('tags').optional().isArray(),
  body('deadline').optional().isISO8601(),
], validate, controller.create.bind(controller));

// PATCH /projects/:id
router.patch('/:id', [
  param('id').isUUID(),
  body('title').optional().isString().isLength({ min: 3, max: 200 }),
  body('description').optional().isString().isLength({ min: 10, max: 5000 }),
  body('totalBudget').optional().isFloat({ min: 0 }),
  body('status').optional().isString(),
], validate, controller.update.bind(controller));

// DELETE /projects/:id
router.delete('/:id', [
  param('id').isUUID(),
], validate, controller.delete.bind(controller));

// POST /projects/:id/assign
router.post('/:id/assign', [
  param('id').isUUID(),
  body('freelancerId').isUUID(),
], validate, controller.assignFreelancer.bind(controller));

export default router;
