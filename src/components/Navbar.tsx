import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LayoutDashboard, Menu, X } from 'lucide-react';
import avatarImg from '../assets/images/avatar.png';
import logoSikatImg from '../assets/images/logo-sikat-ormawa.png';
import type { AuthUser } from './AuthModal';
import NotificationBell from './NotificationBell';
import type { AppNotification } from '../data/notifications';
import { getHomeRouteForUser } from '../api/client';

interface NavbarProps {
  user: AuthUser | null;
  onOpenAuthModal?: (mode: 'masuk' | 'daftar') => void;
  onLogout: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  notificationSource: 'api' | 'preview';
  onMarkNotificationRead: (id: number) => void;
  onMarkAllNotificationsRead: () => void;
}

export default function Navbar({
  user,
  onOpenAuthModal,
  onLogout,
  notifications,
  unreadCount,
  notificationSource,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-[14px] leading-[1.35] transition-colors pb-1.5 border-b-2 ${
      isActive
        ? 'text-[#005faf] font-semibold border-[#005faf]'
        : 'text-[#43474f] font-semibold border-transparent hover:text-[#002552]'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-[24px] bg-[#f8f9ff]/90 border-b border-[#c4c6d1]/70 shadow-[0px_1px_8px_0px_rgba(22,59,112,0.04)]">
      <div className="max-w-[1280px] mx-auto px-6 h-[80px] flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          <div className="flex items-center gap-2.5">
            <img
              src={logoSikatImg}
              alt="Logo SIKAT ORMAWA UISI"
              className="h-11 w-auto object-contain mix-blend-multiply"
            />
            <div className="hidden sm:flex flex-col">
              <span className="font-heading font-bold text-[#002552] text-[17px] leading-[22px] tracking-[-0.4px] group-hover:text-[#005faf] transition-colors">
                SIKAT ORMAWA
              </span>
              <span className="font-body font-semibold text-[#747780] text-[10px] leading-[13px] tracking-[0.55px] uppercase">
                UNIVERSITAS INTERNASIONAL SEMEN INDONESIA
              </span>
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-9">
          <NavLink to="/" end className={navLinkClass}>
            Beranda
          </NavLink>
          <NavLink to="/jelajahi" className={navLinkClass}>
            Jelajahi Kegiatan
          </NavLink>
          <NavLink to="/kalender" className={navLinkClass}>
            Kalender Kegiatan
          </NavLink>
          <a
            href="#tentang-kami"
            onClick={(e) => {
              const el = document.getElementById('footer-info');
              if (el) {
                e.preventDefault();
                el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="text-[14px] font-semibold text-[#43474f] hover:text-[#002552] pb-1.5 border-b-2 border-transparent transition-colors"
          >
            Tentang Kami
          </a>
        </nav>

        {/* Auth Actions & Notification Bell */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {user && (
            <NotificationBell
              user={user}
              notifications={notifications}
              unreadCount={unreadCount}
              source={notificationSource}
              onMarkAsRead={onMarkNotificationRead}
              onMarkAllAsRead={onMarkAllNotificationsRead}
              onOpenAuthModal={onOpenAuthModal}
            />
          )}
          {user ? (
            <>
              {getHomeRouteForUser(user) !== '/' && (
                <Link
                  to={getHomeRouteForUser(user)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-[9px] rounded-[8px] bg-[#163b70] hover:bg-[#002552] text-white text-[13.5px] font-semibold transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>
              )}
              <span className="text-[14px] font-semibold text-[#002552] max-w-40 truncate" title={user.email}>{user.name}</span>
              <img src={avatarImg} alt="Profil pengguna" className="w-9 h-9 rounded-full object-cover border border-[#c4c6d1]" />
              <button type="button" onClick={onLogout} className="px-[17px] py-[9px] rounded-[8px] border border-[#c4c6d1] bg-white text-[#163b70] text-[14px] font-semibold cursor-pointer">Keluar</button>
            </>
          ) : (
          <>
          <Link
            to="/login"
            className="px-[17px] py-[9px] rounded-[8px] border border-[#c4c6d1] bg-white hover:bg-[#eff4ff] text-[#163b70] text-[14px] font-semibold transition-colors"
          >
            Masuk
          </Link>
          <button
            type="button"
            onClick={() => onOpenAuthModal?.('daftar')}
            className="px-[22px] py-[9px] rounded-[8px] bg-[#163b70] hover:bg-[#002552] text-white text-[14px] font-semibold shadow-xs transition-colors cursor-pointer"
          >
            Dapatkan Akun
          </button>
          </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          className="md:hidden p-2 rounded-lg text-[#002552] hover:bg-[#eff4ff]"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-[#c4c6d1]/60 px-6 py-4 space-y-3 shadow-lg">
          <div className="flex flex-col gap-2">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className="py-2 text-[15px] font-semibold text-[#002552]"
            >
              Beranda
            </NavLink>
            <NavLink
              to="/jelajahi"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-[15px] font-semibold text-[#43474f]"
            >
              Jelajahi Kegiatan
            </NavLink>
            <NavLink
              to="/kalender"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-[15px] font-semibold text-[#43474f]"
            >
              Kalender Kegiatan
            </NavLink>
            {user && (
              <NavLink
                to="/notifikasi"
                onClick={() => setMobileOpen(false)}
                className="py-2 text-[15px] font-semibold text-[#43474f] flex items-center justify-between"
              >
                <span>Notifikasi</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#005faf] text-white text-[11px] font-bold">
                    {unreadCount} Baru
                  </span>
                )}
              </NavLink>
            )}
          </div>
          <div className="flex gap-2 pt-2 border-t border-slate-100">
            {user ? (
              <>
                {getHomeRouteForUser(user) !== '/' && (
                  <Link
                    to={getHomeRouteForUser(user)}
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 px-3.5 rounded-[8px] bg-[#163b70] text-white text-[13.5px] font-semibold"
                  >
                    Dashboard
                  </Link>
                )}
                <span className="flex-1 py-2.5 text-[14px] font-semibold text-[#002552] truncate">{user.name}</span>
                <button type="button" onClick={() => { setMobileOpen(false); onLogout(); }} className="py-2.5 px-4 rounded-[8px] border border-[#c4c6d1] text-[#163b70] text-[14px] font-semibold">Keluar</button>
              </>
            ) : (
            <>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 py-2.5 rounded-[8px] border border-[#c4c6d1] text-[#163b70] text-[14px] font-semibold text-center"
            >
              Masuk
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenAuthModal?.('daftar');
              }}
              className="flex-1 py-2.5 rounded-[8px] bg-[#163b70] text-white text-[14px] font-semibold"
            >
              Dapatkan Akun
            </button>
            </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
