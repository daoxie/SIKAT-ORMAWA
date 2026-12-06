import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  ClipboardCheck,
  Info,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import type { AuthUser } from './AuthModal';
import {
  type AppNotification,
  categorizeNotification,
  formatRelativeTime,
} from '../data/notifications';

interface NotificationBellProps {
  user: AuthUser | null;
  notifications: AppNotification[];
  unreadCount: number;
  source: 'api' | 'preview';
  onMarkAsRead: (id: number) => void;
  onMarkAllAsRead: () => void;
  onOpenAuthModal?: (mode: 'masuk' | 'daftar') => void;
}

function getCategoryIcon(item: AppNotification) {
  const cat = categorizeNotification(item);
  if (cat === 'pengajuan') {
    return (
      <div className="w-9 h-9 rounded-xl bg-[#e5eeff] text-[#005faf] flex items-center justify-center shrink-0">
        <ClipboardCheck className="w-4 h-4" />
      </div>
    );
  }
  if (cat === 'jadwal') {
    return (
      <div className="w-9 h-9 rounded-xl bg-[#62dd9e]/20 text-[#047857] flex items-center justify-center shrink-0">
        <CalendarClock className="w-4 h-4" />
      </div>
    );
  }
  return (
    <div className="w-9 h-9 rounded-xl bg-slate-100 text-[#163b70] flex items-center justify-center shrink-0">
      <ShieldCheck className="w-4 h-4" />
    </div>
  );
}

export default function NotificationBell({
  user,
  notifications,
  unreadCount,
  source,
  onMarkAsRead,
  onMarkAllAsRead,
  onOpenAuthModal,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'semua' | 'belum'>('semua');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const visibleItems = notifications
    .filter((item) => (tab === 'belum' ? !item.readAt : true))
    .slice(0, 5);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifikasi"
        aria-expanded={open}
        className={`relative w-10 h-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
          open
            ? 'bg-[#eff4ff] border-[#005faf] text-[#005faf]'
            : 'bg-white border-[#c4c6d1] text-[#163b70] hover:bg-[#eff4ff]'
        }`}
      >
        <Bell className="w-4.5 h-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#005faf] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-[350px] sm:w-[390px] bg-white rounded-2xl border border-[#c4c6d1]/80 shadow-2xl overflow-hidden z-50">
          {/* Header */}
          <div className="px-4 py-3.5 bg-[#eff4ff]/80 border-b border-[#c4c6d1]/50 flex items-center justify-between gap-2">
            <div>
              <div className="font-heading font-bold text-[15px] text-[#002552] flex items-center gap-2">
                <span>Notifikasi</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#163b70] text-white text-[10px] font-bold">
                    {unreadCount} Baru
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#43474f]">
                {user
                  ? source === 'api'
                    ? 'Tersinkronisasi dengan server SIKAT'
                    : 'Pratinjau UI (endpoint /api/notifications belum aktif)'
                  : 'Mode pratinjau — masuk untuk notifikasi personal'}
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#005faf] hover:underline cursor-pointer shrink-0"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Tandai Dibaca</span>
              </button>
            )}
          </div>

          {/* Mini Tabs */}
          <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTab('semua')}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                  tab === 'semua'
                    ? 'bg-[#163b70] text-white'
                    : 'text-[#43474f] hover:bg-[#eff4ff]'
                }`}
              >
                Semua ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('belum')}
                className={`px-3 py-1 rounded-lg text-[12px] font-semibold cursor-pointer ${
                  tab === 'belum'
                    ? 'bg-[#163b70] text-white'
                    : 'text-[#43474f] hover:bg-[#eff4ff]'
                }`}
              >
                Belum Dibaca ({unreadCount})
              </button>
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenAuthModal?.('masuk');
                }}
                className="text-[11.5px] font-semibold text-[#005faf] hover:underline cursor-pointer"
              >
                Masuk Akun
              </button>
            )}
          </div>

          {/* Notification Items */}
          <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-100">
            {visibleItems.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <Info className="w-7 h-7 text-[#747780] mx-auto" />
                <div className="font-heading font-bold text-[14px] text-[#002552]">
                  {tab === 'belum'
                    ? 'Tidak ada notifikasi belum dibaca'
                    : 'Belum ada notifikasi'}
                </div>
                <p className="text-[12px] text-[#747780]">
                  {tab === 'belum'
                    ? 'Semua pembaruan kegiatan dan pengajuan sudah Anda baca.'
                    : 'Notifikasi akan muncul otomatis saat ada pengajuan atau keputusan kegiatan.'}
                </p>
              </div>
            ) : (
              visibleItems.map((item) => {
                const isUnread = !item.readAt;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (isUnread) onMarkAsRead(item.id);
                    }}
                    className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                      isUnread
                        ? 'bg-[#eff4ff]/65 hover:bg-[#eff4ff]'
                        : 'bg-white hover:bg-[#f8f9ff]'
                    }`}
                  >
                    {getCategoryIcon(item)}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-heading font-bold text-[13px] text-[#002552] leading-snug">
                          {item.title}
                        </h4>
                        {isUnread && (
                          <span
                            className="w-2 h-2 rounded-full bg-[#005faf] shrink-0 mt-1"
                            title="Belum dibaca"
                          />
                        )}
                      </div>
                      <p className="text-[12px] text-[#43474f] leading-[17px] line-clamp-2">
                        {item.message}
                      </p>
                      <div className="flex items-center justify-between pt-0.5 text-[11px]">
                        <span className="text-[#747780]">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                        {item.eventId && (
                          <Link
                            to={`/kegiatan/${item.eventId}`}
                            onClick={() => setOpen(false)}
                            className="text-[#005faf] font-semibold hover:underline"
                          >
                            Detail Kegiatan
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Link */}
          <Link
            to="/notifikasi"
            onClick={() => setOpen(false)}
            className="block px-4 py-3 bg-[#f8f9ff] hover:bg-[#eff4ff] border-t border-[#c4c6d1]/50 text-center text-[13px] font-semibold text-[#005faf] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <span>Lihat Semua Notifikasi</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        </div>
      )}
    </div>
  );
}
