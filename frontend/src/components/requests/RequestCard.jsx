import { Link } from 'react-router-dom';
import { Pill } from '../ui/Pill.jsx';
import { Icon } from '../ui/Icon.jsx';
import { StatusBadge } from './StatusBadge.jsx';
import { SlaTimer } from './SlaTimer.jsx';

const PRIORITY_TONE = {
  low: 'neutral',
  medium: 'primary',
  high: 'tertiary',
  emergency: 'error',
};

function relativeTime(date) {
  if (!date) return '';
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

export function RequestCard({ request }) {
  return (
    <Link
      to={`/requests/${request._id}`}
      className="liquid-glass rounded-4xl p-6 block hover:shadow-glass-lg hover:-translate-y-0.5 transition-all"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
          {request.ticketId}
        </span>
        <StatusBadge status={request.status} />
      </div>
      <h3 className="text-headline-md font-display text-on-surface dark:text-inverse-on-surface line-clamp-2 mb-2">
        {request.title}
      </h3>
      <p className="text-body-sm text-on-surface-variant dark:text-outline-variant line-clamp-2 mb-4">
        {request.description}
      </p>
      <div className="flex flex-wrap gap-2 items-center">
        <Pill tone={PRIORITY_TONE[request.priority] || 'neutral'} icon={<Icon name="priority_high" size={14} />}>
          {request.priority.toUpperCase()}
        </Pill>
        <Pill tone="neutral">{request.category}</Pill>
        {request.department?.code && (
          <Pill tone="neutral" icon={<Icon name="apartment" size={14} />}>
            {request.department.code}
          </Pill>
        )}
        <SlaTimer
          deadline={request.slaDeadline}
          createdAt={request.createdAt}
          status={request.status}
        />
        <span className="ml-auto text-body-sm text-on-surface-variant dark:text-outline-variant flex items-center gap-1">
          <Icon name="schedule" size={14} />
          {relativeTime(request.createdAt)}
        </span>
      </div>
    </Link>
  );
}
