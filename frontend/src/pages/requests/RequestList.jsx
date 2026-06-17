import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchRequests } from '../../lib/requestsApi.js';
import { RequestCard } from '../../components/requests/RequestCard.jsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx';
import { SkeletonCard } from '../../components/ui/Skeleton.jsx';
import { Card } from '../../components/ui/Card.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'under_review', label: 'Review' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'in_progress', label: 'Active' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export default function RequestList() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    fetchRequests({ status: status || undefined, q: q || undefined })
      .then((res) => {
        if (!cancelled) {
          setItems(res.items);
          setTotal(res.total);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load');
      });
    return () => {
      cancelled = true;
    };
  }, [status, q]);

  const isResident = user?.role === 'resident';
  const title = isResident ? 'My Requests' : 'Department Requests';

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            Civic Request Management
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            {title}
          </h2>
          {items && (
            <p className="text-body-sm text-on-surface-variant dark:text-outline-variant mt-1">
              {total} {total === 1 ? 'request' : 'requests'}
            </p>
          )}
        </div>
        {isResident && (
          <Button as={Link} to="/requests/new" variant="vibrant">
            <Icon name="add_circle" /> New Request
          </Button>
        )}
      </div>

      <Card padded={false} className="p-6 flex flex-col gap-4">
        <Input
          type="search"
          placeholder="Search by ticket title or description..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          leadingIcon={<Icon name="search" className="text-outline" />}
        />
        <SegmentedControl
          name="Status filter"
          value={status}
          onChange={setStatus}
          options={STATUS_FILTERS}
        />
      </Card>

      {error && (
        <Card>
          <p className="text-body-md text-error">{error}</p>
        </Card>
      )}

      {!items && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {items && items.length === 0 && (
        <Card>
          <div className="text-center py-8">
            <Icon name="inbox" size={48} className="text-outline mb-2" />
            <h3 className="text-headline-md font-display">No requests yet</h3>
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-1">
              {isResident
                ? 'When you submit a civic request, it will appear here.'
                : 'No requests match your filters.'}
            </p>
            {isResident && (
              <Button as={Link} to="/requests/new" variant="vibrant" className="mt-4">
                Submit your first request
              </Button>
            )}
          </div>
        </Card>
      )}

      {items && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          {items.map((r) => (
            <RequestCard key={r._id} request={r} />
          ))}
        </div>
      )}
    </div>
  );
}
