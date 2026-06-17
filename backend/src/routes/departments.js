import { Router } from 'express';
import { Department } from '../models/index.js';
import { CATEGORIES_BY_DEPT } from '../data/categories.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const query = { isActive: true };
    if (req.query.all === 'true' && req.user.role === 'super_admin') {
      delete query.isActive;
    }
    const departments = await Department.find(query).sort({ code: 1 }).lean();
    const payload = departments.map((d) => ({
      id: d._id,
      name: d.name,
      code: d.code,
      description: d.description,
      slaHoursByPriority: d.slaHoursByPriority,
      categories: CATEGORIES_BY_DEPT[d.code] || [],
    }));
    res.json({ departments: payload });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const { name, code, description, slaHoursByPriority } = req.body || {};
    const department = new Department({
      name: name?.trim(),
      code: code?.trim().toUpperCase(),
      description: description?.trim(),
      slaHoursByPriority,
    });
    await department.save();
    res.status(201).json({ message: 'Department created.', department: {
      id: department._id,
      name: department.name,
      code: department.code,
      description: department.description,
      slaHoursByPriority: department.slaHoursByPriority,
      isActive: department.isActive
    } });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'CONFLICT', message: 'Department with this name or code already exists.' });
    }
    next(err);
  }
});

router.patch('/:id', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const { name, description, isActive, slaHoursByPriority } = req.body || {};
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Department not found.' });
    }
    
    if (name !== undefined) department.name = name.trim();
    if (description !== undefined) department.description = description.trim();
    if (isActive !== undefined) department.isActive = isActive;
    if (slaHoursByPriority) {
      department.slaHoursByPriority = { ...department.slaHoursByPriority, ...slaHoursByPriority };
    }
    
    await department.save();
    res.json({ message: 'Department updated.', department: {
      id: department._id,
      name: department.name,
      code: department.code,
      description: department.description,
      slaHoursByPriority: department.slaHoursByPriority,
      isActive: department.isActive
    } });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'CONFLICT', message: 'Department name already exists.' });
    }
    next(err);
  }
});

export default router;
