import type {
  BulkReviewFraudEventsPayload,
  BulkReviewFraudEventsResult,
  FraudEvent,
  FraudEventStats,
  FraudEventsListData,
  FraudEventsListParams,
  FraudScanResult,
  FraudScanStepResult,
  ReviewFraudEventPayload,
} from '@/types/adminFraud';
import type {
  IpAddressActionPayload,
  IpAddressLookup,
  IpAddressRecord,
  IpAddressesListData,
  IpAddressesListParams,
  IpAddressStats,
} from '@/types/adminIpAddresses';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const DEMO_FRAUD_EVENTS: FraudEvent[] = [
  {
    id: 'demo-fraud-001',
    userId: 'demo-user-003',
    userEmail: 'fatima.bello@example.com',
    userName: 'Fatima Bello',
    eventType: 'NEGATIVE AMOUNT BLOCKED',
    code: 'NEGATIVE_AMOUNT',
    severity: 'critical',
    message: 'Blocked non-positive amount',
    amount: -900100,
    paymentFor: 'electricity',
    serviceLabel: 'Electricity',
    paymentMethod: 'wallet',
    meterOrPhone: '01234567890',
    ipAddress: '102.89.12.44',
    userAgent: 'Mozilla/5.0',
    requestPath: '/api/v1/electricity/purchase',
    payload: { meter: '01234567890', transactionId: 'demo-txn-003' },
    transactionId: 'demo-txn-003',
    transactionReference: 'TRX-DEMO-003',
    transactionCreatedAt: hoursAgo(2),
    actionTaken: 'blocked_and_suspended',
    isInternalTestAccount: true,
    reviewStatus: 'open',
    reviewedAt: null,
    reviewedByAdminId: null,
    reviewNotes: null,
    createdAt: hoursAgo(2),
    updatedAt: hoursAgo(2),
  },
  {
    id: 'demo-fraud-002',
    userId: 'demo-user-001',
    userEmail: 'ada.okafor@example.com',
    userName: 'Ada Okafor',
    eventType: 'DUPLICATE TRANSACTION BLOCKED',
    code: 'DUPLICATE_TRANSACTION_COOLDOWN',
    severity: 'high',
    message: 'Duplicate purchase blocked during cooldown',
    amount: 5000,
    paymentFor: 'airtime',
    serviceLabel: 'Airtime',
    paymentMethod: 'wallet',
    meterOrPhone: '08012345678',
    ipAddress: '105.112.8.19',
    userAgent: 'Mozilla/5.0',
    requestPath: '/api/v1/airtime/purchase',
    payload: { phone: '08012345678', transactionId: 'demo-txn-001' },
    transactionId: 'demo-txn-001',
    transactionReference: 'TRX-DEMO-001',
    transactionCreatedAt: hoursAgo(6),
    actionTaken: 'blocked',
    isInternalTestAccount: false,
    reviewStatus: 'open',
    reviewedAt: null,
    reviewedByAdminId: null,
    reviewNotes: null,
    createdAt: hoursAgo(6),
    updatedAt: hoursAgo(6),
  },
  {
    id: 'demo-fraud-003',
    userId: 'demo-user-004',
    userEmail: 'emeka.adeyemi@example.com',
    userName: 'Emeka Adeyemi',
    eventType: 'VELOCITY CHECK',
    code: 'VELOCITY',
    severity: 'medium',
    message: 'Unusual purchase velocity',
    amount: 25000,
    paymentFor: 'data',
    serviceLabel: 'Data',
    paymentMethod: 'wallet',
    meterOrPhone: '08098765432',
    ipAddress: '197.210.44.8',
    userAgent: 'Mozilla/5.0',
    requestPath: '/api/v1/data/purchase',
    payload: { phone: '08098765432', velocityWindow: '15m' },
    transactionId: null,
    transactionReference: null,
    transactionCreatedAt: null,
    actionTaken: 'flagged_only',
    isInternalTestAccount: false,
    reviewStatus: 'reviewed',
    reviewedAt: hoursAgo(10),
    reviewedByAdminId: 'demo-admin-001',
    reviewNotes: 'Confirmed expected usage',
    createdAt: hoursAgo(18),
    updatedAt: hoursAgo(10),
  },
  {
    id: 'demo-fraud-004',
    userId: 'demo-user-002',
    userEmail: 'chidi.nwosu@example.com',
    userName: 'Chidi Nwosu',
    eventType: 'NEW DEVICE LOGIN',
    code: 'NEW_DEVICE',
    severity: 'low',
    message: 'Login from a new device',
    amount: null,
    paymentFor: null,
    serviceLabel: null,
    paymentMethod: null,
    meterOrPhone: null,
    ipAddress: '41.58.90.12',
    userAgent: 'Mozilla/5.0',
    requestPath: '/api/v1/auth/login',
    payload: { device: 'new', source: 'login' },
    transactionId: null,
    transactionReference: null,
    transactionCreatedAt: null,
    actionTaken: 'detected',
    isInternalTestAccount: false,
    reviewStatus: 'dismissed',
    reviewedAt: hoursAgo(30),
    reviewedByAdminId: 'demo-admin-001',
    reviewNotes: 'User confirmed device',
    createdAt: hoursAgo(36),
    updatedAt: hoursAgo(30),
  },
];

const DEMO_IP_RECORDS: IpAddressRecord[] = [
  {
    id: 'demo-ip-001',
    ipAddress: '102.89.12.44',
    recordType: 'block',
    status: 'blocked',
    reason: 'Fraud auto-block',
    offenseCount: 3,
    isPermanent: false,
    expiresAt: new Date(Date.now() + 20 * 60 * 60 * 1000).toISOString(),
    source: 'system',
    createdAt: hoursAgo(4),
    updatedAt: hoursAgo(4),
  },
  {
    id: 'demo-ip-002',
    ipAddress: '185.22.11.9',
    recordType: 'block',
    status: 'banned',
    reason: 'Repeated credential stuffing',
    offenseCount: 12,
    isPermanent: true,
    source: 'admin',
    createdByAdminEmail: 'demo.admin@belpower.example',
    createdAt: hoursAgo(80),
    updatedAt: hoursAgo(80),
  },
  {
    id: 'demo-ip-003',
    ipAddress: '197.210.10.5',
    recordType: 'whitelist',
    status: 'whitelisted',
    reason: 'Office egress',
    source: 'admin',
    createdByAdminEmail: 'demo.admin@belpower.example',
    createdAt: hoursAgo(200),
    updatedAt: hoursAgo(200),
  },
];

function findFraudEvent(eventId: string): FraudEvent {
  const event = DEMO_FRAUD_EVENTS.find((item) => item.id === eventId);
  if (!event) throw new Error('Fraud event not found');
  return event;
}

function matchesIpCategory(record: IpAddressRecord, category?: string): boolean {
  if (!category || category === 'all') return true;
  if (category === 'blacklisted') return record.status === 'blocked' || record.status === 'banned';
  if (category === 'blocked') return record.status === 'blocked';
  if (category === 'banned') return record.status === 'banned';
  if (category === 'whitelisted') return record.status === 'whitelisted';
  return true;
}

function upsertIpRecord(record: IpAddressRecord) {
  const index = DEMO_IP_RECORDS.findIndex((item) => item.ipAddress === record.ipAddress);
  if (index >= 0) {
    DEMO_IP_RECORDS[index] = record;
  } else {
    DEMO_IP_RECORDS.unshift(record);
  }
}

export function getMockFraudEventsList(params: FraudEventsListParams = {}): FraudEventsListData {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  let filtered = [...DEMO_FRAUD_EVENTS];

  if (params.severity) filtered = filtered.filter((item) => item.severity === params.severity);
  if (params.reviewStatus) {
    filtered = filtered.filter((item) => item.reviewStatus === params.reviewStatus);
  }
  if (params.userId?.trim()) {
    filtered = filtered.filter((item) => item.userId === params.userId);
  }
  if (params.code?.trim()) {
    filtered = filtered.filter((item) => item.code === params.code);
  }
  if (params.internalTest === 'true') {
    filtered = filtered.filter((item) => item.isInternalTestAccount);
  }
  if (params.internalTest === 'false') {
    filtered = filtered.filter((item) => !item.isInternalTestAccount);
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
  const start = (page - 1) * limit;
  return {
    items: clone(filtered.slice(start, start + limit)),
    pagination: { page, limit, total, totalPages },
  };
}

export function getMockFraudEventStats(): FraudEventStats {
  const open = DEMO_FRAUD_EVENTS.filter((item) => item.reviewStatus === 'open');
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  return {
    openCount: open.length,
    criticalOpen: open.filter((item) => item.severity === 'critical').length,
    last24h: DEMO_FRAUD_EVENTS.filter((item) => Date.parse(item.createdAt) >= dayAgo).length,
    autoSuspended24h: DEMO_FRAUD_EVENTS.filter(
      (item) =>
        item.actionTaken === 'blocked_and_suspended' && Date.parse(item.createdAt) >= dayAgo
    ).length,
    recent: clone(DEMO_FRAUD_EVENTS.slice(0, 5)),
  };
}

export function getMockFraudEventById(eventId: string): FraudEvent {
  return clone(findFraudEvent(eventId));
}

export function mockReviewFraudEvent(
  eventId: string,
  payload: ReviewFraudEventPayload
): FraudEvent {
  const event = findFraudEvent(eventId);
  event.reviewStatus = payload.reviewStatus;
  event.reviewNotes = payload.reviewNotes ?? event.reviewNotes;
  event.reviewedAt = new Date().toISOString();
  event.reviewedByAdminId = 'demo-admin-001';
  event.updatedAt = event.reviewedAt;
  return clone(event);
}

export function mockBulkReviewFraudEvents(
  payload: BulkReviewFraudEventsPayload
): BulkReviewFraudEventsResult {
  const updatedIds: string[] = [];
  const failed: Array<{ id: string; reason: string }> = [];

  for (const eventId of payload.eventIds) {
    try {
      mockReviewFraudEvent(eventId, payload);
      updatedIds.push(eventId);
    } catch (error) {
      failed.push({
        id: eventId,
        reason: error instanceof Error ? error.message : 'unknown',
      });
    }
  }

  return { updated: updatedIds.length, updatedIds, failed };
}

export function getMockFraudScanStep(checkId: string): FraudScanStepResult {
  return {
    checkId,
    label: checkId,
    found: 0,
    created: 0,
    skipped: 0,
  };
}

export function getMockFraudScanResult(): FraudScanResult {
  const now = new Date().toISOString();
  return {
    startedAt: now,
    finishedAt: now,
    created: 0,
    skipped: 0,
    errors: [],
  };
}

export function getMockIpAddressesList(params: IpAddressesListParams = {}): IpAddressesListData {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const search = params.search?.trim().toLowerCase() ?? '';
  let filtered = DEMO_IP_RECORDS.filter((item) => matchesIpCategory(item, params.category));
  if (search) {
    filtered = filtered.filter((item) =>
      `${item.ipAddress} ${item.reason ?? ''} ${item.status}`.toLowerCase().includes(search)
    );
  }
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
  const start = (page - 1) * limit;
  return {
    items: clone(filtered.slice(start, start + limit)),
    pagination: { page, limit, total, totalPages },
  };
}

export function getMockIpAddressStats(): IpAddressStats {
  const blocked = DEMO_IP_RECORDS.filter((item) => item.status === 'blocked');
  const banned = DEMO_IP_RECORDS.filter((item) => item.status === 'banned');
  return {
    activeBlockedCount: blocked.length,
    permanentBannedCount: banned.length,
    blacklistedCount: blocked.length + banned.length,
    whitelistedCount: DEMO_IP_RECORDS.filter((item) => item.status === 'whitelisted').length,
    autoBlocked24h: blocked.filter((item) => item.source === 'system').length,
    expiring24h: blocked.filter((item) => item.expiresAt && Date.parse(item.expiresAt) - Date.now() < 24 * 60 * 60 * 1000).length,
  };
}

export function getMockIpAddressLookup(ipAddress: string): IpAddressLookup {
  const record = DEMO_IP_RECORDS.find((item) => item.ipAddress === ipAddress) ?? null;
  return {
    ipAddress,
    isWhitelisted: record?.status === 'whitelisted',
    whitelist: record?.status === 'whitelisted' ? clone(record) : null,
    activeBlock:
      record && (record.status === 'blocked' || record.status === 'banned') ? clone(record) : null,
  };
}

export function mockBlockIpAddress(payload: IpAddressActionPayload): IpAddressRecord {
  const now = new Date().toISOString();
  const record: IpAddressRecord = {
    id: `demo-ip-${payload.ipAddress}`,
    ipAddress: payload.ipAddress,
    recordType: 'block',
    status: 'blocked',
    reason: payload.reason ?? payload.description ?? 'Blocked in demo mode',
    description: payload.description ?? null,
    offenseCount: 1,
    isPermanent: false,
    expiresAt: new Date(Date.now() + (payload.durationHours ?? 24) * 60 * 60 * 1000).toISOString(),
    source: 'admin',
    createdAt: now,
    updatedAt: now,
  };
  upsertIpRecord(record);
  return clone(record);
}

export function mockBanIpAddressForever(payload: IpAddressActionPayload): IpAddressRecord {
  const now = new Date().toISOString();
  const record: IpAddressRecord = {
    id: `demo-ip-${payload.ipAddress}`,
    ipAddress: payload.ipAddress,
    recordType: 'block',
    status: 'banned',
    reason: payload.reason ?? payload.description ?? 'Banned in demo mode',
    description: payload.description ?? null,
    offenseCount: 1,
    isPermanent: true,
    source: 'admin',
    createdAt: now,
    updatedAt: now,
  };
  upsertIpRecord(record);
  return clone(record);
}

export function mockUnblockIpAddress(payload: IpAddressActionPayload): IpAddressRecord {
  const existing = DEMO_IP_RECORDS.find((item) => item.ipAddress === payload.ipAddress);
  if (!existing) throw new Error('IP address is not blocked');
  existing.status = 'unblocked';
  existing.updatedAt = new Date().toISOString();
  return clone(existing);
}

export function mockWhitelistIpAddress(payload: IpAddressActionPayload): IpAddressRecord {
  const now = new Date().toISOString();
  const record: IpAddressRecord = {
    id: `demo-ip-${payload.ipAddress}`,
    ipAddress: payload.ipAddress,
    recordType: 'whitelist',
    status: 'whitelisted',
    reason: payload.reason ?? payload.description ?? 'Whitelisted in demo mode',
    description: payload.description ?? null,
    source: 'admin',
    createdAt: now,
    updatedAt: now,
  };
  upsertIpRecord(record);
  return clone(record);
}

export function mockRemoveIpWhitelist(payload: IpAddressActionPayload): IpAddressRecord {
  const existing = DEMO_IP_RECORDS.find((item) => item.ipAddress === payload.ipAddress);
  if (!existing) throw new Error('IP address is not whitelisted');
  existing.status = 'removed';
  existing.updatedAt = new Date().toISOString();
  return clone(existing);
}
