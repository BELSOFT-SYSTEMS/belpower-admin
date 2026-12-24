'use client';

import { useCallback, useEffect, useState } from 'react';
import { getUserSessionsForUser } from '@/lib/adminUserSessions';
import type { AdminUserSession } from '@/types/adminUserDetail';

export function useAdminUserSessions(userId: string, enabled: boolean) {
  const [sessions, setSessions] = useState<AdminUserSession[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled || !userId) {
      setSessions([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await getUserSessionsForUser(userId);
      setSessions(result);
    } catch (err) {
      setSessions([]);
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setIsLoading(false);
    }
  }, [enabled, userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { sessions, isLoading, error, refresh };
}
