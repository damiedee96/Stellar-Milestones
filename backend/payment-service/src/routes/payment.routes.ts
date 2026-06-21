import { Router } from 'express';
import { body, param } from 'express-validator';
import { PaymentController } from '../controllers/payment.controller';
import { validate } from '../middleware/validate.middleware';

const router = Router();
const controller = new PaymentController();

// GET /payments/milestone/:milestoneId
router.get('/milestone/:milestoneId', [
  param('milestoneId').isUUID(),
], validate, controller.getByMilestone.bind(controller));

// GET /payments/history
router.get('/history', controller.history.bind(controller));

// POST /payments/escrow
router.post('/escrow', [
  body('milestoneId').isUUID(),
  body('amount').isFloat({ min: 0.0000001 }),
  body('currency').isString(),
  body('payerStellarKey').isString().isLength({ min: 56, max: 56 }),
], validate, controller.lockEscrow.bind(controller));

// POST /payments/release
router.post('/release', [
  body('milestoneId').isUUID(),
  body('payeeStellarKey').isString().isLength({ min: 56, max: 56 }),
], validate, controller.releaseFunds.bind(controller));

// POST /payments/refund
router.post('/refund/:paymentId', [
  param('paymentId').isUUID(),
], validate, controller.refund.bind(controller));

export default router;
