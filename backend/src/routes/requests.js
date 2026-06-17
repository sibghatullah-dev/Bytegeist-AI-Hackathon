import { Router } from 'express';
import { Request, Department, Comment, AuditLog, User, PRIORITIES, REQUEST_STATUSES } from '../models/index.js';
import { isValidCategoryForCode } from '../data/categories.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadRequestAttachments } from '../middleware/upload.js';
import { notifyStatusChange, notifyAssignment } from '../services/notifications.js';

const router = Router();

const PRIORITY_DEFAULT_HOURS = { emergency: 2, high: 8, medium: 48, low: 168 };

function buildAttachments(files = [], req) {
  const proto = req.protocol;
  const host = req.get('host');
  return files.map((f) => ({
    filename: f.filename,
    originalName: f.originalname,
    mimeType: f.mimetype,
    size: f.size,
    path: `/uploads/requests/${f.filename}`,
    url: `${proto}://${host}/uploads/requests/${f.filename}`,
  }));
}

function computeSlaDeadline(department, priority) {
  const hours =
    department?.slaHoursByPriority?.[priority] ??
    PRIORITY_DEFAULT_HOURS[priority] ??
    24;
  return new Date(Date.now() + hours * 3600_000);
}

async function audit(action, actor, target, meta, req) {
  try {
    await AuditLog.create({
      actor: actor?._id || null,
      action,
      target,
      meta,
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
    });
  } catch (err) {
    console.warn('[audit]', err.message);
  }
}

router.post(
  '/',
  requireAuth,
  uploadRequestAttachments.array('attachments', 5),
  async (req, res, next) => {
    try {
      const { title, description, category, priority, location, departmentId } = req.body;

      if (!title || typeof title !== 'string' || title.trim().length < 4 || title.length > 200) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Title must be 4 to 200 chars' });
      }
      if (!description || typeof description !== 'string' || description.trim().length < 10) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Description must be at least 10 chars' });
      }
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: 'VALIDATION', message: `Priority must be one of: ${PRIORITIES.join(', ')}` });
      }
      if (!departmentId) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Department is required' });
      }

      const department = await Department.findById(departmentId);
      if (!department || !department.isActive) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Invalid department' });
      }
      if (!isValidCategoryForCode(department.code, category)) {
        return res.status(400).json({
          error: 'VALIDATION',
          message: `Invalid category for ${department.name}`,
        });
      }

      let locationDoc = { address: '', lat: null, lng: null };
      if (location) {
        try {
          const parsed = typeof location === 'string' ? JSON.parse(location) : location;
          locationDoc = {
            address: typeof parsed.address === 'string' ? parsed.address.slice(0, 500) : '',
            lat: typeof parsed.lat === 'number' ? parsed.lat : null,
            lng: typeof parsed.lng === 'number' ? parsed.lng : null,
          };
        } catch {
          locationDoc.address = String(location).slice(0, 500);
        }
      }

      const ticketId = await Request.generateTicketId(department.code);
      const slaDeadline = computeSlaDeadline(department, priority);

      const doc = await Request.create({
        ticketId,
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        location: locationDoc,
        attachments: buildAttachments(req.files, req),
        submittedBy: req.user._id,
        department: department._id,
        status: 'submitted',
        statusHistory: [
          {
            status: 'submitted',
            changedBy: req.user._id,
            note: 'Submitted by resident',
            at: new Date(),
          },
        ],
        slaDeadline,
      });

      await audit('request.create', req.user, { kind: 'Request', id: doc._id }, { ticketId, priority }, req);

      res.status(201).json({ request: doc });
    } catch (err) {
      next(err);
    }
  }
);

function scopeForUser(user, query = {}) {
  const filter = { ...query };
  if (user.role === 'resident') {
    filter.submittedBy = user._id;
  } else if (user.role === 'staff') {
    filter.$or = [{ assignedTo: user._id }, { department: user.department }];
  } else if (user.role === 'dept_admin') {
    filter.department = user.department;
  }
  return filter;
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const { status, priority, q, limit = 50, skip = 0 } = req.query;
    const filter = scopeForUser(req.user);
    if (status && REQUEST_STATUSES.includes(status)) filter.status = status;
    if (priority && PRIORITIES.includes(priority)) filter.priority = priority;
    if (q) filter.$text = { $search: String(q) };

    const lim = Math.min(Number(limit) || 50, 100);
    const sk = Number(skip) || 0;

    const [items, total] = await Promise.all([
      Request.find(filter)
        .sort({ createdAt: -1 })
        .skip(sk)
        .limit(lim)
        .populate('department', 'name code')
        .populate('submittedBy', 'name email')
        .populate('assignedTo', 'name email')
        .lean(),
      Request.countDocuments(filter),
    ]);

    res.json({ items, total, limit: lim, skip: sk });
  } catch (err) {
    next(err);
  }
});

function canEditRequest(user, request) {
  if (user.role === 'super_admin') return true;
  if (user.role === 'dept_admin' || user.role === 'staff') {
    return String(request.department._id || request.department) === String(user.department);
  }
  return false;
}

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Request.findById(req.params.id).populate('department', 'code');
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    if (!canEditRequest(req.user, doc)) return res.status(403).json({ error: 'FORBIDDEN' });

    const { status, assignedTo, note } = req.body || {};
    let changed = false;

    if (status) {
      if (!REQUEST_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Invalid status' });
      }
      if (status !== doc.status) {
        doc.statusHistory.push({
          status,
          changedBy: req.user._id,
          note: note || '',
          at: new Date(),
        });
        doc.status = status;
        if (status === 'resolved' && !doc.resolvedAt) doc.resolvedAt = new Date();
        if (status === 'closed' && !doc.closedAt) doc.closedAt = new Date();
        changed = true;
      }
    }

    if (assignedTo !== undefined) {
      if (req.user.role === 'staff' && req.user.role !== 'dept_admin' && req.user.role !== 'super_admin') {
        // staff can only assign to themselves
        if (assignedTo !== null && String(assignedTo) !== String(req.user._id)) {
          return res.status(403).json({ error: 'FORBIDDEN', message: 'Staff can only self-assign' });
        }
      }
      doc.assignedTo = assignedTo || null;
      if (doc.status === 'submitted' || doc.status === 'under_review') {
        doc.status = 'assigned';
        doc.statusHistory.push({
          status: 'assigned',
          changedBy: req.user._id,
          note: 'Assigned',
          at: new Date(),
        });
      }
      changed = true;
    }

    if (!changed) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Nothing to update' });
    }

    await doc.save();
    await audit('request.update', req.user, { kind: 'Request', id: doc._id }, { status, assignedTo }, req);
    const populated = await Request.findById(doc._id)
      .populate('department', 'name code')
      .populate('submittedBy', 'name email')
      .populate('assignedTo', 'name email');

    if (status && status !== req.body._oldStatus) {
      notifyStatusChange({
        request: populated,
        submitter: populated.submittedBy,
        newStatus: status,
        note,
        actor: req.user,
      }).catch((err) => console.warn('[notify] status:', err.message));
    }
    if (assignedTo && populated.assignedTo) {
      notifyAssignment({
        request: populated,
        assignee: populated.assignedTo,
        actor: req.user,
      }).catch((err) => console.warn('[notify] assign:', err.message));
    }

    res.json({ request: populated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/comments', requireAuth, async (req, res, next) => {
  try {
    const doc = await Request.findById(req.params.id).populate('department', '_id');
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });

    const isOwner = String(doc.submittedBy) === String(req.user._id);
    const isStaffOnDept =
      ['staff', 'dept_admin'].includes(req.user.role) &&
      String(doc.department._id || doc.department) === String(req.user.department);
    const canAccess = req.user.role === 'super_admin' || isOwner || isStaffOnDept;
    if (!canAccess) return res.status(403).json({ error: 'FORBIDDEN' });

    const { body, isInternal } = req.body || {};
    if (!body || typeof body !== 'string' || body.trim().length < 1 || body.length > 2000) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Comment must be 1 to 2000 chars' });
    }

    const internal = !!isInternal && req.user.role !== 'resident';
    const comment = await Comment.create({
      request: doc._id,
      author: req.user._id,
      body: body.trim(),
      isInternal: internal,
    });
    await comment.populate('author', 'name role');
    await audit('request.comment', req.user, { kind: 'Request', id: doc._id }, { internal }, req);
    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/rate', requireAuth, async (req, res, next) => {
  try {
    const doc = await Request.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    if (String(doc.submittedBy) !== String(req.user._id)) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
    if (!['resolved', 'closed'].includes(doc.status)) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Can only rate resolved requests' });
    }
    const { rating, comment } = req.body || {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Rating must be 1-5' });
    }
    doc.rating = rating;
    doc.ratingComment = (comment || '').toString().slice(0, 500);
    await doc.save();
    res.json({ request: doc });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Request.findById(req.params.id)
      .populate('department', 'name code')
      .populate('submittedBy', 'name email profilePhoto')
      .populate('assignedTo', 'name email profilePhoto');
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });

    if (req.user.role === 'resident' && String(doc.submittedBy._id) !== String(req.user._id)) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
    if (req.user.role === 'staff' && String(doc.department._id) !== String(req.user.department)) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
    if (req.user.role === 'dept_admin' && String(doc.department._id) !== String(req.user.department)) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }

    const internalAllowed = req.user.role !== 'resident';
    const commentFilter = { request: doc._id };
    if (!internalAllowed) commentFilter.isInternal = { $ne: true };
    const comments = await Comment.find(commentFilter).sort({ createdAt: 1 }).populate('author', 'name role');

    res.json({ request: doc, comments });
  } catch (err) {
    next(err);
  }
});

export default router;
