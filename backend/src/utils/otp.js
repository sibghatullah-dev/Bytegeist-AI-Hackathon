import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export function generateOtp() {
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  return code;
}

export async function hashOtp(code) {
  return bcrypt.hash(code, 8);
}

export async function compareOtp(code, hash) {
  if (!hash) return false;
  return bcrypt.compare(code, hash);
}

export function otpExpiry(minutes = 10) {
  return new Date(Date.now() + minutes * 60_000);
}
