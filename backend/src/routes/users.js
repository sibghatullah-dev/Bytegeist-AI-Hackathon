import { Router } from 'express';
import { User } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const users = await User.find({}).populate('department', 'name code').sort({ createdAt: -1 });
    res.json({ users: users.map((u) => u.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requireAuth, requireRole('super_admin'), async (req, res, next) => {
  try {
    const { isActive, role, department } = req.body || {};
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'NOT_FOUND', message: 'User not found.' });
    }

    if (isActive !== undefined) user.isActive = isActive;
    if (role !== undefined) user.role = role;
    if (department !== undefined) user.department = department;

    await user.save();
    
    const populated = await User.findById(user._id).populate('department', 'name code');
    res.json({ message: 'User updated.', user: populated.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

export default router;
