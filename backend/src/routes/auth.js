import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { User, AuditLog } from '../models/index.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken, hashRefreshToken, refreshTokensMatch } from '../utils/jwt.js';
import { generateOtp, hashOtp, compareOtp, otpExpiry } from '../utils/otp.js';
import { sendOtpEmail } from '../services/email.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadProfilePhoto } from '../middleware/upload.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'RATE_LIMITED', message: 'Too many requests, try again later.' },
});

const otpLimiter = rateLimit({
  windowMs: 5 * 60_000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'RATE_LIMITED', message: 'Too many OTP requests, slow down.' },
});

function isStrongEmail(s) {
  return typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function isStrongPassword(s) {
  return typeof s === 'string' && s.length >= 8 && /[A-Za-z]/.test(s) && /\d/.test(s);
}

async function audit(action, actor, target = {}, meta = {}, req = null) {
  try {
    await AuditLog.create({
      actor: actor ? actor._id : null,
      action,
      target,
      meta,
      ip: req?.ip || '',
      userAgent: req?.headers?.['user-agent'] || '',
    });
  } catch (err) {
    console.warn('[audit] failed:', err.message);
  }
}

async function issueOtp(user) {
  const code = generateOtp();
  user.otpCode = await hashOtp(code);
  user.otpExpiresAt = otpExpiry(10);
  await user.save();
  // Fire-and-forget: don't make the API call wait for SMTP (Gmail can take 5-15s)
  // Dev mode still returns devOtp on the response so the flow works without email
  sendOtpEmail(user.email, code).catch((err) =>
    console.warn('[email] OTP send failed for', user.email, ':', err.message)
  );
  return code;
}

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Name is required' });
    }
    if (!isStrongEmail(email)) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Valid email is required' });
    }
    if (!isStrongPassword(password)) {
      return res.status(400).json({
        error: 'VALIDATION',
        message: 'Password must be 8+ chars with letters and numbers',
      });
    }

    const normEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normEmail });
    if (existing) {
      return res.status(409).json({ error: 'CONFLICT', message: 'Email already registered' });
    }

    const user = new User({ name: name.trim(), email: normEmail, phone: phone || '', role: 'resident' });
    await user.setPassword(password);
    await user.save();

    const code = await issueOtp(user);
    await audit('auth.register', user, { kind: 'User', id: user._id }, {}, req);

    res.status(201).json({
      message: 'Registered. Check your email for the verification code.',
      userId: user._id,
      email: user.email,
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: code } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-otp', otpLimiter, async (req, res, next) => {
  try {
    const { email, code } = req.body || {};
    if (!isStrongEmail(email) || !code) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Email and code required' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+otpCode +otpExpiresAt +passwordHash');
    if (!user) return res.status(404).json({ error: 'NOT_FOUND', message: 'User not found' });
    if (!user.otpCode || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      return res.status(400).json({ error: 'OTP_EXPIRED', message: 'OTP expired, request a new one' });
    }
    const ok = await compareOtp(String(code), user.otpCode);
    if (!ok) return res.status(401).json({ error: 'OTP_INVALID', message: 'Incorrect code' });

    user.isVerified = true;
    user.otpCode = null;
    user.otpExpiresAt = null;
    await user.save();
    await audit('auth.verify_otp', user, { kind: 'User', id: user._id }, {}, req);

    res.json({ message: 'Email verified.' });
  } catch (err) {
    next(err);
  }
});

router.post('/resend-otp', otpLimiter, async (req, res, next) => {
  try {
    const { email } = req.body || {};
    if (!isStrongEmail(email)) return res.status(400).json({ error: 'VALIDATION' });
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(404).json({ error: 'NOT_FOUND' });
    const code = await issueOtp(user);
    res.json({
      message: 'OTP resent.',
      ...(process.env.NODE_ENV !== 'production' ? { devOtp: code } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isStrongEmail(email) || !password) {
      return res.status(400).json({ error: 'VALIDATION', message: 'Email and password required' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'AUTH_FAILED', message: 'Invalid credentials' });
    }
    const ok = await user.checkPassword(password);
    if (!ok) {
      await audit('auth.login_failed', null, { kind: 'User', id: user._id }, { email }, req);
      return res.status(401).json({ error: 'AUTH_FAILED', message: 'Invalid credentials' });
    }

    if (user.twoFactorEnabled) {
      const code = await issueOtp(user);
      await audit('auth.2fa_challenge', user, { kind: 'User', id: user._id }, {}, req);
      return res.json({
        twoFactorRequired: true,
        message: 'Code sent to your email. Submit it to /auth/2fa/verify.',
        userId: user._id,
        ...(process.env.NODE_ENV !== 'production' ? { devOtp: code } : {}),
      });
    }

    return await issueSession(user, req, res, 'auth.login');
  } catch (err) {
    next(err);
  }
});

router.post('/2fa/verify', otpLimiter, async (req, res, next) => {
  try {
    const { userId, code } = req.body || {};
    if (!userId || !code) return res.status(400).json({ error: 'VALIDATION' });
    const user = await User.findById(userId).select('+otpCode +otpExpiresAt');
    if (!user) return res.status(404).json({ error: 'NOT_FOUND' });
    if (!user.otpCode || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      return res.status(400).json({ error: 'OTP_EXPIRED' });
    }
    const ok = await compareOtp(String(code), user.otpCode);
    if (!ok) return res.status(401).json({ error: 'OTP_INVALID' });

    user.otpCode = null;
    user.otpExpiresAt = null;
    await user.save();

    return await issueSession(user, req, res, 'auth.2fa_success');
  } catch (err) {
    next(err);
  }
});

async function issueSession(user, req, res, auditAction) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashRefreshToken(refreshToken);
  user.lastLoginAt = new Date();
  await user.save();
  await audit(auditAction, user, { kind: 'User', id: user._id }, {}, req);
  res.json({
    accessToken,
    refreshToken,
    user: user.toSafeJSON(),
  });
}

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) return res.status(400).json({ error: 'VALIDATION' });
    let payload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      return res.status(401).json({ error: 'AUTH_FAILED', message: 'Invalid refresh token' });
    }
    const user = await User.findById(payload.sub).select('+refreshTokenHash');
    if (!user || !user.isActive || !user.refreshTokenHash) {
      return res.status(401).json({ error: 'AUTH_FAILED' });
    }
    if (!refreshTokensMatch(refreshToken, user.refreshTokenHash)) {
      user.refreshTokenHash = null;
      await user.save();
      return res.status(401).json({ error: 'AUTH_FAILED', message: 'Refresh token reuse detected' });
    }
    const newAccess = signAccessToken(user);
    const newRefresh = signRefreshToken(user);
    user.refreshTokenHash = hashRefreshToken(newRefresh);
    await user.save();
    res.json({ accessToken: newAccess, refreshToken: newRefresh });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    req.user.refreshTokenHash = null;
    await req.user.save();
    await audit('auth.logout', req.user, { kind: 'User', id: req.user._id }, {}, req);
    res.json({ message: 'Logged out.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const { name, phone } = req.body || {};
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        return res.status(400).json({ error: 'VALIDATION', message: 'Name must be at least 2 characters' });
      }
      req.user.name = name.trim();
    }
    if (phone !== undefined) {
      if (typeof phone !== 'string') {
        return res.status(400).json({ error: 'VALIDATION', message: 'Phone must be a string' });
      }
      req.user.phone = phone.trim();
    }
    await req.user.save();
    await audit('auth.profile_update', req.user, { kind: 'User', id: req.user._id }, { name, phone }, req);
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.post('/me/photo', requireAuth, uploadProfilePhoto.single('photo'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'VALIDATION', message: 'No file' });
    const relPath = `/uploads/profile-photos/${req.file.filename}`;
    req.user.profilePhoto = relPath;
    await req.user.save();
    res.json({ message: 'Photo uploaded.', profilePhoto: relPath });
  } catch (err) {
    next(err);
  }
});

export default router;
