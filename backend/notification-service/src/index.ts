import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { NotificationService } from './services/notification.service';

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const notificationService = new NotificationService();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'notification-service', timestamp: new Date().toISOString() });
});

// GET /notifications — list user notifications
app.get('/notifications', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const notifications = await notificationService.getUserNotifications(userId);
    res.json({ success: true, data: notifications });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

// POST /notifications/read — mark notification(s) as read
app.post('/notifications/read', async (req, res) => {
  try {
    const userId = req.headers['x-user-id'] as string;
    const { ids } = req.body as { ids: string[] };
    await notificationService.markRead(userId, ids);
    res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to mark notifications as read' });
  }
});

// POST /notifications/internal — called by other services to send notifications
app.post('/notifications/internal', async (req, res) => {
  try {
    const { userId, type, title, message, metadata } = req.body as {
      userId: string;
      type: string;
      title: string;
      message: string;
      metadata?: Record<string, unknown>;
    };
    await notificationService.create({ userId, type, title, message, metadata });
    res.status(201).json({ success: true });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to send notification' });
  }
});

const PORT = parseInt(process.env.NOTIFICATION_SERVICE_PORT ?? '4004', 10);
app.listen(PORT, () => {
  console.info(`Notification Service running on port ${PORT}`);
});
