import { useEffect, useState } from 'react';

export function useCountdown(targetDate, { tickMs = 1000 } = {}) {
  const target = targetDate ? new Date(targetDate).getTime() : null;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target) return undefined;
    const id = setInterval(() => setNow(Date.now()), tickMs);
    return () => clearInterval(id);
  }, [target, tickMs]);

  if (!target) return null;
  const diff = target - now;
  const absMs = Math.abs(diff);
  const totalSeconds = Math.floor(absMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    diffMs: diff,
    breached: diff <= 0,
    days,
    hours,
    minutes,
    seconds,
    pad: (n) => String(n).padStart(2, '0'),
  };
}

export function slaToneFor(remainingMs, totalMs) {
  if (remainingMs <= 0) return 'red';
  if (!totalMs || totalMs <= 0) return 'green';
  const fraction = remainingMs / totalMs;
  if (fraction <= 0.1) return 'red';
  if (fraction <= 0.5) return 'amber';
  return 'green';
}

export const SLA_TONE_COLORS = {
  green: { ring: '#10b981', text: '#047857', label: '#10b981' },
  amber: { ring: '#f59e0b', text: '#b45309', label: '#f59e0b' },
  red: { ring: '#ef4444', text: '#b91c1c', label: '#ef4444' },
};
