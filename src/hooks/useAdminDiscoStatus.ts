'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  checkDiscoStatuses,
  getDiscoStatuses,
  type DiscoStatusRecord,
} from '@/lib/adminDiscoStatus';

export function useAdminDiscoStatus(enabled: boolean) {
  const [items, setItems] = useState<DiscoStatusRecord[]>([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setItems([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      setItems(await getDiscoStatuses());
    } catch (err) {
      setItems([]);
      setError(err instanceof Error ? err.message : 'Failed to load disco status');
    } finally {
      setIsLoading(false);
    }
  }, [enabled]);

  const runCheck = useCallback(async () => {
    if (!enabled) return;
    setIsChecking(true);
    setError(null);
    try {
      setItems(await checkDiscoStatuses());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check disco status');
    } finally {
      setIsChecking(false);
    }
  }, [enabled]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    items,
    isLoading,
    isChecking,
    error,
    refresh,
    runCheck,
  };
}
