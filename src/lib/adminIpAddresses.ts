import {
  ADMIN_API_BASE,
  adminHeaders,
  AuthApiError,
  clearAdminSession,
  redirectToSignIn,
} from '@/lib/adminAuth';
import {
  normalizeIpAddressLookup,
  normalizeIpAddressesList,
  normalizeIpAddressStats,
} from '@/lib/normalizeIpAddresses';
import type {
  IpAddressActionPayload,
  IpAddressLookup,
  IpAddressesListData,
  IpAddressesListParams,
  IpAddressStats,
} from '@/types/adminIpAddresses';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import {
  getMockIpAddressLookup,
  getMockIpAddressStats,
  getMockIpAddressesList,
  mockBanIpAddressForever,
  mockBlockIpAddress,
  mockRemoveIpWhitelist,
  mockUnblockIpAddress,
  mockWhitelistIpAddress,
} from '@/data/adminFraudMock';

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

export function buildIpAddressesQuery(params: IpAddressesListParams): URLSearchParams {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });

  if (params.category) query.set('category', params.category);
  if (params.search?.trim()) query.set('search', params.search.trim());

  return query;
}

async function handleResponse<T>(res: Response, fallback: string): Promise<T> {
  const body = (await res.json()) as ApiEnvelope<Record<string, unknown>>;

  if (res.status === 401) {
    clearAdminSession();
    redirectToSignIn();
    throw new AuthApiError('Session expired', 'UNAUTHORIZED');
  }

  if (!res.ok || body.success === false) {
    throw new AuthApiError(getErrorMessage(body, fallback), 'API_ERROR');
  }

  return body.data as T;
}

async function postAction(path: string, payload: IpAddressActionPayload) {
  let res: Response;
  try {
    res = await fetch(`${ADMIN_API_BASE}/ip-addresses/${path}`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(payload),
    });
  } catch {
    throw new AuthApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  return handleResponse<Record<string, unknown>>(res, `Failed to ${path.replace('-', ' ')} IP address`);
}

export async function getIpAddressStats(): Promise<IpAddressStats> {
  if (getAdminDemoMode()) {
    return getMockIpAddressStats();
  }
  let res: Response;
  try {
    res = await fetch(`${ADMIN_API_BASE}/ip-addresses/stats`, {
      headers: adminHeaders(),
      cache: 'no-store',
    });
  } catch {
    throw new AuthApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  const data = await handleResponse<Record<string, unknown>>(res, 'Failed to fetch IP stats');
  return normalizeIpAddressStats(data);
}

export async function getIpAddressesList(
  params: IpAddressesListParams = {}
): Promise<IpAddressesListData> {
  if (getAdminDemoMode()) {
    return getMockIpAddressesList(params);
  }
  const query = buildIpAddressesQuery(params);

  let res: Response;
  try {
    res = await fetch(`${ADMIN_API_BASE}/ip-addresses?${query}`, {
      headers: adminHeaders(),
      cache: 'no-store',
    });
  } catch {
    throw new AuthApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  const data = await handleResponse<Record<string, unknown>>(res, 'Failed to fetch IP addresses');
  return normalizeIpAddressesList(data);
}

export async function lookupIpAddress(ipAddress: string): Promise<IpAddressLookup> {
  if (getAdminDemoMode()) {
    return getMockIpAddressLookup(ipAddress);
  }
  let res: Response;
  try {
    res = await fetch(`${ADMIN_API_BASE}/ip-addresses/lookup/${encodeURIComponent(ipAddress)}`, {
      headers: adminHeaders(),
      cache: 'no-store',
    });
  } catch {
    throw new AuthApiError(
      'Unable to connect to the server. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  const data = await handleResponse<Record<string, unknown>>(res, 'Failed to lookup IP address');
  return normalizeIpAddressLookup(data);
}

export async function blockIpAddress(payload: IpAddressActionPayload) {
  if (getAdminDemoMode()) {
    return mockBlockIpAddress(payload);
  }
  return postAction('block', payload);
}

export async function banIpAddressForever(payload: IpAddressActionPayload) {
  if (getAdminDemoMode()) {
    return mockBanIpAddressForever(payload);
  }
  return postAction('ban-forever', payload);
}

export async function unblockIpAddress(payload: IpAddressActionPayload) {
  if (getAdminDemoMode()) {
    return mockUnblockIpAddress(payload);
  }
  return postAction('unblock', payload);
}

export async function whitelistIpAddress(payload: IpAddressActionPayload) {
  if (getAdminDemoMode()) {
    return mockWhitelistIpAddress(payload);
  }
  return postAction('whitelist', payload);
}

export async function removeIpWhitelist(payload: IpAddressActionPayload) {
  if (getAdminDemoMode()) {
    return mockRemoveIpWhitelist(payload);
  }
  return postAction('remove-whitelist', payload);
}
