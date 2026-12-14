import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Eye,
  CheckCircle2,
  Award,
  Clock,
  Share2,
  Bookmark,
  Wifi,
  Zap,
  Wind,
  Coffee,
  Video,
  MessageCircle,
  Camera,
  Mail,
  ExternalLink,
  Home,
  FileCheck2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { EVENTS, type EventItem, formatWibTimeRange, mapApiEventToItem } from '../data/events';
import { type EventSessionItem, type TicketType, publicEventsApi } from '../api/client';
import type { AuthUser } from '../components/AuthModal';
import avatarImg from '../assets/images/avatar.png';

interface DetailKegiatanProps {
  user: AuthUser | null;
  onOpenLogin: () => void;
}

export default function DetailKegiatan({ user, onOpenLogin }: DetailKegiatanProps) {
  const { id } = useParams<{ id: string }>();
  const [apiDetail, setApiDetail] = useState<{
    item: EventItem;
    event: {
      description: string;
      facilities: string | null;
      contactName: string | null;
      contactPhone: string | null;
      contactEmail: string | null;
    };
    requirements: string | null;
    sessions: EventSessionItem[];
    ticketTypes: TicketType[];
  } | null>(null);
  const [apiLoadError, setApiLoadError] = useState(false);
  const numericRouteId = Number(id);
  const isApiRoute = Number.isSafeInteger(numericRouteId) && numericRouteId > 0;
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState<number | null>(null);
  const [paymentRegistrationId, setPaymentRegistrationId] = useState<number | null>(null);
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [paymentProofSent, setPaymentProofSent] = useState(false);

  useEffect(() => {
    setPaymentRegistrationId(null);
    setPaymentProofFile(null);
    setPaymentProofSent(false);
    setRegistrationMessage('');
    const numericId = Number(id);
    if (!Number.isSafeInteger(numericId) || numericId < 1) return;
    setApiDetail(null);
    setApiLoadError(false);
    let cancelled = false;
    void publicEventsApi
      .getEventDetail(numericId)
      .then(async (res) => {
        const { ticketTypes } = await publicEventsApi.listPublicTicketTypes(numericId)
          .catch(() => ({ ticketTypes: [] as TicketType[] }));
        if (!cancelled) {
          setApiDetail({
            item: mapApiEventToItem(res.event),
            event: {
              description: res.event.description,
              facilities: res.event.facilities,
              contactName: res.event.contactName,
              contactPhone: res.event.contactPhone,
              contactEmail: res.event.contactEmail,
            },
            requirements: res.event.requirements,
            sessions: res.sessions,
            ticketTypes,
          });
          setSelectedTicketTypeId(ticketTypes[0]?.id ?? null);
        }
      })
      .catch(() => {
        if (!cancelled) setApiLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const activeApiDetail = apiDetail && apiDetail.item.id === id ? apiDetail : null;
  const event = activeApiDetail?.item || EVENTS.find((e) => e.slug === id || e.id === id) || EVENTS[0];
  const relatedEvents = EVENTS.filter((e) => e.id !== event.id).slice(0, 3);

  const [activeTab, setActiveTab] = useState('tentang');
  const [saved, setSaved] = useState(false);
  const [registrationBusy, setRegistrationBusy] = useState(false);
  const [registrationMessage, setRegistrationMessage] = useState('');

  const registerForEvent = async () => {
    if (!user) {
      onOpenLogin();
      return;
    }
    if (!activeApiDetail) {
      setRegistrationMessage('Pendaftaran tersedia untuk kegiatan aktif yang tersimpan di server.');
      return;
    }
    setRegistrationBusy(true);
    setRegistrationMessage('');
    try {
      const result = await publicEventsApi.registerForEvent(
        Number(activeApiDetail.item.id), selectedTicketTypeId ?? undefined,
      );
      if (result.registration.paymentRequired) {
        setPaymentRegistrationId(result.registration.id);
        setPaymentProofSent(false);
        setRegistrationMessage(`Pendaftaran dicatat. Silakan unggah bukti pembayaran sebesar Rp ${result.registration.price.toLocaleString('id-ID')}.`);
      } else {
        setRegistrationMessage(`Pendaftaran berhasil. Kode tiket: ${result.registration.ticketCode}`);
      }
    } catch (error) {
      setRegistrationMessage(error instanceof Error ? error.message : 'Pendaftaran gagal. Coba lagi.');
    } finally {
      setRegistrationBusy(false);
    }
  };

  const uploadPaymentProof = async () => {
    if (!paymentRegistrationId || !paymentProofFile) return;
    setRegistrationBusy(true);
    setRegistrationMessage('');
    try {
      await publicEventsApi.uploadPaymentProof(paymentRegistrationId, paymentProofFile);
      setRegistrationMessage('Bukti pembayaran terkirim dan menunggu verifikasi Admin Ormawa.');
      setPaymentProofFile(null);
      setPaymentProofSent(true);
    } catch (error) {
      setRegistrationMessage(error instanceof Error ? error.message : 'Gagal mengunggah bukti pembayaran.');
    } finally {
      setRegistrationBusy(false);
    }
  };

  const refreshPaymentStatus = async () => {
    if (!paymentRegistrationId) return;
    setRegistrationBusy(true);
    try {
      const { payments } = await publicEventsApi.listMyRegistrationPayments(paymentRegistrationId);
      const latest = payments[0];
      if (!latest) {
        setPaymentProofSent(false);
        setRegistrationMessage('Belum ada bukti pembayaran. Silakan unggah bukti transfer.');
      } else if (latest.status === 'confirmed') {
        setPaymentProofSent(true);
        setRegistrationMessage('Pembayaran dikonfirmasi. Tiket Anda sudah aktif.');
      } else if (latest.status === 'rejected') {
        setPaymentProofSent(false);
        setRegistrationMessage(`Bukti ditolak${latest.notes ? `: ${latest.notes}` : '.'} Silakan unggah bukti baru.`);
      } else {
        setPaymentProofSent(true);
        setRegistrationMessage('Bukti pembayaran masih menunggu verifikasi Admin Ormawa.');
      }
    } catch (error) {
      setRegistrationMessage(error instanceof Error ? error.message : 'Gagal memeriksa status pembayaran.');
    } finally {
      setRegistrationBusy(false);
    }
  };

  const scrollToSection = (sectionId: string, tabKey: string) => {
    setActiveTab(tabKey);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const pct = Math.min(100, Math.round((event.quotaCurrent / event.quotaMax) * 100));

  if (isApiRoute && !activeApiDetail) {
    return (
      <main className="min-h-screen bg-[#f8f9ff] px-6 py-20 text-center">
        <h1 className="font-heading text-2xl font-bold text-[#002552]">
          {apiLoadError ? 'Detail kegiatan gagal dimuat' : 'Memuat detail kegiatan…'}
        </h1>
        <p className="mt-3 text-[#43474f]">
          {apiLoadError
            ? 'Periksa koneksi server, atau kegiatan ini belum tersedia untuk publik.'
            : 'Mohon tunggu sebentar.'}
        </p>
        <Link to="/jelajahi" className="mt-6 inline-block font-semibold text-[#005faf] hover:underline">
          Kembali ke daftar kegiatan
        </Link>
      </main>
    );
  }

  return (
    <div className="bg-[#f8f9ff] min-h-screen pb-14">
      {/* Top Academic Sub-bar & Breadcrumb */}
      <div className="bg-[#eff4ff]/80 border-b border-[#c4c6d1]/50">
        <div className="max-w-[1280px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <nav className="flex items-center gap-1.5 text-[#43474f]">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-[#005faf]">
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>
            <span>›</span>
            <Link to="/jelajahi" className="hover:text-[#005faf]">
              Jelajahi Kegiatan
            </Link>
            <span>›</span>
            <span className="font-semibold text-[#002552] truncate max-w-[260px]">
              {event.categoryLabel}
            </span>
          </nav>

          <Link
            to="/jelajahi"
            className="inline-flex items-center gap-1.5 text-[#005faf] font-semibold hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Jelajahi Kegiatan</span>
          </Link>
        </div>
      </div>

      {/* Main Hero Unit */}
      <section className="max-w-[1280px] mx-auto px-6 pt-6 pb-8">
        {/* Top Badges & Meta Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#e5eeff] text-[#005faf] text-[12px] font-semibold">
              {event.categoryLabel}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#62dd9e]/20 text-[#047857] text-[12px] font-semibold inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#10b981]" />
              {event.statusLabel}
            </span>
            <span className="px-3 py-1 rounded-full bg-white border border-[#c4c6d1]/60 text-[#002552] text-[12px] font-semibold inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#005faf]" />
              {event.skpiPoints} Poin SKPI Terverifikasi
            </span>
          </div>

          <div className="flex items-center gap-3 text-[12px] text-[#747780]">
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              {event.views || '1.248 Dilihat'}
            </span>
            <span>•</span>
            <span>ID: {event.eventCode || 'EVT-UISI-2025-042'}</span>
          </div>
        </div>

        {/* Main Title */}
        <div className="space-y-2 mb-6">
          <h1 className="font-heading font-bold text-[28px] sm:text-[34px] leading-[1.22] text-[#002552] max-w-[960px]">
            {event.title}
          </h1>
          <p className="text-[14px] text-[#43474f]">
            Diselenggarakan oleh <strong className="text-[#002552]">{event.organizer}</strong>{' '}
            kolaborasi bersama{' '}
            <strong className="text-[#002552]">Himpunan Mahasiswa Informatika (HIMAFORKA) UISI</strong>
          </p>
        </div>

        {/* Banner Imagery & Key Attributes Bento Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Hero Banner Image */}
          <div className="lg:col-span-8 relative rounded-2xl overflow-hidden shadow-md min-h-[300px] sm:min-h-[360px]">
            <img src={event.image} alt={event.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#002552]/90 via-[#002552]/30 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-white">
              <div className="space-y-1.5">
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#005faf] text-[11px] font-bold uppercase tracking-wider">
                  Sesi Terbimbing 6 Jam
                </span>
                <p className="font-heading font-bold text-[16px] sm:text-[18px]">
                  Fasilitas Komputer iMac &amp; Dual Monitor Lab C-204 dengan Lisensi Resmi Figma
                  Organization Campus
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 text-[12px]">
                <div className="text-[10px] text-white/80 uppercase font-semibold">
                  Format Pelaksanaan
                </div>
                <div className="font-semibold">Hybrid: Luring &amp; Daring Zoom</div>
              </div>
            </div>
          </div>

          {/* Right Quick Snapshot Cards */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-3">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-4 flex items-start gap-3.5 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#747780]">
                  Hari &amp; Tanggal
                </div>
                <div className="font-heading font-bold text-[15px] text-[#002552] mt-0.5">
                  {event.date}
                </div>
                <div className="text-[12px] text-[#43474f] mt-0.5">
                  {event.time} (6.5 Jam Pembelajaran)
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-4 flex items-start gap-3.5 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#747780]">
                  Lokasi Pelaksanaan
                </div>
                <div className="font-heading font-bold text-[15px] text-[#002552] mt-0.5">
                  {event.location}
                </div>
                <div className="text-[12px] text-[#43474f] mt-0.5">
                  Kampus A UISI, Kompleks PT Semen Indonesia Gresik
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-4 flex items-start gap-3.5 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#747780]">
                  Target Peserta
                </div>
                <div className="font-heading font-bold text-[15px] text-[#002552] mt-0.5">
                  {activeApiDetail ? 'Sesuai sasaran kegiatan' : event.audience}
                </div>
                <div className="text-[12px] text-[#43474f] mt-0.5">
                  Tersedia kuota hybrid 10 kursi umum non-UISI
                </div>
              </div>
            </div>

            <div className="bg-[#eff4ff] border border-[#d7e3ff] rounded-xl px-4 py-2.5 flex items-center justify-between text-[12px] font-semibold text-[#002552]">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#005faf]" />
                SKPI Otomatis Terhubung ke SIM-Aset
              </span>
              <Sparkles className="w-4 h-4 text-[#005faf]" />
            </div>
          </div>
        </div>
      </section>

      {/* Two Column Content Workspace (8 : 4) */}
      <section className="max-w-[1280px] mx-auto px-6 pb-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 8 COLUMNS */}
          <div className="lg:col-span-8 space-y-8">
            {/* Section Navigation Pills */}
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-2 flex flex-wrap gap-1.5 shadow-2xs sticky top-[88px] z-30">
              {[
                { id: 'sec-tentang', key: 'tentang', label: 'Tentang Kegiatan' },
                { id: 'sec-pemateri', key: 'pemateri', label: 'Pemateri & Rundown' },
                { id: 'sec-syarat', key: 'syarat', label: 'Persyaratan & Berkas' },
                { id: 'sec-fasilitas', key: 'fasilitas', label: 'Fasilitas & SKPI' },
                { id: 'sec-narahubung', key: 'narahubung', label: 'Narahubung' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => scrollToSection(tab.id, tab.key)}
                  className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
                    activeTab === tab.key
                      ? 'bg-[#163b70] text-white'
                      : 'text-[#43474f] hover:bg-[#eff4ff]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* 1. Tentang Kegiatan & Latar Belakang */}
            <div
              id="sec-tentang"
              className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-6 sm:p-7 space-y-6 shadow-2xs scroll-mt-36"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                  <FileCheck2 className="w-4 h-4" />
                </div>
                <h2 className="font-heading font-bold text-[20px] text-[#002552]">
                  Tentang Kegiatan &amp; Latar Belakang
                </h2>
              </div>

              <div className="space-y-3 text-[14px] leading-[23px] text-[#43474f]">
                <p>
                  Dalam lanskap industri digital yang bergerak eksponensial, keahlian merancang
                  produk digital yang berpusat pada pengguna (<em>User-Centered Design</em>) bukan
                  lagi sekadar nilai tambah, melainkan kompetensi esensial bagi calon sarjana
                  Universitas Internasional Semen Indonesia.
                </p>
                <p>
                  Peserta akan dipandu secara langsung melalui simulasi <em>Design Sprint</em>{' '}
                  adaptasi Google Ventures dalam skala ringkas — mulai dari memetakan{' '}
                  <em>problem statement</em>, melakukan wawancara pengguna cepat, membangun{' '}
                  <em>Information Architecture</em>, hingga menyusun <em>Interactive Prototype</em>{' '}
                  yang terukur.
                </p>
              </div>

              {/* Tujuan Pembelajaran Utama */}
              <div className="bg-[#f8f9ff] rounded-xl p-5 border border-[#c4c6d1]/50 space-y-3">
                <h3 className="font-heading font-bold text-[15px] text-[#002552]">
                  Tujuan Pembelajaran Utama
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      num: '01. Kerangka Berpikir',
                      desc: 'Memahami 5 tahap Design Thinking untuk memecahkan persoalan riil di lingkungan kampus dan industri.',
                    },
                    {
                      num: '02. Praktek Figma Pro',
                      desc: 'Menguasai Auto Layout 5.0, Variables, Design Tokens, dan Interactive Components berstandar enterprise.',
                    },
                    {
                      num: '03. Portofolio & SKPI',
                      desc: 'Menghasilkan 1 studi kasus UI/UX siap unggah di Behance/Dribbble dan klaim resmi 4 Poin SKPI.',
                    },
                  ].map((item) => (
                    <div
                      key={item.num}
                      className="bg-white rounded-xl p-3.5 border border-[#c4c6d1]/50 space-y-1"
                    >
                      <div className="font-heading font-bold text-[13px] text-[#005faf]">
                        {item.num}
                      </div>
                      <p className="text-[12px] leading-[18px] text-[#43474f]">{item.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Benefit & Luaran */}
              <div className="space-y-3">
                <h3 className="font-heading font-bold text-[15px] text-[#002552]">
                  Benefit &amp; Luaran yang Diperoleh Peserta
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      title: 'E-Sertifikat Resmi Kemahasiswaan',
                      desc: 'Bertandatangan Wakil Rektor III Bidang Kemahasiswaan UISI.',
                    },
                    {
                      title: `Poin SKPI Terakreditasi (${event.skpiPoints} Poin)`,
                      desc: 'Langsung tersinkronisasi ke basis data kelulusan akademik mahasiswa.',
                    },
                    {
                      title: 'Starter Kit & UI Design System',
                      desc: 'Akses template Figma premium, Icon Library, dan Checklist Heuristic Evaluation.',
                    },
                    {
                      title: 'Konsumsi & Merchandise Spesial',
                      desc: 'Makan siang, snack coffee break (peserta luring), dan sticker pack eksklusif.',
                    },
                  ].map((b) => (
                    <div
                      key={b.title}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/40"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-[13px] text-[#002552]">{b.title}</div>
                        <div className="text-[12px] text-[#43474f]">{b.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. Narasumber & Rundown */}
            <div
              id="sec-pemateri"
              className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-6 sm:p-7 space-y-6 shadow-2xs scroll-mt-36"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <h2 className="font-heading font-bold text-[20px] text-[#002552]">
                  Narasumber &amp; Instruktur Workshop
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    role: 'Keynote Trainer',
                    name: 'Andi Pratama, S.Kom.',
                    title: 'Lead Product Designer @ Fintech Unicorn',
                    bio: 'Alumni Sistem Informasi UISI yang telah berkarier lebih dari 7 tahun membangun produk perbankan digital di Asia Tenggara.',
                    tag: 'Ex-Tokopedia • Certified Google UX Sprint Master',
                  },
                  {
                    role: 'Co-Trainer & Fasilitator',
                    name: 'Dina Larasati',
                    title: 'Head of Creative & UI Specialist DIGMA UISI',
                    bio: 'Mahasiswa Berprestasi Bidang Desain Multimedia UISI 2024, Juara 1 Gemastik Divisi Desain Pengalaman Pengguna (UX Design).',
                    tag: 'Gold Medalist UI/UX National Competition 2024',
                  },
                ].map((speaker) => (
                  <div
                    key={speaker.name}
                    className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={avatarImg}
                        alt={speaker.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-xs"
                      />
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#005faf]">
                          {speaker.role}
                        </span>
                        <h4 className="font-heading font-bold text-[15px] text-[#002552]">
                          {speaker.name}
                        </h4>
                        <div className="text-[12px] text-[#43474f]">{speaker.title}</div>
                      </div>
                    </div>
                    <p className="text-[12px] leading-[18px] text-[#43474f]">{speaker.bio}</p>
                    <div className="px-2.5 py-1 rounded-md bg-[#e5eeff] text-[#005faf] text-[11px] font-semibold inline-block">
                      {speaker.tag}
                    </div>
                  </div>
                ))}
              </div>

              {/* Susunan Acara */}
              <div className="pt-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-[16px] text-[#002552]">
                    Susunan Acara &amp; Timeline Sesi
                  </h3>
                  <span className="text-[12px] font-semibold text-[#747780]">
                    Total Durasi: 6 Jam 30 Menit
                  </span>
                </div>

                <div className="space-y-2.5">
                  {(activeApiDetail && activeApiDetail.sessions.length > 0
                    ? activeApiDetail.sessions.map((s) => ({
                        time: formatWibTimeRange(s.startAt, s.endAt),
                        title: s.name,
                        desc: `Sesi terjadwal kegiatan ${event.title} di ${event.location}.`,
                      }))
                    : [
                        {
                          time: '08:30 - 09:00',
                          title: 'Registrasi Peserta & Setup Device Figma',
                          desc: 'Presensi QR barcode di Lab C-204, pembagian name tag, konfigurasi akses Figma Education Community UISI.',
                        },
                        {
                          time: '09:00 - 11:45',
                          title: 'Sesi 1: Problem Framing & Rapid Design Thinking Sprint',
                          desc: 'Studi kasus nyata: merancang solusi portal digital kampus. Praktik persona mapping dan user journey.',
                        },
                        {
                          time: '11:45 - 13:00',
                          title: 'ISHOMA & Networking Session Mahasiswa',
                          desc: 'Makan siang bersama di selasar Lab C, ibadah dzuhur di Masjid Kampus UISI, dan diskusi santai antar UKM.',
                        },
                        {
                          time: '13:00 - 14:45',
                          title: 'Sesi 2: Hands-on High-Fidelity UI Design & Smart Prototyping',
                          desc: 'Membangun clickable prototype di Figma, penerapan micro-interactions, responsive layout grid, dan Figma Variables.',
                        },
                        {
                          time: '14:45 - 15:30',
                          title: 'Showcase, Expert Critique & Penerbitan SKPI',
                          desc: 'Presentasi 3 karya prototype terbaik, pemberian feedback kurasi, dan pengesahan presensi SKPI.',
                        },
                      ]
                  ).map((sesi, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="font-heading font-bold text-[14px] text-[#002552]">
                          {sesi.title}
                        </div>
                        <div className="text-[12px] text-[#43474f]">{sesi.desc}</div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-white border border-[#c4c6d1]/60 text-[#005faf] text-[12px] font-bold shrink-0 self-start sm:self-center">
                        {sesi.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. Persyaratan & Ketentuan Peserta */}
            <div
              id="sec-syarat"
              className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-6 sm:p-7 space-y-4 shadow-2xs scroll-mt-36"
            >
              <h2 className="font-heading font-bold text-[20px] text-[#002552]">
                Persyaratan &amp; Ketentuan Peserta
              </h2>
              <div className="space-y-3">
                {[
                  {
                    no: '01',
                    title: 'Status Keaktifan Akademik UISI',
                    desc: 'Peserta berstatus mahasiswa aktif UISI semester 1 sampai 8 dari seluruh fakultas. Nomor Induk Mahasiswa (NIM) wajib diverifikasi via Single Sign-On (SSO) SIKAT ORMAWA.',
                  },
                  {
                    no: '02',
                    title: 'Kebutuhan Perangkat Keras & Lunak',
                    desc: 'Meskipun komputer Lab C-204 tersedia, peserta dianjurkan membawa laptop pribadi yang telah terpasang browser terbaru dan akun Figma gratis dengan email institusi (@student.uisi.ac.id).',
                  },
                  {
                    no: '03',
                    title: 'Kewajiban Pengisian Post-Test & Evaluasi',
                    desc: 'E-Sertifikat dan poin SKPI akan diterbitkan otomatis pada akun SIKAT ORMAWA maksimal 2×24 jam setelah peserta mengisi kuesioner evaluasi kepuasan kegiatan.',
                  },
                ].map((req) => (
                  <div
                    key={req.no}
                    className="flex items-start gap-4 p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50"
                  >
                    <div className="w-8 h-8 rounded-lg bg-[#163b70] text-white font-heading font-bold text-[13px] flex items-center justify-center shrink-0">
                      {req.no}
                    </div>
                    <div>
                      <h4 className="font-heading font-bold text-[14px] text-[#002552]">
                        {req.title}
                      </h4>
                      <p className="text-[13px] leading-[20px] text-[#43474f] mt-0.5">{req.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              id="sec-fasilitas"
              className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-6 sm:p-7 space-y-5 shadow-2xs scroll-mt-36"
            >
              <h2 className="font-heading font-bold text-[20px] text-[#002552]">
                Lokasi &amp; Fasilitas Pelaksanaan
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="font-heading font-bold text-[14px] text-[#002552]">
                    Peta Lokasi Kampus A UISI
                  </h3>
                  <p className="text-[12.5px] text-[#43474f]">
                    Laboratorium Komputer C-204 berada di Lantai 2 Gedung C Kampus A UISI (Kompleks
                    Pabrik Semen Gresik Bersejarah).
                  </p>
                  <div className="h-44 rounded-xl bg-gradient-to-br from-[#e5eeff] to-[#d7e3ff] border border-[#c4c6d1]/70 flex flex-col items-center justify-center p-4 text-center">
                    <div className="w-10 h-10 rounded-full bg-[#163b70] text-white flex items-center justify-center mb-2 shadow-md">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="font-heading font-bold text-[14px] text-[#002552]">
                      Gedung C, Lab C-204 UISI
                    </div>
                    <div className="text-[12px] text-[#43474f]">Jl. Veteran, Kebomas, Gresik</div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-heading font-bold text-[14px] text-[#002552]">
                    Daftar Fasilitas Peserta Luring
                  </h3>
                  <ul className="space-y-2.5 text-[13px] text-[#43474f]">
                    <li className="flex items-center gap-2.5">
                      <Wifi className="w-4 h-4 text-[#005faf]" />
                      <span>High-Speed Campus WiFi dedicated 100 Mbps</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Zap className="w-4 h-4 text-[#005faf]" />
                      <span>Power Outlet / Stopkontak di Setiap Meja Peserta</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Wind className="w-4 h-4 text-[#005faf]" />
                      <span>Ruangan Full AC Berstandar Ergonomis</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Coffee className="w-4 h-4 text-[#005faf]" />
                      <span>Paket Snack Box, Coffee Station, &amp; Makan Siang</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Video className="w-4 h-4 text-[#005faf]" />
                      <span>Sesi Rekaman Cloud Recording Full HD</span>
                    </li>
                  </ul>

                  <div className="p-3.5 rounded-xl bg-[#eff4ff] border border-[#d7e3ff] text-[12px]">
                    <div className="font-bold text-[#002552]">SKPI Terkreditasi Resmi</div>
                    <div className="text-[#43474f] mt-0.5">
                      Sesuai SK Rektor No. 048/UISI/KEM/2024 tentang Bobot Kegiatan Kemahasiswaan.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              id="sec-narahubung"
              className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-6 sm:p-7 space-y-4 shadow-2xs scroll-mt-36"
            >
              <h2 className="font-heading font-bold text-[20px] text-[#002552]">
                Narahubung &amp; Dukungan Panitia
              </h2>
              <p className="text-[13px] text-[#43474f]">
                Memiliki pertanyaan seputar pendaftaran, metode pembayaran, atau konfirmasi kuota?
                Silakan hubungi pengurus resmi melalui kanal di bawah ini:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 space-y-1">
                  <MessageCircle className="w-5 h-5 text-[#10b981] mb-1" />
                  <div className="font-heading font-bold text-[13px] text-[#002552]">
                    WhatsApp Admin DIGMA
                  </div>
                  <div className="text-[12px] font-semibold text-[#005faf]">
                    +62 812-3456-7890 (Rayhan)
                  </div>
                  <div className="text-[11px] text-[#747780]">Respon Cepat (08.00 - 20.00 WIB)</div>
                </div>
                <div className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 space-y-1">
                  <Camera className="w-5 h-5 text-pink-600 mb-1" />
                  <div className="font-heading font-bold text-[13px] text-[#002552]">
                    Instagram Resmi
                  </div>
                  <div className="text-[12px] font-semibold text-[#005faf]">@digma.uisi</div>
                  <div className="text-[11px] text-[#747780]">Update Info &amp; Teaser Workshop</div>
                </div>
                <div className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 space-y-1">
                  <Mail className="w-5 h-5 text-[#005faf] mb-1" />
                  <div className="font-heading font-bold text-[13px] text-[#002552]">
                    Email Kemahasiswaan
                  </div>
                  <div className="text-[12px] font-semibold text-[#005faf]">
                    digma@student.uisi.ac.id
                  </div>
                  <div className="text-[11px] text-[#747780]">Surat Dispensasi Kuliah</div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT 4 COLUMNS: STICKY SIDEBAR */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-[88px]">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-6 shadow-md space-y-5">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#62dd9e]/20 text-[#047857] text-[11px] font-bold mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Harga Mahasiswa UISI • Subsidi Ormawa
                </span>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-heading font-extrabold text-[30px] text-[#002552]">
                    {event.priceLabel}
                  </span>
                  {event.priceOriginal && (
                    <span className="text-[14px] text-[#747780] line-through">
                      {event.priceOriginal}
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#43474f] mt-1">
                  Tercakup sertifikat cetak/digital, konsumsi, dan akses lisensi tools.
                </p>
              </div>

              {/* Capacity Box */}
              <div className="bg-[#f8f9ff] rounded-xl p-4 border border-[#c4c6d1]/50 space-y-2">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-[#002552]">{event.quotaLabel}</span>
                  <span className="font-bold text-[#005faf]">{event.quotaStatusText}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#e5eeff] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#005faf]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#747780]">
                  <span>{event.quotaCurrent} Mahasiswa Terdaftar</span>
                  <span>Tersedia {pct}%</span>
                </div>
              </div>

              {/* Warning Deadline */}
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-[12px] text-amber-900">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Periode Registrasi Ditutup:</div>
                  <div>24 April 2025 (H-2 Sebelum Pelaksanaan)</div>
                </div>
              </div>

              {/* Register CTA */}
              {activeApiDetail && activeApiDetail.ticketTypes.length > 1 && (
                <label className="block text-[12px] font-semibold text-[#002552]">
                  Jenis tiket
                  <select
                    value={selectedTicketTypeId ?? ''}
                    onChange={(e) => setSelectedTicketTypeId(e.target.value ? Number(e.target.value) : null)}
                    className="mt-1 w-full rounded-xl border border-[#c4c6d1] bg-white px-3 py-2.5 text-[13px]"
                  >
                    {activeApiDetail.ticketTypes.map((ticket) => (
                      <option key={ticket.id ?? 'default'} value={ticket.id ?? ''}>
                        {ticket.name} — {Number(ticket.price) > 0 ? `Rp ${Number(ticket.price).toLocaleString('id-ID')}` : 'Gratis'}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                type="button"
                onClick={registerForEvent}
                disabled={registrationBusy}
                className="w-full py-3.5 rounded-xl bg-[#163b70] hover:bg-[#002552] disabled:opacity-60 text-white text-center font-semibold text-[14px]"
              >
                {registrationBusy ? 'Memproses pendaftaran…' : user ? 'Daftar Kegiatan' : 'Masuk untuk Mendaftar'}
              </button>
              {registrationMessage && (
                <p role="status" className="text-center text-[12px] text-[#163b70]">
                  {registrationMessage}
                </p>
              )}
              {paymentRegistrationId && !paymentProofSent && (
                <div className="space-y-2 rounded-xl border border-[#c4c6d1] bg-white p-3">
                  <label className="block text-[12px] font-semibold text-[#002552]">
                    Bukti pembayaran (PDF, JPG, PNG, WebP; maks. 10 MB)
                    <input
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      onChange={(e) => setPaymentProofFile(e.target.files?.[0] ?? null)}
                      className="mt-1 block w-full text-[12px]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={uploadPaymentProof}
                    disabled={!paymentProofFile || registrationBusy}
                    className="w-full rounded-lg bg-[#005faf] px-3 py-2 text-[13px] font-semibold text-white disabled:opacity-50"
                  >
                    {registrationBusy ? 'Mengirim…' : 'Kirim Bukti Pembayaran'}
                  </button>
                </div>
              )}
              {paymentRegistrationId && paymentProofSent && (
                <div className="space-y-2">
                  <p className="rounded-xl bg-emerald-50 p-3 text-center text-[12px] text-emerald-800">
                    {registrationMessage || 'Bukti sudah dikirim. Tiket aktif setelah pembayaran disetujui.'}
                  </p>
                  <button type="button" onClick={refreshPaymentStatus} disabled={registrationBusy}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[12px] font-semibold disabled:opacity-50">
                    Periksa status pembayaran
                  </button>
                </div>
              )}
              {paymentRegistrationId && !paymentProofSent && (
                <button type="button" onClick={refreshPaymentStatus} disabled={registrationBusy}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-[12px] font-semibold disabled:opacity-50">
                  Periksa status pembayaran
                </button>
              )}

              <div className="text-center text-[11px] text-[#747780]">
                {activeApiDetail ? 'Data kegiatan terhubung ke server' : 'Data kegiatan ini masih contoh tampilan'}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/kalender"
                  className="py-2 rounded-xl border border-[#c4c6d1] hover:bg-[#eff4ff] text-[#002552] text-[13px] font-semibold flex items-center justify-center gap-1.5"
                >
                  <Calendar className="w-4 h-4 text-[#005faf]" />
                  <span>Kalender</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setSaved(!saved)}
                  className="py-2 rounded-xl border border-[#c4c6d1] hover:bg-[#eff4ff] text-[#002552] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {saved ? (
                    <>
                      <Bookmark className="w-4 h-4 text-[#005faf] fill-[#005faf]" />
                      <span>Tersimpan</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-[#005faf]" />
                      <span>Bagikan</span>
                    </>
                  )}
                </button>
              </div>

              {/* Ketentuan Administrasi */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h4 className="font-heading font-bold text-[13px] text-[#002552]">
                  Ketentuan Administrasi
                </h4>
                <ul className="space-y-2 text-[12px] text-[#43474f]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#005faf] shrink-0 mt-0.5" />
                    <span>Pembayaran via Transfer Bank / QRIS dikonfirmasi otomatis.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-[#005faf] shrink-0 mt-0.5" />
                    <span>Batas pembatalan pendaftaran maksimal H-3 sebelum kegiatan dimulai.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#005faf] shrink-0 mt-0.5" />
                    <span>Sinkronisasi otomatis ke SKPI Bagian Kemahasiswaan UISI.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Help Box */}
            <div className="bg-[#eff4ff] rounded-2xl border border-[#d7e3ff] p-5 space-y-2">
              <h4 className="font-heading font-bold text-[14px] text-[#002552]">
                Butuh Bantuan Akses SSO UISI?
              </h4>
              <p className="text-[12px] text-[#43474f]">
                Jika NIM tidak terdeteksi aktif atau mengalami kendala saat sinkronisasi profil,
                hubungi Layanan Helpdesk Kemahasiswaan UISI.
              </p>
              <div className="flex items-center justify-between pt-1 text-[12px]">
                <span className="text-[#747780]">Gedung Rektorat Lt. 1</span>
                <span className="font-semibold text-[#005faf] inline-flex items-center gap-1">
                  Bantuan Teknis <ExternalLink className="w-3 h-3" />
                </span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Bottom Recommendations */}
      <section className="max-w-[1280px] mx-auto px-6">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-[11px] font-bold tracking-[1px] text-[#005faf] uppercase mb-1">
              Eksplorasi Agenda Kampus
            </div>
            <h2 className="font-heading font-bold text-[24px] text-[#002552]">
              Kegiatan Ormawa Lainnya yang Mungkin Kamu Sukai
            </h2>
          </div>
          <Link
            to="/jelajahi"
            className="text-[13px] font-semibold text-[#005faf] hover:underline shrink-0"
          >
            Lihat Semua Kegiatan ›
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {relatedEvents.map((rel) => (
            <div
              key={rel.id}
              className="bg-white rounded-2xl border border-[#c4c6d1]/70 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
            >
              <div className="relative h-44 overflow-hidden">
                <img src={rel.image} alt={rel.title} className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#002552]/85 text-white text-[11px] font-semibold">
                  {rel.categoryLabel}
                </span>
                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-white/95 text-[#047857] text-[11px] font-bold">
                  SKPI {rel.skpiPoints} Poin
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-[#005faf]">
                    {rel.organizerShort}
                  </div>
                  <h3 className="font-heading font-bold text-[15px] text-[#002552] mt-1 line-clamp-2">
                    {rel.title}
                  </h3>
                  <p className="text-[12px] text-[#43474f] mt-1.5 line-clamp-2">
                    {rel.description}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[12px]">
                  <span className="text-[#747780] inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" /> {rel.date}
                  </span>
                  <Link
                    to={`/kegiatan/${rel.slug}`}
                    className="font-semibold text-[#005faf] hover:underline"
                  >
                    Detail →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
