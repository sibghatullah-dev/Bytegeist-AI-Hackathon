import { useCountdown, slaToneFor } from '../../hooks/useCountdown.js';
import { Icon } from '../ui/Icon.jsx';

const TONE_CLASS = {
  green: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  red: 'bg-error/15 text-error border-error/30',
};

export function SlaTimer({ deadline, createdAt, status, className = '' }) {
  const cd = useCountdown(deadline);
  const isResolved = status === 'resolved' || status === 'closed';
  if (!deadline || !cd) return null;

  const created = createdAt ? new Date(createdAt).getTime() : null;
  const totalMs = created ? new Date(deadline).getTime() - created : null;
  const tone = isResolved ? 'green' : slaToneFor(cd.diffMs, totalMs);

  const label = isResolved
    ? 'Resolved'
    : cd.breached
    ? `Breached ${cd.days >= 1 ? `${cd.days}d` : `${cd.pad(cd.hours)}:${cd.pad(cd.minutes)}`} ago`
    : cd.days >= 1
    ? `${cd.days}d ${cd.pad(cd.hours)}h left`
    : `${cd.pad(cd.hours)}:${cd.pad(cd.minutes)}:${cd.pad(cd.seconds)} left`;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-2xl text-pill-label border backdrop-blur-md ${TONE_CLASS[tone]} ${className}`}
    >
      <Icon name={isResolved ? 'check_circle' : cd.breached ? 'error' : 'schedule'} size={14} />
      {label}
    </span>
  );
}
