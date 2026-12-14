import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal, { type AuthUser } from './components/AuthModal';
import BerandaPublik from './pages/BerandaPublik';
import JelajahiKegiatan from './pages/JelajahiKegiatan';
import DetailKegiatan from './pages/DetailKegiatan';
import KalenderKegiatan from './pages/KalenderKegiatan';
import NotifikasiPage from './pages/NotifikasiPage';
import LoginPage from './pages/LoginPage';
import SuperAdminPortal from './pages/SuperAdminPortal';
import KemahasiswaanPortal from './pages/KemahasiswaanPortal';
import AdminOrmawaPortal from './pages/AdminOrmawaPortal';
import ExternalPaymentPage from './pages/ExternalPaymentPage';
import { useNotifications } from './hooks/useNotifications';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppContent() {
  const { pathname } = useLocation();
  const [authMode, setAuthMode] = useState<'masuk' | 'daftar' | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const {
    notifications,
    page: notificationPage,
    total: notificationTotal,
    allTotal: notificationAllTotal,
    totalPages: notificationTotalPages,
    unreadCount,
    source: notificationSource,
    loading: notificationsLoading,
    error: notificationsError,
    refresh: refreshNotifications,
    loadPage: loadNotificationsPage,
    markAsRead,
    markAllAsRead,
  } = useNotifications(user);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (result?.user) {
          setUser(result.user);
        }
      })
      .catch(() => null);
  }, []);

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // Allow local/preview session to clear cleanly if backend is offline
    } finally {
      setUser(null);
    }
  };

  const isStandaloneView =
    pathname.startsWith('/login') ||
    pathname.startsWith('/super-admin') ||
    pathname.startsWith('/kemahasiswaan') ||
    pathname.startsWith('/admin-ormawa');
  const standalone = isStandaloneView || pathname.startsWith('/external-payment');

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9ff]">
      <ScrollToTop />
      {!standalone && (
        <Navbar
          user={user}
          onOpenAuthModal={setAuthMode}
          onLogout={logout}
          notifications={notifications}
          unreadCount={unreadCount}
          notificationSource={notificationSource}
          onMarkNotificationRead={markAsRead}
          onMarkAllNotificationsRead={markAllAsRead}
        />
      )}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<BerandaPublik />} />
          <Route path="/jelajahi" element={<JelajahiKegiatan />} />
          <Route
            path="/kegiatan/:id"
            element={<DetailKegiatan user={user} onOpenLogin={() => setAuthMode('masuk')} />}
          />
          <Route path="/kalender" element={<KalenderKegiatan />} />
          <Route
            path="/notifikasi"
            element={
              <NotifikasiPage
                user={user}
                notifications={notifications}
                page={notificationPage}
                total={notificationTotal}
                allTotal={notificationAllTotal}
                totalPages={notificationTotalPages}
                unreadCount={unreadCount}
                source={notificationSource}
                loading={notificationsLoading}
                error={notificationsError}
                onRefresh={refreshNotifications}
                onPageChange={loadNotificationsPage}
                onMarkAsRead={markAsRead}
                onMarkAllAsRead={markAllAsRead}
                onOpenAuthModal={setAuthMode}
              />
            }
          />
          <Route path="/login" element={<LoginPage onLogin={setUser} />} />
          <Route path="/external-payment/:registrationId" element={<ExternalPaymentPage />} />
          <Route
            path="/super-admin/*"
            element={
              <SuperAdminPortal
                user={user}
                onLogout={logout}
                notifications={notifications}
                unreadCount={unreadCount}
                notificationSource={notificationSource}
                onMarkNotificationRead={markAsRead}
                onMarkAllNotificationsRead={markAllAsRead}
              />
            }
          />
          <Route
            path="/kemahasiswaan/*"
            element={
              <KemahasiswaanPortal
                user={user}
                onLogout={logout}
                notifications={notifications}
                unreadCount={unreadCount}
                notificationSource={notificationSource}
                onMarkNotificationRead={markAsRead}
                onMarkAllNotificationsRead={markAllAsRead}
              />
            }
          />
          <Route
            path="/admin-ormawa/*"
            element={
              <AdminOrmawaPortal
                user={user}
                onLogout={logout}
                notifications={notifications}
                unreadCount={unreadCount}
                notificationSource={notificationSource}
                onMarkNotificationRead={markAsRead}
                onMarkAllNotificationsRead={markAllAsRead}
              />
            }
          />
        </Routes>
      </main>
      {!standalone && <Footer />}
      <AuthModal
        mode={authMode}
        onClose={() => setAuthMode(null)}
        onSwitchMode={(m) => setAuthMode(m)}
        onLogin={setUser}
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
