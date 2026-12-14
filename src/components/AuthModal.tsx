import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ShieldCheck } from 'lucide-react';
import { getHomeRouteForUser } from '../api/client';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  roles: { role: string; organizationId: number | null }[];
}

interface AuthModalProps {
  mode: 'masuk' | 'daftar' | null;
  onClose: () => void;
  onSwitchMode: (mode: 'masuk' | 'daftar') => void;
  onLogin: (user: AuthUser) => void;
}

export default function AuthModal({ mode, onClose, onSwitchMode, onLogin }: AuthModalProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!mode) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? 'Gagal masuk. Coba lagi.');
        return;
      }
      setPassword('');
      onLogin(result.user as AuthUser);
      onClose();
      navigate(getHomeRouteForUser(result.user as AuthUser));
    } catch {
      setError('Server belum dapat dihubungi. Pastikan backend dan database berjalan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002552]/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#c4c6d1]/60 relative">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg text-[#747780] hover:bg-[#eff4ff] hover:text-[#002552] cursor-pointer" aria-label="Tutup">
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-[#005faf] text-[11px] font-semibold uppercase tracking-wider mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>Akun SIKAT ORMAWA UISI</span>
        </div>
        <h3 className="font-heading font-bold text-[22px] text-[#002552]">
          {mode === 'masuk' ? 'Masuk ke SIKAT ORMAWA' : 'Pembuatan Akun'}
        </h3>

        {mode === 'daftar' ? (
          <div className="mt-3 space-y-4">
            <p className="text-[13px] text-[#43474f]">
              Akun dan hak akses dibuat oleh pengelola sistem berdasarkan data mahasiswa atau penunjukan organisasi. Hubungi pengelola jika Anda belum memiliki akun.
            </p>
            <button type="button" onClick={() => onSwitchMode('masuk')} className="w-full py-2.5 rounded-lg bg-[#163b70] text-white font-semibold text-[14px] cursor-pointer">
              Sudah punya akun? Masuk
            </button>
          </div>
        ) : (
          <>
            <p className="text-[13px] text-[#43474f] mt-1 mb-5">Gunakan email kampus dan kata sandi akun SIKAT ORMAWA Anda.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="block text-[12px] font-semibold text-[#002552] mb-1">Email Kampus UISI</label>
                <input id="auth-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@student.uisi.ac.id" autoComplete="username" className="w-full px-3.5 py-2.5 rounded-lg border border-[#c4c6d1] text-[14px] focus:outline-none focus:border-[#005faf]" />
              </div>
              <div>
                <label htmlFor="auth-password" className="block text-[12px] font-semibold text-[#002552] mb-1">Kata Sandi</label>
                <input id="auth-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="w-full px-3.5 py-2.5 rounded-lg border border-[#c4c6d1] text-[14px] focus:outline-none focus:border-[#005faf]" />
              </div>
              {error && <p role="alert" className="text-[13px] text-red-700">{error}</p>}
              <button type="submit" disabled={loading} className="w-full py-2.5 rounded-lg bg-[#163b70] hover:bg-[#002552] text-white font-semibold text-[14px] transition-colors cursor-pointer disabled:opacity-60">
                {loading ? 'Memeriksa akun...' : 'Masuk Sekarang'}
              </button>
            </form>
            <p className="text-center text-[13px] text-[#43474f] mt-4">
              Belum punya akun?{' '}
              <button type="button" onClick={() => onSwitchMode('daftar')} className="text-[#005faf] font-semibold hover:underline cursor-pointer">Lihat cara mendapatkan akun</button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
