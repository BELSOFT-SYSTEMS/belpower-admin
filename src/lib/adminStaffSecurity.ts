import {
  ADMIN_API_BASE,
  adminHeaders,
  AuthApiError,
  clearAdminSession,
  redirectToSignIn,
} from '@/lib/adminAuth';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import {
  ADMIN_PERMISSION_CATALOG,
  ADMIN_ROLE_DESCRIPTIONS,
  DEFAULT_ROLE_PERMISSIONS,
} from '@/constants/adminPermissionCatalog';
import { ADMIN_ROLES } from '@/types/adminManagement';

type ApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  sessions?: T;
  matrix?: T;
  qrCodeUrl?: string;
  secret?: string;
  backupCodes?: string[];
  error?: string | { message?: string; code?: string };
};

export type AdminStaffSession = {
  id: string;
  userAgent: string;
  ipAddress: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
};

export type AdminTwoFactorSetup = {
  qrCodeUrl: string;
  secret: string;
};

export type AdminPermissionsMatrixRole = {
  description: string;
  allAccess: boolean;
  permissions: Record<string, boolean>;
};

export type AdminPermissionsMatrix = Record<string, AdminPermissionsMatrixRole>;

const DEMO_QR =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect width="100%" height="100%" fill="%23fff"/><rect x="16" y="16" width="188" height="188" fill="none" stroke="%23000041" stroke-width="8"/><text x="50%" y="52%" text-anchor="middle" fill="%230064ff" font-size="16" font-family="sans-serif">Demo 2FA QR</text></svg>';

let demoTwoFactorEnabled = false;
let demoTwoFactorSecret = 'DEMO2FASECRET';

function getErrorMessage(body: ApiEnvelope<unknown>, fallback: string): string {
  if (typeof body.error === 'string') return body.error;
  if (body.error && typeof body.error === 'object' && body.error.message) {
    return body.error.message;
  }
  return body.message ?? fallback;
}

async function parseStaffResponse<T extends ApiEnvelope<unknown>>(
  res: Response,
  fallback: string
): Promise<T> {
  const body = (await res.json()) as T;

  if (res.status === 401) {
    clearAdminSession();
    redirectToSignIn();
    throw new AuthApiError('Session expired. Please sign in again.', 'UNAUTHORIZED');
  }

  if (res.status === 403) {
    throw new AuthApiError(getErrorMessage(body, 'You do not have permission'), 'FORBIDDEN');
  }

  if (!res.ok || body.success === false) {
    throw new AuthApiError(getErrorMessage(body, fallback), 'REQUEST_FAILED');
  }

  return body;
}

function normalizeSession(raw: Record<string, unknown>): AdminStaffSession {
  return {
    id: String(raw.id ?? ''),
    userAgent: String(raw.userAgent ?? raw.user_agent ?? 'Unknown device'),
    ipAddress: String(raw.ipAddress ?? raw.ip_address ?? '—'),
    createdAt: String(raw.createdAt ?? raw.created_at ?? ''),
    expiresAt: String(raw.expiresAt ?? raw.expires_at ?? ''),
    isCurrent: Boolean(raw.isCurrent ?? raw.is_current),
  };
}

function getMockSessions(adminId?: string): AdminStaffSession[] {
  return [
    {
      id: `${adminId || 'self'}-session-current`,
      userAgent: 'Chrome on macOS',
      ipAddress: '102.89.12.44',
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString(),
      isCurrent: true,
    },
    {
      id: `${adminId || 'self'}-session-mobile`,
      userAgent: 'Safari on iPhone',
      ipAddress: '105.112.8.19',
      createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
      expiresAt: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      isCurrent: false,
    },
  ];
}

function getMockPermissionsMatrix(): AdminPermissionsMatrix {
  const matrix: AdminPermissionsMatrix = {};
  for (const role of ADMIN_ROLES) {
    const defaults = DEFAULT_ROLE_PERMISSIONS[role];
    const granted = new Set(defaults ?? ADMIN_PERMISSION_CATALOG.map((item) => item.key));
    const permissions: Record<string, boolean> = {};
    for (const item of ADMIN_PERMISSION_CATALOG) {
      permissions[item.key] = role === 'super_admin' ? true : granted.has(item.key);
    }
    matrix[role] = {
      description: ADMIN_ROLE_DESCRIPTIONS[role] || '',
      allAccess: role === 'super_admin',
      permissions,
    };
  }
  return matrix;
}

export async function fetchAdminStaffSessions(adminId?: string): Promise<AdminStaffSession[]> {
  if (getAdminDemoMode()) {
    return getMockSessions(adminId);
  }

  const query = adminId ? `?admin_id=${encodeURIComponent(adminId)}` : '';
  const res = await fetch(`${ADMIN_API_BASE}/sessions/admins${query}`, {
    headers: adminHeaders(),
    cache: 'no-store',
  });
  const body = await parseStaffResponse<ApiEnvelope<Record<string, unknown>[]>>(
    res,
    'Failed to load staff sessions'
  );
  const sessions = (body.sessions ?? body.data ?? []) as Record<string, unknown>[];
  return sessions.map(normalizeSession);
}

export async function revokeAdminStaffSession(sessionId: string): Promise<void> {
  if (getAdminDemoMode()) {
    throw new AuthApiError('This action is disabled in demo mode.', 'DEMO_MODE');
  }

  const res = await fetch(`${ADMIN_API_BASE}/sessions/admins/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers: adminHeaders(),
  });
  await parseStaffResponse(res, 'Failed to revoke session');
}

export async function setupAdminTwoFactor(): Promise<AdminTwoFactorSetup> {
  if (getAdminDemoMode()) {
    demoTwoFactorSecret = 'DEMO2FASECRET';
    return { qrCodeUrl: DEMO_QR, secret: demoTwoFactorSecret };
  }

  const res = await fetch(`${ADMIN_API_BASE}/2fa/setup`, {
    method: 'POST',
    headers: adminHeaders(),
  });
  const body = await parseStaffResponse<ApiEnvelope<AdminTwoFactorSetup>>(
    res,
    'Failed to start two-factor setup'
  );
  const qrCodeUrl = body.qrCodeUrl ?? body.data?.qrCodeUrl;
  const secret = body.secret ?? body.data?.secret;
  if (!qrCodeUrl || !secret) {
    throw new AuthApiError('Two-factor setup response was incomplete', 'REQUEST_FAILED');
  }
  return { qrCodeUrl, secret };
}

export async function verifyAdminTwoFactor(payload: {
  token: string;
  secret: string;
}): Promise<string[]> {
  if (getAdminDemoMode()) {
    if (payload.token.trim().length < 6) {
      throw new AuthApiError('Invalid verification code', 'REQUEST_FAILED');
    }
    demoTwoFactorEnabled = true;
    return ['demo-backup-01', 'demo-backup-02', 'demo-backup-03'];
  }

  const res = await fetch(`${ADMIN_API_BASE}/2fa/verify`, {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  });
  const body = await parseStaffResponse<ApiEnvelope<unknown>>(
    res,
    'Failed to verify two-factor code'
  );
  return body.backupCodes ?? [];
}

export function getDemoTwoFactorEnabled(): boolean {
  return demoTwoFactorEnabled;
}

export async function fetchAdminPermissionsMatrix(): Promise<AdminPermissionsMatrix> {
  if (getAdminDemoMode()) {
    return getMockPermissionsMatrix();
  }

  const res = await fetch(`${ADMIN_API_BASE}/permissions/matrix`, {
    headers: adminHeaders(),
    cache: 'no-store',
  });
  const body = await parseStaffResponse<ApiEnvelope<AdminPermissionsMatrix>>(
    res,
    'Failed to load permissions matrix'
  );
  const matrix = body.matrix ?? body.data;
  if (!matrix) {
    throw new AuthApiError('Permissions matrix missing from response', 'REQUEST_FAILED');
  }
  return matrix;
}
