import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  History,
  Info,
  LayoutDashboard,
  MapPin,
  Plus,
  QrCode,
  Search,
  Send,
  Ticket,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import PortalLayout, { type SidebarNavItem } from '../components/PortalLayout';
import type { AuthUser } from '../components/AuthModal';
import {
  type AppNotification,
  formatRelativeTime,
  formatWibDateTime,
} from '../data/notifications';
import {
  ApiError,
  type CalendarEventItem,
  type EventDocumentItem,
  type EventSessionItem,
  type ExternalParticipantRegistration,
  type OrgEventDetail,
  type ScheduleConflictItem,
  type StudyProgram,
  type TicketType,
  adminApi,
  orgEventsApi,
  publicEventsApi,
} from '../api/client';
import { formatWibDateShort, formatWibTimeRange } from '../data/events';

interface AdminOrmawaPortalProps {
  user: AuthUser | null;
  onLogout: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  notificationSource: 'api' | 'preview';
  onMarkNotificationRead: (id: number) => void;
  onMarkAllNotificationsRead: () => void;
}

interface OrmawaEventRecord {
  id: number;
  title: string;
  category: string;
  categoryId: number | null;
  location: string;
  facilities?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  startAt: string;
  endAt: string;
  quota: number;
  registeredCount: number;
  description: string;
  requirements: string;
  status: 'draft' | 'submitted' | 'revision' | 'approved' | 'rejected';
  reviewerNotes?: string;
  documents: EventDocumentItem[];
  sessions: EventSessionItem[];
  targetType: 'all' | 'restricted';
  allowExternal?: boolean;
  isPaid: boolean;
  priceLabel: string;
}

interface ParticipantRecord {
  id: number;
  backendRegistrationId?: number;
  backendPaymentId?: number;
  ticketCode: string;
  qrToken: string;
  name: string;
  nimOrIdentity: string;
  email: string;
  phone: string;
  studyProgram: string;
  participantType: 'Mahasiswa UISI' | 'Peserta Umum';
  eventId: number;
  eventTitle: string;
  registeredAt: string;
  verificationStatus: 'Terverifikasi' | 'Menunggu Verifikasi' | 'Ditolak';
  paymentStatus: 'Gratis' | 'Lunas' | 'Menunggu Verifikasi' | 'Ditolak';
  paymentAmount: number;
  paymentMethod: string;
  paymentRef: string;
  attendanceStatus: 'Hadir' | 'Belum Hadir';
  attendedSession: string | null;
  checkInTime: string | null;
  certificateStatus: 'Tersedia' | 'Belum Diunggah';
  certificateFileName: string | null;
  certificateNumber: string | null;
}

const SAMPLE_ORMAWA_EVENTS: OrmawaEventRecord[] = [
  {
    id: 201,
    title: 'Workshop UI/UX Design & Design Thinking Sprint',
    category: 'Workshop',
    categoryId: 2,
    location: 'Lab Komputer Gedung A',
    startAt: '2025-05-15T02:00:00.000Z',
    endAt: '2025-05-15T08:30:00.000Z',
    quota: 100,
    registeredCount: 85,
    description:
      'Pelatihan intensif riset pengguna, wireframing, dan interactive prototyping Figma bagi mahasiswa aktif dan peserta umum.',
    requirements: 'Membawa laptop pribadi dengan akun Figma aktif.',
    status: 'approved',
    reviewerNotes: 'KAK dan proposal lengkap. Jadwal ruangan Lab Komputer Gedung A telah terkonfirmasi.',
    documents: [
      { id: 11, type: 'proposal', fileName: 'Proposal_Workshop_UIUX_2025.pdf', version: 1 },
      { id: 12, type: 'kak', fileName: 'KAK_Workshop_UIUX_2025.pdf', version: 1 },
    ],
    sessions: [
      { id: 1, name: 'Sesi 1 - Design Research & Wireframe', startAt: '2025-05-15T02:00:00.000Z', endAt: '2025-05-15T05:00:00.000Z' },
      { id: 2, name: 'Sesi 2 - Prototyping & Usability Testing', startAt: '2025-05-15T06:00:00.000Z', endAt: '2025-05-15T08:30:00.000Z' },
    ],
    targetType: 'all',
    isPaid: true,
    priceLabel: 'Rp 25.000',
  },
  {
    id: 202,
    title: 'Seminar Teknologi Digital: AI & Cloud Talenta UISI',
    category: 'Seminar',
    categoryId: 1,
    location: 'Auditorium Gedung B',
    startAt: '2025-05-10T01:30:00.000Z',
    endAt: '2025-05-10T05:30:00.000Z',
    quota: 200,
    registeredCount: 192,
    description:
      'Seminar nasional membahas perkembangan kecerdasan buatan dan arsitektur cloud modern untuk kesiapan karier industri.',
    requirements: 'Terbuka untuk seluruh mahasiswa UISI & masyarakat umum.',
    status: 'approved',
    reviewerNotes: 'Disetujui oleh Kemahasiswaan.',
    documents: [
      { id: 13, type: 'proposal', fileName: 'Proposal_Seminar_Teknologi_Digital.pdf', version: 1 },
      { id: 14, type: 'kak', fileName: 'KAK_Seminar_Teknologi_Digital.pdf', version: 1 },
    ],
    sessions: [
      { id: 3, name: 'Sesi Utama Seminar Nasional', startAt: '2025-05-10T01:30:00.000Z', endAt: '2025-05-10T05:30:00.000Z' },
    ],
    targetType: 'all',
    isPaid: false,
    priceLabel: 'Gratis',
  },
  {
    id: 203,
    title: 'Pelatihan Kepemimpinan Organisasi (LKMM-TD)',
    category: 'Pelatihan',
    categoryId: 2,
    location: 'Ruang Rapat Lt. 2',
    startAt: '2025-05-24T01:00:00.000Z',
    endAt: '2025-05-24T09:00:00.000Z',
    quota: 50,
    registeredCount: 45,
    description:
      'Pelatihan kepemimpinan tingkat dasar untuk pengurus baru dan kader himpunan mahasiswa.',
    requirements: 'Mahasiswa aktif angkatan 2023 dan 2024.',
    status: 'submitted',
    documents: [
      { id: 15, type: 'proposal', fileName: 'Proposal_LKMM_TD_2025.pdf', version: 1 },
      { id: 16, type: 'kak', fileName: 'KAK_LKMM_TD_2025.pdf', version: 1 },
    ],
    sessions: [
      { id: 4, name: 'Sesi Kepemimpinan & Manajemen Konflik', startAt: '2025-05-24T01:00:00.000Z', endAt: '2025-05-24T09:00:00.000Z' },
    ],
    targetType: 'restricted',
    isPaid: false,
    priceLabel: 'Gratis',
  },
  {
    id: 204,
    title: 'Kompetisi Inovasi Mahasiswa & Hackathon 2025',
    category: 'Kompetisi',
    categoryId: 3,
    location: 'Aula Kampus UISI',
    startAt: '2025-06-02T01:00:00.000Z',
    endAt: '2025-06-02T10:00:00.000Z',
    quota: 60,
    registeredCount: 30,
    description:
      'Ajang kompetisi inovasi solusi digital berkelanjutan antar tim mahasiswa.',
    requirements: 'Tim terdiri atas 3 mahasiswa aktif.',
    status: 'revision',
    reviewerNotes:
      'Mohon lengkapi rincian RAB konsumsi juri pada halaman 8 KAK serta lampirkan surat peminjaman Aula Kampus UISI.',
    documents: [
      { id: 17, type: 'proposal', fileName: 'Proposal_Kompetisi_Inovasi.pdf', version: 1 },
      { id: 18, type: 'kak', fileName: 'KAK_Kompetisi_Inovasi_v1.pdf', version: 1 },
    ],
    sessions: [
      { id: 5, name: 'Babak Final & Pitching', startAt: '2025-06-02T01:00:00.000Z', endAt: '2025-06-02T10:00:00.000Z' },
    ],
    targetType: 'all',
    isPaid: true,
    priceLabel: 'Rp 75.000',
  },
  {
    id: 205,
    title: 'Bakti Sosial & Literasi Digital Desa Binaan',
    category: 'Pengabdian',
    categoryId: 4,
    location: 'Desa Randuagung Gresik',
    startAt: '2025-06-14T00:30:00.000Z',
    endAt: '2025-06-14T09:00:00.000Z',
    quota: 40,
    registeredCount: 0,
    description: 'Pengabdian masyarakat pelatihan literasi internet sehat dan UMKM digital.',
    requirements: 'Mahasiswa aktif UISI.',
    status: 'draft',
    documents: [],
    sessions: [
      { id: 6, name: 'Penyuluhan & Pendampingan UMKM', startAt: '2025-06-14T00:30:00.000Z', endAt: '2025-06-14T09:00:00.000Z' },
    ],
    targetType: 'all',
    isPaid: false,
    priceLabel: 'Gratis',
  },
];

const INITIAL_PARTICIPANTS: ParticipantRecord[] = [
  {
    id: 1,
    ticketCode: 'TIK-UIUX-2025-001',
    qrToken: 'QR-SIKAT-2025-001-SITI',
    name: 'Siti Nurhaliza',
    nimOrIdentity: '3012210018',
    email: 'siti.nurhaliza22@student.uisi.ac.id',
    phone: '0812-3456-7810',
    studyProgram: 'Informatika',
    participantType: 'Mahasiswa UISI',
    eventId: 201,
    eventTitle: 'Workshop UI/UX Design & Design Thinking Sprint',
    registeredAt: '05 Mei 2025, 09:15 WIB',
    verificationStatus: 'Terverifikasi',
    paymentStatus: 'Lunas',
    paymentAmount: 25000,
    paymentMethod: 'QRIS Bank Mandiri',
    paymentRef: 'INV-20250505-0018',
    attendanceStatus: 'Hadir',
    attendedSession: 'Sesi 1 - Design Research & Wireframe',
    checkInTime: '15 Mei 2025, 08:48 WIB',
    certificateStatus: 'Tersedia',
    certificateFileName: 'Sertifikat_3012210018_Siti_Nurhaliza.pdf',
    certificateNumber: 'CERT/HIMAFORKA/V/2025/001',
  },
  {
    id: 2,
    ticketCode: 'TIK-UIUX-2025-002',
    qrToken: 'QR-SIKAT-2025-002-RAFI',
    name: 'Rafi Pratama Putra',
    nimOrIdentity: '3012310042',
    email: 'rafi.putra23@student.uisi.ac.id',
    phone: '0813-8890-1123',
    studyProgram: 'Sistem Informasi',
    participantType: 'Mahasiswa UISI',
    eventId: 201,
    eventTitle: 'Workshop UI/UX Design & Design Thinking Sprint',
    registeredAt: '06 Mei 2025, 14:20 WIB',
    verificationStatus: 'Terverifikasi',
    paymentStatus: 'Menunggu Verifikasi',
    paymentAmount: 25000,
    paymentMethod: 'Transfer BCA',
    paymentRef: 'INV-20250506-0042',
    attendanceStatus: 'Belum Hadir',
    attendedSession: null,
    checkInTime: null,
    certificateStatus: 'Belum Diunggah',
    certificateFileName: null,
    certificateNumber: null,
  },
  {
    id: 3,
    ticketCode: 'TIK-UIUX-2025-003',
    qrToken: 'QR-SIKAT-2025-003-BAGAS',
    name: 'Bagas Adi Saputra',
    nimOrIdentity: 'UMUM-3525019281',
    email: 'bagas.saputra@gmail.com',
    phone: '0857-3210-9988',
    studyProgram: 'Umum / Politeknik Negeri',
    participantType: 'Peserta Umum',
    eventId: 201,
    eventTitle: 'Workshop UI/UX Design & Design Thinking Sprint',
    registeredAt: '07 Mei 2025, 11:05 WIB',
    verificationStatus: 'Menunggu Verifikasi',
    paymentStatus: 'Menunggu Verifikasi',
    paymentAmount: 25000,
    paymentMethod: 'QRIS Gopay',
    paymentRef: 'INV-20250507-0089',
    attendanceStatus: 'Belum Hadir',
    attendedSession: null,
    checkInTime: null,
    certificateStatus: 'Belum Diunggah',
    certificateFileName: null,
    certificateNumber: null,
  },
  {
    id: 4,
    ticketCode: 'TIK-SEM-2025-014',
    qrToken: 'QR-SIKAT-2025-014-NADIA',
    name: 'Nadia Putri Maharani',
    nimOrIdentity: '3012210009',
    email: 'nadia.maharani22@student.uisi.ac.id',
    phone: '0821-4455-6677',
    studyProgram: 'Desain Komunikasi Visual',
    participantType: 'Mahasiswa UISI',
    eventId: 202,
    eventTitle: 'Seminar Teknologi Digital: AI & Cloud Talenta UISI',
    registeredAt: '03 Mei 2025, 16:40 WIB',
    verificationStatus: 'Terverifikasi',
    paymentStatus: 'Gratis',
    paymentAmount: 0,
    paymentMethod: 'Tanpa Biaya (Gratis)',
    paymentRef: 'FREE-20250503-0009',
    attendanceStatus: 'Hadir',
    attendedSession: 'Sesi Utama Seminar Nasional',
    checkInTime: '10 Mei 2025, 08:22 WIB',
    certificateStatus: 'Tersedia',
    certificateFileName: 'Sertifikat_3012210009_Nadia_Putri.pdf',
    certificateNumber: 'CERT/HIMAFORKA/V/2025/014',
  },
  {
    id: 5,
    ticketCode: 'TIK-UIUX-2025-005',
    qrToken: 'QR-SIKAT-2025-005-DIMAS',
    name: 'Dimas Arya Wijaya',
    nimOrIdentity: '3012410027',
    email: 'dimas.wijaya24@student.uisi.ac.id',
    phone: '0819-7700-3344',
    studyProgram: 'Informatika',
    participantType: 'Mahasiswa UISI',
    eventId: 201,
    eventTitle: 'Workshop UI/UX Design & Design Thinking Sprint',
    registeredAt: '07 Mei 2025, 19:30 WIB',
    verificationStatus: 'Terverifikasi',
    paymentStatus: 'Lunas',
    paymentAmount: 25000,
    paymentMethod: 'QRIS BRI',
    paymentRef: 'INV-20250507-0104',
    attendanceStatus: 'Hadir',
    attendedSession: 'Sesi 1 - Design Research & Wireframe',
    checkInTime: '15 Mei 2025, 08:55 WIB',
    certificateStatus: 'Belum Diunggah',
    certificateFileName: null,
    certificateNumber: null,
  },
];

const MONTHLY_BARS = [
  { month: 'Jan', count: 1 },
  { month: 'Feb', count: 2 },
  { month: 'Mar', count: 3 },
  { month: 'Apr', count: 2 },
  { month: 'Mei', count: 5 },
  { month: 'Jun', count: 3 },
  { month: 'Jul', count: 1 },
  { month: 'Agu', count: 2 },
  { month: 'Sep', count: 2 },
  { month: 'Okt', count: 1 },
  { month: 'Nov', count: 1 },
  { month: 'Des', count: 1 },
];

function toLocalDatetimeInputValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '2025-06-20T09:00';
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 16);
}

function localInputToUtcIso(localValue: string): string {
  if (!localValue) return new Date().toISOString();
  // Interpret input as WIB (+07:00)
  const parsed = new Date(`${localValue}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return new Date().toISOString();
  return parsed.toISOString();
}

function statusBadge(status: OrmawaEventRecord['status']) {
  switch (status) {
    case 'approved':
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11.5px] font-bold">
          Disetujui
        </span>
      );
    case 'submitted':
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#dbeafe] text-[#005faf] text-[11.5px] font-bold">
          Menunggu Persetujuan
        </span>
      );
    case 'revision':
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11.5px] font-bold">
          Perlu Revisi
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[11.5px] font-bold">
          Ditolak
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11.5px] font-bold">
          Draft
        </span>
      );
  }
}

export default function AdminOrmawaPortal({
  user,
  onLogout,
  notifications,
  unreadCount,
  notificationSource,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}: AdminOrmawaPortalProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Use only the organization assigned to this account; never guess an organization ID.
  const activeOrgId = useMemo(() => {
    const assignment = user?.roles.find((r) => r.role === 'admin_ormawa' && r.organizationId);
    return assignment?.organizationId ?? 0;
  }, [user]);

  const [activeOrgNameFromApi, setActiveOrgNameFromApi] = useState('');
  const activeOrgName = activeOrgNameFromApi || `Organisasi #${activeOrgId}`;

  const [events, setEvents] = useState<OrmawaEventRecord[]>(SAMPLE_ORMAWA_EVENTS);
  const [dataSource, setDataSource] = useState<'api' | 'preview'>('preview');
  const [orgEventsReady, setOrgEventsReady] = useState(false);
  const [orgEventsError, setOrgEventsError] = useState<string | null>(null);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [studyPrograms, setStudyPrograms] = useState<StudyProgram[]>([
    { id: 1, name: 'Informatika' },
    { id: 2, name: 'Sistem Informasi' },
    { id: 3, name: 'Manajemen' },
    { id: 4, name: 'Desain Komunikasi Visual' },
  ]);

  const [selectedEventId, setSelectedEventId] = useState<number>(SAMPLE_ORMAWA_EVENTS[0].id);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Calendar state (/admin-ormawa/kalender)
  const [calendarMonth, setCalendarMonth] = useState<{ year: number; month: number }>({
    year: 2025,
    month: 4, // May 2025 (0-indexed)
  });
  const [calendarItems, setCalendarItems] = useState<CalendarEventItem[]>([]);
  const [selectedDay, setSelectedDay] = useState<number>(15);
  const [calendarStatusFilter, setCalendarStatusFilter] = useState<string>('ALL');
  const [calendarQuery, setCalendarQuery] = useState('');

  // Pengajuan Kegiatan form state (/admin-ormawa/pengajuan)
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<number | null>(null);
  const [formLocation, setFormLocation] = useState('');
  const [formFacilities, setFormFacilities] = useState('');
  const [formContactName, setFormContactName] = useState('');
  const [formContactPhone, setFormContactPhone] = useState('');
  const [formContactEmail, setFormContactEmail] = useState('');
  const [formQuota, setFormQuota] = useState<number>(100);
  const [formStartAt, setFormStartAt] = useState('2025-06-21T08:30');
  const [formEndAt, setFormEndAt] = useState('2025-06-21T15:30');
  const [formRegStart, setFormRegStart] = useState('2025-06-01T08:00');
  const [formRegEnd, setFormRegEnd] = useState('2025-06-19T23:59');
  const [formDescription, setFormDescription] = useState('');
  const [formRequirements, setFormRequirements] = useState('');
  const [formTargetType, setFormTargetType] = useState<'all' | 'restricted'>('all');
  const [formAllowExternal, setFormAllowExternal] = useState(false);
  const [formTargetProdiId, setFormTargetProdiId] = useState<number>(1);
  const [formTargetYear, setFormTargetYear] = useState<number>(2023);
  const [formSessions, setFormSessions] = useState<
    { name: string; startAt: string; endAt: string }[]
  >([
    {
      name: 'Sesi Utama Kegiatan',
      startAt: '2025-06-21T08:30',
      endAt: '2025-06-21T15:30',
    },
  ]);
  const [proposalFile, setProposalFile] = useState<File | null>(null);
  const [kakFile, setKakFile] = useState<File | null>(null);
  const [savingSubmission, setSavingSubmission] = useState(false);
  const [conflictErrors, setConflictErrors] = useState<ScheduleConflictItem[]>([]);

  // Search/filter states across tables
  const [eventSearch, setEventSearch] = useState('');
  const [eventStatusFilter, setEventStatusFilter] = useState<string>('ALL');

  // Participants, Payments, Tickets, QR Attendance, Certificates state
  const [participants, setParticipants] = useState<ParticipantRecord[]>(INITIAL_PARTICIPANTS);
  const [activeOperationalEventId, setActiveOperationalEventId] = useState<number>(201);
  const [participantSearch, setParticipantSearch] = useState('');
  const [participantFilter, setParticipantFilter] = useState<string>('ALL');
  const [selectedParticipantId, setSelectedParticipantId] = useState<number>(1);

  // Manual participant form
  const [newPartName, setNewPartName] = useState('');
  const [newPartNim, setNewPartNim] = useState('');
  const [newPartEmail, setNewPartEmail] = useState('');
  const [newPartPhone, setNewPartPhone] = useState('');
  const [newPartType, setNewPartType] = useState<'Mahasiswa UISI' | 'Peserta Umum'>('Mahasiswa UISI');
  const [newPartProdi, setNewPartProdi] = useState('Informatika');
  const [newPartTicketTypeId, setNewPartTicketTypeId] = useState<number | null>(null);
  const [externalPaymentLink, setExternalPaymentLink] = useState('');

  // Payment verification note
  const [paymentVerifyNote, setPaymentVerifyNote] = useState('');
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [ticketTypeName, setTicketTypeName] = useState('Umum');
  const [ticketTypePrice, setTicketTypePrice] = useState('0');
  const [ticketTypeQuota, setTicketTypeQuota] = useState('');
  const [paymentRefresh, setPaymentRefresh] = useState(0);

  // QR Attendance scanner state (/admin-ormawa/presensi-qr)
  const [attendanceMode, setAttendanceMode] = useState<'once' | 'per_session'>('per_session');
  const [selectedSessionName, setSelectedSessionName] = useState<string>(
    'Sesi 1 - Design Research & Wireframe',
  );
  const [qrInputToken, setQrInputToken] = useState('');
  const [lastScanResult, setLastScanResult] = useState<{
    status: 'success' | 'duplicate' | 'invalid';
    message: string;
    participant?: ParticipantRecord;
  } | null>(null);

  // Certificate upload tabs (/admin-ormawa/sertifikat)
  const [certTab, setCertTab] = useState<'bulk' | 'individual'>('bulk');
  const [bulkCertFiles, setBulkCertFiles] = useState<File[]>([]);
  const [individualCertTargetId, setIndividualCertTargetId] = useState<number>(5);
  const [individualCertFile, setIndividualCertFile] = useState<File | null>(null);

  // Load real backend events & categories when available
  const fetchOrgEventsPayload = useCallback(async () => {
    const [catRes, listRes] = await Promise.all([
      publicEventsApi.listCategories().catch(() => null),
      orgEventsApi.listOrgEvents(activeOrgId),
    ]);

    const details = await Promise.all(
      listRes.events.map((item) =>
        orgEventsApi
          .getOrgEvent(activeOrgId, item.id)
          .catch((): OrgEventDetail | null => null),
      ),
    );

    const mapped: OrmawaEventRecord[] = listRes.events.map((summary, idx) => {
      const detail = details[idx];
      return {
        id: summary.id,
        title: detail?.event.title ?? summary.title,
        category: detail?.event.category ?? summary.category ?? 'Belum dikategorikan',
        categoryId: detail?.event.categoryId ?? summary.categoryId,
        location: detail?.event.location ?? 'Kampus UISI Gresik',
        facilities: detail?.event.facilities ?? '',
        contactName: detail?.event.contactName ?? '',
        contactPhone: detail?.event.contactPhone ?? '',
        contactEmail: detail?.event.contactEmail ?? '',
        startAt: detail?.event.startAt ?? summary.startAt,
        endAt: detail?.event.endAt ?? summary.endAt,
        quota: detail?.event.quota ?? 100,
        registeredCount: 0,
        description: detail?.event.description ?? '',
        requirements: detail?.event.requirements ?? '',
        allowExternal: detail?.event.allowExternal ?? false,
        status: detail?.event.status ?? summary.approvalStatus,
        documents: detail?.documents ?? [],
        sessions:
          detail?.sessions && detail.sessions.length > 0
            ? detail.sessions
            : [{ name: 'Sesi Utama', startAt: summary.startAt, endAt: summary.endAt }],
        targetType:
          detail?.targets?.some((t) => t.type === 'restricted') ? 'restricted' : 'all',
        isPaid: false,
        priceLabel: 'Gratis',
      };
    });

    return { categories: catRes?.categories ?? null, mapped };
  }, [activeOrgId]);

  useEffect(() => {
    if (!user || activeOrgId < 1) {
      setActiveOrgNameFromApi('');
      return;
    }
    let active = true;
    setActiveOrgNameFromApi('');
    orgEventsApi.getOrganization(activeOrgId)
      .then(({ organization }) => {
        if (active) setActiveOrgNameFromApi(organization.abbreviation || organization.name);
      })
      .catch(() => {
        if (active) setActiveOrgNameFromApi('');
      });
    return () => { active = false; };
  }, [activeOrgId, user]);

  const loadOrgEvents = useCallback(async () => {
    setOrgEventsReady(false);
    setOrgEventsError(null);
    if (!user || activeOrgId < 1) {
      setEvents([]);
      setSelectedEventId(0);
      setActiveOperationalEventId(0);
      setParticipants([]);
      setDataSource('preview');
      setOrgEventsError(user
        ? `Akun ini belum memiliki role admin_ormawa aktif. Role terdeteksi: ${user.roles.length ? user.roles.map((role) => `${role.role}${role.organizationId ? ` (Organisasi ${role.organizationId})` : ''}`).join(', ') : 'tidak ada'}.`
        : 'Sesi login belum dimuat. Silakan masuk kembali.');
      setOrgEventsReady(true);
      return;
    }
    try {
      const { categories: nextCats, mapped } = await fetchOrgEventsPayload();
      if (nextCats) {
        setCategories(nextCats);
        setFormCategoryId((current) =>
          current != null && nextCats.some((category) => category.id === current)
            ? current
            : nextCats[0]?.id ?? null,
        );
      }
      setEvents(mapped);
      setSelectedEventId(mapped[0]?.id ?? 0);
      setActiveOperationalEventId(mapped[0]?.id ?? 0);
      if (mapped.length === 0) setParticipants([]);
      setDataSource('api');
    } catch (error) {
      setEvents([]);
      setSelectedEventId(0);
      setActiveOperationalEventId(0);
      setParticipants([]);
      setDataSource('preview');
      setOrgEventsError(error instanceof ApiError
        ? `HTTP ${error.status}: ${error.message}`
        : error instanceof Error ? error.message : 'Tidak dapat menghubungi API organisasi.');
    } finally {
      setOrgEventsReady(true);
    }
  }, [activeOrgId, fetchOrgEventsPayload, user]);

  useEffect(() => {
    let active = true;
    setOrgEventsReady(false);
    setOrgEventsError(null);
    if (!user || activeOrgId < 1) {
      setEvents([]);
      setSelectedEventId(0);
      setActiveOperationalEventId(0);
      setParticipants([]);
      setDataSource('preview');
      setOrgEventsError(user
        ? `Akun ini belum memiliki role admin_ormawa aktif. Role terdeteksi: ${user.roles.length ? user.roles.map((role) => `${role.role}${role.organizationId ? ` (Organisasi ${role.organizationId})` : ''}`).join(', ') : 'tidak ada'}.`
        : 'Sesi login belum dimuat. Silakan masuk kembali.');
      setOrgEventsReady(true);
      return () => { active = false; };
    }
    fetchOrgEventsPayload()
      .then(({ categories: nextCats, mapped }) => {
        if (!active) return;
        if (nextCats) {
          setCategories(nextCats);
          setFormCategoryId((current) =>
            current != null && nextCats.some((category) => category.id === current)
              ? current
              : nextCats[0]?.id ?? null,
          );
        }
        setEvents(mapped);
        setSelectedEventId(mapped[0]?.id ?? 0);
        setActiveOperationalEventId(mapped[0]?.id ?? 0);
        if (mapped.length === 0) setParticipants([]);
        setDataSource('api');
      })
      .catch((error) => {
        if (active) {
          setEvents([]);
          setSelectedEventId(0);
          setActiveOperationalEventId(0);
          setParticipants([]);
          setDataSource('preview');
          setOrgEventsError(error instanceof ApiError
            ? `HTTP ${error.status}: ${error.message}`
            : error instanceof Error ? error.message : 'Tidak dapat menghubungi API organisasi.');
        }
      })
      .finally(() => {
        if (active) setOrgEventsReady(true);
      });

    adminApi
      .listStudyPrograms()
      .then((res) => {
        if (active && res.studyPrograms.length > 0) setStudyPrograms(res.studyPrograms);
      })
      .catch(() => null);

    return () => {
      active = false;
    };
  }, [activeOrgId, fetchOrgEventsPayload, user]);

  // Load organization calendar range
  useEffect(() => {
    if (!user || activeOrgId < 1) {
      setCalendarItems([]);
      return;
    }
    const start = new Date(Date.UTC(calendarMonth.year, calendarMonth.month, 1));
    const end = new Date(Date.UTC(calendarMonth.year, calendarMonth.month + 1, 0));
    const fromStr = start.toISOString().slice(0, 10);
    const toStr = end.toISOString().slice(0, 10);

    orgEventsApi
      .getOrgCalendar(activeOrgId, fromStr, toStr)
      .then((res) => {
        setCalendarItems(res.events);
      })
      .catch(() => {
        // Derive calendar items from local events
        const derived: CalendarEventItem[] = events.map((ev) => ({
          id: ev.id,
          title: ev.title,
          location: ev.location,
          startAt: ev.startAt,
          endAt: ev.endAt,
          status: ev.status,
          organizationId: activeOrgId,
          organization: activeOrgName,
          categoryId: ev.categoryId,
          category: ev.category,
          sessions: ev.sessions.map((s, idx) => ({
            id: s.id ?? idx + 1,
            name: s.name,
            startAt: s.startAt,
            endAt: s.endAt,
          })),
        }));
        setCalendarItems(derived);
      });
  }, [activeOrgId, activeOrgName, calendarMonth, events, user]);

  const navItems: SidebarNavItem[] = useMemo(
    () => [
      {
        to: '/admin-ormawa',
        label: 'Dashboard',
        icon: <LayoutDashboard className="w-4.5 h-4.5" />,
        end: true,
      },
      {
        to: '/admin-ormawa/kalender',
        label: 'Kalender Kegiatan',
        icon: <Calendar className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/pengajuan',
        label: 'Pengajuan Kegiatan',
        icon: <FileUp className="w-4.5 h-4.5" />,
        badge: events.filter((e) => e.status === 'revision').length || undefined,
      },
      {
        to: '/admin-ormawa/kegiatan',
        label: 'Manajemen Kegiatan',
        icon: <ClipboardCheck className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/peserta',
        label: 'Manajemen Peserta',
        icon: <Users className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/pembayaran',
        label: 'Verifikasi Pembayaran',
        icon: <CreditCard className="w-4.5 h-4.5" />,
        badge:
          participants.filter((p) => p.paymentStatus === 'Menunggu Verifikasi').length ||
          undefined,
      },
      {
        to: '/admin-ormawa/tiket',
        label: 'Manajemen Tiket',
        icon: <Ticket className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/presensi-qr',
        label: 'Presensi QR',
        icon: <QrCode className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/rekap-presensi',
        label: 'Rekap Presensi',
        icon: <CheckCircle2 className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/sertifikat',
        label: 'Manajemen Sertifikat',
        icon: <Award className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/riwayat',
        label: 'Riwayat Kegiatan',
        icon: <History className="w-4.5 h-4.5" />,
      },
      {
        to: '/admin-ormawa/notifikasi',
        label: 'Notifikasi',
        icon: <Bell className="w-4.5 h-4.5" />,
        badge: unreadCount || undefined,
      },
      {
        to: '/admin-ormawa/profil',
        label: 'Profil Saya',
        icon: <User className="w-4.5 h-4.5" />,
      },
    ],
    [events, participants, unreadCount],
  );

  // Determine current sub-page metadata
  const pageMeta = useMemo(() => {
    if (pathname.startsWith('/admin-ormawa/kalender')) {
      return {
        title: 'Kalender Kegiatan Ormawa',
        subtitle: 'Pantau jadwal kegiatan internal dan cegah benturan lokasi maupun waktu pelaksanaan.',
        breadcrumb: 'Kalender Kegiatan',
      };
    }
    if (pathname.startsWith('/admin-ormawa/pengajuan')) {
      return {
        title: 'Pengajuan Kegiatan',
        subtitle: 'Susun draf kegiatan, unggah Proposal & KAK (PDF), dan ajukan ke Kemahasiswaan.',
        breadcrumb: 'Pengajuan Kegiatan',
      };
    }
    if (pathname.startsWith('/admin-ormawa/kegiatan')) {
      return {
        title: 'Manajemen Kegiatan',
        subtitle: 'Kelola daftar kegiatan aktif, kuota pendaftaran, sesi acara, dan publikasi.',
        breadcrumb: 'Manajemen Kegiatan',
      };
    }
    if (pathname.startsWith('/admin-ormawa/peserta')) {
      return {
        title: 'Manajemen Peserta',
        subtitle: 'Kelola data pendaftar mahasiswa UISI dan verifikasi identitas peserta eksternal.',
        breadcrumb: 'Manajemen Peserta',
      };
    }
    if (pathname.startsWith('/admin-ormawa/pembayaran')) {
      return {
        title: 'Verifikasi Pembayaran',
        subtitle: 'Periksa bukti pembayaran kegiatan berbayar sebelum tiket QR diterbitkan.',
        breadcrumb: 'Verifikasi Pembayaran',
      };
    }
    if (pathname.startsWith('/admin-ormawa/tiket')) {
      return {
        title: 'Manajemen Tiket Digital',
        subtitle: 'Pantau penerbitan e-tiket dan kode QR unik peserta terverifikasi.',
        breadcrumb: 'Manajemen Tiket',
      };
    }
    if (pathname.startsWith('/admin-ormawa/presensi-qr')) {
      return {
        title: 'Presensi QR Kegiatan',
        subtitle: 'Validasi kehadiran peserta menggunakan pemindaian kode QR satu kali atau per sesi.',
        breadcrumb: 'Presensi QR',
      };
    }
    if (pathname.startsWith('/admin-ormawa/rekap-presensi')) {
      return {
        title: 'Rekap Presensi Kegiatan',
        subtitle: 'Analisis statistik kehadiran per sesi dan ekspor laporan resmi presensi (CSV).',
        breadcrumb: 'Rekap Presensi',
      };
    }
    if (pathname.startsWith('/admin-ormawa/sertifikat')) {
      return {
        title: 'Manajemen Sertifikat',
        subtitle: 'Unggah e-sertifikat PDF secara individual maupun massal bagi peserta yang hadir.',
        breadcrumb: 'Manajemen Sertifikat',
      };
    }
    if (pathname.startsWith('/admin-ormawa/riwayat')) {
      return {
        title: 'Riwayat Kegiatan Ormawa',
        subtitle: 'Arsip seluruh kegiatan yang telah terlaksana beserta rekap peserta dan sertifikat.',
        breadcrumb: 'Riwayat Kegiatan',
      };
    }
    if (pathname.startsWith('/admin-ormawa/notifikasi')) {
      return {
        title: 'Pusat Notifikasi',
        subtitle: 'Pemberitahuan status review KAK, persetujuan kegiatan, dan aktivitas pendaftaran.',
        breadcrumb: 'Notifikasi',
      };
    }
    if (pathname.startsWith('/admin-ormawa/profil')) {
      return {
        title: 'Profil Admin Ormawa',
        subtitle: 'Informasi akun pengurus organisasi mahasiswa dan hak akses aktif.',
        breadcrumb: 'Profil Saya',
      };
    }
    return {
      title: 'Dashboard Admin Ormawa',
      subtitle: 'Selamat Datang, Admin Ormawa',
      breadcrumb: undefined,
    };
  }, [pathname]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? events[0],
    [events, selectedEventId],
  );

  const activeOpEvent = useMemo(
    () => events.find((e) => e.id === activeOperationalEventId) ?? events[0],
    [events, activeOperationalEventId],
  );

  const eventParticipants = useMemo(
    () => activeOpEvent
      ? participants.filter((p) => p.eventId === activeOpEvent.id)
      : dataSource === 'preview' ? participants.filter((p) => p.eventId === 201) : [],
    [participants, activeOpEvent, dataSource],
  );
  const activeTicketTypes = useMemo(
    () => ticketTypes.filter((ticket) => ticket.isActive !== false),
    [ticketTypes],
  );

  useEffect(() => {
    if (dataSource !== 'api' || !activeOpEvent?.id) return;
    let active = true;
    Promise.all([
      orgEventsApi.listExternalParticipants(activeOrgId, activeOpEvent.id),
      orgEventsApi.listPayments(activeOrgId, activeOpEvent.id),
    ])
      .then(([{ participants: rows }, { payments }]) => {
        if (!active) return;
        const externalRows: ParticipantRecord[] = rows.map((row: ExternalParticipantRegistration) => ({
          id: 100000000 + row.registrationId,
          backendRegistrationId: row.registrationId,
          ticketCode: row.ticketCode ?? (Number(row.price ?? 0) > 0 ? 'Menunggu pembayaran' : 'Menunggu verifikasi'),
          qrToken: '',
          name: row.name,
          nimOrIdentity: '-',
          email: row.email,
          phone: row.phone ?? '-',
          studyProgram: row.institution ?? 'Peserta eksternal',
          participantType: 'Peserta Umum',
          eventId: activeOpEvent.id,
          eventTitle: activeOpEvent.title,
          registeredAt: row.registeredAt ? formatWibDateTime(row.registeredAt) : '-',
          verificationStatus: row.status === 'registered'
            ? 'Terverifikasi'
            : row.status === 'rejected' ? 'Ditolak' : 'Menunggu Verifikasi',
          paymentStatus: Number(row.price ?? 0) > 0 ? 'Menunggu Verifikasi' : 'Gratis',
          paymentAmount: Number(row.price ?? 0),
          paymentMethod: Number(row.price ?? 0) > 0 ? 'Transfer / unggah bukti' : 'Tanpa Biaya (Gratis)',
          paymentRef: '-',
          attendanceStatus: 'Belum Hadir',
          attendedSession: null,
          checkInTime: null,
          certificateStatus: 'Belum Diunggah',
          certificateFileName: null,
          certificateNumber: null,
        }));
        const paymentRows: ParticipantRecord[] = payments.map((payment) => ({
          id: 200000000 + Number(payment.registrationId),
          backendRegistrationId: Number(payment.registrationId),
          backendPaymentId: Number(payment.paymentId),
          ticketCode: '-',
          qrToken: '',
          name: payment.studentName ?? payment.externalName ?? 'Peserta',
          nimOrIdentity: '-',
          email: payment.email ?? '-',
          phone: '-',
          studyProgram: payment.externalParticipantId ? 'Peserta eksternal' : 'Mahasiswa UISI',
          participantType: payment.externalParticipantId ? 'Peserta Umum' : 'Mahasiswa UISI',
          eventId: activeOpEvent.id,
          eventTitle: activeOpEvent.title,
          registeredAt: payment.submittedAt ? formatWibDateTime(payment.submittedAt) : '-',
          verificationStatus: payment.status === 'confirmed' ? 'Terverifikasi'
            : payment.status === 'rejected' ? 'Ditolak' : 'Menunggu Verifikasi',
          paymentStatus: payment.status === 'confirmed' ? 'Lunas'
            : payment.status === 'rejected' ? 'Ditolak' : 'Menunggu Verifikasi',
          paymentAmount: Number(payment.amount),
          paymentMethod: 'Transfer / unggah bukti',
          paymentRef: `Bukti #${payment.paymentId}`,
          attendanceStatus: 'Belum Hadir',
          attendedSession: null,
          checkInTime: null,
          certificateStatus: 'Belum Diunggah',
          certificateFileName: null,
          certificateNumber: null,
        }));
        setParticipants((prev) => [
          ...prev.filter((item) => item.eventId !== activeOpEvent.id),
          ...externalRows,
          ...paymentRows,
        ]);
      })
      .catch(() => null);
    return () => { active = false; };
  }, [activeOpEvent?.id, activeOpEvent?.title, activeOrgId, dataSource, paymentRefresh]);

  useEffect(() => {
    if (dataSource !== 'api' || !activeOpEvent?.id) {
      setTicketTypes([]);
      return;
    }
    setNewPartTicketTypeId(null);
    let active = true;
    orgEventsApi.listTicketTypes(activeOrgId, activeOpEvent.id)
      .then(({ ticketTypes: rows }) => { if (active) setTicketTypes(rows); })
      .catch(() => { if (active) setTicketTypes([]); });
    return () => { active = false; };
  }, [activeOpEvent?.id, activeOrgId, dataSource]);

  const selectedParticipant = useMemo(
    () =>
      participants.find((p) => p.id === selectedParticipantId) ??
      eventParticipants[0] ??
      participants[0],
    [participants, eventParticipants, selectedParticipantId],
  );

  // Populate form for editing an existing draft/revision event
  const handleEditDraftInForm = (ev: OrmawaEventRecord) => {
    setEditingEventId(ev.id);
    setFormTitle(ev.title);
    setFormCategoryId(ev.categoryId);
    setFormLocation(ev.location);
    setFormFacilities(ev.facilities ?? '');
    setFormContactName(ev.contactName ?? '');
    setFormContactPhone(ev.contactPhone ?? '');
    setFormContactEmail(ev.contactEmail ?? '');
    setFormQuota(ev.quota);
    setFormStartAt(toLocalDatetimeInputValue(ev.startAt));
    setFormEndAt(toLocalDatetimeInputValue(ev.endAt));
    setFormDescription(ev.description);
    setFormRequirements(ev.requirements);
    setFormTargetType(ev.targetType);
    setFormAllowExternal(ev.allowExternal ?? false);
    setFormSessions(
      ev.sessions.map((s) => ({
        name: s.name,
        startAt: toLocalDatetimeInputValue(s.startAt),
        endAt: toLocalDatetimeInputValue(s.endAt),
      })),
    );
    setConflictErrors([]);
    navigate('/admin-ormawa/pengajuan');
  };

  const resetSubmissionForm = () => {
    setEditingEventId(null);
    setFormTitle('');
    setFormCategoryId(categories[0]?.id ?? null);
    setFormLocation('');
    setFormFacilities('');
    setFormContactName('');
    setFormContactPhone('');
    setFormContactEmail('');
    setFormQuota(100);
    setFormDescription('');
    setFormRequirements('');
    setFormTargetType('all');
    setFormAllowExternal(false);
    setFormSessions([
      {
        name: 'Sesi Utama Kegiatan',
        startAt: '2025-06-21T08:30',
        endAt: '2025-06-21T15:30',
      },
    ]);
    setProposalFile(null);
    setKakFile(null);
    setConflictErrors([]);
  };

  // Save draft & optionally submit to Kemahasiswaan via real backend API
  const handleSaveOrSubmitEvent = async (submitAfterSave: boolean) => {
    if (!formTitle.trim() || !formLocation.trim() || !formDescription.trim()) {
      setBannerMessage({
        type: 'error',
        text: 'Judul kegiatan, lokasi pelaksanaan, dan deskripsi wajib diisi.',
      });
      return;
    }
    if (formCategoryId == null || !categories.some((category) => category.id === formCategoryId)) {
      setBannerMessage({ type: 'error', text: 'Pilih kategori kegiatan yang tersedia dari database sebelum menyimpan.' });
      return;
    }

    if (!orgEventsReady) {
      setBannerMessage({ type: 'info', text: 'Sedang memuat data organisasi dari server. Tunggu sebentar lalu coba lagi.' });
      return;
    }
    if (dataSource !== 'api') {
      setBannerMessage({ type: 'error', text: 'Pengajuan belum disimpan karena portal belum tersambung ke API organisasi. Masuk kembali dan pastikan kegiatan organisasi berhasil dimuat dari server, lalu coba lagi.' });
      return;
    }

    setSavingSubmission(true);
    setConflictErrors([]);
    setBannerMessage(null);

    const payload = {
      title: formTitle.trim(),
      description: formDescription.trim(),
      location: formLocation.trim(),
      facilities: formFacilities.trim() || null,
      contactName: formContactName.trim() || null,
      contactPhone: formContactPhone.trim() || null,
      contactEmail: formContactEmail.trim() || null,
      requirements: formRequirements.trim() || null,
      startAt: localInputToUtcIso(formStartAt),
      endAt: localInputToUtcIso(formEndAt),
      registrationStart: formRegStart ? localInputToUtcIso(formRegStart) : null,
      registrationEnd: formRegEnd ? localInputToUtcIso(formRegEnd) : null,
      allowExternal: formAllowExternal,
      quota: Number(formQuota) || 50,
      categoryId: formCategoryId,
      sessions: formSessions.map((s) => ({
        name: s.name.trim() || 'Sesi Utama',
        startAt: localInputToUtcIso(s.startAt),
        endAt: localInputToUtcIso(s.endAt),
      })),
      targets:
        formTargetType === 'all'
          ? [{ type: 'all' as const, studyProgramId: null, enrollmentYear: null }]
          : [
              {
                type: 'restricted' as const,
                studyProgramId: formTargetProdiId,
                enrollmentYear: formTargetYear,
              },
            ],
    };

    let targetId = editingEventId;
    try {
      if (targetId && dataSource === 'api') {
        await orgEventsApi.updateDraft(activeOrgId, targetId, payload);
      } else if (dataSource === 'api') {
        const created = await orgEventsApi.createDraft(activeOrgId, payload);
        targetId = created.event.id;
        setEditingEventId(targetId);
      }

      if (dataSource === 'api' && targetId) {
        const savedEvent = await orgEventsApi.getOrgEvent(activeOrgId, targetId);
        const proposalAlreadySaved = savedEvent.event.status === 'draft' &&
          savedEvent.documents.some((document) => document.type === 'proposal');
        const kakAlreadySaved = savedEvent.event.status === 'draft' &&
          savedEvent.documents.some((document) => document.type === 'kak');
        if (proposalFile && !proposalAlreadySaved) {
          await orgEventsApi.uploadDocument(activeOrgId, targetId, 'proposal', proposalFile);
        }
        if (kakFile && !kakAlreadySaved) {
          await orgEventsApi.uploadDocument(activeOrgId, targetId, 'kak', kakFile);
        }
        if (submitAfterSave) {
          await orgEventsApi.submitEvent(activeOrgId, targetId);
        }
        await loadOrgEvents();
        setBannerMessage({
          type: 'success',
          text: submitAfterSave
            ? 'Pengajuan kegiatan beserta dokumen PDF berhasil dikirim ke Kemahasiswaan!'
            : 'Draf kegiatan berhasil disimpan ke server.',
        });
        resetSubmissionForm();
      } else {
        // Offline preview fallback with local schedule conflict check
        const newStartMs = new Date(payload.startAt).getTime();
        const newEndMs = new Date(payload.endAt).getTime();
        const overlapping = events.filter(
          (ev) =>
            ev.id !== editingEventId &&
            ev.status !== 'rejected' &&
            ev.location.trim().toLowerCase() === payload.location.toLowerCase() &&
            new Date(ev.startAt).getTime() < newEndMs &&
            new Date(ev.endAt).getTime() > newStartMs,
        );

        if (overlapping.length > 0) {
          setConflictErrors(
            overlapping.map((ov) => ({
              id: ov.id,
              title: ov.title,
              organizationId: activeOrgId,
              location: ov.location,
              status: ov.status,
              sessionName: ov.sessions[0]?.name ?? 'Sesi Utama',
              startAt: ov.startAt,
              endAt: ov.endAt,
            })),
          );
          setBannerMessage({
            type: 'error',
            text: 'Terdeteksi benturan jadwal lokasi dan waktu dengan kegiatan lain (HTTP 409 Conflict).',
          });
          setSavingSubmission(false);
          return;
        }

        const existingDocs =
          events.find((e) => e.id === editingEventId)?.documents ?? [];
        const updatedDocs: EventDocumentItem[] = [...existingDocs];
        if (proposalFile) {
          const nextVer =
            updatedDocs.filter((d) => d.type === 'proposal').length + 1;
          updatedDocs.push({
            id: Date.now(),
            type: 'proposal',
            fileName: proposalFile.name,
            version: nextVer,
          });
        }
        if (kakFile) {
          const nextVer = updatedDocs.filter((d) => d.type === 'kak').length + 1;
          updatedDocs.push({
            id: Date.now() + 1,
            type: 'kak',
            fileName: kakFile.name,
            version: nextVer,
          });
        }

        const hasProposal = updatedDocs.some((d) => d.type === 'proposal');
        const hasKak = updatedDocs.some((d) => d.type === 'kak');
        if (submitAfterSave && (!hasProposal || !hasKak)) {
          setBannerMessage({
            type: 'error',
            text: 'Dokumen Proposal dan KAK berformat PDF wajib diunggah sebelum mengajukan ke Kemahasiswaan.',
          });
          setSavingSubmission(false);
          return;
        }

        const catName =
          categories.find((c) => c.id === formCategoryId)?.name ?? 'Workshop';
        const nextStatus: OrmawaEventRecord['status'] = submitAfterSave
          ? 'submitted'
          : 'draft';

        if (editingEventId) {
          setEvents((prev) =>
            prev.map((ev) =>
              ev.id === editingEventId
                ? {
                    ...ev,
                    title: payload.title,
                    category: catName,
                    categoryId: formCategoryId,
                    location: payload.location,
                    startAt: payload.startAt,
                    endAt: payload.endAt,
                    quota: payload.quota,
                    description: payload.description,
                    requirements: payload.requirements ?? '',
                    sessions: payload.sessions,
                    targetType: formTargetType,
                    allowExternal: formAllowExternal,
                    documents: updatedDocs,
                    status: nextStatus,
                  }
                : ev,
            ),
          );
        } else {
          const newId = Math.max(0, ...events.map((e) => e.id)) + 1;
          const createdRecord: OrmawaEventRecord = {
            id: newId,
            title: payload.title,
            category: catName,
            categoryId: formCategoryId,
            location: payload.location,
            startAt: payload.startAt,
            endAt: payload.endAt,
            quota: payload.quota,
            registeredCount: 0,
            description: payload.description,
            requirements: payload.requirements ?? '',
            status: nextStatus,
            documents: updatedDocs,
            sessions: payload.sessions,
            targetType: formTargetType,
            allowExternal: formAllowExternal,
            isPaid: false,
            priceLabel: 'Gratis',
          };
          setEvents((prev) => [createdRecord, ...prev]);
          setSelectedEventId(newId);
        }

        setBannerMessage({
          type: 'success',
          text: submitAfterSave
            ? 'Pengajuan kegiatan berhasil dikirim ke Kemahasiswaan (Mode Pratinjau).'
            : 'Draf kegiatan berhasil disimpan (Mode Pratinjau).',
        });
        resetSubmissionForm();
      }
    } catch (err) {
      if (targetId && dataSource === 'api') {
        setEditingEventId(targetId);
        await loadOrgEvents();
      }
      if (err instanceof ApiError) {
        if (err.status === 409 && err.conflicts) {
          setConflictErrors(err.conflicts);
        }
        setBannerMessage({
          type: 'error',
          text: targetId
            ? `Draf #${targetId} tetap tersimpan. ${err.message} Perbaiki bagian yang gagal lalu ajukan kembali dari draf ini.`
            : err.message,
        });
      } else {
        setBannerMessage({
          type: 'error',
          text: targetId
            ? `Draf #${targetId} tetap tersimpan. Koneksi terputus saat mengunggah dokumen atau mengirim pengajuan. Muat ulang data lalu lanjutkan dari draf ini.`
            : 'Gagal menghubungi server backend saat menyimpan pengajuan.',
        });
      }
    } finally {
      setSavingSubmission(false);
    }
  };

  // Upload document directly to an existing event card
  const handleQuickUploadDoc = async (
    eventId: number,
    type: 'proposal' | 'kak',
    file: File | null,
  ) => {
    if (!file) return;
    if (!orgEventsReady || dataSource !== 'api') {
      setBannerMessage({
        type: 'error',
        text: !orgEventsReady
          ? 'Data organisasi masih dimuat dari server. Tunggu sebentar lalu coba lagi.'
          : 'Dokumen belum diunggah karena portal tidak tersambung ke API organisasi.',
      });
      return;
    }
    try {
      if (dataSource === 'api') {
        await orgEventsApi.uploadDocument(activeOrgId, eventId, type, file);
        await loadOrgEvents();
      } else {
        setEvents((prev) =>
          prev.map((ev) => {
            if (ev.id !== eventId) return ev;
            const nextVer = ev.documents.filter((d) => d.type === type).length + 1;
            return {
              ...ev,
              documents: [
                ...ev.documents,
                { id: Date.now(), type, fileName: file.name, version: nextVer },
              ],
            };
          }),
        );
      }
      setBannerMessage({
        type: 'success',
        text: `Dokumen ${type.toUpperCase()} (${file.name}) berhasil diunggah.`,
      });
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Gagal mengunggah dokumen PDF.',
      });
    }
  };

  const handleSubmitExistingDraft = async (ev: OrmawaEventRecord) => {
    if (!orgEventsReady || dataSource !== 'api') {
      setBannerMessage({
        type: 'error',
        text: !orgEventsReady
          ? 'Data organisasi masih dimuat dari server. Tunggu sebentar lalu coba lagi.'
          : 'Pengajuan tidak dikirim karena portal belum tersambung ke API organisasi. Segarkan halaman atau masuk kembali.',
      });
      return;
    }
    try {
      if (dataSource === 'api') {
        await orgEventsApi.submitEvent(activeOrgId, ev.id);
        await loadOrgEvents();
      } else {
        const hasProp = ev.documents.some((d) => d.type === 'proposal');
        const hasKak = ev.documents.some((d) => d.type === 'kak');
        if (!hasProp || !hasKak) {
          setBannerMessage({
            type: 'error',
            text: 'Unggah Proposal PDF dan KAK PDF terlebih dahulu sebelum mengajukan kegiatan.',
          });
          return;
        }
        setEvents((prev) =>
          prev.map((item) =>
            item.id === ev.id ? { ...item, status: 'submitted' } : item,
          ),
        );
      }
      setBannerMessage({
        type: 'success',
        text: `Kegiatan "${ev.title}" berhasil diajukan ke Kemahasiswaan.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.conflicts) {
        setConflictErrors(err.conflicts);
      }
      setBannerMessage({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Gagal mengirim pengajuan.',
      });
    }
  };

  // Manual participant add handler
  const handleAddManualParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartName.trim() || !newPartEmail.trim() ||
        (newPartType === 'Mahasiswa UISI' && !newPartNim.trim())) {
      setBannerMessage({
        type: 'error',
        text: 'Nama dan email wajib diisi. NIM/identitas wajib untuk mahasiswa UISI.',
      });
      return;
    }
    if (dataSource === 'api' && newPartType === 'Peserta Umum' && activeTicketTypes.length > 1 && !newPartTicketTypeId) {
      setBannerMessage({ type: 'error', text: 'Pilih jenis tiket untuk peserta eksternal.' });
      return;
    }
    if (dataSource === 'api' && newPartType === 'Peserta Umum') {
      try {
        const result = await orgEventsApi.addExternalParticipant(activeOrgId, activeOpEvent.id, {
          name: newPartName.trim(),
          email: newPartEmail.trim(),
          institution: newPartProdi.trim() || null,
          phone: newPartPhone.trim() || null,
          ...(newPartTicketTypeId ? { ticketTypeId: newPartTicketTypeId } :
            activeTicketTypes.length === 1 && activeTicketTypes[0].id ? { ticketTypeId: activeTicketTypes[0].id } : {}),
        });
        const row = result.participant;
        const isPaid = Number(row.price ?? 0) > 0;
        if (isPaid && row.paymentAccessToken) {
          setExternalPaymentLink(`${window.location.origin}/external-payment/${row.registrationId}#${encodeURIComponent(row.paymentAccessToken)}`);
        } else {
          setExternalPaymentLink('');
        }
        const created: ParticipantRecord = {
          id: 100000000 + row.registrationId,
          backendRegistrationId: row.registrationId,
          ticketCode: isPaid ? 'Menunggu pembayaran' : 'Menunggu verifikasi',
          qrToken: '',
          name: row.name,
          nimOrIdentity: '-',
          email: row.email,
          phone: newPartPhone.trim() || '-',
          studyProgram: newPartProdi.trim() || 'Peserta eksternal',
          participantType: 'Peserta Umum',
          eventId: activeOpEvent.id,
          eventTitle: activeOpEvent.title,
          registeredAt: 'Baru saja',
          verificationStatus: 'Menunggu Verifikasi',
          paymentStatus: isPaid ? 'Menunggu Verifikasi' : 'Gratis',
          paymentAmount: Number(row.price ?? 0),
          paymentMethod: isPaid ? 'Transfer / unggah bukti' : 'Tanpa Biaya (Gratis)',
          paymentRef: '-',
          attendanceStatus: 'Belum Hadir',
          attendedSession: null,
          checkInTime: null,
          certificateStatus: 'Belum Diunggah',
          certificateFileName: null,
          certificateNumber: null,
        };
        setParticipants((prev) => [created, ...prev]);
        setSelectedParticipantId(created.id);
        setNewPartName('');
        setNewPartNim('');
        setNewPartEmail('');
        setNewPartPhone('');
        setBannerMessage({ type: 'success', text: isPaid ? 'Peserta eksternal didaftarkan. Bagikan tautan pembayaran di bawah kepada peserta.' : 'Peserta eksternal dicatat dan menunggu verifikasi.' });
      } catch (error) {
        setBannerMessage({ type: 'error', text: error instanceof Error ? error.message : 'Gagal menambahkan peserta eksternal.' });
      }
      return;
    }
    const nextId = Math.max(0, ...participants.map((p) => p.id)) + 1;
    const codeSuffix = String(nextId).padStart(3, '0');
    const created: ParticipantRecord = {
      id: nextId,
      ticketCode: `TIK-ORM-2025-${codeSuffix}`,
      qrToken: `QR-SIKAT-2025-${codeSuffix}-${newPartName.trim().split(' ')[0].toUpperCase()}`,
      name: newPartName.trim(),
      nimOrIdentity: newPartNim.trim(),
      email: newPartEmail.trim(),
      phone: newPartPhone.trim() || '0812-0000-0000',
      studyProgram: newPartProdi,
      participantType: newPartType,
      eventId: activeOpEvent.id,
      eventTitle: activeOpEvent.title,
      registeredAt: 'Baru saja (Input Manual Admin)',
      verificationStatus:
        newPartType === 'Mahasiswa UISI' ? 'Terverifikasi' : 'Menunggu Verifikasi',
      paymentStatus: activeOpEvent.isPaid ? 'Menunggu Verifikasi' : 'Gratis',
      paymentAmount: activeOpEvent.isPaid ? 25000 : 0,
      paymentMethod: activeOpEvent.isPaid ? 'Transfer Manual' : 'Tanpa Biaya (Gratis)',
      paymentRef: `MAN-20250508-${codeSuffix}`,
      attendanceStatus: 'Belum Hadir',
      attendedSession: null,
      checkInTime: null,
      certificateStatus: 'Belum Diunggah',
      certificateFileName: null,
      certificateNumber: null,
    };
    setParticipants((prev) => [created, ...prev]);
    setSelectedParticipantId(nextId);
    setNewPartName('');
    setNewPartNim('');
    setNewPartEmail('');
    setNewPartPhone('');
    setBannerMessage({
      type: 'success',
      text: `Peserta "${created.name}" berhasil ditambahkan ke kegiatan ${activeOpEvent.title}.`,
    });
  };

  // Verify external participant identity (FR-11)
  const handleVerifyParticipant = async (
    participantId: number,
    decision: 'Terverifikasi' | 'Ditolak',
  ) => {
    const participant = participants.find((item) => item.id === participantId);
    if (dataSource === 'api' && participant?.participantType === 'Peserta Umum') {
      try {
        const result = await orgEventsApi.verifyExternalParticipant(
          activeOrgId,
          activeOpEvent.id,
          participant?.backendRegistrationId ?? participantId,
          decision === 'Terverifikasi' ? 'verified' : 'rejected',
        );
        setParticipants((prev) => prev.map((item) => item.id === participantId
          ? {
              ...item,
              verificationStatus: decision,
              ticketCode: result.registration.ticketCode ?? item.ticketCode,
            }
          : item));
        setBannerMessage({ type: decision === 'Terverifikasi' ? 'success' : 'info', text: `Status verifikasi peserta berhasil diubah menjadi ${decision}.` });
      } catch (error) {
        setBannerMessage({ type: 'error', text: error instanceof Error ? error.message : 'Gagal memproses verifikasi peserta.' });
      }
      return;
    }
    setParticipants((prev) =>
      prev.map((p) =>
        p.id === participantId ? { ...p, verificationStatus: decision } : p,
      ),
    );
    setBannerMessage({
      type: decision === 'Terverifikasi' ? 'success' : 'info',
      text: `Status verifikasi peserta berhasil diubah menjadi ${decision}.`,
    });
  };

  // Verify payment transaction (FR-12)
  const handleVerifyPayment = async (
    participantId: number,
    decision: 'Lunas' | 'Ditolak',
  ) => {
    const participant = participants.find((item) => item.id === participantId);
    if (dataSource === 'api' && (!participant?.backendPaymentId || !participant.backendRegistrationId)) {
      setBannerMessage({ type: 'error', text: 'Tidak ada bukti pembayaran dari server yang dapat diverifikasi.' });
      return;
    }
    if (dataSource === 'api' && participant?.backendPaymentId && participant.backendRegistrationId) {
      if (decision === 'Ditolak' && !paymentVerifyNote.trim()) {
        setBannerMessage({ type: 'error', text: 'Isi catatan alasan penolakan sebelum memproses.' });
        return;
      }
      try {
        const result = await orgEventsApi.reviewPayment(
          activeOrgId,
          activeOpEvent.id,
          participant.backendRegistrationId,
          participant.backendPaymentId,
          decision === 'Lunas' ? 'confirmed' : 'rejected',
          paymentVerifyNote.trim() || undefined,
        );
        setParticipants((prev) => prev.map((item) => item.id === participantId
          ? {
              ...item,
              paymentStatus: decision,
              verificationStatus: decision === 'Lunas' ? 'Terverifikasi' : item.verificationStatus,
              ticketCode: result.registration.ticketCode ?? item.ticketCode,
            }
          : item));
        setPaymentVerifyNote('');
        setBannerMessage({
          type: decision === 'Lunas' ? 'success' : 'info',
          text: decision === 'Lunas'
            ? 'Pembayaran dikonfirmasi dan tiket peserta diaktifkan.'
            : 'Bukti pembayaran ditolak. Peserta dapat mengunggah bukti baru.',
        });
      } catch (error) {
        setBannerMessage({ type: 'error', text: error instanceof Error ? error.message : 'Gagal memproses pembayaran.' });
      }
      return;
    }
    setParticipants((prev) =>
      prev.map((p) =>
        p.id === participantId
          ? {
              ...p,
              paymentStatus: decision,
              verificationStatus:
                decision === 'Lunas' ? 'Terverifikasi' : p.verificationStatus,
            }
          : p,
      ),
    );
    setPaymentVerifyNote('');
    setBannerMessage({
      type: decision === 'Lunas' ? 'success' : 'error',
      text:
        decision === 'Lunas'
          ? 'Pembayaran berhasil diverifikasi! Tiket QR peserta otomatis diaktifkan.'
          : 'Bukti pembayaran ditolak dan notifikasi revisi dikirim ke peserta.',
    });
  };

  const handleCreateTicketType = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (dataSource !== 'api' || !activeOpEvent) return;
    const price = Number(ticketTypePrice);
    const quota = ticketTypeQuota.trim() ? Number(ticketTypeQuota) : null;
    if (!ticketTypeName.trim() || !Number.isFinite(price) || price < 0 ||
        (quota !== null && (!Number.isInteger(quota) || quota < 1))) {
      setBannerMessage({ type: 'error', text: 'Isi nama tiket, harga valid, dan kuota berupa bilangan positif.' });
      return;
    }
    try {
      const { ticketType } = await orgEventsApi.createTicketType(activeOrgId, activeOpEvent.id, {
        name: ticketTypeName.trim(), price, quota,
      });
      setTicketTypes((previous) => [...previous, ticketType]);
      setTicketTypeName('');
      setTicketTypePrice('0');
      setTicketTypeQuota('');
      setBannerMessage({ type: 'success', text: `Jenis tiket ${ticketType.name} berhasil ditambahkan.` });
    } catch (error) {
      setBannerMessage({ type: 'error', text: error instanceof Error ? error.message : 'Gagal menambahkan jenis tiket.' });
    }
  };

  // QR Attendance check-in handler with duplicate prevention (FR-15)
  const handleQrScanSubmit = (tokenToScan: string) => {
    const clean = tokenToScan.trim();
    if (!clean) return;

    const found = participants.find(
      (p) =>
        p.qrToken.toLowerCase() === clean.toLowerCase() ||
        p.ticketCode.toLowerCase() === clean.toLowerCase() ||
        p.nimOrIdentity.toLowerCase() === clean.toLowerCase(),
    );

    if (!found) {
      setLastScanResult({
        status: 'invalid',
        message: `Kode QR / Tiket "${clean}" tidak ditemukan atau tidak terdaftar pada kegiatan ini.`,
      });
      return;
    }

    if (found.paymentStatus === 'Menunggu Verifikasi' || found.paymentStatus === 'Ditolak') {
      setLastScanResult({
        status: 'invalid',
        message: `Tiket atas nama ${found.name} belum aktif karena pembayaran berstatus "${found.paymentStatus}".`,
        participant: found,
      });
      return;
    }

    const alreadyCheckedInSameScope =
      found.attendanceStatus === 'Hadir' &&
      (attendanceMode === 'once' || found.attendedSession === selectedSessionName);

    if (alreadyCheckedInSameScope) {
      setLastScanResult({
        status: 'duplicate',
        message: `Presensi Ganda Ditolak: ${found.name} sudah tercatat hadir pada ${found.attendedSession ?? 'kegiatan ini'} pukul ${found.checkInTime}.`,
        participant: found,
      });
      return;
    }

    const nowWib =
      new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      }).format(new Date()) + ' WIB';

    const updatedRecord: ParticipantRecord = {
      ...found,
      attendanceStatus: 'Hadir',
      attendedSession:
        attendanceMode === 'per_session' ? selectedSessionName : 'Presensi Tunggal Kegiatan',
      checkInTime: nowWib,
    };

    setParticipants((prev) =>
      prev.map((p) => (p.id === found.id ? updatedRecord : p)),
    );
    setLastScanResult({
      status: 'success',
      message: `Presensi Berhasil! ${found.name} (${found.nimOrIdentity}) tercatat hadir.`,
      participant: updatedRecord,
    });
    setQrInputToken('');
  };

  // Export CSV Rekap Presensi
  const handleExportAttendanceCsv = () => {
    const headers = [
      'Kode Tiket',
      'Nama Peserta',
      'NIM / Identitas',
      'Program Studi / Instansi',
      'Kategori',
      'Status Kehadiran',
      'Sesi',
      'Waktu Check-In',
    ];
    const rows = eventParticipants.map((p) => [
      p.ticketCode,
      `"${p.name}"`,
      p.nimOrIdentity,
      `"${p.studyProgram}"`,
      p.participantType,
      p.attendanceStatus,
      `"${p.attendedSession ?? '-'}"`,
      `"${p.checkInTime ?? '-'}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rekap_Presensi_${activeOpEvent.title.replace(/\s+/g, '_')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Bulk & Individual Certificate Upload (FR-16)
  const handleBulkCertificateUpload = () => {
    const attendedList = eventParticipants.filter((p) => p.attendanceStatus === 'Hadir');
    if (attendedList.length === 0) {
      setBannerMessage({
        type: 'error',
        text: 'Belum ada peserta berstatus Hadir pada kegiatan ini.',
      });
      return;
    }
    setParticipants((prev) =>
      prev.map((p, idx) => {
        if (p.eventId !== activeOpEvent.id || p.attendanceStatus !== 'Hadir') return p;
        const matchedFile = bulkCertFiles[idx]?.name;
        return {
          ...p,
          certificateStatus: 'Tersedia',
          certificateFileName:
            matchedFile ??
            `Sertifikat_${p.nimOrIdentity}_${p.name.replace(/\s+/g, '_')}.pdf`,
          certificateNumber:
            p.certificateNumber ??
            `CERT/HIMAFORKA/V/2025/${String(p.id).padStart(3, '0')}`,
        };
      }),
    );
    setBulkCertFiles([]);
    setBannerMessage({
      type: 'success',
      text: `Sertifikat massal berhasil diterbitkan untuk ${attendedList.length} peserta yang hadir!`,
    });
  };

  const handleIndividualCertificateUpload = () => {
    const target = participants.find((p) => p.id === individualCertTargetId);
    if (!target) return;
    const fileName =
      individualCertFile?.name ??
      `Sertifikat_${target.nimOrIdentity}_${target.name.replace(/\s+/g, '_')}.pdf`;

    setParticipants((prev) =>
      prev.map((p) =>
        p.id === target.id
          ? {
              ...p,
              certificateStatus: 'Tersedia',
              certificateFileName: fileName,
              certificateNumber:
                p.certificateNumber ??
                `CERT/HIMAFORKA/V/2025/${String(p.id).padStart(3, '0')}`,
            }
          : p,
      ),
    );
    setIndividualCertFile(null);
    setBannerMessage({
      type: 'success',
      text: `Sertifikat PDF untuk ${target.name} (${fileName}) berhasil diunggah.`,
    });
  };

  // Aggregate metrics matching Figma Dashboard Admin Ormawa
  const dashboardStats = useMemo(() => {
    const total = dataSource === 'api' ? events.length : 24;
    const approved =
      dataSource === 'api'
        ? events.filter((e) => e.status === 'approved').length
        : 16;
    const pending =
      dataSource === 'api'
        ? events.filter((e) => e.status === 'submitted').length
        : 4;
    const review =
      dataSource === 'api'
        ? events.filter((e) => e.status === 'revision').length
        : 1;
    const draft =
      dataSource === 'api'
        ? events.filter((e) => e.status === 'draft').length
        : 1;
    const rejected =
      dataSource === 'api'
        ? events.filter((e) => e.status === 'rejected').length
        : 2;
    return { total, approved, pending, review, draft, rejected };
  }, [dataSource, events]);

  // Calendar grid helper
  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarMonth.year, calendarMonth.month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate();
    const cells: { day: number | null; events: CalendarEventItem[] }[] = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ day: null, events: [] });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dayEvents = calendarItems.filter((item) => {
        if (calendarStatusFilter !== 'ALL' && item.status !== calendarStatusFilter) {
          return false;
        }
        if (
          calendarQuery.trim() &&
          !item.title.toLowerCase().includes(calendarQuery.trim().toLowerCase())
        ) {
          return false;
        }
        const dt = new Date(item.startAt);
        const wibDate = new Date(dt.getTime() + 7 * 3600 * 1000);
        return (
          wibDate.getUTCFullYear() === calendarMonth.year &&
          wibDate.getUTCMonth() === calendarMonth.month &&
          wibDate.getUTCDate() === d
        );
      });
      cells.push({ day: d, events: dayEvents });
    }
    return cells;
  }, [calendarItems, calendarMonth, calendarQuery, calendarStatusFilter]);

  const monthLabel = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(calendarMonth.year, calendarMonth.month, 1));

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (eventStatusFilter !== 'ALL' && ev.status !== eventStatusFilter) return false;
      if (
        eventSearch.trim() &&
        !ev.title.toLowerCase().includes(eventSearch.trim().toLowerCase()) &&
        !ev.location.toLowerCase().includes(eventSearch.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [events, eventSearch, eventStatusFilter]);

  const filteredParticipants = useMemo(() => {
    return eventParticipants.filter((p) => {
      if (participantFilter === 'UISI' && p.participantType !== 'Mahasiswa UISI') return false;
      if (participantFilter === 'UMUM' && p.participantType !== 'Peserta Umum') return false;
      if (participantFilter === 'PENDING' && p.verificationStatus !== 'Menunggu Verifikasi')
        return false;
      if (
        participantSearch.trim() &&
        !p.name.toLowerCase().includes(participantSearch.trim().toLowerCase()) &&
        !p.nimOrIdentity.toLowerCase().includes(participantSearch.trim().toLowerCase()) &&
        !p.ticketCode.toLowerCase().includes(participantSearch.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [eventParticipants, participantFilter, participantSearch]);

  // ---------------------------------------------------------------------------
  // SUB-VIEW RENDERERS
  // ---------------------------------------------------------------------------

  // 1. DASHBOARD ADMIN ORMAWA (Figma 3416:10)
  const renderDashboard = () => (
    <div className="space-y-6">
      {/* 6 KPI Summary Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[#43474f] leading-snug">
              Total Kegiatan
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-1">
            <span className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {dashboardStats.total}
            </span>
            <span className="text-[11px] font-semibold text-[#005faf]">Tahun 2025</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[#43474f] leading-snug">
              Kegiatan Disetujui
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-1">
            <span className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {dashboardStats.approved}
            </span>
            <span className="text-[11px] font-semibold text-emerald-700">
              {dashboardStats.total > 0
                ? `${((dashboardStats.approved / dashboardStats.total) * 100).toFixed(1)}%`
                : '0%'}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[#43474f] leading-snug">
              Menunggu Persetujuan
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-1">
            <span className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {dashboardStats.pending}
            </span>
            <span className="text-[11px] font-semibold text-[#005faf]">Dalam proses</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[#43474f] leading-snug">
              Kegiatan Ditolak
            </span>
            <span className="w-8 h-8 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-1">
            <span className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {dashboardStats.rejected}
            </span>
            <span className="text-[11px] font-semibold text-red-600">Perlu revisi</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[#43474f] leading-snug">
              Total Peserta Terdaftar
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-1">
            <span className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
              1.248
            </span>
            <span className="text-[11px] font-semibold text-emerald-700">+12%</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[#43474f] leading-snug">
              Sertifikat Terunggah
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-1">
            <span className="font-heading font-extrabold text-[26px] text-[#0b1c30]">14</span>
            <span className="text-[11px] font-medium text-[#747780]">Dari 16 selesai</span>
          </div>
        </div>
      </section>

      {/* Grafik Aktivitas Bulanan & Distribusi Status */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: 12-Month Bar Chart */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-heading font-bold text-[17px] text-[#0b1c30]">
                Aktivitas Kegiatan Bulanan (1 Tahun)
              </h2>
              <p className="text-[12.5px] text-[#747780] mt-0.5">
                Jumlah kegiatan {activeOrgName} per bulan (Jan–Des 2025)
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[12px] font-bold">
              Total: {dashboardStats.total} Kegiatan
            </span>
          </div>

          <div className="mt-8 pt-4">
            <div className="h-[190px] grid grid-cols-12 gap-2.5 sm:gap-3.5 items-end border-b border-slate-100 pb-3">
              {MONTHLY_BARS.map((item) => {
                const heightPct = Math.round((item.count / 5) * 100);
                const isPeak = item.month === 'Mei';
                const isMid = item.count >= 3 && !isPeak;
                return (
                  <div
                    key={item.month}
                    className="h-full flex flex-col items-center justify-end gap-1.5"
                  >
                    {isPeak && (
                      <span className="text-[11px] font-extrabold text-[#0b1c30]">
                        {item.count}
                      </span>
                    )}
                    <div
                      style={{ height: `${Math.max(heightPct, 18)}%` }}
                      className={`w-full max-w-[34px] rounded-t-lg transition-all ${
                        isPeak
                          ? 'bg-[#113b70]'
                          : isMid
                            ? 'bg-[#5ba1ff]'
                            : 'bg-[#d8e7ff]'
                      }`}
                      title={`${item.month}: ${item.count} kegiatan`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-12 gap-2.5 sm:gap-3.5 pt-2.5 text-center">
              {MONTHLY_BARS.map((item) => (
                <span
                  key={item.month}
                  className={`text-[11.5px] ${
                    item.month === 'Mei'
                      ? 'font-bold text-[#0b1c30]'
                      : 'font-medium text-[#747780]'
                  }`}
                >
                  {item.month}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Distribusi Status Kegiatan */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="font-heading font-bold text-[17px] text-[#0b1c30]">
              Distribusi Status Kegiatan
            </h2>
            <p className="text-[12.5px] text-[#747780] mt-0.5">
              Rekapitulasi berdasarkan tahapan pengajuan
            </p>

            <div className="mt-6 space-y-4">
              {[
                {
                  label: 'Disetujui',
                  count: dashboardStats.approved,
                  dot: 'bg-emerald-500',
                  bar: 'bg-emerald-500',
                },
                {
                  label: 'Menunggu Persetujuan',
                  count: dashboardStats.pending,
                  dot: 'bg-[#005faf]',
                  bar: 'bg-[#005faf]',
                },
                {
                  label: 'Menunggu Review',
                  count: dashboardStats.review,
                  dot: 'bg-sky-500',
                  bar: 'bg-sky-500',
                },
                {
                  label: 'Draft',
                  count: dashboardStats.draft,
                  dot: 'bg-slate-400',
                  bar: 'bg-slate-400',
                },
                {
                  label: 'Ditolak',
                  count: dashboardStats.rejected,
                  dot: 'bg-red-600',
                  bar: 'bg-red-600',
                },
              ].map((row) => {
                const pct =
                  dashboardStats.total > 0
                    ? Math.round((row.count / dashboardStats.total) * 100)
                    : 0;
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="flex items-center gap-2 font-medium text-[#0b1c30]">
                        <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                        {row.label}
                      </span>
                      <span className="font-bold text-[#0b1c30]">{row.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.bar}`}
                        style={{ width: `${Math.max(pct, row.count > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[13.5px]">
            <span className="text-[#747780] font-medium">Total Pengajuan</span>
            <span className="font-heading font-extrabold text-[#002552]">
              {dashboardStats.total} Kegiatan
            </span>
          </div>
        </div>
      </section>

      {/* Daftar Kegiatan Terbaru */}
      <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
        <div className="p-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100">
          <div>
            <h2 className="font-heading font-bold text-[17px] text-[#0b1c30]">
              Daftar Kegiatan Terbaru
            </h2>
            <p className="text-[12.5px] text-[#747780] mt-0.5">
              Program kerja &amp; kegiatan aktif {activeOrgName}
            </p>
          </div>
          <Link
            to="/admin-ormawa/kegiatan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#113b70] text-white text-[13px] font-semibold hover:bg-[#002552] transition-colors"
          >
            Lihat Semua Kegiatan
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                <th className="py-3.5 px-6">Nama Kegiatan</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">Tanggal Pelaksanaan</th>
                <th className="py-3.5 px-4">Lokasi</th>
                <th className="py-3.5 px-4">Jumlah Peserta</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13.5px]">
              {events.slice(0, 5).map((ev) => (
                <tr key={ev.id} className="hover:bg-[#f8f9ff]/60 transition-colors">
                  <td className="py-4 px-6 font-bold text-[#0b1c30]">{ev.title}</td>
                  <td className="py-4 px-4 text-[#43474f]">{ev.category}</td>
                  <td className="py-4 px-4 text-[#43474f]">
                    {formatWibDateShort(ev.startAt)}
                  </td>
                  <td className="py-4 px-4 text-[#43474f]">{ev.location}</td>
                  <td className="py-4 px-4 font-bold text-[#0b1c30]">
                    {ev.registeredCount} / {ev.quota}
                  </td>
                  <td className="py-4 px-4">{statusBadge(ev.status)}</td>
                  <td className="py-4 px-6 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEventId(ev.id);
                        navigate('/admin-ormawa/kegiatan');
                      }}
                      className="text-[#005faf] font-bold text-[12.5px] hover:underline cursor-pointer"
                    >
                      Lihat Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom: Informasi Penting & Aktivitas Terbaru */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Panel Informasi Penting */}
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-[17px] text-[#0b1c30]">
              Informasi Penting
            </h2>
            <Info className="w-4.5 h-4.5 text-[#43474f]" />
          </div>

          <div className="p-4 rounded-xl bg-red-50/80 border border-red-200/70 flex items-start gap-3">
            <FileText className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[13.5px] text-[#0b1c30]">
                Pengajuan Perlu Diperbaiki
              </div>
              <p className="text-[12.5px] text-[#43474f] mt-0.5">
                {events.filter((e) => e.status === 'revision').length || 1} pengajuan perlu revisi
                KAK sebelum dapat diteruskan ke Kemahasiswaan.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#eff4ff] border border-[#bfdbfe] flex items-start gap-3">
            <Calendar className="w-5 h-5 text-[#005faf] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[13.5px] text-[#0b1c30]">
                Kegiatan Segera Dilaksanakan
              </div>
              <p className="text-[12.5px] text-[#43474f] mt-0.5">
                Seminar Teknologi Digital akan dilaksanakan dalam 2 hari lagi (10 Mei 2025).
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#f1f5fd] border border-[#cbd5e1] flex items-start gap-3">
            <Users className="w-5 h-5 text-[#002552] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[13.5px] text-[#0b1c30]">
                Informasi Peserta Terdaftar
              </div>
              <p className="text-[12.5px] text-[#43474f] mt-0.5">
                Total 1.248 peserta telah terdaftar di seluruh kegiatan {activeOrgName}.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/90 border border-emerald-200 flex items-start gap-3">
            <Award className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[13.5px] text-[#0b1c30]">
                Pengingat Pengunggahan Sertifikat
              </div>
              <p className="text-[12.5px] text-[#43474f] mt-0.5">
                Pastikan sertifikat kegiatan diunggah maksimal 3 hari setelah kegiatan selesai.
              </p>
            </div>
          </div>
        </div>

        {/* Panel Aktivitas Terbaru */}
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-bold text-[17px] text-[#0b1c30]">
              Aktivitas Terbaru
            </h2>
            <History className="w-4.5 h-4.5 text-[#43474f]" />
          </div>

          <div className="space-y-4">
            {[
              {
                title: 'Admin mengajukan kegiatan baru',
                meta: 'Pelatihan Kepemimpinan Organisasi • Baru saja',
                dot: 'bg-[#005faf]',
              },
              {
                title: 'KAK berhasil diperbarui',
                meta: 'Kompetisi Inovasi Mahasiswa • 2 jam yang lalu',
                dot: 'bg-[#002552]',
              },
              {
                title: 'Pengajuan kegiatan disetujui Kemahasiswaan',
                meta: 'Workshop UI/UX Design • Kemarin, 15:40 WIB',
                dot: 'bg-emerald-500',
              },
              {
                title: 'Peserta baru melakukan pendaftaran',
                meta: '+12 peserta Seminar Teknologi Digital • Kemarin, 11:20 WIB',
                dot: 'bg-sky-500',
              },
              {
                title: 'Sertifikat kegiatan berhasil diunggah',
                meta: 'Kuliah Tamu AI & Data Science • 2 hari yang lalu',
                dot: 'bg-emerald-500',
              },
            ].map((act, index) => (
              <div key={index} className="flex items-start gap-3.5">
                <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${act.dot}`} />
                <div>
                  <div className="font-bold text-[13.5px] text-[#0b1c30]">{act.title}</div>
                  <div className="text-[12px] text-[#747780] mt-0.5">{act.meta}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );

  // 2. KALENDER KEGIATAN ORMAWA (Figma 3416:511)
  const renderKalender = () => {
    const selectedDayCell = calendarDays.find((c) => c.day === selectedDay);
    return (
      <div className="space-y-6">
        {/* 4 Summary Metric Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780] font-medium">Total Agenda Bulan Ini</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {calendarItems.length}
            </div>
            <div className="text-[11.5px] text-[#005faf] font-semibold mt-1">
              Terintegrasi API Kalender Ormawa
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780] font-medium">Jadwal Disetujui</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-emerald-700">
              {calendarItems.filter((c) => c.status === 'approved').length}
            </div>
            <div className="text-[11.5px] text-emerald-700 font-semibold mt-1">
              Siap dilaksanakan
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780] font-medium">Menunggu Validasi</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-[#005faf]">
              {calendarItems.filter((c) => c.status === 'submitted').length}
            </div>
            <div className="text-[11.5px] text-[#747780] mt-1">Sedang ditinjau Kemahasiswaan</div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780] font-medium">Draf &amp; Revisi</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-amber-600">
              {
                calendarItems.filter(
                  (c) => c.status === 'draft' || c.status === 'revision',
                ).length
              }
            </div>
            <div className="text-[11.5px] text-amber-700 font-semibold mt-1">
              Perlu kelengkapan dokumen
            </div>
          </div>
        </section>

        {/* Filter Bar */}
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[230px]">
            <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={calendarQuery}
              onChange={(e) => setCalendarQuery(e.target.value)}
              placeholder="Cari nama agenda atau lokasi ruangan..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px] focus:outline-none focus:border-[#005faf]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={calendarStatusFilter}
              onChange={(e) => setCalendarStatusFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px] font-medium"
            >
              <option value="ALL">Semua Status Jadwal</option>
              <option value="approved">Disetujui</option>
              <option value="submitted">Menunggu Persetujuan</option>
              <option value="revision">Perlu Revisi</option>
              <option value="draft">Draft</option>
            </select>
            <Link
              to="/admin-ormawa/pengajuan"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#002552] text-white text-[13px] font-semibold hover:bg-[#113b70]"
            >
              <Plus className="w-4 h-4" />
              Ajukan Jadwal Baru
            </Link>
          </div>
        </section>

        {/* 8:4 Calendar Grid + Detail */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth((prev) =>
                      prev.month === 0
                        ? { year: prev.year - 1, month: 11 }
                        : { year: prev.year, month: prev.month - 1 },
                    )
                  }
                  className="p-2 rounded-xl border border-[#c4c6d1]/60 hover:bg-[#eff4ff] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h3 className="font-heading font-bold text-[16px] text-[#0b1c30] capitalize px-2">
                  {monthLabel}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth((prev) =>
                      prev.month === 11
                        ? { year: prev.year + 1, month: 0 }
                        : { year: prev.year, month: prev.month + 1 },
                    )
                  }
                  className="p-2 rounded-xl border border-[#c4c6d1]/60 hover:bg-[#eff4ff] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-3 text-[11.5px] font-medium text-[#43474f]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Disetujui
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#005faf]" /> Diajukan
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Revisi/Draft
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-[12px] font-bold text-[#43474f] pb-2">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((cell, idx) => {
                if (!cell.day) {
                  return <div key={`empty-${idx}`} className="h-24 rounded-xl bg-slate-50/60" />;
                }
                const isSelected = cell.day === selectedDay;
                return (
                  <button
                    key={cell.day}
                    type="button"
                    onClick={() => setSelectedDay(cell.day!)}
                    className={`h-24 p-2 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#005faf] ring-2 ring-[#005faf]/20 bg-[#eff4ff]/50'
                        : 'border-slate-100 bg-[#f8f9ff]/60 hover:border-[#005faf]/50'
                    }`}
                  >
                    <span className="text-[12.5px] font-bold text-[#0b1c30]">{cell.day}</span>
                    <div className="space-y-1 overflow-hidden">
                      {cell.events.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold truncate ${
                            ev.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ev.status === 'submitted'
                                ? 'bg-[#dbeafe] text-[#005faf]'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ev.title}
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#005faf]">
                Detail Tanggal Terpilih
              </div>
              <h3 className="font-heading font-bold text-[16px] text-[#0b1c30] mt-1">
                {selectedDay} {monthLabel}
              </h3>

              {selectedDayCell && selectedDayCell.events.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {selectedDayCell.events.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        {statusBadge(ev.status)}
                        <span className="text-[11px] font-semibold text-[#747780]">
                          ID #{ev.id}
                        </span>
                      </div>
                      <div className="font-bold text-[14px] text-[#0b1c30]">{ev.title}</div>
                      <div className="text-[12px] text-[#43474f] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#005faf]" />
                        {formatWibTimeRange(ev.startAt, ev.endAt)}
                      </div>
                      <div className="text-[12px] text-[#43474f] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#005faf]" />
                        {ev.location}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#747780] mt-3">
                  Tidak ada jadwal kegiatan pada tanggal ini. Ruangan tersedia untuk pengajuan baru.
                </p>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-xs">
              <h4 className="font-heading font-bold text-[15px] text-[#0b1c30]">
                Agenda Ormawa Mendatang
              </h4>
              <div className="mt-3 space-y-3">
                {calendarItems.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-100 hover:bg-[#f8f9ff] transition-colors"
                  >
                    <div className="font-bold text-[13px] text-[#0b1c30]">{item.title}</div>
                    <div className="text-[11.5px] text-[#747780] mt-0.5">
                      {formatWibDateShort(item.startAt)} • {item.location}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  };

  // 3. PENGAJUAN KEGIATAN (Figma 3417:982)
  const renderPengajuan = () => {
    const stepIndex =
      selectedEvent?.status === 'approved'
        ? 4
        : selectedEvent?.status === 'revision' || selectedEvent?.status === 'rejected'
          ? 3
          : selectedEvent?.status === 'submitted'
            ? 2
            : 1;

    return (
      <div className="space-y-6">
        {!orgEventsReady ? (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
            Memuat data kegiatan dari server...
          </div>
        ) : dataSource !== 'api' ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            {activeOrgId < 1 ? (
              <>
                <div>Akun {user?.email ?? 'ini'} belum memiliki role Admin Ormawa dengan organisasi aktif. Pengajuan tidak bisa dikirim dengan akun ini.</div>
                <div className="mt-1">{orgEventsError ?? 'Masuk menggunakan akun Admin Ormawa, atau minta Super Admin memasang role Admin Ormawa pada organisasi yang benar.'}</div>
              </>
            ) : (
              <>
                <div>Portal belum berhasil memuat kegiatan dari server untuk organisasi ID {activeOrgId}. Pengajuan dalam mode ini tidak akan disimpan.</div>
                <div className="mt-1">Penyebab: {orgEventsError ?? 'belum diketahui'}</div>
                <button type="button" onClick={() => void loadOrgEvents()} className="mt-3 rounded-lg border border-amber-400 px-3 py-1.5 font-semibold hover:bg-amber-100">Coba muat ulang</button>
              </>
            )}
          </div>
        ) : null}
        {/* 4 Summary Cards */}
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Total Pengajuan</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {events.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Menunggu Review Kemahasiswaan</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-[#005faf]">
              {events.filter((e) => e.status === 'submitted').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Perlu Revisi KAK / Proposal</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-amber-600">
              {events.filter((e) => e.status === 'revision').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Pengajuan Disetujui</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-emerald-700">
              {events.filter((e) => e.status === 'approved').length}
            </div>
          </div>
        </section>

        {/* Tabel Daftar Pengajuan Kegiatan */}
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
          <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Cari pengajuan kegiatan..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px]"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <select
                value={eventStatusFilter}
                onChange={(e) => setEventStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px]"
              >
                <option value="ALL">Semua Status</option>
                <option value="draft">Draft</option>
                <option value="submitted">Menunggu Persetujuan</option>
                <option value="revision">Perlu Revisi</option>
                <option value="approved">Disetujui</option>
                <option value="rejected">Ditolak</option>
              </select>
              <a
                href="#form-pengajuan-baru"
                onClick={() => resetSubmissionForm()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#002552] text-white text-[13px] font-semibold hover:bg-[#113b70]"
              >
                <Plus className="w-4 h-4" />
                Buat Pengajuan Baru
              </a>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                  <th className="py-3 px-5">Judul Kegiatan</th>
                  <th className="py-3 px-4">Jadwal &amp; Lokasi</th>
                  <th className="py-3 px-4">Dokumen PDF</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {filteredEvents.map((ev) => {
                  const hasProp = ev.documents.some((d) => d.type === 'proposal');
                  const hasKak = ev.documents.some((d) => d.type === 'kak');
                  return (
                    <tr
                      key={ev.id}
                      onClick={() => setSelectedEventId(ev.id)}
                      className={`cursor-pointer transition-colors ${
                        selectedEvent?.id === ev.id ? 'bg-[#eff4ff]/60' : 'hover:bg-[#f8f9ff]'
                      }`}
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-[#0b1c30]">{ev.title}</div>
                        <div className="text-[11.5px] text-[#747780]">
                          Kuota {ev.quota} peserta • {ev.sessions.length} sesi
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#43474f]">
                        <div>{formatWibDateShort(ev.startAt)}</div>
                        <div className="text-[11.5px] text-[#747780]">{ev.location}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              hasProp
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            Proposal {hasProp ? '✓' : 'Belum'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              hasKak
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            KAK {hasKak ? '✓' : 'Belum'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">{statusBadge(ev.status)}</td>
                      <td
                        className="py-3.5 px-5 text-right space-x-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {(ev.status === 'draft' || ev.status === 'revision') && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEditDraftInForm(ev)}
                              className="px-2.5 py-1 rounded-lg border border-[#005faf] text-[#005faf] text-[12px] font-bold hover:bg-[#eff4ff] cursor-pointer"
                            >
                              Edit Draf
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSubmitExistingDraft(ev)}
                              className="px-2.5 py-1 rounded-lg bg-[#005faf] text-white text-[12px] font-bold hover:bg-[#002552] cursor-pointer"
                            >
                              Ajukan
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Panel Detail & Progress Stepper Pengajuan Terpilih */}
        {selectedEvent && (
          <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#005faf]">
                  Status Tahapan Pengajuan Terpilih
                </div>
                <h3 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                  {selectedEvent.title}
                </h3>
              </div>
              {statusBadge(selectedEvent.status)}
            </div>

            {/* 4-Step Stepper */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {[
                { step: 1, title: '1. Penyusunan Draf', desc: 'Data acara & sesi' },
                { step: 2, title: '2. Unggah Proposal & KAK', desc: 'Dokumen PDF resmi' },
                { step: 3, title: '3. Review Kemahasiswaan', desc: 'Validasi KAK & jadwal' },
                { step: 4, title: '4. Disetujui & Publikasi', desc: 'Tayang di beranda publik' },
              ].map((s) => {
                const active = stepIndex >= s.step;
                return (
                  <div
                    key={s.step}
                    className={`p-3.5 rounded-xl border ${
                      active
                        ? 'bg-[#eff4ff] border-[#005faf]/40 text-[#002552]'
                        : 'bg-slate-50 border-slate-200 text-[#747780]'
                    }`}
                  >
                    <div className="font-bold text-[13px]">{s.title}</div>
                    <div className="text-[11.5px] mt-0.5 opacity-80">{s.desc}</div>
                  </div>
                );
              })}
            </div>

            {selectedEvent.reviewerNotes && (
              <div
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  selectedEvent.status === 'revision' || selectedEvent.status === 'rejected'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                }`}
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[13px]">Catatan Reviewer Kemahasiswaan:</div>
                  <p className="text-[13px] mt-0.5">{selectedEvent.reviewerNotes}</p>
                </div>
              </div>
            )}

            {/* Uploaded Documents & Quick Re-upload */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['proposal', 'kak'] as const).map((docType) => {
                const docsOfType = selectedEvent.documents.filter((d) => d.type === docType);
                const latest = docsOfType[docsOfType.length - 1];
                return (
                  <div
                    key={docType}
                    className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-[13.5px] text-[#0b1c30] uppercase">
                        Dokumen {docType} (PDF)
                      </div>
                      {latest ? (
                        <div className="text-[12px] text-emerald-700 font-semibold mt-0.5">
                          {latest.fileName} (Versi {latest.version})
                        </div>
                      ) : (
                        <div className="text-[12px] text-[#747780] mt-0.5">
                          Belum ada file PDF terunggah
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {latest && dataSource === 'api' && (
                        <a
                          href={orgEventsApi.getDocumentUrl(
                            activeOrgId,
                            selectedEvent.id,
                            latest.id,
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg border border-[#c4c6d1] text-[12px] font-semibold hover:bg-white inline-flex items-center gap-1"
                        >
                          Lihat <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {(selectedEvent.status === 'draft' ||
                        selectedEvent.status === 'revision') && (
                        <label className="px-3 py-1.5 rounded-lg bg-[#005faf] text-white text-[12px] font-semibold hover:bg-[#002552] cursor-pointer inline-flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5" />
                          Unggah PDF
                          <input
                            type="file"
                            accept="application/pdf"
                            className="hidden"
                            onChange={(e) =>
                              handleQuickUploadDoc(
                                selectedEvent.id,
                                docType,
                                e.target.files?.[0] ?? null,
                              )
                            }
                          />
                        </label>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Formulir Pengajuan Kegiatan Baru / Edit Draf */}
        <section
          id="form-pengajuan-baru"
          className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                {editingEventId
                  ? `Edit Draf Pengajuan #${editingEventId}`
                  : 'Formulir Pengajuan Kegiatan Baru'}
              </h3>
              <p className="text-[12.5px] text-[#747780]">
                Sistem otomatis memeriksa benturan jadwal lokasi &amp; waktu (HTTP 409 Conflict Check)
                sebelum menyimpan.
              </p>
            </div>
            {editingEventId && (
              <button
                type="button"
                onClick={resetSubmissionForm}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-[12.5px] font-semibold cursor-pointer"
              >
                Batal Edit
              </button>
            )}
          </div>

          {conflictErrors.length > 0 && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 space-y-2">
              <div className="font-bold text-[13.5px] flex items-center gap-2">
                <AlertTriangle className="w-4.5 h-4.5 text-red-600" />
                Benturan Jadwal Terdeteksi ({conflictErrors.length} Konflik)
              </div>
              <ul className="list-disc pl-5 text-[12.5px] space-y-1">
                {conflictErrors.map((c) => (
                  <li key={`${c.id}-${c.sessionName}`}>
                    <strong>{c.title}</strong> ({c.sessionName}) di <em>{c.location}</em> pada{' '}
                    {formatWibDateShort(c.startAt)} ({formatWibTimeRange(c.startAt, c.endAt)})
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Nama / Judul Kegiatan *
              </label>
              <input
                type="text"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Contoh: Workshop Cloud Computing & DevOps UISI 2025"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Kategori Kegiatan *
              </label>
              <select
                value={formCategoryId ?? ''}
                required
                disabled={categories.length === 0}
                onChange={(e) => setFormCategoryId(e.target.value ? Number(e.target.value) : null)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              >
                {categories.length === 0 && <option value="">Kategori belum tersedia di database</option>}
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Lokasi Pelaksanaan *
              </label>
              <input
                type="text"
                value={formLocation}
                onChange={(e) => setFormLocation(e.target.value)}
                placeholder="Contoh: Auditorium Gedung B Kampus UISI"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Fasilitas Kegiatan
              </label>
              <textarea
                rows={2}
                value={formFacilities}
                onChange={(e) => setFormFacilities(e.target.value)}
                placeholder="Tuliskan fasilitas yang benar-benar tersedia, jika ada"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Nama Narahubung
              </label>
              <input
                type="text"
                value={formContactName}
                onChange={(e) => setFormContactName(e.target.value)}
                placeholder="Nama panitia yang dapat dihubungi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Nomor Narahubung
              </label>
              <input
                type="tel"
                value={formContactPhone}
                onChange={(e) => setFormContactPhone(e.target.value)}
                placeholder="Nomor telepon/WhatsApp panitia"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Email Narahubung
              </label>
              <input
                type="email"
                value={formContactEmail}
                onChange={(e) => setFormContactEmail(e.target.value)}
                placeholder="Email panitia (opsional)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Waktu Mulai Kegiatan (WIB) *
              </label>
              <input
                type="datetime-local"
                value={formStartAt}
                onChange={(e) => setFormStartAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Waktu Selesai Kegiatan (WIB) *
              </label>
              <input
                type="datetime-local"
                value={formEndAt}
                onChange={(e) => setFormEndAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Buka Pendaftaran (WIB)
              </label>
              <input
                type="datetime-local"
                value={formRegStart}
                onChange={(e) => setFormRegStart(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Tutup Pendaftaran (WIB)
              </label>
              <input
                type="datetime-local"
                value={formRegEnd}
                onChange={(e) => setFormRegEnd(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Kuota Maksimal Peserta *
              </label>
              <input
                type="number"
                min={1}
                value={formQuota}
                onChange={(e) => setFormQuota(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Sasaran Peserta
              </label>
              <select
                value={formTargetType}
                onChange={(e) => {
                  const targetType = e.target.value as 'all' | 'restricted';
                  setFormTargetType(targetType);
                  if (targetType === 'restricted') setFormAllowExternal(false);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              >
                <option value="all">Seluruh Mahasiswa UISI &amp; Umum</option>
                <option value="restricted">Terbatas (Program Studi / Angkatan Tertentu)</option>
              </select>
            </div>

            <label className="md:col-span-2 flex items-start gap-3 rounded-xl border border-[#c4c6d1]/70 bg-[#f8f9ff] p-3.5 text-[13px] text-[#43474f]">
              <input
                type="checkbox"
                checked={formAllowExternal}
                disabled={formTargetType === 'restricted'}
                onChange={(e) => setFormAllowExternal(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#005faf]"
              />
              <span>
                <span className="block font-bold text-[#0b1c30]">Terima peserta eksternal</span>
                {formTargetType === 'restricted'
                  ? 'Peserta eksternal hanya dapat diaktifkan untuk sasaran seluruh peserta.'
                  : 'Peserta umum dapat dicatat oleh Admin Ormawa dan harus diverifikasi sebelum tiket diterbitkan.'}
              </span>
            </label>

            {formTargetType === 'restricted' && (
              <>
                <div>
                  <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                    Filter Program Studi
                  </label>
                  <select
                    value={formTargetProdiId}
                    onChange={(e) => setFormTargetProdiId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
                  >
                    {studyPrograms.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                    Filter Tahun Angkatan
                  </label>
                  <input
                    type="number"
                    min={2018}
                    max={2030}
                    value={formTargetYear}
                    onChange={(e) => setFormTargetYear(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
                  />
                </div>
              </>
            )}

            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Deskripsi &amp; Tujuan Kegiatan *
              </label>
              <textarea
                rows={3}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Jelaskan latar belakang, tujuan pembelajaran, dan manfaat kegiatan..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                Persyaratan Peserta
              </label>
              <input
                type="text"
                value={formRequirements}
                onChange={(e) => setFormRequirements(e.target.value)}
                placeholder="Contoh: Membawa KTM aktif dan laptop pribadi"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13.5px]"
              />
            </div>
          </div>

          {/* Dynamic Sessions Builder */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[13px] font-bold text-[#0b1c30]">
                Daftar Sesi Kegiatan (Digunakan untuk Presensi QR &amp; Deteksi Benturan)
              </label>
              <button
                type="button"
                onClick={() =>
                  setFormSessions((prev) => [
                    ...prev,
                    {
                      name: `Sesi ${prev.length + 1}`,
                      startAt: formStartAt,
                      endAt: formEndAt,
                    },
                  ])
                }
                className="text-[12px] font-bold text-[#005faf] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Sesi
              </button>
            </div>

            {formSessions.map((sess, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50"
              >
                <input
                  type="text"
                  value={sess.name}
                  onChange={(e) =>
                    setFormSessions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item,
                      ),
                    )
                  }
                  placeholder="Nama Sesi"
                  className="sm:col-span-5 px-3 py-2 rounded-lg bg-white border border-[#c4c6d1]/60 text-[12.5px]"
                />
                <input
                  type="datetime-local"
                  value={sess.startAt}
                  onChange={(e) =>
                    setFormSessions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, startAt: e.target.value } : item,
                      ),
                    )
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-lg bg-white border border-[#c4c6d1]/60 text-[12.5px]"
                />
                <input
                  type="datetime-local"
                  value={sess.endAt}
                  onChange={(e) =>
                    setFormSessions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, endAt: e.target.value } : item,
                      ),
                    )
                  }
                  className="sm:col-span-3 px-3 py-2 rounded-lg bg-white border border-[#c4c6d1]/60 text-[12.5px]"
                />
                {formSessions.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setFormSessions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="sm:col-span-1 p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* PDF Uploads (Proposal & KAK) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-dashed border-[#005faf]/60 bg-[#eff4ff]/40">
              <div className="font-bold text-[13px] text-[#0b1c30]">
                Unggah Proposal Kegiatan (PDF, maks. 10 MB)
              </div>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setProposalFile(e.target.files?.[0] ?? null)}
                className="mt-2 block w-full text-[12px] text-[#43474f] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#002552] file:text-white file:font-semibold file:cursor-pointer"
              />
              {proposalFile && (
                <div className="mt-1.5 text-[11.5px] text-emerald-700 font-semibold">
                  Terpilih: {proposalFile.name}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl border border-dashed border-[#005faf]/60 bg-[#eff4ff]/40">
              <div className="font-bold text-[13px] text-[#0b1c30]">
                Unggah Kerangka Acuan Kerja / KAK (PDF, maks. 10 MB)
              </div>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setKakFile(e.target.files?.[0] ?? null)}
                className="mt-2 block w-full text-[12px] text-[#43474f] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#002552] file:text-white file:font-semibold file:cursor-pointer"
              />
              {kakFile && (
                <div className="mt-1.5 text-[11.5px] text-emerald-700 font-semibold">
                  Terpilih: {kakFile.name}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={savingSubmission}
              onClick={() => handleSaveOrSubmitEvent(false)}
              className="px-5 py-2.5 rounded-xl border border-[#002552] text-[#002552] text-[13.5px] font-bold hover:bg-[#eff4ff] disabled:opacity-50 cursor-pointer"
            >
              Simpan sebagai Draf
            </button>
            <button
              type="button"
              disabled={savingSubmission}
              onClick={() => handleSaveOrSubmitEvent(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#002552] text-white text-[13.5px] font-bold hover:bg-[#113b70] disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {savingSubmission ? 'Memproses...' : 'Simpan & Ajukan ke Kemahasiswaan'}
            </button>
          </div>
        </section>
      </div>
    );
  };

  // 4. MANAJEMEN KEGIATAN (Figma 3417:1611)
  const renderManajemenKegiatan = () => (
    <div className="space-y-6">
      {/* 5 Summary Cards in 1 Row */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {[
          { label: 'Total Kegiatan', val: events.length, color: 'text-[#0b1c30]' },
          {
            label: 'Kegiatan Mendatang',
            val: events.filter((e) => e.status === 'approved').length,
            color: 'text-[#005faf]',
          },
          { label: 'Sedang Berlangsung', val: 1, color: 'text-emerald-700' },
          { label: 'Kegiatan Selesai', val: 14, color: 'text-[#002552]' },
          {
            label: 'Ditolak / Dibatalkan',
            val: events.filter((e) => e.status === 'rejected').length,
            color: 'text-red-600',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs"
          >
            <div className="text-[12px] text-[#747780] font-medium">{card.label}</div>
            <div className={`mt-2 font-heading font-extrabold text-[26px] ${card.color}`}>
              {card.val}
            </div>
          </div>
        ))}
      </section>

      {/* Search, Filter & Action */}
      <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
        <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={eventSearch}
              onChange={(e) => setEventSearch(e.target.value)}
              placeholder="Cari kegiatan berdasarkan judul atau ruangan..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={eventStatusFilter}
              onChange={(e) => setEventStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px]"
            >
              <option value="ALL">Semua Status</option>
              <option value="approved">Disetujui (Publik)</option>
              <option value="submitted">Menunggu Persetujuan</option>
              <option value="revision">Perlu Revisi</option>
              <option value="draft">Draft</option>
            </select>
            <Link
              to="/admin-ormawa/pengajuan"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#113b70] text-white text-[13px] font-semibold hover:bg-[#002552]"
            >
              <Plus className="w-4 h-4" />
              Tambah Kegiatan
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                <th className="py-3.5 px-5">Nama Kegiatan</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">Jadwal</th>
                <th className="py-3.5 px-4">Keterisian Kuota</th>
                <th className="py-3.5 px-4">Tiket</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Kelola</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredEvents.map((ev) => {
                const pct = ev.quota > 0 ? Math.min(100, Math.round((ev.registeredCount / ev.quota) * 100)) : 0;
                return (
                  <tr
                    key={ev.id}
                    onClick={() => setSelectedEventId(ev.id)}
                    className={`cursor-pointer ${
                      selectedEvent?.id === ev.id ? 'bg-[#eff4ff]/60' : 'hover:bg-[#f8f9ff]'
                    }`}
                  >
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-[#0b1c30]">{ev.title}</div>
                      <div className="text-[11.5px] text-[#747780]">{ev.location}</div>
                    </td>
                    <td className="py-3.5 px-4">{ev.category}</td>
                    <td className="py-3.5 px-4">{formatWibDateShort(ev.startAt)}</td>
                    <td className="py-3.5 px-4 min-w-[150px]">
                      <div className="flex justify-between text-[11.5px] font-bold mb-1">
                        <span>
                          {ev.registeredCount}/{ev.quota}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#005faf]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold">{ev.priceLabel}</td>
                    <td className="py-3.5 px-4">{statusBadge(ev.status)}</td>
                    <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOperationalEventId(ev.id);
                          navigate('/admin-ormawa/peserta');
                        }}
                        className="text-[#005faf] font-bold text-[12px] hover:underline cursor-pointer"
                      >
                        Peserta →
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bento Detail Kegiatan Terpilih */}
      {selectedEvent && (
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#005faf]">
                Panel Manajemen Kegiatan Terpilih
              </div>
              <h3 className="font-heading font-bold text-[19px] text-[#0b1c30] mt-0.5">
                {selectedEvent.title}
              </h3>
              <p className="text-[13px] text-[#43474f] mt-1">{selectedEvent.description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveOperationalEventId(selectedEvent.id);
                  navigate('/admin-ormawa/presensi-qr');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#eff4ff] text-[#005faf] text-[12.5px] font-bold hover:bg-[#dbeafe] cursor-pointer"
              >
                <QrCode className="w-4 h-4" /> Buka Presensi QR
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveOperationalEventId(selectedEvent.id);
                  navigate('/admin-ormawa/sertifikat');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#002552] text-white text-[12.5px] font-bold hover:bg-[#113b70] cursor-pointer"
              >
                <Award className="w-4 h-4" /> Kelola Sertifikat
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50">
              <div className="text-[11.5px] font-bold text-[#747780]">WAKTU &amp; LOKASI</div>
              <div className="font-bold text-[14px] text-[#0b1c30] mt-1">
                {formatWibDateShort(selectedEvent.startAt)}
              </div>
              <div className="text-[12.5px] text-[#43474f]">
                {formatWibTimeRange(selectedEvent.startAt, selectedEvent.endAt)}
              </div>
              <div className="text-[12.5px] text-[#005faf] font-semibold mt-1">
                {selectedEvent.location}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50">
              <div className="text-[11.5px] font-bold text-[#747780]">DAFTAR SESI ACARA</div>
              <div className="mt-1.5 space-y-1.5">
                {selectedEvent.sessions.map((s, i) => (
                  <div key={i} className="text-[12.5px]">
                    <span className="font-bold text-[#0b1c30]">{s.name}</span>
                    <span className="block text-[11.5px] text-[#747780]">
                      {formatWibTimeRange(s.startAt, s.endAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50">
              <div className="text-[11.5px] font-bold text-[#747780]">SASARAN &amp; SYARAT</div>
              <div className="font-bold text-[13.5px] text-[#0b1c30] mt-1">
                {selectedEvent.targetType === 'all'
                  ? 'Terbuka: Mahasiswa UISI & Umum'
                  : 'Terbatas: Prodi / Angkatan Tertentu'}
              </div>
              <div className="text-[12px] text-[#43474f] mt-1">
                {selectedEvent.requirements || 'Tidak ada persyaratan khusus.'}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );

  // Shared Operational Event Selector Header
  const renderOperationalEventPicker = () => (
    <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[12.5px] font-bold text-[#0b1c30]">Kegiatan Aktif:</span>
        <select
          value={activeOpEvent?.id ?? 201}
          onChange={(e) => setActiveOperationalEventId(Number(e.target.value))}
          className="px-3.5 py-2 rounded-xl bg-[#eff4ff] border border-[#005faf]/40 text-[#002552] font-bold text-[13.5px]"
        >
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.title}
            </option>
          ))}
        </select>
      </div>
      {activeOpEvent && (
        <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-[#43474f]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-[#005faf]" />
            {formatWibDateShort(activeOpEvent.startAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#005faf]" />
            {activeOpEvent.location}
          </span>
          <span className="font-bold text-[#002552]">
            Kuota: {eventParticipants.length} / {activeOpEvent.quota}
          </span>
        </div>
      )}
    </section>
  );

  // 5. MANAJEMEN PESERTA (Figma 3417:2102)
  const renderManajemenPeserta = () => (
    <div className="space-y-6">
      {renderOperationalEventPicker()}

      {/* 5 KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Total Pendaftar</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-[#0b1c30]">
            {eventParticipants.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Mahasiswa UISI</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-[#005faf]">
            {eventParticipants.filter((p) => p.participantType === 'Mahasiswa UISI').length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Peserta Eksternal / Umum</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-[#002552]">
            {eventParticipants.filter((p) => p.participantType === 'Peserta Umum').length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Terverifikasi</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-emerald-700">
            {eventParticipants.filter((p) => p.verificationStatus === 'Terverifikasi').length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Perlu Verifikasi Manual</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-amber-600">
            {
              eventParticipants.filter((p) => p.verificationStatus === 'Menunggu Verifikasi')
                .length
            }
          </div>
        </div>
      </section>

      {/* Filter + Table */}
      <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
        <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={participantSearch}
              onChange={(e) => setParticipantSearch(e.target.value)}
              placeholder="Cari nama peserta, NIM, atau kode tiket..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/60 text-[13px]"
            />
          </div>
          <div className="flex items-center gap-2">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'UISI', label: 'Mahasiswa UISI' },
              { id: 'UMUM', label: 'Peserta Umum' },
              { id: 'PENDING', label: 'Menunggu Verifikasi' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setParticipantFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-bold cursor-pointer ${
                  participantFilter === tab.id
                    ? 'bg-[#002552] text-white'
                    : 'bg-[#f8f9ff] text-[#43474f] hover:bg-[#eff4ff]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                <th className="py-3 px-5">Peserta</th>
                <th className="py-3 px-4">NIM / Identitas</th>
                <th className="py-3 px-4">Kategori &amp; Prodi</th>
                <th className="py-3 px-4">Verifikasi</th>
                <th className="py-3 px-4">Pembayaran</th>
                <th className="py-3 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredParticipants.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelectedParticipantId(p.id)}
                  className={`cursor-pointer ${
                    selectedParticipant?.id === p.id ? 'bg-[#eff4ff]/60' : 'hover:bg-[#f8f9ff]'
                  }`}
                >
                  <td className="py-3.5 px-5">
                    <div className="font-bold text-[#0b1c30]">{p.name}</div>
                    <div className="text-[11.5px] text-[#747780]">{p.email}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-[12.5px]">{p.nimOrIdentity}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-semibold">{p.participantType}</div>
                    <div className="text-[11.5px] text-[#747780]">{p.studyProgram}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        p.verificationStatus === 'Terverifikasi'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.verificationStatus === 'Ditolak'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {p.verificationStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold">{p.paymentStatus}</td>
                  <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                    {p.verificationStatus === 'Menunggu Verifikasi' ? (
                      <button
                        type="button"
                        onClick={() => handleVerifyParticipant(p.id, 'Terverifikasi')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11.5px] font-bold hover:bg-emerald-700 cursor-pointer"
                      >
                        Verifikasi
                      </button>
                    ) : (
                      <span className="text-[12px] text-[#005faf] font-semibold">Detail</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detail Peserta Terpilih & Form Tambah Peserta Manual */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {selectedParticipant && (
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#005faf]">
                  Panel Detail Peserta
                </div>
                <h3 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                  {selectedParticipant.name}
                </h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[12px] font-bold">
                {selectedParticipant.ticketCode}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="p-3 rounded-xl bg-[#f8f9ff]">
                <div className="text-[11px] text-[#747780]">NIM / Identitas</div>
                <div className="font-bold text-[#0b1c30]">{selectedParticipant.nimOrIdentity}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f9ff]">
                <div className="text-[11px] text-[#747780]">Program Studi / Instansi</div>
                <div className="font-bold text-[#0b1c30]">{selectedParticipant.studyProgram}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f9ff]">
                <div className="text-[11px] text-[#747780]">Kontak WhatsApp</div>
                <div className="font-bold text-[#0b1c30]">{selectedParticipant.phone}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#f8f9ff]">
                <div className="text-[11px] text-[#747780]">Waktu Pendaftaran</div>
                <div className="font-bold text-[#0b1c30]">{selectedParticipant.registeredAt}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => handleVerifyParticipant(selectedParticipant.id, 'Terverifikasi')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-[12.5px] font-bold hover:bg-emerald-700 cursor-pointer"
              >
                <UserCheck className="w-4 h-4" /> Setujui Verifikasi Peserta
              </button>
              <button
                type="button"
                onClick={() => handleVerifyParticipant(selectedParticipant.id, 'Ditolak')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-300 text-red-600 text-[12.5px] font-bold hover:bg-red-50 cursor-pointer"
              >
                <X className="w-4 h-4" /> Tolak Pendaftaran
              </button>
            </div>
          </div>
        )}

        {/* Form Tambah Peserta Manual */}
        <form
          onSubmit={handleAddManualParticipant}
          className="lg:col-span-6 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#005faf]" />
            <h3 className="font-heading font-bold text-[17px] text-[#0b1c30]">
              Tambah Peserta Manual
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newPartName}
              onChange={(e) => setNewPartName(e.target.value)}
              placeholder="Nama Lengkap Peserta *"
              className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
            />
            <input
              type="text"
              value={newPartNim}
              onChange={(e) => setNewPartNim(e.target.value)}
              placeholder={newPartType === 'Mahasiswa UISI' ? 'NIM / NIK Identitas *' : 'Identitas (opsional)'}
              className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
            />
            <input
              type="email"
              value={newPartEmail}
              onChange={(e) => setNewPartEmail(e.target.value)}
              placeholder="Alamat Email *"
              className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
            />
            <input
              type="text"
              value={newPartPhone}
              onChange={(e) => setNewPartPhone(e.target.value)}
              placeholder="No. HP / WhatsApp"
              className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
            />
            <select
              value={newPartType}
              onChange={(e) =>
                setNewPartType(e.target.value as 'Mahasiswa UISI' | 'Peserta Umum')
              }
              className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
            >
              <option value="Mahasiswa UISI">Mahasiswa UISI</option>
              <option value="Peserta Umum">Peserta Umum / Eksternal</option>
            </select>
            <input
              type="text"
              value={newPartProdi}
              onChange={(e) => setNewPartProdi(e.target.value)}
              placeholder="Program Studi / Instansi"
              className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
            />
            {dataSource === 'api' && newPartType === 'Peserta Umum' && activeTicketTypes.length > 0 && (
              <select value={newPartTicketTypeId ?? ''}
                onChange={(event) => setNewPartTicketTypeId(event.target.value ? Number(event.target.value) : null)}
                required={activeTicketTypes.length > 1}
                className="px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]">
                {activeTicketTypes.length > 1 && <option value="">Pilih jenis tiket *</option>}
                {activeTicketTypes.map((ticket) => (
                  <option key={ticket.id ?? ticket.name} value={ticket.id ?? ''}>
                    {ticket.name} - {Number(ticket.price) > 0 ? `Rp ${Number(ticket.price).toLocaleString('id-ID')}` : 'Gratis'}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#002552] text-white text-[13px] font-bold hover:bg-[#113b70] cursor-pointer"
          >
            Simpan &amp; Terbitkan Tiket Peserta
          </button>
          {externalPaymentLink && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-[12px] text-blue-950 space-y-2">
              <p>Bagikan tautan ini kepada peserta untuk unggah bukti dan memeriksa status pembayaran:</p>
              <a className="block break-all font-semibold underline" href={externalPaymentLink} target="_blank" rel="noreferrer">{externalPaymentLink}</a>
              <button type="button" onClick={() => void navigator.clipboard.writeText(externalPaymentLink)}
                className="rounded-lg bg-white px-3 py-1.5 font-semibold border border-blue-200">Salin tautan</button>
            </div>
          )}
        </form>
      </section>
    </div>
  );

  // 6. VERIFIKASI PEMBAYARAN (Figma 3417:2608)
  const renderVerifikasiPembayaran = () => {
    const paidRows = participants.filter((p) => p.paymentAmount > 0 &&
      (dataSource !== 'api' || Boolean(p.backendPaymentId)));
    const activePayment =
      paidRows.find((p) => p.id === selectedParticipantId) ?? paidRows[0];

    return (
      <div className="space-y-6">
        {/* 4 Summary Cards */}
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Total Transaksi</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {paidRows.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Menunggu Verifikasi</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-amber-600">
              {paidRows.filter((p) => p.paymentStatus === 'Menunggu Verifikasi').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Pembayaran Berhasil</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-emerald-700">
              {paidRows.filter((p) => p.paymentStatus === 'Lunas').length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Pembayaran Ditolak</div>
            <div className="mt-2 font-heading font-extrabold text-[26px] text-red-600">
              {paidRows.filter((p) => p.paymentStatus === 'Ditolak').length}
            </div>
          </div>
        </section>

        {/* Payment Table */}
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-heading font-bold text-[16px] text-[#0b1c30]">
              Daftar Transaksi Pendaftaran Berbayar
            </h3>
            <div className="flex items-center gap-3">
              {dataSource === 'api' && (
                <button type="button" onClick={() => setPaymentRefresh((value) => value + 1)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-[12px] font-semibold hover:bg-slate-50">
                  Muat ulang
                </button>
              )}
              <span className="text-[12px] text-[#747780]">Klik baris transaksi untuk memeriksa bukti bayar</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                  <th className="py-3 px-5">No. Referensi</th>
                  <th className="py-3 px-4">Peserta</th>
                  <th className="py-3 px-4">Kegiatan</th>
                  <th className="py-3 px-4">Metode &amp; Nominal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {paidRows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedParticipantId(row.id)}
                    className={`cursor-pointer ${
                      activePayment?.id === row.id ? 'bg-[#eff4ff]/60' : 'hover:bg-[#f8f9ff]'
                    }`}
                  >
                    <td className="py-3.5 px-5 font-mono font-bold text-[#002552]">
                      {row.paymentRef}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0b1c30]">{row.name}</div>
                      <div className="text-[11.5px] text-[#747780]">{row.nimOrIdentity}</div>
                    </td>
                    <td className="py-3.5 px-4">{row.eventTitle}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold">
                        Rp {row.paymentAmount.toLocaleString('id-ID')}
                      </div>
                      <div className="text-[11.5px] text-[#747780]">{row.paymentMethod}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          row.paymentStatus === 'Lunas'
                            ? 'bg-emerald-100 text-emerald-800'
                            : row.paymentStatus === 'Ditolak'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {row.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <span className="text-[#005faf] font-bold text-[12px]">Periksa Bukti</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Two-column Payment Proof & Verification Action */}
        {activePayment && (
          <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-5">
            <div className="p-3.5 rounded-xl bg-[#eff4ff] border border-[#bfdbfe] text-[13px] text-[#002552] font-medium">
              Pastikan nominal mutasi rekening sesuai sebelum menekan tombol{' '}
              <strong>Setujui Pembayaran</strong>. Tiket QR akan otomatis aktif setelah disetujui.
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bukti pembayaran peserta */}
              <div className="p-5 rounded-2xl bg-[#f8f9ff] border border-[#c4c6d1]/70 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-[11px] font-bold text-[#005faf] uppercase">
                      Pratinjau Bukti Pembayaran
                    </div>
                    <div className="font-heading font-bold text-[16px] text-[#0b1c30]">
                      {activePayment.paymentRef}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11.5px] font-bold">
                    {activePayment.paymentMethod}
                  </span>
                </div>
                <div className="space-y-2 text-[13px]">
                  <div className="flex justify-between">
                    <span className="text-[#747780]">Pengirim</span>
                    <span className="font-bold text-[#0b1c30]">{activePayment.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#747780]">Nominal Ditransfer</span>
                    <span className="font-extrabold text-[15px] text-emerald-700">
                      Rp {activePayment.paymentAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#747780]">Waktu Unggah</span>
                    <span className="font-medium">{activePayment.registeredAt}</span>
                  </div>
                </div>
                {activePayment.backendPaymentId && (
                  <iframe
                    title="Bukti pembayaran peserta"
                    src={orgEventsApi.paymentProofUrl(
                      activeOrgId,
                      activeOpEvent.id,
                      activePayment.backendPaymentId,
                    )}
                    className="h-[360px] w-full rounded-xl border border-slate-200 bg-white"
                  />
                )}
              </div>

              {/* Action Controls */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                    Catatan Verifikasi Bendahara Ormawa {activePayment.paymentStatus === 'Menunggu Verifikasi' ? '(wajib saat menolak)' : '(opsional)'}
                  </label>
                  <textarea
                    rows={3}
                    value={paymentVerifyNote}
                    onChange={(e) => setPaymentVerifyNote(e.target.value)}
                    placeholder="Contoh: Dana telah masuk ke rekening bendahara HIMAFORKA..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
                  />
                </div>
                {activePayment.paymentStatus === 'Menunggu Verifikasi' ? (
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={() => handleVerifyPayment(activePayment.id, 'Lunas')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-[13px] font-bold hover:bg-emerald-700 cursor-pointer">
                      <Check className="w-4 h-4" /> Setujui Pembayaran &amp; Aktifkan Tiket
                    </button>
                    <button type="button" onClick={() => handleVerifyPayment(activePayment.id, 'Ditolak')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-300 text-red-600 text-[13px] font-bold hover:bg-red-50 cursor-pointer">
                      <X className="w-4 h-4" /> Tolak Bukti Pembayaran
                    </button>
                  </div>
                ) : (
                  <p className="text-[13px] text-slate-600">Transaksi ini sudah diproses dengan status: <strong>{activePayment.paymentStatus}</strong>.</p>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    );
  };

  // 7. MANAJEMEN TIKET DIGITAL (Figma 3417:3032)
  const renderManajemenTiket = () => (
    <div className="space-y-6">
      {renderOperationalEventPicker()}

      <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-xs space-y-4">
        <div>
          <h3 className="font-heading font-bold text-[16px] text-[#0b1c30]">Jenis tiket pendaftaran</h3>
          <p className="mt-1 text-[12.5px] text-[#747780]">Atur tiket gratis atau berbayar sebelum mengajukan kegiatan. Setelah ada pendaftaran, jenis tiket tidak dapat ditambah.</p>
        </div>
        {ticketTypes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ticketTypes.map((ticket) => (
              <span key={ticket.id ?? ticket.name} className="rounded-lg bg-[#f8f9ff] border border-slate-200 px-3 py-2 text-[12px]">
                <strong>{ticket.name}</strong> · {ticket.price > 0 ? `Rp ${Number(ticket.price).toLocaleString('id-ID')}` : 'Gratis'} · Kuota {ticket.quota ?? 'tanpa batas'}
              </span>
            ))}
          </div>
        )}
        {dataSource === 'api' && activeOpEvent && ['draft', 'revision'].includes(activeOpEvent.status) && (
          <form onSubmit={handleCreateTicketType} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input value={ticketTypeName} onChange={(event) => setTicketTypeName(event.target.value)} maxLength={100} required placeholder="Nama tiket" className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]" />
            <input type="number" min="0" step="0.01" value={ticketTypePrice} onChange={(event) => setTicketTypePrice(event.target.value)} required placeholder="Harga (Rp)" className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]" />
            <input type="number" min="1" step="1" value={ticketTypeQuota} onChange={(event) => setTicketTypeQuota(event.target.value)} placeholder="Kuota (opsional)" className="px-3 py-2 rounded-lg border border-slate-300 text-[13px]" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#005faf] text-white text-[13px] font-bold hover:bg-[#004a8c]">Tambah jenis tiket</button>
          </form>
        )}
        {dataSource === 'api' && activeOpEvent && !['draft', 'revision'].includes(activeOpEvent.status) && (
          <p className="text-[12px] text-amber-700">Jenis tiket hanya dapat ditambah saat kegiatan masih draf atau revisi.</p>
        )}
      </section>

      {/* 5 Summary Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Kuota Tiket</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-[#0b1c30]">
            {activeOpEvent?.quota ?? 100}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Tiket Terbit</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-[#005faf]">
            {eventParticipants.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Tiket Aktif (Siap Scan)</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-emerald-700">
            {
              eventParticipants.filter(
                (p) => p.paymentStatus === 'Lunas' || p.paymentStatus === 'Gratis',
              ).length
            }
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Sudah Check-In</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-[#002552]">
            {eventParticipants.filter((p) => p.attendanceStatus === 'Hadir').length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 shadow-xs">
          <div className="text-[12px] text-[#747780]">Sisa Kuota</div>
          <div className="mt-1.5 font-heading font-extrabold text-[25px] text-[#43474f]">
            {Math.max(0, (activeOpEvent?.quota ?? 100) - eventParticipants.length)}
          </div>
        </div>
      </section>

      {/* Ticket List + Visual Digital Ticket Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
          <div className="p-4.5 border-b border-slate-100 font-heading font-bold text-[15.5px] text-[#0b1c30]">
            Daftar E-Tiket Peserta
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                  <th className="py-3 px-4">Kode Tiket</th>
                  <th className="py-3 px-4">Pemegang Tiket</th>
                  <th className="py-3 px-4">Status Tiket</th>
                  <th className="py-3 px-4">Presensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {eventParticipants.map((p) => {
                  const active = p.paymentStatus === 'Lunas' || p.paymentStatus === 'Gratis';
                  return (
                    <tr
                      key={p.id}
                      onClick={() => setSelectedParticipantId(p.id)}
                      className={`cursor-pointer ${
                        selectedParticipant?.id === p.id ? 'bg-[#eff4ff]/60' : 'hover:bg-[#f8f9ff]'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-[#002552]">
                        {p.ticketCode}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#0b1c30]">{p.name}</div>
                        <div className="text-[11px] text-[#747780]">{p.nimOrIdentity}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {active ? 'Aktif' : 'Menunggu Bayar'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold">{p.attendanceStatus}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Visual Digital Ticket Preview */}
        {selectedParticipant && (
          <div className="lg:col-span-5 bg-gradient-to-br from-[#002552] to-[#005faf] rounded-2xl p-6 text-white shadow-lg flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-widest text-sky-200">
                  E-TIKET RESMI SIKAT ORMAWA
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold">
                  {activeOrgName}
                </span>
              </div>
              <h3 className="font-heading font-extrabold text-[18px] mt-3 leading-snug">
                {selectedParticipant.eventTitle}
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-3 text-[12.5px] bg-white/10 rounded-xl p-3.5">
                <div>
                  <div className="text-sky-200 text-[11px]">Nama Peserta</div>
                  <div className="font-bold">{selectedParticipant.name}</div>
                </div>
                <div>
                  <div className="text-sky-200 text-[11px]">NIM / Identitas</div>
                  <div className="font-bold">{selectedParticipant.nimOrIdentity}</div>
                </div>
                <div>
                  <div className="text-sky-200 text-[11px]">Kode Tiket</div>
                  <div className="font-mono font-bold">{selectedParticipant.ticketCode}</div>
                </div>
                <div>
                  <div className="text-sky-200 text-[11px]">Lokasi</div>
                  <div className="font-bold">{activeOpEvent?.location}</div>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-dashed border-white/30 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-sky-200">Token QR Unik</div>
                <div className="font-mono font-bold text-[13px]">
                  {selectedParticipant.qrToken}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQrInputToken(selectedParticipant.qrToken);
                    navigate('/admin-ormawa/presensi-qr');
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#002552] text-[12px] font-bold hover:bg-sky-50 cursor-pointer"
                >
                  Uji Scan di Presensi QR →
                </button>
              </div>
              <div className="w-20 h-20 rounded-xl bg-white p-2 flex items-center justify-center shrink-0">
                <QrCode className="w-14 h-14 text-[#002552]" />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );

  // 8. PRESENSI QR (Figma 3417:3502)
  const renderPresensiQr = () => {
    const attendedCount = eventParticipants.filter((p) => p.attendanceStatus === 'Hadir').length;
    return (
      <div className="space-y-6">
        {renderOperationalEventPicker()}

        {/* 4 KPI Cards */}
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Total Peserta Terdaftar</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {eventParticipants.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Sudah Hadir (Check-In)</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-emerald-700">
              {attendedCount}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Belum Hadir</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-amber-600">
              {eventParticipants.length - attendedCount}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Persentase Kehadiran</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-[#005faf]">
              {eventParticipants.length > 0
                ? `${Math.round((attendedCount / eventParticipants.length) * 100)}%`
                : '0%'}
            </div>
          </div>
        </section>

        {/* 2-Column QR Scanner & Session Config */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: QR Scanner Box */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-[17px] text-[#0b1c30]">
                Panel Pemindaian Kode QR
              </h3>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                Scanner Siap
              </span>
            </div>

            <div className="rounded-2xl bg-[#0b1c30] text-white p-8 flex flex-col items-center justify-center text-center space-y-3 border-4 border-[#005faf]/40">
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-sky-400 flex items-center justify-center bg-white/5">
                <QrCode className="w-12 h-12 text-sky-300" />
              </div>
              <div className="font-bold text-[14px]">
                Arahkan QR E-Tiket Peserta atau Masukkan Token Tiket
              </div>
              <p className="text-[12px] text-slate-300 max-w-sm">
                Sistem otomatis menolak presensi ganda pada sesi yang sama sesuai aturan validasi
                presensi SIKAT ORMAWA.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={qrInputToken}
                onChange={(e) => setQrInputToken(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQrScanSubmit(qrInputToken);
                  }
                }}
                placeholder="Masukkan Token QR / Kode Tiket / NIM..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px] font-mono"
              />
              <button
                type="button"
                onClick={() => handleQrScanSubmit(qrInputToken)}
                className="px-5 py-2.5 rounded-xl bg-[#002552] text-white text-[13px] font-bold hover:bg-[#113b70] cursor-pointer"
              >
                Validasi QR
              </button>
            </div>

            {/* Quick Simulation Chips */}
            <div className="pt-1">
              <div className="text-[11.5px] font-bold text-[#747780] mb-2">
                Simulasi Cepat Pemindaian Tiket Peserta:
              </div>
              <div className="flex flex-wrap gap-2">
                {eventParticipants.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleQrScanSubmit(p.qrToken)}
                    className="px-2.5 py-1 rounded-lg bg-[#eff4ff] text-[#005faf] text-[11.5px] font-bold hover:bg-[#dbeafe] cursor-pointer"
                  >
                    Scan: {p.name} ({p.attendanceStatus})
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Scan Result & Mode Config */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-5">
            <div>
              <h3 className="font-heading font-bold text-[17px] text-[#0b1c30]">
                Pengaturan Mode Presensi &amp; Sesi
              </h3>
              <div className="grid grid-cols-2 gap-3 mt-3">
                <button
                  type="button"
                  onClick={() => setAttendanceMode('once')}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    attendanceMode === 'once'
                      ? 'border-[#005faf] bg-[#eff4ff] text-[#002552]'
                      : 'border-slate-200 text-[#43474f]'
                  }`}
                >
                  <div className="font-bold text-[13px]">Satu Kali Presensi</div>
                  <div className="text-[11.5px] opacity-80">1x check-in untuk seluruh acara</div>
                </button>
                <button
                  type="button"
                  onClick={() => setAttendanceMode('per_session')}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    attendanceMode === 'per_session'
                      ? 'border-[#005faf] bg-[#eff4ff] text-[#002552]'
                      : 'border-slate-200 text-[#43474f]'
                  }`}
                >
                  <div className="font-bold text-[13px]">Presensi Per Sesi</div>
                  <div className="text-[11.5px] opacity-80">Validasi per sesi rangkaian</div>
                </button>
              </div>

              {attendanceMode === 'per_session' && activeOpEvent && (
                <div className="mt-3">
                  <label className="block text-[12px] font-bold text-[#0b1c30] mb-1">
                    Pilih Sesi Aktif:
                  </label>
                  <select
                    value={selectedSessionName}
                    onChange={(e) => setSelectedSessionName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px] font-semibold"
                  >
                    {activeOpEvent.sessions.map((s, idx) => (
                      <option key={idx} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Result Card */}
            <div className="pt-2 border-t border-slate-100">
              <div className="text-[12px] font-bold text-[#747780] mb-2">
                HASIL PEMINDAIAN TERAKHIR
              </div>
              {lastScanResult ? (
                <div
                  className={`p-4 rounded-xl border ${
                    lastScanResult.status === 'success'
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                      : lastScanResult.status === 'duplicate'
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-red-50 border-red-300 text-red-950'
                  }`}
                >
                  <div className="font-bold text-[14px]">{lastScanResult.message}</div>
                  {lastScanResult.participant && (
                    <div className="mt-2 text-[12.5px] opacity-90">
                      Tiket: {lastScanResult.participant.ticketCode} • Prodi:{' '}
                      {lastScanResult.participant.studyProgram}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#f8f9ff] border border-slate-200 text-[13px] text-[#747780]">
                  Belum ada kode QR yang dipindai pada sesi ini.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Recent Check-ins Table */}
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 font-heading font-bold text-[16px] text-[#0b1c30]">
            Daftar Kehadiran Terbaru
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                  <th className="py-3 px-5">Nama Peserta</th>
                  <th className="py-3 px-4">Kode Tiket</th>
                  <th className="py-3 px-4">Sesi</th>
                  <th className="py-3 px-4">Waktu Check-In</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {eventParticipants.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-5 font-bold text-[#0b1c30]">{p.name}</td>
                    <td className="py-3 px-4 font-mono text-[12px]">{p.ticketCode}</td>
                    <td className="py-3 px-4">{p.attendedSession ?? '-'}</td>
                    <td className="py-3 px-4">{p.checkInTime ?? '-'}</td>
                    <td className="py-3 px-5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.attendanceStatus === 'Hadir'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {p.attendanceStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  };

  // 9. REKAP PRESENSI (Figma 3417:3911)
  const renderRekapPresensi = () => {
    const total = eventParticipants.length;
    const hadir = eventParticipants.filter((p) => p.attendanceStatus === 'Hadir').length;
    const absen = total - hadir;
    const pct = total > 0 ? Math.round((hadir / total) * 100) : 0;

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[260px]">{renderOperationalEventPicker()}</div>
          <button
            type="button"
            onClick={handleExportAttendanceCsv}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#002552] text-white text-[13px] font-bold hover:bg-[#113b70] shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" /> Ekspor Rekap CSV
          </button>
        </div>

        {/* 4 Summary Cards */}
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Total Terdaftar</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {total}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Peserta Hadir</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-emerald-700">
              {hadir}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Tidak Hadir</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-red-600">
              {absen}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Tingkat Kehadiran</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-[#005faf]">
              {pct}%
            </div>
          </div>
        </section>

        {/* 3-Column Attendance Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-xs space-y-4">
            <h3 className="font-heading font-bold text-[15.5px] text-[#0b1c30]">
              Perbandingan Hadir vs Tidak Hadir
            </h3>
            <div className="space-y-3 pt-2">
              <div>
                <div className="flex justify-between text-[13px] font-bold mb-1">
                  <span className="text-emerald-700">Hadir</span>
                  <span>{hadir} Peserta</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[13px] font-bold mb-1">
                  <span className="text-red-600">Belum / Tidak Hadir</span>
                  <span>{absen} Peserta</span>
                </div>
                <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-red-500 rounded-full"
                    style={{ width: `${100 - pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-xs flex flex-col items-center justify-center text-center">
            <h3 className="font-heading font-bold text-[15.5px] text-[#0b1c30] self-start">
              Persentase Kehadiran
            </h3>
            <div className="my-4 w-28 h-28 rounded-full border-[10px] border-[#005faf] flex flex-col items-center justify-center">
              <span className="font-heading font-extrabold text-[22px] text-[#0b1c30]">
                {pct}%
              </span>
              <span className="text-[10.5px] text-[#747780]">Kehadiran</span>
            </div>
            <p className="text-[12px] text-[#43474f]">
              Memenuhi syarat minimal penerbitan e-sertifikat SKPI
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-xs space-y-3">
            <h3 className="font-heading font-bold text-[15.5px] text-[#0b1c30]">
              Kehadiran Per Sesi
            </h3>
            {(activeOpEvent?.sessions ?? []).map((sess, i) => (
              <div key={i} className="p-3 rounded-xl bg-[#f8f9ff] border border-slate-100">
                <div className="font-bold text-[13px] text-[#0b1c30]">{sess.name}</div>
                <div className="text-[11.5px] text-[#005faf] font-semibold mt-0.5">
                  {hadir} dari {total} peserta hadir
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Full Rekap Table */}
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-heading font-bold text-[16px] text-[#0b1c30]">
              Tabel Rekapitulasi Presensi Peserta
            </h3>
            <span className="text-[12px] text-[#747780]">
              Data siap diekspor untuk LPJ Kemahasiswaan
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                  <th className="py-3 px-5">Peserta</th>
                  <th className="py-3 px-4">NIM / Identitas</th>
                  <th className="py-3 px-4">Prodi / Instansi</th>
                  <th className="py-3 px-4">Sesi Dihadiri</th>
                  <th className="py-3 px-4">Waktu Check-In</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {eventParticipants.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-5 font-bold text-[#0b1c30]">{p.name}</td>
                    <td className="py-3 px-4 font-mono text-[12px]">{p.nimOrIdentity}</td>
                    <td className="py-3 px-4">{p.studyProgram}</td>
                    <td className="py-3 px-4">{p.attendedSession ?? '-'}</td>
                    <td className="py-3 px-4">{p.checkInTime ?? '-'}</td>
                    <td className="py-3 px-5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.attendanceStatus === 'Hadir'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {p.attendanceStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  };

  // 10. MANAJEMEN SERTIFIKAT (Figma 3417:4540)
  const renderManajemenSertifikat = () => {
    const eligible = eventParticipants.filter((p) => p.attendanceStatus === 'Hadir');
    const uploaded = eventParticipants.filter((p) => p.certificateStatus === 'Tersedia');

    return (
      <div className="space-y-6">
        {renderOperationalEventPicker()}

        {/* 4 Summary Cards */}
        <section className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Peserta Berhak Sertifikat (Hadir)</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-[#0b1c30]">
              {eligible.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Sertifikat Terunggah</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-emerald-700">
              {uploaded.length}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Belum Diunggah</div>
            <div className="mt-1.5 font-heading font-extrabold text-[26px] text-amber-600">
              {Math.max(0, eligible.length - uploaded.length)}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4.5 shadow-xs">
            <div className="text-[12.5px] text-[#747780]">Format Dokumen</div>
            <div className="mt-1.5 font-heading font-extrabold text-[22px] text-[#005faf]">
              PDF Resmi
            </div>
          </div>
        </section>

        {/* 2-Tab Upload Panel (Upload Massal & Upload Individual) */}
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
            <button
              type="button"
              onClick={() => setCertTab('bulk')}
              className={`px-4 py-2 rounded-xl text-[13px] font-bold cursor-pointer ${
                certTab === 'bulk'
                  ? 'bg-[#002552] text-white'
                  : 'bg-[#f8f9ff] text-[#43474f] hover:bg-[#eff4ff]'
              }`}
            >
              Upload Sertifikat Massal (PDF)
            </button>
            <button
              type="button"
              onClick={() => setCertTab('individual')}
              className={`px-4 py-2 rounded-xl text-[13px] font-bold cursor-pointer ${
                certTab === 'individual'
                  ? 'bg-[#002552] text-white'
                  : 'bg-[#f8f9ff] text-[#43474f] hover:bg-[#eff4ff]'
              }`}
            >
              Upload Sertifikat Individual
            </button>
          </div>

          {certTab === 'bulk' ? (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl border-2 border-dashed border-[#005faf]/50 bg-[#eff4ff]/40 text-center space-y-2">
                <Award className="w-9 h-9 text-[#005faf] mx-auto" />
                <div className="font-bold text-[14.5px] text-[#0b1c30]">
                  Unggah Batch File PDF Sertifikat Peserta
                </div>
                <p className="text-[12.5px] text-[#43474f] max-w-lg mx-auto">
                  Pilih beberapa file PDF sekaligus (format penamaan disarankan:{' '}
                  <code>NIM_NamaPeserta.pdf</code>) untuk didistribusikan otomatis ke akun peserta
                  yang tercatat hadir.
                </p>
                <input
                  type="file"
                  accept="application/pdf"
                  multiple
                  onChange={(e) => setBulkCertFiles(Array.from(e.target.files ?? []))}
                  className="mt-2 mx-auto block text-[12.5px] text-[#43474f] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#005faf] file:text-white file:font-bold file:cursor-pointer"
                />
                {bulkCertFiles.length > 0 && (
                  <div className="text-[12px] font-bold text-emerald-700">
                    {bulkCertFiles.length} file PDF siap diproses
                  </div>
                )}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleBulkCertificateUpload}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#002552] text-white text-[13px] font-bold hover:bg-[#113b70] cursor-pointer"
                >
                  <Upload className="w-4 h-4" /> Terbitkan Sertifikat untuk Seluruh Peserta Hadir
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-5">
                <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                  Pilih Peserta
                </label>
                <select
                  value={individualCertTargetId}
                  onChange={(e) => setIndividualCertTargetId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/70 text-[13px]"
                >
                  {eventParticipants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.nimOrIdentity}) - {p.attendanceStatus}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-4">
                <label className="block text-[12.5px] font-bold text-[#0b1c30] mb-1.5">
                  File Sertifikat (PDF)
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setIndividualCertFile(e.target.files?.[0] ?? null)}
                  className="w-full text-[12.5px] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#eff4ff] file:text-[#005faf] file:font-bold"
                />
              </div>
              <div className="md:col-span-3">
                <button
                  type="button"
                  onClick={handleIndividualCertificateUpload}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#002552] text-white text-[13px] font-bold hover:bg-[#113b70] cursor-pointer"
                >
                  Unggah Sertifikat
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Certificate Table */}
        <section className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 font-heading font-bold text-[16px] text-[#0b1c30]">
            Daftar Status Sertifikat Peserta
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8f9ff] border-b border-slate-100 text-[12px] font-bold text-[#43474f]">
                  <th className="py-3 px-5">Peserta</th>
                  <th className="py-3 px-4">Presensi</th>
                  <th className="py-3 px-4">Nomor Sertifikat</th>
                  <th className="py-3 px-4">Nama File PDF</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {eventParticipants.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-[#0b1c30]">{p.name}</div>
                      <div className="text-[11.5px] text-[#747780]">{p.nimOrIdentity}</div>
                    </td>
                    <td className="py-3.5 px-4">{p.attendanceStatus}</td>
                    <td className="py-3.5 px-4 font-mono text-[12px]">
                      {p.certificateNumber ?? '-'}
                    </td>
                    <td className="py-3.5 px-4 text-[#005faf] font-medium">
                      {p.certificateFileName ?? '-'}
                    </td>
                    <td className="py-3.5 px-5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.certificateStatus === 'Tersedia'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.certificateStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  };

  // 11. RIWAYAT KEGIATAN
  const renderRiwayat = () => (
    <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-4">
      <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
        Arsip &amp; Riwayat Kegiatan {activeOrgName}
      </h2>
      <div className="space-y-3">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <div className="font-bold text-[14.5px] text-[#0b1c30]">{ev.title}</div>
              <div className="text-[12.5px] text-[#747780] mt-0.5">
                {formatWibDateShort(ev.startAt)} • {ev.location} • Peserta: {ev.registeredCount}/
                {ev.quota}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {statusBadge(ev.status)}
              <button
                type="button"
                onClick={() => {
                  setActiveOperationalEventId(ev.id);
                  navigate('/admin-ormawa/rekap-presensi');
                }}
                className="px-3 py-1.5 rounded-lg border border-[#005faf] text-[#005faf] text-[12px] font-bold hover:bg-[#eff4ff] cursor-pointer"
              >
                Lihat Rekap
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // 12. NOTIFIKASI
  const renderNotifikasi = () => (
    <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
            Kotak Masuk Notifikasi Admin Ormawa
          </h2>
          <p className="text-[12.5px] text-[#747780]">
            Sumber data: {notificationSource === 'api' ? 'Server API /api/notifications' : 'Pratinjau Lokal'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#eff4ff] text-[#005faf] text-[12.5px] font-bold hover:bg-[#dbeafe] cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" /> Tandai Semua Dibaca
          </button>
        )}
      </div>

      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => {
              if (!n.readAt) onMarkNotificationRead(n.id);
            }}
            className={`p-4 rounded-xl border transition-colors cursor-pointer ${
              n.readAt
                ? 'bg-white border-slate-100'
                : 'bg-[#eff4ff]/70 border-[#005faf]/30'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="font-bold text-[14px] text-[#0b1c30]">{n.title}</div>
              <span className="text-[11.5px] text-[#747780] shrink-0">
                {formatRelativeTime(n.createdAt)}
              </span>
            </div>
            <p className="text-[13px] text-[#43474f] mt-1">{n.message}</p>
            <div className="text-[11px] text-[#747780] mt-1.5">
              {formatWibDateTime(n.createdAt)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  // 13. PROFIL SAYA
  const renderProfil = () => (
    <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-xs max-w-2xl space-y-4">
      <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
        Profil Akun Admin Ormawa
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13.5px]">
        <div className="p-3.5 rounded-xl bg-[#f8f9ff]">
          <div className="text-[11.5px] text-[#747780]">Nama Pengurus</div>
          <div className="font-bold text-[#0b1c30] mt-0.5">
            {user?.name ?? 'Admin Ormawa'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#f8f9ff]">
          <div className="text-[11.5px] text-[#747780]">Email Institusi</div>
          <div className="font-bold text-[#0b1c30] mt-0.5">
            {user?.email ?? 'Email belum tersedia'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#f8f9ff]">
          <div className="text-[11.5px] text-[#747780]">Organisasi Mahasiswa</div>
          <div className="font-bold text-[#005faf] mt-0.5">{activeOrgName}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-[#f8f9ff]">
          <div className="text-[11.5px] text-[#747780]">Role Sistem</div>
          <div className="font-bold text-[#0b1c30] mt-0.5">admin_ormawa</div>
        </div>
      </div>
    </div>
  );

  const renderActiveContent = () => {
    if (pathname.startsWith('/admin-ormawa/kalender')) return renderKalender();
    if (pathname.startsWith('/admin-ormawa/pengajuan')) return renderPengajuan();
    if (pathname.startsWith('/admin-ormawa/kegiatan')) return renderManajemenKegiatan();
    if (pathname.startsWith('/admin-ormawa/peserta')) return renderManajemenPeserta();
    if (pathname.startsWith('/admin-ormawa/pembayaran')) return renderVerifikasiPembayaran();
    if (pathname.startsWith('/admin-ormawa/tiket')) return renderManajemenTiket();
    if (pathname.startsWith('/admin-ormawa/presensi-qr')) return renderPresensiQr();
    if (pathname.startsWith('/admin-ormawa/rekap-presensi')) return renderRekapPresensi();
    if (pathname.startsWith('/admin-ormawa/sertifikat')) return renderManajemenSertifikat();
    if (pathname.startsWith('/admin-ormawa/riwayat')) return renderRiwayat();
    if (pathname.startsWith('/admin-ormawa/notifikasi')) return renderNotifikasi();
    if (pathname.startsWith('/admin-ormawa/profil')) return renderProfil();
    return renderDashboard();
  };

  return (
    <PortalLayout
      roleSubtitle="Admin Ormawa UISI"
      pageTitle={pageMeta.title}
      pageSubtitle={pageMeta.subtitle}
      breadcrumb={pageMeta.breadcrumb}
      organizationBadge={activeOrgName}
      dateBadge="Kamis, 8 Mei 2025"
      navItems={navItems}
      user={user}
      roleLabel={activeOrgName}
      onLogout={onLogout}
      notifications={notifications}
      unreadCount={unreadCount}
      notificationSource={notificationSource}
      onMarkNotificationRead={onMarkNotificationRead}
      onMarkAllNotificationsRead={onMarkAllNotificationsRead}
    >
      {bannerMessage && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-[13px] font-medium ${
            bannerMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : bannerMessage.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-[#eff4ff] border-[#bfdbfe] text-[#002552]'
          }`}
        >
          <span>{bannerMessage.text}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {renderActiveContent()}
    </PortalLayout>
  );
}
