export type HomeAudience = 'users' | 'partners' | 'business';

export const HOME_AUDIENCE_OPTIONS: { id: HomeAudience; label: string }[] = [
  { id: 'users', label: 'Users' },
  { id: 'partners', label: 'Partners' },
  { id: 'business', label: 'Business' },
];

const STORAGE_KEY = 'admin_home_audiences';

export function readStoredHomeAudiences(): HomeAudience[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (value): value is HomeAudience =>
        value === 'users' || value === 'partners' || value === 'business'
    );
  } catch {
    return [];
  }
}

export function writeStoredHomeAudiences(audiences: HomeAudience[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(audiences));
}

export function resolveHomeAudiences(
  stored: HomeAudience[],
  allowed: HomeAudience[]
): HomeAudience[] {
  const allowedSet = new Set(allowed);
  const next = stored.filter((item) => allowedSet.has(item));
  if (next.length > 0) return next;
  if (allowed.includes('users')) return ['users'];
  return allowed.slice(0, 1);
}
