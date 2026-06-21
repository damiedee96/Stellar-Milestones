import { Request, Response } from 'express';
import { ProjectService } from '../services/project.service';
import { CreateProjectDto, UpdateProjectDto, PaginationQuery } from '@stellar-milestones/shared';

const projectService = new ProjectService();

export class ProjectController {
  async list(req: Request, res: Response): Promise<void> {
    try {
      const pagination: PaginationQuery = {
        page: parseInt(req.query['page'] as string) || 1,
        limit: parseInt(req.query['limit'] as string) || 20,
        sortBy: req.query['sortBy'] as string,
        sortOrder: req.query['sortOrder'] as 'asc' | 'desc',
      };
      const userId = req.headers['x-user-id'] as string;
      const result = await projectService.list(userId, pagination, req.query['status'] as string);
      res.json({ success: true, ...result });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch projects';
      res.status(500).json({ success: false, error: message });
    }
  }

  async getById(req: Request, res: Response): Promise<void> {
    try {
      const project = await projectService.getById(req.params['id']!);
      if (!project) {
        res.status(404).json({ success: false, error: 'Project not found' });
        return;
      }
      res.json({ success: true, data: project });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch project';
      res.status(500).json({ success: false, error: message });
    }
  }

  async create(req: Request, res: Response): Promise<void> {
    try {
      const clientId = req.headers['x-user-id'] as string;
      const dto: CreateProjectDto = req.body;
      const project = await projectService.create(clientId, dto);
      res.status(201).json({ success: true, data: project });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create project';
      res.status(400).json({ success: false, error: message });
    }
  }

  async update(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      const dto: UpdateProjectDto = req.body;
      const project = await projectService.update(req.params['id']!, userId, dto);
      res.json({ success: true, data: project });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update project';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }

  async delete(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.headers['x-user-id'] as string;
      await projectService.delete(req.params['id']!, userId);
      res.json({ success: true, message: 'Project deleted' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete project';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }

  async assignFreelancer(req: Request, res: Response): Promise<void> {
    try {
      const clientId = req.headers['x-user-id'] as string;
      const { freelancerId } = req.body as { freelancerId: string };
      const project = await projectService.assignFreelancer(req.params['id']!, clientId, freelancerId);
      res.json({ success: true, data: project });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to assign freelancer';
      const status = message.includes('not found') ? 404 : message.includes('Unauthorized') ? 403 : 400;
      res.status(status).json({ success: false, error: message });
    }
  }
}
