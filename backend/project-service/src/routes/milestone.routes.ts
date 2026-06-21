import { Router } from 'express';
import { body, param } from 'express-validator';
import { MilestoneController } from '../controllers/milestone.controller';
import { validate } from '../middleware/validate.middleware';

const router = Router();
const controller = new MilestoneController();

// GET /milestones/project/:projectId
router.get('/project/:projectId', [
  param('projectId').isUUID(),
], validate, controller.listByProject.bind(controller));

// GET /milestones/:id
router.get('/:id', [
  param('id').isUUID(),
], validate, controller.getById.bind(controller));

// POST /milestones
router.post('/', [
  body('projectId').isUUID(),
  body('title').isString().isLength({ min: 3, max: 200 }),
  body('description').isString().isLength({ min: 5, max: 2000 }),
  body('amount').isFloat({ min: 0.0000001 }),
  body('currency').optional().isString(),
  body('verificationType').optional().isIn(['client_approval', 'dao_vote', 'automatic', 'multi_party']),
  body('orderIndex').optional().isInt({ min: 0 }),
  body('deadline').optional().isISO8601(),
], validate, controller.create.bind(controller));

// PATCH /milestones/:id
router.patch('/:id', [
  param('id').isUUID(),
  body('title').optional().isString(),
  body('description').optional().isString(),
  body('amount').optional().isFloat({ min: 0 }),
  body('status').optional().isString(),
], validate, controller.update.bind(controller));

// POST /milestones/:id/submit
router.post('/:id/submit', [
  param('id').isUUID(),
  body('deliverables').isArray({ min: 1 }),
  body('deliverables.*.title').isString(),
], validate, controller.submit.bind(controller));

// POST /milestones/:id/approve
router.post('/:id/approve', [
  param('id').isUUID(),
], validate, controller.approve.bind(controller));

// POST /milestones/:id/reject
router.post('/:id/reject', [
  param('id').isUUID(),
  body('reason').isString().isLength({ min: 5, max: 500 }),
], validate, controller.reject.bind(controller));

export default router;
