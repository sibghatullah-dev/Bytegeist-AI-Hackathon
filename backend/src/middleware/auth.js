import { verifyAccessToken } from '../utils/jwt.js';
import { User } from '../models/index.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Missing bearer token' });

    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'User not found or disabled' });
    }
    req.user = user;
    req.tokenPayload = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'UNAUTHENTICATED', message: 'Invalid or expired token' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'UNAUTHENTICATED' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'FORBIDDEN', message: `Requires role: ${roles.join(', ')}` });
    }
    next();
  };
}

export function requireSameDepartmentOr(...elevatedRoles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'UNAUTHENTICATED' });
    if (elevatedRoles.includes(req.user.role)) return next();
    const targetDept = req.targetDepartmentId || req.body?.department || req.params?.departmentId;
    if (!targetDept) return next();
    if (String(req.user.department) !== String(targetDept)) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Different department' });
    }
    next();
  };
}
