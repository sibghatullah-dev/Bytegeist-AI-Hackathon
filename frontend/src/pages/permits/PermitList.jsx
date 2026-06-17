import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchPermits } from '../../lib/permitsApi.js';
import { Card, CardHeader } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { SkeletonCard } from '../../components/ui/Skeleton.jsx';

const TYPE_LABEL = {
  construction: 'Construction',
  event: 'Event',
  business_license: 'Business License',
};

const STATUS_TONE = {
  submitted: 'neutral',
  doc_verification: 'primary',
  inspection_scheduled: 'secondary',
  approved: 'success',
  rejected: 'error',
};

function relativeTime(date) {
  if (!date) return '';
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

export default function PermitList() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchPermits()
      .then((r) => { if (!cancelled) setItems(r.items); })
      .catch((err) => { if (!cancelled) setError(err.response?.data?.message || 'Failed to load'); });
    return () => { cancelled = true; };
  }, []);

  const isResident = user?.role === 'resident';

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            Permit & Application Portal
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            {isResident ? 'My Permits' : 'All Permits'}
          </h2>
        </div>
        {isResident && (
          <Button as={Link} to="/permits/new" variant="vibrant">
            <Icon name="add_circle" /> Apply for permit
          </Button>
        )}
      </div>

      {error && <Card><p className="text-body-md text-error">{error}</p></Card>}

      {!items && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {items && items.length === 0 && (
        <Card>
          <div className="text-center py-8">
            <Icon name="description" size={48} className="text-outline mb-2" />
            <h3 className="text-headline-md font-display">No applications yet</h3>
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-1">
              {isResident ? 'Apply for a permit to get started.' : 'No applications match your filters.'}
            </p>
            {isResident && (
              <Button as={Link} to="/permits/new" variant="vibrant" className="mt-4">
                Start application
              </Button>
            )}
          </div>
        </Card>
      )}

      {items && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          {items.map((p) => (
            <Link
              key={p._id}
              to={`/permits/${p._id}`}
              className="liquid-glass rounded-4xl p-6 block hover:shadow-glass-lg hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">{p.permitId}</span>
                <Pill tone={STATUS_TONE[p.status] || 'neutral'}>{p.status.replace('_', ' ').toUpperCase()}</Pill>
              </div>
              <h3 className="text-headline-md font-display line-clamp-2 mb-2">
                {p.formData?.eventName || p.formData?.businessName || p.formData?.projectAddress || TYPE_LABEL[p.type]}
              </h3>
              <div className="flex flex-wrap gap-2 items-center mt-4">
                <Pill tone="primary" icon={<Icon name="description" size={14} />}>{TYPE_LABEL[p.type]}</Pill>
                <Pill tone="neutral" icon={<Icon name="payments" size={14} />}>PKR {p.fee?.toLocaleString() || 0}</Pill>
                <span className="ml-auto text-body-sm text-on-surface-variant dark:text-outline-variant flex items-center gap-1">
                  <Icon name="schedule" size={14} /> {relativeTime(p.createdAt)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
