import {
  ADMIN_API_BASE,
  adminHeaders,
  AuthApiError,
  clearAdminSession,
  redirectToSignIn,
} from '@/lib/adminAuth';
import type {
  PartnerActionPayload,
  PartnerApiKeyRotateResult,
  PartnerDetail,
  PartnerTransactionItem,
  PartnersListData,
  PartnersListParams,
} from '@/types/adminPartners';
import { normalizePartnerDetail } from '@/lib/normalizePartnerDetail';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import { getMockPartnerDetail } from '@/data/adminPartnersMock';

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

async function partnerRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  let res: Response;

  try {
    res = await fetch(`${ADMIN_API_BASE}/partners${path}`, {
      ...init,
      headers: {
        ...adminHeaders(),
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new AuthApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  if (res.status === 401) {
    clearAdminSession();
    redirectToSignIn();
    throw new AuthApiError('Session expired. Please sign in again.', 'UNAUTHORIZED');
  }

  const body = await parseApiResponse<T>(res);

  if (!res.ok || body.success === false) {
    throw new AuthApiError(
      getErrorMessage(body, `Request failed (${res.status})`),
      typeof body.error === 'string' ? body.error : body.error?.code
    );
  }

  return body.data as T;
}

export function buildPartnersListQuery(params: PartnersListParams): URLSearchParams {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });

  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }

  if (params.status && params.status !== '__all__') {
    if (params.status === 'refunds_blocked') {
      query.set('refundsBlocked', 'true');
    } else {
      query.set('status', params.status);
    }
  }

  if (params.includeStats === false) {
    query.set('includeStats', 'false');
  }

  return query;
}

export async function getPartnersList(
  params: PartnersListParams
): Promise<PartnersListData> {
  const query = buildPartnersListQuery(params);
  return partnerRequest<PartnersListData>(`?${query}`);
}

export async function getPartnerDetail(partnerId: string): Promise<PartnerDetail> {
  if (getAdminDemoMode()) {
    const mock = getMockPartnerDetail(partnerId);
    if (!mock) {
      throw new AuthApiError('Partner not found', 'NOT_FOUND');
    }
    return mock;
  }

  const data = await partnerRequest<Record<string, unknown>>(
    `/${encodeURIComponent(partnerId)}`
  );
  return normalizePartnerDetail(data);
}

export async function approvePartner(payload: PartnerActionPayload): Promise<unknown> {
  return partnerRequest('/approve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function rejectPartner(payload: PartnerActionPayload): Promise<unknown> {
  return partnerRequest('/reject', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function reopenPartnerForReview(payload: PartnerActionPayload): Promise<PartnerDetail> {
  const data = await partnerRequest<Record<string, unknown>>('/reopen-review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return normalizePartnerDetail(data);
}

export async function blockPartner(payload: PartnerActionPayload): Promise<unknown> {
  return partnerRequest('/block', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function unblockPartner(partnerId: string): Promise<unknown> {
  return partnerRequest('/unblock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ partnerId }),
  });
}

export async function deactivatePartner(payload: PartnerActionPayload): Promise<unknown> {
  return partnerRequest('/deactivate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function unblockPartnerRefunds(
  partnerId: string,
  note?: string
): Promise<PartnerDetail> {
  const data = await partnerRequest<Record<string, unknown>>(
    `/${encodeURIComponent(partnerId)}/refunds/unblock`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: note?.trim() || undefined }),
    }
  );
  return normalizePartnerDetail(data);
}

export async function getPartnerTransactions(
  partnerId: string,
  params?: { page?: number; status?: string; serviceType?: string }
): Promise<{
  items: PartnerTransactionItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.status) query.set('status', params.status);
  if (params?.serviceType) query.set('serviceType', params.serviceType);
  const suffix = query.toString() ? `?${query}` : '';
  return partnerRequest(`/${encodeURIComponent(partnerId)}/transactions${suffix}`);
}

export async function rotatePartnerApiKey(
  partnerId: string,
  keyType: 'test' | 'live'
): Promise<PartnerApiKeyRotateResult> {
  return partnerRequest(`/${encodeURIComponent(partnerId)}/api-keys/${keyType}/rotate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
}
