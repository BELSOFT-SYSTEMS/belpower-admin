export type ProviderHealth = 'healthy' | 'watch' | 'degraded' | 'offline';

export type ProviderVertical = 'ELECTRICITY' | 'DATA' | 'TV' | 'VTU' | string;

export type ReliabilityProvider = {
  vertical: ProviderVertical;
  verticalLabel: string;
  discoCode: string;
  displayName: string;
  successPercentage: number;
  pendingPercentage: number;
  failurePercentage: number;
  providerOnline: boolean;
  health: ProviderHealth;
};

export type ReliabilitySummary = {
  healthy: number;
  watch: number;
  degraded: number;
  offline: number;
  total: number;
};

export type NetworkAvailabilityCause = 'none' | 'platform' | 'upstream';

export type NetworkAvailability = {
  name: string;
  health: ProviderHealth;
  healthLabel: string;
  availabilityPercentage: number | null;
  successPercentage: number | null;
  failurePercentage: number | null;
  pendingPercentage: number;
  windowMinutes: number;
  windowStartedAt: string;
  windowEndedAt: string;
  sampleSize: number;
  decided: number;
  completed: number;
  failed: number;
  pending: number;
  excluded: number;
  lowVolume: boolean;
  platformGate: {
    ok: boolean;
    database: boolean;
    purchasesEnabled: boolean;
    buyPowerReachable: boolean;
  };
  cause: NetworkAvailabilityCause;
  causeLabel: string;
  lastUpdated: string;
  lastStableHealth: ProviderHealth;
};

export type ServiceReliabilityData = {
  providers: ReliabilityProvider[];
  summary: ReliabilitySummary;
  fetchedAt: string;
  providersUnavailable?: boolean;
  networkAvailability?: NetworkAvailability | null;
};

export type ReliabilityFilter =
  | 'ALL'
  | 'ELECTRICITY'
  | 'DATA'
  | 'TV'
  | 'VTU';
