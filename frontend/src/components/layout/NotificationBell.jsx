import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../hooks/useNotifications.js';
import { Icon } from '../ui/Icon.jsx';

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

const TYPE_ICON = {
  status_change: 'sync',
  sla_breach: 'error',
  sla_warning: 'warning',
  escalation: 'priority_high',
  comment: 'comment',
  announcement: 'campaign',
  event: 'event',
  permit_update: 'description',
};

const TYPE_TONE = {
  sla_breach: 'text-error',
  sla_warning: 'text-amber-600 dark:text-amber-300',
  escalation: 'text-error',
};

export function NotificationBell() {
  const navigate = useNavigate();
  const { items, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handler(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const display = unreadCount > 99 ? '99+' : unreadCount;

  async function handleClick(n) {
    if (!n.isRead) await markRead(n._id);
    if (n.link) {
      setOpen(false);
      navigate(n.link);
    }
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        className="relative p-2.5 bg-white/40 dark:bg-white/10 hover:bg-white/60 dark:hover:bg-white/20 rounded-xl transition-all text-on-surface-variant dark:text-inverse-on-surface border border-white/60 dark:border-white/15"
      >
        <Icon name="notifications" fill={open} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-inverse-surface">
            {display}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-[70vh] overflow-y-auto liquid-glass rounded-3xl shadow-glass-lg z-50 border border-white/60 dark:border-white/10">
          <div className="flex items-center justify-between p-4 border-b border-white/40 dark:border-white/10 sticky top-0 backdrop-blur-md">
            <h3 className="text-headline-md font-display">Notifications</h3>
            {items.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-body-sm text-primary font-semibold hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          {items.length === 0 ? (
            <div className="p-8 text-center">
              <Icon name="notifications_off" size={32} className="text-outline mb-2" />
              <p className="text-body-sm text-on-surface-variant dark:text-outline-variant">
                You are all caught up.
              </p>
            </div>
          ) : (
            <ul>
              {items.map((n) => (
                <li key={n._id}>
                  <button
                    type="button"
                    onClick={() => handleClick(n)}
                    className={`w-full text-left p-4 flex gap-3 border-b border-white/40 dark:border-white/10 hover:bg-white/40 dark:hover:bg-white/5 transition-all ${
                      !n.isRead ? 'bg-primary/5' : ''
                    }`}
                  >
                    <Icon
                      name={TYPE_ICON[n.type] || 'notifications'}
                      className={`shrink-0 mt-0.5 ${TYPE_TONE[n.type] || 'text-primary'}`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`text-body-sm font-semibold ${!n.isRead ? '' : 'opacity-80'}`}>
                        {n.title}
                      </p>
                      {n.message && (
                        <p className="text-body-sm text-on-surface-variant dark:text-outline-variant line-clamp-2 mt-0.5">
                          {n.message}
                        </p>
                      )}
                      <p className="text-[11px] text-outline mt-1">{relativeTime(n.createdAt)}</p>
                    </div>
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" aria-label="unread" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
