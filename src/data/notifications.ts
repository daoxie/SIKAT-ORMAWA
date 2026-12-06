export interface AppNotification {
  id: number;
  userId?: number;
  eventId: number | null;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export type NotificationCategory = 'semua' | 'pengajuan' | 'jadwal' | 'sistem';

export const SAMPLE_NOTIFICATIONS: AppNotification[] = [
  {
    id: 1,
    userId: 1,
    eventId: 1,
    title: 'Pengajuan kegiatan baru',
    message: 'Kegiatan Workshop Intensive UI/UX Design & Design Thinking Sprint menunggu pemeriksaan PIC Ormawa.',
    readAt: null,
    createdAt: '2026-12-06T09:20:00.000Z',
  },
  {
    id: 2,
    userId: 1,
    eventId: 2,
    title: 'Status pengajuan kegiatan',
    message: 'Pengajuan kegiatan Seminar Nasional AI & Cloud: approved. Agenda telah dipublikasikan ke portal publik.',
    readAt: null,
    createdAt: '2026-12-06T07:45:00.000Z',
  },
  {
    id: 3,
    userId: 1,
    eventId: 3,
    title: 'Status pengajuan kegiatan',
    message: 'Pengajuan kegiatan UISI Business & Innovation Challenge 2025: revision. Mohon lengkapi rincian anggaran di dokumen KAK.',
    readAt: null,
    createdAt: '2026-12-05T14:10:00.000Z',
  },
  {
    id: 4,
    userId: 1,
    eventId: 1,
    title: 'Pengingat jadwal kegiatan',
    message: 'Workshop Intensive UI/UX Design akan berlangsung pada Sabtu, 26 Apr 2025 pukul 09:00 WIB di Lab C-204.',
    readAt: '2026-12-04T10:00:00.000Z',
    createdAt: '2026-12-04T06:30:00.000Z',
  },
  {
    id: 5,
    userId: 1,
    eventId: null,
    title: 'Penetapan hak akses organisasi',
    message: 'Akun Anda telah aktif sebagai pengelola sistem kegiatan kemahasiswaan SIKAT ORMAWA UISI.',
    readAt: '2026-12-03T08:15:00.000Z',
    createdAt: '2026-12-03T08:00:00.000Z',
  },
];

export function categorizeNotification(item: AppNotification): Exclude<NotificationCategory, 'semua'> {
  const lower = `${item.title} ${item.message}`.toLowerCase();
  if (lower.includes('pengajuan') || lower.includes('approved') || lower.includes('revision') || lower.includes('rejected')) {
    return 'pengajuan';
  }
  if (lower.includes('jadwal') || lower.includes('kalender') || lower.includes('agenda')) {
    return 'jadwal';
  }
  return 'sistem';
}

export function formatWibDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  const formatted = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  return `${formatted} WIB`;
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;
  return formatWibDateTime(isoString);
}

export interface NotificationsFetchOptions {
  page?: number;
  pageSize?: number;
  unreadOnly?: boolean;
}

export interface NotificationsFetchResult {
  notifications: AppNotification[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  unreadCount: number;
  source: 'api' | 'preview';
  error?: string;
}

export async function fetchNotificationsFromApi(
  options: NotificationsFetchOptions = {},
): Promise<NotificationsFetchResult> {
  const page = options.page ?? 1;
  const pageSize = options.pageSize ?? 20;
  const unreadOnly = options.unreadOnly ?? false;
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (unreadOnly) {
    params.set('unreadOnly', 'true');
  }

  try {
    const response = await fetch(`/api/notifications?${params.toString()}`, {
      credentials: 'same-origin',
    });
    if (!response.ok) {
      if (response.status === 404 || response.status >= 500) {
        // Backend offline or route unavailable: use preview fallback
        return {
          notifications: SAMPLE_NOTIFICATIONS,
          page: 1,
          pageSize,
          total: SAMPLE_NOTIFICATIONS.length,
          totalPages: 1,
          unreadCount: SAMPLE_NOTIFICATIONS.filter((n) => !n.readAt).length,
          source: 'preview',
        };
      }
      const errData = await response.json().catch(() => null);
      return {
        notifications: [],
        page: 1,
        pageSize,
        total: 0,
        totalPages: 0,
        unreadCount: 0,
        source: 'api',
        error: errData?.error ?? 'Gagal memuat notifikasi dari server.',
      };
    }

    const data = await response.json();
    if (Array.isArray(data?.notifications)) {
      const items = data.notifications as AppNotification[];
      return {
        notifications: items,
        page: Number(data.page ?? page),
        pageSize: Number(data.pageSize ?? pageSize),
        total: Number(data.total ?? items.length),
        totalPages: Number(data.totalPages ?? 1),
        unreadCount: Number(data.unreadCount ?? items.filter((n) => !n.readAt).length),
        source: 'api',
      };
    }
    return {
      notifications: SAMPLE_NOTIFICATIONS,
      page: 1,
      pageSize,
      total: SAMPLE_NOTIFICATIONS.length,
      totalPages: 1,
      unreadCount: SAMPLE_NOTIFICATIONS.filter((n) => !n.readAt).length,
      source: 'preview',
    };
  } catch {
    return {
      notifications: SAMPLE_NOTIFICATIONS,
      page: 1,
      pageSize,
      total: SAMPLE_NOTIFICATIONS.length,
      totalPages: 1,
      unreadCount: SAMPLE_NOTIFICATIONS.filter((n) => !n.readAt).length,
      source: 'preview',
    };
  }
}

export async function markNotificationReadOnApi(id: number): Promise<boolean> {
  try {
    const response = await fetch(`/api/notifications/${id}/read`, {
      method: 'PATCH',
      credentials: 'same-origin',
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function markAllNotificationsReadOnApi(): Promise<{ ok: boolean; unreadCount?: number }> {
  try {
    const response = await fetch('/api/notifications/read-all', {
      method: 'POST',
      credentials: 'same-origin',
    });
    if (!response.ok) return { ok: false };
    const data = await response.json().catch(() => null);
    return {
      ok: true,
      unreadCount: typeof data?.unreadCount === 'number' ? data.unreadCount : 0,
    };
  } catch {
    return { ok: false };
  }
}
