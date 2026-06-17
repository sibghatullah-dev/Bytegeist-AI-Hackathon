import { useEffect, useState, useCallback } from 'react';
import { fetchNotifications, markNotificationRead, markAllNotificationsRead } from '../lib/notificationsApi.js';
import { useAuth } from '../context/AuthContext.jsx';

const POLL_INTERVAL_MS = 30_000;

export function useNotifications() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchNotifications({ limit: 20 });
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      /* silent fail; this is a poll */
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setItems([]);
      setUnreadCount(0);
      return undefined;
    }
    load();
    const id = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [user, load]);

  const markRead = useCallback(async (id) => {
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await markNotificationRead(id);
    } catch {
      load();
    }
  }, [load]);

  const markAllRead = useCallback(async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await markAllNotificationsRead();
    } catch {
      load();
    }
  }, [load]);

  return { items, unreadCount, loading, refresh: load, markRead, markAllRead };
}
