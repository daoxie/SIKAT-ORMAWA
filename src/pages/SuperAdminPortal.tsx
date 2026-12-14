import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  GraduationCap,
  History,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import PortalLayout, { type SidebarNavItem } from '../components/PortalLayout';
import type { AuthUser } from '../components/AuthModal';
import type { AppNotification } from '../data/notifications';
import {
  type AdminUserRow,
  ApiError,
  type Organization,
  type StudentRecord,
  type StudyProgram,
  adminApi,
} from '../api/client';

interface SuperAdminPortalProps {
  user: AuthUser | null;
  onLogout: () => void;
  notifications: AppNotification[];
  unreadCount: number;
  notificationSource: 'api' | 'preview';
  onMarkNotificationRead: (id: number) => void;
  onMarkAllNotificationsRead: () => void;
}

interface AuditEntry {
  id: number;
  actor: string;
  activity: string;
  category: string;
  reason: string;
  timestamp: string;
  status: 'Berhasil' | 'Nonaktif';
}

const SAMPLE_ORGS: Organization[] = [
  { id: 1, name: 'Badan Eksekutif Mahasiswa UISI', abbreviation: 'BEM UISI', type: 'BEM', description: 'Lembaga eksekutif mahasiswa tingkat universitas', isActive: true },
  { id: 2, name: 'Senat Mahasiswa UISI', abbreviation: 'SEMA UISI', type: 'SEMA', description: 'Lembaga legislatif mahasiswa tingkat universitas', isActive: true },
  { id: 3, name: 'Himpunan Mahasiswa Informatika', abbreviation: 'HIMAFORKA', type: 'HIMPUNAN', description: 'Himpunan mahasiswa program studi Informatika', isActive: true },
  { id: 4, name: 'UKM Desain Grafis & Multimedia', abbreviation: 'UKM DIGMA', type: 'UKM', description: 'Unit kegiatan mahasiswa bidang desain & kreatif', isActive: true },
  { id: 5, name: 'UKM Olahraga UISI', abbreviation: 'UKM OLAHRAGA', type: 'UKM', description: 'Unit kegiatan mahasiswa bidang olahraga & futsal', isActive: true },
];

const SAMPLE_USERS: AdminUserRow[] = [
  { id: 1, name: 'Ahmad Rizal, S.Kom.', email: 'ahmad.rizal@uisi.ac.id', isActive: true, assignmentId: 1, role: 'super_admin', organizationId: null },
  { id: 2, name: 'Dina Wahyuni, M.Psi.', email: 'dina.wahyuni@uisi.ac.id', isActive: true, assignmentId: 2, role: 'pic_ormawa', organizationId: 1 },
  { id: 3, name: 'Muhammad Fajar', email: 'fajar.himaforka@student.uisi.ac.id', isActive: true, assignmentId: 3, role: 'admin_ormawa', organizationId: 3 },
  { id: 4, name: 'Nadia Putri Lestari', email: 'nadia.digma@student.uisi.ac.id', isActive: true, assignmentId: 4, role: 'admin_ormawa', organizationId: 4 },
  { id: 5, name: 'Raka Aditya Pratama', email: 'raka.bem@student.uisi.ac.id', isActive: true, assignmentId: 5, role: 'admin_ormawa', organizationId: 1 },
  { id: 6, name: 'Budi Santoso', email: 'budi.santoso20@student.uisi.ac.id', isActive: false, assignmentId: 6, role: 'mahasiswa', organizationId: null },
];

const SAMPLE_PROGRAMS: StudyProgram[] = [
  { id: 1, name: 'Informatika' },
  { id: 2, name: 'Sistem Informasi' },
  { id: 3, name: 'Manajemen' },
  { id: 4, name: 'Teknik Kimia' },
];

const SAMPLE_STUDENTS: StudentRecord[] = [
  { id: 1, email: 'rizky.if23@student.uisi.ac.id', studyProgramId: 1, studyProgram: 'Informatika', enrollmentYear: 2023, userId: 3 },
  { id: 2, email: 'aisyah.si24@student.uisi.ac.id', studyProgramId: 2, studyProgram: 'Sistem Informasi', enrollmentYear: 2024, userId: null },
  { id: 3, email: 'dimas.mnj23@student.uisi.ac.id', studyProgramId: 3, studyProgram: 'Manajemen', enrollmentYear: 2023, userId: null },
];

const INITIAL_AUDIT: AuditEntry[] = [
  { id: 1, actor: 'Super Admin', activity: 'Admin baru ditambahkan untuk HIMAFORKA', category: 'Manajemen Pengguna', reason: 'SK Kepengurusan HIMAFORKA 2025', timestamp: '22 Apr 2025, 09:45 WIB', status: 'Berhasil' },
  { id: 2, actor: 'Kemahasiswaan', activity: 'Data organisasi UKM DIGMA diperbarui', category: 'Manajemen Ormawa', reason: 'Pembaruan struktur pengurus baru', timestamp: '22 Apr 2025, 08:30 WIB', status: 'Berhasil' },
  { id: 3, actor: 'Super Admin', activity: 'Hak akses pengguna diubah menjadi Admin Ormawa', category: 'Hak Akses & Role', reason: 'Penunjukan resmi ketua panitia', timestamp: '21 Apr 2025, 16:15 WIB', status: 'Berhasil' },
  { id: 4, actor: 'Super Admin', activity: 'Akun pengguna dinonaktifkan (alumni)', category: 'Keamanan Akun', reason: 'Mahasiswa telah lulus yudisium', timestamp: '21 Apr 2025, 14:10 WIB', status: 'Nonaktif' },
];

function formatRoleBadge(role: string | null) {
  if (role === 'super_admin') return { label: 'Super Admin', cls: 'bg-[#e5eeff] text-[#002552]' };
  if (role === 'pic_ormawa') return { label: 'Kemahasiswaan', cls: 'bg-[#d7e3ff] text-[#005faf]' };
  if (role === 'admin_ormawa') return { label: 'Admin Ormawa', cls: 'bg-[#eff4ff] text-[#005faf]' };
  return { label: 'Mahasiswa', cls: 'bg-slate-100 text-[#43474f]' };
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function SuperAdminPortal({
  user,
  onLogout,
  notifications,
  unreadCount,
  notificationSource,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
}: SuperAdminPortalProps) {
  const { pathname } = useLocation();

  const [organizations, setOrganizations] = useState<Organization[]>(SAMPLE_ORGS);
  const [users, setUsers] = useState<AdminUserRow[]>(SAMPLE_USERS);
  const [programs, setPrograms] = useState<StudyProgram[]>(SAMPLE_PROGRAMS);
  const [students, setStudents] = useState<StudentRecord[]>(SAMPLE_STUDENTS);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>(INITIAL_AUDIT);
  const [apiConnected, setApiConnected] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Filters
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('Semua Role');
  const [orgFilter, setOrgFilter] = useState('Semua Organisasi');
  const [statusFilter, setStatusFilter] = useState('Semua Status');
  const [userSubTab, setUserSubTab] = useState<'users' | 'students'>('users');
  const [auditSearch, setAuditSearch] = useState('');
  const [settingsTab, setSettingsTab] = useState<'umum' | 'kategori' | 'keamanan'>('umum');

  // Modals
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'admin_ormawa' as 'admin_ormawa' | 'pic_ormawa',
    organizationId: 1,
    reason: '',
  });

  const [showAddOrgModal, setShowAddOrgModal] = useState(false);
  const [newOrgForm, setNewOrgForm] = useState({
    name: '',
    abbreviation: '',
    type: 'UKM' as Organization['type'],
    description: '',
  });

  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({
    email: '',
    studyProgramId: 1,
    enrollmentYear: 2024,
  });
  const [newProgramName, setNewProgramName] = useState('');

  const [showAssignRoleModal, setShowAssignRoleModal] = useState(false);
  const [assignRoleForm, setAssignRoleForm] = useState({
    userId: 1,
    role: 'admin_ormawa' as 'admin_ormawa' | 'pic_ormawa',
    organizationId: 1,
    reason: '',
  });

  const loadBackendData = useCallback(async () => {
    try {
      const [orgRes, usrRes, progRes, stdRes] = await Promise.all([
        adminApi.listOrganizations(),
        adminApi.listUsers(),
        adminApi.listStudyPrograms(),
        adminApi.listStudents(1),
      ]);
      setOrganizations(orgRes.organizations);
      setUsers(usrRes.users);
      setPrograms(progRes.studyPrograms);
      setStudents(stdRes.students);
      setApiConnected(true);
    } catch {
      setApiConnected(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      adminApi.listOrganizations(),
      adminApi.listUsers(),
      adminApi.listStudyPrograms(),
      adminApi.listStudents(1),
    ])
      .then(([orgRes, usrRes, progRes, stdRes]) => {
        if (!active) return;
        setOrganizations(orgRes.organizations);
        setUsers(usrRes.users);
        setPrograms(progRes.studyPrograms);
        setStudents(stdRes.students);
        setApiConnected(true);
      })
      .catch(() => {
        if (active) setApiConnected(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const navItems: SidebarNavItem[] = [
    { to: '/super-admin', label: 'Dashboard', icon: <LayoutDashboard className="w-4.5 h-4.5" />, end: true },
    { to: '/super-admin/pengguna', label: 'Manajemen Pengguna', icon: <Users className="w-4.5 h-4.5" /> },
    { to: '/super-admin/ormawa', label: 'Manajemen Ormawa', icon: <Building2 className="w-4.5 h-4.5" /> },
    { to: '/super-admin/hak-akses', label: 'Hak Akses & Role', icon: <Shield className="w-4.5 h-4.5" /> },
    { to: '/super-admin/audit-log', label: 'Audit Log', icon: <History className="w-4.5 h-4.5" /> },
    { to: '/super-admin/pengaturan', label: 'Pengaturan Sistem', icon: <Settings className="w-4.5 h-4.5" /> },
    { to: '/super-admin/profil', label: 'Profil Saya', icon: <User className="w-4.5 h-4.5" /> },
  ];

  const orgNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const org of organizations) {
      map.set(org.id, org.abbreviation || org.name);
    }
    return map;
  }, [organizations]);

  // Deduplicate users for summary counts
  const uniqueUsers = useMemo(() => {
    const map = new Map<number, AdminUserRow>();
    for (const u of users) {
      if (!map.has(u.id)) map.set(u.id, u);
    }
    return Array.from(map.values());
  }, [users]);

  const activeUsersCount = uniqueUsers.filter((u) => u.isActive).length;
  const inactiveUsersCount = uniqueUsers.length - activeUsersCount;
  const adminOrmawaCount = users.filter((u) => u.role === 'admin_ormawa').length;

  const appendAudit = (activity: string, category: string, reason: string, status: 'Berhasil' | 'Nonaktif' = 'Berhasil') => {
    setAuditLogs((prev) => [
      {
        id: Date.now(),
        actor: user?.name ?? 'Super Admin',
        activity,
        category,
        reason,
        timestamp: 'Baru saja (WIB)',
        status,
      },
      ...prev,
    ]);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (apiConnected) {
        await adminApi.createUser(newUserForm);
        await loadBackendData();
      } else {
        const nextId = Math.max(0, ...users.map((u) => u.id)) + 1;
        setUsers((prev) => [
          {
            id: nextId,
            name: newUserForm.name,
            email: newUserForm.email,
            isActive: true,
            assignmentId: nextId + 100,
            role: newUserForm.role,
            organizationId: newUserForm.organizationId,
          },
          ...prev,
        ]);
      }
      appendAudit(`Akun ${newUserForm.name} (${newUserForm.role}) ditambahkan`, 'Manajemen Pengguna', newUserForm.reason);
      setShowAddUserModal(false);
      setNewUserForm({ name: '', email: '', password: '', role: 'admin_ormawa', organizationId: organizations[0]?.id ?? 1, reason: '' });
      setFeedback({ type: 'ok', text: 'Akun pengguna dan penetapan peran berhasil disimpan.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal membuat akun.' });
    }
  };

  const handleToggleUserStatus = async (row: AdminUserRow) => {
    const reason = window.prompt(
      `Masukkan alasan ${row.isActive ? 'penonaktifan' : 'pengaktifan'} akun ${row.name}:`,
      row.isActive ? 'Penonaktifan berkala oleh Super Admin' : 'Pengaktifan kembali akun pengguna',
    );
    if (!reason?.trim()) return;
    setFeedback(null);
    try {
      const nextStatus = !row.isActive;
      if (apiConnected) {
        await adminApi.setUserStatus(row.id, nextStatus, reason.trim());
        await loadBackendData();
      } else {
        setUsers((prev) => prev.map((u) => (u.id === row.id ? { ...u, isActive: nextStatus } : u)));
      }
      appendAudit(
        `Status akun ${row.name} diubah menjadi ${nextStatus ? 'Aktif' : 'Nonaktif'}`,
        'Keamanan Akun',
        reason.trim(),
        nextStatus ? 'Berhasil' : 'Nonaktif',
      );
      setFeedback({ type: 'ok', text: `Status akun ${row.name} berhasil diperbarui.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal mengubah status akun.' });
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (apiConnected) {
        await adminApi.createOrganization({
          name: newOrgForm.name,
          type: newOrgForm.type,
          abbreviation: newOrgForm.abbreviation || null,
          description: newOrgForm.description || null,
        });
        await loadBackendData();
      } else {
        const nextId = Math.max(0, ...organizations.map((o) => o.id)) + 1;
        setOrganizations((prev) => [
          ...prev,
          {
            id: nextId,
            name: newOrgForm.name,
            abbreviation: newOrgForm.abbreviation || null,
            type: newOrgForm.type,
            description: newOrgForm.description || null,
            isActive: true,
          },
        ]);
      }
      appendAudit(`Organisasi ${newOrgForm.name} ditambahkan`, 'Manajemen Ormawa', 'Pendaftaran Ormawa resmi UISI');
      setShowAddOrgModal(false);
      setNewOrgForm({ name: '', abbreviation: '', type: 'UKM', description: '' });
      setFeedback({ type: 'ok', text: 'Data organisasi mahasiswa berhasil ditambahkan.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal menambah organisasi.' });
    }
  };

  const handleToggleOrgStatus = async (org: Organization) => {
    const reason = window.prompt(
      `Masukkan alasan perubahan status organisasi ${org.name}:`,
      org.isActive ? 'Pembekuan sementara masa kepengurusan' : 'Pengaktifan periode kepengurusan baru',
    );
    if (!reason?.trim()) return;
    setFeedback(null);
    try {
      const nextStatus = !org.isActive;
      if (apiConnected) {
        await adminApi.setOrganizationStatus(org.id, nextStatus, reason.trim());
        await loadBackendData();
      } else {
        setOrganizations((prev) => prev.map((o) => (o.id === org.id ? { ...o, isActive: nextStatus } : o)));
      }
      appendAudit(`Status organisasi ${org.name} -> ${nextStatus ? 'Aktif' : 'Nonaktif'}`, 'Manajemen Ormawa', reason.trim(), nextStatus ? 'Berhasil' : 'Nonaktif');
      setFeedback({ type: 'ok', text: `Status organisasi ${org.name} diperbarui.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal mengubah status organisasi.' });
    }
  };

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (apiConnected) {
        await adminApi.assignRole(assignRoleForm.userId, {
          role: assignRoleForm.role,
          organizationId: assignRoleForm.organizationId,
          reason: assignRoleForm.reason,
        });
        await loadBackendData();
      } else {
        const targetUser = uniqueUsers.find((u) => u.id === Number(assignRoleForm.userId));
        if (targetUser) {
          setUsers((prev) => [
            ...prev,
            {
              ...targetUser,
              assignmentId: Date.now(),
              role: assignRoleForm.role,
              organizationId: assignRoleForm.organizationId,
            },
          ]);
        }
      }
      appendAudit(`Penetapan role ${assignRoleForm.role} berhasil`, 'Hak Akses & Role', assignRoleForm.reason);
      setShowAssignRoleModal(false);
      setFeedback({ type: 'ok', text: 'Penetapan hak akses peran berhasil disimpan.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal menetapkan peran.' });
    }
  };

  const handleRevokeRole = async (row: AdminUserRow) => {
    if (!row.assignmentId) return;
    const reason = window.prompt(`Masukkan alasan pencabutan peran ${row.role} dari ${row.name}:`, 'Pergantian pengurus periode baru');
    if (!reason?.trim()) return;
    setFeedback(null);
    try {
      if (apiConnected) {
        await adminApi.revokeRole(row.assignmentId, reason.trim());
        await loadBackendData();
      } else {
        setUsers((prev) => prev.filter((u) => u.assignmentId !== row.assignmentId));
      }
      appendAudit(`Pencabutan peran ${row.role} dari ${row.name}`, 'Hak Akses & Role', reason.trim(), 'Nonaktif');
      setFeedback({ type: 'ok', text: 'Peran organisasi berhasil dicabut.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal mencabut peran.' });
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (apiConnected) {
        await adminApi.createStudent(newStudentForm);
        await loadBackendData();
      } else {
        const prog = programs.find((p) => p.id === Number(newStudentForm.studyProgramId));
        setStudents((prev) => [
          ...prev,
          {
            id: Date.now(),
            email: newStudentForm.email,
            studyProgramId: Number(newStudentForm.studyProgramId),
            studyProgram: prog?.name ?? 'Informatika',
            enrollmentYear: Number(newStudentForm.enrollmentYear),
            userId: null,
          },
        ]);
      }
      setShowAddStudentModal(false);
      setNewStudentForm({ email: '', studyProgramId: programs[0]?.id ?? 1, enrollmentYear: 2024 });
      setFeedback({ type: 'ok', text: 'Data induk mahasiswa berhasil ditambahkan.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal menambah mahasiswa.' });
    }
  };

  const handleActivateStudent = async (student: StudentRecord) => {
    const name = window.prompt(`Nama lengkap mahasiswa (${student.email}):`, student.email.split('@')[0]);
    if (!name?.trim()) return;
    const password = window.prompt('Kata sandi awal akun (minimal 12 karakter):', 'MahasiswaUisi2026!');
    if (!password || password.length < 12) {
      setFeedback({ type: 'err', text: 'Kata sandi wajib minimal 12 karakter.' });
      return;
    }
    setFeedback(null);
    try {
      if (apiConnected) {
        await adminApi.activateStudentAccount(student.id, {
          name: name.trim(),
          password,
          reason: 'Aktivasi akun mahasiswa terdaftar oleh Super Admin',
        });
        await loadBackendData();
      } else {
        setStudents((prev) => prev.map((s) => (s.id === student.id ? { ...s, userId: Date.now() } : s)));
      }
      appendAudit(`Aktivasi akun mahasiswa ${student.email}`, 'Manajemen Pengguna', 'Aktivasi akun mahasiswa');
      setFeedback({ type: 'ok', text: `Akun mahasiswa ${student.email} berhasil diaktifkan.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal mengaktifkan akun mahasiswa.' });
    }
  };

  const handleAddStudyProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProgramName.trim()) return;
    try {
      if (apiConnected) {
        await adminApi.createStudyProgram(newProgramName.trim());
        await loadBackendData();
      } else {
        setPrograms((prev) => [...prev, { id: Date.now(), name: newProgramName.trim() }]);
      }
      setNewProgramName('');
      setFeedback({ type: 'ok', text: 'Program studi baru berhasil ditambahkan.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof ApiError ? err.message : 'Gagal menambah program studi.' });
    }
  };

  // Determine current sub-page metadata
  let pageTitle = 'Dashboard Super Admin';
  let breadcrumb: string | undefined;
  if (pathname.includes('/pengguna')) {
    pageTitle = 'Manajemen Pengguna';
    breadcrumb = 'Manajemen Pengguna';
  } else if (pathname.includes('/ormawa')) {
    pageTitle = 'Manajemen Ormawa';
    breadcrumb = 'Manajemen Ormawa';
  } else if (pathname.includes('/hak-akses')) {
    pageTitle = 'Hak Akses & Role';
    breadcrumb = 'Hak Akses & Role';
  } else if (pathname.includes('/audit-log')) {
    pageTitle = 'Audit Log';
    breadcrumb = 'Audit Log';
  } else if (pathname.includes('/pengaturan')) {
    pageTitle = 'Pengaturan Sistem';
    breadcrumb = 'Pengaturan Sistem';
  } else if (pathname.includes('/profil')) {
    pageTitle = 'Profil Saya';
    breadcrumb = 'Profil Saya';
  }

  const filteredUsers = users.filter((u) => {
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      if (!u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
    }
    if (roleFilter !== 'Semua Role' && u.role !== roleFilter) return false;
    if (orgFilter !== 'Semua Organisasi' && String(u.organizationId) !== orgFilter) return false;
    if (statusFilter === 'Aktif' && !u.isActive) return false;
    if (statusFilter === 'Nonaktif' && u.isActive) return false;
    return true;
  });

  const orgCountsByType = {
    UKM: organizations.filter((o) => o.type === 'UKM').length,
    HIMPUNAN: organizations.filter((o) => o.type === 'HIMPUNAN').length,
    BEM: organizations.filter((o) => o.type === 'BEM').length,
    SEMA: organizations.filter((o) => o.type === 'SEMA').length,
  };

  return (
    <PortalLayout
      roleSubtitle="Super Admin UISI"
      pageTitle={pageTitle}
      pageSubtitle="Selamat Datang, Super Admin • Sistem Manajemen Terpusat SIKAT ORMAWA"
      breadcrumb={breadcrumb}
      navItems={navItems}
      user={user}
      roleLabel="Super Admin"
      onLogout={onLogout}
      notifications={notifications}
      unreadCount={unreadCount}
      notificationSource={notificationSource}
      onMarkNotificationRead={onMarkNotificationRead}
      onMarkAllNotificationsRead={onMarkAllNotificationsRead}
      headerExtra={
        <span
          className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold ${
            apiConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${apiConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          {apiConnected ? 'Terhubung API /api/admin' : 'Mode Pratinjau UI'}
        </span>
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

      {/* 1. DASHBOARD SUPER ADMIN */}
      {pathname === '/super-admin' && (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  ↗ +12% bulan ini
                </span>
              </div>
              <div>
                <div className="text-[12.5px] text-[#43474f] font-medium">Total Pengguna</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">
                  {apiConnected ? uniqueUsers.length : '2.845'}
                </div>
                <div className="text-[11.5px] text-[#747780]">Mahasiswa, Admin &amp; Kemahasiswaan</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11px] font-bold">
                  Aktif 100%
                </span>
              </div>
              <div>
                <div className="text-[12.5px] text-[#43474f] font-medium">Total Organisasi Mahasiswa</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">
                  {apiConnected ? organizations.length : '28'}
                </div>
                <div className="text-[11.5px] text-[#747780]">BEM, SEMA, Himpunan &amp; UKM</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  +{adminOrmawaCount} admin aktif
                </span>
              </div>
              <div>
                <div className="text-[12.5px] text-[#43474f] font-medium">Total Admin Ormawa</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">
                  {apiConnected ? adminOrmawaCount : '56'}
                </div>
                <div className="text-[11.5px] text-[#747780]">Pengurus aktif terverifikasi</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  ↗ +18% semester ini
                </span>
              </div>
              <div>
                <div className="text-[12.5px] text-[#43474f] font-medium">Total Kegiatan Terdaftar</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">142</div>
                <div className="text-[11.5px] text-[#747780]">Kegiatan terpublikasi di sistem</div>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Line Chart */}
            <div className="lg:col-span-8 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                    Grafik Aktivitas Pengguna
                  </h2>
                  <p className="text-[12px] text-[#747780]">
                    Jumlah pengguna aktif bulanan periode 6 bulan terakhir
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#eff4ff] text-[#005faf] text-[12px] font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#005faf]" /> Pengguna Aktif
                </span>
              </div>

              <div className="pt-2">
                <svg viewBox="0 0 640 220" className="w-full h-52">
                  <defs>
                    <linearGradient id="saArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#005faf" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#005faf" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  {[40, 85, 130, 175].map((y, idx) => (
                    <g key={y}>
                      <line x1="55" y1={y} x2="610" y2={y} stroke="#eef2f8" strokeWidth="1" />
                      <text x="10" y={y + 4} fontSize="11" fill="#747780">
                        {['3.000', '2.500', '2.000', '1.500'][idx]}
                      </text>
                    </g>
                  ))}
                  <path
                    d="M 80 155 L 180 135 L 280 118 L 380 86 L 480 65 L 580 42 L 580 185 L 80 185 Z"
                    fill="url(#saArea)"
                  />
                  <path
                    d="M 80 155 L 180 135 L 280 118 L 380 86 L 480 65 L 580 42"
                    fill="none"
                    stroke="#005faf"
                    strokeWidth="3"
                  />
                  {[
                    [80, 155, 'Nov 2024'],
                    [180, 135, 'Des 2024'],
                    [280, 118, 'Jan 2025'],
                    [380, 86, 'Feb 2025'],
                    [480, 65, 'Mar 2025'],
                    [580, 42, 'Apr 2025'],
                  ].map(([cx, cy, label], idx) => (
                    <g key={String(label)}>
                      <circle
                        cx={Number(cx)}
                        cy={Number(cy)}
                        r="5"
                        fill={idx === 5 ? '#002552' : '#ffffff'}
                        stroke="#005faf"
                        strokeWidth="2.5"
                      />
                      <text
                        x={Number(cx)}
                        y="206"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight={idx === 5 ? '700' : '500'}
                        fill={idx === 5 ? '#002552' : '#747780'}
                      >
                        {label}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* Donut Chart */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs flex flex-col justify-between">
              <div>
                <h2 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                  Distribusi Organisasi Mahasiswa
                </h2>
                <p className="text-[12px] text-[#747780]">
                  Total {organizations.length} Ormawa terdaftar aktif
                </p>
              </div>

              <div className="my-4 flex items-center justify-center">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#e5eeff" strokeWidth="4.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#163b70"
                      strokeWidth="4.5"
                      strokeDasharray="55 100"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#005faf"
                      strokeWidth="4.5"
                      strokeDasharray="30 100"
                      strokeDashoffset="-55"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r="14"
                      fill="none"
                      stroke="#62dd9e"
                      strokeWidth="4.5"
                      strokeDasharray="15 100"
                      strokeDashoffset="-85"
                    />
                  </svg>
                  <div className="absolute text-center">
                    <div className="font-heading font-extrabold text-[22px] text-[#0b1c30] leading-none">
                      {organizations.length}
                    </div>
                    <div className="text-[11px] text-[#747780]">Ormawa</div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 text-[12.5px]">
                {[
                  { label: 'UKM', count: orgCountsByType.UKM, color: 'bg-[#163b70]' },
                  { label: 'Himpunan / HMJ', count: orgCountsByType.HIMPUNAN, color: 'bg-[#005faf]' },
                  { label: 'BEM', count: orgCountsByType.BEM, color: 'bg-[#5da2fd]' },
                  { label: 'SEMA', count: orgCountsByType.SEMA, color: 'bg-[#62dd9e]' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-[#43474f]">
                      <span className={`w-2.5 h-2.5 rounded-full ${row.color}`} />
                      {row.label}
                    </span>
                    <span className="font-bold text-[#0b1c30]">{row.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Aktivitas Sistem Terbaru */}
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100">
              <div>
                <h2 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                  Aktivitas Sistem Terbaru
                </h2>
                <p className="text-[12px] text-[#747780]">
                  Rekam jejak perubahan akun, hak akses, dan konfigurasi Ormawa
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#747780] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={auditSearch}
                    onChange={(e) => setAuditSearch(e.target.value)}
                    placeholder="Cari aktivitas..."
                    className="pl-9 pr-3 py-2 rounded-xl border border-[#c4c6d1]/70 text-[13px] focus:outline-none focus:border-[#005faf]"
                  />
                </div>
                <Link
                  to="/super-admin/audit-log"
                  className="px-4 py-2 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold inline-flex items-center gap-1.5"
                >
                  <span>Lihat Semua Aktivitas</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Pengguna</th>
                    <th className="px-6 py-3.5">Aktivitas</th>
                    <th className="px-6 py-3.5">Kategori</th>
                    <th className="px-6 py-3.5">Tanggal dan Waktu</th>
                    <th className="px-6 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs
                    .filter((a) =>
                      auditSearch
                        ? a.activity.toLowerCase().includes(auditSearch.toLowerCase()) ||
                          a.actor.toLowerCase().includes(auditSearch.toLowerCase())
                        : true,
                    )
                    .slice(0, 4)
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-[#f8f9ff]/60">
                        <td className="px-6 py-4 font-bold text-[#0b1c30]">{item.actor}</td>
                        <td className="px-6 py-4 text-[#43474f]">{item.activity}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11.5px] font-semibold">
                            {item.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-[#747780]">{item.timestamp}</td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${
                              item.status === 'Berhasil'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.status === 'Berhasil' ? 'bg-emerald-500' : 'bg-red-500'
                              }`}
                            />
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom 3 Management Summary Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-[15.5px] text-[#0b1c30]">
                    Daftar Pengguna Terbaru
                  </h3>
                  <UserPlus className="w-4.5 h-4.5 text-[#747780]" />
                </div>
                <div className="space-y-3">
                  {uniqueUsers.slice(0, 3).map((u) => {
                    const badge = formatRoleBadge(u.role);
                    return (
                      <div key={u.id} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-[13.5px] text-[#0b1c30] truncate">{u.name}</div>
                          <div className="text-[11.5px] text-[#747780] truncate">{u.email}</div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <Link
                to="/super-admin/pengguna"
                className="w-full py-2.5 rounded-xl border border-[#c4c6d1] hover:bg-[#eff4ff] text-center text-[13px] font-semibold text-[#002552]"
              >
                Kelola Pengguna
              </Link>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-[15.5px] text-[#0b1c30]">
                    Daftar Organisasi Mahasiswa
                  </h3>
                  <Building2 className="w-4.5 h-4.5 text-[#747780]" />
                </div>
                <div className="space-y-3">
                  {organizations.slice(0, 3).map((org) => (
                    <div key={org.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[13.5px] text-[#0b1c30] truncate">
                          {org.abbreviation || org.name}
                        </div>
                        <div className="text-[11.5px] text-[#747780] truncate">{org.name}</div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11px] font-semibold shrink-0">
                        {org.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <Link
                to="/super-admin/ormawa"
                className="w-full py-2.5 rounded-xl border border-[#c4c6d1] hover:bg-[#eff4ff] text-center text-[13px] font-semibold text-[#002552]"
              >
                Kelola Ormawa
              </Link>
            </div>

            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading font-bold text-[15.5px] text-[#0b1c30]">
                    Status Akun Aktif &amp; Nonaktif
                  </h3>
                  <ShieldCheck className="w-4.5 h-4.5 text-[#747780]" />
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[12.5px] font-semibold mb-1">
                      <span>Akun Aktif</span>
                      <span className="text-emerald-700">{activeUsersCount} Akun</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{
                          width: `${uniqueUsers.length ? Math.round((activeUsersCount / uniqueUsers.length) * 100) : 95}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[12.5px] font-semibold mb-1">
                      <span>Nonaktif / Ditangguhkan</span>
                      <span className="text-red-600">{inactiveUsersCount} Akun</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-red-500 rounded-full"
                        style={{
                          width: `${uniqueUsers.length ? Math.max(4, Math.round((inactiveUsersCount / uniqueUsers.length) * 100)) : 5}%`,
                        }}
                      />
                    </div>
                  </div>
                  <p className="text-[11.5px] text-[#747780] leading-relaxed">
                    Penonaktifan akun oleh Super Admin otomatis mencabut sesi login pengguna dan tercatat di Audit Log.
                  </p>
                </div>
              </div>
              <Link
                to="/super-admin/hak-akses"
                className="w-full py-2.5 rounded-xl border border-[#c4c6d1] hover:bg-[#eff4ff] text-center text-[13px] font-semibold text-[#002552]"
              >
                Kelola Hak Akses
              </Link>
            </div>
          </div>
        </>
      )}

      {/* 2. MANAJEMEN PENGGUNA & DATA MAHASISWA */}
      {pathname.includes('/pengguna') && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 flex items-center justify-between">
              <div>
                <div className="text-[12.5px] text-[#43474f]">Total Pengguna</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">{uniqueUsers.length}</div>
                <div className="text-[11.5px] text-[#747780]">Seluruh akun terdaftar</div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 flex items-center justify-between">
              <div>
                <div className="text-[12.5px] text-[#43474f]">Pengguna Aktif</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">{activeUsersCount}</div>
                <div className="text-[11.5px] text-[#747780]">Akun aktif &amp; terverifikasi</div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 flex items-center justify-between">
              <div>
                <div className="text-[12.5px] text-[#43474f]">Pengguna Nonaktif</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">{inactiveUsersCount}</div>
                <div className="text-[11.5px] text-[#747780]">Alumni &amp; ditangguhkan</div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                <UserX className="w-5 h-5" />
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 flex items-center justify-between">
              <div>
                <div className="text-[12.5px] text-[#43474f]">Data Induk Mahasiswa</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">{students.length}</div>
                <div className="text-[11.5px] text-[#747780]">{programs.length} Program Studi UISI</div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#eff4ff] text-[#005faf] flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">Daftar Pengguna</h2>
                <p className="text-[12.5px] text-[#747780]">
                  Kelola akun, peran organisasi, data induk mahasiswa, dan status keaktifan ekosistem SIKAT ORMAWA UISI.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="bg-[#eff4ff] p-1 rounded-xl inline-flex gap-1">
                  <button
                    type="button"
                    onClick={() => setUserSubTab('users')}
                    className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer ${
                      userSubTab === 'users' ? 'bg-[#163b70] text-white' : 'text-[#43474f]'
                    }`}
                  >
                    Akun Sistem ({users.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserSubTab('students')}
                    className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold cursor-pointer ${
                      userSubTab === 'students' ? 'bg-[#163b70] text-white' : 'text-[#43474f]'
                    }`}
                  >
                    Data Mahasiswa ({students.length})
                  </button>
                </div>

                {userSubTab === 'users' ? (
                  <button
                    type="button"
                    onClick={() => setShowAddUserModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Pengguna</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAddStudentModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Mahasiswa</span>
                  </button>
                )}
              </div>
            </div>

            {userSubTab === 'users' ? (
              <>
                <div className="p-5 bg-[#f8f9ff]/60 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
                  <div className="lg:col-span-4 relative">
                    <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Cari nama atau email kampus..."
                      className="w-full pl-10 pr-3 py-2 rounded-xl bg-white border border-[#c4c6d1]/70 text-[13px]"
                    />
                  </div>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="lg:col-span-2 px-3 py-2 rounded-xl bg-white border border-[#c4c6d1]/70 text-[13px]"
                  >
                    <option>Semua Role</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="pic_ormawa">Kemahasiswaan (PIC)</option>
                    <option value="admin_ormawa">Admin Ormawa</option>
                    <option value="mahasiswa">Mahasiswa</option>
                  </select>
                  <select
                    value={orgFilter}
                    onChange={(e) => setOrgFilter(e.target.value)}
                    className="lg:col-span-3 px-3 py-2 rounded-xl bg-white border border-[#c4c6d1]/70 text-[13px]"
                  >
                    <option>Semua Organisasi</option>
                    {organizations.map((o) => (
                      <option key={o.id} value={String(o.id)}>
                        {o.abbreviation || o.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="lg:col-span-2 px-3 py-2 rounded-xl bg-white border border-[#c4c6d1]/70 text-[13px]"
                  >
                    <option>Semua Status</option>
                    <option>Aktif</option>
                    <option>Nonaktif</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setUserSearch('');
                      setRoleFilter('Semua Role');
                      setOrgFilter('Semua Organisasi');
                      setStatusFilter('Semua Status');
                    }}
                    className="lg:col-span-1 px-3 py-2 rounded-xl border border-[#c4c6d1] bg-white hover:bg-[#eff4ff] text-[12.5px] font-semibold cursor-pointer"
                  >
                    Reset
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3.5">No.</th>
                        <th className="px-5 py-3.5">Nama Pengguna</th>
                        <th className="px-5 py-3.5">Email Kampus</th>
                        <th className="px-5 py-3.5">Role</th>
                        <th className="px-5 py-3.5">Organisasi</th>
                        <th className="px-5 py-3.5">Status Akun</th>
                        <th className="px-5 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.map((u, idx) => {
                        const badge = formatRoleBadge(u.role);
                        return (
                          <tr key={`${u.id}-${u.assignmentId ?? idx}`} className="hover:bg-[#f8f9ff]/60">
                            <td className="px-5 py-4 text-[#747780]">{idx + 1}</td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-[#e5eeff] text-[#002552] font-heading font-bold text-[12px] flex items-center justify-center shrink-0">
                                  {getInitials(u.name)}
                                </div>
                                <span className="font-bold text-[#0b1c30]">{u.name}</span>
                              </div>
                            </td>
                            <td className="px-5 py-4 text-[#43474f]">{u.email}</td>
                            <td className="px-5 py-4">
                              <span className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${badge.cls}`}>
                                {badge.label}
                              </span>
                            </td>
                            <td className="px-5 py-4 font-semibold text-[#0b1c30]">
                              {u.organizationId ? orgNameById.get(u.organizationId) ?? `Org #${u.organizationId}` : 'Universitas'}
                            </td>
                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${
                                  u.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                                {u.isActive ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u)}
                                className="px-3 py-1.5 rounded-lg border border-[#c4c6d1] hover:bg-[#eff4ff] text-[12px] font-semibold text-[#002552] cursor-pointer"
                              >
                                {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-6 space-y-5">
                <form onSubmit={handleAddStudyProgram} className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={newProgramName}
                    onChange={(e) => setNewProgramName(e.target.value)}
                    placeholder="Tambah program studi baru (mis. Rekayasa Perangkat Lunak)..."
                    className="flex-1 min-w-[240px] px-3.5 py-2 rounded-xl border border-[#c4c6d1] text-[13px]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#eff4ff] hover:bg-[#d7e3ff] text-[#002552] text-[12.5px] font-semibold cursor-pointer"
                  >
                    + Tambah Prodi
                  </button>
                </form>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                      <tr>
                        <th className="px-5 py-3">ID</th>
                        <th className="px-5 py-3">Email Mahasiswa</th>
                        <th className="px-5 py-3">Program Studi</th>
                        <th className="px-5 py-3">Angkatan</th>
                        <th className="px-5 py-3">Status Akun</th>
                        <th className="px-5 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.map((st) => (
                        <tr key={st.id}>
                          <td className="px-5 py-3.5 text-[#747780]">#{st.id}</td>
                          <td className="px-5 py-3.5 font-semibold text-[#0b1c30]">{st.email}</td>
                          <td className="px-5 py-3.5">{st.studyProgram}</td>
                          <td className="px-5 py-3.5">{st.enrollmentYear}</td>
                          <td className="px-5 py-3.5">
                            {st.userId ? (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11.5px] font-semibold">
                                Akun Terhubung (#{st.userId})
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11.5px] font-semibold">
                                Belum Aktivasi
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {!st.userId && (
                              <button
                                type="button"
                                onClick={() => handleActivateStudent(st)}
                                className="px-3 py-1.5 rounded-lg bg-[#163b70] text-white text-[12px] font-semibold cursor-pointer"
                              >
                                Buat / Hubungkan Akun
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* 3. MANAJEMEN ORMAWA */}
      {pathname.includes('/ormawa') && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Ormawa', val: organizations.length, sub: 'Organisasi terdaftar' },
              { label: 'UKM Aktif', val: orgCountsByType.UKM, sub: 'Unit Kegiatan Mahasiswa' },
              { label: 'Himpunan / HMJ', val: orgCountsByType.HIMPUNAN, sub: 'Tingkat Departemen/Prodi' },
              { label: 'BEM & SEMA', val: orgCountsByType.BEM + orgCountsByType.SEMA, sub: 'Eksekutif & Legislatif' },
            ].map((c) => (
              <div key={c.label} className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5">
                <div className="text-[12.5px] text-[#43474f]">{c.label}</div>
                <div className="font-heading font-extrabold text-[28px] text-[#0b1c30]">{c.val}</div>
                <div className="text-[11.5px] text-[#747780]">{c.sub}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                  Daftar Organisasi Mahasiswa
                </h2>
                <p className="text-[12.5px] text-[#747780]">
                  Kelola kelembagaan BEM, SEMA, Himpunan Mahasiswa Jurusan, dan UKM resmi UISI.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddOrgModal(true)}
                className="px-4 py-2.5 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Organisasi</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Singkatan</th>
                    <th className="px-6 py-3.5">Nama Organisasi</th>
                    <th className="px-6 py-3.5">Kategori</th>
                    <th className="px-6 py-3.5">Deskripsi</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {organizations.map((org) => (
                    <tr key={org.id} className="hover:bg-[#f8f9ff]/60">
                      <td className="px-6 py-4 font-bold text-[#002552]">{org.abbreviation || '-'}</td>
                      <td className="px-6 py-4 font-semibold text-[#0b1c30]">{org.name}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11.5px] font-bold">
                          {org.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[#43474f] max-w-xs truncate">
                        {org.description || 'Organisasi kemahasiswaan resmi UISI'}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${
                            org.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${org.isActive ? 'bg-emerald-500' : 'bg-red-500'}`} />
                          {org.isActive ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleOrgStatus(org)}
                          className="px-3 py-1.5 rounded-lg border border-[#c4c6d1] hover:bg-[#eff4ff] text-[12px] font-semibold text-[#002552] cursor-pointer"
                        >
                          {org.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 4. HAK AKSES & ROLE */}
      {pathname.includes('/hak-akses') && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { role: 'Super Admin', count: users.filter((u) => u.role === 'super_admin').length || 1, desc: 'Akses penuh sistem & konfigurasi' },
              { role: 'Kemahasiswaan (PIC)', count: users.filter((u) => u.role === 'pic_ormawa').length, desc: 'Review KAK & persetujuan kegiatan' },
              { role: 'Admin Ormawa', count: adminOrmawaCount, desc: 'Pengajuan acara, presensi & sertifikat' },
              { role: 'Mahasiswa', count: students.length, desc: 'Eksplorasi agenda & peserta kegiatan' },
            ].map((r) => (
              <div key={r.role} className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 space-y-1">
                <div className="text-[12.5px] font-semibold text-[#005faf]">{r.role}</div>
                <div className="font-heading font-extrabold text-[26px] text-[#0b1c30]">{r.count} Akun</div>
                <div className="text-[11.5px] text-[#747780]">{r.desc}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                  Tabel Penetapan Hak Akses Organisasi
                </h2>
                <p className="text-[12.5px] text-[#747780]">
                  Tetapkan atau cabut peran Admin Ormawa dan PIC Kemahasiswaan beserta pencatatan alasan wajib.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAssignRoleModal(true)}
                className="px-4 py-2.5 rounded-xl bg-[#163b70] hover:bg-[#002552] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tetapkan Peran Baru</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Pengguna</th>
                    <th className="px-6 py-3.5">Email</th>
                    <th className="px-6 py-3.5">Peran Aktif</th>
                    <th className="px-6 py-3.5">Cakupan Organisasi</th>
                    <th className="px-6 py-3.5 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter((u) => u.role)
                    .map((u, idx) => {
                      const badge = formatRoleBadge(u.role);
                      const canRevoke = u.assignmentId && (u.role === 'admin_ormawa' || u.role === 'pic_ormawa');
                      return (
                        <tr key={`${u.id}-${u.assignmentId ?? idx}`}>
                          <td className="px-6 py-4 font-bold text-[#0b1c30]">{u.name}</td>
                          <td className="px-6 py-4 text-[#43474f]">{u.email}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-semibold">
                            {u.organizationId ? orgNameById.get(u.organizationId) ?? `Org #${u.organizationId}` : 'Seluruh Sistem'}
                          </td>
                          <td className="px-6 py-4 text-right">
                            {canRevoke ? (
                              <button
                                type="button"
                                onClick={() => handleRevokeRole(u)}
                                className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[12px] font-semibold cursor-pointer"
                              >
                                Cabut Peran
                              </button>
                            ) : (
                              <span className="text-[12px] text-[#747780]">Permanen</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Permission Matrix */}
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="font-heading font-bold text-[16px] text-[#0b1c30]">
                Matriks Hak Akses Modul (Permission Matrix)
              </h3>
              <p className="text-[12px] text-[#747780]">
                Standar otorisasi RBAC sesuai skema peran SIKAT ORMAWA UISI
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                  <tr>
                    <th className="px-4 py-3">Modul / Fitur</th>
                    <th className="px-4 py-3 text-center">Super Admin</th>
                    <th className="px-4 py-3 text-center">Kemahasiswaan (PIC)</th>
                    <th className="px-4 py-3 text-center">Admin Ormawa</th>
                    <th className="px-4 py-3 text-center">Mahasiswa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    ['Kelola Akun, Ormawa & Role', true, false, false, false],
                    ['Pengajuan Draft Kegiatan & Unggah KAK/Proposal', false, false, true, false],
                    ['Review KAK & Keputusan Persetujuan Kegiatan', true, true, false, false],
                    ['Deteksi Benturan Jadwal & Kalender Internal', true, true, true, false],
                    ['Presensi QR & Unggah Sertifikat PDF', false, false, true, false],
                    ['Eksplorasi Kegiatan Publik & Notifikasi', true, true, true, true],
                  ].map(([modul, sa, pic, ao, mhs]) => (
                    <tr key={String(modul)}>
                      <td className="px-4 py-3 font-medium text-[#0b1c30]">{String(modul)}</td>
                      {[sa, pic, ao, mhs].map((allowed, idx) => (
                        <td key={idx} className="px-4 py-3 text-center">
                          {allowed ? (
                            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 mx-auto" />
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* 5. AUDIT LOG */}
      {pathname.includes('/audit-log') && (
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 shadow-2xs overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">
                Riwayat Aktivitas Penting (Audit Log — FR-20)
              </h2>
              <p className="text-[12.5px] text-[#747780]">
                Seluruh perubahan peran, status akun, status organisasi, dan keputusan pengajuan tercatat beserta alasan wajib.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#747780] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Cari aktor, aksi, atau alasan..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#c4c6d1] text-[13px]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f8f9ff] text-[#747780] text-[11px] font-bold uppercase">
                <tr>
                  <th className="px-6 py-3.5">Aktor</th>
                  <th className="px-6 py-3.5">Aktivitas</th>
                  <th className="px-6 py-3.5">Alasan Tercatat</th>
                  <th className="px-6 py-3.5">Kategori</th>
                  <th className="px-6 py-3.5">Waktu (WIB)</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs
                  .filter((a) =>
                    auditSearch
                      ? `${a.actor} ${a.activity} ${a.reason}`.toLowerCase().includes(auditSearch.toLowerCase())
                      : true,
                  )
                  .map((log) => (
                    <tr key={log.id} className="hover:bg-[#f8f9ff]/60">
                      <td className="px-6 py-4 font-bold text-[#0b1c30]">{log.actor}</td>
                      <td className="px-6 py-4 text-[#0b1c30]">{log.activity}</td>
                      <td className="px-6 py-4 text-[#43474f] italic">"{log.reason}"</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full bg-[#eff4ff] text-[#005faf] text-[11.5px] font-semibold">
                          {log.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-[#747780]">{log.timestamp}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold ${
                            log.status === 'Berhasil' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. PENGATURAN SISTEM */}
      {pathname.includes('/pengaturan') && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-2 inline-flex flex-wrap gap-1.5">
            {[
              { key: 'umum', label: 'Pengaturan Umum' },
              { key: 'kategori', label: 'Kategori Kegiatan' },
              { key: 'keamanan', label: 'Berkas & Keamanan Sesi' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setSettingsTab(t.key as typeof settingsTab)}
                className={`px-4 py-2 rounded-xl text-[13px] font-semibold cursor-pointer ${
                  settingsTab === t.key ? 'bg-[#163b70] text-white' : 'text-[#43474f] hover:bg-[#eff4ff]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {settingsTab === 'umum' && (
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 space-y-4 max-w-3xl">
              <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">Identitas Portal Akademik</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                <div>
                  <label className="block font-semibold mb-1">Nama Aplikasi</label>
                  <input defaultValue="SIKAT ORMAWA UISI" className="w-full px-3.5 py-2.5 rounded-xl border border-[#c4c6d1]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Domain Email Kampus</label>
                  <input defaultValue="@uisi.ac.id & @student.uisi.ac.id" readOnly className="w-full px-3.5 py-2.5 rounded-xl border border-[#c4c6d1] bg-[#f8f9ff]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Zona Waktu Tampilan</label>
                  <input defaultValue="Asia/Jakarta (WIB / UTC+7)" readOnly className="w-full px-3.5 py-2.5 rounded-xl border border-[#c4c6d1] bg-[#f8f9ff]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Durasi Sesi Login</label>
                  <input defaultValue="8 Jam (HTTP-Only Cookie SHA-256)" readOnly className="w-full px-3.5 py-2.5 rounded-xl border border-[#c4c6d1] bg-[#f8f9ff]" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedback({ type: 'ok', text: 'Preferensi tampilan sistem berhasil disimpan.' })}
                className="px-5 py-2.5 rounded-xl bg-[#163b70] text-white text-[13px] font-semibold cursor-pointer"
              >
                Simpan Pengaturan
              </button>
            </div>
          )}

          {settingsTab === 'kategori' && (
            <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 space-y-4">
              <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">Master Kategori Kegiatan</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {['Seminar & Kuliah Tamu', 'Workshop & Pelatihan', 'Kompetisi / Lomba', 'Pengabdian Masyarakat', 'Olahraga', 'Seni & Budaya'].map((k, idx) => (
                  <div key={k} className="p-4 rounded-xl bg-[#f8f9ff] border border-[#c4c6d1]/50 flex items-center justify-between">
                    <div>
                      <div className="text-[11px] text-[#747780]">Kategori #{idx + 1}</div>
                      <div className="font-bold text-[14px] text-[#0b1c30]">{k}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">Aktif</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {settingsTab === 'keamanan' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 space-y-2">
                <h3 className="font-heading font-bold text-[15px]">Batas Unggah Dokumen</h3>
                <p className="text-[12.5px] text-[#43474f]">Format wajib PDF (`application/pdf`), ukuran maksimal 10 MB per dokumen Proposal/KAK.</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 space-y-2">
                <h3 className="font-heading font-bold text-[15px]">Keamanan Kata Sandi</h3>
                <p className="text-[12.5px] text-[#43474f]">Panjang kata sandi wajib 12–200 karakter dengan pengacakan kriptografis server.</p>
              </div>
              <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-5 space-y-2">
                <h3 className="font-heading font-bold text-[15px]">Validasi Benturan Otomatis</h3>
                <p className="text-[12.5px] text-[#43474f]">Menolak otomatis (HTTP 409) sesi yang beririsan waktu pada lokasi atau organisasi yang sama.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. PROFIL SAYA */}
      {pathname.includes('/profil') && (
        <div className="bg-white rounded-2xl border border-[#c4c6d1]/50 p-6 max-w-xl space-y-4">
          <h2 className="font-heading font-bold text-[18px] text-[#0b1c30]">Profil Akun Super Admin</h2>
          <div className="space-y-2 text-[13.5px]">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-[#747780]">Nama Lengkap</span>
              <span className="font-bold">{user?.name ?? 'Super Admin UISI'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-[#747780]">Email Kampus</span>
              <span className="font-semibold">{user?.email ?? 'superadmin@uisi.ac.id'}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-[#747780]">Peran Sistem</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#e5eeff] text-[#002552] font-bold text-[12px]">
                super_admin
              </span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH PENGGUNA */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002552]/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-[18px]">Tambah Akun Pengurus / PIC</h3>
              <button type="button" onClick={() => setShowAddUserModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold mb-1">Nama Lengkap</label>
                <input
                  required
                  value={newUserForm.name}
                  onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                  placeholder="Contoh: Muhammad Fajar"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Email Kampus (@uisi.ac.id / @student.uisi.ac.id)</label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  placeholder="fajar@student.uisi.ac.id"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Kata Sandi Awal (Min. 12 Karakter)</label>
                <input
                  type="password"
                  required
                  minLength={12}
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  placeholder="Minimal 12 karakter"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Peran</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value as 'admin_ormawa' | 'pic_ormawa' })}
                    className="w-full px-3 py-2 rounded-xl border border-[#c4c6d1]"
                  >
                    <option value="admin_ormawa">Admin Ormawa</option>
                    <option value="pic_ormawa">Kemahasiswaan (PIC)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Organisasi</label>
                  <select
                    value={newUserForm.organizationId}
                    onChange={(e) => setNewUserForm({ ...newUserForm, organizationId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#c4c6d1]"
                  >
                    {organizations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.abbreviation || o.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Alasan Penetapan (Audit Log)</label>
                <input
                  required
                  value={newUserForm.reason}
                  onChange={(e) => setNewUserForm({ ...newUserForm, reason: e.target.value })}
                  placeholder="SK Rektor / Kepengurusan Ormawa 2025"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#163b70] text-white font-semibold cursor-pointer">
                Simpan Akun Pengguna
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH ORGANISASI */}
      {showAddOrgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002552]/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-[18px]">Tambah Organisasi Mahasiswa</h3>
              <button type="button" onClick={() => setShowAddOrgModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateOrg} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold mb-1">Nama Resmi Organisasi</label>
                <input
                  required
                  value={newOrgForm.name}
                  onChange={(e) => setNewOrgForm({ ...newOrgForm, name: e.target.value })}
                  placeholder="Unit Kegiatan Mahasiswa Robotika"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Singkatan</label>
                  <input
                    value={newOrgForm.abbreviation}
                    onChange={(e) => setNewOrgForm({ ...newOrgForm, abbreviation: e.target.value })}
                    placeholder="UKM ROBOTIKA"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tipe</label>
                  <select
                    value={newOrgForm.type}
                    onChange={(e) => setNewOrgForm({ ...newOrgForm, type: e.target.value as Organization['type'] })}
                    className="w-full px-3 py-2 rounded-xl border border-[#c4c6d1]"
                  >
                    <option value="BEM">BEM</option>
                    <option value="SEMA">SEMA</option>
                    <option value="HIMPUNAN">HIMPUNAN</option>
                    <option value="UKM">UKM</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={3}
                  value={newOrgForm.description}
                  onChange={(e) => setNewOrgForm({ ...newOrgForm, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#163b70] text-white font-semibold cursor-pointer">
                Simpan Organisasi
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH MAHASISWA */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002552]/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-[18px]">Tambah Data Induk Mahasiswa</h3>
              <button type="button" onClick={() => setShowAddStudentModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStudent} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold mb-1">Email Mahasiswa (@student.uisi.ac.id)</label>
                <input
                  type="email"
                  required
                  value={newStudentForm.email}
                  onChange={(e) => setNewStudentForm({ ...newStudentForm, email: e.target.value })}
                  placeholder="nama.mhs@student.uisi.ac.id"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Program Studi</label>
                  <select
                    value={newStudentForm.studyProgramId}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, studyProgramId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#c4c6d1]"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tahun Angkatan</label>
                  <input
                    type="number"
                    min={2015}
                    max={2030}
                    required
                    value={newStudentForm.enrollmentYear}
                    onChange={(e) => setNewStudentForm({ ...newStudentForm, enrollmentYear: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#163b70] text-white font-semibold cursor-pointer">
                Simpan Data Mahasiswa
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TETAPKAN PERAN */}
      {showAssignRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#002552]/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold text-[18px]">Tetapkan Peran Organisasi</h3>
              <button type="button" onClick={() => setShowAssignRoleModal(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignRole} className="space-y-3 text-[13px]">
              <div>
                <label className="block font-semibold mb-1">Pilih Pengguna Aktif</label>
                <select
                  value={assignRoleForm.userId}
                  onChange={(e) => setAssignRoleForm({ ...assignRoleForm, userId: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#c4c6d1]"
                >
                  {uniqueUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Peran</label>
                  <select
                    value={assignRoleForm.role}
                    onChange={(e) => setAssignRoleForm({ ...assignRoleForm, role: e.target.value as 'admin_ormawa' | 'pic_ormawa' })}
                    className="w-full px-3 py-2 rounded-xl border border-[#c4c6d1]"
                  >
                    <option value="admin_ormawa">Admin Ormawa</option>
                    <option value="pic_ormawa">Kemahasiswaan (PIC)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Organisasi</label>
                  <select
                    value={assignRoleForm.organizationId}
                    onChange={(e) => setAssignRoleForm({ ...assignRoleForm, organizationId: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-[#c4c6d1]"
                  >
                    {organizations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.abbreviation || o.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Alasan Penetapan</label>
                <input
                  required
                  value={assignRoleForm.reason}
                  onChange={(e) => setAssignRoleForm({ ...assignRoleForm, reason: e.target.value })}
                  placeholder="Penugasan tambahan kepengurusan"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#c4c6d1]"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#163b70] text-white font-semibold cursor-pointer">
                Tetapkan Peran
              </button>
            </form>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
