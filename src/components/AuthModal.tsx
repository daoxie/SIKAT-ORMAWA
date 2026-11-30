import { useState } from 'react';
import { X, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface AuthModalProps {
  mode: 'masuk' | 'daftar' | null;
  onClose: () => void;
  onSwitchMode: (mode: 'masuk' | 'daftar') => void;
}

export default function AuthModal({ mode, onClose, onSwitchMode }: AuthModalProps) {
  const [nim, setNim] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!mode) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002552]/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#c4c6d1]/60 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#747780] hover:bg-[#eff4ff] hover:text-[#002552] cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#62dd9e]/20 text-[#047857] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="font-heading font-bold text-[20px] text-[#002552]">
              {mode === 'masuk' ? 'Berhasil Masuk!' : 'Akun Berhasil Didaftarkan!'}
            </h3>
            <p className="text-[13px] text-[#43474f]">
              Profil mahasiswa Anda telah tersinkronisasi dengan SSO SIKAT ORMAWA UISI.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-[#005faf] text-[11px] font-semibold uppercase tracking-wider mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Single Sign-On (SSO) UISI</span>
            </div>
            <h3 className="font-heading font-bold text-[22px] text-[#002552]">
              {mode === 'masuk' ? 'Masuk ke SIKAT ORMAWA' : 'Daftar Akun Mahasiswa'}
            </h3>
            <p className="text-[13px] text-[#43474f] mt-1 mb-5">
              {mode === 'masuk'
                ? 'Gunakan email institusi @student.uisi.ac.id atau NIM Anda.'
                : 'Daftarkan akun untuk mendaftar kegiatan dan klaim poin SKPI otomatis.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'daftar' && (
                <div>
                  <label className="block text-[12px] font-semibold text-[#002552] mb-1">
                    Nomor Induk Mahasiswa (NIM)
                  </label>
                  <input
                    type="text"
                    required
                    value={nim}
                    onChange={(e) => setNim(e.target.value)}
                    placeholder="Contoh: 3012210042"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#c4c6d1] text-[14px] focus:outline-none focus:border-[#005faf]"
                  />
                </div>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-[#002552] mb-1">
                  Email Institusi UISI
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama.mahasiswa@student.uisi.ac.id"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#c4c6d1] text-[14px] focus:outline-none focus:border-[#005faf]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#002552] mb-1">
                  Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#c4c6d1] text-[14px] focus:outline-none focus:border-[#005faf]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#163b70] hover:bg-[#002552] text-white font-semibold text-[14px] transition-colors cursor-pointer"
              >
                {mode === 'masuk' ? 'Masuk Sekarang' : 'Daftar Akun'}
              </button>
            </form>

            <p className="text-center text-[13px] text-[#43474f] mt-4">
              {mode === 'masuk' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
              <button
                type="button"
                onClick={() => onSwitchMode(mode === 'masuk' ? 'daftar' : 'masuk')}
                className="text-[#005faf] font-semibold hover:underline cursor-pointer"
              >
                {mode === 'masuk' ? 'Daftar di sini' : 'Masuk di sini'}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
