import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '../components/AuthModal';
import {
  type AppNotification,
  SAMPLE_NOTIFICATIONS,
  fetchNotificationsFromApi,
  markAllNotificationsReadOnApi,
  markNotificationReadOnApi,
} from '../data/notifications';

export function useNotifications(user: AuthUser | null) {
  const [notifications, setNotifications] = useState<AppNotification[]>(SAMPLE_NOTIFICATIONS);
  const [source, setSource] = useState<'api' | 'preview'>('preview');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void fetchNotificationsFromApi().then((result) => {
      if (!cancelled) {
        setNotifications(result.notifications);
        setSource(result.source);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const refresh = useCallback(async () => {
    if (!user) {
      setNotifications(SAMPLE_NOTIFICATIONS);
      setSource('preview');
      return;
    }
    setLoading(true);
    try {
      const result = await fetchNotificationsFromApi();
      setNotifications(result.notifications);
      setSource(result.source);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const markAsRead = useCallback(
    async (id: number) => {
      const nowIso = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) => (item.id === id && !item.readAt ? { ...item, readAt: nowIso } : item)),
      );
      if (user && source === 'api') {
        await markNotificationReadOnApi(id);
      }
    },
    [user, source],
  );

  const markAllAsRead = useCallback(async () => {
    const nowIso = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((item) => (item.readAt ? item : { ...item, readAt: nowIso })),
    );
    if (user && source === 'api') {
      await markAllNotificationsReadOnApi();
    }
  }, [user, source]);

  const effectiveSource = user ? source : 'preview';
  const unreadCount = notifications.filter((item) => !item.readAt).length;

  return {
    notifications,
    unreadCount,
    source: effectiveSource,
    loading,
    refresh,
    markAsRead,
    markAllAsRead,
  };
}
