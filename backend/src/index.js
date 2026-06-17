import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import path from 'path';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import departmentRoutes from './routes/departments.js';
import requestRoutes from './routes/requests.js';
import permitRoutes from './routes/permits.js';
import announcementRoutes from './routes/announcements.js';
import eventRoutes from './routes/events.js';
import notificationRoutes from './routes/notifications.js';
import analyticsRoutes from './routes/analytics.js';
import staffRoutes from './routes/staff.js';
import usersRoutes from './routes/users.js';
import auditRoutes from './routes/audit.js';
import aiRoutes from './routes/ai.js';
import { UPLOAD_ROOT } from './middleware/upload.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import { startSlaSweeper, runSweepNow } from './services/slaSweeper.js';

const app = express();

app.set('trust proxy', 1);

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Same-origin and curl/postman requests don't have an Origin header
      if (!origin) return callback(null, true);
      // Exact match against CORS_ORIGIN env (comma-separated allowed)
      if (allowedOrigins.includes(origin)) return callback(null, true);
      // Allow any Vercel preview deployment (subdomain.vercel.app)
      if (/^https:\/\/[^/]+\.vercel\.app$/.test(origin)) return callback(null, true);
      // Local dev
      if (/^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
      console.warn('[cors] blocked origin:', origin);
      return callback(new Error(`Origin not allowed: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '1d', fallthrough: true }));

const DB_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'civicconnect-backend',
    db: DB_STATES[mongoose.connection.readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/departments', departmentRoutes);
app.use('/api/v1/requests', requestRoutes);
app.use('/api/v1/permits', permitRoutes);
app.use('/api/v1/announcements', announcementRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/staff', staffRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/ai', aiRoutes);

app.post(
  '/api/v1/admin/sla-sweep',
  requireAuth,
  requireRole('super_admin', 'dept_admin'),
  async (req, res, next) => {
    try {
      const status = await runSweepNow();
      res.json({ ok: true, status });
    } catch (err) {
      next(err);
    }
  }
);

app.use((req, res) => {
  res.status(404).json({ error: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}` });
});

app.use((err, req, res, next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'FILE_TOO_LARGE', message: err.message });
  }
  if (err?.message?.includes('Only image') || err?.message?.includes('Only images')) {
    return res.status(415).json({ error: 'UNSUPPORTED_MEDIA_TYPE', message: err.message });
  }
  console.error('[error]', err);
  res.status(err.status || 500).json({
    error: err.code || 'INTERNAL_ERROR',
    message: err.message || 'Something went wrong',
  });
});

const PORT = process.env.PORT || 4000;

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);
    startSlaSweeper();
    app.listen(PORT, () => {
      console.log(`[server] CivicConnect API listening on http://localhost:${PORT}`);
      console.log(`[server] health:       http://localhost:${PORT}/api/v1/health`);
      console.log(`[server] auth:         http://localhost:${PORT}/api/v1/auth/{register,login,refresh,me}`);
      console.log(`[server] departments:  http://localhost:${PORT}/api/v1/departments`);
      console.log(`[server] requests:     http://localhost:${PORT}/api/v1/requests`);
      console.log(`[server] permits:      http://localhost:${PORT}/api/v1/permits`);
      console.log(`[server] announcements:http://localhost:${PORT}/api/v1/announcements`);
      console.log(`[server] events:       http://localhost:${PORT}/api/v1/events`);
      console.log(`[server] notifications:http://localhost:${PORT}/api/v1/notifications`);
      console.log(`[server] analytics:    http://localhost:${PORT}/api/v1/analytics`);
      console.log(`[server] ai:           http://localhost:${PORT}/api/v1/ai/categorize`);
    });
  } catch (err) {
    console.error('[fatal] startup failed:', err.message);
    process.exit(1);
  }
})();
