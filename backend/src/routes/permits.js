import { Router } from 'express';
import {
  Permit,
  AuditLog,
  PERMIT_TYPES,
  PERMIT_STATUSES,
} from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { uploadPermitDocuments } from '../middleware/upload.js';
import { notifyPermitStatusChange } from '../services/notifications.js';
import { generateCertificatePDF, generateReceiptPDF } from '../services/certificate.js';

const router = Router();

const REQUIRED_FIELDS = {
  construction: ['projectAddress', 'projectType', 'estimatedCost', 'estimatedDurationDays'],
  event: ['eventName', 'venueAddress', 'expectedAttendees', 'startsAt'],
  business_license: ['businessName', 'registrationNumber', 'businessType'],
};

const BASE_FEE = {
  construction: 25000,
  event: 5000,
  business_license: 10000,
};

function calculateFee(type, formData = {}) {
  const base = BASE_FEE[type] || 0;
  if (type === 'construction') {
    const cost = Number(formData.estimatedCost) || 0;
    return base + Math.round(cost * 0.005);
  }
  if (type === 'event') {
    const attendees = Number(formData.expectedAttendees) || 0;
    return base + Math.round(attendees * 10);
  }
  return base;
}

function validateFormData(type, formData) {
  const required = REQUIRED_FIELDS[type] || [];
  for (const field of required) {
    const v = formData?.[field];
    if (v === undefined || v === null || v === '') {
      return `Missing required field for ${type}: ${field}`;
    }
  }
  return null;
}

function buildAttachments(files = [], req) {
  const proto = req.protocol;
  const host = req.get('host');
  return files.map((f) => ({
    filename: f.filename,
    originalName: f.originalname,
    mimeType: f.mimetype,
    size: f.size,
    path: `/uploads/permits/${f.filename}`,
    url: `${proto}://${host}/uploads/permits/${f.filename}`,
  }));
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

router.get('/draft', requireAuth, async (req, res, next) => {
  try {
    const draft = await Permit.findOne({ applicant: req.user._id, status: 'draft' });
    res.json({ draft });
  } catch (err) {
    next(err);
  }
});

router.put('/draft', requireAuth, async (req, res, next) => {
  try {
    const { type, formData } = req.body || {};
    if (type && !PERMIT_TYPES.includes(type)) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Invalid permit type' });
    }
    const update = {
      applicant: req.user._id,
      status: 'draft',
    };
    if (type) update.type = type;
    if (formData) update.formData = formData;

    const draft = await Permit.findOneAndUpdate(
      { applicant: req.user._id, status: 'draft' },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ draft });
  } catch (err) {
    next(err);
  }
});

router.delete('/draft', requireAuth, async (req, res, next) => {
  try {
    await Permit.deleteOne({ applicant: req.user._id, status: 'draft' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  requireAuth,
  uploadPermitDocuments.array('documents', 10),
  async (req, res, next) => {
    try {
      const { type } = req.body;
      let formData = {};
      if (req.body.formData) {
        try {
          formData = typeof req.body.formData === 'string' ? JSON.parse(req.body.formData) : req.body.formData;
        } catch {
          return res.status(400).json({ error: 'VALIDATION', message: 'formData must be JSON' });
        }
      }

      if (!PERMIT_TYPES.includes(type)) {
        return res.status(400).json({ error: 'VALIDATION', message: `Type must be one of: ${PERMIT_TYPES.join(', ')}` });
      }
      const fieldErr = validateFormData(type, formData);
      if (fieldErr) return res.status(400).json({ error: 'VALIDATION', message: fieldErr });

      const permitId = await Permit.generatePermitId(type);
      const fee = calculateFee(type, formData);
      const documents = buildAttachments(req.files, req);

      // Promote existing draft (if any) and overwrite, otherwise create new
      const existing = await Permit.findOne({ applicant: req.user._id, status: 'draft' });
      let doc;
      if (existing) {
        existing.permitId = permitId;
        existing.type = type;
        existing.formData = formData;
        existing.documents = [...(existing.documents || []), ...documents];
        existing.fee = fee;
        existing.status = 'submitted';
        existing.statusHistory.push({
          status: 'submitted',
          changedBy: req.user._id,
          note: 'Submitted by applicant',
          at: new Date(),
        });
        doc = await existing.save();
      } else {
        doc = await Permit.create({
          permitId,
          type,
          applicant: req.user._id,
          formData,
          documents,
          fee,
          status: 'submitted',
          statusHistory: [
            {
              status: 'submitted',
              changedBy: req.user._id,
              note: 'Submitted by applicant',
              at: new Date(),
            },
          ],
        });
      }

      await audit('permit.create', req.user, { kind: 'Permit', id: doc._id }, { permitId, type }, req);
      res.status(201).json({ permit: doc });
    } catch (err) {
      next(err);
    }
  }
);

function scopeForUser(user, query = {}) {
  const filter = { ...query, status: { $ne: 'draft' } };
  if (user.role === 'resident') filter.applicant = user._id;
  return filter;
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = scopeForUser(req.user);
    if (req.query.status && PERMIT_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.type && PERMIT_TYPES.includes(req.query.type)) {
      filter.type = req.query.type;
    }
    const items = await Permit.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('applicant', 'name email')
      .populate('reviewedBy', 'name email')
      .lean();
    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
});

const REVIEW_ROLES = ['staff', 'dept_admin', 'super_admin'];

router.patch('/:id', requireAuth, requireRole(...REVIEW_ROLES), async (req, res, next) => {
  try {
    const doc = await Permit.findById(req.params.id).populate('applicant', 'name email');
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });

    const { status, note, inspectionDate, rejectionReason } = req.body || {};

    if (status && !PERMIT_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Invalid status' });
    }
    if (status === 'draft') {
      return res.status(400).json({ error: 'VALIDATION', message: 'Cannot revert to draft' });
    }
    if (status === 'rejected' && (!rejectionReason || !String(rejectionReason).trim())) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Rejection reason is required' });
    }
    if (status === 'inspection_scheduled' && !inspectionDate) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Inspection date is required' });
    }

    if (!status && inspectionDate === undefined && rejectionReason === undefined) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Nothing to update' });
    }

    if (status && status !== doc.status) {
      doc.statusHistory.push({
        status,
        changedBy: req.user._id,
        note: note || '',
        at: new Date(),
      });
      doc.status = status;
      doc.reviewedBy = req.user._id;
      doc.reviewedAt = new Date();
      if (status === 'rejected') {
        doc.rejectionReason = String(rejectionReason).trim();
      } else if (status !== 'rejected') {
        // Clear previous rejection if moving forward
        doc.rejectionReason = '';
      }
      if (status === 'approved') {
        const issuedAt = new Date();
        const expiresAt = new Date(issuedAt.getTime() + 365 * 24 * 60 * 60 * 1000);
        doc.certificate = {
          permitNumber: doc.permitId,
          qrPayload: `civicconnect:${doc.permitId}`,
          issuedAt,
          expiresAt,
          pdfPath: '',
        };
      }
    }
    if (inspectionDate) {
      doc.inspectionDate = new Date(inspectionDate);
    }

    await doc.save();
    await AuditLog.create({
      actor: req.user._id,
      action: 'permit.update',
      target: { kind: 'Permit', id: doc._id },
      meta: { status, inspectionDate, hasReason: !!rejectionReason },
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
    }).catch(() => {});

    if (status) {
      notifyPermitStatusChange({
        permit: doc,
        applicant: doc.applicant,
        newStatus: status,
        note: note || (status === 'rejected' ? `Rejection reason: ${doc.rejectionReason}` : ''),
        actor: req.user,
      }).catch((err) => console.warn('[notify] permit:', err.message));
    }

    const populated = await Permit.findById(doc._id)
      .populate('applicant', 'name email phone profilePhoto')
      .populate('reviewedBy', 'name email')
      .populate('inspector', 'name email');
    res.json({ permit: populated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/resubmit', requireAuth, async (req, res, next) => {
  try {
    const doc = await Permit.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
    if (String(doc.applicant) !== String(req.user._id)) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
    if (doc.status !== 'rejected') {
      return res.status(400).json({ error: 'VALIDATION', message: 'Only rejected permits can be resubmitted' });
    }
    doc.status = 'doc_verification';
    doc.rejectionReason = '';
    doc.statusHistory.push({
      status: 'doc_verification',
      changedBy: req.user._id,
      note: 'Resubmitted with corrections',
      at: new Date(),
    });
    await doc.save();
    await AuditLog.create({
      actor: req.user._id,
      action: 'permit.resubmit',
      target: { kind: 'Permit', id: doc._id },
      meta: {},
      ip: req.ip,
      userAgent: req.headers['user-agent'] || '',
    }).catch(() => {});
    res.json({ permit: doc });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:id/documents',
  requireAuth,
  uploadPermitDocuments.array('documents', 10),
  async (req, res, next) => {
    try {
      const doc = await Permit.findById(req.params.id);
      if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });
      if (String(doc.applicant) !== String(req.user._id)) {
        return res.status(403).json({ error: 'FORBIDDEN' });
      }
      if (doc.status === 'approved') {
        return res.status(400).json({ error: 'VALIDATION', message: 'Cannot add documents to approved permit' });
      }
      const newDocs = buildAttachments(req.files, req);
      doc.documents = [...(doc.documents || []), ...newDocs];
      await doc.save();
      res.json({ permit: doc });
    } catch (err) {
      next(err);
    }
  }
);

async function loadPermitForAccess(req, res) {
  const doc = await Permit.findById(req.params.id).populate('applicant', 'name email');
  if (!doc) {
    res.status(404).json({ error: 'NOT_FOUND' });
    return null;
  }
  const isOwner = String(doc.applicant._id) === String(req.user._id);
  const isReviewer = ['staff', 'dept_admin', 'super_admin'].includes(req.user.role);
  if (!isOwner && !isReviewer) {
    res.status(403).json({ error: 'FORBIDDEN' });
    return null;
  }
  return doc;
}

router.get('/:id/certificate.pdf', requireAuth, async (req, res, next) => {
  try {
    const doc = await loadPermitForAccess(req, res);
    if (!doc) return;
    if (doc.status !== 'approved') {
      return res.status(400).json({ error: 'VALIDATION', message: 'Certificate is only available for approved permits' });
    }
    const pdf = await generateCertificatePDF(doc);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${doc.permitId}-certificate.pdf"`);
    res.setHeader('Content-Length', pdf.length);
    res.end(pdf);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/receipt.pdf', requireAuth, async (req, res, next) => {
  try {
    const doc = await loadPermitForAccess(req, res);
    if (!doc) return;
    if (!['approved', 'inspection_scheduled', 'doc_verification', 'submitted'].includes(doc.status)) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Receipt unavailable for this status' });
    }
    const pdf = await generateReceiptPDF(doc);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${doc.permitId || 'permit'}-receipt.pdf"`);
    res.setHeader('Content-Length', pdf.length);
    res.end(pdf);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Permit.findById(req.params.id)
      .populate('applicant', 'name email profilePhoto phone')
      .populate('reviewedBy', 'name email')
      .populate('inspector', 'name email');
    if (!doc) return res.status(404).json({ error: 'NOT_FOUND' });

    if (
      req.user.role === 'resident' &&
      String(doc.applicant._id) !== String(req.user._id)
    ) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }
    res.json({ permit: doc });
  } catch (err) {
    next(err);
  }
});

export default router;
