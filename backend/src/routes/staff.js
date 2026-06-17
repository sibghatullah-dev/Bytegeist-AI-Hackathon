import { Router } from 'express';
import { User, Department } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/v1/staff
router.get('/', requireAuth, requireRole('dept_admin', 'super_admin'), async (req, res, next) => {
  try {
    const query = { role: { $in: ['staff', 'dept_admin'] } };
    
    // Dept Admin can only see staff in their department
    if (req.user.role === 'dept_admin') {
      if (!req.user.department) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'You are not assigned to a department.' });
      }
      query.department = req.user.department;
    }

    const staff = await User.find(query).populate('department', 'name code').sort({ createdAt: -1 });
    res.json({ staff: staff.map((u) => u.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/staff
router.post('/', requireAuth, requireRole('dept_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { name, email, password, department, role, phone } = req.body || {};
    
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Name, email, and password are required.' });
    }
    
    let targetDept = department;
    if (req.user.role === 'dept_admin') {
      targetDept = req.user.department;
    }

    if (!targetDept) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Department is required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'CONFLICT', message: 'Email already exists.' });
    }

    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      role: role || 'staff',
      department: targetDept,
      phone: phone || '',
      isVerified: true // Automatically verified when created by admin
    });
    
    await newUser.setPassword(password);
    await newUser.save();

    const populatedUser = await User.findById(newUser._id).populate('department', 'name code');

    res.status(201).json({ message: 'Staff member created successfully.', staff: populatedUser.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/staff/:id
router.patch('/:id', requireAuth, requireRole('dept_admin', 'super_admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isActive, department, role, name, phone } = req.body || {};

    const staffMember = await User.findById(id);
    if (!staffMember) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Staff member not found.' });
    }

    if (req.user.role === 'dept_admin' && String(staffMember.department) !== String(req.user.department)) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'You can only edit staff in your department.' });
    }

    if (isActive !== undefined) staffMember.isActive = isActive;
    if (name !== undefined) staffMember.name = name.trim();
    if (phone !== undefined) staffMember.phone = phone.trim();

    if (req.user.role === 'super_admin') {
      if (department !== undefined) staffMember.department = department;
      if (role !== undefined) staffMember.role = role;
    }

    await staffMember.save();
    
    const populatedUser = await User.findById(staffMember._id).populate('department', 'name code');

    res.json({ message: 'Staff member updated successfully.', staff: populatedUser.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
