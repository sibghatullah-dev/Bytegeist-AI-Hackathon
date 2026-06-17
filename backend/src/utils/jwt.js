import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const ACCESS_SECRET = process.env.JWT_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES || '15m';
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES || '7d';

export function signAccessToken(user) {
  if (!ACCESS_SECRET) throw new Error('JWT_SECRET not set');
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      dept: user.department ? user.department.toString() : null,
    },
    ACCESS_SECRET,
    { expiresIn: ACCESS_EXPIRES, jwtid: crypto.randomBytes(8).toString('hex') }
  );
}

export function signRefreshToken(user) {
  if (!REFRESH_SECRET) throw new Error('JWT_REFRESH_SECRET not set');
  return jwt.sign(
    { sub: user._id.toString(), type: 'refresh' },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES, jwtid: crypto.randomBytes(16).toString('hex') }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

export function hashRefreshToken(token) {
  return crypto.createHmac('sha256', REFRESH_SECRET).update(token).digest('hex');
}

export function refreshTokensMatch(token, storedHash) {
  if (!storedHash) return false;
  const computed = hashRefreshToken(token);
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
