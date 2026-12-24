'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getMockAudienceOptions,
  getMockNotificationHistory,
  getMockNotificationStats,
  getMockNotificationTemplates,
  getMockNotificationBusinesses,
  getMockNotificationPartners,
  getMockNotificationUsers,
} from '@/data/adminDemoMocks';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import { useAdminAnalytics } from '@/context/AdminAnalyticsContext';
import {
  estimateBusinessNotificationAudience,
  estimateNotificationAudience,
  estimatePartnerNotificationAudience,
  getAudienceOptions,
  getNotificationHistory,
  getNotificationStats,
  getNotificationTemplates,
  searchNotificationBusinesses,
  searchNotificationPartners,
  searchNotificationUsers,
  sendBusinessNotificationCampaign,
  sendNotificationCampaign,
  sendPartnerNotificationCampaign,
  type NotificationBusinessOption,
  type NotificationPartnerOption,
  type NotificationUserOption,
} from '@/lib/adminNotifications';
import type {
  NotificationAudience,
  NotificationStats,
  NotificationTemplate,
  SendBusinessNotificationPayload,
  SendNotificationPayload,
  SendPartnerNotificationPayload,
  SentNotification,
} from '@/types/adminNotifications';
import type { NotificationProviderOption } from '@/types/adminNotifications';

type HistoryPagination = {
  total: number;
  page: number;
  total_pages: number;
  limit: number;
};

type UseAdminNotificationsOptions = {
  canViewHistory: boolean;
  historyScope: 'mine' | 'all';
  historyPage?: number;
  historyLimit?: number;
};

const DEFAULT_HISTORY_PAGINATION: HistoryPagination = {
  total: 0,
  page: 1,
  total_pages: 1,
  limit: 20,
};

export function useAdminNotifications({
  canViewHistory,
  historyScope,
  historyPage = 1,
  historyLimit = 20,
}: UseAdminNotificationsOptions) {
  const { refreshKey } = useAdminAnalytics();
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [providers, setProviders] = useState<NotificationProviderOption[]>([]);
  const [history, setHistory] = useState<SentNotification[]>([]);
  const [historyPagination, setHistoryPagination] = useState<HistoryPagination>(
    DEFAULT_HISTORY_PAGINATION
  );
  const [stats, setStats] = useState<NotificationStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEstimating, setIsEstimating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    if (!canViewHistory) {
      setHistory([]);
      setHistoryPagination(DEFAULT_HISTORY_PAGINATION);
      setStats(null);
      return;
    }

    if (getAdminDemoMode()) {
      const mock = getMockNotificationHistory(historyPage, historyLimit);
      setHistory(mock.history);
      setHistoryPagination(mock.pagination);
      setStats(getMockNotificationStats(historyScope));
      return;
    }

    const [historyData, statsData] = await Promise.all([
      getNotificationHistory({
        scope: historyScope,
        page: historyPage,
        limit: historyLimit,
      }),
      getNotificationStats(historyScope),
    ]);
    setHistory(historyData.history);
    setHistoryPagination(historyData.pagination);
    setStats(statsData);
  }, [canViewHistory, historyLimit, historyPage, historyScope]);

  const loadBaseData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (getAdminDemoMode()) {
        const audienceData = getMockAudienceOptions();
        setTemplates(getMockNotificationTemplates());
        setStates(audienceData.states);
        setProviders(audienceData.providers);
        await loadHistory();
        return;
      }

      const [templateData, audienceData] = await Promise.all([
        getNotificationTemplates(),
        getAudienceOptions(),
      ]);

      setTemplates(templateData);
      setStates(audienceData.states);
      setProviders(audienceData.providers);
      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, [loadHistory, refreshKey]);

  useEffect(() => {
    loadBaseData();
  }, [loadBaseData]);

  const refreshHistory = useCallback(async () => {
    if (!canViewHistory) return;
    await loadHistory();
  }, [canViewHistory, loadHistory]);

  const estimateAudience = useCallback(async (payload: SendNotificationPayload) => {
    setIsEstimating(true);
    try {
      if (getAdminDemoMode()) {
        return { count: 1840, label: 'Estimated demo audience' };
      }
      return await estimateNotificationAudience(payload);
    } finally {
      setIsEstimating(false);
    }
  }, []);

  const estimatePartnerAudience = useCallback(
    async (payload: Pick<SendPartnerNotificationPayload, 'audience' | 'partner_id' | 'partner_ids'>) => {
      setIsEstimating(true);
      try {
        if (getAdminDemoMode()) {
          const partners = getMockNotificationPartners('');
          if (payload.audience === 'single_partner') {
            return {
              count: payload.partner_id ? 1 : 0,
              label: payload.partner_id ? 'Selected partner' : 'No partner audience selected',
            };
          }
          if (payload.audience === 'selected_partners') {
            const count = payload.partner_ids?.length ?? 0;
            return {
              count,
              label: count ? `${count} partners selected` : 'No partner audience selected',
            };
          }
          return { count: partners.length, label: 'All active partners' };
        }
        return await estimatePartnerNotificationAudience(payload);
      } finally {
        setIsEstimating(false);
      }
    },
    []
  );

  const estimateBusinessAudience = useCallback(
    async (
      payload: Pick<SendBusinessNotificationPayload, 'audience' | 'business_id' | 'business_ids'>
    ) => {
      setIsEstimating(true);
      try {
        if (getAdminDemoMode()) {
          const businesses = getMockNotificationBusinesses('');
          if (payload.audience === 'single_business') {
            return {
              count: payload.business_id ? 1 : 0,
              label: payload.business_id ? 'Selected business' : 'No business audience selected',
            };
          }
          if (payload.audience === 'selected_businesses') {
            const count = payload.business_ids?.length ?? 0;
            return {
              count,
              label: count ? `${count} businesses selected` : 'No business audience selected',
            };
          }
          return { count: businesses.length, label: 'All active businesses' };
        }
        return await estimateBusinessNotificationAudience(payload);
      } finally {
        setIsEstimating(false);
      }
    },
    []
  );

  const sendCampaign = useCallback(
    async (payload: SendNotificationPayload) => {
      setIsSending(true);
      setError(null);
      try {
        if (getAdminDemoMode()) {
          const template = getMockNotificationTemplates().find(
            (item) => item.id === payload.template_id
          );
          return {
            broadcast: {
              id: `demo-send-${Date.now()}`,
              template_title: template?.title ?? 'Demo notification',
              kind: template?.kind ?? 'promotional',
              audience_label: 'Demo audience',
              recipient_count: 1840,
              recipient_type: 'users' as const,
              channels: [template?.channel === 'email' ? 'email' : 'push'] as Array<
                'email' | 'push' | 'in_app'
              >,
              sent_at: new Date().toISOString(),
              sent_by: 'Demo admin',
            },
            notifications_sent: 1840,
            push: {
              attempted: 1200,
              delivered: 1180,
              skipped_no_tokens: 20,
              failed: 0,
            },
            email: null,
            message: 'Demo notification sent successfully.',
          };
        }

        const result = await sendNotificationCampaign(payload);
        if (canViewHistory) {
          await refreshHistory();
        }
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to send notification';
        setError(message);
        throw err;
      } finally {
        setIsSending(false);
      }
    },
    [canViewHistory, refreshHistory]
  );

  const sendPartnerCampaign = useCallback(
    async (payload: SendPartnerNotificationPayload) => {
      setIsSending(true);
      setError(null);
      try {
        if (getAdminDemoMode()) {
          return {
            broadcast: {
              id: `demo-partner-send-${Date.now()}`,
              template_title: payload.title,
              kind: 'service_update' as const,
              audience_label: 'Demo partners',
              recipient_count: 12,
              recipient_type: 'partners' as const,
              channels: [
                payload.send_in_app ? 'in_app' : null,
                payload.send_push ? 'push' : null,
                payload.send_email ? 'email' : null,
              ].filter((channel): channel is 'in_app' | 'push' | 'email' => Boolean(channel)),
              sent_at: new Date().toISOString(),
              sent_by: 'Demo admin',
            },
            notifications_sent: 12,
            in_app: payload.send_in_app ? { attempted: 12, delivered: 12, failed: 0 } : null,
            push: payload.send_push
              ? { attempted: 12, delivered: 10, skipped_no_tokens: 2, failed: 0 }
              : null,
            email: payload.send_email
              ? { attempted: 11, delivered: 11, skipped_preference: 1, failed: 0 }
              : null,
            message: 'Demo partner notification sent successfully.',
          };
        }

        const result = await sendPartnerNotificationCampaign(payload);
        if (canViewHistory) {
          await refreshHistory();
        }
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to send partner notification';
        setError(message);
        throw err;
      } finally {
        setIsSending(false);
      }
    },
    [canViewHistory, refreshHistory]
  );

  const sendBusinessCampaign = useCallback(
    async (payload: SendBusinessNotificationPayload) => {
      setIsSending(true);
      setError(null);
      try {
        if (getAdminDemoMode()) {
          return {
            broadcast: {
              id: `demo-business-send-${Date.now()}`,
              template_title: payload.title,
              kind: 'service_update' as const,
              audience_label: 'Demo businesses',
              recipient_count: 2,
              recipient_type: 'businesses' as const,
              channels: [
                payload.send_in_app ? 'in_app' : null,
                payload.send_email ? 'email' : null,
              ].filter((channel): channel is 'in_app' | 'email' => Boolean(channel)),
              sent_at: new Date().toISOString(),
              sent_by: 'Demo admin',
            },
            notifications_sent: 2,
            in_app: payload.send_in_app ? { attempted: 2, delivered: 2, failed: 0 } : null,
            push: null,
            email: payload.send_email ? { attempted: 2, delivered: 2, failed: 0 } : null,
            message: 'Demo business notification sent successfully.',
          };
        }

        const result = await sendBusinessNotificationCampaign(payload);
        if (canViewHistory) {
          await refreshHistory();
        }
        return result;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to send business notification';
        setError(message);
        throw err;
      } finally {
        setIsSending(false);
      }
    },
    [canViewHistory, refreshHistory]
  );

  const searchUsers = useCallback(async (query: string): Promise<NotificationUserOption[]> => {
    if (getAdminDemoMode()) {
      return getMockNotificationUsers(query);
    }
    return searchNotificationUsers(query);
  }, []);

  const searchPartners = useCallback(async (query: string): Promise<NotificationPartnerOption[]> => {
    if (getAdminDemoMode()) {
      return getMockNotificationPartners(query);
    }
    return searchNotificationPartners(query);
  }, []);

  const searchBusinesses = useCallback(async (query: string): Promise<NotificationBusinessOption[]> => {
    if (getAdminDemoMode()) {
      return getMockNotificationBusinesses(query);
    }
    return searchNotificationBusinesses(query);
  }, []);

  return {
    templates,
    states,
    providers,
    history,
    historyPagination,
    stats,
    isLoading,
    isEstimating,
    isSending,
    error,
    estimateAudience,
    estimatePartnerAudience,
    estimateBusinessAudience,
    sendCampaign,
    sendPartnerCampaign,
    sendBusinessCampaign,
    searchUsers,
    searchPartners,
    searchBusinesses,
    refreshHistory,
    reload: loadBaseData,
  };
}

export type {
  NotificationUserOption,
  NotificationPartnerOption,
  NotificationBusinessOption,
  NotificationAudience,
};
