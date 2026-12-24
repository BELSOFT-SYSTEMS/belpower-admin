export type DashboardStatAmount = {
  visible: boolean;
  amount: number;
  currency: string;
};

export type DashboardStats = {
  totalPayments: DashboardStatAmount;
  totalTransactions: number;
  activeUsers: number;
  pendingTransactions: number;
};

export type DashboardRecentTransaction = {
  id: string;
  reference: string;
  userId: string | null;
  guestUserId: string | null;
  userName: string;
  amount: number;
  currency: string;
  status: string;
  type: string;
  paymentFor: string;
  createdAt: string;
  isInternalTestAccount?: boolean;
};

export type DashboardNewUser = {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  createdAt: string;
  isInternalTestAccount?: boolean;
};

export type DashboardAudience = 'users' | 'partners' | 'business';

export type DashboardFilters = {
  excludeInternalTest: boolean;
  canToggleInternalTestExclusion: boolean;
  canViewInternalTestUsers: boolean;
  canViewDeletedUsers: boolean;
  appliedUserId: string | null;
  audiences?: DashboardAudience[];
  growthLabel?: string;
};

export type DashboardFraudSummary = {
  visible: boolean;
  openCount?: number;
  criticalOpen?: number;
  last24h?: number;
  autoSuspended24h?: number;
  recent?: DashboardFraudEvent[];
};

export type DashboardFraudEvent = {
  id: string;
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  eventType: string;
  code: string;
  severity: string;
  message: string;
  amount: number | null;
  actionTaken: string;
  isInternalTestAccount: boolean;
  reviewStatus: string;
  createdAt: string;
};

export type DashboardRevenuePoint = {
  month: string;
  amount: number;
  users?: number;
  partners?: number;
  business?: number;
};

export type DashboardCountPoint = {
  month: string;
  count: number;
  users?: number;
  partners?: number;
  business?: number;
};

export type DashboardCharts = {
  splitByAudience?: boolean;
  selectedAudiences?: DashboardAudience[];
  growthLabel?: string;
  revenueOverview: {
    visible: boolean;
    series: DashboardRevenuePoint[];
  };
  transactionVolume: DashboardCountPoint[];
  userGrowth: DashboardCountPoint[];
};

export type DashboardPartnerPendingReview = {
  id: string;
  displayName: string;
  email: string;
  status: string;
  createdAt: string;
};

export type DashboardPartnersOps = {
  visible: boolean;
  pendingReviews?: number;
  activePartners?: number;
  pendingDeposits?: number | null;
  lowBalanceCount?: number;
  criticalLowBalanceCount?: number;
  recentPendingReviews?: DashboardPartnerPendingReview[];
};

export type DashboardRecentBusiness = {
  id: string;
  businessId: string;
  businessName: string;
  email: string;
  status: string;
  createdAt: string | null;
};

export type DashboardBusinessesOps = {
  visible: boolean;
  total?: number;
  active?: number;
  suspended?: number;
  inactive?: number;
  recent?: DashboardRecentBusiness[];
};

export type DashboardOverview = {
  stats: DashboardStats;
  recentTransactions: DashboardRecentTransaction[];
  newUsers: DashboardNewUser[];
  charts: DashboardCharts;
  filters: DashboardFilters;
  fraudSummary?: DashboardFraudSummary;
  partnersOps?: DashboardPartnersOps;
  businessesOps?: DashboardBusinessesOps;
  generatedAt: string;
};

export type DashboardChartPoint = {
  label: string;
  period: string;
  value: number;
  users?: number;
  partners?: number;
  business?: number;
};

export type DashboardOverviewParams = {
  months?: number;
  recentLimit?: number;
  userId?: string;
  audiences?: DashboardAudience[];
};
