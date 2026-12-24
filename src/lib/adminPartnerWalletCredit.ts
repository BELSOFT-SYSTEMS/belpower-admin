import { ADMIN_API_BASE, adminHeaders, AuthApiError } from '@/lib/adminAuth';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import { pickApiField, pickApiTimestampString } from '@/utils/pickApiField';

type ApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
  errors?: { error_code?: string };
};

export type PartnerWalletCreditPreflight = {
  walletBalance: number;
  utilityBalance?: number;
  bettingBalance?: number;
  partnerStatus: string;
  canCredit: boolean;
  blockReasons: string[];
};

export type ManualPartnerWalletCreditPayload = {
  amount: number;
  bankReference: string;
  bankReceivedAt?: string;
  adminNote: string;
  notifyPartner?: boolean;
  walletType?: 'utility' | 'betting';
};

export type ManualPartnerWalletCreditResult = {
  transactionId: string;
  reference: string;
  amount: number;
  walletBalance: number;
  previousBalance: number;
  walletType?: string;
};

export type PartnerDepositRequestAdminItem = {
  id: string;
  partnerId: string;
  partner: {
    id: string;
    businessName: string;
    agentFullName: string;
    email: string;
    status: string;
  } | null;
  amount: number;
  walletType?: 'utility' | 'betting' | string;
  walletLabel?: string;
  expectedWalletCredit?: number;
  platformDepositFee?: number;
  feeWaived?: boolean;
  bankReference: string | null;
  proofOfPayment?: {
    assetId: string | null;
    imageUrl: string;
    mimeType: string | null;
    fileSize: number | null;
    originalName: string | null;
  } | null;
  status: string;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
};

type RawDepositItem = PartnerDepositRequestAdminItem & {
  created_at?: string;
  updated_at?: string;
  bank_reference?: string | null;
  proof_image_url?: string | null;
  proof_of_payment?: PartnerDepositRequestAdminItem['proofOfPayment'];
  partner_id?: string;
};

const DEMO_PROOF_IMAGE =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="100%" height="100%" fill="%23eff6ff"/><text x="50%" y="48%" text-anchor="middle" fill="%23000041" font-size="28" font-family="sans-serif">Demo proof of payment</text><text x="50%" y="60%" text-anchor="middle" fill="%230064ff" font-size="18" font-family="sans-serif">Bank transfer screenshot</text></svg>';

const DEMO_DEPOSIT_REQUESTS: PartnerDepositRequestAdminItem[] = [
  {
    id: 'demo-deposit-001',
    partnerId: 'demo-partner-001',
    partner: {
      id: 'demo-partner-001',
      businessName: 'AdaPay Limited',
      agentFullName: 'Ada Okafor',
      email: 'ada@adapay.example',
      status: 'active',
    },
    amount: 150000,
    walletType: 'utility',
    walletLabel: 'Utility Wallet',
    expectedWalletCredit: 150000,
    platformDepositFee: 0,
    feeWaived: true,
    bankReference: 'GTB-DEMO-88421',
    proofOfPayment: {
      assetId: 'demo-proof-001',
      imageUrl: DEMO_PROOF_IMAGE,
      mimeType: 'image/svg+xml',
      fileSize: 420,
      originalName: 'adapay-transfer.svg',
    },
    status: 'pending',
    adminNote: null,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'demo-deposit-002',
    partnerId: 'demo-partner-002',
    partner: {
      id: 'demo-partner-002',
      businessName: 'NairaHub Ventures',
      agentFullName: 'Chinedu Eze',
      email: 'ops@nairahub.example',
      status: 'active',
    },
    amount: 25000,
    walletType: 'betting',
    walletLabel: 'Betting Wallet',
    expectedWalletCredit: 24950,
    platformDepositFee: 50,
    feeWaived: false,
    bankReference: 'UBA-DEMO-11902',
    proofOfPayment: {
      assetId: 'demo-proof-002',
      imageUrl: DEMO_PROOF_IMAGE,
      mimeType: 'image/svg+xml',
      fileSize: 420,
      originalName: 'nairahub-transfer.svg',
    },
    status: 'pending',
    adminNote: null,
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
];

function toApiDepositStatus(status?: string): string {
  if (status === 'approved') return 'completed';
  return status ?? 'pending';
}

function normalizeProof(
  raw: RawDepositItem
): PartnerDepositRequestAdminItem['proofOfPayment'] {
  const rawRecord = raw as unknown as Record<string, unknown>;
  const proof =
    pickApiField<Record<string, unknown>>(rawRecord, 'proofOfPayment', 'proof_of_payment') ??
    (raw.proofOfPayment as Record<string, unknown> | undefined);
  const imageUrl =
    (proof && typeof proof.imageUrl === 'string' && proof.imageUrl) ||
    (proof && typeof proof.image_url === 'string' && proof.image_url) ||
    raw.proof_image_url ||
    null;

  if (!imageUrl) return null;

  return {
    assetId:
      (proof && (proof.assetId as string | null)) ||
      (proof && (proof.asset_id as string | null)) ||
      null,
    imageUrl: String(imageUrl),
    mimeType:
      (proof && (proof.mimeType as string | null)) ||
      (proof && (proof.mime_type as string | null)) ||
      null,
    fileSize:
      typeof proof?.fileSize === 'number'
        ? proof.fileSize
        : typeof proof?.file_size === 'number'
          ? proof.file_size
          : null,
    originalName:
      (proof && (proof.originalName as string | null)) ||
      (proof && (proof.original_name as string | null)) ||
      null,
  };
}

export function normalizePartnerDepositRequest(
  item: RawDepositItem
): PartnerDepositRequestAdminItem {
  const bankReference =
    pickApiField<string>(item as unknown as Record<string, unknown>, 'bankReference', 'bank_reference')?.trim() ||
    null;

  return {
    ...item,
    partnerId: item.partnerId || item.partner_id || item.partner?.id || '',
    bankReference,
    proofOfPayment: normalizeProof(item),
    status: item.status === 'completed' ? 'approved' : item.status,
    createdAt: pickApiTimestampString(item, 'created') ?? item.createdAt ?? '',
    updatedAt: pickApiTimestampString(item, 'updated') ?? item.updatedAt ?? '',
  };
}

function getMockPartnerDepositRequests(params: {
  status?: string;
  partnerId?: string;
  page?: number;
  limit?: number;
}) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const status = params.status ?? 'pending';
  let items = DEMO_DEPOSIT_REQUESTS;
  if (params.partnerId?.trim()) {
    items = items.filter((item) => item.partnerId === params.partnerId);
  }
  if (status !== 'all') {
    items = items.filter((item) => item.status === status);
  }
  const total = items.length;
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit) || 1),
    },
  };
}

async function parseResponse<T>(res: Response, fallback: string): Promise<T> {
  const body = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || body.success === false) {
    throw new AuthApiError(body.message ?? fallback, body.errors?.error_code);
  }
  return (body.data ?? body) as T;
}

export async function fetchPartnerWalletCreditPreflight(
  partnerId: string
): Promise<PartnerWalletCreditPreflight> {
  if (getAdminDemoMode()) {
    const { getMockPartnerDetail } = await import('@/data/adminPartnersMock');
    const partner = getMockPartnerDetail(partnerId);
    if (!partner) {
      throw new AuthApiError('Partner not found', 'NOT_FOUND');
    }
    const utilityBalance = partner.utilityWalletBalance ?? partner.walletBalance ?? 0;
    const bettingBalance = partner.bettingWalletBalance ?? 0;
    const canCredit = partner.status === 'active';
    return {
      walletBalance: utilityBalance,
      utilityBalance,
      bettingBalance,
      partnerStatus: partner.status,
      canCredit,
      blockReasons: canCredit ? [] : ['Partner must be active before wallet credit'],
    };
  }

  const res = await fetch(`${ADMIN_API_BASE}/partners/${partnerId}/wallet/credit/preflight`, {
    headers: adminHeaders(),
    cache: 'no-store',
  });
  return parseResponse<PartnerWalletCreditPreflight>(res, 'Failed to load partner wallet credit preflight');
}

export async function creditPartnerWalletManual(
  partnerId: string,
  payload: ManualPartnerWalletCreditPayload
): Promise<ManualPartnerWalletCreditResult> {
  if (getAdminDemoMode()) {
    const { getMockPartnerDetail } = await import('@/data/adminPartnersMock');
    const partner = getMockPartnerDetail(partnerId);
    if (!partner) {
      throw new AuthApiError('Partner not found', 'NOT_FOUND');
    }
    const previousBalance =
      payload.walletType === 'betting'
        ? partner.bettingWalletBalance ?? 0
        : partner.utilityWalletBalance ?? partner.walletBalance ?? 0;
    return {
      transactionId: `demo-partner-credit-${Date.now()}`,
      reference: payload.bankReference || 'DEMO-PARTNER-WALLET-CREDIT',
      amount: payload.amount,
      previousBalance,
      walletBalance: previousBalance + payload.amount,
      walletType: payload.walletType ?? 'utility',
    };
  }

  const res = await fetch(`${ADMIN_API_BASE}/partners/${partnerId}/wallet/credit`, {
    method: 'POST',
    headers: {
      ...adminHeaders(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseResponse<ManualPartnerWalletCreditResult>(res, 'Partner wallet credit failed');
}

export async function fetchPartnerDepositRequests(params: {
  status?: string;
  partnerId?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{
  items: PartnerDepositRequestAdminItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
  if (getAdminDemoMode()) {
    return getMockPartnerDepositRequests(params);
  }

  const query = new URLSearchParams({
    status: toApiDepositStatus(params.status),
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
  });
  if (params.partnerId?.trim()) {
    query.set('partnerId', params.partnerId.trim());
  }

  const res = await fetch(`${ADMIN_API_BASE}/partner-deposits/deposits?${query}`, {
    headers: adminHeaders(),
    cache: 'no-store',
  });
  const data = await parseResponse<{
    items: RawDepositItem[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>(res, 'Failed to load partner deposit requests');

  return {
    ...data,
    items: data.items.map((item) => normalizePartnerDepositRequest(item)),
  };
}

export async function approvePartnerDepositRequest(
  depositRequestId: string,
  payload: { bankReference?: string; adminNote?: string; notifyPartner?: boolean }
): Promise<ManualPartnerWalletCreditResult & { depositRequestId: string }> {
  if (getAdminDemoMode()) {
    throw new AuthApiError('This action is disabled in demo mode.', 'DEMO_MODE');
  }

  const bankReference = payload.bankReference?.trim() || undefined;
  const res = await fetch(`${ADMIN_API_BASE}/partner-deposits/deposits/${depositRequestId}/approve`, {
    method: 'POST',
    headers: {
      ...adminHeaders(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...payload,
      bankReference,
    }),
  });
  return parseResponse(res, 'Failed to approve partner deposit');
}

export async function rejectPartnerDepositRequest(
  depositRequestId: string,
  payload: { reason?: string }
): Promise<{ depositRequestId: string; status: string }> {
  if (getAdminDemoMode()) {
    throw new AuthApiError('This action is disabled in demo mode.', 'DEMO_MODE');
  }

  const res = await fetch(`${ADMIN_API_BASE}/partner-deposits/deposits/${depositRequestId}/reject`, {
    method: 'POST',
    headers: {
      ...adminHeaders(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return parseResponse(res, 'Failed to reject partner deposit');
}

export async function fetchPartnerDepositProof(depositRequestId: string): Promise<{
  depositRequestId: string;
  proofOfPayment: {
    assetId: string | null;
    imageUrl: string;
    mimeType: string | null;
    fileSize: number | null;
    originalName: string | null;
  };
}> {
  if (getAdminDemoMode()) {
    const match = DEMO_DEPOSIT_REQUESTS.find((item) => item.id === depositRequestId);
    if (!match?.proofOfPayment) {
      throw new AuthApiError(
        'No proof of payment was uploaded for this deposit request.',
        'PROOF_OF_PAYMENT_NOT_FOUND'
      );
    }
    return {
      depositRequestId,
      proofOfPayment: match.proofOfPayment,
    };
  }

  const res = await fetch(`${ADMIN_API_BASE}/partner-deposits/deposits/${depositRequestId}/proof`, {
    headers: adminHeaders(),
    cache: 'no-store',
  });
  return parseResponse(res, 'Failed to load deposit proof');
}
