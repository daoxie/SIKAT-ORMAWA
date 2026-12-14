import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  SlidersHorizontal,
  RotateCcw,
  X,
  ArrowRight,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  Info,
  Home,
} from 'lucide-react';
import { type EventItem, mapApiEventToItem } from '../data/events';
import { publicEventsApi } from '../api/client';

type StatusTab = 'semua' | 'buka' | 'segera' | 'penuh' | 'tutup';

export default function JelajahiKegiatan() {
  const [searchParams] = useSearchParams();
  const initialKat = searchParams.get('kategori') || 'Semua Kategori';

  const [statusTab, setStatusTab] = useState<StatusTab>('semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialKat);
  const [selectedTimeRange, setSelectedTimeRange] = useState('Bulan Ini (April 2025)');
  const [selectedLocation, setSelectedLocation] = useState('Semua Lokasi');
  const [selectedAudience, setSelectedAudience] = useState('Internal & Umum');
  const [sortBy, setSortBy] = useState<'terdekat' | 'skpi' | 'kuota'>('terdekat');
  const [currentPage, setCurrentPage] = useState(1);

  const [apiEvents, setApiEvents] = useState<EventItem[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [apiCategories, setApiCategories] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    let cancelled = false;
    void publicEventsApi
      .listCategories()
      .then((res) => {
        if (!cancelled) setApiCategories(res.categories);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const matchedCat = apiCategories.find((c) => c.name === selectedCategory);
    void publicEventsApi
      .listEvents({
        page: currentPage,
        pageSize: 12,
        categoryId: matchedCat?.id,
        q: searchQuery.trim() || undefined,
      })
      .then((res) => {
        if (!cancelled) {
          setApiEvents(res.events.map(mapApiEventToItem));
          setTotalEvents(res.total);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiEvents([]);
          setTotalEvents(0);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [currentPage, selectedCategory, searchQuery, apiCategories]);

  const baseEvents = apiEvents;

  const filteredEvents = useMemo(() => {
    return baseEvents.filter((ev) => {
      if (statusTab !== 'semua' && ev.status !== statusTab) return false;
      if (
        selectedCategory !== 'Semua Kategori' &&
        ev.category !== selectedCategory &&
        ev.categoryLabel !== selectedCategory
      ) {
        return false;
      }
      if (
        selectedLocation !== 'Semua Lokasi' &&
        !ev.location.toLowerCase().includes(selectedLocation.toLowerCase())
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          ev.title.toLowerCase().includes(q) ||
          ev.organizer.toLowerCase().includes(q) ||
          ev.categoryLabel.toLowerCase().includes(q) ||
          ev.location.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'skpi') return b.skpiPoints - a.skpiPoints;
      if (sortBy === 'kuota') return b.quotaMax - b.quotaCurrent - (a.quotaMax - a.quotaCurrent);
      return Number(a.id) - Number(b.id);
    });
  }, [baseEvents, statusTab, selectedCategory, selectedLocation, searchQuery, sortBy]);

  const handleResetFilters = () => {
    setStatusTab('semua');
    setSearchQuery('');
    setSelectedCategory('Semua Kategori');
    setSelectedTimeRange('Semua Waktu');
    setSelectedLocation('Semua Lokasi');
    setSelectedAudience('Semua Sasaran');
  };

  const tabs: { key: StatusTab; label: string; count: number }[] = [
    { key: 'semua', label: 'Semua Status', count: totalEvents },
    { key: 'buka', label: 'Pendaftaran Dibuka', count: baseEvents.filter((ev) => ev.status === 'buka').length },
    { key: 'segera', label: 'Segera Hadir', count: baseEvents.filter((ev) => ev.status === 'segera').length },
    { key: 'penuh', label: 'Kuota Penuh', count: baseEvents.filter((ev) => ev.status === 'penuh').length },
    { key: 'tutup', label: 'Selesai / Ditutup', count: baseEvents.filter((ev) => ev.status === 'tutup').length },
  ];

  return (
    <div className="bg-[#f8f9ff] min-h-screen pb-14">
      {/* Top Academic Context Ribbon */}
      <div className="bg-[#eff4ff]/80 border-b border-[#c4c6d1]/50">
        <div className="max-w-[1280px] mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <nav className="flex items-center gap-1.5 text-[13px] text-[#43474f]">
            <Link to="/" className="inline-flex items-center gap-1 hover:text-[#005faf]">
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </Link>
            <span>/</span>
            <span className="font-semibold text-[#002552]">Jelajahi Kegiatan</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white shadow-2xs text-[11px] font-medium text-[#43474f]">
            <span className="w-2 h-2 rounded-full bg-[#62dd9e]" />
            <span>Sinkronisasi SKPI &amp; SIMKATMAWA Terverifikasi</span>
          </div>
        </div>
      </div>

      {/* Page Title & Metrics Bar */}
      <section className="max-w-[1280px] mx-auto px-6 pt-7 pb-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[1px] text-[#005faf] uppercase">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Portal Eksplorasi Aktivitas Kampus</span>
            </div>
            <h1 className="font-heading font-bold text-[30px] leading-[38px] text-[#002552]">
              Jelajahi Kegiatan
            </h1>
            <p className="text-[14px] text-[#43474f] max-w-[650px]">
              Temukan berbagai kegiatan akademik, kompetisi, dan pengabdian masyarakat dari ormawa
              resmi Universitas Internasional Semen Indonesia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-[#e5eeff] rounded-xl px-4 py-2 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#163b70] text-white flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] font-bold tracking-wider text-[#43474f] uppercase">
                  Status Kurasi
                </div>
                <div className="font-semibold text-[14px] text-[#002552]">
                  48 Kegiatan BEM &amp; DPM
                </div>
              </div>
            </div>

            <Link
              to="/kalender"
              className="bg-white hover:bg-[#eff4ff] border border-[#c4c6d1]/70 rounded-xl px-4 py-2.5 flex items-center gap-2 text-[14px] font-semibold text-[#002552] shadow-2xs transition-colors"
            >
              <Calendar className="w-4 h-4 text-[#005faf]" />
              <span>Buka Kalender</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Quick Category Tabs */}
      <section className="max-w-[1280px] mx-auto px-6 pb-4">
        <div className="bg-[#eff4ff] p-1.5 rounded-xl inline-flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const active = statusTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={`px-4 py-1.5 rounded-lg text-[13px] font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#163b70] text-white shadow-xs'
                    : 'text-[#43474f] hover:bg-white/70'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] font-semibold ${
                    active ? 'bg-[#005faf] text-white' : 'bg-[#e5eeff] text-[#002552]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter & Search Console */}
      <section className="max-w-[1280px] mx-auto px-6 pb-5">
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-5 shadow-xs space-y-4">
          {/* Search Row */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama kegiatan, himpunan, atau topik (misal: AI, Startup, Pengabdian)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/80 text-[14px] text-[#002552] placeholder:text-[#747780] focus:outline-none focus:border-[#005faf]"
              />
            </div>
            <button
              type="button"
              className="px-6 py-2.5 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white font-semibold text-[14px] flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Cari Kegiatan</span>
            </button>
          </div>

          {/* 4 Dropdowns + Apply + Reset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-3">
              <label className="block text-[11px] font-semibold text-[#747780] mb-1">
                Kategori
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#f8f9ff] border border-[#c4c6d1]/80 text-[13px] font-medium text-[#002552] focus:outline-none focus:border-[#005faf]"
              >
                <option>Semua Kategori</option>
                {apiCategories.map((category) => (
                  <option key={category.id} value={category.name}>{category.name}</option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[11px] font-semibold text-[#747780] mb-1">
                Rentang Waktu
              </label>
              <select
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#f8f9ff] border border-[#c4c6d1]/80 text-[13px] font-medium text-[#002552] focus:outline-none focus:border-[#005faf]"
              >
                <option>Bulan Ini (April 2025)</option>
                <option>Mei 2025</option>
                <option>Semua Waktu</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-[#747780] mb-1">
                Lokasi Kegiatan
              </label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#f8f9ff] border border-[#c4c6d1]/80 text-[13px] font-medium text-[#002552] focus:outline-none focus:border-[#005faf]"
              >
                <option>Semua Lokasi</option>
                <option>Kampus A</option>
                <option>Kampus B</option>
                <option>Gresik</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-[#747780] mb-1">
                Sasaran Peserta
              </label>
              <select
                value={selectedAudience}
                onChange={(e) => setSelectedAudience(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#f8f9ff] border border-[#c4c6d1]/80 text-[13px] font-medium text-[#002552] focus:outline-none focus:border-[#005faf]"
              >
                <option>Internal &amp; Umum</option>
                <option>Mahasiswa UISI</option>
                <option>Semua Sasaran</option>
              </select>
            </div>

            <div className="lg:col-span-2 flex items-center gap-2">
              <button
                type="button"
                className="flex-1 py-2 px-3 rounded-lg bg-[#005faf] hover:bg-[#004b8d] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Terapkan</span>
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                title="Reset Filter"
                className="p-2 rounded-lg border border-[#c4c6d1] hover:bg-[#eff4ff] text-[#43474f] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Filter Chips + Sort */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="font-bold text-[#747780] uppercase tracking-wide">
                Filter Aktif:
              </span>
              {selectedCategory !== 'Semua Kategori' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('Semua Kategori')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] font-semibold cursor-pointer"
                >
                  <span>Kategori: {selectedCategory}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedTimeRange !== 'Semua Waktu' && (
                <button
                  type="button"
                  onClick={() => setSelectedTimeRange('Semua Waktu')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] font-semibold cursor-pointer"
                >
                  <span>Bulan: {selectedTimeRange}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedAudience !== 'Semua Sasaran' && (
                <button
                  type="button"
                  onClick={() => setSelectedAudience('Semua Sasaran')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] font-semibold cursor-pointer"
                >
                  <span>Sasaran: {selectedAudience}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[#005faf] font-semibold hover:underline ml-1 cursor-pointer"
              >
                Hapus Semua Filter
              </button>
            </div>

            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-[#747780]">Urutkan:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-1 rounded-lg bg-[#f8f9ff] border border-[#c4c6d1]/70 font-semibold text-[#002552] focus:outline-none"
              >
                <option value="terdekat">Tanggal Terdekat</option>
                <option value="skpi">Poin SKPI Tertinggi</option>
                <option value="kuota">Sisa Kuota Terbanyak</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Context Indicator Banner */}
      <section className="max-w-[1280px] mx-auto px-6 pb-5">
        <div className="bg-[#eff4ff] border border-[#d7e3ff] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex items-center gap-2 text-[#43474f]">
            <Info className="w-4 h-4 text-[#005faf] shrink-0" />
            <span>
              Menampilkan <strong className="text-[#002552]">{filteredEvents.length}</strong> dari{' '}
              <strong className="text-[#002552]">48 kegiatan</strong> terverifikasi sesuai filter
              Anda.
            </span>
          </div>
          <Link
            to="/kegiatan/workshop-uiux-sprint"
            className="text-[#005faf] font-semibold inline-flex items-center gap-1 hover:underline"
          >
            <span>Panduan Klaim SKPI</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* Event Grid (3 Columns) */}
      <section className="max-w-[1280px] mx-auto px-6 pb-10">
        {filteredEvents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/70 p-12 text-center space-y-3">
            <h3 className="font-heading font-bold text-[18px] text-[#002552]">
              Tidak ada kegiatan yang cocok dengan filter Anda
            </h3>
            <p className="text-[14px] text-[#43474f]">
              Coba ubah kata kunci pencarian atau reset filter untuk melihat semua kegiatan ormawa.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-5 py-2 rounded-lg bg-[#163b70] text-white text-[13px] font-semibold cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((ev) => {
              const pct = Math.min(100, Math.round((ev.quotaCurrent / ev.quotaMax) * 100));
              const isFull = ev.status === 'penuh';
              const isClosed = ev.status === 'tutup';

              return (
                <div
                  key={ev.id}
                  className="bg-white rounded-2xl border border-[#c4c6d1]/70 overflow-hidden shadow-xs hover:shadow-lg transition-all flex flex-col"
                >
                  {/* Card Media */}
                  <div className="relative h-[196px] overflow-hidden">
                    <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#002552]/80 via-transparent to-transparent" />

                    {/* Top Left Category */}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#002552]/85 backdrop-blur-xs text-white text-[11px] font-semibold">
                      {ev.categoryLabel}
                    </span>

                    {/* Top Right Status */}
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 shadow-xs ${
                        isFull
                          ? 'bg-red-50 text-red-700'
                          : isClosed
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-white/95 text-[#047857]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isFull ? 'bg-red-500' : isClosed ? 'bg-slate-500' : 'bg-[#10b981]'
                        }`}
                      />
                      {ev.statusLabel}
                    </span>

                    {/* Bottom Overlay: Organizer & SKPI */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-white text-[12px] font-semibold">
                      <span className="truncate">{ev.organizerShort}</span>
                      <span className="px-2 py-0.5 rounded-md bg-white/20 backdrop-blur-xs text-[11px] shrink-0">
                        SKPI: {ev.skpiPoints} Poin
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <h3 className="font-heading font-bold text-[16px] leading-[23px] text-[#002552] line-clamp-2">
                        {ev.title}
                      </h3>

                      <div className="space-y-1.5 text-[12.5px] text-[#43474f]">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#005faf] shrink-0" />
                          <span>
                            {ev.date} • {ev.time}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#005faf] shrink-0" />
                          <span className="truncate">{ev.location}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-[#005faf] shrink-0" />
                          <span>
                            Sasaran: <strong className="text-[#002552]">{ev.audience}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Quota Progress Box */}
                      <div className="bg-[#f8f9ff] rounded-xl p-3 border border-[#c4c6d1]/40 space-y-2">
                        <div className="flex items-center justify-between text-[11.5px]">
                          <span className="text-[#43474f]">{ev.quotaLabel}</span>
                          <span
                            className={`font-bold ${
                              isFull ? 'text-red-600' : 'text-[#002552]'
                            }`}
                          >
                            {ev.quotaStatusText}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#e5eeff] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isFull ? 'bg-red-500' : isClosed ? 'bg-slate-400' : 'bg-[#005faf]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11.5px] pt-0.5">
                          <span
                            className={`font-bold ${
                              ev.isFree ? 'text-[#047857]' : 'text-[#002552]'
                            }`}
                          >
                            {ev.priceLabel}
                          </span>
                          <span className="text-[#747780]">
                            {isFull ? 'Buka Waiting List' : 'Terverifikasi'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/kegiatan/${ev.slug}`}
                      className={`w-full py-2.5 rounded-xl font-semibold text-[13.5px] text-center transition-colors ${
                        isFull || isClosed
                          ? 'bg-[#eff4ff] hover:bg-[#e5eeff] text-[#002552] border border-[#c4c6d1]'
                          : 'bg-[#163b70] hover:bg-[#002552] text-white'
                      }`}
                    >
                      {ev.ctaLabel}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Help & Org Suggestion Banner */}
      <section className="max-w-[1280px] mx-auto px-6 pb-8">
        <div className="bg-[#eff4ff] border border-[#d7e3ff] rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-white text-[#005faf] flex items-center justify-center shrink-0 shadow-xs">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-[16px] text-[#002552]">
                Belum Menemukan Kegiatan yang Cocok?
              </h3>
              <p className="text-[13px] text-[#43474f] mt-0.5">
                Ajukan usulan kegiatan ormawa baru ke BEM atau sinkronkan kegiatan eksternal untuk
                validasi poin SKPI mandiri.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-[#c4c6d1] text-[#002552] text-[13px] font-semibold cursor-pointer"
            >
              Aspirasi Mahasiswa
            </button>
            <Link
              to="/kalender"
              className="px-4 py-2 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold"
            >
              Sinkronisasi Agenda
            </Link>
          </div>
        </div>
      </section>

      {/* Pagination Console */}
      <section className="max-w-[1280px] mx-auto px-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#43474f]">
          <div>
            Menampilkan <strong className="text-[#002552]">1 - {filteredEvents.length}</strong> dari{' '}
            <strong className="text-[#002552]">48</strong> kegiatan terdaftar
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#c4c6d1]/70 text-[#747780] disabled:opacity-50 flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>
            {[1, 2, 3].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setCurrentPage(p)}
                className={`w-9 h-9 rounded-lg font-semibold cursor-pointer ${
                  currentPage === p
                    ? 'bg-[#163b70] text-white'
                    : 'bg-white border border-[#c4c6d1]/70 text-[#002552] hover:bg-[#eff4ff]'
                }`}
              >
                {p}
              </button>
            ))}
            <span className="px-1.5 text-[#747780]">...</span>
            <button
              type="button"
              onClick={() => setCurrentPage(8)}
              className="w-9 h-9 rounded-lg bg-white border border-[#c4c6d1]/70 text-[#002552] font-semibold hover:bg-[#eff4ff] cursor-pointer"
            >
              8
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#c4c6d1]/70 text-[#002552] font-semibold hover:bg-[#eff4ff] flex items-center gap-1 cursor-pointer"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
