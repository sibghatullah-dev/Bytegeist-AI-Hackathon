import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import { categorize } from '../services/openaiService.js';
import { Department } from '../models/index.js';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'RATE_LIMITED', message: 'Too many AI requests. Wait a minute.' },
});

router.post('/categorize', requireAuth, aiLimiter, async (req, res, next) => {
  try {
    const { title, description } = req.body || {};
    if (!description || typeof description !== 'string' || description.trim().length < 10) {
      return res.status(400).json({
        error: 'VALIDATION',
        message: 'Provide a description of at least 10 characters.',
      });
    }
    const trimmedTitle = typeof title === 'string' ? title.trim().slice(0, 200) : '';
    const trimmedDesc = description.trim().slice(0, 5000);

    const result = await categorize({ title: trimmedTitle, description: trimmedDesc });

    const dept = await Department.findOne({ code: result.department }).select('_id name code').lean();

    res.json({
      suggestion: {
        ...result,
        departmentId: dept?._id || null,
        departmentName: dept?.name || null,
      },
    });
  } catch (err) {
    if (err.code === 'AI_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'AI_NOT_CONFIGURED', message: err.message });
    }
    if (err.code === 'AI_BAD_RESPONSE') {
      return res.status(502).json({ error: 'AI_BAD_RESPONSE', message: err.message });
    }
    next(err);
  }
});

export default router;
