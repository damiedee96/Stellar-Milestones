import { v4 as uuidv4 } from 'uuid';
import {
  Project,
  CreateProjectDto,
  UpdateProjectDto,
  PaginationQuery,
  PaginatedResponse,
  ProjectStatus,
  ProjectVisibility,
} from '@stellar-milestones/shared';
import { db } from '../db';

export class ProjectService {
  async list(
    userId: string,
    pagination: PaginationQuery,
    status?: string,
  ): Promise<PaginatedResponse<Project>> {
    const page = pagination.page ?? 1;
    const limit = Math.min(pagination.limit ?? 20, 100);
    const offset = (page - 1) * limit;

    const conditions: string[] = ['(client_id = $1 OR freelancer_id = $1 OR visibility = $2)'];
    const params: unknown[] = [userId, 'public'];
    let idx = 3;

    if (status) {
      conditions.push(`status = $${idx++}`);
      params.push(status);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const countResult = await db.query<{ count: string }>(
      `SELECT COUNT(*) as count FROM projects ${where}`,
      params,
    );
    const total = parseInt(countResult.rows[0]?.count ?? '0');

    params.push(limit, offset);
    const result = await db.query<Record<string, unknown>>(
      `SELECT * FROM projects ${where}
       ORDER BY created_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      params,
    );

    return {
      data: result.rows.map(this.mapRow),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getById(id: string): Promise<Project | null> {
    const result = await db.query<Record<string, unknown>>(
      'SELECT * FROM projects WHERE id = $1',
      [id],
    );
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async create(clientId: string, dto: CreateProjectDto): Promise<Project> {
    const id = uuidv4();
    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO projects
         (id, title, description, client_id, status, visibility, total_budget, currency, tags, deadline)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        id,
        dto.title,
        dto.description,
        clientId,
        ProjectStatus.DRAFT,
        dto.visibility ?? ProjectVisibility.PRIVATE,
        dto.totalBudget,
        dto.currency ?? 'XLM',
        dto.tags ?? [],
        dto.deadline ?? null,
      ],
    );
    return this.mapRow(result.rows[0]!);
  }

  async update(id: string, userId: string, dto: UpdateProjectDto): Promise<Project> {
    const project = await this.getById(id);
    if (!project) throw new Error('Project not found');
    if (project.clientId !== userId) throw new Error('Unauthorized');

    const fields: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (dto.title !== undefined) { fields.push(`title = $${idx++}`); params.push(dto.title); }
    if (dto.description !== undefined) { fields.push(`description = $${idx++}`); params.push(dto.description); }
    if (dto.totalBudget !== undefined) { fields.push(`total_budget = $${idx++}`); params.push(dto.totalBudget); }
    if (dto.visibility !== undefined) { fields.push(`visibility = $${idx++}`); params.push(dto.visibility); }
    if (dto.tags !== undefined) { fields.push(`tags = $${idx++}`); params.push(dto.tags); }
    if (dto.deadline !== undefined) { fields.push(`deadline = $${idx++}`); params.push(dto.deadline); }
    if (dto.status !== undefined) { fields.push(`status = $${idx++}`); params.push(dto.status); }

    if (fields.length === 0) return project;

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const result = await db.query<Record<string, unknown>>(
      `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      params,
    );
    return this.mapRow(result.rows[0]!);
  }

  async delete(id: string, userId: string): Promise<void> {
    const project = await this.getById(id);
    if (!project) throw new Error('Project not found');
    if (project.clientId !== userId) throw new Error('Unauthorized');
    if (project.status === ProjectStatus.IN_PROGRESS) {
      throw new Error('Cannot delete an in-progress project');
    }
    await db.query('DELETE FROM projects WHERE id = $1', [id]);
  }

  async assignFreelancer(id: string, clientId: string, freelancerId: string): Promise<Project> {
    const project = await this.getById(id);
    if (!project) throw new Error('Project not found');
    if (project.clientId !== clientId) throw new Error('Unauthorized');

    const result = await db.query<Record<string, unknown>>(
      `UPDATE projects SET freelancer_id = $1, status = $2, updated_at = NOW()
       WHERE id = $3 RETURNING *`,
      [freelancerId, ProjectStatus.IN_PROGRESS, id],
    );
    return this.mapRow(result.rows[0]!);
  }

  private mapRow(row: Record<string, unknown>): Project {
    return {
      id: row['id'] as string,
      title: row['title'] as string,
      description: row['description'] as string,
      clientId: row['client_id'] as string,
      freelancerId: row['freelancer_id'] as string | undefined,
      status: row['status'] as ProjectStatus,
      visibility: row['visibility'] as ProjectVisibility,
      totalBudget: Number(row['total_budget']),
      currency: row['currency'] as string,
      tags: (row['tags'] as string[]) ?? [],
      deadline: row['deadline'] as string | undefined,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
    };
  }
}
