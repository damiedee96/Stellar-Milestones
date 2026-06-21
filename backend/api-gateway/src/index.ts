import 'dotenv/config';
import app from './app';
import { logger } from './utils/logger';

const PORT = parseInt(process.env.API_GATEWAY_PORT ?? '4000', 10);

app.listen(PORT, () => {
  logger.info(`API Gateway running on port ${PORT}`);
});
