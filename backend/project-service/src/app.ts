import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import projectRoutes from './routes/project.routes';
import milestoneRoutes from './routes/milestone.routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'project-service', timestamp: new Date().toISOString() });
});

app.use('/projects', projectRoutes);
app.use('/milestones', milestoneRoutes);

app.use(errorHandler);

export default app;
