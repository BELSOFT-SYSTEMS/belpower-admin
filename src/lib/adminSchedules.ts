import {
  ADMIN_API_BASE,
  adminHeaders,
  AuthApiError,
  clearAdminSession,
  redirectToSignIn,
} from '@/lib/adminAuth';
import {
  normalizeAdminSchedule,
  normalizeScheduleHistory,
  normalizeSchedulesList,
} from '@/lib/normalizeAdminSchedules';
import type {
  AdminBillSchedule,
  AdminScheduleAudience,
  ScheduleHistoryItem,
  SchedulesListData,
  SchedulesListParams,
} from '@/types/adminSchedules';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import {
  getMockScheduleDetail,
  getMockScheduleHistory,
  getMockSchedulesList,
  mockCancelSchedule,
  mockPauseSchedule,
  mockResumeSchedule,
} from '@/data/adminSchedulesMock';

type ApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  error?: string | { message?: string; code?: string };
};

function getErrorMessage(body: ApiEnvelope<unknown>, fallback: string): string {
  if (typeof body.error === 'string') return body.error;
  if (body.error && typeof body.error === 'object' && body.error.message) {
    return body.error.message;
  }
  return body.message ?? fallback;
}

async function parseApiResponse<T>(res: Response): Promise<ApiEnvelope<T>> {
  const contentType = res.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return res.json() as Promise<ApiEnvelope<T>>;
  }
  const text = (await res.text()).trim();
  return {
    success: false,
    message: text || `Request failed (${res.status})`,
    error: 'REQUEST_FAILED',
  };
}

async function scheduleRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${ADMIN_API_BASE}/${path}`, {
    ...init,
    headers: {
      ...adminHeaders(),
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    clearAdminSession();
    redirectToSignIn();
    throw new AuthApiError('Session expired');
  }

  const body = await parseApiResponse<T>(res);
  if (!res.ok || body.success === false) {
    throw new Error(getErrorMessage(body, `Request failed (${res.status})`));
  }

  return body.data as T;
}

function scheduleBasePath(audience: AdminScheduleAudience = 'users', scheduleId?: string): string {
  if (audience === 'businesses') {
    return scheduleId ? `schedules/businesses/${scheduleId}` : 'schedules/businesses';
  }
  return scheduleId ? `schedules/${scheduleId}` : 'schedules';
}

export function buildSchedulesListQuery(params: SchedulesListParams): URLSearchParams {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });

  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.status) query.set('status', params.status);
  if (params.serviceType) query.set('service_type', params.serviceType);
  if (params.frequency) query.set('frequency', params.frequency);
  if (params.userId?.trim()) query.set('userId', params.userId.trim());
  if (params.businessId?.trim()) query.set('businessId', params.businessId.trim());

  return query;
}

export async function getSchedulesList(params: SchedulesListParams): Promise<SchedulesListData> {
  if (getAdminDemoMode()) {
    return getMockSchedulesList(params);
  }
  const audience = params.audience ?? 'users';
  const query = buildSchedulesListQuery(params);
  const data = await scheduleRequest<{
    schedules?: Array<Record<string, unknown>>;
    stats?: SchedulesListData['stats'];
    pagination?: {
      total?: number;
      page?: number;
      limit?: number;
      total_pages?: number;
    };
  }>(`${scheduleBasePath(audience)}?${query.toString()}`);

  return normalizeSchedulesList(data, audience);
}

export async function getScheduleDetail(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): Promise<AdminBillSchedule> {
  if (getAdminDemoMode()) {
    return getMockScheduleDetail(scheduleId, audience);
  }
  const data = await scheduleRequest<{ schedule?: Record<string, unknown> }>(
    scheduleBasePath(audience, scheduleId)
  );
  return normalizeAdminSchedule((data.schedule ?? {}) as Record<string, unknown>, audience);
}

export async function getScheduleHistory(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): Promise<ScheduleHistoryItem[]> {
  if (getAdminDemoMode()) {
    return getMockScheduleHistory(scheduleId, audience);
  }
  const data = await scheduleRequest<{ history?: Array<Record<string, unknown>> }>(
    `${scheduleBasePath(audience, scheduleId)}/history`
  );
  return normalizeScheduleHistory((data.history ?? []) as Array<Record<string, unknown>>);
}

export async function pauseAdminSchedule(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): Promise<AdminBillSchedule> {
  if (getAdminDemoMode()) {
    return mockPauseSchedule(scheduleId, audience);
  }
  const data = await scheduleRequest<{ schedule?: Record<string, unknown> }>(
    `${scheduleBasePath(audience, scheduleId)}/pause`,
    { method: 'PATCH' }
  );
  return normalizeAdminSchedule((data.schedule ?? {}) as Record<string, unknown>, audience);
}

export async function resumeAdminSchedule(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): Promise<AdminBillSchedule> {
  if (getAdminDemoMode()) {
    return mockResumeSchedule(scheduleId, audience);
  }
  const data = await scheduleRequest<{ schedule?: Record<string, unknown> }>(
    `${scheduleBasePath(audience, scheduleId)}/resume`,
    { method: 'PATCH' }
  );
  return normalizeAdminSchedule((data.schedule ?? {}) as Record<string, unknown>, audience);
}

export async function cancelAdminSchedule(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): Promise<void> {
  if (getAdminDemoMode()) {
    mockCancelSchedule(scheduleId, audience);
    return;
  }
  await scheduleRequest(scheduleBasePath(audience, scheduleId), { method: 'DELETE' });
}
