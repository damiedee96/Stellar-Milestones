import { Request, Response } from 'express';
import { PaymentService } from '../services/payment.service';
import { EscrowFundsDto, ReleaseFundsDto } from '@stellar-milestones/shared';

const paymentService = new PaymentService();

export class PaymentController {
  async getByMilestone(req: Request, res: Response): Promise<void> {
    try {
      const payments = await paymentService.getByMilestone(req.params['milestoneId']!);
      res.json({ success: true, data: payments });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch payments';
      res.status(500).json({ success: false, error: message });
    }
  }

  async history(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const payments = await paymentService.getUserHistory(userId);
      res.json({ success: true, data: payments });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch payment history';
      res.status(500).json({ success: false, error: message });
    }
  }

  async lockEscrow(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const dto: EscrowFundsDto = req.body;
      const payment = await paymentService.lockEscrow(userId, dto);
      res.status(201).json({ success: true, data: payment });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to lock escrow';
      res.status(400).json({ success: false, error: message });
    }
  }

  async releaseFunds(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const dto: ReleaseFundsDto = req.body;
      const payment = await paymentService.releaseFunds(userId, dto);
      res.json({ success: true, data: payment });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to release funds';
      const status = message.includes('Unauthorized') ? 403 : message.includes('not approved') ? 400 : 500;
      res.status(status).json({ success: false, error: message });
    }
  }

  async refund(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const payment = await paymentService.refund(req.params['paymentId']!, userId);
      res.json({ success: true, data: payment });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to process refund';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }
}
