import { Router } from 'express';
import mongoose from 'mongoose';
import { Request, Permit, Department } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const ANALYTICS_ROLES = ['dept_admin', 'super_admin'];

router.use(requireAuth, requireRole(...ANALYTICS_ROLES));

function dateRange(req) {
  const { startDate, endDate } = req.query;
  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) {
    const d = new Date(endDate);
    d.setUTCHours(23, 59, 59, 999);
    range.$lte = d;
  }
  return Object.keys(range).length ? range : null;
}

function buildBaseFilter(req, { dateField = 'createdAt' } = {}) {
  const filter = {};
  const range = dateRange(req);
  if (range) filter[dateField] = range;
  if (req.user.role === 'dept_admin') {
    filter.department = req.user.department;
  } else if (req.query.departmentId && req.query.departmentId !== 'all') {
    try {
      filter.department = new mongoose.Types.ObjectId(req.query.departmentId);
    } catch {
      /* invalid id, ignore */
    }
  }
  return filter;
}

router.get('/overview', async (req, res, next) => {
  try {
    const filter = buildBaseFilter(req);

    const [byStatusAgg, breachAgg, resolutionAgg, permitsAgg] = await Promise.all([
      Request.aggregate([
        { $match: filter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Request.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            breached: { $sum: { $cond: ['$slaBreached', 1, 0] } },
          },
        },
      ]),
      Request.aggregate([
        {
          $match: {
            ...filter,
            status: { $in: ['resolved', 'closed'] },
            resolvedAt: { $ne: null },
          },
        },
        {
          $project: {
            hours: {
              $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3_600_000],
            },
          },
        },
        { $group: { _id: null, avgHours: { $avg: '$hours' }, total: { $sum: 1 } } },
      ]),
      Permit.aggregate([
        {
          $match: {
            status: { $ne: 'draft' },
            ...(dateRange(req) ? { createdAt: dateRange(req) } : {}),
          },
        },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const statusCounts = Object.fromEntries(byStatusAgg.map((x) => [x._id, x.count]));
    const totalTickets = byStatusAgg.reduce((acc, x) => acc + x.count, 0);
    const openTickets = totalTickets - (statusCounts.resolved || 0) - (statusCounts.closed || 0);
    const breachStats = breachAgg[0] || { total: 0, breached: 0 };
    const resolution = resolutionAgg[0] || { avgHours: null, total: 0 };

    const permitCounts = Object.fromEntries(permitsAgg.map((x) => [x._id, x.count]));
    const totalPermits = permitsAgg.reduce((acc, x) => acc + x.count, 0);

    res.json({
      tickets: {
        total: totalTickets,
        open: openTickets,
        resolved: statusCounts.resolved || 0,
        closed: statusCounts.closed || 0,
        breached: breachStats.breached,
        breachRate: breachStats.total ? breachStats.breached / breachStats.total : 0,
        avgResolutionHours: resolution.avgHours,
        resolutionSampleSize: resolution.total,
      },
      permits: {
        total: totalPermits,
        submitted: permitCounts.submitted || 0,
        docVerification: permitCounts.doc_verification || 0,
        inspectionScheduled: permitCounts.inspection_scheduled || 0,
        approved: permitCounts.approved || 0,
        rejected: permitCounts.rejected || 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/tickets/by-status', async (req, res, next) => {
  try {
    const filter = buildBaseFilter(req);
    const result = await Request.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
      { $sort: { count: -1 } },
    ]);
    res.json({ items: result });
  } catch (err) {
    next(err);
  }
});

router.get('/tickets/by-priority', async (req, res, next) => {
  try {
    const filter = buildBaseFilter(req);
    const result = await Request.aggregate([
      { $match: filter },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $project: { _id: 0, priority: '$_id', count: 1 } },
    ]);
    const order = ['emergency', 'high', 'medium', 'low'];
    result.sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority));
    res.json({ items: result });
  } catch (err) {
    next(err);
  }
});

router.get('/tickets/resolution-time', async (req, res, next) => {
  try {
    const filter = buildBaseFilter(req);
    const result = await Request.aggregate([
      {
        $match: {
          ...filter,
          status: { $in: ['resolved', 'closed'] },
          resolvedAt: { $ne: null },
        },
      },
      {
        $project: {
          department: 1,
          hours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3_600_000] },
        },
      },
      { $group: { _id: '$department', avgHours: { $avg: '$hours' }, count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'departments',
          localField: '_id',
          foreignField: '_id',
          as: 'dept',
        },
      },
      { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          departmentId: '$_id',
          departmentName: '$dept.name',
          departmentCode: '$dept.code',
          avgHours: { $round: ['$avgHours', 2] },
          count: 1,
        },
      },
      { $sort: { avgHours: 1 } },
    ]);
    res.json({ items: result });
  } catch (err) {
    next(err);
  }
});

router.get('/tickets/sla-breach-rate', async (req, res, next) => {
  try {
    const filter = buildBaseFilter(req);
    const result = await Request.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$department',
          total: { $sum: 1 },
          breached: { $sum: { $cond: ['$slaBreached', 1, 0] } },
        },
      },
      {
        $lookup: {
          from: 'departments',
          localField: '_id',
          foreignField: '_id',
          as: 'dept',
        },
      },
      { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          departmentId: '$_id',
          departmentName: '$dept.name',
          departmentCode: '$dept.code',
          total: 1,
          breached: 1,
          breachRate: {
            $cond: [{ $eq: ['$total', 0] }, 0, { $divide: ['$breached', '$total'] }],
          },
        },
      },
      { $sort: { breachRate: -1 } },
    ]);
    res.json({ items: result });
  } catch (err) {
    next(err);
  }
});

router.get('/tickets/timeseries', async (req, res, next) => {
  try {
    const filter = buildBaseFilter(req);
    const granularity = req.query.granularity === 'week' ? 'week' : 'day';
    const dateFormat = granularity === 'week' ? '%Y-%U' : '%Y-%m-%d';
    const result = await Request.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
          count: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0] } },
        },
      },
      { $project: { _id: 0, period: '$_id', count: 1, resolved: 1 } },
      { $sort: { period: 1 } },
    ]);
    res.json({ items: result, granularity });
  } catch (err) {
    next(err);
  }
});

router.get('/tickets/top-issues', async (req, res, next) => {
  try {
    const filter = buildBaseFilter(req);
    const limit = Math.min(Number(req.query.limit) || 5, 20);
    const result = await Request.aggregate([
      { $match: filter },
      {
        $group: {
          _id: { category: '$category', department: '$department' },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'departments',
          localField: '_id.department',
          foreignField: '_id',
          as: 'dept',
        },
      },
      { $unwind: { path: '$dept', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          category: '$_id.category',
          departmentCode: '$dept.code',
          departmentName: '$dept.name',
          count: 1,
        },
      },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    res.json({ items: result });
  } catch (err) {
    next(err);
  }
});

router.get('/tickets/locations', async (req, res, next) => {
  try {
    const filter = {
      ...buildBaseFilter(req),
      'location.lat': { $ne: null },
      'location.lng': { $ne: null },
    };
    const result = await Request.aggregate([
      { $match: filter },
      {
        $project: {
          _id: 0,
          lat: '$location.lat',
          lng: '$location.lng',
          address: '$location.address',
          ticketId: 1,
          priority: 1,
          status: 1,
          category: 1,
        },
      },
      { $limit: 2000 },
    ]);
    res.json({ items: result });
  } catch (err) {
    next(err);
  }
});

router.get('/permits/funnel', async (req, res, next) => {
  try {
    const range = dateRange(req);
    const match = { status: { $ne: 'draft' } };
    if (range) match.createdAt = range;

    const result = await Permit.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const counts = Object.fromEntries(result.map((x) => [x._id, x.count]));
    const order = ['submitted', 'doc_verification', 'inspection_scheduled', 'approved', 'rejected'];
    const items = order.map((status) => ({ status, count: counts[status] || 0 }));
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get('/permits/by-type', async (req, res, next) => {
  try {
    const range = dateRange(req);
    const match = { status: { $ne: 'draft' } };
    if (range) match.createdAt = range;

    const result = await Permit.aggregate([
      { $match: match },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $project: { _id: 0, type: '$_id', count: 1 } },
    ]);
    res.json({ items: result });
  } catch (err) {
    next(err);
  }
});

router.get('/departments', async (req, res, next) => {
  try {
    const depts = await Department.find({ isActive: true }).select('name code').lean();
    res.json({ items: depts });
  } catch (err) {
    next(err);
  }
});

export default router;
