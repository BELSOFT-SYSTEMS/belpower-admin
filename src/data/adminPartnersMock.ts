import { canAccess } from '@/lib/adminAuth';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import type { AdminProfile } from '@/types/adminAuth';
import type {
  PartnerActionPayload,
  PartnerApiKeyRotateResult,
  PartnerDetail,
  PartnerListItem,
  PartnerStatus,
  PartnerTransactionItem,
  PartnersListData,
  PartnersListParams,
  PartnersQuickActions,
} from '@/types/adminPartners';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function daysAgo(days: number): string {
  return hoursAgo(days * 24);
}

const DEMO_PARTNERS: PartnerListItem[] = [
  {
    id: 'demo-partner-001',
    agentFullName: 'Ada Okafor',
    tradingName: 'AdaPay',
    businessName: 'AdaPay Limited',
    cacRegistrationNumber: 'RC123456',
    phone: '08031234567',
    email: 'ada@adapay.example',
    status: 'active',
    emailVerified: true,
    walletBalance: 185000,
    utilityWalletBalance: 145000,
    bettingWalletBalance: 40000,
    bettingCommissionBalance: 2500,
    bettingWalletInUse: true,
    canAccessDashboard: true,
    createdAt: daysAgo(40),
    lastLoginAt: hoursAgo(3),
  },
  {
    id: 'demo-partner-002',
    agentFullName: 'Chinedu Eze',
    tradingName: 'NairaHub',
    businessName: 'NairaHub Ventures',
    cacRegistrationNumber: 'RC223344',
    phone: '08059876543',
    email: 'ops@nairahub.example',
    status: 'active',
    emailVerified: true,
    walletBalance: 42000,
    utilityWalletBalance: 18000,
    bettingWalletBalance: 24000,
    bettingCommissionBalance: 800,
    bettingWalletInUse: true,
    utilityLowBalanceLevel: 'warning',
    hasLowBalance: true,
    canAccessDashboard: true,
    createdAt: daysAgo(22),
    lastLoginAt: hoursAgo(10),
  },
  {
    id: 'demo-partner-003',
    agentFullName: 'Fatima Bello',
    tradingName: 'SwiftVend',
    businessName: 'SwiftVend Nigeria',
    cacRegistrationNumber: 'RC334455',
    phone: '08021112233',
    email: 'hello@swiftvend.example',
    status: 'pending_review',
    emailVerified: true,
    walletBalance: 0,
    utilityWalletBalance: 0,
    bettingWalletBalance: 0,
    bettingCommissionBalance: 0,
    canAccessDashboard: false,
    createdAt: hoursAgo(8),
    lastLoginAt: hoursAgo(8),
  },
  {
    id: 'demo-partner-004',
    agentFullName: 'Ibrahim Musa',
    tradingName: 'KanoPay',
    businessName: 'KanoPay Services',
    cacRegistrationNumber: 'RC445566',
    phone: '08037778899',
    email: 'ibrahim@kanopay.example',
    status: 'pending_review',
    emailVerified: false,
    walletBalance: 0,
    utilityWalletBalance: 0,
    bettingWalletBalance: 0,
    bettingCommissionBalance: 0,
    canAccessDashboard: false,
    createdAt: hoursAgo(26),
    lastLoginAt: null,
  },
  {
    id: 'demo-partner-005',
    agentFullName: 'Ngozi Ade',
    tradingName: 'Lagos Bills',
    businessName: 'Lagos Bills Ltd',
    cacRegistrationNumber: 'RC556677',
    phone: '08024445566',
    email: 'ngozi@lagosbills.example',
    status: 'blocked',
    emailVerified: true,
    walletBalance: 9100,
    utilityWalletBalance: 9100,
    bettingWalletBalance: 0,
    bettingCommissionBalance: 0,
    canAccessDashboard: false,
    refundsBlocked: true,
    refundsBlockedAt: daysAgo(2),
    refundsBlockedReason: 'Repeated failed vend reviews',
    createdAt: daysAgo(90),
    lastLoginAt: daysAgo(4),
  },
  {
    id: 'demo-partner-006',
    agentFullName: 'Tunde Balogun',
    tradingName: 'Metro Recharge',
    businessName: 'Metro Recharge Co',
    cacRegistrationNumber: 'RC667788',
    phone: '08018889900',
    email: 'tunde@metrorecharge.example',
    status: 'deactivated',
    emailVerified: true,
    walletBalance: 0,
    utilityWalletBalance: 0,
    bettingWalletBalance: 0,
    bettingCommissionBalance: 0,
    canAccessDashboard: false,
    createdAt: daysAgo(120),
    lastLoginAt: daysAgo(30),
  },
  {
    id: 'demo-partner-007',
    agentFullName: 'Amaka Nwosu',
    tradingName: 'Bright Topup',
    businessName: 'Bright Topup Ltd',
    cacRegistrationNumber: 'RC778899',
    phone: '08026667788',
    email: 'amaka@brighttopup.example',
    status: 'rejected',
    emailVerified: true,
    walletBalance: 0,
    utilityWalletBalance: 0,
    bettingWalletBalance: 0,
    bettingCommissionBalance: 0,
    canAccessDashboard: false,
    createdAt: daysAgo(14),
    lastLoginAt: daysAgo(13),
  },
];

const PARTNER_DETAIL_EXTRAS: Record<
  string,
  Pick<
    PartnerDetail,
    | 'agreedToTerms'
    | 'notifyDiscoOutages'
    | 'approvedAt'
    | 'rejectedAt'
    | 'rejectionReason'
    | 'transactionTotal'
    | 'transactionCount'
    | 'ninNumber'
    | 'apiKeys'
  >
> = {
  'demo-partner-001': {
    agreedToTerms: true,
    notifyDiscoOutages: true,
    ninNumber: '12345678901',
    approvedAt: daysAgo(38),
    transactionTotal: 1284500,
    transactionCount: 86,
    apiKeys: [
      {
        id: 'demo-key-live-001',
        keyType: 'live',
        label: 'bp_live_****91ab',
        isActive: true,
        createdAt: daysAgo(38),
        lastUsedAt: hoursAgo(2),
      },
      {
        id: 'demo-key-test-001',
        keyType: 'test',
        label: 'bp_test_****44cd',
        isActive: true,
        createdAt: daysAgo(38),
        lastUsedAt: hoursAgo(12),
      },
    ],
  },
  'demo-partner-002': {
    agreedToTerms: true,
    notifyDiscoOutages: false,
    ninNumber: '22345678901',
    approvedAt: daysAgo(20),
    transactionTotal: 312000,
    transactionCount: 24,
    apiKeys: [
      {
        id: 'demo-key-live-002',
        keyType: 'live',
        label: 'bp_live_****77ef',
        isActive: true,
        createdAt: daysAgo(20),
        lastUsedAt: hoursAgo(6),
      },
    ],
  },
  'demo-partner-003': {
    agreedToTerms: true,
    notifyDiscoOutages: true,
    ninNumber: '32345678901',
    transactionTotal: 0,
    transactionCount: 0,
    apiKeys: [],
  },
  'demo-partner-004': {
    agreedToTerms: true,
    notifyDiscoOutages: false,
    ninNumber: '42345678901',
    transactionTotal: 0,
    transactionCount: 0,
    apiKeys: [],
  },
  'demo-partner-005': {
    agreedToTerms: true,
    notifyDiscoOutages: true,
    ninNumber: '52345678901',
    approvedAt: daysAgo(80),
    transactionTotal: 54000,
    transactionCount: 11,
    apiKeys: [
      {
        id: 'demo-key-live-005',
        keyType: 'live',
        label: 'bp_live_****12gh',
        isActive: false,
        createdAt: daysAgo(80),
        lastUsedAt: daysAgo(5),
      },
    ],
  },
  'demo-partner-006': {
    agreedToTerms: true,
    notifyDiscoOutages: false,
    ninNumber: '62345678901',
    approvedAt: daysAgo(110),
    transactionTotal: 22000,
    transactionCount: 7,
    apiKeys: [],
  },
  'demo-partner-007': {
    agreedToTerms: true,
    notifyDiscoOutages: false,
    ninNumber: '72345678901',
    rejectedAt: daysAgo(13),
    rejectionReason: 'Incomplete CAC documents',
    transactionTotal: 0,
    transactionCount: 0,
    apiKeys: [],
  },
};

function matchesSearch(partner: PartnerListItem, search: string): boolean {
  const haystack = [
    partner.tradingName,
    partner.businessName,
    partner.agentFullName,
    partner.email,
    partner.phone,
    partner.cacRegistrationNumber,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(search.trim().toLowerCase());
}

function paginate<T>(items: T[], page: number, limit: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: { page, limit, total, totalPages },
  };
}

function getPartnersQuickActions(admin: AdminProfile | null): PartnersQuickActions {
  if (getAdminDemoMode()) {
    return {
      approve: true,
      reject: true,
      reopenReview: true,
      block: true,
      unblock: true,
      deactivate: true,
      walletCreditManual: true,
      refundsUnblock: true,
    };
  }

  return {
    approve: canAccess(admin, 'partners.approve'),
    reject: canAccess(admin, 'partners.approve'),
    reopenReview: canAccess(admin, 'partners.approve'),
    block: canAccess(admin, 'partners.approve'),
    unblock: canAccess(admin, 'partners.approve'),
    deactivate: canAccess(admin, 'partners.approve'),
    walletCreditManual: canAccess(admin, 'partners.wallet_credit_manual'),
    refundsUnblock: canAccess(admin, 'partners.refunds_unblock'),
  };
}

function buildStats() {
  const countBy = (status: PartnerStatus) =>
    DEMO_PARTNERS.filter((partner) => partner.status === status).length;

  return {
    totalPartners: { count: DEMO_PARTNERS.length, definition: 'All partner applications' },
    pendingReview: { count: countBy('pending_review'), definition: 'Applications awaiting review' },
    activePartners: { count: countBy('active'), definition: 'Approved and active partners' },
    blockedPartners: { count: countBy('blocked'), definition: 'Blocked partner accounts' },
    refundsBlocked: {
      count: DEMO_PARTNERS.filter((partner) => partner.refundsBlocked).length,
      definition: 'Partners with refunds paused',
    },
    deactivatedPartners: { count: countBy('deactivated'), definition: 'Deactivated partner accounts' },
    rejectedPartners: { count: countBy('rejected'), definition: 'Rejected applications' },
  };
}

export function getMockPartnersList(
  admin: AdminProfile | null,
  params: PartnersListParams = {}
): PartnersListData {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const status = params.status;
  const search = params.search ?? '';

  let filtered = DEMO_PARTNERS;
  if (status === 'refunds_blocked') {
    filtered = filtered.filter((partner) => partner.refundsBlocked);
  } else if (status && status !== '__all__') {
    filtered = filtered.filter((partner) => partner.status === status);
  }
  if (search.trim()) {
    filtered = filtered.filter((partner) => matchesSearch(partner, search));
  }

  const { items, pagination } = paginate(filtered, page, limit);

  return {
    stats: params.includeStats === false ? null : buildStats(),
    quickActions: getPartnersQuickActions(admin),
    filters: {
      statuses: ['pending_review', 'active', 'rejected', 'blocked', 'deactivated'],
      appliedStatus: status && status !== '__all__' ? status : null,
      refundsBlocked: status === 'refunds_blocked',
    },
    partners: items,
    pagination,
    generatedAt: new Date().toISOString(),
  };
}

export function getMockPartnerDetail(
  partnerId: string,
  admin: AdminProfile | null = null
): PartnerDetail | null {
  const partner = DEMO_PARTNERS.find((item) => item.id === partnerId);
  if (!partner) return null;

  const extras = PARTNER_DETAIL_EXTRAS[partnerId] ?? {
    agreedToTerms: true,
    notifyDiscoOutages: false,
    ninNumber: null,
    transactionTotal: 0,
    transactionCount: 0,
    apiKeys: [],
  };

  return {
    ...partner,
    ...extras,
    apiKeys: extras.apiKeys.map((key) => ({ ...key })),
    notifyLowBalance: true,
    notifyNewsUpdates: true,
    quickActions: getPartnersQuickActions(admin),
  };
}

function requireMockPartner(partnerId: string): PartnerListItem {
  const partner = DEMO_PARTNERS.find((item) => item.id === partnerId);
  if (!partner) {
    throw new Error('Partner not found');
  }
  return partner;
}

function extrasFor(partnerId: string) {
  if (!PARTNER_DETAIL_EXTRAS[partnerId]) {
    PARTNER_DETAIL_EXTRAS[partnerId] = {
      agreedToTerms: true,
      notifyDiscoOutages: false,
      ninNumber: null,
      transactionTotal: 0,
      transactionCount: 0,
      apiKeys: [],
    };
  }
  return PARTNER_DETAIL_EXTRAS[partnerId];
}

function requireMockPartnerDetail(partnerId: string): PartnerDetail {
  const detail = getMockPartnerDetail(partnerId);
  if (!detail) {
    throw new Error('Partner not found');
  }
  return detail;
}

export function mockApprovePartner(payload: PartnerActionPayload): PartnerDetail {
  const partner = requireMockPartner(payload.partnerId);
  const extras = extrasFor(payload.partnerId);
  partner.status = 'active';
  partner.canAccessDashboard = true;
  extras.approvedAt = new Date().toISOString();
  extras.rejectedAt = null;
  extras.rejectionReason = null;
  if (extras.apiKeys.length === 0) {
    extras.apiKeys = [
      {
        id: `${partner.id}-live`,
        keyType: 'live',
        label: 'bp_live_****demo',
        isActive: true,
        createdAt: extras.approvedAt,
      },
      {
        id: `${partner.id}-test`,
        keyType: 'test',
        label: 'bp_test_****demo',
        isActive: true,
        createdAt: extras.approvedAt,
      },
    ];
  }
  return requireMockPartnerDetail(payload.partnerId);
}

export function mockRejectPartner(payload: PartnerActionPayload): PartnerDetail {
  const partner = requireMockPartner(payload.partnerId);
  const extras = extrasFor(payload.partnerId);
  partner.status = 'rejected';
  partner.canAccessDashboard = false;
  extras.rejectedAt = new Date().toISOString();
  extras.rejectionReason = payload.reason || 'Application rejected';
  return requireMockPartnerDetail(payload.partnerId);
}

export function mockReopenPartnerForReview(payload: PartnerActionPayload): PartnerDetail {
  const partner = requireMockPartner(payload.partnerId);
  const extras = extrasFor(payload.partnerId);
  partner.status = 'pending_review';
  partner.canAccessDashboard = false;
  extras.rejectedAt = null;
  extras.rejectionReason = null;
  return requireMockPartnerDetail(payload.partnerId);
}

export function mockBlockPartner(payload: PartnerActionPayload): PartnerDetail {
  const partner = requireMockPartner(payload.partnerId);
  partner.status = 'blocked';
  partner.canAccessDashboard = false;
  return requireMockPartnerDetail(payload.partnerId);
}

export function mockUnblockPartner(partnerId: string): PartnerDetail {
  const partner = requireMockPartner(partnerId);
  partner.status = 'active';
  partner.canAccessDashboard = true;
  return requireMockPartnerDetail(partnerId);
}

export function mockDeactivatePartner(payload: PartnerActionPayload): PartnerDetail {
  const partner = requireMockPartner(payload.partnerId);
  partner.status = 'deactivated';
  partner.canAccessDashboard = false;
  return requireMockPartnerDetail(payload.partnerId);
}

export function mockUnblockPartnerRefunds(partnerId: string): PartnerDetail {
  const partner = requireMockPartner(partnerId);
  partner.refundsBlocked = false;
  partner.refundsBlockedReason = null;
  partner.refundsUnblockedAt = new Date().toISOString();
  return requireMockPartnerDetail(partnerId);
}

export function getMockPartnerTransactions(
  partnerId: string,
  params?: { page?: number; status?: string; serviceType?: string }
): {
  items: PartnerTransactionItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
} {
  const detail = requireMockPartnerDetail(partnerId);
  const count = Math.min(detail.transactionCount ?? 0, 8);
  const services = ['electricity', 'airtime', 'data', 'cable'];
  let items: PartnerTransactionItem[] = Array.from({ length: count }, (_, index) => ({
    id: `${partnerId}-txn-${index + 1}`,
    reference: `PTRX-DEMO-${index + 1}`,
    order_id: `PORD-DEMO-${index + 1}`,
    service_type: services[index % services.length],
    amount: 1500 + index * 750,
    service_charge: 50,
    status: index % 5 === 0 ? 'pending' : 'completed',
    payment_method: 'wallet',
    created_at: hoursAgo(index + 2),
    completed_at: index % 5 === 0 ? null : hoursAgo(index + 1),
    metadata: { partner_api_mode: 'live', simulated: true },
  }));

  if (params?.status) {
    items = items.filter((item) => item.status === params.status);
  }
  if (params?.serviceType) {
    items = items.filter((item) => item.service_type === params.serviceType);
  }

  const page = params?.page ?? 1;
  const limit = 20;
  return {
    items,
    pagination: {
      page,
      limit,
      total: items.length,
      totalPages: 1,
    },
  };
}

export function mockRotatePartnerApiKey(
  partnerId: string,
  keyType: 'test' | 'live'
): PartnerApiKeyRotateResult {
  requireMockPartner(partnerId);
  const extras = extrasFor(partnerId);
  const rotatedAt = new Date().toISOString();
  const suffix = Math.random().toString(36).slice(2, 6);
  const prefix = keyType === 'live' ? 'bp_live' : 'bp_test';
  const apiKey = `${prefix}_demo_${suffix}${Date.now().toString(36)}`;
  const maskedLabel = `${prefix}_****${suffix}`;
  const existing = extras.apiKeys.find((key) => key.keyType === keyType);
  if (existing) {
    existing.label = maskedLabel;
    existing.isActive = true;
    existing.lastUsedAt = null;
  } else {
    extras.apiKeys.push({
      id: `${partnerId}-${keyType}`,
      keyType,
      label: maskedLabel,
      isActive: true,
      createdAt: rotatedAt,
    });
  }

  return {
    keyType,
    apiKey,
    label: apiKey,
    maskedLabel,
    rotatedAt,
  };
}
