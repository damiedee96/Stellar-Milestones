import 'dotenv/config';
import app from './app';
import { logger } from './utils/logger';

const PORT = parseInt(process.env.AUTH_SERVICE_PORT ?? '4001', 10);

app.listen(PORT, () => {
  logger.info(`Auth Service running on port ${PORT}`);
});
