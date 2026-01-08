import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import checkRouter from './routes/check';
// import dotenv from 'dotenv';


const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/check', checkRouter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🛡️ Sentry API running on http://localhost:${PORT}`);
});