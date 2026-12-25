export type AdminScheduleStatus =
  | 'active'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type AdminScheduleServiceType = 'airtime' | 'data' | 'electricity' | 'cable' | 'other';

export type AdminScheduleAudience = 'users' | 'businesses';

export interface AdminScheduleUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
}

export interface AdminScheduleBusiness {
  id: string;
  businessId: string;
  businessName: string;
  email: string;
  phone: string;
}

export interface AdminScheduleBranch {
  id: string;
  name: string;
  code?: string | null;
}

export interface AdminScheduleCreatedBy {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface AdminScheduleTransaction {
  id: string;
  reference: string;
  orderId: string;
  status: string;
  amount: number | string;
}

export interface AdminBillSchedule {
  id: string;
  audience: AdminScheduleAudience;
  userId?: string;
  businessId?: string | null;
  branchId?: string | null;
  transactionId?: string | null;
  scheduleFrequency: string;
  customDays?: number | null;
  nextPurchase: string;
  nextRunAt: string;
  lastPurchase?: string | null;
  lastRunAt?: string | null;
  lastAttemptAt?: string | null;
  status: AdminScheduleStatus;
  amount: number | string;
  serviceType: AdminScheduleServiceType;
  serviceProvider: string;
  recipient: string;
  accountNumber?: string | null;
  planId?: string | null;
  planName?: string | null;
  paymentMethod: string;
  pauseReason?: string | null;
  lastError?: string | null;
  retryCount?: number;
  maxRetries?: number;
  vendType?: string | null;
  phone?: string | null;
  isNotificationEnabled?: boolean;
  notificationDaysBefore?: number;
  skippedRunCount?: number;
  createdAt?: string;
  updatedAt?: string;
  user?: AdminScheduleUser;
  business?: AdminScheduleBusiness;
  branch?: AdminScheduleBranch;
  createdBy?: AdminScheduleCreatedBy;
  transaction?: AdminScheduleTransaction;
}

export interface SchedulesListPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SchedulesListStats {
  total: number;
  active: number;
  paused: number;
  failed: number;
  completed: number;
  cancelled: number;
}

export interface SchedulesListData {
  schedules: AdminBillSchedule[];
  pagination: SchedulesListPagination;
  stats: SchedulesListStats;
}

export interface SchedulesListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  serviceType?: string;
  frequency?: string;
  userId?: string;
  businessId?: string;
  audience?: AdminScheduleAudience;
}

export interface ScheduleHistoryItem {
  id: string;
  reference: string;
  orderId: string;
  status: string;
  amount: number | string;
  createdAt: string;
  completedAt?: string | null;
  failureReason?: string | null;
}
