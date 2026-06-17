import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchRequests } from '../lib/requestsApi.js';
import { fetchPermits } from '../lib/permitsApi.js';
import { fetchUnreadAnnouncementCount } from '../lib/announcementsApi.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Pill } from '../components/ui/Pill.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Icon } from '../components/ui/Icon.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import AdminAnalyticsDashboard from './AdminAnalyticsDashboard.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  if (['dept_admin', 'super_admin'].includes(user?.role)) {
    return <AdminAnalyticsDashboard />;
  }
  return <ResidentDashboard />;
}

function ResidentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    Promise.all([
      fetchRequests({ limit: 5 }).then((r) => ({ total: r.total, recent: r.items })).catch(() => ({ total: 0, recent: [] })),
      fetchPermits({}).then((r) => ({ total: r.total, recent: r.items.slice(0, 3) })).catch(() => ({ total: 0, recent: [] })),
      fetchUnreadAnnouncementCount().catch(() => 0),
    ]).then(([requests, permits, unread]) => {
      setStats({ requests, permits, unread });
    });
  }, []);

  return (
    <div className="space-y-section-gap">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">Welcome back</span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            {user?.name?.split(' ')[0] || 'Resident'}
          </h2>
          <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-2">
            Your gateway to city services. Submit requests, apply for permits, and stay informed.
          </p>
        </div>
        <Pill tone="primary" icon={<Icon name="verified_user" size={16} />}>
          {user?.role.replace('_', ' ').toUpperCase()}
        </Pill>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
        <Card>
          <CardHeader
            icon={<Icon name="assignment" className="text-primary" size={28} />}
            title={stats ? String(stats.requests.total) : <Skeleton height={32} width={40} />}
            subtitle="Your Requests"
          />
          <Button as={Link} to="/requests/new" variant="ghost" className="!py-2 !px-3 text-pill-label mt-2">
            <Icon name="add_circle" size={16} /> Submit new
          </Button>
        </Card>
        <Card>
          <CardHeader
            icon={<Icon name="description" className="text-secondary" size={28} />}
            title={stats ? String(stats.permits.total) : <Skeleton height={32} width={40} />}
            subtitle="Permit Applications"
          />
          <Button as={Link} to="/permits/new" variant="ghost" className="!py-2 !px-3 text-pill-label mt-2">
            <Icon name="add_circle" size={16} /> Apply for permit
          </Button>
        </Card>
        <Card>
          <CardHeader
            icon={<Icon name="campaign" className="text-tertiary" size={28} />}
            title={stats ? String(stats.unread) : <Skeleton height={32} width={40} />}
            subtitle="Unread Announcements"
          />
          <Button as={Link} to="/announcements" variant="ghost" className="!py-2 !px-3 text-pill-label mt-2">
            <Icon name="visibility" size={16} /> View board
          </Button>
        </Card>
      </div>

      {stats && stats.requests.recent.length > 0 && (
        <Card>
          <CardHeader
            icon={<Icon name="history" className="text-primary" size={28} />}
            title="Recent Requests"
            action={<Button as={Link} to="/requests" variant="ghost"><Icon name="arrow_forward" /> See all</Button>}
          />
          <ul className="flex flex-col gap-3">
            {stats.requests.recent.map((r) => (
              <li key={r._id}>
                <Link to={`/requests/${r._id}`} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/60 dark:border-white/10 hover:border-primary/60 transition-all">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{r.title}</p>
                    <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">{r.ticketId}</p>
                  </div>
                  <Pill tone="neutral">{r.status.replace('_', ' ').toUpperCase()}</Pill>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
