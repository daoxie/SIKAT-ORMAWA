import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, RefreshCw, Search, Users } from 'lucide-react';
import { formatWibDateShort, formatWibTimeRange } from '../data/events';
import { type CalendarEventItem, publicEventsApi } from '../api/client';

interface CalendarDayCell {
  date: Date;
  key: string;
  events: CalendarEventItem[];
}

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function categoryClasses(category: string | null) {
  const value = category?.toLowerCase() ?? '';
  if (value.includes('workshop') || value.includes('pelatihan')) return 'bg-amber-50 text-amber-800';
  if (value.includes('kompetisi') || value.includes('lomba')) return 'bg-purple-50 text-purple-800';
  if (value.includes('pengabdian')) return 'bg-emerald-50 text-emerald-800';
  return 'bg-[#eff4ff] text-[#005faf]';
}

export default function KalenderKegiatan() {
  const today = new Date();
  const [month, setMonth] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [selectedDate, setSelectedDate] = useState(toDateKey(today));
  const [viewMode, setViewMode] = useState<'bulan' | 'minggu' | 'daftar'>('bulan');
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [organizationFilter, setOrganizationFilter] = useState('');
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const firstOfMonth = new Date(month.year, month.month, 1);
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
  const dayCount = new Date(month.year, month.month + 1, 0).getDate();
  const cellCount = Math.ceil((mondayOffset + dayCount) / 7) * 7;
  const gridStart = new Date(month.year, month.month, 1 - mondayOffset);
  const gridEnd = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + cellCount - 1);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await publicEventsApi.getPublicCalendar(toDateKey(gridStart), toDateKey(gridEnd));
      setEvents(result.events);
    } catch (err) {
      setEvents([]);
      setError(err instanceof Error ? err.message : 'Kalender tidak dapat dimuat dari server.');
    } finally {
      setLoading(false);
    }
  }, [gridStart.getTime(), gridEnd.getTime()]);

  useEffect(() => {
    void loadCalendar();
  }, [loadCalendar, reloadKey]);

  const cells = useMemo<CalendarDayCell[]>(() => Array.from({ length: cellCount }, (_, index) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    const key = toDateKey(date);
    return { date, key, events: events.filter((event) => toDateKey(new Date(event.startAt)) === key) };
  }), [cellCount, events, gridStart.getTime()]);

  const categories = [...new Set(events.map((event) => event.category).filter((value): value is string => Boolean(value)))].sort();
  const organizations = [...new Set(events.map((event) => event.organization))].sort();
  const visibleEvents = events.filter((event) => {
    const searchable = `${event.title} ${event.organization} ${event.location}`.toLowerCase();
    return (!searchTerm || searchable.includes(searchTerm.toLowerCase())) &&
      (!categoryFilter || event.category === categoryFilter) &&
      (!organizationFilter || event.organization === organizationFilter);
  });
  const selectedCell = cells.find((cell) => cell.key === selectedDate) ?? cells[0];
  const selectedEvents = selectedCell?.events.filter((event) => visibleEvents.some((item) => item.id === event.id)) ?? [];
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
    .format(new Date(month.year, month.month, 1));
  const weekCells = useMemo(() => {
    const selectedIndex = Math.max(0, cells.findIndex((cell) => cell.key === selectedDate));
    const weekStart = Math.floor(selectedIndex / 7) * 7;
    return cells.slice(weekStart, weekStart + 7);
  }, [cells, selectedDate]);

  const changeMonth = (amount: number) => {
    const next = new Date(month.year, month.month + amount, 1);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
    setSelectedDate(toDateKey(next));
  };

  const goToToday = () => {
    const current = new Date();
    setMonth({ year: current.getFullYear(), month: current.getMonth() });
    setSelectedDate(toDateKey(current));
  };

  const shownCells = viewMode === 'minggu' ? weekCells : cells;

  return (
    <main className="min-h-screen bg-[#f8f9ff] pb-12">
      <section className="border-b border-[#c4c6d1]/50 bg-[#eff4ff] py-8">
        <div className="mx-auto max-w-[1280px] space-y-2 px-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#005faf]">
            <CalendarDays className="h-4 w-4" /> Kalender kegiatan
          </div>
          <h1 className="font-heading text-3xl font-bold text-[#002552]">Kalender Kegiatan Mahasiswa &amp; Ormawa</h1>
          <p className="text-sm text-[#43474f]">Agenda yang ditampilkan berasal dari kegiatan terpublikasi dan mengikuti sasaran akun yang sedang masuk.</p>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] space-y-5 px-6 pt-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#c4c6d1]/70 bg-white p-4 shadow-xs md:flex-row">
          <label className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#747780]" />
            <input value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Cari agenda, lokasi, atau ormawa..." className="w-full rounded-xl border border-[#c4c6d1]/60 bg-[#f8f9ff] py-2 pl-10 pr-4 text-sm focus:border-[#005faf] focus:outline-none" />
          </label>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-xl border border-[#c4c6d1]/60 bg-[#f8f9ff] px-3 py-2 text-sm text-[#002552]">
            <option value="">Semua Kategori</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          <select value={organizationFilter} onChange={(event) => setOrganizationFilter(event.target.value)} className="rounded-xl border border-[#c4c6d1]/60 bg-[#f8f9ff] px-3 py-2 text-sm text-[#002552]">
            <option value="">Semua Ormawa</option>
            {organizations.map((organization) => <option key={organization} value={organization}>{organization}</option>)}
          </select>
          <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c4c6d1]/70 bg-white px-4 py-2 text-sm font-semibold text-[#002552] hover:bg-[#eff4ff]" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Muat ulang
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => changeMonth(-1)} aria-label="Bulan sebelumnya" className="rounded-xl border border-[#c4c6d1]/70 bg-white p-2 text-[#002552] hover:bg-[#eff4ff]"><ChevronLeft className="h-4 w-4" /></button>
            <strong className="min-w-44 rounded-xl border border-[#c4c6d1]/70 bg-white px-4 py-2 text-center capitalize text-[#002552]">{monthLabel}</strong>
            <button type="button" onClick={() => changeMonth(1)} aria-label="Bulan berikutnya" className="rounded-xl border border-[#c4c6d1]/70 bg-white p-2 text-[#002552] hover:bg-[#eff4ff]"><ChevronRight className="h-4 w-4" /></button>
            <button type="button" onClick={goToToday} className="rounded-xl bg-[#e5eeff] px-4 py-2 text-sm font-semibold text-[#002552] hover:bg-[#d7e3ff]">Hari ini</button>
          </div>
          <div className="flex gap-1 rounded-xl border border-[#c4c6d1]/70 bg-white p-1">
            {(['bulan', 'minggu', 'daftar'] as const).map((mode) => <button key={mode} type="button" onClick={() => setViewMode(mode)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${viewMode === mode ? 'bg-[#163b70] text-white' : 'text-[#43474f] hover:bg-[#eff4ff]'}`}>{mode}</button>)}
          </div>
        </div>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Gagal memuat kalender dari API: {error}</div>}

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-[#c4c6d1]/70 bg-white shadow-xs lg:col-span-8">
            {viewMode === 'daftar' ? (
              <div className="space-y-3 p-5">
                <h2 className="font-heading text-lg font-bold text-[#002552]">Agenda terpublikasi ({visibleEvents.length})</h2>
                {!loading && !error && visibleEvents.length === 0 && <p className="rounded-xl bg-[#f8f9ff] p-5 text-sm text-[#43474f]">Tidak ada agenda terpublikasi pada periode ini.</p>}
                {visibleEvents.map((event) => <Link key={event.id} to={`/kegiatan/${event.id}`} className="flex items-center justify-between gap-4 rounded-xl border border-[#c4c6d1]/50 bg-[#f8f9ff] p-4 hover:bg-[#eff4ff]">
                  <div><div className="text-xs font-semibold text-[#005faf]">{event.organization} · {formatWibDateShort(event.startAt)} · {formatWibTimeRange(event.startAt, event.endAt)}</div><div className="font-semibold text-[#002552]">{event.title}</div><div className="text-sm text-[#43474f]">{event.location}</div></div><ChevronRight className="h-4 w-4 shrink-0 text-[#005faf]" />
                </Link>)}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-7 border-b border-[#c4c6d1]/60 bg-[#f8f9ff] text-center text-xs font-bold text-[#43474f]">{['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((day) => <div key={day} className="py-3">{day}</div>)}</div>
                <div className="grid grid-cols-7">
                  {shownCells.map((cell) => {
                    const dayEvents = cell.events.filter((event) => visibleEvents.some((visible) => visible.id === event.id));
                    const isSelected = cell.key === selectedDate;
                    const isToday = cell.key === toDateKey(new Date());
                    return <button key={cell.key} type="button" onClick={() => setSelectedDate(cell.key)} className={`min-h-24 border-b border-r border-[#c4c6d1]/40 p-2 text-left ${isSelected ? 'bg-[#eff4ff] ring-2 ring-inset ring-[#163b70]' : cell.date.getMonth() !== month.month ? 'bg-slate-50 text-slate-400' : 'hover:bg-[#f8f9ff]'}`}>
                      <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${isToday ? 'bg-[#163b70] text-white' : ''}`}>{cell.date.getDate()}</span>
                      <div className="mt-1 space-y-1">{dayEvents.slice(0, 2).map((event) => <div key={event.id} title={event.title} className={`truncate rounded px-1.5 py-1 text-[10px] font-semibold ${categoryClasses(event.category)}`}>{event.title}</div>)}{dayEvents.length > 2 && <div className="text-[10px] text-[#43474f]">+{dayEvents.length - 2} agenda</div>}</div>
                    </button>;
                  })}
                </div>
                <div className="flex items-center justify-between bg-[#f8f9ff] px-4 py-3 text-xs text-[#43474f]"><span>{loading ? 'Memuat data kalender...' : error ? 'Data kalender tidak tersedia.' : 'Data sesuai rentang tanggal yang dipilih.'}</span><strong>Total agenda: {visibleEvents.length}</strong></div>
              </>
            )}
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <section className="space-y-3 rounded-2xl border border-[#c4c6d1]/70 bg-white p-5 shadow-xs">
              <div><div className="text-[10px] font-bold uppercase tracking-wide text-[#005faf]">Agenda tanggal terpilih</div><h2 className="font-heading text-lg font-bold capitalize text-[#002552]">{selectedCell ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(selectedCell.date) : 'Pilih tanggal'}</h2></div>
              {selectedEvents.length === 0 && <p className="rounded-xl bg-[#f8f9ff] p-4 text-sm text-[#43474f]">{loading ? 'Memuat agenda...' : 'Tidak ada agenda terpublikasi pada tanggal ini.'}</p>}
              {selectedEvents.map((event) => <Link key={event.id} to={`/kegiatan/${event.id}`} className="block rounded-xl bg-[#f8f9ff] p-4 hover:bg-[#eff4ff]">
                <span className={`inline-block rounded px-2 py-1 text-[11px] font-semibold ${categoryClasses(event.category)}`}>{event.category ?? 'Kegiatan'}</span>
                <h3 className="mt-2 font-semibold text-[#002552]">{event.title}</h3>
                <p className="mt-1 flex items-center gap-2 text-xs text-[#43474f]"><Users className="h-3.5 w-3.5 text-[#005faf]" />{event.organization}</p>
                <p className="mt-1 flex items-center gap-2 text-xs text-[#43474f]"><Clock className="h-3.5 w-3.5 text-[#005faf]" />{formatWibTimeRange(event.startAt, event.endAt)}</p>
                <p className="mt-1 flex items-center gap-2 text-xs text-[#43474f]"><MapPin className="h-3.5 w-3.5 text-[#005faf]" />{event.location}</p>
              </Link>)}
            </section>

            <section className="space-y-3 rounded-2xl border border-[#c4c6d1]/70 bg-white p-5 shadow-xs">
              <h2 className="font-heading font-bold text-[#002552]">Agenda mendatang</h2>
              {visibleEvents.filter((event) => new Date(event.endAt).getTime() >= Date.now()).slice(0, 3).map((event) => <Link key={event.id} to={`/kegiatan/${event.id}`} className="block rounded-xl border border-[#c4c6d1]/40 p-3 hover:bg-[#f8f9ff]"><div className="text-xs text-[#005faf]">{formatWibDateShort(event.startAt)} · {event.organization}</div><div className="mt-1 text-sm font-semibold text-[#002552]">{event.title}</div></Link>)}
              {!loading && visibleEvents.filter((event) => new Date(event.endAt).getTime() >= Date.now()).length === 0 && <p className="text-sm text-[#43474f]">Belum ada agenda mendatang yang dipublikasikan.</p>}
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
