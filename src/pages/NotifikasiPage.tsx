import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Home,
  Info,
  RefreshCw,
  Search,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import type { AuthUser } from '../components/AuthModal';
import {
  type AppNotification,
  type NotificationCategory,
  categorizeNotification,
  formatRelativeTime,
  formatWibDateTime,
} from '../data/notifications';

interface NotifikasiPageProps {
  user: AuthUser | null;
  notifications: AppNotification[];
  page: number;
  total: number;
  allTotal: number;
  totalPages: number;
  unreadCount: number;
  source: 'api' | 'preview';
  loading: boolean;
  error: string;
  onRefresh: (unreadOnly?: boolean) => void;
  onPageChange: (targetPage: number, unreadOnly?: boolean) => void;
  onMarkAsRead: (id: number) => void;
  onMarkAllAsRead: () => void;
  onOpenAuthModal: (mode: 'masuk' | 'daftar') => void;
}

export default function NotifikasiPage({
  user,
  notifications,
  page,
  total,
  allTotal,
  totalPages,
  unreadCount,
  source,
  loading,
  error,
  onRefresh,
  onPageChange,
  onMarkAsRead,
  onMarkAllAsRead,
  onOpenAuthModal,
}: NotifikasiPageProps) {
  const [activeTab, setActiveTab] = useState<'semua' | 'belum' | NotificationCategory>('semua');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    return {
      semua: source === 'api' ? allTotal : notifications.length,
      belum: unreadCount,
      pengajuan: notifications.filter((n) => categorizeNotification(n) === 'pengajuan').length,
      jadwal: notifications.filter((n) => categorizeNotification(n) === 'jadwal').length,
      sistem: notifications.filter((n) => categorizeNotification(n) === 'sistem').length,
    };
  }, [notifications, source, allTotal, unreadCount]);

  const filtered = useMemo(() => {
    return notifications.filter((item) => {
      if (activeTab === 'belum' && item.readAt) return false;
      if (
        activeTab !== 'semua' &&
        activeTab !== 'belum' &&
        categorizeNotification(item) !== activeTab
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !item.title.toLowerCase().includes(q) &&
          !item.message.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [notifications, activeTab, searchQuery]);

  const renderCategoryBadge = (item: AppNotification) => {
    const cat = categorizeNotification(item);
    if (cat === 'pengajuan') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e5eeff] text-[#005faf] text-[11px] font-semibold">
          <ClipboardCheck className="w-3 h-3" /> Pengajuan &amp; Review
        </span>
      );
    }
    if (cat === 'jadwal') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#62dd9e]/20 text-[#047857] text-[11px] font-semibold">
          <CalendarClock className="w-3 h-3" /> Agenda &amp; Jadwal
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-[#163b70] text-[11px] font-semibold">
        <ShieldCheck className="w-3 h-3" /> Sistem &amp; Akses
      </span>
    );
  };

  return (
    <div className="bg-[#f8f9ff] min-h-screen pb-14">
      {/* Top Breadcrumb Ribbon */}
      <div className="bg-[#eff4ff]/80 border-b border-[#c4c6d1]/50">
        <div className="max-w-[1280px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <nav className="flex items-center gap-1.5 text-[13px] text-[#43474f]">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-[#005faf]">
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>
            <span>›</span>
            <span className="font-semibold text-[#002552]">Notifikasi</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white shadow-2xs text-[11px] font-medium text-[#43474f]">
            <span
              className={`w-2 h-2 rounded-full ${
                source === 'api' ? 'bg-[#10b981]' : 'bg-amber-400'
              }`}
            />
            <span>
              {source === 'api'
                ? 'Sinkronisasi Real-time Server SIKAT • WIB'
                : 'Pratinjau Antarmuka FR-21 • Zona Waktu WIB'}
            </span>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <section className="max-w-[1280px] mx-auto px-6 pt-7 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[1px] text-[#005faf] uppercase">
              <Bell className="w-3.5 h-3.5" />
              <span>FR-21 • Pusat Notifikasi Dalam Aplikasi</span>
            </div>
            <h1 className="font-heading font-bold text-[30px] leading-[38px] text-[#002552]">
              Notifikasi Aktivitas &amp; Pengajuan
            </h1>
            <p className="text-[14px] text-[#43474f] max-w-[660px]">
              Pantau pembaruan status pengajuan kegiatan ormawa, keputusan review kemahasiswaan,
              pengingat jadwal acara, serta informasi hak akses akun Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-[#e5eeff] rounded-xl px-4 py-2 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#163b70] text-white flex items-center justify-center font-heading font-bold text-[15px]">
                {unreadCount}
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-wider text-[#43474f] uppercase">
                  Status Kotak Masuk
                </div>
                <div className="font-semibold text-[14px] text-[#002552]">
                  {unreadCount > 0 ? `${unreadCount} Belum Dibaca` : 'Semua Sudah Dibaca'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onRefresh(activeTab === 'belum')}
              disabled={loading}
              className="bg-white hover:bg-[#eff4ff] border border-[#c4c6d1]/70 rounded-xl px-4 py-2.5 inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#002552] shadow-2xs cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 text-[#005faf] ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={onMarkAllAsRead}
              disabled={unreadCount === 0}
              className="bg-[#163b70] hover:bg-[#002552] disabled:opacity-50 text-white rounded-xl px-4 py-2.5 inline-flex items-center gap-2 text-[13.5px] font-semibold shadow-2xs cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Tandai Semua Dibaca</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Workspace */}
      <section className="max-w-[1280px] mx-auto px-6 space-y-5">
        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-2xl p-4 text-[13px] text-red-700 font-medium"
          >
            {error}
          </div>
        )}

        {!user && (
          <div className="bg-[#eff4ff] border border-[#d7e3ff] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-[#005faf] shrink-0 mt-0.5" />
              <div className="text-[13px] text-[#43474f]">
                <strong className="text-[#002552]">Mode Pratinjau Pengguna Publik:</strong> Data di
                bawah ini merupakan simulasi struktur tabel{' '}
                <code className="px-1.5 py-0.5 rounded bg-white text-[#005faf] text-[12px]">
                  notifications
                </code>
                . Masuk dengan akun UISI Anda untuk menyinkronkan notifikasi personal.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuthModal('masuk')}
              className="px-4 py-2 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold shrink-0 cursor-pointer"
            >
              Masuk Akun
            </button>
          </div>
        )}

        {/* Filter Tabs + Search */}
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
          <div className="bg-[#eff4ff] p-1 rounded-xl flex flex-wrap items-center gap-1">
            {(
              [
                { key: 'semua', label: 'Semua', count: counts.semua },
                { key: 'belum', label: 'Belum Dibaca', count: counts.belum },
                { key: 'pengajuan', label: 'Pengajuan & Review', count: counts.pengajuan },
                { key: 'jadwal', label: 'Agenda & Jadwal', count: counts.jadwal },
                { key: 'sistem', label: 'Sistem', count: counts.sistem },
              ] as const
            ).map((t) => {
              const active = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setActiveTab(t.key);
                    if (source === 'api') {
                      onPageChange(1, t.key === 'belum');
                    }
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                    active ? 'bg-[#163b70] text-white shadow-2xs' : 'text-[#43474f] hover:bg-white/70'
                  }`}
                >
                  <span>{t.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                      active ? 'bg-[#005faf] text-white' : 'bg-[#e5eeff] text-[#002552]'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau isi notifikasi..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px] focus:outline-none focus:border-[#005faf]"
            />
          </div>
        </div>

        {/* Notifications List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-12 text-center space-y-2.5">
            <Bell className="w-8 h-8 text-[#747780] mx-auto" />
            <h3 className="font-heading font-bold text-[18px] text-[#002552]">
              Belum ada notifikasi pada kategori ini
            </h3>
            <p className="text-[13.5px] text-[#43474f]">
              Coba pilih tab lain atau hapus kata kunci pencarian Anda.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const isUnread = !item.readAt;
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isUnread
                      ? 'bg-[#eff4ff]/70 border-[#005faf]/40 shadow-xs'
                      : 'bg-white border-[#c4c6d1]/70'
                  }`}
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isUnread && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#005faf] text-white text-[10px] font-bold uppercase tracking-wider">
                          Baru
                        </span>
                      )}
                      {renderCategoryBadge(item)}
                      <span className="text-[12px] text-[#747780]">
                        • {formatRelativeTime(item.createdAt)} ({formatWibDateTime(item.createdAt)})
                      </span>
                    </div>

                    <h3 className="font-heading font-bold text-[16px] text-[#002552]">
                      {item.title}
                    </h3>
                    <p className="text-[13.5px] leading-[21px] text-[#43474f]">{item.message}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isUnread && (
                      <button
                        type="button"
                        onClick={() => onMarkAsRead(item.id)}
                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#f8f9ff] border border-[#c4c6d1] text-[#002552] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5 text-[#005faf]" />
                        <span>Tandai Dibaca</span>
                      </button>
                    )}

                    {item.eventId && (
                      <Link
                        to={`/kegiatan/${item.eventId}`}
                        onClick={() => {
                          if (isUnread) onMarkAsRead(item.id);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                      >
                        <span>Lihat Kegiatan</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#43474f]">
            <div>
              Halaman <strong className="text-[#002552]">{page}</strong> dari{' '}
              <strong className="text-[#002552]">{totalPages}</strong> (Total{' '}
              <strong className="text-[#002552]">{total}</strong> notifikasi)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => onPageChange(page - 1, activeTab === 'belum')}
                className="px-3.5 py-1.5 rounded-lg bg-white border border-[#c4c6d1]/70 text-[#002552] font-semibold disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => onPageChange(page + 1, activeTab === 'belum')}
                className="px-3.5 py-1.5 rounded-lg bg-white border border-[#c4c6d1]/70 text-[#002552] font-semibold disabled:opacity-50 inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
