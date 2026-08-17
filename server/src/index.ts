// server/src/index.ts
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { PrismaClient } from '@prisma/client';

import circlesRouter from './routes/circles';
import membersRouter from './routes/members';
import contributionsRouter from './routes/contributions';
import smsRouter from './routes/sms';
import { seed } from './scripts/seedDemo';

const app = express();
const PORT = parseInt(process.env.PORT || '3001', 10);
const CLIENT_URL = process.env.CLIENT_URL || '*';
const prisma = new PrismaClient();

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Twilio sends form-encoded bodies

// ── API Router ───────────────────────────────────────────────────────────────
const apiRouter = express.Router();

apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    devMode: process.env.DEV_MODE === 'true',
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use('/circles', circlesRouter);
apiRouter.use('/members', membersRouter);
apiRouter.use('/contributions', contributionsRouter);
apiRouter.use('/sms', smsRouter);

// Support both /api/* and direct /* paths for all API endpoints
app.use('/api', apiRouter);
app.use(apiRouter);

// ── Static Frontend Serving (for production/deployment) ─────────────────────
// Look for client/dist in potential relative paths
const possibleDistPaths = [
  path.join(__dirname, '../../client/dist'),
  path.join(__dirname, '../client/dist'),
  path.join(process.cwd(), 'client/dist'),
  path.join(process.cwd(), '../client/dist'),
];

const distPath = possibleDistPaths.find((p) => fs.existsSync(p));

if (distPath) {
  console.log(`📁 Serving client static files from: ${distPath}`);
  app.use(express.static(distPath));

  // SPA fallback: any GET request not starting with /api, /circles, etc. gets index.html
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/circles') ||
      req.path.startsWith('/members') ||
      req.path.startsWith('/contributions') ||
      req.path.startsWith('/sms') ||
      req.path.startsWith('/health')
    ) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// ── 404 handler for API routes ──────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// ── Auto-seed if database is empty ───────────────────────────────────────────
async function ensureSeeded() {
  try {
    const memberCount = await prisma.member.count();
    if (memberCount === 0) {
      console.log('⚡ Empty database detected. Auto-seeding initial demo data...');
      await seed();
    }
  } catch (err) {
    console.warn('Auto-seed check skipped or failed:', err);
  }
}

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, async () => {
  await ensureSeeded();
  console.log(`🚀 CircleTrust server running at http://localhost:${PORT}`);
  console.log(`   DEV_MODE: ${process.env.DEV_MODE === 'true' ? 'enabled' : 'disabled'}`);
});

export default app;
