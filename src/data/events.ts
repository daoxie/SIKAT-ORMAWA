import eventTechImg from '../assets/images/event-tech.png';
import eventUiuxImg from '../assets/images/event-uiux.png';
import eventFutsalImg from '../assets/images/event-futsal.png';
import eventBinadesaImg from '../assets/images/event-binadesa.png';
import eventUiuxKalenderImg from '../assets/images/event-uiux-kalender.png';

export type EventStatus = 'buka' | 'segera' | 'penuh' | 'tutup';

export type EventCategory =
  | 'Seminar'
  | 'Workshop'
  | 'Kompetisi'
  | 'Pengabdian'
  | 'Olahraga'
  | 'Seni & Musik'
  | 'Pelatihan';

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  categoryLabel: string;
  category: EventCategory;
  organizer: string;
  organizerShort: string;
  status: EventStatus;
  statusLabel: string;
  image: string;
  date: string;
  time: string;
  location: string;
  audience: string;
  skpiPoints: number;
  priceLabel: string;
  priceOriginal?: string;
  isFree: boolean;
  quotaLabel: string;
  quotaCurrent: number;
  quotaMax: number;
  quotaStatusText: string;
  ctaLabel: string;
  views?: string;
  eventCode?: string;
  description: string;
  calendarDay?: number;
  calendarMonth?: string;
  calendarColor?: string;
}

export const EVENTS: EventItem[] = [
  {
    id: '1',
    slug: 'workshop-uiux-sprint',
    title: 'Workshop Intensive UI/UX Design & Design Thinking Sprint: Dari Riset Pengguna hingga Interactive Prototype',
    categoryLabel: 'Workshop Praktis',
    category: 'Workshop',
    organizer: 'UKM DIGMA UISI',
    organizerShort: 'UKM DIGMA UISI',
    status: 'buka',
    statusLabel: 'Pendaftaran Buka',
    image: eventUiuxImg,
    date: 'Sabtu, 26 Apr 2025',
    time: '09:00 - 15:30 WIB',
    location: 'Lab Komputer C-204 Kampus A UISI',
    audience: 'Khusus Mahasiswa UISI',
    skpiPoints: 4,
    priceLabel: 'Rp 25.000',
    priceOriginal: 'Rp 120.000',
    isFree: false,
    quotaLabel: 'Kapasitas Kursi Luring',
    quotaCurrent: 22,
    quotaMax: 40,
    quotaStatusText: 'Sisa 18 / 40 Kursi',
    ctaLabel: 'Lihat Detail Kegiatan',
    views: '1.248 Dilihat',
    eventCode: 'EVT-UISI-2025-042',
    description:
      'Pelatihan intensif merancang produk digital berpusat pada pengguna menggunakan metode Design Sprint & Figma Variables.',
    calendarDay: 26,
    calendarMonth: 'April 2025',
    calendarColor: '#f59e0b',
  },
  {
    id: '2',
    slug: 'seminar-nasional-ai-cloud',
    title: 'Seminar Nasional AI & Cloud: Masa Depan Talenta Digital UISI 2025',
    categoryLabel: 'Seminar & Edukasi',
    category: 'Seminar',
    organizer: 'Himpunan Mahasiswa Informatika (HIMAFORKA)',
    organizerShort: 'HIMAFORKA UISI',
    status: 'buka',
    statusLabel: 'Pendaftaran Buka',
    image: eventTechImg,
    date: 'Kamis, 17 Apr 2025',
    time: '08:30 - 12:30 WIB',
    location: 'Auditorium Utama Kampus B UISI & Live Zoom',
    audience: 'Mahasiswa UISI & Umum',
    skpiPoints: 5,
    priceLabel: 'Gratis + E-Sertifikat',
    isFree: true,
    quotaLabel: 'Sisa Kuota:',
    quotaCurrent: 158,
    quotaMax: 200,
    quotaStatusText: '42 / 200 Peserta',
    ctaLabel: 'Lihat Detail Kegiatan',
    views: '2.104 Dilihat',
    eventCode: 'EVT-UISI-2025-018',
    description:
      'Eksplorasi infrastruktur generative AI bersama praktisi Google Cloud Indonesia dan AWS Community Builder.',
    calendarDay: 17,
    calendarMonth: 'April 2025',
    calendarColor: '#005faf',
  },
  {
    id: '3',
    slug: 'uisi-business-innovation-challenge',
    title: 'UISI Business & Innovation Challenge 2025: Circular Economy',
    categoryLabel: 'Kompetisi Nasional',
    category: 'Kompetisi',
    organizer: 'DPM UISI x HIMA MB',
    organizerShort: 'DPM UISI',
    status: 'buka',
    statusLabel: 'Pendaftaran Buka',
    image: eventUiuxKalenderImg,
    date: '10 - 25 Mei 2025',
    time: 'Seleksi Daring & Final',
    location: 'Gedung Teater Utama Kampus B UISI',
    audience: 'Mahasiswa Nasional & Umum',
    skpiPoints: 10,
    priceLabel: 'Rp 150.000 / Tim',
    isFree: false,
    quotaLabel: 'Slot Tim:',
    quotaCurrent: 42,
    quotaMax: 50,
    quotaStatusText: 'Tersisa 8 Tim Terakhir!',
    ctaLabel: 'Lihat Detail Kegiatan',
    views: '1.890 Dilihat',
    eventCode: 'EVT-UISI-2025-051',
    description:
      'Ajang adu gagasan model bisnis ramah lingkungan mahasiswa se-Indonesia dengan pembinaan inkubator UISI.',
    calendarDay: 28,
    calendarMonth: 'April 2025',
    calendarColor: '#7c3aed',
  },
  {
    id: '4',
    slug: 'uisi-futsal-championship',
    title: 'UISI Futsal Championship Piala Rektor Cup',
    categoryLabel: 'Kompetisi Olahraga',
    category: 'Olahraga',
    organizer: 'UKM Olahraga UISI',
    organizerShort: 'UKM Olahraga UISI',
    status: 'buka',
    statusLabel: 'Segera Ditutup (H-2)',
    image: eventFutsalImg,
    date: '12 - 14 Apr 2025',
    time: '14:00 WIB',
    location: 'Gelora Semen Gresik Sports Complex',
    audience: 'Mahasiswa UISI',
    skpiPoints: 6,
    priceLabel: 'Rp 150rb/Tim',
    isFree: false,
    quotaLabel: 'Slot Tim:',
    quotaCurrent: 28,
    quotaMax: 32,
    quotaStatusText: '28 / 32 Tim',
    ctaLabel: 'Lihat Detail Kegiatan',
    views: '940 Dilihat',
    eventCode: 'EVT-UISI-2025-024',
    description:
      'Turnamen futsal tahunan antar himpunan mahasiswa dan fakultas se-Universitas Internasional Semen Indonesia.',
    calendarDay: 12,
    calendarMonth: 'April 2025',
    calendarColor: '#ef4444',
  },
  {
    id: '5',
    slug: 'ekspedisi-desa-pesisir-gresik',
    title: 'Ekspedisi Desa Pesisir: Pemberdayaan UMKM Olahan Ikan Gresik',
    categoryLabel: 'Pengabdian Masyarakat',
    category: 'Pengabdian',
    organizer: 'BEM Universitas Internasional Semen Indonesia',
    organizerShort: 'Unit Pengabdian & BEM',
    status: 'penuh',
    statusLabel: 'Kuota Penuh',
    image: eventBinadesaImg,
    date: '18 - 20 Mei 2025',
    time: '07:00 WIB',
    location: 'Desa Campurejo, Kec. Panceng, Gresik',
    audience: 'Mahasiswa Aktif UISI',
    skpiPoints: 6,
    priceLabel: 'Gratis + Akomodasi',
    isFree: true,
    quotaLabel: 'Kuota Relawan:',
    quotaCurrent: 60,
    quotaMax: 60,
    quotaStatusText: '60 / 60 Terpenuhi',
    ctaLabel: 'Gabung Antrean Cadangan',
    views: '1.520 Dilihat',
    eventCode: 'EVT-UISI-2025-033',
    description:
      'Program pengabdian masyarakat terpadu untuk pendampingan digitalisasi dan kemasan UMKM olahan hasil laut pesisir.',
    calendarDay: 19,
    calendarMonth: 'April 2025',
    calendarColor: '#10b981',
  },
  {
    id: '6',
    slug: 'lkmm-tm-uisi-2025',
    title: 'Latihan Keterampilan Manajemen Mahasiswa Tingkat Menengah (LKMM-TM)',
    categoryLabel: 'Pelatihan & Leadership',
    category: 'Pelatihan',
    organizer: 'BEM UISI Kabinet Kolaboratif',
    organizerShort: 'BEM UISI',
    status: 'tutup',
    statusLabel: 'Pendaftaran Ditutup',
    image: eventUiuxImg,
    date: '02 - 04 Mei 2025',
    time: '3 Hari 2 Malam',
    location: 'Pusat Diklat Semen Indonesia Gresik',
    audience: 'Khusus Pengurus Ormawa',
    skpiPoints: 8,
    priceLabel: 'Didanai Penuh Kampus',
    isFree: true,
    quotaLabel: 'Status Seleksi:',
    quotaCurrent: 80,
    quotaMax: 80,
    quotaStatusText: 'Batas Waktu Berakhir',
    ctaLabel: 'Lihat Arsip / Detail',
    views: '875 Dilihat',
    eventCode: 'EVT-UISI-2025-019',
    description:
      'Peningkatan kapabilitas kepemimpinan, tata kelola proposal birokrasi, dan manajemen konflik bagi pengurus ormawa.',
    calendarDay: 2,
    calendarMonth: 'Mei 2025',
    calendarColor: '#005faf',
  },
  {
    id: '7',
    slug: 'uisi-art-cultural-festival',
    title: 'UISI Art & Cultural Festival 2025: Harmoni Warisan Semenanjung',
    categoryLabel: 'Seni & Budaya',
    category: 'Seni & Musik',
    organizer: 'UKM Seni Musik UISI',
    organizerShort: 'UKM Seni Musik UISI',
    status: 'buka',
    statusLabel: 'Pendaftaran Buka',
    image: eventTechImg,
    date: 'Jumat, 30 Mei 2025',
    time: '16:00 - 22:00 WIB',
    location: 'Plaza Utama Kampus B Semen Indonesia UISI',
    audience: 'Terbuka untuk Umum',
    skpiPoints: 3,
    priceLabel: 'Presale Rp 15.000',
    isFree: false,
    quotaLabel: 'Tiket Tersedia:',
    quotaCurrent: 350,
    quotaMax: 500,
    quotaStatusText: '350 / 500 Tiket',
    ctaLabel: 'Beli Tiket / Registrasi',
    views: '1.632 Dilihat',
    eventCode: 'EVT-UISI-2025-060',
    description:
      'Pagelaran seni musik, tari tradisional, pameran karya visual mahasiswa, dan bazar ekonomi kreatif kampus UISI.',
    calendarDay: 30,
    calendarMonth: 'Mei 2025',
    calendarColor: '#ec4899',
  },
];

export const CATEGORY_CARDS = [
  {
    id: 'Seminar',
    count: '12 Acara',
    title: 'Seminar',
    subtitle: 'Wawasan & Tren Riset',
    bg: 'bg-[#eff4ff]',
    iconBg: 'bg-[#d7e3ff]',
    iconColor: 'text-[#005faf]',
  },
  {
    id: 'Workshop',
    count: '8 Acara',
    title: 'Workshop',
    subtitle: 'Praktik Keterampilan',
    bg: 'bg-[#eff4ff]',
    iconBg: 'bg-[#d7e3ff]',
    iconColor: 'text-[#005faf]',
  },
  {
    id: 'Kompetisi',
    count: '15 Lomba',
    title: 'Kompetisi',
    subtitle: 'Lokal & Nasional',
    bg: 'bg-[#eff4ff]',
    iconBg: 'bg-[#d7e3ff]',
    iconColor: 'text-[#005faf]',
  },
  {
    id: 'Pengabdian',
    count: '6 Program',
    title: 'Pengabdian',
    subtitle: 'Aksi Sosial Desa',
    bg: 'bg-[#eff4ff]',
    iconBg: 'bg-[#62dd9e]/30',
    iconColor: 'text-[#047857]',
  },
  {
    id: 'Olahraga',
    count: '9 Turnamen',
    title: 'Olahraga',
    subtitle: 'Kebugaran & Sport',
    bg: 'bg-[#eff4ff]',
    iconBg: 'bg-[#d7e3ff]',
    iconColor: 'text-[#005faf]',
  },
  {
    id: 'Seni & Musik',
    count: '7 Pagelaran',
    title: 'Seni & Musik',
    subtitle: 'Kreativitas & Pentas',
    bg: 'bg-[#eff4ff]',
    iconBg: 'bg-[#d7e3ff]',
    iconColor: 'text-[#005faf]',
  },
] as const;

export function formatWibDateShort(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatWibTimeRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '-';
  const fmt = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${fmt.format(start)} - ${fmt.format(end)} WIB`;
}

export function mapApiEventToItem(apiEv: {
  id: number;
  title: string;
  description: string;
  location: string;
  startAt: string;
  endAt: string;
  quota: number;
  registrationStart: string | null;
  registrationEnd: string | null;
  organization: string;
  category: string | null;
  registeredCount: number;
}): EventItem {
  const now = Date.now();
  const regStart = apiEv.registrationStart ? new Date(apiEv.registrationStart).getTime() : null;
  const regEnd = apiEv.registrationEnd ? new Date(apiEv.registrationEnd).getTime() : null;
  const endMs = new Date(apiEv.endAt).getTime();

  let status: EventStatus = 'buka';
  let statusLabel = 'Pendaftaran Buka';
  if (apiEv.registeredCount >= apiEv.quota) {
    status = 'penuh';
    statusLabel = 'Kuota Penuh';
  } else if ((regEnd && now > regEnd) || now > endMs) {
    status = 'tutup';
    statusLabel = 'Selesai / Ditutup';
  } else if (regStart && now < regStart) {
    status = 'segera';
    statusLabel = 'Segera Hadir';
  }

  const catLower = (apiEv.category ?? '').toLowerCase();
  let category: EventCategory = 'Seminar';
  let image = eventTechImg;
  if (catLower.includes('workshop') || catLower.includes('pelatihan')) {
    category = 'Workshop';
    image = eventUiuxImg;
  } else if (catLower.includes('kompetisi') || catLower.includes('lomba')) {
    category = 'Kompetisi';
    image = eventUiuxKalenderImg;
  } else if (catLower.includes('pengabdian')) {
    category = 'Pengabdian';
    image = eventBinadesaImg;
  } else if (catLower.includes('olahraga')) {
    category = 'Olahraga';
    image = eventFutsalImg;
  } else if (catLower.includes('seni')) {
    category = 'Seni & Musik';
    image = eventTechImg;
  }

  const remaining = Math.max(0, apiEv.quota - apiEv.registeredCount);

  return {
    id: String(apiEv.id),
    slug: String(apiEv.id),
    title: apiEv.title,
    categoryLabel: apiEv.category ?? 'Kegiatan Kampus',
    category,
    organizer: apiEv.organization,
    organizerShort: apiEv.organization,
    status,
    statusLabel,
    image,
    date: formatWibDateShort(apiEv.startAt),
    time: formatWibTimeRange(apiEv.startAt, apiEv.endAt),
    location: apiEv.location,
    audience: 'Mahasiswa UISI',
    skpiPoints: 4,
    priceLabel: 'Terverifikasi Kampus',
    isFree: true,
    quotaLabel: 'Kuota Peserta:',
    quotaCurrent: Number(apiEv.registeredCount ?? 0),
    quotaMax: Number(apiEv.quota),
    quotaStatusText:
      status === 'penuh'
        ? `${apiEv.quota} / ${apiEv.quota} Terpenuhi`
        : `Sisa ${remaining} / ${apiEv.quota} Kursi`,
    ctaLabel: 'Lihat Detail Kegiatan',
    eventCode: `EVT-UISI-${String(apiEv.id).padStart(4, '0')}`,
    description: apiEv.description,
  };
}
