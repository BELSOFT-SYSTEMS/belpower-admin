import type {
  AdminBillSchedule,
  AdminScheduleAudience,
  ScheduleHistoryItem,
  SchedulesListData,
  SchedulesListParams,
  SchedulesListStats,
} from '@/types/adminSchedules';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const DEMO_USER_SCHEDULES: AdminBillSchedule[] = [
  {
    id: 'demo-schedule-001',
    audience: 'users',
    userId: 'demo-user-001',
    scheduleFrequency: 'monthly',
    nextPurchase: hoursFromNow(48),
    nextRunAt: hoursFromNow(48),
    lastPurchase: hoursAgo(720),
    lastRunAt: hoursAgo(719),
    status: 'active',
    amount: 15000,
    serviceType: 'electricity',
    serviceProvider: 'IKEDC',
    recipient: '45001234567',
    paymentMethod: 'wallet',
    retryCount: 0,
    maxRetries: 3,
    isNotificationEnabled: true,
    notificationDaysBefore: 1,
    createdAt: hoursAgo(240),
    updatedAt: hoursAgo(12),
    user: {
      id: 'demo-user-001',
      email: 'ada.okafor@example.com',
      firstName: 'Ada',
      lastName: 'Okafor',
      phone: '08031234567',
    },
  },
  {
    id: 'demo-schedule-002',
    audience: 'users',
    userId: 'demo-user-002',
    scheduleFrequency: 'weekly',
    nextPurchase: hoursFromNow(20),
    nextRunAt: hoursFromNow(20),
    status: 'paused',
    amount: 2000,
    serviceType: 'airtime',
    serviceProvider: 'MTN',
    recipient: '08059876543',
    paymentMethod: 'wallet',
    pauseReason: 'admin_paused',
    retryCount: 0,
    maxRetries: 3,
    createdAt: hoursAgo(90),
    updatedAt: hoursAgo(4),
    user: {
      id: 'demo-user-002',
      email: 'chidi.nwosu@example.com',
      firstName: 'Chidi',
      lastName: 'Nwosu',
      phone: '08059876543',
    },
  },
  {
    id: 'demo-schedule-003',
    audience: 'users',
    userId: 'demo-user-003',
    scheduleFrequency: 'monthly',
    nextPurchase: hoursFromNow(6),
    nextRunAt: hoursFromNow(6),
    status: 'failed',
    amount: 8500,
    serviceType: 'data',
    serviceProvider: 'AIRTEL',
    recipient: '08021112233',
    planName: '10GB Monthly',
    paymentMethod: 'wallet',
    lastError: 'Insufficient wallet balance',
    retryCount: 2,
    maxRetries: 3,
    createdAt: hoursAgo(400),
    updatedAt: hoursAgo(8),
    user: {
      id: 'demo-user-003',
      email: 'fatima.bello@example.com',
      firstName: 'Fatima',
      lastName: 'Bello',
      phone: '08021112233',
    },
  },
  {
    id: 'demo-schedule-004',
    audience: 'users',
    userId: 'demo-user-004',
    scheduleFrequency: 'monthly',
    nextPurchase: hoursAgo(24),
    nextRunAt: hoursAgo(24),
    status: 'cancelled',
    amount: 6500,
    serviceType: 'cable',
    serviceProvider: 'DSTV',
    recipient: '7012345678',
    planName: 'Compact',
    paymentMethod: 'wallet',
    createdAt: hoursAgo(800),
    updatedAt: hoursAgo(30),
    user: {
      id: 'demo-user-004',
      email: 'emeka.adeyemi@example.com',
      firstName: 'Emeka',
      lastName: 'Adeyemi',
      phone: '08037778899',
    },
  },
];

const DEMO_BUSINESS_SCHEDULES: AdminBillSchedule[] = [
  {
    id: 'demo-biz-schedule-001',
    audience: 'businesses',
    businessId: 'demo-business-1',
    branchId: 'demo-business-1-branch-2',
    scheduleFrequency: 'monthly',
    nextPurchase: hoursFromNow(36),
    nextRunAt: hoursFromNow(36),
    status: 'active',
    amount: 25000,
    serviceType: 'electricity',
    serviceProvider: 'IKEDC',
    recipient: '45009876543',
    vendType: 'prepaid',
    paymentMethod: 'wallet',
    retryCount: 0,
    maxRetries: 3,
    createdAt: hoursAgo(120),
    updatedAt: hoursAgo(6),
    business: {
      id: 'demo-business-1',
      businessId: 'BIZ-1001',
      businessName: 'Northwind Utilities',
      email: 'finance@northwind.example',
      phone: '08031110001',
    },
    branch: {
      id: 'demo-business-1-branch-2',
      name: 'Ikeja branch',
      code: 'IKJ',
    },
    createdBy: {
      id: 'demo-business-1-user-1',
      firstName: 'Demo',
      lastName: 'Admin',
      email: 'finance@northwind.example',
    },
  },
  {
    id: 'demo-biz-schedule-002',
    audience: 'businesses',
    businessId: 'demo-business-2',
    scheduleFrequency: 'weekly',
    nextPurchase: hoursFromNow(12),
    nextRunAt: hoursFromNow(12),
    status: 'paused',
    amount: 5000,
    serviceType: 'data',
    serviceProvider: 'MTN',
    recipient: '08032220002',
    planName: '20GB Weekly',
    paymentMethod: 'wallet',
    pauseReason: 'user_paused',
    retryCount: 0,
    maxRetries: 3,
    createdAt: hoursAgo(80),
    updatedAt: hoursAgo(10),
    business: {
      id: 'demo-business-2',
      businessId: 'BIZ-1002',
      businessName: 'Cedar Estate Managers',
      email: 'ops@cedarestate.example',
      phone: '08032220002',
    },
    createdBy: {
      id: 'demo-business-2-user-1',
      firstName: 'Demo',
      lastName: 'Admin',
      email: 'ops@cedarestate.example',
    },
  },
];

const DEMO_HISTORY: Record<string, ScheduleHistoryItem[]> = {
  'demo-schedule-001': [
    {
      id: 'demo-schedule-hist-001',
      reference: 'SCH-DEMO-1001',
      orderId: 'ORD-DEMO-1001',
      status: 'completed',
      amount: 15000,
      createdAt: hoursAgo(720),
      completedAt: hoursAgo(719),
    },
  ],
  'demo-schedule-003': [
    {
      id: 'demo-schedule-hist-003',
      reference: 'SCH-DEMO-1003',
      orderId: 'ORD-DEMO-1003',
      status: 'failed',
      amount: 8500,
      createdAt: hoursAgo(8),
      failureReason: 'Insufficient wallet balance',
    },
  ],
};

function schedulesFor(audience: AdminScheduleAudience = 'users'): AdminBillSchedule[] {
  return audience === 'businesses' ? DEMO_BUSINESS_SCHEDULES : DEMO_USER_SCHEDULES;
}

function findSchedule(scheduleId: string, audience: AdminScheduleAudience = 'users'): AdminBillSchedule {
  const schedule = schedulesFor(audience).find((item) => item.id === scheduleId);
  if (!schedule) {
    throw new Error('Schedule not found');
  }
  return schedule;
}

function statsFor(items: AdminBillSchedule[]): SchedulesListStats {
  return items.reduce<SchedulesListStats>(
    (stats, item) => {
      stats.total += 1;
      stats[item.status] += 1;
      return stats;
    },
    { total: 0, active: 0, paused: 0, failed: 0, completed: 0, cancelled: 0 }
  );
}

export function getMockSchedulesList(params: SchedulesListParams = {}): SchedulesListData {
  const audience = params.audience ?? 'users';
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const search = params.search?.trim().toLowerCase() ?? '';
  const scoped = schedulesFor(audience).filter((item) => {
    if (params.userId?.trim() && item.userId !== params.userId) return false;
    if (params.businessId?.trim() && item.businessId !== params.businessId) return false;
    return true;
  });

  let filtered = [...scoped];
  if (params.status) {
    filtered = filtered.filter((item) => item.status === params.status);
  }
  if (params.serviceType) {
    filtered = filtered.filter((item) => item.serviceType === params.serviceType);
  }
  if (params.frequency) {
    filtered = filtered.filter((item) => item.scheduleFrequency === params.frequency);
  }
  if (search) {
    filtered = filtered.filter((item) =>
      [
        item.id,
        item.recipient,
        item.serviceProvider,
        item.planName,
        item.user?.email,
        item.user?.firstName,
        item.user?.lastName,
        item.user?.phone,
        item.business?.businessName,
        item.business?.businessId,
        item.business?.email,
        item.branch?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(search)
    );
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit) || 1);
  const start = (page - 1) * limit;

  return {
    schedules: clone(filtered.slice(start, start + limit)),
    stats: statsFor(scoped),
    pagination: { total, page, limit, totalPages },
  };
}

export function getMockScheduleDetail(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): AdminBillSchedule {
  return clone(findSchedule(scheduleId, audience));
}

export function getMockScheduleHistory(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): ScheduleHistoryItem[] {
  findSchedule(scheduleId, audience);
  return clone(DEMO_HISTORY[scheduleId] ?? []);
}

export function mockPauseSchedule(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): AdminBillSchedule {
  const schedule = findSchedule(scheduleId, audience);
  schedule.status = 'paused';
  schedule.pauseReason = 'admin_paused';
  schedule.updatedAt = new Date().toISOString();
  return clone(schedule);
}

export function mockResumeSchedule(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): AdminBillSchedule {
  const schedule = findSchedule(scheduleId, audience);
  schedule.status = 'active';
  schedule.pauseReason = null;
  schedule.updatedAt = new Date().toISOString();
  return clone(schedule);
}

export function mockCancelSchedule(
  scheduleId: string,
  audience: AdminScheduleAudience = 'users'
): void {
  const schedule = findSchedule(scheduleId, audience);
  schedule.status = 'cancelled';
  schedule.updatedAt = new Date().toISOString();
}
