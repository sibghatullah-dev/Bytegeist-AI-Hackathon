import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { fetchAnnouncements, markAnnouncementRead } from '../../lib/announcementsApi.js';
import { Card } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Input } from '../../components/ui/Input.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx';
import { SkeletonCard } from '../../components/ui/Skeleton.jsx';

const PRIORITY_FILTERS = [
  { value: '', label: 'All' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'emergency', label: 'Emergency', activeClass: 'bg-error text-on-error border-transparent shadow-lg shadow-error/30' },
];

const PRIORITY_TONE = { normal: 'neutral', high: 'tertiary', emergency: 'error' };

function relativeTime(date) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

export default function AnnouncementList() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [priority, setPriority] = useState('');
  const [archived, setArchived] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    fetchAnnouncements({ q, priority: priority || undefined, archived })
      .then((r) => { if (!cancelled) setItems(r.items); })
      .catch(() => { if (!cancelled) setItems([]); });
    return () => { cancelled = true; };
  }, [q, priority, archived]);

  async function handleMarkRead(id) {
    try {
      await markAnnouncementRead(id);
      setItems((prev) => prev.map((a) => (a._id === id ? { ...a, readByMe: true } : a)));
    } catch { /* ignore */ }
  }

  const canPublish = ['dept_admin', 'super_admin'].includes(user?.role);

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">
            City Announcements
          </span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">
            {archived ? 'Archive' : 'Announcements'}
          </h2>
        </div>
        {canPublish && (
          <Button as={Link} to="/admin/announcements" variant="vibrant">
            <Icon name="campaign" /> Manage
          </Button>
        )}
      </div>

      <Card padded={false} className="p-6 flex flex-col gap-4">
        <Input
          type="search"
          placeholder="Search announcements by title or body..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          leadingIcon={<Icon name="search" className="text-outline" />}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl name="Priority" value={priority} onChange={setPriority} options={PRIORITY_FILTERS} />
          <label className="flex items-center gap-2 text-body-sm cursor-pointer select-none">
            <input
              type="checkbox"
              className="w-4 h-4 rounded accent-primary"
              checked={archived}
              onChange={(e) => setArchived(e.target.checked)}
            />
            <Icon name="inventory_2" size={16} /> Show archive
          </label>
        </div>
      </Card>

      {!items && (
        <div className="flex flex-col gap-gutter">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {items && items.length === 0 && (
        <Card>
          <div className="text-center py-8">
            <Icon name={archived ? 'inventory_2' : 'campaign'} size={48} className="text-outline mb-2" />
            <h3 className="text-headline-md font-display">{archived ? 'No archived announcements' : 'No active announcements'}</h3>
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-1">
              Check back later for city news and updates.
            </p>
          </div>
        </Card>
      )}

      {items && items.length > 0 && (
        <div className="flex flex-col gap-gutter">
          {items.map((a) => {
            const tone = PRIORITY_TONE[a.priority] || 'neutral';
            const isEmergency = a.priority === 'emergency';
            return (
              <article
                key={a._id}
                className={`liquid-glass rounded-4xl p-6 ${
                  isEmergency ? 'border-error/40 shadow-error/10' : ''
                } ${!a.readByMe ? 'ring-2 ring-primary/30' : ''}`}
              >
                <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Pill tone={tone} icon={<Icon name={isEmergency ? 'priority_high' : 'campaign'} size={14} />}>
                      {a.priority.toUpperCase()}
                    </Pill>
                    {a.department?.code && (
                      <Pill tone="neutral" icon={<Icon name="apartment" size={14} />}>{a.department.code}</Pill>
                    )}
                    {!a.readByMe && <Pill tone="primary">NEW</Pill>}
                    {a.isArchived && <Pill tone="neutral" icon={<Icon name="inventory_2" size={14} />}>ARCHIVED</Pill>}
                  </div>
                  <span className="text-body-sm text-on-surface-variant dark:text-outline-variant flex items-center gap-1">
                    <Icon name="schedule" size={14} /> {relativeTime(a.publishedAt)}
                  </span>
                </div>
                <h3 className="text-headline-lg font-display mb-2">{a.title}</h3>
                <p className="text-body-md text-on-surface-variant dark:text-outline-variant whitespace-pre-wrap leading-relaxed">{a.body}</p>
                <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
                  <div className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                    Posted by {a.publishedBy?.name || 'Admin'} {a.expiresAt && `· expires ${new Date(a.expiresAt).toLocaleDateString()}`}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-body-sm text-outline">{a.readByCount} read</span>
                    {!a.readByMe && (
                      <Button variant="ghost" onClick={() => handleMarkRead(a._id)}>
                        <Icon name="visibility" /> Mark read
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
