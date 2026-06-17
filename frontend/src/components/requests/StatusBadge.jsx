import { Pill } from '../ui/Pill.jsx';
import { Icon } from '../ui/Icon.jsx';

const STATUS_META = {
  submitted: { tone: 'neutral', icon: 'inbox', label: 'Submitted' },
  under_review: { tone: 'primary', icon: 'search', label: 'Under Review' },
  assigned: { tone: 'primary', icon: 'assignment_ind', label: 'Assigned' },
  in_progress: { tone: 'secondary', icon: 'sync', label: 'In Progress' },
  resolved: { tone: 'success', icon: 'check_circle', label: 'Resolved' },
  closed: { tone: 'neutral', icon: 'lock', label: 'Closed' },
};

export function StatusBadge({ status, className = '' }) {
  const meta = STATUS_META[status] || STATUS_META.submitted;
  return (
    <Pill tone={meta.tone} icon={<Icon name={meta.icon} size={14} />} className={className}>
      {meta.label}
    </Pill>
  );
}

export { STATUS_META };
