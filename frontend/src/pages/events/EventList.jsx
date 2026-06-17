import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  fetchEvents,
  registerForEvent,
  unregisterFromEvent,
} from '../../lib/eventsApi.js';
import { Card } from '../../components/ui/Card.jsx';
import { Pill } from '../../components/ui/Pill.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Icon } from '../../components/ui/Icon.jsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx';
import { SkeletonCard } from '../../components/ui/Skeleton.jsx';

const CATEGORY_FILTERS = [
  { value: '', label: 'All' },
  { value: 'health', label: 'Health' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'culture', label: 'Culture' },
  { value: 'emergency', label: 'Emergency', activeClass: 'bg-error text-on-error border-transparent shadow-lg shadow-error/30' },
];

const CATEGORY_TONE = {
  health: 'success',
  infrastructure: 'primary',
  culture: 'secondary',
  emergency: 'error',
};

const CATEGORY_ICON = {
  health: 'health_and_safety',
  infrastructure: 'construction',
  culture: 'theater_comedy',
  emergency: 'priority_high',
};

function formatRange(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const dateStr = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const tStart = s.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const tEnd = e.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${dateStr} · ${tStart} – ${tEnd}`;
}

export default function EventList() {
  const { user } = useAuth();
  const [items, setItems] = useState(null);
  const [category, setCategory] = useState('');
  const [acting, setActing] = useState(null);
  const canManage = ['dept_admin', 'super_admin'].includes(user?.role);

  async function load() {
    setItems(null);
    try {
      const r = await fetchEvents({ category: category || undefined });
      setItems(r.items);
    } catch {
      setItems([]);
    }
  }

  useEffect(() => { load(); }, [category]);

  async function handleRegister(id, currently) {
    setActing(id);
    try {
      if (currently) await unregisterFromEvent(id);
      else await registerForEvent(id);
      await load();
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed');
    } finally {
      setActing(null);
    }
  }

  return (
    <div className="space-y-section-gap">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <span className="text-label-bold text-primary tracking-widest uppercase opacity-80">City Events</span>
          <h2 className="text-headline-xl font-display text-on-surface dark:text-inverse-on-surface mt-1">Events</h2>
        </div>
        {canManage && (
          <Button as="a" href="/admin/events" variant="vibrant">
            <Icon name="add_circle" /> New Event
          </Button>
        )}
      </div>

      <Card padded={false} className="p-6">
        <SegmentedControl name="Category" value={category} onChange={setCategory} options={CATEGORY_FILTERS} />
      </Card>

      {!items && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {items && items.length === 0 && (
        <Card>
          <div className="text-center py-8">
            <Icon name="event_available" size={48} className="text-outline mb-2" />
            <h3 className="text-headline-md font-display">No upcoming events</h3>
            <p className="text-body-md text-on-surface-variant dark:text-outline-variant mt-1">Check back later.</p>
          </div>
        </Card>
      )}

      {items && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          {items.map((ev) => {
            const tone = CATEGORY_TONE[ev.category] || 'neutral';
            const icon = CATEGORY_ICON[ev.category] || 'event';
            const full = ev.capacity > 0 && (ev.spotsLeft === 0);
            return (
              <Card key={ev._id}>
                <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                  <Pill tone={tone} icon={<Icon name={icon} size={14} />}>{ev.category.toUpperCase()}</Pill>
                  {ev.capacity > 0 && (
                    <Pill tone={full ? 'error' : 'neutral'} icon={<Icon name="groups" size={14} />}>
                      {ev.registeredCount}/{ev.capacity}
                    </Pill>
                  )}
                </div>
                <h3 className="text-headline-md font-display mt-2">{ev.title}</h3>
                <p className="text-body-sm text-on-surface-variant dark:text-outline-variant flex items-center gap-1 mt-1">
                  <Icon name="schedule" size={14} /> {formatRange(ev.startsAt, ev.endsAt)}
                </p>
                {ev.location && (
                  <p className="text-body-sm text-on-surface-variant dark:text-outline-variant flex items-center gap-1 mt-1">
                    <Icon name="location_on" size={14} /> {ev.location}
                  </p>
                )}
                <p className="text-body-md text-on-surface dark:text-inverse-on-surface mt-3 line-clamp-3">{ev.description}</p>
                <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
                  <span className="text-body-sm text-outline">
                    {ev.spotsLeft != null ? (full ? 'At capacity' : `${ev.spotsLeft} spots left`) : 'Open seating'}
                  </span>
                  {ev.registeredByMe ? (
                    <Button variant="ghost" loading={acting === ev._id} onClick={() => handleRegister(ev._id, true)}>
                      <Icon name="event_busy" /> Unregister
                    </Button>
                  ) : (
                    <Button variant="vibrant" disabled={full} loading={acting === ev._id} onClick={() => handleRegister(ev._id, false)}>
                      <Icon name="event_available" /> {full ? 'Full' : 'Register'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
