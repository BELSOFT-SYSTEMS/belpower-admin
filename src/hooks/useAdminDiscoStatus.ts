'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  checkDiscoStatuses,
  getDiscoStatusHistory,
  getDiscoStatuses,
  type DiscoStatusRecord,
} from '@/lib/adminDiscoStatus';

export function useAdminDiscoStatus(enabled: boolean) {
  const [items, setItems] = useState<DiscoStatusRecord[]>([]);
  const [history, setHistory] = useState<DiscoStatusRecord[]>([]);
  const [selectedDiscoId, setSelectedDiscoId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [isChecking, setIsChecking] = useState(false);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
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

  const loadHistory = useCallback(
    async (discoId: string) => {
      if (!enabled) return;
      setSelectedDiscoId(discoId);
      setIsHistoryLoading(true);
      try {
        setHistory(await getDiscoStatusHistory(discoId));
      } catch (err) {
        setHistory([]);
        setError(err instanceof Error ? err.message : 'Failed to load disco history');
      } finally {
        setIsHistoryLoading(false);
      }
    },
    [enabled]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    items,
    history,
    selectedDiscoId,
    isLoading,
    isChecking,
    isHistoryLoading,
    error,
    refresh,
    runCheck,
    loadHistory,
  };
}
