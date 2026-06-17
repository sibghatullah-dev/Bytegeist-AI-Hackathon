import { Router } from 'express';
import {
  Event,
  EventRegistration,
  AuditLog,
  EVENT_CATEGORIES,
} from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const ADMIN_ROLES = ['dept_admin', 'super_admin'];

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { category, upcoming } = req.query;
    const filter = { isCancelled: false };
    if (category && EVENT_CATEGORIES.includes(category)) filter.category = category;
    if (upcoming === 'true') filter.startsAt = { $gte: new Date() };

    const items = await Event.find(filter)
      .sort({ startsAt: 1 })
      .limit(100)
      .populate('publishedBy', 'name role')
      .lean();

    const myRegs = await EventRegistration.find({
      user: req.user._id,
      event: { $in: items.map((e) => e._id) },
      cancelled: false,
    }).lean();
    const registeredSet = new Set(myRegs.map((r) => String(r.event)));

    res.json({
      items: items.map((e) => ({
        ...e,
        registeredByMe: registeredSet.has(String(e._id)),
        spotsLeft: e.capacity > 0 ? Math.max(0, e.capacity - (e.registeredCount || 0)) : null,
      })),
      total: items.length,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Event.findById(req.params.id).populate('publishedBy', 'name role').lean();
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    const reg = await EventRegistration.findOne({
      event: doc._id,
      user: req.user._id,
      cancelled: false,
    }).lean();
    res.json({
      event: {
        ...doc,
        registeredByMe: !!reg,
        spotsLeft: doc.capacity > 0 ? Math.max(0, doc.capacity - (doc.registeredCount || 0)) : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const { title, description, category, location, startsAt, endsAt, capacity, bannerImage } = req.body || {};
    if (!title || title.trim().length < 4) return res.status(400).json({ error: 'VALIDATION', message: 'Title 4+ chars' });
    if (!description || description.trim().length < 10) return res.status(400).json({ error: 'VALIDATION', message: 'Description 10+ chars' });
    if (!category || !EVENT_CATEGORIES.includes(category)) return res.status(400).json({ error: 'VALIDATION', message: 'Invalid category' });
    if (!startsAt || !endsAt) return res.status(400).json({ error: 'VALIDATION', message: 'startsAt and endsAt are required' });
    if (new Date(endsAt) <= new Date(startsAt)) return res.status(400).json({ error: 'VALIDATION', message: 'endsAt must be after startsAt' });

    const doc = await Event.create({
      title: title.trim(),
      description: description.trim(),
      category,
      location: location || '',
      startsAt: new Date(startsAt),
      endsAt: new Date(endsAt),
      capacity: Number(capacity) || 0,
      bannerImage: bannerImage || '',
      publishedBy: req.user._id,
    });
    await AuditLog.create({
      actor: req.user._id,
      action: 'event.create',
      target: { kind: 'Event', id: doc._id },
      meta: { category, capacity: doc.capacity },
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
    }).catch(() => {});
    res.status(201).json({ event: doc });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const doc = await Event.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    const fields = ['title', 'description', 'category', 'location', 'startsAt', 'endsAt', 'capacity', 'bannerImage', 'isCancelled'];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        if (f === 'category' && !EVENT_CATEGORIES.includes(req.body[f])) {
          return res.status(400).json({ error: 'VALIDATION', message: 'Invalid category' });
        }
        if (f === 'capacity') doc[f] = Number(req.body[f]) || 0;
        else if (f === 'startsAt' || f === 'endsAt') doc[f] = new Date(req.body[f]);
        else doc[f] = req.body[f];
      }
    }
    await doc.save();
    res.json({ event: doc });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireRole(...ADMIN_ROLES), async (req, res, next) => {
  try {
    const doc = await Event.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    await EventRegistration.deleteMany({ event: doc._id });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/register', requireAuth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'NOT_FOUND' });
    if (event.isCancelled) return res.status(400).json({ error: 'VALIDATION', message: 'Event is cancelled' });
    if (new Date(event.startsAt) < new Date()) return res.status(400).json({ error: 'VALIDATION', message: 'Event has already started' });

    const existing = await EventRegistration.findOne({ event: event._id, user: req.user._id });
    if (existing && !existing.cancelled) {
      return res.status(409).json({ error: 'CONFLICT', message: 'Already registered' });
    }

    if (event.capacity > 0 && event.registeredCount >= event.capacity) {
      return res.status(409).json({ error: 'CAPACITY_FULL', message: 'Event is at capacity' });
    }

    if (existing) {
      existing.cancelled = false;
      await existing.save();
    } else {
      await EventRegistration.create({ event: event._id, user: req.user._id });
    }

    event.registeredCount = (event.registeredCount || 0) + 1;
    await event.save();

    res.status(201).json({
      ok: true,
      registeredCount: event.registeredCount,
      spotsLeft: event.capacity > 0 ? Math.max(0, event.capacity - event.registeredCount) : null,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'CONFLICT', message: 'Already registered' });
    }
    next(err);
  }
});

router.delete('/:id/register', requireAuth, async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'NOT_FOUND' });
    const reg = await EventRegistration.findOne({ event: event._id, user: req.user._id, cancelled: false });
    if (!reg) return res.status(404).json({ error: 'NOT_FOUND', message: 'Not registered' });
    reg.cancelled = true;
    await reg.save();
    event.registeredCount = Math.max(0, (event.registeredCount || 1) - 1);
    await event.save();
    res.json({ ok: true, registeredCount: event.registeredCount });
  } catch (err) {
    next(err);
  }
});

export default router;
