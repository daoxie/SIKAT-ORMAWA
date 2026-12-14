import type { AuthUser } from '../components/AuthModal';

export interface Organization {
  id: number;
  name: string;
  abbreviation: string | null;
  type: 'BEM' | 'SEMA' | 'HIMPUNAN' | 'UKM';
  description: string | null;
  isActive: boolean;
}

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  assignmentId: number | null;
  role: string | null;
  organizationId: number | null;
}

export interface StudyProgram {
  id: number;
  name: string;
}

export interface StudentRecord {
  id: number;
  email: string;
  studyProgramId: number;
  studyProgram: string;
  enrollmentYear: number;
  userId: number | null;
}

export interface PublicEventSummary {
  id: number;
  title: string;
  description: string;
  location: string;
  startAt: string;
  endAt: string;
  quota: number;
  registrationStart: string | null;
  registrationEnd: string | null;
  organizationId: number;
  organization: string;
  categoryId: number | null;
  category: string | null;
  registeredCount: number;
}

export interface EventSessionItem {
  id?: number;
  name: string;
  startAt: string;
  endAt: string;
}

export interface EventTargetItem {
  id?: number;
  type: 'all' | 'restricted';
  studyProgramId: number | null;
  enrollmentYear: number | null;
}

export interface EventDocumentItem {
  id: number;
  type: 'proposal' | 'kak';
  fileName: string;
  version: number;
}

export interface OrgEventSummary {
  id: number;
  title: string;
  approvalStatus: 'draft' | 'submitted' | 'revision' | 'approved' | 'rejected';
  startAt: string;
  endAt: string;
  categoryId: number | null;
  category: string | null;
}

export interface OrgEventDetail {
  event: {
    id: number;
    title: string;
    description: string;
    location: string;
    facilities: string | null;
    contactName: string | null;
    contactPhone: string | null;
    contactEmail: string | null;
    startAt: string;
    endAt: string;
    quota: number;
    requirements: string | null;
    allowExternal: boolean;
    status: 'draft' | 'submitted' | 'revision' | 'approved' | 'rejected';
    categoryId: number | null;
    category: string | null;
  };
  sessions: EventSessionItem[];
  targets: EventTargetItem[];
  documents: EventDocumentItem[];
}

export interface CalendarEventItem {
  id: number;
  title: string;
  location: string;
  startAt: string;
  endAt: string;
  status: 'draft' | 'submitted' | 'revision' | 'approved' | 'rejected';
  organizationId: number;
  organization: string;
  categoryId: number | null;
  category: string | null;
  sessions: { id: number; name: string; startAt: string; endAt: string }[];
}

export interface ScheduleConflictItem {
  id: number;
  title: string;
  organizationId: number;
  location: string;
  status: string;
  sessionName: string;
  startAt: string;
  endAt: string;
}

export class ApiError extends Error {
  status: number;
  conflicts?: ScheduleConflictItem[];

  constructor(message: string, status: number, conflicts?: ScheduleConflictItem[]) {
    super(message);
    this.status = status;
    this.conflicts = conflicts;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof Blob) && !(init.body instanceof ArrayBuffer)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...init?.headers,
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      data?.error ?? `Permintaan gagal (${response.status}).`,
      response.status,
      data?.conflicts,
    );
  }
  return data as T;
}

export function getHomeRouteForUser(user: AuthUser | null): string {
  if (!user) return '/';
  const roleNames = user.roles.map((r) => r.role);
  if (roleNames.includes('super_admin')) return '/super-admin';
  if (roleNames.includes('pic_ormawa')) return '/kemahasiswaan';
  if (roleNames.includes('admin_ormawa')) return '/admin-ormawa';
  return '/';
}

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    requestJson<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => requestJson<{ user: AuthUser }>('/api/auth/me'),
  logout: () => requestJson<void>('/api/auth/logout', { method: 'POST' }),
};

// Super Admin API
export const adminApi = {
  listOrganizations: () =>
    requestJson<{ organizations: Organization[] }>('/api/admin/organizations'),
  createOrganization: (payload: {
    name: string;
    type: Organization['type'];
    abbreviation?: string | null;
    description?: string | null;
  }) =>
    requestJson<{ organization: Organization }>('/api/admin/organizations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  setOrganizationStatus: (organizationId: number, isActive: boolean, reason: string) =>
    requestJson<{ organization: { id: number; isActive: boolean } }>(
      `/api/admin/organizations/${organizationId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isActive, reason }),
      },
    ),
  listUsers: () => requestJson<{ users: AdminUserRow[] }>('/api/admin/users'),
  createUser: (payload: {
    name: string;
    email: string;
    password: string;
    role: 'admin_ormawa' | 'pic_ormawa';
    organizationId: number | null;
    reason: string;
  }) =>
    requestJson<{ user: { id: number; name: string; email: string; role: string; organizationId: number | null } }>(
      '/api/admin/users',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
  setUserStatus: (userId: number, isActive: boolean, reason: string) =>
    requestJson<{ user: { id: number; isActive: boolean } }>(`/api/admin/users/${userId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive, reason }),
    }),
  assignRole: (
    userId: number,
    payload: { role: 'admin_ormawa' | 'pic_ormawa'; organizationId: number | null; reason: string },
  ) =>
    requestJson<{ assignment: { id: number; userId: number; role: string; organizationId: number | null } }>(
      `/api/admin/users/${userId}/roles`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
  revokeRole: (assignmentId: number, reason: string) =>
    requestJson<void>(`/api/admin/role-assignments/${assignmentId}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  listStudyPrograms: () =>
    requestJson<{ studyPrograms: StudyProgram[] }>('/api/admin/study-programs'),
  createStudyProgram: (name: string) =>
    requestJson<{ studyProgram: StudyProgram }>('/api/admin/study-programs', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  listStudents: (page = 1) =>
    requestJson<{ students: StudentRecord[]; page: number; pageSize: number; total: number }>(
      `/api/admin/students?page=${page}`,
    ),
  createStudent: (payload: { email: string; studyProgramId: number; enrollmentYear: number }) =>
    requestJson<{ imported: number }>('/api/admin/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  activateStudentAccount: (
    studentId: number,
    payload: { name?: string; password?: string; reason: string },
  ) =>
    requestJson<{ student: { id: number; userId: number; email: string } }>(
      `/api/admin/students/${studentId}/account`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
};

// Public Events & Calendar API
export const publicEventsApi = {
  listEvents: (params: { page?: number; pageSize?: number; categoryId?: number; q?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.pageSize) query.set('pageSize', String(params.pageSize));
    if (params.categoryId) query.set('categoryId', String(params.categoryId));
    if (params.q?.trim()) query.set('q', params.q.trim());
    const qs = query.toString();
    return requestJson<{
      events: PublicEventSummary[];
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    }>(`/api/events${qs ? `?${qs}` : ''}`);
  },
  listCategories: () =>
    requestJson<{ categories: { id: number; name: string }[] }>('/api/event-categories'),
  getEventDetail: (eventId: number) =>
    requestJson<{
      event: PublicEventSummary & {
        requirements: string | null;
        facilities: string | null;
        contactName: string | null;
        contactPhone: string | null;
        contactEmail: string | null;
      };
      sessions: EventSessionItem[];
      targets: EventTargetItem[];
    }>(`/api/events/${eventId}`),
  registerForEvent: (eventId: number, ticketTypeId?: number) =>
    requestJson<{
      registration: {
        id: number;
        eventId: number;
        ticketCode: string | null;
        status: string;
        price: number;
        paymentRequired: boolean;
      };
    }>(`/api/events/${eventId}/registrations`, {
      method: 'POST',
      ...(ticketTypeId ? { body: JSON.stringify({ ticketTypeId }) } : {}),
    }),
  listPublicTicketTypes: (eventId: number) =>
    requestJson<{ ticketTypes: TicketType[] }>(`/api/events/${eventId}/ticket-types`),
  uploadPaymentProof: (registrationId: number, file: File) =>
    requestJson<{ payment: { id: number; amount: number; status: string } }>(
      `/api/me/registrations/${registrationId}/payments/proof`,
      {
        method: 'POST',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
      },
    ),
  listMyRegistrationPayments: (registrationId: number) =>
    requestJson<{ payments: PaymentRecord[] }>(`/api/me/registrations/${registrationId}/payments`),
  myPaymentProofUrl: (registrationId: number, paymentId: number) =>
    `/api/me/registrations/${registrationId}/payments/${paymentId}/proof`,
  getPublicCalendar: (from: string, to: string) =>
    requestJson<{ range: { from: string; to: string }; events: CalendarEventItem[] }>(
      `/api/calendar?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    ),
};

// Organization Events (Admin Ormawa & PIC Kemahasiswaan) API
export interface UpsertEventPayload {
  title: string;
  description: string;
  location: string;
  facilities?: string | null;
  contactName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  requirements?: string | null;
  startAt: string;
  endAt: string;
  registrationStart?: string | null;
  registrationEnd?: string | null;
  allowExternal: boolean;
  quota: number;
  categoryId?: number | null;
  sessions: EventSessionItem[];
  targets: EventTargetItem[];
}

export const orgEventsApi = {
  listReviewOrganizations: () =>
    requestJson<{ organizations: Organization[] }>('/api/review/organizations'),
  getOrganization: (organizationId: number) =>
    requestJson<{ organization: Organization }>(`/api/organizations/${organizationId}`),
  listOrgEvents: (organizationId: number) =>
    requestJson<{ events: OrgEventSummary[] }>(`/api/organizations/${organizationId}/events`),
  getOrgEvent: (organizationId: number, eventId: number) =>
    requestJson<OrgEventDetail>(`/api/organizations/${organizationId}/events/${eventId}`),
  createDraft: (organizationId: number, payload: UpsertEventPayload) =>
    requestJson<{ event: { id: number; status: string } }>(
      `/api/organizations/${organizationId}/events`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
  updateDraft: (organizationId: number, eventId: number, payload: UpsertEventPayload) =>
    requestJson<{ event: { id: number; status: string } }>(
      `/api/organizations/${organizationId}/events/${eventId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
    ),
  uploadDocument: async (
    organizationId: number,
    eventId: number,
    type: 'proposal' | 'kak',
    file: File,
  ) => {
    const query = new URLSearchParams({
      type,
      fileName: file.name,
    });
    return requestJson<{ document: EventDocumentItem }>(
      `/api/organizations/${organizationId}/events/${eventId}/documents?${query.toString()}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/pdf',
        },
        body: file,
      },
    );
  },
  getDocumentUrl: (organizationId: number, eventId: number, documentId: number) =>
    `/api/organizations/${organizationId}/events/${eventId}/documents/${documentId}`,
  submitEvent: (organizationId: number, eventId: number) =>
    requestJson<{ event: { id: number; status: string } }>(
      `/api/organizations/${organizationId}/events/${eventId}/submit`,
      { method: 'POST' },
    ),
  reviewEvent: (
    organizationId: number,
    eventId: number,
    decision: 'approved' | 'revision' | 'rejected',
    notes?: string | null,
  ) =>
    requestJson<{ event: { id: number; status: string } }>(
      `/api/organizations/${organizationId}/events/${eventId}/review`,
      {
        method: 'POST',
        body: JSON.stringify({
          decision,
          ...(notes?.trim() ? { notes: notes.trim() } : {}),
        }),
      },
    ),
  getOrgCalendar: (organizationId: number, from: string, to: string) =>
    requestJson<{
      organizationId: number;
      range: { from: string; to: string };
      events: CalendarEventItem[];
    }>(
      `/api/organizations/${organizationId}/calendar?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    ),
  listTicketTypes: (organizationId: number, eventId: number) =>
    requestJson<{ ticketTypes: TicketType[] }>(
      `/api/organizations/${organizationId}/events/${eventId}/ticket-types`,
    ),
  createTicketType: (organizationId: number, eventId: number, payload: {
    name: string;
    price: number;
    quota?: number | null;
  }) => requestJson<{ ticketType: TicketType }>(
    `/api/organizations/${organizationId}/events/${eventId}/ticket-types`,
    { method: 'POST', body: JSON.stringify(payload) },
  ),
  listExternalParticipants: (organizationId: number, eventId: number) =>
    requestJson<{ participants: ExternalParticipantRegistration[] }>(
      `/api/organizations/${organizationId}/events/${eventId}/participants`,
    ),
  addExternalParticipant: (organizationId: number, eventId: number, payload: {
    name: string;
    email: string;
    institution?: string | null;
    phone?: string | null;
    ticketTypeId?: number;
  }) => requestJson<{ participant: ExternalParticipantRegistration }>(
    `/api/organizations/${organizationId}/events/${eventId}/participants/external`,
    { method: 'POST', body: JSON.stringify(payload) },
  ),
  verifyExternalParticipant: (organizationId: number, eventId: number, registrationId: number,
    decision: 'verified' | 'rejected') => requestJson<{ registration: { id: number; status: string; ticketCode?: string } }>(
    `/api/organizations/${organizationId}/events/${eventId}/participants/${registrationId}/verify`,
    { method: 'POST', body: JSON.stringify({ decision }) },
  ),
  listPayments: (organizationId: number, eventId: number) =>
    requestJson<{ payments: PaymentRecord[] }>(
      `/api/organizations/${organizationId}/events/${eventId}/payments`,
    ),
  reviewPayment: (organizationId: number, eventId: number, registrationId: number,
    paymentId: number, decision: 'confirmed' | 'rejected', notes?: string) =>
    requestJson<{ registration: { id: number; status: string; ticketCode: string | null } }>(
      `/api/organizations/${organizationId}/events/${eventId}/registrations/${registrationId}/payments/${paymentId}/review`,
      { method: 'POST', body: JSON.stringify({ decision, ...(notes ? { notes } : {}) }) },
    ),
  paymentProofUrl: (organizationId: number, eventId: number, paymentId: number) =>
    `/api/organizations/${organizationId}/events/${eventId}/payments/${paymentId}/proof`,
};

export interface ExternalParticipantRegistration {
  registrationId: number;
  externalParticipantId: number;
  id?: number;
  status: 'pending' | 'pending_payment' | 'registered' | 'rejected' | 'cancelled';
  ticketCode?: string | null;
  price?: number;
  paymentAccessToken?: string | null;
  ticketTypeId?: number;
  registeredAt?: string;
  name: string;
  email: string;
  institution: string | null;
  phone: string | null;
  verifiedAt?: string | null;
}

export const externalPaymentsApi = {
  getStatus: (registrationId: number, token: string) =>
    requestJson<{
      registration: { id: number; status: string; price: number; ticketCode: string | null };
      payment: { id: number; status: 'pending' | 'confirmed' | 'rejected'; notes: string | null; submittedAt: string } | null;
    }>(`/api/external/registrations/${registrationId}/payment`, {
      headers: { 'X-Registration-Token': token },
    }),
  uploadProof: (registrationId: number, token: string, file: File) =>
    requestJson<{ payment: { id: number; amount: number; status: string } }>(
      `/api/external/registrations/${registrationId}/payment/proof`,
      {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          'X-Registration-Token': token,
        },
        body: file,
      },
    ),
};

export interface TicketType {
  id: number | null;
  name: string;
  price: number;
  quota: number | null;
  isActive?: boolean;
}

export interface PaymentRecord {
  paymentId?: number;
  id?: number;
  registrationId?: number;
  amount: number;
  status: 'pending' | 'confirmed' | 'rejected';
  submittedAt?: string;
  notes: string | null;
  studentName?: string | null;
  email?: string | null;
  externalName?: string | null;
  studentId?: number | null;
  externalParticipantId?: number | null;
}
