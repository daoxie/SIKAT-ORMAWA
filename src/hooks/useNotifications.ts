import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '../components/AuthModal';
import {
  type AppNotification,
  SAMPLE_NOTIFICATIONS,
  fetchNotificationsFromApi,
  markAllNotificationsReadOnApi,
  markNotificationReadOnApi,
} from '../data/notifications';

interface ApiNotificationState {
  userId: number;
  notifications: AppNotification[];
  page: number;
  total: number;
  allTotal: number;
  totalPages: number;
  unreadCount: number;
  source: 'api' | 'preview';
  error: string;
}

const INITIAL_PREVIEW_UNREAD = SAMPLE_NOTIFICATIONS.filter((item) => !item.readAt).length;

export function useNotifications(user: AuthUser | null) {
  const [previewNotifications, setPreviewNotifications] =
    useState<AppNotification[]>(SAMPLE_NOTIFICATIONS);
  const [apiState, setApiState] = useState<ApiNotificationState | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void fetchNotificationsFromApi({ page: 1, pageSize: 20 }).then((result) => {
      if (!cancelled) {
        setApiState({
          userId: user.id,
          notifications: result.notifications,
          page: result.page,
          total: result.total,
          allTotal: result.total,
          totalPages: result.totalPages,
          unreadCount: result.unreadCount,
          source: result.source,
          error: result.error ?? '',
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const activeApi = user && apiState?.userId === user.id ? apiState : null;
  const notifications = user ? (activeApi?.notifications ?? []) : previewNotifications;
  const page = user ? (activeApi?.page ?? 1) : 1;
  const total = user ? (activeApi?.total ?? 0) : previewNotifications.length;
  const allTotal = user ? (activeApi?.allTotal ?? 0) : previewNotifications.length;
  const totalPages = user ? (activeApi?.totalPages ?? 1) : 1;
  const unreadCount = user
    ? (activeApi?.unreadCount ?? 0)
    : previewNotifications.filter((item) => !item.readAt).length;
  const source: 'api' | 'preview' = user ? (activeApi?.source ?? 'api') : 'preview';
  const error = user ? (activeApi?.error ?? '') : '';

  const loadPage = useCallback(
    async (targetPage = 1, unreadOnly = false) => {
      if (!user) return;
      setLoading(true);
      try {
        const result = await fetchNotificationsFromApi({
          page: targetPage,
          pageSize: 20,
          unreadOnly,
        });
        setApiState((prev) => ({
          userId: user.id,
          notifications: result.notifications,
          page: result.page,
          total: result.total,
          allTotal: !unreadOnly
            ? result.total
            : prev?.userId === user.id
            ? prev.allTotal
            : result.total,
          totalPages: result.totalPages,
          unreadCount: result.unreadCount,
          source: result.source,
          error: result.error ?? '',
        }));
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  const refresh = useCallback(
    (unreadOnly = false) => loadPage(page, unreadOnly),
    [loadPage, page],
  );

  const markAsRead = useCallback(
    async (id: number) => {
      const nowIso = new Date().toISOString();
      if (!user) {
        setPreviewNotifications((prev) =>
          prev.map((item) => (item.id === id && !item.readAt ? { ...item, readAt: nowIso } : item)),
        );
        return;
      }

      const target = activeApi?.notifications.find((item) => item.id === id);
      if (!target || target.readAt) return;

      setApiState((prev) => {
        if (!prev || prev.userId !== user.id) return prev;
        return {
          ...prev,
          notifications: prev.notifications.map((item) =>
            item.id === id ? { ...item, readAt: nowIso } : item,
          ),
          unreadCount: Math.max(0, prev.unreadCount - 1),
          error: '',
        };
      });

      if (source === 'api') {
        const ok = await markNotificationReadOnApi(id);
        if (!ok) {
          setApiState((prev) => {
            if (!prev || prev.userId !== user.id) return prev;
            return {
              ...prev,
              notifications: prev.notifications.map((item) =>
                item.id === id ? { ...item, readAt: null } : item,
              ),
              unreadCount: prev.unreadCount + 1,
              error: 'Gagal menandai notifikasi sebagai dibaca.',
            };
          });
        }
      }
    },
    [user, activeApi, source],
  );

  const markAllAsRead = useCallback(async () => {
    const nowIso = new Date().toISOString();
    if (!user) {
      setPreviewNotifications((prev) =>
        prev.map((item) => (item.readAt ? item : { ...item, readAt: nowIso })),
      );
      return;
    }

    if (!activeApi || activeApi.unreadCount === 0) return;
    const previousState = activeApi;

    setApiState((prev) => {
      if (!prev || prev.userId !== user.id) return prev;
      return {
        ...prev,
        notifications: prev.notifications.map((item) =>
          item.readAt ? item : { ...item, readAt: nowIso },
        ),
        unreadCount: 0,
        error: '',
      };
    });

    if (source === 'api') {
      const result = await markAllNotificationsReadOnApi();
      if (!result.ok) {
        setApiState({
          ...previousState,
          error: 'Gagal menandai seluruh notifikasi sebagai dibaca.',
        });
      } else if (typeof result.unreadCount === 'number') {
        setApiState((prev) =>
          prev && prev.userId === user.id
            ? { ...prev, unreadCount: result.unreadCount ?? 0 }
            : prev,
        );
      }
    }
  }, [user, activeApi, source]);

  return {
    notifications,
    page,
    total,
    allTotal,
    totalPages,
    unreadCount: user ? unreadCount : previewNotifications.filter((n) => !n.readAt).length ?? INITIAL_PREVIEW_UNREAD,
    source,
    loading,
    error,
    refresh,
    loadPage,
    markAsRead,
    markAllAsRead,
  };
}
