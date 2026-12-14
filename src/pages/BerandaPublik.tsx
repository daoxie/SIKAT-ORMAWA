import { useEffect, useMemo, useState } from 'react';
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
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Settings,
} from 'lucide-react';
import heroCampusImg from '../assets/images/hero-campus.png';
import { CATEGORY_CARDS, type EventItem, mapApiEventToItem } from '../data/events';
import { type CalendarEventItem, publicEventsApi } from '../api/client';
import { formatWibTimeRange } from '../data/events';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Seminar: <BookOpen className="w-5 h-5" />,
  Workshop: <Wrench className="w-5 h-5" />,
  Kompetisi: <Trophy className="w-5 h-5" />,
  Pengabdian: <HeartHandshake className="w-5 h-5" />,
  Olahraga: <Activity className="w-5 h-5" />,
  'Seni & Musik': <Palette className="w-5 h-5" />,
};

function calendarDotColor(category: string | null) {
  const value = category?.toLowerCase() ?? '';
  if (value.includes('workshop') || value.includes('pelatihan')) return 'bg-[#002552]';
  if (value.includes('kompetisi') || value.includes('lomba')) return 'bg-red-500';
  if (value.includes('pengabdian')) return 'bg-[#10b981]';
  return 'bg-[#005faf]';
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function BerandaPublik() {
  const [activeFilter, setActiveFilter] = useState<'semua' | 'buka' | 'segera' | 'gratis'>('semua');
  const [apiEvents, setApiEvents] = useState<EventItem[]>([]);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(dateKey(new Date()));
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventItem[]>([]);
  const [calendarLoading, setCalendarLoading] = useState(true);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void publicEventsApi
      .listEvents({ page: 1, pageSize: 8 })
      .then((res) => {
        if (!cancelled) setApiEvents(res.events.map(mapApiEventToItem));
      })
      .catch(() => {
        if (!cancelled) setApiEvents([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const from = dateKey(new Date(calendarMonth.year, calendarMonth.month, 1));
    const to = dateKey(new Date(calendarMonth.year, calendarMonth.month + 1, 0));
    setCalendarLoading(true);
    setCalendarError(null);
    void publicEventsApi.getPublicCalendar(from, to)
      .then((result) => { if (!cancelled) setCalendarEvents(result.events); })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCalendarEvents([]);
        setCalendarError(error instanceof Error ? error.message : 'Kalender gagal dimuat dari server.');
      })
      .finally(() => { if (!cancelled) setCalendarLoading(false); });
    return () => { cancelled = true; };
  }, [calendarMonth]);

  const sourceEvents = apiEvents;

  const filteredEvents = sourceEvents.slice(0, 4).filter((ev) => {
    if (activeFilter === 'semua') return true;
    if (activeFilter === 'buka') return ev.status === 'buka';
    if (activeFilter === 'segera') return ev.status === 'segera' || ev.statusLabel.includes('Segera');
    if (activeFilter === 'gratis') return ev.isFree;
    return true;
  });

  const displayEvents = filteredEvents;

  const firstDay = new Date(calendarMonth.year, calendarMonth.month, 1);
  const gridOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
  const gridLength = Math.ceil((gridOffset + daysInMonth) / 7) * 7;
  const calendarCells = useMemo(() => Array.from({ length: gridLength }, (_, index) => {
    const date = new Date(calendarMonth.year, calendarMonth.month, index - gridOffset + 1);
    const key = dateKey(date);
    const dayEvents = calendarEvents.filter((event) => dateKey(new Date(event.startAt)) === key);
    return { date, key, events: dayEvents };
  }), [calendarEvents, calendarMonth, gridLength, gridOffset]);
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
    .format(new Date(calendarMonth.year, calendarMonth.month, 1));
  const upcomingAgenda = calendarEvents
    .filter((event) => new Date(event.endAt).getTime() >= Date.now())
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime())
    .slice(0, 4);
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
                      Portal Kegiatan UISI
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12px] text-[#43474f] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#005faf]" />
                      Informasi dari Ormawa
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-[18px] text-[#002552]">
                    Kegiatan Mahasiswa UISI
                  </h3>
                  <p className="text-[13px] leading-[20px] text-[#43474f]">
                    Temukan agenda, lokasi, dan informasi pendaftaran kegiatan yang dipublikasikan oleh organisasi mahasiswa.
                  </p>
                </div>
              </div>

              {/* Featured event details come from the public events API. */}
              {apiEvents[0] && (
                <div className="sm:absolute sm:-left-8 sm:bottom-6 z-20 mt-4 sm:mt-0 w-full sm:w-[260px] bg-white rounded-xl border border-[#c4c6d1]/70 shadow-xl p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${apiEvents[0].status === 'buka' ? 'bg-[#10b981]' : 'bg-[#005faf]'}`} />
                    <span className="text-[10px] font-bold tracking-wider text-[#047857] uppercase">
                      {apiEvents[0].statusLabel}
                    </span>
                  </div>
                  <div className="text-[10px] font-semibold text-[#005faf] truncate">
                    {apiEvents[0].organizer}
                  </div>
                  <div className="font-heading font-bold text-[14px] leading-5 text-[#002552] line-clamp-2">
                    {apiEvents[0].title}
                  </div>
                  <div className="flex items-start gap-1.5 text-[11px] text-[#43474f]">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#747780]" />
                    <span className="line-clamp-2">{apiEvents[0].location}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#43474f]">
                      <Users className="w-3.5 h-3.5" />
                      {apiEvents[0].quotaCurrent.toLocaleString('id-ID')} pendaftar
                    </span>
                    <Link
                      to={`/kegiatan/${apiEvents[0].slug}`}
                      className="text-[#005faf] font-semibold hover:underline"
                    >
                      Lihat detail
                    </Link>
                  </div>
                </div>
              )}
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
            {displayEvents.length === 0 && (
              <div className="col-span-full rounded-2xl border border-[#c4c6d1]/70 bg-white p-8 text-center text-sm text-[#43474f]">
                Belum ada kegiatan yang dipublikasikan.
              </div>
            )}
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
                  <span className="capitalize">{monthLabel}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(calendarMonth.year, calendarMonth.month - 1, 1);
                      setCalendarMonth({ year: next.getFullYear(), month: next.getMonth() });
                      setSelectedCalendarDate(dateKey(next));
                    }}
                    className="w-8 h-8 rounded-lg bg-white border border-[#c4c6d1]/70 flex items-center justify-center text-[#43474f] hover:bg-[#eff4ff] cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(calendarMonth.year, calendarMonth.month + 1, 1);
                      setCalendarMonth({ year: next.getFullYear(), month: next.getMonth() });
                      setSelectedCalendarDate(dateKey(next));
                    }}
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
                {calendarCells.map((cell) => {
                  const isSelected = cell.key === selectedCalendarDate;
                  const inMonth = cell.date.getMonth() === calendarMonth.month;
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => setSelectedCalendarDate(cell.key)}
                      aria-label={`${dateKey(cell.date)}, ${cell.events.length} agenda`}
                      className={`relative h-10 rounded-lg flex items-center justify-center text-[13px] transition-colors ${
                        isSelected ? 'bg-[#005faf] text-white font-bold shadow-xs' :
                          inMonth ? 'bg-white text-[#002552] hover:bg-[#eff4ff]' : 'bg-transparent text-[#747780]/50'
                      }`}
                    >
                      <span>{String(cell.date.getDate()).padStart(2, '0')}</span>
                      {cell.events.length > 0 && <span className={`absolute top-1 right-1 h-1.5 w-1.5 rounded-full ${calendarDotColor(cell.events[0].category)}`} />}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#43474f] pt-2 border-t border-[#c4c6d1]/50">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#005faf]" /> Tanggal bertitik memiliki agenda terpublikasi
                </span>
              </div>

              {calendarError && <p role="alert" className="text-xs text-red-700">Kalender API: {calendarError}</p>}
              {calendarLoading && <p className="text-xs text-[#747780]">Memuat agenda kalender...</p>}

              <Link
                to="/kalender"
                className="w-full py-2.5 rounded-xl bg-[#e5eeff] hover:bg-[#d7e3ff] text-[#002552] font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors"
              >
                <Calendar className="w-4 h-4 text-[#005faf]" />
                <span>Lihat Kalender Kegiatan Ormawa</span>
              </Link>
            </div>

            {/* Right: Upcoming Agenda List */}
            <div className="lg:col-span-7 space-y-3.5">
              {calendarError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Gagal memuat agenda: {calendarError}</div>}
              {!calendarLoading && !calendarError && upcomingAgenda.length === 0 && (
                <div className="rounded-2xl border border-[#c4c6d1]/70 bg-[#f8f9ff] p-6 text-sm text-[#43474f]">
                  Tidak ada agenda terpublikasi pada bulan ini. Gunakan panah kalender untuk melihat bulan lain.
                </div>
              )}
              {upcomingAgenda.map((item) => {
                const start = new Date(item.startAt);
                return (
                  <Link
                    key={item.id}
                    to={`/kegiatan/${item.id}`}
                    className="bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/70 rounded-2xl p-4 flex items-center justify-between gap-4 transition-all group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-14 h-14 rounded-xl bg-[#eff4ff] text-[#005faf] flex flex-col items-center justify-center shrink-0">
                        <span className="font-heading font-bold text-[18px] leading-none">{String(start.getDate()).padStart(2, '0')}</span>
                        <span className="text-[10px] font-bold uppercase mt-1">{new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(start)}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#005faf] uppercase tracking-wide">{item.organization}</div>
                        <h4 className="font-heading font-bold text-[16px] text-[#002552] group-hover:text-[#005faf] truncate transition-colors">{item.title}</h4>
                        <div className="flex items-center gap-1.5 text-[12px] text-[#43474f] mt-0.5"><MapPin className="w-3.5 h-3.5 text-[#747780]" /><span>{item.location}</span></div>
                      </div>
                    </div>
                    <div className="text-[12px] font-semibold text-[#747780] shrink-0 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /><span>{formatWibTimeRange(item.startAt, item.endAt)}</span></div>
                  </Link>
                );
              })}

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
