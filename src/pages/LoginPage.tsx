import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Network,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import type { AuthUser } from '../components/AuthModal';
import { ApiError, authApi, getHomeRouteForUser } from '../api/client';
import loginIllustrationImg from '../assets/images/login-illustration.png';
import logoWhiteImg from '../assets/images/logo-resmi-white.png';

interface LoginPageProps {
  onLogin: (user: AuthUser) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const result = await authApi.login(email, password);
      onLogin(result.user);
      navigate(getHomeRouteForUser(result.user));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          'Server backend belum dapat dihubungi. Pastikan server backend (port 3001) dan MySQL berjalan, atau gunakan tombol Pratinjau Portal di bawah.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewRole = (role: 'super_admin' | 'pic_ormawa' | 'admin_ormawa') => {
    const demoUsers: Record<typeof role, AuthUser> = {
      super_admin: {
        id: 901,
        name: 'Super Admin UISI',
        email: 'superadmin@uisi.ac.id',
        roles: [{ role: 'super_admin', organizationId: null }],
      },
      pic_ormawa: {
        id: 902,
        name: 'Tim Kemahasiswaan',
        email: 'kemahasiswaan@uisi.ac.id',
        roles: [{ role: 'pic_ormawa', organizationId: 1 }],
      },
      admin_ormawa: {
        id: 903,
        name: 'Admin HIMAFORKA',
        email: 'himaforka@student.uisi.ac.id',
        roles: [{ role: 'admin_ormawa', organizationId: 1 }],
      },
    };
    const demoUser = demoUsers[role];
    onLogin(demoUser);
    navigate(getHomeRouteForUser(demoUser));
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#eff4ff]">
      {/* Kolom Kiri: Branding & Ilustrasi (7 Kolom) */}
      <section
        className="lg:col-span-7 relative overflow-hidden p-8 sm:p-12 flex flex-col justify-between text-white"
        style={{
          backgroundImage:
            'linear-gradient(126deg, rgb(0, 37, 82) 0%, rgb(22, 59, 112) 50%, rgb(0, 95, 175) 100%)',
        }}
      >
        {/* Decorative Ambient Blur & Geometric Accents */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#5da2fd]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 w-[448px] h-[448px] rounded-full bg-[#d7e3ff]/10 blur-3xl" />
        <div className="pointer-events-none hidden sm:block absolute top-[24%] right-10 w-28 h-28 rounded-xl border border-white/15 rotate-12" />

        {/* Header Logo */}
        <div className="relative z-10">
          <Link to="/" className="inline-flex flex-col items-start gap-1 group">
            <img
              src={logoWhiteImg}
              alt="Logo SIKAT ORMAWA"
              className="h-9 w-auto object-contain"
            />
            <span className="text-[11px] font-semibold tracking-[0.44px] text-[#abc7ff] group-hover:text-white transition-colors">
              Universitas Internasional Semen Indonesia
            </span>
          </Link>
        </div>

        {/* Konten Utama Kiri */}
        <div className="relative z-10 my-10 max-w-[640px] space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-xs">
            <span className="w-2 h-2 rounded-full bg-[#62dd9e]" />
            <span className="text-[11px] font-semibold tracking-[0.44px] text-[#d7e3ff]">
              Portal Terpadu Kemahasiswaan UISI
            </span>
          </div>

          <h1 className="font-heading font-bold text-[32px] sm:text-[36px] leading-[1.22] tracking-[-0.72px] text-white">
            Selamat Datang di SIKAT ORMAWA
          </h1>

          <p className="text-[15px] sm:text-[16px] leading-[24px] text-[#d7e3ff]/90 max-w-[560px]">
            Satu platform terpadu untuk mengelola dan mengikuti kegiatan organisasi mahasiswa UISI.
          </p>

          {/* Glassmorphic Illustration Frame */}
          <div className="mt-4 pt-6 px-2.5 pb-2.5 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md shadow-xl">
            <div className="rounded-lg overflow-hidden bg-white h-[240px] sm:h-[288px]">
              <img
                src={loginIllustrationImg}
                alt="Ilustrasi Mahasiswa SIKAT ORMAWA UISI"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Info Ringkas Bawah Kiri */}
        <div className="relative z-10 flex flex-wrap items-center gap-6 text-[12px] text-[#abc7ff]">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#abc7ff]" />
            <span>Akses Terintegrasi SSO &amp; Ormawa</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <Network className="w-4 h-4 text-[#abc7ff]" />
            <span>Terhubung dengan Kemahasiswaan UISI</span>
          </span>
        </div>
      </section>

      {/* Kolom Kanan: Form Login (5 Kolom) */}
      <section className="lg:col-span-5 p-6 sm:p-12 flex flex-col justify-between items-center bg-[#eff4ff]">
        <div className="w-full flex justify-end">
          <Link
            to="/"
            className="text-[13px] font-semibold text-[#005faf] hover:text-[#002552] transition-colors"
          >
            ← Kembali ke Beranda Publik
          </Link>
        </div>

        <div className="w-full max-w-[448px] my-8 bg-white rounded-xl border border-[#c4c6d1]/60 p-8 sm:p-10 shadow-[0px_12px_32px_-8px_rgba(22,59,112,0.08)] space-y-6">
          {/* Header Form */}
          <div className="space-y-1">
            <h2 className="font-heading font-semibold text-[22px] leading-[28px] tracking-[-0.22px] text-[#0b1c30]">
              Masuk ke Akun Anda
            </h2>
            <p className="text-[14px] leading-[20px] text-[#43474f]">
              Silakan masuk untuk mengakses layanan SIKAT ORMAWA.
            </p>
          </div>

          {/* Alert Error State Banner */}
          {error && (
            <div
              role="alert"
              className="bg-[#ffdad6] border border-[#ba1a1a]/20 rounded-lg p-3.5 flex items-start gap-3"
            >
              <AlertCircle className="w-5 h-5 text-[#93000a] shrink-0 mt-0.5" />
              <p className="flex-1 text-[12px] font-medium leading-[16px] text-[#93000a]">
                {error}
              </p>
              <button
                type="button"
                onClick={() => setError('')}
                aria-label="Tutup pesan kesalahan"
                className="text-[#93000a] hover:opacity-75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {infoMessage && (
            <div className="bg-[#eff4ff] border border-[#005faf]/25 rounded-lg p-3.5 text-[12px] text-[#002552]">
              {infoMessage}
            </div>
          )}

          {/* Form Login */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-[13px] font-medium text-[#0b1c30]"
              >
                Email atau Username
              </label>
              <div className="relative">
                <User className="w-4.5 h-4.5 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan email kampus (@uisi.ac.id)"
                  className="w-full pl-11 pr-4 py-3 rounded-lg border border-[#c4c6d1] text-[14px] text-[#0b1c30] placeholder:text-[#747780] focus:outline-none focus:border-[#005faf]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-[13px] font-medium text-[#0b1c30]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-11 pr-11 py-3 rounded-lg border border-[#c4c6d1] text-[14px] text-[#0b1c30] placeholder:text-[#747780] focus:outline-none focus:border-[#005faf]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Tampilkan atau sembunyikan password"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#747780] hover:text-[#002552] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[13px]">
              <label className="inline-flex items-center gap-2 text-[#43474f] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#c4c6d1] text-[#163b70] focus:ring-[#005faf]"
                />
                <span>Ingat Saya</span>
              </label>
              <button
                type="button"
                onClick={() =>
                  setInfoMessage(
                    'Reset kata sandi dikelola oleh Super Admin Kemahasiswaan UISI. Hubungi ormawa@uisi.ac.id untuk bantuan.',
                  )
                }
                className="text-[#005faf] font-semibold hover:underline cursor-pointer"
              >
                Lupa Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg bg-[#163b70] hover:bg-[#002552] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Memverifikasi Akun...' : 'Masuk'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Pratinjau Cepat Role (untuk pengujian UI jika database lokal belum dinyalakan) */}
          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <div className="text-[11px] font-semibold text-[#747780] uppercase tracking-wider text-center">
              Akses Pratinjau UI Berdasarkan Peran
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handlePreviewRole('super_admin')}
                className="px-2 py-1.5 rounded-lg bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/70 text-[11px] font-semibold text-[#002552] cursor-pointer"
              >
                Super Admin
              </button>
              <button
                type="button"
                onClick={() => handlePreviewRole('pic_ormawa')}
                className="px-2 py-1.5 rounded-lg bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/70 text-[11px] font-semibold text-[#002552] cursor-pointer"
              >
                Kemahasiswaan
              </button>
              <button
                type="button"
                onClick={() => handlePreviewRole('admin_ormawa')}
                className="px-2 py-1.5 rounded-lg bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/70 text-[11px] font-semibold text-[#002552] cursor-pointer"
              >
                Admin Ormawa
              </button>
            </div>
          </div>
        </div>

        <p className="text-[12px] text-[#747780] text-center">
          © 2026 SIKAT ORMAWA UISI. Hak Cipta Dilindungi.
        </p>
      </section>
    </div>
  );
}
