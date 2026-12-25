import type { DiscoStatusRecord } from '@/lib/adminDiscoStatus';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

function mockDisco(
  discoId: string,
  discoName: string,
  serviceType: string,
  options: Partial<DiscoStatusRecord> = {}
): DiscoStatusRecord {
  const lastChecked = options.lastChecked ?? hoursAgo(0.2);
  return {
    id: `demo-disco-${discoId.toLowerCase()}`,
    discoId,
    discoName,
    serviceType,
    status: options.status ?? true,
    lastChecked,
    successPercentage: options.successPercentage ?? 97.5,
    failurePercentage: options.failurePercentage ?? 1.2,
    pendingPercentage: options.pendingPercentage ?? 1.3,
    providerOnline: options.providerOnline ?? true,
    displayHealth: options.displayHealth ?? 'healthy',
    updatedAt: options.updatedAt ?? lastChecked,
  };
}

const DEMO_DISCO_STATUSES: DiscoStatusRecord[] = [
  mockDisco('IKEDC', 'Ikeja Electric', 'electricity', {
    successPercentage: 98.2,
    failurePercentage: 0.7,
    pendingPercentage: 1.1,
  }),
  mockDisco('EKEDC', 'Eko Electric', 'electricity', {
    successPercentage: 96.4,
    failurePercentage: 1.6,
    pendingPercentage: 2.0,
    displayHealth: 'watch',
  }),
  mockDisco('AEDC', 'Abuja Electric', 'electricity'),
  mockDisco('IBEDC', 'Ibadan Electric', 'electricity'),
  mockDisco('EEDC', 'Enugu Electric', 'electricity'),
  mockDisco('PHED', 'Port Harcourt Electric', 'electricity'),
  mockDisco('KEDCO', 'Kano Electric', 'electricity'),
  mockDisco('KAEDCO', 'Kaduna Electric', 'electricity'),
  mockDisco('JED', 'Jos Electric', 'electricity'),
  mockDisco('BEDC', 'Benin Electric', 'electricity'),
  mockDisco('MTN', 'MTN', 'mobile', {
    lastChecked: hoursAgo(0.3),
    successPercentage: 99.1,
    failurePercentage: 0.4,
    pendingPercentage: 0.5,
  }),
  mockDisco('GLO', 'Glo', 'mobile', { lastChecked: hoursAgo(0.3) }),
  mockDisco('AIRTEL', 'Airtel', 'mobile', { lastChecked: hoursAgo(0.3) }),
  mockDisco('ETISALAT', '9mobile', 'mobile', { lastChecked: hoursAgo(0.3) }),
  mockDisco('DSTV', 'DStv', 'cable', {
    status: false,
    lastChecked: hoursAgo(0.4),
    successPercentage: 94.5,
    failurePercentage: 2.5,
    pendingPercentage: 3.0,
    providerOnline: false,
    displayHealth: 'degraded',
  }),
  mockDisco('GOTV', 'GOtv', 'cable', { lastChecked: hoursAgo(0.4) }),
];

export function getMockDiscoStatuses(): DiscoStatusRecord[] {
  return DEMO_DISCO_STATUSES.map((item) => ({ ...item }));
}
