import 'dotenv/config';
import app from './app';

const PORT = parseInt(process.env.PAYMENT_SERVICE_PORT ?? '4003', 10);

app.listen(PORT, () => {
  console.info(`Payment Service running on port ${PORT}`);
});
