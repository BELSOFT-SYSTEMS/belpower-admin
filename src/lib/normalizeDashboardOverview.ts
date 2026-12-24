import type {
  DashboardBusinessesOps,
  DashboardCharts,
  DashboardFilters,
  DashboardFraudEvent,
  DashboardFraudSummary,
  DashboardNewUser,
  DashboardOverview,
  DashboardPartnerPendingReview,
  DashboardPartnersOps,
  DashboardRecentBusiness,
  DashboardRecentTransaction,
  DashboardStats,
} from '@/types/adminDashboard';

type RawRecord = Record<string, unknown>;

function pick<T>(raw: RawRecord, camel: string, snake: string): T | undefined {
  if (raw[camel] !== undefined && raw[camel] !== null) return raw[camel] as T;
  if (raw[snake] !== undefined && raw[snake] !== null) return raw[snake] as T;
  return undefined;
}

function pickString(raw: RawRecord, camel: string, snake: string): string | null {
  const value = pick<string>(raw, camel, snake);
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function pickBool(raw: RawRecord, camel: string, snake: string, fallback = false): boolean {
  const value = pick<boolean>(raw, camel, snake);
  return typeof value === 'boolean' ? value : fallback;
}

function pickNumber(raw: RawRecord, camel: string, snake: string, fallback = 0): number {
  const value = pick<number>(raw, camel, snake);
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function normalizeRecentTransaction(raw: RawRecord): DashboardRecentTransaction {
  return {
    id: String(pick(raw, 'id', 'id') ?? ''),
    reference: String(pick(raw, 'reference', 'reference') ?? ''),
    userId: pickString(raw, 'userId', 'user_id'),
    guestUserId: pickString(raw, 'guestUserId', 'guest_user_id'),
    userName: String(pick(raw, 'userName', 'user_name') ?? ''),
    amount: pickNumber(raw, 'amount', 'amount'),
    currency: String(pick(raw, 'currency', 'currency') ?? 'NGN'),
    status: String(pick(raw, 'status', 'status') ?? ''),
    type: String(pick(raw, 'type', 'type') ?? ''),
    paymentFor: String(pick(raw, 'paymentFor', 'payment_for') ?? ''),
    createdAt: String(pick(raw, 'createdAt', 'created_at') ?? ''),
    isInternalTestAccount: pickBool(raw, 'isInternalTestAccount', 'is_internal_test_account'),
  };
}

function normalizeNewUser(raw: RawRecord): DashboardNewUser {
  return {
    id: String(pick(raw, 'id', 'id') ?? ''),
    firstName: String(pick(raw, 'firstName', 'first_name') ?? ''),
    lastName: String(pick(raw, 'lastName', 'last_name') ?? ''),
    fullName: String(
      pick(raw, 'fullName', 'full_name') ??
        `${pick(raw, 'firstName', 'first_name') ?? ''} ${pick(raw, 'lastName', 'last_name') ?? ''}`.trim()
    ),
    email: String(pick(raw, 'email', 'email') ?? ''),
    createdAt: String(pick(raw, 'createdAt', 'created_at') ?? ''),
    isInternalTestAccount: pickBool(raw, 'isInternalTestAccount', 'is_internal_test_account'),
  };
}

function normalizeStats(raw: RawRecord | undefined): DashboardStats {
  const source = (raw ?? {}) as RawRecord;
  const totalPaymentsRaw = (pick<RawRecord>(source, 'totalPayments', 'total_payments') ??
    {}) as RawRecord;

  return {
    totalPayments: {
      visible: pickBool(totalPaymentsRaw, 'visible', 'visible'),
      amount: pickNumber(totalPaymentsRaw, 'amount', 'amount'),
      currency: String(pick(totalPaymentsRaw, 'currency', 'currency') ?? 'NGN'),
    },
    totalTransactions: pickNumber(source, 'totalTransactions', 'total_transactions'),
    activeUsers: pickNumber(source, 'activeUsers', 'active_users'),
    pendingTransactions: pickNumber(source, 'pendingTransactions', 'pending_transactions'),
  };
}

function normalizeCharts(raw: RawRecord | undefined): DashboardCharts {
  const source = (raw ?? {}) as RawRecord;
  const revenueRaw = (pick<RawRecord>(source, 'revenueOverview', 'revenue_overview') ??
    {}) as RawRecord;
  const revenueSeries = (pick<unknown[]>(revenueRaw, 'series', 'series') ?? []) as RawRecord[];

  const mapSplit = (point: RawRecord) => ({
    users: pickNumber(point, 'users', 'users'),
    partners: pickNumber(point, 'partners', 'partners'),
    business: pickNumber(point, 'business', 'business'),
  });

  const mapCountSeries = (key: string, snake: string) =>
    ((pick<unknown[]>(source, key, snake) ?? []) as RawRecord[]).map((point) => ({
      month: String(pick(point, 'month', 'month') ?? ''),
      count: pickNumber(point, 'count', 'count'),
      ...mapSplit(point),
    }));

  const selected = (pick<unknown[]>(source, 'selectedAudiences', 'selected_audiences') ??
    []) as unknown[];

  return {
    splitByAudience: pickBool(source, 'splitByAudience', 'split_by_audience'),
    selectedAudiences: selected.filter(
      (value): value is 'users' | 'partners' | 'business' =>
        value === 'users' || value === 'partners' || value === 'business'
    ),
    growthLabel: String(pick(source, 'growthLabel', 'growth_label') ?? 'User growth'),
    revenueOverview: {
      visible: pickBool(revenueRaw, 'visible', 'visible'),
      series: revenueSeries.map((point) => ({
        month: String(pick(point, 'month', 'month') ?? ''),
        amount: pickNumber(point, 'amount', 'amount'),
        ...mapSplit(point),
      })),
    },
    transactionVolume: mapCountSeries('transactionVolume', 'transaction_volume'),
    userGrowth: mapCountSeries('userGrowth', 'user_growth'),
  };
}

function normalizeFraudEvent(raw: RawRecord): DashboardFraudEvent {
  return {
    id: String(pick(raw, 'id', 'id') ?? ''),
    userId: pickString(raw, 'userId', 'user_id'),
    userEmail: pickString(raw, 'userEmail', 'user_email'),
    userName: pickString(raw, 'userName', 'user_name'),
    eventType: String(pick(raw, 'eventType', 'event_type') ?? ''),
    code: String(pick(raw, 'code', 'code') ?? ''),
    severity: String(pick(raw, 'severity', 'severity') ?? ''),
    message: String(pick(raw, 'message', 'message') ?? ''),
    amount: pickNumber(raw, 'amount', 'amount'),
    actionTaken: String(pick(raw, 'actionTaken', 'action_taken') ?? ''),
    isInternalTestAccount: pickBool(raw, 'isInternalTestAccount', 'is_internal_test_account'),
    reviewStatus: String(pick(raw, 'reviewStatus', 'review_status') ?? ''),
    createdAt: String(pick(raw, 'createdAt', 'created_at') ?? ''),
  };
}

function normalizeFraudSummary(raw: RawRecord | undefined): DashboardFraudSummary {
  const source = (raw ?? {}) as RawRecord;
  const recentRaw = (pick<unknown[]>(source, 'recent', 'recent') ?? []) as RawRecord[];

  return {
    visible: pickBool(source, 'visible', 'visible'),
    openCount: pickNumber(source, 'openCount', 'open_count'),
    criticalOpen: pickNumber(source, 'criticalOpen', 'critical_open'),
    last24h: pickNumber(source, 'last24h', 'last_24h'),
    autoSuspended24h: pickNumber(source, 'autoSuspended24h', 'auto_suspended_24h'),
    recent: recentRaw.map(normalizeFraudEvent),
  };
}

function normalizeFilters(raw: RawRecord | undefined): DashboardFilters {
  const source = (raw ?? {}) as RawRecord;

  return {
    excludeInternalTest: pickBool(source, 'excludeInternalTest', 'exclude_internal_test'),
    canToggleInternalTestExclusion: pickBool(
      source,
      'canToggleInternalTestExclusion',
      'can_toggle_internal_test_exclusion'
    ),
    canViewInternalTestUsers: pickBool(
      source,
      'canViewInternalTestUsers',
      'can_view_internal_test_users'
    ),
    canViewDeletedUsers: pickBool(source, 'canViewDeletedUsers', 'can_view_deleted_users'),
    appliedUserId: pickString(source, 'appliedUserId', 'applied_user_id'),
    audiences: ((pick<unknown[]>(source, 'audiences', 'audiences') ?? []) as unknown[]).filter(
      (value): value is 'users' | 'partners' | 'business' =>
        value === 'users' || value === 'partners' || value === 'business'
    ),
    growthLabel: String(pick(source, 'growthLabel', 'growth_label') ?? 'User growth'),
  };
}

function normalizePartnerPendingReview(raw: RawRecord): DashboardPartnerPendingReview {
  return {
    id: String(pick(raw, 'id', 'id') ?? ''),
    displayName: String(pick(raw, 'displayName', 'display_name') ?? ''),
    email: String(pick(raw, 'email', 'email') ?? ''),
    status: String(pick(raw, 'status', 'status') ?? ''),
    createdAt: String(pick(raw, 'createdAt', 'created_at') ?? ''),
  };
}

function normalizePartnersOps(raw: RawRecord | undefined): DashboardPartnersOps {
  const source = (raw ?? {}) as RawRecord;
  const recent = (pick<unknown[]>(source, 'recentPendingReviews', 'recent_pending_reviews') ??
    []) as RawRecord[];
  const pendingDepositsRaw = pick<number | null>(source, 'pendingDeposits', 'pending_deposits');

  return {
    visible: pickBool(source, 'visible', 'visible'),
    pendingReviews: pickNumber(source, 'pendingReviews', 'pending_reviews'),
    activePartners: pickNumber(source, 'activePartners', 'active_partners'),
    pendingDeposits:
      pendingDepositsRaw === undefined || pendingDepositsRaw === null
        ? null
        : pickNumber(source, 'pendingDeposits', 'pending_deposits'),
    lowBalanceCount: pickNumber(source, 'lowBalanceCount', 'low_balance_count'),
    criticalLowBalanceCount: pickNumber(
      source,
      'criticalLowBalanceCount',
      'critical_low_balance_count'
    ),
    recentPendingReviews: recent.map(normalizePartnerPendingReview),
  };
}

function normalizeRecentBusiness(raw: RawRecord): DashboardRecentBusiness {
  return {
    id: String(pick(raw, 'id', 'id') ?? ''),
    businessId: String(pick(raw, 'businessId', 'business_id') ?? ''),
    businessName: String(pick(raw, 'businessName', 'business_name') ?? ''),
    email: String(pick(raw, 'email', 'email') ?? ''),
    status: String(pick(raw, 'status', 'status') ?? ''),
    createdAt: pickString(raw, 'createdAt', 'created_at'),
  };
}

function normalizeBusinessesOps(raw: RawRecord | undefined): DashboardBusinessesOps {
  const source = (raw ?? {}) as RawRecord;
  const recent = (pick<unknown[]>(source, 'recent', 'recent') ?? []) as RawRecord[];

  return {
    visible: pickBool(source, 'visible', 'visible'),
    total: pickNumber(source, 'total', 'total'),
    active: pickNumber(source, 'active', 'active'),
    suspended: pickNumber(source, 'suspended', 'suspended'),
    inactive: pickNumber(source, 'inactive', 'inactive'),
    recent: recent.map(normalizeRecentBusiness),
  };
}

export function normalizeDashboardOverview(raw: RawRecord): DashboardOverview {
  const recentTransactions = (pick<unknown[]>(raw, 'recentTransactions', 'recent_transactions') ??
    []) as RawRecord[];
  const newUsers = (pick<unknown[]>(raw, 'newUsers', 'new_users') ?? []) as RawRecord[];

  return {
    stats: normalizeStats(pick<RawRecord>(raw, 'stats', 'stats')),
    recentTransactions: recentTransactions.map(normalizeRecentTransaction),
    newUsers: newUsers.map(normalizeNewUser),
    charts: normalizeCharts(pick<RawRecord>(raw, 'charts', 'charts')),
    filters: normalizeFilters(pick<RawRecord>(raw, 'filters', 'filters')),
    fraudSummary: normalizeFraudSummary(
      pick<RawRecord>(raw, 'fraudSummary', 'fraud_summary')
    ),
    partnersOps: normalizePartnersOps(pick<RawRecord>(raw, 'partnersOps', 'partners_ops')),
    businessesOps: normalizeBusinessesOps(
      pick<RawRecord>(raw, 'businessesOps', 'businesses_ops')
    ),
    generatedAt: String(pick(raw, 'generatedAt', 'generated_at') ?? ''),
  };
}
