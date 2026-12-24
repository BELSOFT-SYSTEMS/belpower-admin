import {
  ADMIN_API_BASE,
  adminHeaders,
  AuthApiError,
  clearAdminSession,
  redirectToSignIn,
} from '@/lib/adminAuth';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import { getMockUserDetail } from '@/data/adminDetailMocks';
import type { AdminUserSession } from '@/types/adminUserDetail';

type RawRecord = Record<string, unknown>;

type UserSessionsResponse = {
  success?: boolean;
  message?: string;
  sessions?: RawRecord[];
  total?: number;
  page?: number;
  total_pages?: number;
  error?: string | { message?: string };
};

function getErrorMessage(body: UserSessionsResponse, fallback: string): string {
  if (typeof body.error === 'string') return body.error;
  if (body.error && typeof body.error === 'object' && body.error.message) {
    return body.error.message;
  }
  return body.message ?? fallback;
}

function pickString(raw: RawRecord, camel: string, snake: string): string | null {
  const value = raw[camel] ?? raw[snake];
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function resolveSessionDevice(raw: RawRecord): string {
  const direct = pickString(raw, 'device', 'device');
  if (direct && !/^unknown(\s+device)?$/i.test(direct)) return direct;

  const parts = [
    pickString(raw, 'deviceName', 'device_name'),
    pickString(raw, 'browser', 'browser'),
    pickString(raw, 'os', 'os'),
    pickString(raw, 'platform', 'platform'),
    pickString(raw, 'userAgent', 'user_agent'),
  ].filter((part): part is string => Boolean(part));

  if (parts.length > 0) return parts.join(' — ');
  if (direct) return direct;
  return '—';
}

export function normalizeUserSession(raw: RawRecord): AdminUserSession {
  return {
    id: String(raw.id ?? ''),
    device: resolveSessionDevice(raw),
    ip: pickString(raw, 'ip', 'ip_address') ?? '—',
    location: pickString(raw, 'location', 'location'),
    lastActiveAt:
      pickString(raw, 'lastActiveAt', 'last_activity') ??
      pickString(raw, 'lastActive', 'last_active') ??
      '',
    isCurrent: Boolean(raw.isCurrent ?? raw.is_current),
  };
}

export async function getUserSessionsForUser(userId: string): Promise<AdminUserSession[]> {
  if (getAdminDemoMode()) {
    return getMockUserDetail(userId)?.sessions ?? [];
  }

  const query = new URLSearchParams({
    userId,
    page: '1',
    limit: '50',
  });

  let res: Response;
  try {
    res = await fetch(`${ADMIN_API_BASE}/sessions/users?${query}`, {
      headers: adminHeaders(),
      cache: 'no-store',
    });
  } catch {
    throw new AuthApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  const body = (await res.json()) as UserSessionsResponse;

  if (res.status === 401) {
    clearAdminSession();
    redirectToSignIn();
    throw new AuthApiError('Session expired', 'UNAUTHORIZED');
  }

  if (!res.ok || body.success === false) {
    throw new AuthApiError(getErrorMessage(body, 'Failed to fetch user sessions'), 'API_ERROR');
  }

  return (body.sessions ?? []).map(normalizeUserSession);
}
