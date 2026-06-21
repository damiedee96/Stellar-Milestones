import { Request, Response } from 'express';
import { MilestoneService } from '../services/milestone.service';
import { CreateMilestoneDto, UpdateMilestoneDto, SubmitMilestoneDto } from '@stellar-milestones/shared';

const milestoneService = new MilestoneService();

export class MilestoneController {
  async listByProject(req: Request, res: Response): Promise<void> {
    try {
      const milestones = await milestoneService.listByProject(req.params['projectId']!);
      res.json({ success: true, data: milestones });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch milestones';
      res.status(500).json({ success: false, error: message });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const milestone = await milestoneService.getById(req.params['id']!);
      if (!milestone) {
        res.status(404).json({ success: false, error: 'Milestone not found' });
        return;
      }
      res.json({ success: true, data: milestone });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch milestone';
      res.status(500).json({ success: false, error: message });
    }
  }

  async create(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const dto: CreateMilestoneDto = req.body;
      const milestone = await milestoneService.create(userId, dto);
      res.status(201).json({ success: true, data: milestone });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create milestone';
      const status = message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const dto: UpdateMilestoneDto = req.body;
      const milestone = await milestoneService.update(req.params['id']!, userId, dto);
      res.json({ success: true, data: milestone });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update milestone';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }

  async submit(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const dto: SubmitMilestoneDto = { milestoneId: req.params['id']!, ...req.body };
      const milestone = await milestoneService.submit(userId, dto);
      res.json({ success: true, data: milestone });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to submit milestone';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }

  async approve(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const milestone = await milestoneService.approve(req.params['id']!, userId);
      res.json({ success: true, data: milestone });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to approve milestone';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }

  async reject(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const { reason } = req.body as { reason: string };
      const milestone = await milestoneService.reject(req.params['id']!, userId, reason);
      res.json({ success: true, data: milestone });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to reject milestone';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }
}
