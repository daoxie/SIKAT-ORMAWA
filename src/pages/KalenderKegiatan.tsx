import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  Download,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  Plus,
  ShieldCheck,
  Award,
  Sparkles,
  FileText,
  ArrowRight,
  Info,
} from 'lucide-react';
import eventUiuxKalenderImg from '../assets/images/event-uiux-kalender.png';
import { EVENTS, formatWibDateShort, formatWibTimeRange } from '../data/events';
import { type CalendarEventItem, publicEventsApi } from '../api/client';

interface CalendarDayCell {
  day: string;
  key: string;
  muted?: boolean;
  events?: {
    title: string;
    org: string;
    color: string;
    bg: string;
    text: string;
    slug?: string;
  }[];
}

const APRIL_CELLS: CalendarDayCell[] = [
  { day: '31 Mar', key: 'mar-31', muted: true },
  { day: '1', key: 'apr-1' },
  { day: '2', key: 'apr-2' },
  { day: '3', key: 'apr-3' },
  { day: '4', key: 'apr-4' },
  {
    day: '5',
    key: 'apr-5',
    events: [
      {
        title: 'UI/UX Product Sprint',
        org: 'DIGMA UISI',
        color: '#f59e0b',
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        slug: 'workshop-uiux-sprint',
      },
    ],
  },
  { day: '6', key: 'apr-6' },
  { day: '7', key: 'apr-7' },
  { day: '8', key: 'apr-8' },
  { day: '9', key: 'apr-9' },
  { day: '10', key: 'apr-10' },
  { day: '11', key: 'apr-11' },
  {
    day: '12',
    key: 'apr-12',
    events: [
      {
        title: 'Rektor Cup Futsal',
        org: 'UKM Olahraga',
        color: '#ef4444',
        bg: 'bg-rose-50',
        text: 'text-rose-800',
        slug: 'uisi-futsal-championship',
      },
    ],
  },
  {
    day: '13',
    key: 'apr-13',
    events: [
      {
        title: 'Final Rektor Cup',
        org: 'UKM Olahraga',
        color: '#ef4444',
        bg: 'bg-rose-50',
        text: 'text-rose-800',
        slug: 'uisi-futsal-championship',
      },
    ],
  },
  { day: '14', key: 'apr-14' },
  { day: '15', key: 'apr-15' },
  { day: '16', key: 'apr-16' },
  {
    day: '17',
    key: 'apr-17',
    events: [
      {
        title: 'Semnas AI & Cloud',
        org: 'HIMAFORKA',
        color: '#005faf',
        bg: 'bg-[#eff4ff]',
        text: 'text-[#005faf]',
        slug: 'seminar-nasional-ai-cloud',
      },
    ],
  },
  { day: '18', key: 'apr-18' },
  {
    day: '19',
    key: 'apr-19',
    events: [
      {
        title: 'Bina Desa Pesisir',
        org: 'BEM UISI',
        color: '#10b981',
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        slug: 'ekspedisi-desa-pesisir-gresik',
      },
    ],
  },
  {
    day: '20',
    key: 'apr-20',
    events: [
      {
        title: 'Bina Desa (D-2)',
        org: 'BEM UISI',
        color: '#10b981',
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        slug: 'ekspedisi-desa-pesisir-gresik',
      },
    ],
  },
  { day: '21', key: 'apr-21' },
  { day: '22', key: 'apr-22' },
  { day: '23', key: 'apr-23' },
  {
    day: '24',
    key: 'apr-24',
    events: [
      {
        title: 'Reg. Deadline UI/UX',
        org: 'DIGMA UISI',
        color: '#f59e0b',
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        slug: 'workshop-uiux-sprint',
      },
    ],
  },
  { day: '25', key: 'apr-25' },
  {
    day: '26',
    key: 'apr-26',
    events: [
      {
        title: 'Workshop UI/UX',
        org: 'DIGMA x HIMAFORKA',
        color: '#002552',
        bg: 'bg-[#002552]',
        text: 'text-white',
        slug: 'workshop-uiux-sprint',
      },
    ],
  },
  { day: '27', key: 'apr-27' },
  {
    day: '28',
    key: 'apr-28',
    events: [
      {
        title: 'Business Pitch Ch.',
        org: 'DPM UISI',
        color: '#7c3aed',
        bg: 'bg-purple-50',
        text: 'text-purple-800',
        slug: 'uisi-business-innovation-challenge',
      },
    ],
  },
  { day: '29', key: 'apr-29' },
  { day: '30', key: 'apr-30' },
  {
    day: '1 Mei',
    key: 'mei-1',
    muted: true,
    events: [
      {
        title: 'Hari Buruh',
        org: 'Libur Nasional',
        color: '#64748b',
        bg: 'bg-slate-100',
        text: 'text-slate-600',
      },
    ],
  },
  {
    day: '2 Mei',
    key: 'mei-2',
    muted: true,
    events: [
      {
        title: 'LKMM-TM Ormawa',
        org: 'BEM UISI',
        color: '#005faf',
        bg: 'bg-[#eff4ff]',
        text: 'text-[#005faf]',
        slug: 'lkmm-tm-uisi-2025',
      },
    ],
  },
  {
    day: '3 Mei',
    key: 'mei-3',
    muted: true,
    events: [
      {
        title: 'LKMM-TM (D-2)',
        org: 'BEM UISI',
        color: '#005faf',
        bg: 'bg-[#eff4ff]',
        text: 'text-[#005faf]',
        slug: 'lkmm-tm-uisi-2025',
      },
    ],
  },
  {
    day: '4 Mei',
    key: 'mei-4',
    muted: true,
    events: [
      {
        title: 'LKMM-TM (D-3)',
        org: 'BEM UISI',
        color: '#005faf',
        bg: 'bg-[#eff4ff]',
        text: 'text-[#005faf]',
        slug: 'lkmm-tm-uisi-2025',
      },
    ],
  },
];

export default function KalenderKegiatan() {
  const [viewMode, setViewMode] = useState<'bulan' | 'minggu' | 'daftar'>('bulan');
  const [selectedDateKey, setSelectedDateKey] = useState('apr-26');
  const [searchTerm, setSearchTerm] = useState('');
  const [syncedMessage, setSyncedMessage] = useState(false);
  const [apiCalendarEvents, setApiCalendarEvents] = useState<CalendarEventItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    const from = `${now.getFullYear()}-01-01`;
    const to = `${now.getFullYear()}-12-31`;
    void publicEventsApi
      .getPublicCalendar(from, to)
      .then((res) => {
        if (!cancelled) setApiCalendarEvents(res.events);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedCell = APRIL_CELLS.find((c) => c.key === selectedDateKey) || APRIL_CELLS[26];
  const selectedSlug = selectedCell.events?.[0]?.slug || 'workshop-uiux-sprint';
  const featuredEvent = EVENTS.find((e) => e.slug === selectedSlug) || EVENTS[0];

  const handleSync = () => {
    setSyncedMessage(true);
    setTimeout(() => setSyncedMessage(false), 2500);
  };

  return (
    <div className="bg-[#f8f9ff] min-h-screen pb-14">
      {/* Top Ambient Glow & Header Banner */}
      <section className="relative overflow-hidden bg-[#eff4ff] py-7 border-b border-[#c4c6d1]/50">
        <div className="pointer-events-none absolute -top-24 left-[45%] w-96 h-96 rounded-full bg-[#5da2fd]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-[#d7e3ff]/40 blur-2xl" />

        <div className="max-w-[1280px] mx-auto px-6 relative space-y-4">
          {/* Breadcrumb & Status Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <nav className="flex items-center gap-1.5 text-[13px]">
              <Link to="/" className="text-[#43474f] font-medium hover:text-[#005faf]">
                Beranda
              </Link>
              <span className="text-[#747780]">›</span>
              <span className="font-semibold text-[#002552]">Kalender Kegiatan</span>
            </nav>

            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white shadow-2xs text-[11px] font-medium text-[#43474f]">
              <span className="w-2 h-2 rounded-full bg-[#62dd9e]" />
              <span>Sinkronisasi Akademik &amp; Ormawa Terintegrasi (Semester Genap 2024/2025)</span>
            </div>
          </div>

          {/* Header Content Banner */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-1">
            <div className="space-y-1.5 max-w-[760px]">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.55px] text-[#005faf] uppercase">
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>Agenda Terpadu Kampus UISI</span>
              </div>
              <h1 className="font-heading font-bold text-[30px] leading-[38px] text-[#002552]">
                Kalender Kegiatan Mahasiswa &amp; Ormawa
              </h1>
              <p className="text-[14px] leading-[22px] text-[#43474f]">
                Pantau seluruh jadwal agenda ormawa, seminar nasional, workshop teknologi, kompetisi,
                dan pengabdian masyarakat UISI agar terencana rapi dan tidak bentrok dengan jadwal
                perkuliahan atau ujian semester.
              </p>
            </div>

            {/* Quick Actions & View Modes */}
            <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSync}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[#002552] text-[13.5px] font-semibold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#005faf]" />
                  <span>{syncedMessage ? 'Tersinkronisasi!' : 'Sinkronkan iCal / Google'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[#002552] text-[13.5px] font-semibold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#005faf]" />
                  <span>Unduh Jadwal (PDF)</span>
                </button>
              </div>

              <div className="bg-white p-1 rounded-xl border border-[#c4c6d1]/70 inline-flex items-center gap-1">
                {(['bulan', 'minggu', 'daftar'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setViewMode(m)}
                    className={`px-3.5 py-1 rounded-lg text-[13px] font-semibold capitalize transition-colors cursor-pointer ${
                      viewMode === m
                        ? 'bg-[#163b70] text-white'
                        : 'text-[#43474f] hover:bg-[#eff4ff]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <section className="max-w-[1280px] mx-auto px-6 pt-6 space-y-6">
        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-4 flex flex-col md:flex-row gap-3 shadow-2xs">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari agenda, workshop, atau nama ormawa..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13.5px] focus:outline-none focus:border-[#005faf]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:w-[520px]">
            <select className="px-3 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px] font-medium text-[#002552]">
              <option>Semua Kategori</option>
              <option>Seminar / Kuliah Tamu</option>
              <option>Workshop &amp; Pelatihan</option>
              <option>Kompetisi / Lomba</option>
              <option>Pengabdian Masyarakat</option>
            </select>
            <select className="px-3 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px] font-medium text-[#002552]">
              <option>Semua Ormawa</option>
              <option>BEM UISI</option>
              <option>DPM UISI</option>
              <option>HIMAFORKA</option>
              <option>UKM DIGMA</option>
            </select>
            <select className="px-3 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px] font-medium text-[#002552]">
              <option>Semua Sasaran</option>
              <option>Mahasiswa UISI</option>
              <option>Terbuka Umum</option>
            </select>
          </div>
        </div>

        {/* Month Navigation + Category Legend */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="w-9 h-9 rounded-xl bg-white border border-[#c4c6d1]/70 flex items-center justify-center text-[#002552] hover:bg-[#eff4ff] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-4 py-2 rounded-xl bg-white border border-[#c4c6d1]/70 font-heading font-bold text-[15px] text-[#002552]">
              April 2025 ▾
            </div>
            <button
              type="button"
              className="w-9 h-9 rounded-xl bg-white border border-[#c4c6d1]/70 flex items-center justify-center text-[#002552] hover:bg-[#eff4ff] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDateKey('apr-26')}
              className="ml-1 px-4 py-2 rounded-xl bg-[#e5eeff] hover:bg-[#d7e3ff] text-[#002552] text-[13px] font-semibold cursor-pointer"
            >
              Hari Ini
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#43474f]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#005faf]" /> Seminar / Kuliah Tamu
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Workshop &amp; Pelatihan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-600" /> Kompetisi / Lomba
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#10b981]" /> Pengabdian Masyarakat
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500" /> Seni &amp; Olahraga
            </span>
          </div>
        </div>

        {/* Calendar Grid + Right Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 8 COLS: Calendar or List View */}
          <div className="lg:col-span-8 space-y-4">
            {viewMode === 'daftar' ? (
              <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-5 space-y-3 shadow-xs">
                <h3 className="font-heading font-bold text-[17px] text-[#002552] mb-2">
                  {apiCalendarEvents.length > 0
                    ? `Daftar Agenda Terpublikasi (${apiCalendarEvents.length} Kegiatan)`
                    : 'Daftar Agenda Bulan April - Mei 2025'}
                </h3>
                {(apiCalendarEvents.length > 0
                  ? apiCalendarEvents
                      .filter((e) =>
                        searchTerm ? e.title.toLowerCase().includes(searchTerm.toLowerCase()) : true,
                      )
                      .map((ev) => ({
                        id: String(ev.id),
                        slug: String(ev.id),
                        organizerShort: ev.organization,
                        date: `${formatWibDateShort(ev.startAt)} • ${formatWibTimeRange(ev.startAt, ev.endAt)}`,
                        title: ev.title,
                        location: ev.location,
                      }))
                  : EVENTS.filter((e) =>
                      searchTerm ? e.title.toLowerCase().includes(searchTerm.toLowerCase()) : true,
                    )
                ).map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/kegiatan/${ev.slug}`}
                    className="p-4 rounded-xl bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/50 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-[#005faf]">
                        {ev.organizerShort} • {ev.date}
                      </div>
                      <div className="font-heading font-bold text-[15px] text-[#002552]">
                        {ev.title}
                      </div>
                      <div className="text-[12px] text-[#43474f] mt-0.5">{ev.location}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#005faf] shrink-0" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 overflow-hidden shadow-xs">
                {/* Day Headers */}
                <div className="grid grid-cols-7 bg-[#f8f9ff] border-b border-[#c4c6d1]/60 text-center text-[12px] font-bold text-[#43474f]">
                  {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d, i) => (
                    <div key={d} className={`py-3 ${i === 6 ? 'text-red-500' : ''}`}>
                      {d}
                    </div>
                  ))}
                </div>

                {/* Day Cells */}
                <div className="grid grid-cols-7">
                  {APRIL_CELLS.map((cell) => {
                    const isSelected = cell.key === selectedDateKey;
                    const filteredCellEvents = cell.events?.filter((ev) =>
                      searchTerm ? ev.title.toLowerCase().includes(searchTerm.toLowerCase()) : true
                    );

                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setSelectedDateKey(cell.key)}
                        className={`min-h-[96px] p-2 border-b border-r border-[#c4c6d1]/40 text-left flex flex-col justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-inset ring-[#002552] bg-[#eff4ff]/50'
                            : cell.muted
                            ? 'bg-slate-50/60 text-[#747780]'
                            : 'bg-white hover:bg-[#f8f9ff]'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`text-[12px] font-bold ${
                              isSelected ? 'text-[#002552]' : ''
                            }`}
                          >
                            {cell.day}
                          </span>
                          {filteredCellEvents && filteredCellEvents.length > 0 && (
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: filteredCellEvents[0].color }}
                            />
                          )}
                        </div>

                        <div className="space-y-1 w-full mt-1">
                          {filteredCellEvents?.map((ev, i) => (
                            <div
                              key={i}
                              className={`px-1.5 py-1 rounded text-[10px] font-semibold leading-tight truncate ${ev.bg} ${ev.text}`}
                            >
                              {ev.title}
                            </div>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="px-4 py-3 bg-[#f8f9ff] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#43474f]">
                  <span className="inline-flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-[#005faf]" />
                    Klik tanggal mana pun pada kalender untuk melihat daftar kegiatan lengkap hari
                    tersebut.
                  </span>
                  <span className="font-semibold text-[#002552]">
                    Total 9 Agenda Terdaftar di April 2025
                  </span>
                </div>
              </div>
            )}

            {/* UAS Notice Banner */}
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#163b70] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-heading font-bold text-[14px] text-[#002552]">
                    Periode Bebas Kegiatan Ormawa: Ujian Akhir Semester (UAS)
                  </h4>
                  <p className="text-[12px] text-[#43474f] mt-0.5">
                    Sesuai SK Rektor UISI No. 042/UISI/AKAD/2024, seluruh ormawa dilarang
                    menyelenggarakan kegiatan luring selama masa minggu tenang dan pekan UAS.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-red-50 text-red-600 text-[11px] font-bold shrink-0">
                16 Juni - 28 Juni 2025
              </span>
            </div>
          </div>

          {/* RIGHT 4 COLS: Agenda Hari Terpilih + Upcoming + Pengurus CTA */}
          <div className="lg:col-span-4 space-y-5">
            {/* Agenda Hari Terpilih */}
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-5 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold tracking-wider text-[#005faf] uppercase">
                    Agenda Hari Terpilih
                  </div>
                  <h3 className="font-heading font-bold text-[18px] text-[#002552]">
                    {selectedCell.day.includes('Mei')
                      ? `${selectedCell.day} 2025`
                      : `Tanggal ${selectedCell.day} April 2025`}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11px] font-semibold">
                  {featuredEvent.category}
                </span>
              </div>

              <div className="relative h-36 rounded-xl overflow-hidden">
                <img
                  src={
                    featuredEvent.slug === 'workshop-uiux-sprint'
                      ? eventUiuxKalenderImg
                      : featuredEvent.image
                  }
                  alt={featuredEvent.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-[#002552]/85 text-white text-[11px] font-semibold">
                  {featuredEvent.skpiPoints} Poin SKPI Kemahasiswaan
                </span>
                <span className="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-md bg-white/95 text-[#002552] text-[11px] font-bold">
                  {featuredEvent.quotaStatusText}
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="font-heading font-bold text-[15px] text-[#002552]">
                  {featuredEvent.title}
                </h4>
                <div className="space-y-1 text-[12px] text-[#43474f]">
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-[#005faf]" />
                    <span>{featuredEvent.organizerShort}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#005faf]" />
                    <span>{featuredEvent.time}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#005faf]" />
                    <span>{featuredEvent.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Sertifikat Resmi Kemahasiswaan + Lunch Box</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <Link
                  to={`/kegiatan/${featuredEvent.slug}`}
                  className="py-2 rounded-xl bg-[#eff4ff] hover:bg-[#e5eeff] text-[#002552] text-[13px] font-semibold text-center"
                >
                  Lihat Detail
                </Link>
                <Link
                  to={`/kegiatan/${featuredEvent.slug}`}
                  className="py-2 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold text-center"
                >
                  Daftar Cepat
                </Link>
              </div>
            </div>

            {/* Agenda Mendatang Minggu Ini */}
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-5 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-heading font-bold text-[15px] text-[#002552]">
                  Agenda Mendatang Minggu Ini
                </h3>
                <Link
                  to="/jelajahi"
                  className="text-[12px] font-semibold text-[#005faf] hover:underline"
                >
                  Lihat Semua
                </Link>
              </div>

              <div className="space-y-2.5">
                {[
                  {
                    day: '28',
                    mon: 'SEN',
                    tag: 'Kompetisi',
                    title: 'UISI Business Pitch Challenge 2025',
                    sub: 'DPM UISI • Auditorium Kampus B',
                    time: '08:00 WIB',
                    slug: 'uisi-business-innovation-challenge',
                  },
                  {
                    day: '02',
                    mon: 'JUM',
                    tag: 'Pelatihan BEM',
                    title: 'LKMM-TM Kepengurusan Ormawa UISI',
                    sub: 'BEM UISI • Villa Claket Pacet Mojokerto',
                    time: '3 Hari',
                    slug: 'lkmm-tm-uisi-2025',
                  },
                  {
                    day: '07',
                    mon: 'RAB',
                    tag: 'Workshop Teknik',
                    title: 'Hands-on Smart Industry 4.0 & IoT',
                    sub: 'HME UISI • Gedung Pusat Riset Semen',
                    time: '13:00 WIB',
                    slug: 'seminar-nasional-ai-cloud',
                  },
                ].map((ag, i) => (
                  <Link
                    key={i}
                    to={`/kegiatan/${ag.slug}`}
                    className="p-3 rounded-xl bg-[#f8f9ff] hover:bg-[#eff4ff] border border-[#c4c6d1]/40 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-lg bg-[#e5eeff] text-[#002552] flex flex-col items-center justify-center shrink-0">
                        <span className="text-[9px] font-bold uppercase">{ag.mon}</span>
                        <span className="font-heading font-bold text-[15px] leading-none">
                          {ag.day}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-[#005faf]">{ag.tag}</div>
                        <div className="font-heading font-bold text-[13px] text-[#002552] truncate">
                          {ag.title}
                        </div>
                        <div className="text-[11px] text-[#43474f] truncate">{ag.sub}</div>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#747780] shrink-0">
                      {ag.time}
                    </span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Pengurus Ormawa CTA */}
            <div className="rounded-2xl bg-gradient-to-br from-[#002552] to-[#163b70] p-6 text-white space-y-3 shadow-md">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9bc5ff]">
                <Plus className="w-3.5 h-3.5" />
                <span>Pengurus Ormawa</span>
              </div>
              <h3 className="font-heading font-bold text-[18px] leading-snug">
                Ingin Mendaftarkan Agenda Baru di Kalender?
              </h3>
              <p className="text-[12.5px] text-white/80 leading-[19px]">
                Daftarkan proposal acara organisasi mahasiswa Anda minimal 14 hari sebelum hari-H
                untuk validasi tempat, izin rektorat, dan penerbitan SKPI.
              </p>
              <Link
                to="/jelajahi"
                className="w-full py-2.5 rounded-xl bg-[#005faf] hover:bg-[#0b70c7] text-white text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Ajukan Agenda Baru</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom SIAKAD & SIKAT Sync Banner */}
        <div className="bg-white rounded-3xl border border-[#c4c6d1]/70 p-7 sm:p-10 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[12px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sinkronisasi Otomatis SIAKAD &amp; SIKAT</span>
              </div>
              <h2 className="font-heading font-bold text-[26px] leading-[1.25] text-[#002552]">
                Punya Kegiatan Ormawa tapi Khawatir Bentrok dengan Kuliah &amp; Ujian?
              </h2>
              <p className="text-[14px] leading-[22px] text-[#43474f]">
                Sistem SIKAT ORMAWA secara cerdas memvalidasi jadwal acara terhadap data jadwal
                ruang kelas SIAKAD UISI secara realtime. Hindari penolakan izin ruangan dan
                optimalkan partisipasi peserta dengan sinkronisasi kalender terpusat.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-[13px] font-semibold text-[#005faf]">
                <Link
                  to="/kegiatan/workshop-uiux-sprint"
                  className="inline-flex items-center gap-1.5 hover:underline"
                >
                  <Award className="w-4 h-4" /> Pelajari Mekanisme Poin SKPI
                </Link>
                <span className="text-[#c4c6d1]">•</span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
                >
                  <FileText className="w-4 h-4" /> Unduh Template Proposal Ormawa 2025
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              {[
                { num: '142', label: 'Kegiatan Sukses Tahun Ini', color: 'text-[#002552]' },
                { num: '100%', label: 'Terintegrasi SKPI UISI', color: 'text-[#002552]' },
                { num: '28', label: 'Ormawa & UKM Aktif', color: 'text-[#002552]' },
                { num: '< 48 Jam', label: 'Waktu Respon Verifikasi', color: 'text-[#047857]' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-[#f8f9ff] rounded-2xl border border-[#c4c6d1]/50 p-5 space-y-1"
                >
                  <div className={`font-heading font-extrabold text-[28px] ${stat.color}`}>
                    {stat.num}
                  </div>
                  <div className="text-[12px] text-[#43474f] font-medium">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
