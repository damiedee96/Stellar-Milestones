import 'dotenv/config';
import app from './app';

const PORT = parseInt(process.env.PROJECT_SERVICE_PORT ?? '4002', 10);

app.listen(PORT, () => {
  console.info(`Project Service running on port ${PORT}`);
});
