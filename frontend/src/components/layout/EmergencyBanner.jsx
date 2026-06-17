import { useEffect, useState, useCallback } from 'react';
import { fetchAnnouncements, markAnnouncementRead } from '../../lib/announcementsApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button } from '../ui/Button.jsx';

const POLL_INTERVAL_MS = 30_000;
const DISMISSED_KEY = 'cc.emergencyDismissed';

function dismissedSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY) || '[]'));
  } catch {
    return new Set();
  }
}
function saveDismissed(set) {
  localStorage.setItem(DISMISSED_KEY, JSON.stringify([...set]));
}

export function EmergencyBanner() {
  const { user } = useAuth();
  const [active, setActive] = useState(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const { items } = await fetchAnnouncements({ priority: 'emergency' });
      const dismissed = dismissedSet();
      const pending = items.find((a) => !a.readByMe && !a.isArchived && !dismissed.has(a._id));
      setActive(pending || null);
    } catch {
      /* ignore */
    }
  }, [user]);

  useEffect(() => {
    if (!user) return undefined;
    load();
    const id = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [user, load]);

  async function dismiss() {
    if (!active) return;
    const ds = dismissedSet();
    ds.add(active._id);
    saveDismissed(ds);
    setActive(null);
    try {
      await markAnnouncementRead(active._id);
    } catch {
      /* ignore */
    }
  }

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-error/80 backdrop-blur-md animate-pulse-slow"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="emergency-title"
    >
      <div className="max-w-2xl w-full bg-white dark:bg-inverse-surface rounded-5xl shadow-glass-lg p-8 relative border-4 border-error">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-error text-on-error flex items-center justify-center shadow-lg shadow-error/30">
            <Icon name="priority_high" />
          </div>
          <span className="text-label-bold uppercase tracking-widest text-error">Emergency Broadcast</span>
        </div>
        <h2 id="emergency-title" className="text-display-lg font-display text-error mb-3" style={{ fontSize: '36px' }}>
          {active.title}
        </h2>
        <p className="text-body-md text-on-surface dark:text-inverse-on-surface whitespace-pre-wrap leading-relaxed">
          {active.body}
        </p>
        <p className="text-body-sm text-on-surface-variant mt-4">
          Posted {new Date(active.publishedAt).toLocaleString()}
        </p>
        <div className="flex justify-end mt-6">
          <Button variant="danger" onClick={dismiss}>
            <Icon name="check" /> I understand, dismiss
          </Button>
        </div>
      </div>
    </div>
  );
}
