import type { DiscoStatusRecord } from '@/lib/adminDiscoStatus';

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

const DEMO_DISCO_STATUSES: DiscoStatusRecord[] = [
  {
    id: 'demo-disco-ikedc',
    discoId: 'IKEDC',
    discoName: 'Ikeja Electric',
    serviceType: 'electricity',
    status: true,
    lastChecked: hoursAgo(0.2),
    successPercentage: 98.2,
    failurePercentage: 0.7,
    pendingPercentage: 1.1,
    providerOnline: true,
    displayHealth: 'healthy',
    updatedAt: hoursAgo(0.2),
  },
  {
    id: 'demo-disco-ekedc',
    discoId: 'EKEDC',
    discoName: 'Eko Electric',
    serviceType: 'electricity',
    status: true,
    lastChecked: hoursAgo(0.2),
    successPercentage: 96.4,
    failurePercentage: 1.6,
    pendingPercentage: 2.0,
    providerOnline: true,
    displayHealth: 'watch',
    updatedAt: hoursAgo(0.2),
  },
  {
    id: 'demo-disco-mtn',
    discoId: 'MTN',
    discoName: 'MTN',
    serviceType: 'mobile',
    status: true,
    lastChecked: hoursAgo(0.3),
    successPercentage: 99.1,
    failurePercentage: 0.4,
    pendingPercentage: 0.5,
    providerOnline: true,
    displayHealth: 'healthy',
    updatedAt: hoursAgo(0.3),
  },
  {
    id: 'demo-disco-dstv',
    discoId: 'DSTV',
    discoName: 'DStv',
    serviceType: 'cable',
    status: false,
    lastChecked: hoursAgo(0.4),
    successPercentage: 94.5,
    failurePercentage: 2.5,
    pendingPercentage: 3.0,
    providerOnline: false,
    displayHealth: 'degraded',
    updatedAt: hoursAgo(0.4),
  },
];

export function getMockDiscoStatuses(): DiscoStatusRecord[] {
  return DEMO_DISCO_STATUSES.map((item) => ({ ...item }));
}

export function getMockDiscoStatusHistory(discoId: string): DiscoStatusRecord[] {
  const current = DEMO_DISCO_STATUSES.find(
    (item) => item.discoId.toLowerCase() === discoId.toLowerCase()
  );
  if (!current) return [];
  return [
    { ...current },
    {
      ...current,
      id: `${current.id}-prev`,
      lastChecked: hoursAgo(6),
      updatedAt: hoursAgo(6),
      successPercentage:
        current.successPercentage != null ? Math.max(current.successPercentage - 1.4, 0) : null,
    },
  ];
}
