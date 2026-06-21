import { v4 as uuidv4 } from 'uuid';
import nodemailer from 'nodemailer';
import { Pool } from 'pg';

const db = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });

interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface CreateNotificationDto {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export class NotificationService {
  private readonly transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT ?? '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  async create(dto: CreateNotificationDto): Promise<Notification> {
    const id = uuidv4();
    const result = await db.query<Record<string, unknown>>(
      `INSERT INTO notifications (id, user_id, type, title, message, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [id, dto.userId, dto.type, dto.title, dto.message, dto.metadata ?? null],
    );

    // Send email if user has email notifications enabled (simplified)
    this.sendEmailNotification(dto).catch(console.error);

    return this.mapRow(result.rows[0]!);
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    const result = await db.query<Record<string, unknown>>(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [userId],
    );
    return result.rows.map(this.mapRow);
  }

  async markRead(userId: string, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await db.query(
      `UPDATE notifications SET is_read = true
       WHERE user_id = $1 AND id = ANY($2::uuid[])`,
      [userId, ids],
    );
  }

  private async sendEmailNotification(dto: CreateNotificationDto): Promise<void> {
    // Fetch user email
    const userResult = await db.query<{ email: string }>(
      'SELECT email FROM users WHERE id = $1',
      [dto.userId],
    );
    if (!userResult.rows[0]) return;

    await this.transporter.sendMail({
      from: process.env.SMTP_FROM ?? 'noreply@stellarmilestones.io',
      to: userResult.rows[0].email,
      subject: dto.title,
      text: dto.message,
      html: `<p>${dto.message}</p>`,
    });
  }

  private mapRow(row: Record<string, unknown>): Notification {
    return {
      id: row['id'] as string,
      userId: row['user_id'] as string,
      type: row['type'] as string,
      title: row['title'] as string,
      message: row['message'] as string,
      isRead: Boolean(row['is_read']),
      metadata: row['metadata'] as Record<string, unknown> | undefined,
      createdAt: row['created_at'] as string,
    };
  }
}
