export type AnalyticsAudience = 'users' | 'partners' | 'business';

export type AnalyticsScopeFlags = {
  includeDeletedUsers: boolean;
  includeUsers: boolean;
  includePartners: boolean;
  includeBusinesses: boolean;
  excludeRefundedOriginals: boolean;
};

export type AnalyticsDeltaMetric = {
  value: number;
  previous?: number;
  deltaPct?: number | null;
  feeTxs?: number;
  count?: number;
  allTime?: number;
  allTimeCount?: number;
  /** Live unspent commission balance (BuyPower card main). */
  balance?: number;
  /** Period earned commissions (feeds combined profit). */
  period?: number;
  periodCount?: number;
  periodDeltaPct?: number | null;
};

export type BuyPowerBalanceKpi = {
  value: number | null;
  currency: string;
  lastUpdated: string | null;
  status: {
    level: 'healthy' | 'warning' | 'critical';
    label: string;
    className: string;
  };
  thresholds: {
    healthyMin: number;
    warningMin: number;
  };
  /** Wallet float inferred at the selected start date from ledger balance_before/after. */
  atStartDate?: {
    amount: number;
    asOf?: string | Date | null;
    source?: string;
    startDate?: string;
  } | null;
};

export type TransferTopupKpi = {
  available: boolean;
  count?: number;
  total?: number;
  types?: string[];
};

export type RefundedOriginalsKpi = {
  count: number;
  gmv: number;
};

export type AnalyticsAudienceBreakdown = {
  audience: AnalyticsAudience;
  completedPurchases: number;
  feeBearingGmv: number;
  serviceCharges: number;
  totalAccounts: number;
  newAccounts: number;
  activeAccounts: number;
};

export type AnalyticsMonthlyRow = {
  month: string;
  txs: number;
  feeTxs: number;
  purchaseGmv: number;
  feeGmv: number;
  sc: number;
  commission: number;
  combined: number;
  margin: number;
  deltas?: {
    txs?: number | null;
    feeGmv?: number | null;
    sc?: number | null;
    commission?: number | null;
    combined?: number | null;
  };
};

export type AnalyticsChartPoint = {
  month: string;
  value: number;
  total?: number;
  users?: number;
  partners?: number;
  business?: number;
};

export type AnalyticsGrowthPoint = {
  month: string;
  newUsers: number;
  cumulativeUsers: number;
  users?: number;
  partners?: number;
  business?: number;
  usersCumulative?: number;
  partnersCumulative?: number;
  businessCumulative?: number;
};

export type AnalyticsReport = {
  period: { start: string; end: string };
  scope: {
    includeDeletedUsers?: boolean;
    includeUsers?: boolean;
    includePartners?: boolean;
    includeBusinesses?: boolean;
    excludeRefundedOriginals?: boolean;
    excludeInternalTest?: boolean;
    excludeUsers?: boolean;
    excludePartners: boolean;
    excludeBusinesses: boolean;
    excludeDeletedUsers: boolean;
    includeGuests?: boolean;
    audiences?: AnalyticsAudience[];
    audienceSlug?: string;
    combined?: boolean;
    growthLabel?: string;
    note?: string;
  };
  filters?: {
    excludeInternalTest?: boolean;
    canToggleInternalTestExclusion?: boolean;
  };
  kpis: {
    completedPurchases: AnalyticsDeltaMetric;
    feeBearingGmv: AnalyticsDeltaMetric;
    serviceCharges: AnalyticsDeltaMetric;
    buyPowerCommissions: AnalyticsDeltaMetric;
    combinedProfit: AnalyticsDeltaMetric;
    profitMargin: AnalyticsDeltaMetric;
    buyPowerWalletBalance: BuyPowerBalanceKpi;
    transferTopup: TransferTopupKpi;
    refundedOriginals?: RefundedOriginalsKpi;
    totalUsers: { value: number };
    newUsers: { value: number };
    activeBuyers: { value: number };
    audienceBreakdown?: AnalyticsAudienceBreakdown[];
  };
  charts: {
    splitByAudience?: boolean;
    selectedAudiences?: AnalyticsAudience[];
    growthLabel?: string;
    feeGmvByMonth: AnalyticsChartPoint[];
    combinedProfitByMonth: { month: string; value: number }[];
    purchasesByMonth: AnalyticsChartPoint[];
    scVsCommissionByMonth: { month: string; sc: number; commission: number }[];
    transactionVolumeByMonth: AnalyticsChartPoint[];
    profitMix: { key: string; label: string; value: number }[];
    paymentForMix: { paymentFor: string; count: number; gmv: number }[];
    userGrowth: AnalyticsGrowthPoint[];
  };
  monthly: AnalyticsMonthlyRow[];
  ledger: {
    rowCount: number;
    lastSyncedAt: string | null;
    lastOccurredAt: string | null;
    topupsAvailable: boolean;
    topupTypes: string[];
    ensure?: {
      skipped?: boolean;
      reason?: string;
      needsFullSync?: boolean;
      error?: string;
      mode?: string;
    };
  };
  generatedAt: string;
};

export const DEFAULT_ANALYTICS_SCOPE: AnalyticsScopeFlags = {
  includeDeletedUsers: false,
  includeUsers: true,
  includePartners: true,
  includeBusinesses: true,
  excludeRefundedOriginals: false,
};
