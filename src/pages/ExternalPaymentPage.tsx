import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { externalPaymentsApi } from '../api/client';

type ExternalPaymentStatus = Awaited<ReturnType<typeof externalPaymentsApi.getStatus>>;

export default function ExternalPaymentPage() {
  const { registrationId: rawRegistrationId } = useParams<{ registrationId: string }>();
  const registrationId = Number(rawRegistrationId);
  const token = window.location.hash.slice(1);
  const [status, setStatus] = useState<ExternalPaymentStatus | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    if (!Number.isSafeInteger(registrationId) || registrationId < 1 || token.length < 32) {
      setMessage('Tautan pembayaran tidak valid. Minta tautan terbaru kepada penyelenggara.');
      return;
    }
    setBusy(true);
    try {
      const result = await externalPaymentsApi.getStatus(registrationId, token);
      setStatus(result);
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal memeriksa status pembayaran.');
    } finally {
      setBusy(false);
    }
  }, [registrationId, token]);

  useEffect(() => { void refresh(); }, [refresh]);

  const upload = async () => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setMessage('Ukuran bukti pembayaran maksimal 10 MB.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      await externalPaymentsApi.uploadProof(registrationId, token, file);
      setFile(null);
      setMessage('Bukti pembayaran berhasil dikirim dan menunggu verifikasi.');
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal mengunggah bukti pembayaran.');
    } finally {
      setBusy(false);
    }
  };

  const canUpload = status?.registration.status === 'pending' && status.payment?.status !== 'pending';

  return (
    <main className="min-h-screen bg-[#f8f9ff] px-4 py-10">
      <section className="mx-auto max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <header>
          <p className="text-xs font-bold uppercase tracking-wide text-[#005faf]">SIKAT ORMAWA</p>
          <h1 className="mt-2 text-2xl font-extrabold text-[#002552]">Pembayaran Peserta Eksternal</h1>
          <p className="mt-2 text-sm text-slate-600">Unggah bukti transfer dan periksa status pembayaran menggunakan tautan pribadi dari penyelenggara.</p>
        </header>

        {status && (
          <div className="rounded-xl bg-[#f8f9ff] p-4 text-sm text-slate-700">
            <p>Nomor pendaftaran: <strong>{status.registration.id}</strong></p>
            <p className="mt-1">Nominal: <strong>Rp {Number(status.registration.price).toLocaleString('id-ID')}</strong></p>
            <p className="mt-1">Status: <strong>{status.registration.status === 'registered' ? 'Tiket aktif' : status.payment?.status === 'pending' ? 'Menunggu verifikasi' : status.payment?.status === 'rejected' ? 'Bukti ditolak' : 'Menunggu pembayaran'}</strong></p>
            {status.payment?.status === 'rejected' && status.payment.notes && (
              <p className="mt-2 rounded-lg bg-red-50 p-3 text-red-800">Catatan: {status.payment.notes}</p>
            )}
            {status.registration.status === 'registered' && status.registration.ticketCode && (
              <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-emerald-900">
                <p>Kode tiket: <strong>{status.registration.ticketCode}</strong></p>
                <p className="mt-1 break-all text-xs">Token QR: {token}</p>
              </div>
            )}
          </div>
        )}

        {canUpload && (
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-800">
              Bukti pembayaran (PDF, JPG, PNG, WebP; maksimal 10 MB)
              <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                className="mt-2 block w-full text-sm" />
            </label>
            <button type="button" onClick={upload} disabled={!file || busy}
              className="w-full rounded-xl bg-[#005faf] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
              {busy ? 'Memproses...' : status?.payment?.status === 'rejected' ? 'Kirim ulang bukti pembayaran' : 'Kirim bukti pembayaran'}
            </button>
          </div>
        )}

        <button type="button" onClick={() => void refresh()} disabled={busy}
          className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#002552] disabled:opacity-50">
          Periksa status terbaru
        </button>
        {message && <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{message}</p>}
      </section>
    </main>
  );
}
