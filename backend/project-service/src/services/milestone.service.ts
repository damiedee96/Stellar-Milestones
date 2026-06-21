import { v4 as uuidv4 } from 'uuid';
import {
  Milestone,
  MilestoneStatus,
  MilestoneVerificationType,
  CreateMilestoneDto,
  UpdateMilestoneDto,
  SubmitMilestoneDto,
} from '@stellar-milestones/shared';
import { db } from '../db';

export class MilestoneService {
  async listByProject(projectId: string): Promise<Milestone[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT m.*, 
              COALESCE(
                json_agg(d.*) FILTER (WHERE d.id IS NOT NULL), '[]'
              ) AS deliverables
       FROM milestones m
       LEFT JOIN milestone_deliverables d ON d.milestone_id = m.id
       WHERE m.project_id = $1
       GROUP BY m.id
       ORDER BY m.order_index ASC`,
      [projectId],
    );
    return result.rows.map(this.mapRow);
  }

  async getById(id: string): Promise<Milestone | null> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT m.*,
              COALESCE(
                json_agg(d.*) FILTER (WHERE d.id IS NOT NULL), '[]'
              ) AS deliverables
       FROM milestones m
       LEFT JOIN milestone_deliverables d ON d.milestone_id = m.id
       WHERE m.id = $1
       GROUP BY m.id`,
      [id],
    );
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async create(userId: string, dto: CreateMilestoneDto): Promise<Milestone> {
    // Verify user is the project client
    const projectResult = await db.query<{ client_id: string }>(
      'SELECT client_id FROM projects WHERE id = $1',
      [dto.projectId],
    );
    if (!projectResult.rows[0]) throw new Error('Project not found');
    if (projectResult.rows[0].client_id !== userId) throw new Error('Unauthorized: only project client can create milestones');

    const id = uuidv4();
    const orderIndex = dto.orderIndex ?? await this.getNextOrderIndex(dto.projectId);

    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO milestones
         (id, project_id, title, description, amount, currency, status,
          verification_type, order_index, deadline)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        id,
        dto.projectId,
        dto.title,
        dto.description,
        dto.amount,
        dto.currency ?? 'XLM',
        MilestoneStatus.PENDING,
        dto.verificationType ?? MilestoneVerificationType.CLIENT_APPROVAL,
        orderIndex,
        dto.deadline ?? null,
      ],
    );

    return this.mapRow({ ...result.rows[0]!, deliverables: [] });
  }

  async update(id: string, userId: string, dto: UpdateMilestoneDto): Promise<Milestone> {
    const milestone = await this.getById(id);
    if (!milestone) throw new Error('Milestone not found');

    await this.verifyClientAccess(milestone.projectId, userId);

    const fields: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (dto.title !== undefined) { fields.push(`title = $${idx++}`); params.push(dto.title); }
    if (dto.description !== undefined) { fields.push(`description = $${idx++}`); params.push(dto.description); }
    if (dto.amount !== undefined) { fields.push(`amount = $${idx++}`); params.push(dto.amount); }
    if (dto.deadline !== undefined) { fields.push(`deadline = $${idx++}`); params.push(dto.deadline); }

    if (fields.length === 0) return milestone;

    fields.push(`updated_at = NOW()`);
    params.push(id);

    await db.query(
      `UPDATE milestones SET ${fields.join(', ')} WHERE id = $${idx}`,
      params,
    );

    return (await this.getById(id))!;
  }

  async submit(userId: string, dto: SubmitMilestoneDto): Promise<Milestone> {
    const milestone = await this.getById(dto.milestoneId);
    if (!milestone) throw new Error('Milestone not found');

    // Verify user is the project freelancer
    const projectResult = await db.query<{ freelancer_id: string }>(
      'SELECT freelancer_id FROM projects WHERE id = $1',
      [milestone.projectId],
    );
    if (projectResult.rows[0]?.freelancer_id !== userId) {
      throw new Error('Unauthorized: only assigned freelancer can submit milestones');
    }

    await db.query(
      `UPDATE milestones SET status = $1, updated_at = NOW() WHERE id = $2`,
      [MilestoneStatus.SUBMITTED, dto.milestoneId],
    );

    // Insert deliverables
    for (const d of dto.deliverables) {
      await db.query(
        `INSERT INTO milestone_deliverables
           (id, milestone_id, title, description, file_url, ipfs_hash, submitted_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
        [uuidv4(), dto.milestoneId, d.title, d.description ?? null, d.fileUrl ?? null, d.ipfsHash ?? null],
      );
    }

    return (await this.getById(dto.milestoneId))!;
  }

  async approve(id: string, userId: string): Promise<Milestone> {
    const milestone = await this.getById(id);
    if (!milestone) throw new Error('Milestone not found');

    await this.verifyClientAccess(milestone.projectId, userId);

    if (milestone.status !== MilestoneStatus.SUBMITTED) {
      throw new Error(`Milestone must be in SUBMITTED state to approve (currently: ${milestone.status})`);
    }

    await db.query(
      `UPDATE milestones SET status = $1, updated_at = NOW() WHERE id = $2`,
      [MilestoneStatus.APPROVED, id],
    );

    return (await this.getById(id))!;
  }

  async reject(id: string, userId: string, reason: string): Promise<Milestone> {
    const milestone = await this.getById(id);
    if (!milestone) throw new Error('Milestone not found');

    await this.verifyClientAccess(milestone.projectId, userId);

    if (milestone.status !== MilestoneStatus.SUBMITTED) {
      throw new Error('Milestone must be in SUBMITTED state to reject');
    }

    await db.query(
      `UPDATE milestones SET status = $1, rejection_reason = $2, updated_at = NOW() WHERE id = $3`,
      [MilestoneStatus.REJECTED, reason, id],
    );

    return (await this.getById(id))!;
  }

  private async verifyClientAccess(projectId: string, userId: string): Promise<void> {
    const result = await db.query<{ client_id: string }>(
      'SELECT client_id FROM projects WHERE id = $1',
      [projectId],
    );
    if (!result.rows[0]) throw new Error('Project not found');
    if (result.rows[0].client_id !== userId) throw new Error('Unauthorized');
  }

  private async getNextOrderIndex(projectId: string): Promise<number> {
    const result = await db.query<{ max: string | null }>(
      'SELECT MAX(order_index) as max FROM milestones WHERE project_id = $1',
      [projectId],
    );
    return (Number(result.rows[0]?.max ?? -1)) + 1;
  }

  private mapRow(row: Record<string, unknown>): Milestone {
    return {
      id: row['id'] as string,
      projectId: row['project_id'] as string,
      title: row['title'] as string,
      description: row['description'] as string,
      amount: Number(row['amount']),
      currency: row['currency'] as string,
      status: row['status'] as MilestoneStatus,
      verificationType: row['verification_type'] as MilestoneVerificationType,
      orderIndex: Number(row['order_index']),
      deadline: row['deadline'] as string | undefined,
      deliverables: (row['deliverables'] as unknown[]) ?? [],
      escrowTransactionHash: row['escrow_transaction_hash'] as string | undefined,
      paymentTransactionHash: row['payment_transaction_hash'] as string | undefined,
      createdAt: row['created_at'] as string,
      updatedAt: row['updated_at'] as string,
    };
  }
}
