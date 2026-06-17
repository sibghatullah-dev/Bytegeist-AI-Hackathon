import { Router } from 'express';
import { AuditLog } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const logs = await AuditLog.find({})
      .populate('actor', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

export default router;
