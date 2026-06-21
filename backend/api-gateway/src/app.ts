import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { authMiddleware } from './middleware/auth.middleware';
import { logger } from './utils/logger';

const app = express();

// ── Security ─────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  credentials: true,
}));

// ── Rate Limiting ─────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' },
});
app.use(limiter);

// ── Logging ───────────────────────────────────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) },
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'api-gateway', timestamp: new Date().toISOString() });
});

// ── Service Proxies ───────────────────────────────────────────────────────────
const AUTH_SERVICE = process.env.AUTH_SERVICE_URL ?? 'http://localhost:4001';
const PROJECT_SERVICE = process.env.PROJECT_SERVICE_URL ?? 'http://localhost:4002';
const PAYMENT_SERVICE = process.env.PAYMENT_SERVICE_URL ?? 'http://localhost:4003';
const NOTIFICATION_SERVICE = process.env.NOTIFICATION_SERVICE_URL ?? 'http://localhost:4004';

// Public auth routes (no JWT required)
app.use('/api/auth', createProxyMiddleware({
  target: AUTH_SERVICE,
  changeOrigin: true,
  pathRewrite: { '^/api/auth': '/auth' },
}));

// Protected routes
app.use('/api/projects', authMiddleware, createProxyMiddleware({
  target: PROJECT_SERVICE,
  changeOrigin: true,
  pathRewrite: { '^/api/projects': '/projects' },
}));

app.use('/api/milestones', authMiddleware, createProxyMiddleware({
  target: PROJECT_SERVICE,
  changeOrigin: true,
  pathRewrite: { '^/api/milestones': '/milestones' },
}));

app.use('/api/payments', authMiddleware, createProxyMiddleware({
  target: PAYMENT_SERVICE,
  changeOrigin: true,
  pathRewrite: { '^/api/payments': '/payments' },
}));

app.use('/api/notifications', authMiddleware, createProxyMiddleware({
  target: NOTIFICATION_SERVICE,
  changeOrigin: true,
  pathRewrite: { '^/api/notifications': '/notifications' },
}));

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

export default app;
