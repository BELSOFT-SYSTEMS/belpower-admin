function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export type MockPrimaryMeterRequest = {
  id: string;
  status: string;
  reason?: string;
  old_meter_number?: string | null;
  new_meter_number?: string;
  new_disco?: string;
  new_vend_type?: string;
  eligible?: boolean;
  eligibility_days?: number;
  purchase_count?: number;
  admin_note?: string | null;
  created_at?: string;
  user?: {
    id?: string;
    name?: string;
    email?: string;
    phone?: string;
    status?: string;
  } | null;
};

export type MockMeterOwnershipClaim = {
  id: string;
  status: string;
  claim_type?: string;
  meter_number?: string;
  disco?: string | null;
  ocr_score?: number | string | null;
  attempt_count?: number;
  document_url?: string | null;
  admin_note?: string | null;
  belpower_user_id?: string | null;
  created_at?: string;
  belpowerUser?: {
    id?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  } | null;
};

const DEMO_PRIMARY_REQUESTS: MockPrimaryMeterRequest[] = [
  {
    id: 'demo-meter-change-001',
    status: 'pending',
    reason: 'Moved to a new apartment',
    old_meter_number: '45001234567',
    new_meter_number: '45009876543',
    new_disco: 'IKEDC',
    new_vend_type: 'prepaid',
    eligible: true,
    eligibility_days: 42,
    purchase_count: 6,
    created_at: hoursAgo(5),
    user: {
      id: 'demo-user-001',
      name: 'Ada Okafor',
      email: 'ada.okafor@example.com',
      phone: '08031234567',
      status: 'active',
    },
  },
  {
    id: 'demo-meter-change-002',
    status: 'in_review',
    reason: 'Meter replaced by disco',
    old_meter_number: '12345678901',
    new_meter_number: '12345678999',
    new_disco: 'EKEDC',
    new_vend_type: 'prepaid',
    eligible: true,
    eligibility_days: 18,
    purchase_count: 3,
    created_at: hoursAgo(20),
    user: {
      id: 'demo-user-002',
      name: 'Chidi Nwosu',
      email: 'chidi.nwosu@example.com',
      phone: '08059876543',
      status: 'active',
    },
  },
  {
    id: 'demo-meter-change-003',
    status: 'approved',
    reason: 'Corrected meter digits',
    old_meter_number: '55667788901',
    new_meter_number: '55667788902',
    new_disco: 'AEDC',
    new_vend_type: 'postpaid',
    eligible: true,
    created_at: hoursAgo(72),
    admin_note: 'Verified against disco record',
    user: {
      id: 'demo-user-004',
      name: 'Emeka Adeyemi',
      email: 'emeka.adeyemi@example.com',
      phone: '08037778899',
      status: 'dormant',
    },
  },
];

const DEMO_CLAIMS: MockMeterOwnershipClaim[] = [
  {
    id: 'demo-meter-claim-001',
    status: 'pending',
    claim_type: 'ownership',
    meter_number: '45001234567',
    disco: 'IKEDC',
    ocr_score: 0.91,
    attempt_count: 1,
    belpower_user_id: 'demo-user-001',
    created_at: hoursAgo(7),
    belpowerUser: {
      id: 'demo-user-001',
      first_name: 'Ada',
      last_name: 'Okafor',
      email: 'ada.okafor@example.com',
      phone: '08031234567',
    },
  },
  {
    id: 'demo-meter-claim-002',
    status: 'needs_support',
    claim_type: 'ownership',
    meter_number: '98765432109',
    disco: 'EKEDC',
    ocr_score: 0.42,
    attempt_count: 3,
    belpower_user_id: 'demo-user-003',
    created_at: hoursAgo(16),
    belpowerUser: {
      id: 'demo-user-003',
      first_name: 'Fatima',
      last_name: 'Bello',
      email: 'fatima.bello@example.com',
      phone: '08021112233',
    },
  },
  {
    id: 'demo-meter-claim-003',
    status: 'merged',
    claim_type: 'ownership',
    meter_number: '11223344556',
    disco: 'IBEDC',
    ocr_score: 0.88,
    attempt_count: 1,
    admin_note: 'Matched existing verified meter',
    belpower_user_id: 'demo-user-002',
    created_at: hoursAgo(50),
    belpowerUser: {
      id: 'demo-user-002',
      first_name: 'Chidi',
      last_name: 'Nwosu',
      email: 'chidi.nwosu@example.com',
      phone: '08059876543',
    },
  },
];

function paginate<T>(items: T[], limit: number, offset: number) {
  return {
    success: true as const,
    data: clone(items.slice(offset, offset + limit)),
    total: items.length,
  };
}

export function getMockPrimaryMeterChangeRequests(params?: {
  status?: string;
  limit?: number;
  offset?: number;
}) {
  const limit = params?.limit ?? 20;
  const offset = params?.offset ?? 0;
  const filtered = params?.status
    ? DEMO_PRIMARY_REQUESTS.filter((item) => item.status === params.status)
    : DEMO_PRIMARY_REQUESTS;
  return paginate(filtered, limit, offset);
}

export function getMockMeterOwnershipClaims(params?: {
  status?: string;
  limit?: number;
  offset?: number;
}) {
  const limit = params?.limit ?? 20;
  const offset = params?.offset ?? 0;
  const filtered = params?.status
    ? DEMO_CLAIMS.filter((item) => item.status === params.status)
    : DEMO_CLAIMS;
  return paginate(filtered, limit, offset);
}

export function mockUpdatePrimaryMeterChangeStatus(
  id: string,
  body: { status: string; admin_note?: string }
) {
  const row = DEMO_PRIMARY_REQUESTS.find((item) => item.id === id);
  if (!row) throw new Error('Meter change request not found');
  row.status = body.status;
  if (body.admin_note) row.admin_note = body.admin_note;
  return { success: true as const, data: clone(row) };
}

export function mockUpdateMeterOwnershipClaimStatus(
  id: string,
  body: { status: string; admin_note?: string }
) {
  const row = DEMO_CLAIMS.find((item) => item.id === id);
  if (!row) throw new Error('Meter ownership claim not found');
  row.status = body.status;
  if (body.admin_note) row.admin_note = body.admin_note;
  return { success: true as const, data: clone(row) };
}
