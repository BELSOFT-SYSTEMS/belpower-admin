import type {
  AdminBillSchedule,
  ScheduleHistoryItem,
  SchedulesListData,
  SchedulesListParams,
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

const DEMO_SCHEDULES: AdminBillSchedule[] = [
  {
    id: 'demo-schedule-001',
    userId: 'demo-user-001',
    scheduleFrequency: 'monthly',
    nextPurchase: hoursFromNow(48),
    nextRunAt: hoursFromNow(48),
    status: 'active',
    amount: 15000,
    serviceType: 'electricity',
    serviceProvider: 'IKEDC',
    recipient: '45001234567',
    paymentMethod: 'wallet',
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
    pauseReason: 'Paused by admin',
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
    userId: 'demo-user-003',
    scheduleFrequency: 'monthly',
    nextPurchase: hoursFromNow(72),
    nextRunAt: hoursFromNow(72),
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

function findSchedule(scheduleId: string): AdminBillSchedule {
  const schedule = DEMO_SCHEDULES.find((item) => item.id === scheduleId);
  if (!schedule) {
    throw new Error('Schedule not found');
  }
  return schedule;
}

export function getMockSchedulesList(params: SchedulesListParams = {}): SchedulesListData {
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const search = params.search?.trim().toLowerCase() ?? '';
  let filtered = [...DEMO_SCHEDULES];

  if (params.status) {
    filtered = filtered.filter((item) => item.status === params.status);
  }
  if (params.serviceType) {
    filtered = filtered.filter((item) => item.serviceType === params.serviceType);
  }
  if (params.userId?.trim()) {
    filtered = filtered.filter((item) => item.userId === params.userId);
  }
  if (search) {
    filtered = filtered.filter((item) =>
      [
        item.id,
        item.recipient,
        item.serviceProvider,
        item.user?.email,
        item.user?.firstName,
        item.user?.lastName,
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
    pagination: { total, page, limit, totalPages },
  };
}

export function getMockScheduleDetail(scheduleId: string): AdminBillSchedule {
  return clone(findSchedule(scheduleId));
}

export function getMockScheduleHistory(scheduleId: string): ScheduleHistoryItem[] {
  findSchedule(scheduleId);
  return clone(DEMO_HISTORY[scheduleId] ?? []);
}

export function mockPauseSchedule(scheduleId: string): AdminBillSchedule {
  const schedule = findSchedule(scheduleId);
  schedule.status = 'paused';
  schedule.pauseReason = 'Paused by admin';
  schedule.updatedAt = new Date().toISOString();
  return clone(schedule);
}

export function mockResumeSchedule(scheduleId: string): AdminBillSchedule {
  const schedule = findSchedule(scheduleId);
  schedule.status = 'active';
  schedule.pauseReason = null;
  schedule.updatedAt = new Date().toISOString();
  return clone(schedule);
}

export function mockCancelSchedule(scheduleId: string): void {
  const schedule = findSchedule(scheduleId);
  schedule.status = 'cancelled';
  schedule.updatedAt = new Date().toISOString();
}
