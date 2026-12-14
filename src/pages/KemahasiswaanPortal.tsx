import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  MapPin,
  Search,
  User,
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
  type Organization,
  type OrgEventDetail,
  type OrgEventSummary,
  orgEventsApi,
} from '../api/client';
import { formatWibDateShort, formatWibTimeRange } from '../data/events';

interface KemahasiswaanPortalProps {
  user: AuthUser | null;
  onLogout: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  notificationSource: 'api' | 'preview';
  onMarkNotificationRead: (id: number) => void;
  onMarkAllNotificationsRead: () => void;
}

interface SubmissionItem {
  id: number;
  organizationId: number;
  organizationName: string;
  title: string;
  category: string;
  submitter: string;
  location: string;
  startAt: string;
  endAt: string;
  submittedDate: string;
  quota: number;
  description: string;
  requirements: string;
  status: 'draft' | 'submitted' | 'revision' | 'approved' | 'rejected';
  kakDocId?: number;
  kakFileName: string;
  proposalDocId?: number;
  proposalFileName: string;
  notes?: string;
}

const SAMPLE_SUBMISSIONS: SubmissionItem[] = [
  {
    id: 101,
    organizationId: 1,
    organizationName: 'HIMAFORKA',
    title: 'Seminar Teknologi Digital 2025',
    category: 'Seminar',
    submitter: 'Ahmad Fauzi',
    location: 'Auditorium Utama Gedung B UISI',
    startAt: '2025-05-10T01:30:00.000Z',
    endAt: '2025-05-10T05:30:00.000Z',
    submittedDate: '20 Apr 2025',
    quota: 200,
    description:
      'Seminar nasional yang membahas tren transformasi digital, kecerdasan buatan (AI), dan keamanan siber bagi mahasiswa teknik informatika serta masyarakat umum.',
    requirements: 'Mahasiswa aktif UISI lintas program studi dan peserta umum.',
    status: 'submitted',
    kakFileName: 'KAK_Seminar_Teknologi_Digital_HIMAFORKA.pdf',
    proposalFileName: 'Proposal_Semnas_Digital_2025.pdf',
  },
  {
    id: 102,
    organizationId: 1,
    organizationName: 'UKM DIGMA',
    title: 'Workshop UI/UX Design Sprint',
    category: 'Workshop',
    submitter: 'Siti Rahmawati',
    location: 'Lab Komputer C-204 Kampus A',
    startAt: '2025-05-15T02:00:00.000Z',
    endAt: '2025-05-15T08:30:00.000Z',
    submittedDate: '19 Apr 2025',
    quota: 40,
    description:
      'Pelatihan praktik perancangan antarmuka produk digital berpusat pengguna dengan metode Google Design Sprint.',
    requirements: 'Membawa laptop pribadi & akun email @student.uisi.ac.id.',
    status: 'submitted',
    kakFileName: 'KAK_Workshop_UIUX_DIGMA.pdf',
    proposalFileName: 'Proposal_Workshop_UIUX.pdf',
  },
  {
    id: 103,
    organizationId: 1,
    organizationName: 'BEM UISI',
    title: 'Pelatihan Kepemimpinan Mahasiswa',
    category: 'Pelatihan',
    submitter: 'Bagus Pratama',
    location: 'Auditorium Utama Gedung B UISI',
    startAt: '2025-05-10T02:00:00.000Z',
    endAt: '2025-05-10T05:00:00.000Z',
    submittedDate: '18 Apr 2025',
    quota: 80,
    description: 'Program penguatan kepemimpinan dan manajemen organisasi bagi pengurus baru ormawa.',
    requirements: 'Delegasi resmi pengurus aktif Ormawa UISI.',
    status: 'approved',
    kakFileName: 'KAK_LKMM_BEM_UISI.pdf',
    proposalFileName: 'Proposal_LKMM_BEM.pdf',
    notes: 'Dokumen lengkap dan disetujui untuk dipublikasikan.',
  },
  {
    id: 104,
    organizationId: 1,
    organizationName: 'SEMA UISI',
    title: 'Kompetisi Inovasi Mahasiswa',
    category: 'Kompetisi',
    submitter: 'Nadia Putri',
    location: 'Aula Kampus A UISI',
    startAt: '2025-05-22T01:00:00.000Z',
    endAt: '2025-05-22T09:00:00.000Z',
    submittedDate: '15 Apr 2025',
    quota: 60,
    description: 'Lomba karya tulis dan inovasi bisnis berkelanjutan tingkat nasional.',
    requirements: 'Tim 3 mahasiswa aktif.',
    status: 'revision',
    kakFileName: 'KAK_Kompetisi_Inovasi_SEMA.pdf',
    proposalFileName: 'Proposal_Inovasi_SEMA.pdf',
    notes: 'Mohon perjelas susunan juri dan rincian jadwal babak final pada halaman 4 KAK.',
  },
];

const KAK_CHECKLIST_ITEMS = [
  '1. Identitas dan nama organisasi',
  '2. Latar belakang kegiatan',
  '3. Tujuan kegiatan',
  '4. Bentuk dan rangkaian kegiatan',
  '5. Waktu dan lokasi pelaksanaan',
  '6. Sasaran peserta',
  '7. Susunan kepanitiaan jika tercantum dalam KAK',
  '8. Penanggung jawab kegiatan',
  '9. Kelengkapan dokumen (Proposal & KAK PDF)',
];

function statusBadge(status: SubmissionItem['status']) {
  if (status === 'approved') return { label: 'Disetujui', cls: 'bg-emerald-50 text-emerald-700' };
  if (status === 'submitted') return { label: 'Menunggu Review', cls: 'bg-[#e5eeff] text-[#005faf]' };
  if (status === 'revision') return { label: 'Perlu Revisi', cls: 'bg-amber-50 text-amber-800' };
  if (status === 'rejected') return { label: 'Ditolak', cls: 'bg-red-50 text-red-700' };
  return { label: 'Draft', cls: 'bg-slate-100 text-[#43474f]' };
}

export default function KemahasiswaanPortal({
  user,
  onLogout,
  notifications,
  unreadCount,
  notificationSource,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}: KemahasiswaanPortalProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const defaultOrgId = useMemo(() => {
    const picRole = user?.roles.find((r) => r.role === 'pic_ormawa' && r.organizationId);
    return picRole?.organizationId ?? 0;
  }, [user]);
  const hasGlobalPicRole = user?.roles.some((r) => r.role === 'pic_ormawa' && r.organizationId == null) ?? false;

  const [orgScopeId, setOrgScopeId] = useState<number>(defaultOrgId);
  const [reviewOrganizations, setReviewOrganizations] = useState<Organization[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionItem[]>(SAMPLE_SUBMISSIONS);
  const [selectedId, setSelectedId] = useState<number>(SAMPLE_SUBMISSIONS[0].id);
  const [calendarItems, setCalendarItems] = useState<CalendarEventItem[]>([]);
  const [apiConnected, setApiConnected] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua Status');
  const [reviewNotes, setReviewNotes] = useState(
    'Seluruh komponen utama KAK telah sesuai dengan standar Kemahasiswaan UISI. Jadwal dan lokasi telah terkonfirmasi.',
  );
  const [checklist, setChecklist] = useState<Record<number, 'sesuai' | 'tidak' | 'revisi'>>(() =>
    Object.fromEntries(KAK_CHECKLIST_ITEMS.map((_, idx) => [idx, 'sesuai'])),
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingDecision, setSubmittingDecision] = useState(false);

  useEffect(() => {
    setOrgScopeId(defaultOrgId);
  }, [defaultOrgId]);

  const loadOrgSubmissions = useCallback(async (targetOrgId: number) => {
    try {
      const { organizations } = await orgEventsApi.listReviewOrganizations();
      setReviewOrganizations(organizations);
      const selectedOrganizations = targetOrgId
        ? organizations.filter((organization) => organization.id === targetOrgId)
        : organizations;
      const eventLists = await Promise.all(selectedOrganizations.map(async (organization) => ({
        organization,
        result: await orgEventsApi.listOrgEvents(organization.id),
      })));
      const eventRows = eventLists.flatMap(({ organization, result }) =>
        result.events.map((event) => ({ organization, event })),
      );
      const details = await Promise.all(
        eventRows.map(async ({ organization, event: ev }: { organization: Organization; event: OrgEventSummary }) => {
          try {
            const det: OrgEventDetail = await orgEventsApi.getOrgEvent(organization.id, ev.id);
            const kakDoc = det.documents.find((d) => d.type === 'kak');
            const propDoc = det.documents.find((d) => d.type === 'proposal');
            return {
              id: ev.id,
              organizationId: organization.id,
              organizationName: organization.abbreviation || organization.name,
              title: det.event.title,
              category: 'Kegiatan Ormawa',
              submitter: 'Admin Ormawa',
              location: det.event.location,
              startAt: det.event.startAt,
              endAt: det.event.endAt,
              submittedDate: formatWibDateShort(det.event.startAt),
              quota: det.event.quota,
              description: det.event.description,
              requirements: det.event.requirements ?? 'Mahasiswa UISI',
              status: det.event.status,
              kakDocId: kakDoc?.id,
              kakFileName: kakDoc?.fileName ?? 'Belum ada KAK.pdf',
              proposalDocId: propDoc?.id,
              proposalFileName: propDoc?.fileName ?? 'Belum ada Proposal.pdf',
            } satisfies SubmissionItem;
          } catch {
            return {
              id: ev.id,
              organizationId: organization.id,
              organizationName: organization.abbreviation || organization.name,
              title: ev.title,
              category: 'Kegiatan Ormawa',
              submitter: 'Admin Ormawa',
              location: 'Kampus UISI',
              startAt: ev.startAt,
              endAt: ev.endAt,
              submittedDate: formatWibDateShort(ev.startAt),
              quota: 100,
              description: 'Rincian kegiatan ormawa.',
              requirements: '-',
              status: ev.approvalStatus,
              kakFileName: 'Dokumen_KAK.pdf',
              proposalFileName: 'Dokumen_Proposal.pdf',
            } satisfies SubmissionItem;
          }
        }),
      );
      setApiConnected(true);
      setSubmissions(details);
      setSelectedId(details[0]?.id ?? 0);
    } catch {
      setApiConnected(false);
      setSubmissions([]);
      setSelectedId(0);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const year = new Date().getFullYear();
    void orgEventsApi.listReviewOrganizations()
      .then(async ({ organizations }) => {
        if (cancelled) return;
        setReviewOrganizations(organizations);
        const selectedOrganizations = orgScopeId
          ? organizations.filter((organization) => organization.id === orgScopeId)
          : organizations;
        const calendars = await Promise.all(selectedOrganizations.map((organization) =>
          orgEventsApi.getOrgCalendar(organization.id, `${year}-01-01`, `${year}-12-31`),
        ));
        if (cancelled) return;
        setCalendarItems(calendars.flatMap((result) => result.events));
        await loadOrgSubmissions(orgScopeId);
      })
      .catch(() => {
        if (!cancelled) {
          setApiConnected(false);
          setCalendarItems([]);
          setSubmissions([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [orgScopeId, loadOrgSubmissions]);

  const navItems: SidebarNavItem[] = [
    { to: '/kemahasiswaan', label: 'Dashboard', icon: <LayoutDashboard className="w-4.5 h-4.5" />, end: true },
    { to: '/kemahasiswaan/pengajuan', label: 'Pengajuan Masuk', icon: <Inbox className="w-4.5 h-4.5" /> },
    { to: '/kemahasiswaan/review-kak', label: 'Review KAK', icon: <FileText className="w-4.5 h-4.5" /> },
    { to: '/kemahasiswaan/persetujuan', label: 'Persetujuan Kegiatan', icon: <FileCheck className="w-4.5 h-4.5" /> },
    { to: '/kemahasiswaan/kalender', label: 'Kalender Seluruh Ormawa', icon: <Calendar className="w-4.5 h-4.5" /> },
    { to: '/kemahasiswaan/benturan', label: 'Deteksi Benturan Jadwal', icon: <AlertTriangle className="w-4.5 h-4.5" /> },
    { to: '/kemahasiswaan/validasi', label: 'Riwayat Validasi', icon: <History className="w-4.5 h-4.5" /> },
    { to: '/kemahasiswaan/notifikasi', label: 'Notifikasi', icon: <Bell className="w-4.5 h-4.5" />, badge: unreadCount },
    { to: '/kemahasiswaan/profil', label: 'Profil Saya', icon: <User className="w-4.5 h-4.5" /> },
  ];

  const selectedSubmission =
    submissions.find((s) => s.id === selectedId) ?? submissions[0] ?? SAMPLE_SUBMISSIONS[0];

  // Detect overlapping events at the same location or time
  const detectedConflicts = useMemo(() => {
    const pairs: { a: SubmissionItem; b: SubmissionItem; reason: string }[] = [];
    for (let i = 0; i < submissions.length; i++) {
      for (let j = i + 1; j < submissions.length; j++) {
        const a = submissions[i];
        const b = submissions[j];
        if (a.status === 'rejected' || b.status === 'rejected') continue;
        const startA = new Date(a.startAt).getTime();
        const endA = new Date(a.endAt).getTime();
        const startB = new Date(b.startAt).getTime();
        const endB = new Date(b.endAt).getTime();
        const timeOverlap = startA < endB && endA > startB;
        const sameLoc = a.location.trim().toLowerCase() === b.location.trim().toLowerCase();
        if (timeOverlap && sameLoc) {
          pairs.push({ a, b, reason: 'Benturan Lokasi & Waktu Pelaksanaan' });
        }
      }
    }
    return pairs;
  }, [submissions]);

  const counts = useMemo(() => {
    return {
      total: submissions.length,
      submitted: submissions.filter((s) => s.status === 'submitted').length,
      approved: submissions.filter((s) => s.status === 'approved').length,
      revisionOrRejected: submissions.filter((s) => s.status === 'revision' || s.status === 'rejected').length,
      conflicts: detectedConflicts.length,
    };
  }, [submissions, detectedConflicts]);

  const handleReviewDecision = async (decision: 'approved' | 'revision' | 'rejected') => {
    if (decision !== 'approved' && !reviewNotes.trim()) {
      setFeedback({
        type: 'err',
        text: 'Catatan pemeriksaan wajib diisi untuk keputusan Revisi atau Penolakan.',
      });
      return;
    }
    setSubmittingDecision(true);
    setFeedback(null);
    try {
      if (apiConnected) {
        await orgEventsApi.reviewEvent(
          selectedSubmission.organizationId,
          selectedSubmission.id,
          decision,
          reviewNotes,
        );
        await loadOrgSubmissions(orgScopeId);
      } else {
        setSubmissions((prev) =>
          prev.map((item) =>
            item.id === selectedSubmission.id
              ? { ...item, status: decision, notes: reviewNotes }
              : item,
          ),
        );
      }
      const label =
        decision === 'approved'
          ? 'disetujui dan otomatis dipublikasikan'
          : decision === 'revision'
          ? 'dikembalikan untuk revisi KAK/Proposal'
          : 'ditolak';
      setFeedback({
        type: 'ok',
        text: `Pengajuan "${selectedSubmission.title}" berhasil ${label}. Notifikasi terkirim ke Admin Ormawa.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Gagal menyimpan keputusan review.',
      });
    } finally {
      setSubmittingDecision(false);
    }
  };

  const filteredSubmissions = submissions.filter((s) => {
    if (statusFilter !== 'Semua Status' && s.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!s.title.toLowerCase().includes(q) && !s.organizationName.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  let pageTitle = 'Dashboard Kemahasiswaan';
  let breadcrumb: string | undefined;
  if (pathname.includes('/pengajuan')) {
    pageTitle = 'Pengajuan Masuk';
    breadcrumb = 'Pengajuan Masuk';
  } else if (pathname.includes('/review-kak')) {
    pageTitle = 'Review KAK';
    breadcrumb = 'Review KAK';
  } else if (pathname.includes('/persetujuan')) {
    pageTitle = 'Persetujuan Kegiatan';
    breadcrumb = 'Persetujuan Kegiatan';
  } else if (pathname.includes('/kalender')) {
    pageTitle = 'Kalender Seluruh Ormawa';
    breadcrumb = 'Kalender Seluruh Ormawa';
  } else if (pathname.includes('/benturan')) {
    pageTitle = 'Deteksi Benturan Jadwal';
    breadcrumb = 'Deteksi Benturan Jadwal';
  } else if (pathname.includes('/validasi')) {
    pageTitle = 'Riwayat Validasi';
    breadcrumb = 'Riwayat Validasi';
  } else if (pathname.includes('/notifikasi')) {
    pageTitle = 'Notifikasi Kemahasiswaan';
    breadcrumb = 'Notifikasi';
  } else if (pathname.includes('/profil')) {
    pageTitle = 'Profil Validator';
    breadcrumb = 'Profil Saya';
  }

  return (
    <PortalLayout
      roleSubtitle="Kemahasiswaan UISI"
      pageTitle={pageTitle}
      pageSubtitle="Selamat Datang, Tim Kemahasiswaan • Validator KAK & Jadwal Ormawa"
      breadcrumb={breadcrumb}
      navItems={navItems}
      user={user}
      roleLabel="Validator KAK UISI"
      onLogout={onLogout}
      notifications={notifications}
      unreadCount={unreadCount}
      notificationSource={notificationSource}
      onMarkNotificationRead={onMarkNotificationRead}
      onMarkAllNotificationsRead={onMarkAllNotificationsRead}
      headerExtra={
        <div className="hidden md:flex items-center gap-2">
          <label className="text-[11.5px] text-[#747780] font-semibold">Organisasi:</label>
          <select
            value={orgScopeId}
            onChange={(e) => setOrgScopeId(Number(e.target.value))}
            className="max-w-52 px-2 py-1 rounded-lg border border-[#c4c6d1] text-[12.5px] font-bold text-[#002552]"
            aria-label="Filter organisasi"
          >
            {hasGlobalPicRole && <option value={0}>Semua Organisasi</option>}
            {reviewOrganizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.abbreviation || organization.name}
              </option>
            ))}
          </select>
        </div>
      }
    >
      {feedback && (
        <div
          role="alert"
          className={`rounded-xl px-4 py-3 text-[13px] font-medium flex items-center justify-between ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. DASHBOARD KEMAHASISWAAN */}
      {pathname === '/kemahasiswaan' && (
        <>
          {/* 6 Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#43474f] font-medium">Total Pengajuan</span>
                <FileText className="w-4.5 h-4.5 text-[#005faf]" />
              </div>
              <div className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
                {apiConnected ? counts.total : 128}
              </div>
              <div className="text-[11px] text-[#747780]">Semester berjalan</div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#43474f] font-medium">Menunggu Review</span>
                <Clock className="w-4.5 h-4.5 text-[#005faf]" />
              </div>
              <div className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
                {apiConnected ? counts.submitted : 14}
              </div>
              <div className="text-[11px] text-[#005faf] font-semibold">Perlu pemeriksaan KAK</div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#43474f] font-medium">Menunggu Persetujuan</span>
                <Calendar className="w-4.5 h-4.5 text-[#005faf]" />
              </div>
              <div className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
                {apiConnected ? counts.submitted : 8}
              </div>
              <div className="text-[11px] text-[#005faf] font-semibold">Siap divalidasi</div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#43474f] font-medium">Kegiatan Disetujui</span>
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
              </div>
              <div className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
                {apiConnected ? counts.approved : 96}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold">Telah terpublikasi</div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#43474f] font-medium">Revisi / Ditolak</span>
                <XCircle className="w-4.5 h-4.5 text-red-500" />
              </div>
              <div className="font-heading font-extrabold text-[26px] text-[#0b1c30]">
                {apiConnected ? counts.revisionOrRejected : 7}
              </div>
              <div className="text-[11px] text-red-600 font-semibold">Perlu revisi / ditolak</div>
            </div>

            <div className="bg-red-50/60 rounded-2xl border border-red-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-red-900 font-semibold">Benturan Jadwal</span>
                <AlertTriangle className="w-4.5 h-4.5 text-red-600" />
              </div>
              <div className="font-heading font-extrabold text-[26px] text-red-700">
                {counts.conflicts}
              </div>
              <div className="text-[11px] text-red-700 font-semibold">Perlu penyesuaian jadwal</div>
            </div>
          </div>

          {/* Bar Chart & Donut Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                    Jumlah Pengajuan Kegiatan per Bulan
                  </h2>
                  <p className="text-[12px] text-[#747780]">Periode 6 Bulan Terakhir (Nov 2024 – Apr 2025)</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11.5px] font-bold">
                  Total: 128
                </span>
              </div>

              <div className="h-52 flex items-end justify-between gap-4 pt-6 px-2 border-b border-slate-100 pb-3">
                {[
                  { m: 'Nov', v: 14, h: '44%', cls: 'bg-[#d7e3ff]' },
                  { m: 'Des', v: 18, h: '56%', cls: 'bg-[#bfd4ff]' },
                  { m: 'Jan', v: 12, h: '38%', cls: 'bg-[#d7e3ff]' },
                  { m: 'Feb', v: 24, h: '75%', cls: 'bg-[#4b93ff]' },
                  { m: 'Mar', v: 28, h: '86%', cls: 'bg-[#005faf]' },
                  { m: 'Apr', v: 32, h: '100%', cls: 'bg-[#163b70]' },
                ].map((bar) => (
                  <div key={bar.m} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[11.5px] font-bold text-[#0b1c30]">{bar.v}</span>
                    <div className={`w-full max-w-[48px] rounded-t-xl ${bar.cls}`} style={{ height: bar.h }} />
                    <span className="text-[11.5px] text-[#747780] font-medium">{bar.m}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <h2 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                  Status Pengajuan Kegiatan
                </h2>
                <p className="text-[12px] text-[#747780]">Distribusi status seluruh proposal aktif</p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-4">
                <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#e5eeff" strokeWidth="4.5" />
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#047857" strokeWidth="4.5" strokeDasharray="75 100" />
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#005faf" strokeWidth="4.5" strokeDasharray="19 100" strokeDashoffset="-75" />
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#dc2626" strokeWidth="4.5" strokeDasharray="6 100" strokeDashoffset="-94" />
                  </svg>
                  <div className="absolute text-center">
                    <div className="font-heading font-extrabold text-[22px] text-[#0b1c30] leading-none">
                      {submissions.length}
                    </div>
                    <div className="text-[11px] text-[#747780]">Proposal</div>
                  </div>
                </div>

                <div className="space-y-2.5 text-[12.5px] w-full">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-700" /> Disetujui
                    </span>
                    <span className="font-bold">{counts.approved}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#005faf]" /> Menunggu Review
                    </span>
                    <span className="font-bold">{counts.submitted}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Revisi / Ditolak
                    </span>
                    <span className="font-bold">{counts.revisionOrRejected}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Red Schedule Conflict Alert Banner */}
          {detectedConflicts.length > 0 && (
            <div className="bg-red-50/90 border border-red-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading font-bold text-[17px] text-red-900">
                    Peringatan Benturan Jadwal
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-700 text-white text-[11px] font-bold">
                    Benturan Lokasi &amp; Waktu
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
                  <div className="bg-white rounded-xl p-3.5 border border-red-100">
                    <div className="font-bold text-[13.5px] text-[#0b1c30]">
                      1. {detectedConflicts[0].a.title}
                    </div>
                    <div className="text-[12px] text-[#747780]">{detectedConflicts[0].a.organizationName}</div>
                  </div>
                  <div className="bg-white rounded-xl p-3.5 border border-red-100">
                    <div className="font-bold text-[13.5px] text-[#0b1c30]">
                      2. {detectedConflicts[0].b.title}
                    </div>
                    <div className="text-[12px] text-[#747780]">{detectedConflicts[0].b.organizationName}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-semibold text-red-800">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {formatWibDateShort(detectedConflicts[0].a.startAt)} •{' '}
                    {formatWibTimeRange(detectedConflicts[0].a.startAt, detectedConflicts[0].a.endAt)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" />
                    {detectedConflicts[0].a.location}
                  </span>
                </div>
              </div>

              <Link
                to="/kemahasiswaan/benturan"
                className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-[13px] font-semibold shrink-0 self-start lg:self-center"
              >
                Periksa Benturan
              </Link>
            </div>
          )}

          {/* Bottom Row: Recent Submissions + Upcoming Calendar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                    Pengajuan Kegiatan Terbaru
                  </h3>
                  <p className="text-[12px] text-[#747780]">
                    Daftar proposal kegiatan ormawa yang baru masuk
                  </p>
                </div>
                <Link
                  to="/kemahasiswaan/review-kak"
                  className="text-[13px] font-semibold text-[#005faf] hover:underline inline-flex items-center gap-1"
                >
                  <span>Buka Review KAK</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                    <tr>
                      <th className="px-5 py-3">No.</th>
                      <th className="px-5 py-3">Nama Kegiatan</th>
                      <th className="px-5 py-3">Organisasi</th>
                      <th className="px-5 py-3">Pelaksanaan</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {submissions.slice(0, 5).map((item, idx) => {
                      const st = statusBadge(item.status);
                      return (
                        <tr key={item.id} className="hover:bg-[#f8f9ff]/60">
                          <td className="px-5 py-3.5 text-[#747780]">{idx + 1}</td>
                          <td className="px-5 py-3.5 font-bold text-[#0b1c30]">{item.title}</td>
                          <td className="px-5 py-3.5 text-[#43474f]">{item.organizationName}</td>
                          <td className="px-5 py-3.5 text-[#43474f]">{formatWibDateShort(item.startAt)}</td>
                          <td className="px-5 py-3.5">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${st.cls}`}>
                              {st.label}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(item.id);
                                navigate('/kemahasiswaan/review-kak');
                              }}
                              className="text-[#005faf] font-semibold text-[12.5px] hover:underline cursor-pointer"
                            >
                              Lihat Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div>
                  <h3 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                    Kalender Kegiatan Terdekat
                  </h3>
                  <p className="text-[12px] text-[#747780]">Jadwal pelaksanaan mendatang</p>
                </div>
                <div className="space-y-3">
                  {submissions.slice(0, 3).map((ev) => (
                    <div key={ev.id} className="p-3.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/40 flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#163b70] text-white flex flex-col items-center justify-center shrink-0">
                        <span className="text-[9px] uppercase font-bold">MEI</span>
                        <span className="font-heading font-extrabold text-[15px] leading-none">
                          {new Date(ev.startAt).getUTCDate()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[13.5px] text-[#0b1c30] truncate">{ev.title}</div>
                        <div className="text-[11.5px] font-semibold text-[#005faf]">{ev.organizationName}</div>
                        <div className="text-[11px] text-[#747780] truncate mt-0.5">{ev.location}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <Link
                to="/kemahasiswaan/kalender"
                className="w-full py-2.5 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold text-center"
              >
                Buka Kalender Seluruh Ormawa
              </Link>
            </div>
          </div>
        </>
      )}

      {/* 2 & 3 & 4: PENGAJUAN MASUK, REVIEW KAK, PERSETUJUAN KEGIATAN */}
      {(pathname.includes('/pengajuan') ||
        pathname.includes('/review-kak') ||
        pathname.includes('/persetujuan')) && (
        <>
          {!apiConnected && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Portal belum berhasil memuat data API. Daftar contoh tidak mewakili pengajuan di database. Periksa sesi akun Kemahasiswaan, lalu tekan <strong>Muat ulang</strong>.
            </div>
          )}
          {/* 4 Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5">
              <div className="text-[12px] text-[#43474f]">Total Dokumen KAK</div>
              <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">{counts.total}</div>
              <div className="text-[11px] text-[#747780]">Periode Semester Berjalan</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5">
              <div className="text-[12px] text-[#43474f]">Menunggu Review</div>
              <div className="font-heading font-extrabold text-[28px] text-[#005faf]">{counts.submitted}</div>
              <div className="text-[11px] text-[#005faf] font-semibold">Perlu segera ditinjau</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5">
              <div className="text-[12px] text-[#43474f]">Perlu Revisi / Ditolak</div>
              <div className="font-heading font-extrabold text-[28px] text-amber-700">{counts.revisionOrRejected}</div>
              <div className="text-[11px] text-[#747780]">Menunggu perbaikan Ormawa</div>
            </div>
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5">
              <div className="text-[12px] text-[#43474f]">Disetujui &amp; Terpublikasi</div>
              <div className="font-heading font-extrabold text-[28px] text-emerald-700">{counts.approved}</div>
              <div className="text-[11px] text-emerald-700 font-semibold">Tampil di portal publik</div>
            </div>
          </div>

          {/* Submissions Table */}
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading font-bold text-[17px] text-[#0b1c30]">
                  Daftar Pengajuan &amp; Dokumen KAK
                </h2>
                <p className="text-[12px] text-[#747780]">
                  Pilih salah satu baris pengajuan untuk memeriksa berkas KAK/Proposal dan menetapkan keputusan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#747780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama kegiatan / Ormawa..."
                    className="pl-9 pr-3 py-2 rounded-xl border border-[#c4c6d1] text-[13px]"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[#c4c6d1] text-[13px]"
                >
                  <option>Semua Status</option>
                  <option value="submitted">Menunggu Review</option>
                  <option value="approved">Disetujui</option>
                  <option value="revision">Perlu Revisi</option>
                  <option value="rejected">Ditolak</option>
                </select>
                <button
                  type="button"
                  onClick={() => void loadOrgSubmissions(orgScopeId)}
                  className="px-3 py-2 rounded-xl bg-[#163b70] text-white text-[13px] font-semibold hover:bg-[#002552]"
                >
                  Muat ulang
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                  <tr>
                    <th className="px-5 py-3.5">No.</th>
                    <th className="px-5 py-3.5">Nama Kegiatan</th>
                    <th className="px-5 py-3.5">Organisasi</th>
                    <th className="px-5 py-3.5">Tanggal Pelaksanaan</th>
                    <th className="px-5 py-3.5">Status Review</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubmissions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-600">
                        {apiConnected
                          ? 'Belum ada kegiatan untuk organisasi ini. Periksa pilihan organisasi dan status pengajuan.'
                          : 'API belum tersambung. Daftar yang tampil adalah data contoh.'}
                      </td>
                    </tr>
                  )}
                  {filteredSubmissions.map((item, idx) => {
                    const st = statusBadge(item.status);
                    const isSelected = item.id === selectedSubmission.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#eff4ff]/80' : 'hover:bg-[#f8f9ff]'
                        }`}
                      >
                        <td className="px-5 py-4 text-[#747780]">{idx + 1}</td>
                        <td className="px-5 py-4 font-bold text-[#0b1c30]">
                          <div className="flex items-center gap-2">
                            <span>{item.title}</span>
                            {isSelected && (
                              <span className="px-2 py-0.5 rounded bg-[#163b70] text-white text-[10px] font-bold">
                                Dipilih
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 font-semibold text-[#43474f]">{item.organizationName}</td>
                        <td className="px-5 py-4 text-[#43474f]">{formatWibDateShort(item.startAt)}</td>
                        <td className="px-5 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer ${
                              isSelected
                                ? 'bg-[#163b70] text-white'
                                : 'border border-[#c4c6d1] bg-white text-[#002552]'
                            }`}
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {apiConnected && submissions.length === 0 ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-sm text-blue-950">
              Tidak ada kegiatan untuk {orgScopeId ? 'organisasi yang dipilih' : 'organisasi aktif'}. Periksa pilihan organisasi di bagian atas, lalu tekan <strong>Muat ulang</strong>.
            </div>
          ) : (
          <>
          {/* 2-Column Info Pengajuan + Pratinjau Berkas KAK */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#005faf]">
                    Detail Pengajuan Terpilih
                  </div>
                  <h3 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                    Informasi Pengajuan
                  </h3>
                </div>
                <span className={`px-3 py-1 rounded-full text-[11.5px] font-semibold ${statusBadge(selectedSubmission.status).cls}`}>
                  {statusBadge(selectedSubmission.status).label}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px] pt-2">
                <div>
                  <div className="text-[11px] text-[#747780]">Nama Kegiatan</div>
                  <div className="font-bold text-[#0b1c30]">{selectedSubmission.title}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#747780]">Nama Organisasi</div>
                  <div className="font-bold text-[#005faf]">{selectedSubmission.organizationName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#747780]">Tanggal &amp; Waktu Pelaksanaan (WIB)</div>
                  <div className="font-semibold text-[#0b1c30]">
                    {formatWibDateShort(selectedSubmission.startAt)} •{' '}
                    {formatWibTimeRange(selectedSubmission.startAt, selectedSubmission.endAt)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#747780]">Lokasi Kegiatan</div>
                  <div className="font-semibold text-[#0b1c30]">{selectedSubmission.location}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#747780]">Kuota Peserta</div>
                  <div className="font-semibold text-[#0b1c30]">{selectedSubmission.quota} Peserta</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#747780]">Pengaju</div>
                  <div className="font-semibold text-[#0b1c30]">{selectedSubmission.submitter}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2 text-[13px]">
                <div>
                  <div className="text-[11px] text-[#747780]">Deskripsi Kegiatan</div>
                  <p className="text-[#43474f] leading-relaxed mt-0.5">{selectedSubmission.description}</p>
                </div>
                <div>
                  <div className="text-[11px] text-[#747780]">Sasaran &amp; Persyaratan Peserta</div>
                  <p className="text-[#43474f] mt-0.5">{selectedSubmission.requirements}</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#005faf]">
                    Pratinjau Berkas PDF
                  </div>
                  <h3 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                    Dokumen KAK &amp; Proposal
                  </h3>
                </div>
                {apiConnected && selectedSubmission.kakDocId && (
                  <div className="flex items-center gap-2">
                    <a
                      href={orgEventsApi.getDocumentUrl(
                        selectedSubmission.organizationId,
                        selectedSubmission.id,
                        selectedSubmission.kakDocId,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl border border-[#c4c6d1] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#eff4ff]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Buka KAK
                    </a>
                    <a
                      href={orgEventsApi.getDocumentUrl(
                        selectedSubmission.organizationId,
                        selectedSubmission.id,
                        selectedSubmission.kakDocId,
                      )}
                      download
                      className="px-3.5 py-1.5 rounded-xl bg-[#163b70] text-white text-[12px] font-semibold inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" /> Unduh PDF
                    </a>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center font-bold text-[11px] shrink-0">
                    PDF
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-[13px] text-[#0b1c30] truncate">
                      {selectedSubmission.kakFileName}
                    </div>
                    <div className="text-[11px] text-[#747780]">
                      Proposal pendamping: {selectedSubmission.proposalFileName}
                    </div>
                  </div>
                </div>
              </div>

              {/* Visual Document Sheet Preview */}
              <div className="rounded-xl bg-[#eff4ff] p-4 border border-[#c4c6d1]/50">
                <div className="bg-white rounded-lg p-6 shadow-xs space-y-3 text-center">
                  <div className="text-[10px] font-bold tracking-widest text-[#005faf] uppercase">
                    Kerangka Acuan Kegiatan (KAK) — UISI
                  </div>
                  <h4 className="font-heading font-extrabold text-[17px] text-[#002552] uppercase">
                    {selectedSubmission.title}
                  </h4>
                  <p className="text-[12px] italic text-[#747780]">
                    Disusun oleh {selectedSubmission.organizationName}
                  </p>
                  <div className="text-left text-[12px] text-[#43474f] space-y-1.5 pt-3 border-t border-slate-100">
                    <p>
                      <strong>1. Latar Belakang &amp; Tujuan:</strong> {selectedSubmission.description}
                    </p>
                    <p>
                      <strong>2. Waktu &amp; Tempat:</strong> {formatWibDateShort(selectedSubmission.startAt)} |{' '}
                      {selectedSubmission.location}
                    </p>
                    <p>
                      <strong>3. Target Kuota:</strong> {selectedSubmission.quota} Peserta
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 9-Point KAK Checklist & Review Decision Panel */}
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                  Checklist Pemeriksaan KAK &amp; Keputusan Persetujuan
                </h3>
                <p className="text-[12.5px] text-[#747780]">
                  Periksa kesesuaian 9 komponen wajib Kerangka Acuan Kegiatan sebelum menyimpan keputusan ke sistem.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[12px] font-bold">
                {Object.keys(checklist).length} / 9 Poin Diperiksa
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-2.5">
                {KAK_CHECKLIST_ITEMS.map((label, idx) => (
                  <div
                    key={label}
                    className="p-3.5 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <span className="text-[13px] font-semibold text-[#0b1c30]">{label}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(
                        [
                          { key: 'sesuai', text: 'Sesuai', activeCls: 'bg-emerald-600 text-white' },
                          { key: 'tidak', text: 'Tidak Sesuai', activeCls: 'bg-red-600 text-white' },
                          { key: 'revisi', text: 'Perlu Diperbaiki', activeCls: 'bg-amber-500 text-white' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setChecklist((prev) => ({ ...prev, [idx]: opt.key }))}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                            checklist[idx] === opt.key
                              ? opt.activeCls
                              : 'bg-white border border-[#c4c6d1] text-[#43474f]'
                          }`}
                        >
                          {opt.text}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div>
                    <label className="block text-[13px] font-bold text-[#0b1c30] mb-1.5">
                      Catatan Hasil Pemeriksaan / Alasan Keputusan
                    </label>
                    <textarea
                      rows={5}
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Tuliskan catatan review KAK atau arahan revisi untuk Admin Ormawa (wajib diisi untuk Revisi/Penolakan)..."
                      className="w-full p-3.5 rounded-xl border border-[#c4c6d1] text-[13px] focus:outline-none focus:border-[#005faf]"
                    />
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#eff4ff] text-[12px] text-[#002552] space-y-1">
                    <div className="font-bold">Efek Keputusan Sistem (`POST /review`):</div>
                    <p>
                      • <strong>Setujui:</strong> Mengubah status ke <code>approved</code>, mengisi{' '}
                      <code>published_at</code>, mencatat <code>activity_logs</code>, dan mengirim notifikasi ke Admin Ormawa.
                    </p>
                    <p>
                      • <strong>Minta Perbaikan / Tolak:</strong> Mengirim catatan wajib ke Admin Ormawa agar dokumen diperbaiki.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={submittingDecision}
                    onClick={() => handleReviewDecision('rejected')}
                    className="px-4 py-2.5 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 text-[13px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Tolak Pengajuan
                  </button>
                  <button
                    type="button"
                    disabled={submittingDecision}
                    onClick={() => handleReviewDecision('revision')}
                    className="px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[13px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Minta Perbaikan
                  </button>
                  <button
                    type="button"
                    disabled={submittingDecision}
                    onClick={() => handleReviewDecision('approved')}
                    className="px-5 py-2.5 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Setujui &amp; Publikasikan
                  </button>
                </div>
              </div>
            </div>
          </div>
          </>
          )}
        </>
      )}

      {/* 5. KALENDER SELURUH ORMAWA */}
      {pathname.includes('/kalender') && (
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                Kalender Terpadu Seluruh Ormawa
              </h2>
              <p className="text-[12.5px] text-[#747780]">
                Memuat seluruh jadwal draft, menunggu review, dan kegiatan terpublikasi lintas organisasi.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[12px] font-bold">
              {(calendarItems.length || submissions.length)} Agenda Terjadwal
            </span>
          </div>

          <div className="space-y-3">
            {(calendarItems.length > 0
              ? calendarItems.map((c) => ({
                  id: c.id,
                  title: c.title,
                  org: c.organization,
                  location: c.location,
                  startAt: c.startAt,
                  endAt: c.endAt,
                  status: c.status,
                }))
              : submissions.map((s) => ({
                  id: s.id,
                  title: s.title,
                  org: s.organizationName,
                  location: s.location,
                  startAt: s.startAt,
                  endAt: s.endAt,
                  status: s.status,
                }))
            ).map((ev) => {
              const st = statusBadge(ev.status);
              return (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[11.5px] font-bold text-[#005faf]">{ev.org}</div>
                    <h4 className="font-heading font-bold text-[15px] text-[#0b1c30]">{ev.title}</h4>
                    <div className="text-[12px] text-[#43474f] mt-0.5">
                      {formatWibDateShort(ev.startAt)} • {formatWibTimeRange(ev.startAt, ev.endAt)} •{' '}
                      {ev.location}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[11.5px] font-semibold self-start sm:self-center ${st.cls}`}>
                    {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. DETEKSI BENTURAN JADWAL */}
      {pathname.includes('/benturan') && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-4">
            <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
              Deteksi Benturan Jadwal &amp; Lokasi (FR-08)
            </h2>
            <p className="text-[13px] text-[#43474f]">
              Sistem otomatis memeriksa irisan waktu sesi kegiatan pada ruangan/lokasi yang sama maupun organisasi yang sama (HTTP 409 Conflict Guard).
            </p>

            {detectedConflicts.length === 0 ? (
              <div className="p-8 rounded-xl bg-emerald-50/70 border border-emerald-200 text-center space-y-1">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                <div className="font-heading font-bold text-[15px] text-emerald-950">
                  Tidak Ditemukan Benturan Jadwal Aktif
                </div>
                <p className="text-[12.5px] text-emerald-800">
                  Seluruh sesi kegiatan pada antrean saat ini memiliki slot ruangan dan waktu yang aman.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {detectedConflicts.map((pair, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-red-50/70 border border-red-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full bg-red-600 text-white text-[11px] font-bold">
                        {pair.reason}
                      </span>
                      <span className="text-[12px] font-semibold text-red-800">{pair.a.location}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[pair.a, pair.b].map((ev) => (
                        <div key={ev.id} className="bg-white rounded-xl p-4 border border-red-100 space-y-1">
                          <div className="text-[11px] font-bold text-[#005faf]">{ev.organizationName}</div>
                          <div className="font-heading font-bold text-[14.5px] text-[#0b1c30]">{ev.title}</div>
                          <div className="text-[12px] text-[#43474f]">
                            {formatWibDateShort(ev.startAt)} • {formatWibTimeRange(ev.startAt, ev.endAt)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. RIWAYAT VALIDASI */}
      {pathname.includes('/validasi') && (
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
              Riwayat Pemeriksaan &amp; Validasi Kemahasiswaan
            </h2>
            <p className="text-[12.5px] text-[#747780]">
              Daftar keputusan persetujuan, permintaan perbaikan, dan penolakan proposal kegiatan.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                <tr>
                  <th className="px-6 py-3.5">Kegiatan</th>
                  <th className="px-6 py-3.5">Organisasi</th>
                  <th className="px-6 py-3.5">Keputusan</th>
                  <th className="px-6 py-3.5">Catatan Validator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((s) => {
                  const st = statusBadge(s.status);
                  return (
                    <tr key={s.id}>
                      <td className="px-6 py-4 font-bold text-[#0b1c30]">{s.title}</td>
                      <td className="px-6 py-4">{s.organizationName}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[#43474f]">{s.notes ?? 'Menunggu pemeriksaan PIC'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. NOTIFIKASI KEMAHASISWAAN */}
      {pathname.includes('/notifikasi') && (
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                Kotak Masuk Notifikasi Validator ({unreadCount} Belum Dibaca)
              </h2>
              <p className="text-[12.5px] text-[#747780]">
                Pemberitahuan otomatis setiap kali Admin Ormawa mengajukan kegiatan baru.
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllNotificationsRead}
                className="px-4 py-2 rounded-xl bg-[#163b70] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" /> Tandai Semua Dibaca
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  !n.readAt ? 'bg-[#eff4ff]/70 border-[#005faf]/40' : 'bg-[#f8f9ff] border-[#c4c6d1]/40'
                }`}
              >
                <div>
                  <div className="text-[11.5px] text-[#747780]">
                    {formatRelativeTime(n.createdAt)} • {formatWibDateTime(n.createdAt)}
                  </div>
                  <div className="font-heading font-bold text-[14.5px] text-[#0b1c30]">{n.title}</div>
                  <p className="text-[13px] text-[#43474f]">{n.message}</p>
                </div>
                {!n.readAt && (
                  <button
                    type="button"
                    onClick={() => onMarkNotificationRead(n.id)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#c4c6d1] text-[12px] font-semibold inline-flex items-center gap-1 self-start sm:self-center cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 text-[#005faf]" /> Tandai Dibaca
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. PROFIL SAYA */}
      {pathname.includes('/profil') && (
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 max-w-xl space-y-3">
          <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">Profil Validator Kemahasiswaan</h2>
          <div className="text-[13.5px] space-y-2">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-[#747780]">Nama</span>
              <span className="font-bold">{user?.name ?? 'Tim Kemahasiswaan UISI'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-[#747780]">Email</span>
              <span>{user?.email ?? 'kemahasiswaan@uisi.ac.id'}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#747780]">Peran Sistem</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#e5eeff] text-[#005faf] font-bold text-[12px]">
                pic_ormawa
              </span>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
