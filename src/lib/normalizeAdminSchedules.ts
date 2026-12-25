import type {
  AdminBillSchedule,
  AdminScheduleAudience,
  AdminScheduleBranch,
  AdminScheduleBusiness,
  AdminScheduleCreatedBy,
  AdminScheduleTransaction,
  AdminScheduleUser,
  ScheduleHistoryItem,
  SchedulesListData,
  SchedulesListStats,
} from '@/types/adminSchedules';

type RawRecord = Record<string, unknown>;

function pick(raw: RawRecord | undefined, ...keys: string[]): unknown {
  if (!raw) return undefined;
  for (const key of keys) {
    if (raw[key] !== undefined && raw[key] !== null && raw[key] !== '') {
      return raw[key];
    }
  }
  return undefined;
}

function asString(value: unknown, fallback = ''): string {
  return value == null ? fallback : String(value);
}

function asOptionalString(value: unknown): string | null {
  if (value == null || value === '') return null;
  return String(value);
}

function asNumber(value: unknown): number | undefined {
  if (value == null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeUser(raw?: RawRecord): AdminScheduleUser | undefined {
  const id = asString(pick(raw, 'id'));
  if (!id) return undefined;
  return {
    id,
    email: asString(pick(raw, 'email')),
    firstName: asString(pick(raw, 'first_name', 'firstName')),
    lastName: asString(pick(raw, 'last_name', 'lastName')),
    phone: asString(pick(raw, 'phone')),
  };
}

function normalizeBusiness(raw?: RawRecord): AdminScheduleBusiness | undefined {
  const id = asString(pick(raw, 'id'));
  if (!id) return undefined;
  return {
    id,
    businessId: asString(pick(raw, 'business_id', 'businessId')),
    businessName: asString(pick(raw, 'business_name', 'businessName')),
    email: asString(pick(raw, 'email')),
    phone: asString(pick(raw, 'phone')),
  };
}

function normalizeBranch(raw?: RawRecord): AdminScheduleBranch | undefined {
  const id = asString(pick(raw, 'id'));
  if (!id) return undefined;
  return {
    id,
    name: asString(pick(raw, 'name')),
    code: asOptionalString(pick(raw, 'code')),
  };
}

function normalizeCreatedBy(raw?: RawRecord): AdminScheduleCreatedBy | undefined {
  const id = asString(pick(raw, 'id'));
  if (!id) return undefined;
  return {
    id,
    firstName: asString(pick(raw, 'first_name', 'firstName')),
    lastName: asString(pick(raw, 'last_name', 'lastName')),
    email: asString(pick(raw, 'email')),
  };
}

function normalizeTransaction(raw?: RawRecord): AdminScheduleTransaction | undefined {
  const id = asString(pick(raw, 'id'));
  if (!id) return undefined;
  return {
    id,
    reference: asString(pick(raw, 'reference')),
    orderId: asString(pick(raw, 'order_id', 'orderId')),
    status: asString(pick(raw, 'status')),
    amount: (pick(raw, 'amount') as number | string | undefined) ?? 0,
  };
}

function normalizeAudience(raw: RawRecord, fallback: AdminScheduleAudience): AdminScheduleAudience {
  const value = asString(pick(raw, 'audience'), fallback);
  return value === 'business' || value === 'businesses' ? 'businesses' : 'users';
}

export function normalizeAdminSchedule(
  rawInput: RawRecord,
  audience: AdminScheduleAudience = 'users'
): AdminBillSchedule {
  const raw = rawInput ?? {};
  return {
    id: asString(pick(raw, 'id')),
    audience: normalizeAudience(raw, audience),
    userId: asString(pick(raw, 'user_id', 'userId')),
    businessId: asOptionalString(pick(raw, 'business_id', 'businessId')),
    branchId: asOptionalString(pick(raw, 'branch_id', 'branchId')),
    transactionId: asOptionalString(pick(raw, 'transaction_id', 'transactionId')),
    scheduleFrequency: asString(pick(raw, 'schedule_frequency', 'scheduleFrequency')),
    customDays: asNumber(pick(raw, 'custom_days', 'customDays')) ?? null,
    nextPurchase: asString(pick(raw, 'next_purchase', 'nextPurchase')),
    nextRunAt: asString(pick(raw, 'next_run_at', 'nextRunAt', 'next_purchase', 'nextPurchase')),
    lastPurchase: asOptionalString(pick(raw, 'last_purchase', 'lastPurchase')),
    lastRunAt: asOptionalString(pick(raw, 'last_run_at', 'lastRunAt')),
    lastAttemptAt: asOptionalString(pick(raw, 'last_attempt_at', 'lastAttemptAt')),
    status: (asString(pick(raw, 'status'), 'active') || 'active') as AdminBillSchedule['status'],
    amount: (pick(raw, 'amount') as number | string | undefined) ?? 0,
    serviceType: (asString(pick(raw, 'service_type', 'serviceType'), 'airtime') ||
      'airtime') as AdminBillSchedule['serviceType'],
    serviceProvider: asString(pick(raw, 'service_provider', 'serviceProvider')),
    recipient: asString(pick(raw, 'recipient')),
    accountNumber: asOptionalString(pick(raw, 'account_number', 'accountNumber')),
    planId: asOptionalString(pick(raw, 'plan_id', 'planId')),
    planName: asOptionalString(pick(raw, 'plan_name', 'planName')),
    paymentMethod: asString(pick(raw, 'payment_method', 'paymentMethod'), 'wallet') || 'wallet',
    pauseReason: asOptionalString(pick(raw, 'pause_reason', 'pauseReason')),
    lastError: asOptionalString(pick(raw, 'last_error', 'lastError')),
    retryCount: asNumber(pick(raw, 'retry_count', 'retryCount')),
    maxRetries: asNumber(pick(raw, 'max_retries', 'maxRetries')),
    vendType: asOptionalString(pick(raw, 'vend_type', 'vendType')),
    phone: asOptionalString(pick(raw, 'phone')),
    isNotificationEnabled:
      pick(raw, 'is_notification_enabled', 'isNotificationEnabled') == null
        ? undefined
        : Boolean(pick(raw, 'is_notification_enabled', 'isNotificationEnabled')),
    notificationDaysBefore: asNumber(pick(raw, 'notification_days_before', 'notificationDaysBefore')),
    skippedRunCount: asNumber(pick(raw, 'skipped_run_count', 'skippedRunCount')),
    createdAt: asOptionalString(pick(raw, 'created_at', 'createdAt')) ?? undefined,
    updatedAt: asOptionalString(pick(raw, 'updated_at', 'updatedAt')) ?? undefined,
    user: normalizeUser(raw.user as RawRecord | undefined),
    business: normalizeBusiness(raw.business as RawRecord | undefined),
    branch: normalizeBranch(raw.branch as RawRecord | undefined),
    createdBy: normalizeCreatedBy(
      (raw.created_by || raw.createdBy) as RawRecord | undefined
    ),
    transaction: normalizeTransaction(raw.transaction as RawRecord | undefined),
  };
}

function emptyStats(): SchedulesListStats {
  return { total: 0, active: 0, paused: 0, failed: 0, completed: 0, cancelled: 0 };
}

export function normalizeSchedulesList(
  data: {
    schedules?: RawRecord[];
    stats?: Partial<SchedulesListStats>;
    pagination?: {
      total?: number;
      page?: number;
      limit?: number;
      total_pages?: number;
      totalPages?: number;
    };
  },
  audience: AdminScheduleAudience = 'users'
): SchedulesListData {
  const stats = { ...emptyStats(), ...(data.stats ?? {}) };
  if (!data.stats && (data.pagination?.total ?? 0) > 0) {
    stats.total = data.pagination?.total ?? 0;
  }
  return {
    schedules: (data.schedules ?? []).map((row) => normalizeAdminSchedule(row, audience)),
    stats,
    pagination: {
      total: data.pagination?.total ?? 0,
      page: data.pagination?.page ?? 1,
      limit: data.pagination?.limit ?? 20,
      totalPages: data.pagination?.total_pages ?? data.pagination?.totalPages ?? 1,
    },
  };
}

export function normalizeScheduleHistory(
  rows: Array<RawRecord>
): ScheduleHistoryItem[] {
  return rows.map((row) => ({
    id: asString(pick(row, 'id')),
    reference: asString(pick(row, 'reference')),
    orderId: asString(pick(row, 'order_id', 'orderId')),
    status: asString(pick(row, 'status')),
    amount: (pick(row, 'amount') as number | string | undefined) ?? 0,
    createdAt: asString(pick(row, 'created_at', 'createdAt')),
    completedAt: asOptionalString(pick(row, 'completed_at', 'completedAt')),
    failureReason: asOptionalString(pick(row, 'failure_reason', 'failureReason')),
  }));
}
