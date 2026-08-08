import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import aiRouter from './routes/ai.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Workday AI Autofill Backend' });
});

app.use('/api', aiRouter);

app.listen(PORT, () => {
  console.log(`Workday AI Autofill Backend service running on http://localhost:${PORT}`);
});
