import { Router } from 'express';
import {
  Announcement,
  AuditLog,
  ANNOUNCEMENT_PRIORITIES,
} from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const ADMIN_ROLES = ['dept_admin', 'super_admin'];

router.get('/unread/count', requireAuth, async (req, res, next) => {
  try {
    const now = new Date();
    const count = await Announcement.countDocuments({
      isArchived: false,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      readBy: { $ne: req.user._id },
    });
    res.json({ unread: count });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const now = new Date();
    const { q, priority, archived } = req.query;
    const filter = {};

    if (archived === 'true') {
      filter.$or = [{ isArchived: true }, { expiresAt: { $lte: now, $ne: null } }];
    } else {
      filter.isArchived = false;
      filter.$or = [{ expiresAt: null }, { expiresAt: { $gt: now } }];
    }
    if (priority && ANNOUNCEMENT_PRIORITIES.includes(priority)) filter.priority = priority;
    if (q) {
      const re = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$and = [{ ...filter }];
      delete filter.isArchived;
      delete filter.$or;
      filter.$and.push({ $or: [{ title: re }, { body: re }] });
    }

    const items = await Announcement.find(filter)
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(100)
      .populate('publishedBy', 'name role')
      .populate('department', 'name code')
      .lean();

    // Decorate with readByMe
    const userIdStr = String(req.user._id);
    const decorated = items.map((a) => ({
      ...a,
      readByMe: (a.readBy || []).map(String).includes(userIdStr),
      readByCount: (a.readBy || []).length,
    }));

    res.json({ items: decorated, total: decorated.length });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Announcement.findById(req.params.id)
      .populate('publishedBy', 'name role')
      .populate('department', 'name code')
      .lean();
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    const userIdStr = String(req.user._id);
    res.json({
      announcement: {
        ...doc,
        readByMe: (doc.readBy || []).map(String).includes(userIdStr),
        readByCount: (doc.readBy || []).length,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const { title, body, priority, expiresAt, department } = req.body || {};
    if (!title || typeof title !== 'string' || title.trim().length < 4 || title.length > 200) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Title must be 4 to 200 chars' });
    }
    if (!body || typeof body !== 'string' || body.trim().length < 5) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Body must be at least 5 chars' });
    }
    if (priority && !ANNOUNCEMENT_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Invalid priority' });
    }

    const doc = await Announcement.create({
      title: title.trim(),
      body: body.trim(),
      priority: priority || 'normal',
      publishedBy: req.user._id,
      department: req.user.role === 'dept_admin' ? req.user.department : department || null,
      publishedAt: new Date(),
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    });

    await AuditLog.create({
      actor: req.user._id,
      action: 'announcement.create',
      target: { kind: 'Announcement', id: doc._id },
      meta: { priority: doc.priority },
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
    }).catch(() => {});

    res.status(201).json({ announcement: doc });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const doc = await Announcement.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });

    const { title, body, priority, expiresAt, isArchived } = req.body || {};
    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim().length < 4) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Title must be 4+ chars' });
      }
      doc.title = title.trim();
    }
    if (body !== undefined) {
      if (typeof body !== 'string' || body.trim().length < 5) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Body must be 5+ chars' });
      }
      doc.body = body.trim();
    }
    if (priority !== undefined) {
      if (!ANNOUNCEMENT_PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Invalid priority' });
      }
      doc.priority = priority;
    }
    if (expiresAt !== undefined) doc.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (isArchived !== undefined) doc.isArchived = !!isArchived;

    await doc.save();
    res.json({ announcement: doc });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const doc = await Announcement.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/read', requireAuth, async (req, res, next) => {
  try {
    const result = await Announcement.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    );
    if (!result) return res.status(404).json({ error: 'NOT_FOUND' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
