import {
  ADMIN_API_BASE,
  adminHeaders,
  AuthApiError,
  clearAdminSession,
  redirectToSignIn,
} from '@/lib/adminAuth';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import {
  getMockDiscoStatusHistory,
  getMockDiscoStatuses,
} from '@/data/adminDiscoStatusMock';

export type DiscoStatusRecord = {
  id: string;
  discoId: string;
  discoName: string;
  serviceType: string;
  status: boolean;
  lastChecked: string | null;
  successPercentage: number | null;
  failurePercentage: number | null;
  pendingPercentage: number | null;
  providerOnline: boolean | null;
  displayHealth: string | null;
  updatedAt: string | null;
};

type ApiEnvelope = {
  success?: boolean;
  message?: string;
  data?: unknown;
  timestamp?: string;
  error?: string | { message?: string };
};

function getErrorMessage(body: ApiEnvelope, fallback: string): string {
  if (typeof body.error === 'string') return body.error;
  if (body.error && typeof body.error === 'object' && body.error.message) {
    return body.error.message;
  }
  return body.message ?? fallback;
}

function toNumber(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeDiscoStatus(raw: Record<string, unknown>): DiscoStatusRecord {
  return {
    id: String(raw.id ?? `${raw.disco_id ?? raw.discoId ?? ''}-${raw.service_type ?? raw.serviceType ?? ''}`),
    discoId: String(raw.discoId ?? raw.disco_id ?? ''),
    discoName: String(raw.discoName ?? raw.disco_name ?? raw.discoId ?? raw.disco_id ?? 'Unknown'),
    serviceType: String(raw.serviceType ?? raw.service_type ?? ''),
    status: Boolean(raw.status),
    lastChecked: (() => {
      const value = raw.lastChecked ?? raw.last_checked;
      if (value == null || value === '') return null;
      if (typeof value === 'string') return value;
      if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString();
      }
      return String(value);
    })(),
    successPercentage: toNumber(raw.successPercentage ?? raw.success_percentage),
    failurePercentage: toNumber(raw.failurePercentage ?? raw.failure_percentage),
    pendingPercentage: toNumber(raw.pendingPercentage ?? raw.pending_percentage),
    providerOnline:
      typeof (raw.providerOnline ?? raw.provider_online) === 'boolean'
        ? Boolean(raw.providerOnline ?? raw.provider_online)
        : null,
    displayHealth:
      typeof (raw.displayHealth ?? raw.display_health) === 'string'
        ? String(raw.displayHealth ?? raw.display_health)
        : null,
    updatedAt:
      typeof (raw.updatedAt ?? raw.updated_at) === 'string'
        ? String(raw.updatedAt ?? raw.updated_at)
        : null,
  };
}

async function discoRequest(path: string, init?: RequestInit): Promise<ApiEnvelope> {
  let res: Response;
  try {
    res = await fetch(`${ADMIN_API_BASE}/disco${path}`, {
      ...init,
      headers: {
        ...adminHeaders(),
        ...(init?.headers ?? {}),
      },
      cache: 'no-store',
    });
  } catch {
    throw new AuthApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  const body = (await res.json()) as ApiEnvelope;

  if (res.status === 401) {
    clearAdminSession();
    redirectToSignIn();
    throw new AuthApiError('Session expired', 'UNAUTHORIZED');
  }

  if (!res.ok || body.success === false) {
    throw new AuthApiError(getErrorMessage(body, 'Disco status request failed'), 'API_ERROR');
  }

  return body;
}

export async function getDiscoStatuses(): Promise<DiscoStatusRecord[]> {
  if (getAdminDemoMode()) {
    return getMockDiscoStatuses();
  }
  const body = await discoRequest('/status');
  const rows = Array.isArray(body.data) ? body.data : [];
  return rows.map((row) => normalizeDiscoStatus(row as Record<string, unknown>));
}

export async function checkDiscoStatuses(): Promise<DiscoStatusRecord[]> {
  if (getAdminDemoMode()) {
    return getMockDiscoStatuses();
  }
  await discoRequest('/check', { method: 'POST' });
  return getDiscoStatuses();
}

export async function getDiscoStatusHistory(discoId: string): Promise<DiscoStatusRecord[]> {
  if (getAdminDemoMode()) {
    return getMockDiscoStatusHistory(discoId);
  }
  const body = await discoRequest(`/history/${encodeURIComponent(discoId)}`);
  const rows = Array.isArray(body.data) ? body.data : [];
  return rows.map((row) => normalizeDiscoStatus(row as Record<string, unknown>));
}
