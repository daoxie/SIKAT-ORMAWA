import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ChevronDown,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import type { AuthUser } from './AuthModal';
import NotificationBell from './NotificationBell';
import type { AppNotification } from '../data/notifications';
import avatarImg from '../assets/images/avatar.png';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  end?: boolean;
}

interface PortalLayoutProps {
  roleSubtitle: string;
  pageTitle: string;
  pageSubtitle?: string;
  breadcrumb?: string;
  organizationBadge?: string;
  dateBadge?: string;
  navItems: SidebarNavItem[];
  user: AuthUser | null;
  roleLabel: string;
  onLogout: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  notificationSource: 'api' | 'preview';
  onMarkNotificationRead: (id: number) => void;
  onMarkAllNotificationsRead: () => void;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export default function PortalLayout({
  roleSubtitle,
  pageTitle,
  pageSubtitle,
  breadcrumb,
  organizationBadge,
  dateBadge,
  navItems,
  user,
  roleLabel,
  onLogout,
  notifications,
  unreadCount,
  notificationSource,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  headerExtra,
  children,
}: PortalLayoutProps) {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const canSwitchPortals = user?.roles.some((assignment) => assignment.role === 'super_admin') ?? false;

  const handleLogoutClick = () => {
    onLogout();
    navigate('/login');
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group relative flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all ${
              isActive
                ? 'bg-[#eff4ff] text-[#002552] font-bold'
                : 'text-[#43474f] font-medium hover:bg-[#f8f9ff] hover:text-[#002552]'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#005faf]" />
              )}
              <div className="flex items-center gap-3 min-w-0">
                <span className={isActive ? 'text-[#005faf]' : 'text-[#43474f]'}>{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </div>
              {!collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                  {item.badge}
                </span>
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f7fc] text-[#002552]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-white border-r border-[#c4c6d1]/60 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        {/* Brand Header */}
        <div className="h-[76px] px-5 flex items-center justify-between border-b border-slate-100">
          {!collapsed && (
            <Link to="/" className="min-w-0">
              <div className="font-heading font-extrabold text-[17px] text-[#002552] tracking-tight leading-tight">
                SIKAT ORMAWA
              </div>
              <div className="text-[11.5px] text-[#747780] font-medium truncate">
                {roleSubtitle}
              </div>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Perluas Sidebar' : 'Ciutkan Sidebar'}
            className="p-1.5 rounded-lg text-[#43474f] hover:bg-[#eff4ff] hover:text-[#002552] cursor-pointer mx-auto lg:mx-0"
          >
            {collapsed ? <PanelLeftOpen className="w-4.5 h-4.5" /> : <PanelLeftClose className="w-4.5 h-4.5" />}
          </button>
        </div>

        {renderNavLinks()}

        {/* Footer Logout */}
        <div className="p-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleLogoutClick}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4.5 h-4.5 shrink-0" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#002552]/40 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[264px] bg-white h-full flex flex-col shadow-2xl">
            <div className="h-[72px] px-5 flex items-center justify-between border-b border-slate-100">
              <div>
                <div className="font-heading font-extrabold text-[17px] text-[#002552]">
                  SIKAT ORMAWA
                </div>
                <div className="text-[11.5px] text-[#747780]">{roleSubtitle}</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(false)}
                className="p-1.5 rounded-lg text-[#43474f] hover:bg-[#eff4ff]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileSidebarOpen(false))}
            <div className="p-3 border-t border-slate-100">
              <button
                type="button"
                onClick={handleLogoutClick}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-semibold text-red-600 hover:bg-red-50"
              >
                <LogOut className="w-4.5 h-4.5" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TopNavBar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#c4c6d1]/50 px-5 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#002552] hover:bg-[#eff4ff]"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading font-bold text-[20px] sm:text-[22px] text-[#0b1c30] leading-tight">
                  {pageTitle}
                </h1>
                {organizationBadge && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11.5px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#005faf]" />
                    {organizationBadge}
                  </span>
                )}
              </div>
              {breadcrumb ? (
                <div className="text-[12px] text-[#747780] mt-0.5">
                  Dashboard <span className="mx-1">›</span>{' '}
                  <span className="font-semibold text-[#005faf]">{breadcrumb}</span>
                </div>
              ) : (
                pageSubtitle && (
                  <p className="text-[12.5px] text-[#43474f] mt-0.5">{pageSubtitle}</p>
                )
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {headerExtra}
            {dateBadge && (
              <div className="hidden md:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[12.5px] font-medium text-[#43474f]">
                <Calendar className="w-4 h-4 text-[#005faf]" />
                <span>{dateBadge}</span>
              </div>
            )}

            <NotificationBell
              user={user}
              notifications={notifications}
              unreadCount={unreadCount}
              source={notificationSource}
              onMarkAsRead={onMarkNotificationRead}
              onMarkAllAsRead={onMarkAllNotificationsRead}
            />

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((p) => !p)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl hover:bg-[#f8f9ff] transition-colors cursor-pointer"
              >
                <img
                  src={avatarImg}
                  alt={user?.name ?? roleLabel}
                  className="w-9 h-9 rounded-full object-cover border border-[#c4c6d1]"
                />
                <div className="hidden sm:block text-left">
                  <div className="text-[13px] font-bold text-[#0b1c30] leading-tight max-w-[140px] truncate">
                    {user?.name ?? roleLabel}
                  </div>
                  <div className="text-[11px] text-[#747780] leading-tight">{roleLabel}</div>
                </div>
                <ChevronDown className="w-4 h-4 text-[#747780]" />
              </button>

              {profileMenuOpen && (
                <div
                  onMouseLeave={() => setProfileMenuOpen(false)}
                  className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-[#c4c6d1]/70 shadow-xl py-2 z-50 text-[13px]"
                >
                  <div className="px-4 py-2 border-b border-slate-100">
                    <div className="font-bold text-[#002552] truncate">
                      {user?.name ?? roleLabel}
                    </div>
                    <div className="text-[11px] text-[#747780] truncate">
                      {user?.email ?? 'Mode Pratinjau UI'}
                    </div>
                  </div>
                  {canSwitchPortals && (
                    <>
                      <Link
                        to="/"
                        onClick={() => setProfileMenuOpen(false)}
                        className="block px-4 py-2 text-[#43474f] hover:bg-[#eff4ff] hover:text-[#002552]"
                      >
                        Portal Beranda Publik
                      </Link>
                      <Link
                        to="/super-admin"
                        onClick={() => setProfileMenuOpen(false)}
                        className="block px-4 py-2 text-[#43474f] hover:bg-[#eff4ff] hover:text-[#002552]"
                      >
                        Portal Super Admin
                      </Link>
                      <Link
                        to="/kemahasiswaan"
                        onClick={() => setProfileMenuOpen(false)}
                        className="block px-4 py-2 text-[#43474f] hover:bg-[#eff4ff] hover:text-[#002552]"
                      >
                        Portal Kemahasiswaan
                      </Link>
                      <Link
                        to="/admin-ormawa"
                        onClick={() => setProfileMenuOpen(false)}
                        className="block px-4 py-2 text-[#43474f] hover:bg-[#eff4ff] hover:text-[#002552]"
                      >
                        Portal Admin Ormawa
                      </Link>
                    </>
                  )}
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={handleLogoutClick}
                      className="w-full text-left px-4 py-2 text-red-600 font-semibold hover:bg-red-50 cursor-pointer"
                    >
                      Keluar Akun
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-5 sm:p-7 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
