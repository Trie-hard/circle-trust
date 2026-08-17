// server/src/index.ts
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';

import circlesRouter from './routes/circles';
import membersRouter from './routes/members';
import contributionsRouter from './routes/contributions';
import smsRouter from './routes/sms';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Twilio sends form-encoded bodies

// ── Routes ───────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    devMode: process.env.DEV_MODE === 'true',
    timestamp: new Date().toISOString(),
  });
});

app.use('/circles', circlesRouter);
app.use('/members', membersRouter);
app.use('/contributions', contributionsRouter);
app.use('/sms', smsRouter);

// ── 404 handler ──────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 CircleTrust server running at http://localhost:${PORT}`);
  console.log(`   DEV_MODE: ${process.env.DEV_MODE === 'true' ? 'enabled' : 'disabled'}`);
  console.log(`   CORS origin: ${CLIENT_URL}`);
});

export default app;
