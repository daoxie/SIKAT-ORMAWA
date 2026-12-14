import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Users,
  Award,
  Sparkles,
  BookOpen,
  Wrench,
  Trophy,
  HeartHandshake,
  Activity,
  Palette,
  Clock,
  MapPin,
  Download,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Settings,
} from 'lucide-react';
import heroCampusImg from '../assets/images/hero-campus.png';
import { EVENTS, CATEGORY_CARDS, type EventItem, mapApiEventToItem } from '../data/events';
import { publicEventsApi } from '../api/client';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Seminar: <BookOpen className="w-5 h-5" />,
  Workshop: <Wrench className="w-5 h-5" />,
  Kompetisi: <Trophy className="w-5 h-5" />,
  Pengabdian: <HeartHandshake className="w-5 h-5" />,
  Olahraga: <Activity className="w-5 h-5" />,
  'Seni & Musik': <Palette className="w-5 h-5" />,
};

export default function BerandaPublik() {
  const [activeFilter, setActiveFilter] = useState<'semua' | 'buka' | 'segera' | 'gratis'>('semua');
  const [apiEvents, setApiEvents] = useState<EventItem[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    void publicEventsApi
      .listEvents({ page: 1, pageSize: 8 })
      .then((res) => {
        if (!cancelled && res.events.length > 0) {
          setApiEvents(res.events.map(mapApiEventToItem));
        }
      })
      .catch(() => {
        // Fallback to EVENTS sample data when backend is offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const sourceEvents = apiEvents && apiEvents.length > 0 ? apiEvents : EVENTS;

  const filteredEvents = sourceEvents.slice(0, 4).filter((ev) => {
    if (activeFilter === 'semua') return true;
    if (activeFilter === 'buka') return ev.status === 'buka';
    if (activeFilter === 'segera') return ev.status === 'segera' || ev.statusLabel.includes('Segera');
    if (activeFilter === 'gratis') return ev.isFree;
    return true;
  });

  const displayEvents = filteredEvents.length > 0 ? filteredEvents : sourceEvents.slice(0, 4);

  // Mini calendar grid (Maret - April 2025) matching screenshot
  const calendarWeeks = [
    [
      { d: '24', muted: true },
      { d: '25', muted: true },
      { d: '26', muted: true },
      { d: '27', muted: false },
      { d: '28', active: 'blue', dot: true },
      { d: '29', muted: false },
      { d: '30', muted: false },
    ],
    [
      { d: '31', muted: true },
      { d: '01', muted: false },
      { d: '02', muted: false },
      { d: '03', muted: false },
      { d: '04', muted: false },
      { d: '05', active: 'navy', dot: true },
      { d: '06', muted: false },
    ],
    [
      { d: '07', muted: false },
      { d: '08', muted: false },
      { d: '09', muted: false },
      { d: '10', muted: false },
      { d: '11', muted: false },
      { d: '12', active: 'light', dot: 'red' },
      { d: '13', muted: false },
    ],
    [
      { d: '14', muted: false },
      { d: '15', muted: false },
      { d: '16', muted: false },
      { d: '17', muted: false },
      { d: '18', muted: false },
      { d: '19', active: 'green', dot: true },
      { d: '20', muted: false },
    ],
  ];

  const upcomingAgenda = [
    {
      day: '28',
      month: 'MAR',
      org: 'HIMAFORKA UISI',
      title: 'Tech Innovation Summit 2025',
      loc: 'Auditorium Kampus B',
      time: '08:30 WIB',
      slug: 'seminar-nasional-ai-cloud',
      badgeBg: 'bg-[#eff4ff] text-[#005faf]',
    },
    {
      day: '05',
      month: 'APR',
      org: 'DIGMA UISI',
      title: 'Creative UI/UX & Product Sprint',
      loc: 'Lab Komputer C-204',
      time: '09:00 WIB',
      slug: 'workshop-uiux-sprint',
      badgeBg: 'bg-[#eff4ff] text-[#005faf]',
    },
    {
      day: '12',
      month: 'APR',
      org: 'UKM Olahraga UISI',
      title: 'Opening Ceremony Rektor Cup 2025',
      loc: 'Gelora Semen Gresik',
      time: '14:00 WIB',
      slug: 'uisi-futsal-championship',
      badgeBg: 'bg-[#eff4ff] text-[#005faf]',
    },
    {
      day: '19',
      month: 'APR',
      org: 'BEM UISI',
      title: 'Pelepasan Bakti Sosial Bina Desa',
      loc: 'Plaza Utama Kampus B',
      time: '07:00 WIB',
      slug: 'ekspedisi-desa-pesisir-gresik',
      badgeBg: 'bg-[#62dd9e]/20 text-[#047857]',
    },
  ];

  return (
    <div className="bg-[#f8f9ff] overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#eff4ff]/80 via-[#f8f9ff] to-[#f8f9ff] pt-10 pb-14">
        {/* Ambient Glow */}
        <div className="pointer-events-none absolute -top-32 -left-20 w-96 h-96 rounded-full bg-[#5da2fd]/15 blur-3xl" />
        <div className="pointer-events-none absolute top-10 right-0 w-[460px] h-[460px] rounded-full bg-[#d7e3ff]/40 blur-3xl" />

        <div className="max-w-[1280px] mx-auto px-6 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#e5eeff] border border-[#c4c6d1]/50 text-[#005faf] text-[12px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Portal Resmi Kegiatan Mahasiswa UISI</span>
              </div>

              <h1 className="font-heading font-extrabold text-[36px] sm:text-[44px] leading-[1.18] tracking-[-0.9px] text-[#002552]">
                Temukan dan Ikuti Kegiatan Ormawa UISI
              </h1>

              <p className="text-[16px] leading-[26px] text-[#43474f] max-w-[560px]">
                Satu platform untuk menemukan informasi terverifikasi, mendaftar kegiatan, dan
                mengumpulkan poin SKPI bersama seluruh organisasi mahasiswa Universitas
                Internasional Semen Indonesia.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to="/jelajahi"
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-[10px] bg-[#163b70] hover:bg-[#002552] text-white font-semibold text-[14px] shadow-md shadow-[#163b70]/15 transition-all"
                >
                  <span>Jelajahi Kegiatan</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/kalender"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-[10px] bg-white hover:bg-[#eff4ff] text-[#002552] border border-[#c4c6d1] font-semibold text-[14px] shadow-xs transition-all"
                >
                  <Calendar className="w-4 h-4 text-[#005faf]" />
                  <span>Lihat Kalender</span>
                </Link>
              </div>

              {/* Live Stats Bar */}
              <div className="mt-8 bg-white/90 backdrop-blur-sm rounded-2xl border border-[#c4c6d1]/60 shadow-sm px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-heading font-bold text-[18px] text-[#002552] leading-tight">
                      45+
                    </div>
                    <div className="text-[12px] text-[#43474f]">Ormawa Aktif</div>
                  </div>
                </div>

                <div className="hidden sm:block w-px h-8 bg-[#c4c6d1]/60" />

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-heading font-bold text-[18px] text-[#002552] leading-tight">
                      120+
                    </div>
                    <div className="text-[12px] text-[#43474f]">Kegiatan Terlaksana</div>
                  </div>
                </div>

                <div className="hidden sm:block w-px h-8 bg-[#c4c6d1]/60" />

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#62dd9e]/20 text-[#047857] flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-heading font-bold text-[18px] text-[#002552] leading-tight">
                      3.200+
                    </div>
                    <div className="text-[12px] text-[#43474f]">Mahasiswa Terlibat</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Visual Academic Showcase */}
            <div className="lg:col-span-5 relative mt-4 lg:mt-0">
              {/* Decorative Floating Badge Top Right */}
              <div className="absolute -top-4 right-3 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#002552] text-white text-[12px] font-semibold shadow-lg">
                <Settings className="w-4 h-4 text-[#62dd9e]" />
                <span>SKPI Otomatis</span>
              </div>

              {/* Main Campus Card */}
              <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 shadow-xl overflow-hidden">
                <div className="h-[290px] w-full overflow-hidden">
                  <img
                    src={heroCampusImg}
                    alt="Kegiatan Mahasiswa UISI"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#eff4ff] text-[#005faf] text-[11px] font-semibold">
                      Kampus UISI Gresik
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#43474f] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#005faf]" />
                      Terverifikasi BEM &amp; DPM
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-[18px] text-[#002552]">
                    Ruang Kolaborasi &amp; Prestasi Mahasiswa
                  </h3>
                  <p className="text-[13px] leading-[20px] text-[#43474f]">
                    Menghubungkan Himpunan Mahasiswa Departemen, UKM Seni, Penalaran, dan Olahraga
                    ke dalam satu ekosistem kegiatan terintegrasi.
                  </p>
                </div>
              </div>

              {/* Floating Live Activity Preview Card */}
              <div className="sm:absolute sm:-left-8 sm:bottom-6 z-20 mt-4 sm:mt-0 w-full sm:w-[220px] bg-white rounded-xl border border-[#c4c6d1]/70 shadow-xl p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] animate-pulse" />
                  <span className="text-[10px] font-bold tracking-wider text-[#047857] uppercase">
                    Sedang Berlangsung
                  </span>
                </div>
                <div className="font-heading font-bold text-[14px] text-[#002552]">
                  UISI TechnoFest 2025
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 text-[#43474f]">
                    <Users className="w-3.5 h-3.5" />
                    240 Peserta
                  </span>
                  <Link
                    to="/kegiatan/seminar-nasional-ai-cloud"
                    className="text-[#005faf] font-semibold hover:underline"
                  >
                    Buka Akses
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SECTION KATEGORI KEGIATAN */}
      <section className="py-12 bg-white border-y border-[#c4c6d1]/40">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
            <div>
              <div className="text-[11px] font-bold tracking-[1px] text-[#005faf] uppercase mb-1">
                Klasifikasi Ormawa
              </div>
              <h2 className="font-heading font-bold text-[26px] text-[#002552]">
                Kategori Kegiatan
              </h2>
              <p className="text-[14px] text-[#43474f] mt-1">
                Eksplorasi beragam aktivitas sesuai minat, bakat, dan kompetensimu
              </p>
            </div>
            <span className="text-[12px] font-semibold text-[#747780]">
              Total 6 Kluster Kegiatan Mahasiswa Aktif
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {CATEGORY_CARDS.map((cat) => (
              <Link
                key={cat.id}
                to={`/jelajahi?kategori=${encodeURIComponent(cat.id)}`}
                className="group bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/60 hover:border-[#005faf]/40 rounded-2xl p-5 transition-all flex flex-col justify-between gap-5 shadow-2xs hover:shadow-md"
              >
                <div
                  className={`w-11 h-11 rounded-xl ${cat.iconBg} ${cat.iconColor} flex items-center justify-center group-hover:scale-105 transition-transform`}
                >
                  {CATEGORY_ICONS[cat.id]}
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#005faf]">{cat.count}</div>
                  <div className="font-heading font-bold text-[15px] text-[#002552] mt-0.5">
                    {cat.title}
                  </div>
                  <div className="text-[12px] text-[#43474f] mt-0.5">{cat.subtitle}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. SECTION KEGIATAN ORMAWA TERBARU */}
      <section className="py-14">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
            <div>
              <div className="text-[11px] font-bold tracking-[1px] text-[#005faf] uppercase mb-1">
                Agenda Kampus Pilihan
              </div>
              <h2 className="font-heading font-bold text-[26px] text-[#002552]">
                Kegiatan Ormawa Terbaru
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'semua', label: 'Semua' },
                { key: 'buka', label: 'Pendaftaran Buka' },
                { key: 'segera', label: 'Segera Hadir' },
                { key: 'gratis', label: 'Gratis' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveFilter(tab.key as typeof activeFilter)}
                  className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                    activeFilter === tab.key
                      ? 'bg-[#002552] text-white'
                      : 'bg-white text-[#43474f] border border-[#c4c6d1]/70 hover:bg-[#eff4ff]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <Link
                to="/jelajahi"
                className="ml-2 inline-flex items-center gap-1 text-[13px] font-semibold text-[#005faf] hover:underline"
              >
                <span>Lihat Semua (32)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* 4 Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {displayEvents.map((ev) => (
              <div
                key={ev.id}
                className="bg-white rounded-2xl border border-[#c4c6d1]/70 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
              >
                <div className="relative h-[168px] overflow-hidden">
                  <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#002552]/85 backdrop-blur-xs text-white text-[11px] font-semibold">
                    {ev.categoryLabel}
                  </span>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-[#047857] text-[11px] font-semibold flex items-center gap-1 shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                    Buka
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-[#005faf] truncate">
                      {ev.organizer}
                    </div>
                    <h3 className="font-heading font-bold text-[15px] leading-[21px] text-[#002552] line-clamp-2">
                      {ev.title}
                    </h3>
                    <div className="space-y-1 text-[12px] text-[#43474f] pt-1">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#747780] shrink-0" />
                        <span className="truncate">
                          {ev.date} • {ev.time}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#747780] shrink-0" />
                        <span className="truncate">{ev.location}</span>
                      </div>
                    </div>
                    <div className="pt-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-[#eff4ff] text-[#005faf] text-[11px] font-semibold">
                        {ev.quotaStatusText}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-[#747780]">Biaya</div>
                      <div className="text-[13px] font-bold text-[#047857]">
                        {ev.isFree ? `${ev.priceLabel}` : ev.priceLabel}
                      </div>
                    </div>
                    <Link
                      to={`/kegiatan/${ev.slug}`}
                      className="px-3.5 py-1.5 rounded-lg bg-[#eff4ff] hover:bg-[#163b70] text-[#002552] hover:text-white text-[12px] font-semibold transition-colors"
                    >
                      Detail
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SECTION KALENDER KEGIATAN KAMPUS */}
      <section className="py-12 bg-white border-y border-[#c4c6d1]/40">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="mb-8">
            <div className="text-[11px] font-bold tracking-[1px] text-[#005faf] uppercase mb-1">
              Sinkronisasi Jadwal Mahasiswa
            </div>
            <h2 className="font-heading font-bold text-[26px] text-[#002552]">
              Kalender Kegiatan Kampus
            </h2>
            <p className="text-[14px] text-[#43474f] mt-1">
              Pantau jadwal pelaksanaan agenda organisasi mahasiswa agar tidak bentrok dengan jadwal
              perkuliahanmu.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Mini Calendar */}
            <div className="lg:col-span-5 bg-[#f8f9ff] rounded-2xl border border-[#c4c6d1]/70 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-heading font-bold text-[16px] text-[#002552]">
                  <Calendar className="w-5 h-5 text-[#005faf]" />
                  <span>Maret - April 2025</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="w-8 h-8 rounded-lg bg-white border border-[#c4c6d1]/70 flex items-center justify-center text-[#43474f] hover:bg-[#eff4ff] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    className="w-8 h-8 rounded-lg bg-white border border-[#c4c6d1]/70 flex items-center justify-center text-[#43474f] hover:bg-[#eff4ff] cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#747780]">
                {['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'].map((day) => (
                  <div key={day} className="py-1">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center">
                {calendarWeeks.flat().map((cell, idx) => {
                  let style = 'bg-white text-[#002552] hover:bg-[#eff4ff]';
                  if (cell.muted) style = 'bg-transparent text-[#747780]/50';
                  if (cell.active === 'blue') style = 'bg-[#005faf] text-white font-bold shadow-xs';
                  if (cell.active === 'navy') style = 'bg-[#002552] text-white font-bold shadow-xs';
                  if (cell.active === 'light')
                    style = 'bg-[#e5eeff] text-[#002552] font-bold border border-[#005faf]/30';
                  if (cell.active === 'green')
                    style = 'bg-[#62dd9e] text-[#002552] font-bold shadow-xs';

                  return (
                    <div
                      key={idx}
                      className={`relative h-10 rounded-lg flex items-center justify-center text-[13px] transition-colors ${style}`}
                    >
                      <span>{cell.d}</span>
                      {cell.dot && (
                        <span
                          className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
                            cell.dot === 'red' ? 'bg-red-500' : 'bg-white'
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#43474f] pt-2 border-t border-[#c4c6d1]/50">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#005faf]" /> Seminar/Webinar
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#002552]" /> Workshop
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-red-500" /> Kompetisi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#10b981]" /> Pengabdian
                </span>
              </div>

              <Link
                to="/kalender"
                className="w-full py-2.5 rounded-xl bg-[#e5eeff] hover:bg-[#d7e3ff] text-[#002552] font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-[#005faf]" />
                <span>Unduh Kalender Kegiatan Ormawa (PDF)</span>
              </Link>
            </div>

            {/* Right: Upcoming Agenda List */}
            <div className="lg:col-span-7 space-y-3.5">
              {upcomingAgenda.map((item, idx) => (
                <Link
                  key={idx}
                  to={`/kegiatan/${item.slug}`}
                  className="bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/70 rounded-2xl p-4 flex items-center justify-between gap-4 transition-all group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-14 h-14 rounded-xl ${item.badgeBg} flex flex-col items-center justify-center shrink-0`}
                    >
                      <span className="font-heading font-bold text-[18px] leading-none">
                        {item.day}
                      </span>
                      <span className="text-[10px] font-bold uppercase mt-1">{item.month}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#005faf] uppercase tracking-wide">
                        {item.org}
                      </div>
                      <h4 className="font-heading font-bold text-[16px] text-[#002552] group-hover:text-[#005faf] truncate transition-colors">
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-1.5 text-[12px] text-[#43474f] mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#747780]" />
                        <span>{item.loc}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[12px] font-semibold text-[#747780] shrink-0 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{item.time}</span>
                  </div>
                </Link>
              ))}

              <Link
                to="/kalender"
                className="w-full py-3 rounded-xl bg-white hover:bg-[#eff4ff] border border-[#c4c6d1] text-[#002552] font-semibold text-[14px] flex items-center justify-center gap-2 transition-colors mt-2"
              >
                <Calendar className="w-4 h-4 text-[#005faf]" />
                <span>Lihat Kalender Lengkap Ormawa UISI</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SECTION AJAKAN / BANNER CTA */}
      <section className="py-14">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#002552] via-[#103263] to-[#163b70] p-8 sm:p-12 text-white shadow-xl">
            <div className="pointer-events-none absolute -right-20 -top-20 w-80 h-80 rounded-full bg-[#5da2fd]/15 blur-3xl" />

            <div className="relative max-w-[740px] space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#9bc5ff] text-[12px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#62dd9e]" />
                <span>Akselerasi Portofolio Kemahasiswaan UISI</span>
              </div>

              <h2 className="font-heading font-bold text-[28px] sm:text-[34px] leading-[1.2] tracking-tight">
                Jangan Lewatkan Kegiatan Menarik di UISI
              </h2>

              <p className="text-[15px] leading-[24px] text-white/80">
                Temukan kegiatan yang sesuai dengan minat dan bakatmu, kumpulkan poin SKPI (Surat
                Keterangan Pendamping Ijazah), dan perluas jejaring organisasi mahasiswa se-kampus.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to="/jelajahi"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#005faf] hover:bg-[#0b70c7] text-white font-semibold text-[14px] shadow-md transition-colors"
                >
                  <span>Temukan Kegiatan Sekarang</span>
                  <Compass className="w-4 h-4" />
                </Link>
                <Link
                  to="/kegiatan/workshop-uiux-sprint"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-[14px] transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>Panduan Pendaftaran Ormawa</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-4 text-[12px] text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#62dd9e]" /> Verifikasi SKPI Resmi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#62dd9e]" /> Pendaftaran Cepat &amp;
                  Transparan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#62dd9e]" /> Sertifikat Digital
                  Terintegrasi
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
