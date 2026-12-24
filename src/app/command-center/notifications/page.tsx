'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FaPaperPlane, FaCheckCircle } from 'react-icons/fa';
import '@/styles/adminNotifications.css';
import '@/styles/adminShared.css';
import { AdminTabs } from '@/components/admin/ui/AdminTabs';
import { AdminDropdown } from '@/components/admin/ui/AdminDropdown';
import { AdminMultiSelect } from '@/components/admin/ui/AdminMultiSelect';
import { NotificationUserSearch } from '@/components/admin/notifications/NotificationUserSearch';
import { NotificationPartnerSearch } from '@/components/admin/notifications/NotificationPartnerSearch';
import { NotificationBusinessSearch } from '@/components/admin/notifications/NotificationBusinessSearch';
import { NotificationSendingOverlay } from '@/components/admin/notifications/NotificationSendingOverlay';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useAdminAnalytics } from '@/context/AdminAnalyticsContext';
import { useAdminNotifications } from '@/hooks/useAdminNotifications';
import {
  buildProviderDropdownOptions,
  type NotificationBusinessOption,
  type NotificationPartnerOption,
  type NotificationUserOption,
} from '@/lib/adminNotifications';
import type {
  BusinessNotificationAudience,
  NotificationAudience,
  NotificationRecipientType,
  PartnerNotificationAudience,
} from '@/types/adminNotifications';
import {
  getNotificationKindPillClass,
  getNotificationChannelPillClass,
  formatNotificationHistoryChannels,
  formatNotificationRecipientType,
  NOTIFICATION_CHANNEL_LABELS,
  NOTIFICATION_KIND_LABELS,
} from '@/utils/notificationDisplay';
import { getPartnerDetail } from '@/lib/adminPartners';
import { getBusinessDetail } from '@/lib/adminBusinesses';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import { getMockNotificationBusinesses, getMockNotificationPartners } from '@/data/adminDemoMocks';
import {
  canSendNotifications,
  canViewNotificationHistory,
} from '@/utils/adminNotificationAccess';

const AUDIENCE_HINTS: Record<NotificationAudience, string> = {
  all_users: 'Broadcast to every registered user',
  specific_state: 'Target by Nigerian state (primary meter address)',
  specific_disco: 'Target by electricity DISCO or other provider',
  active_users: 'Users active in the last 30 days',
  dormant_users: 'Users inactive for 60+ days',
  single_user: 'Send to one specific user',
};

const PARTNER_AUDIENCE_HINTS: Record<PartnerNotificationAudience, string> = {
  all_partners: 'Send to every active partner',
  selected_partners: 'Choose one or more active partners',
  single_partner: 'Send to one specific partner',
};

const BUSINESS_AUDIENCE_HINTS: Record<BusinessNotificationAudience, string> = {
  all_businesses: 'Send to every active business',
  selected_businesses: 'Choose one or more active businesses',
  single_business: 'Send to one specific business',
};

export default function NotificationsPage() {
  const { admin, canAccess } = useAdminAuth();
  const { refreshKey } = useAdminAnalytics();
  const searchParams = useSearchParams();
  const canViewHistory = canViewNotificationHistory(admin);
  const canSend = canSendNotifications(admin);
  const [historyScope, setHistoryScope] = useState<'mine' | 'all'>('mine');
  const [historyPage, setHistoryPage] = useState(1);
  const {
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
  } = useAdminNotifications({ canViewHistory, historyScope, historyPage });

  const [activeTab, setActiveTab] = useState('send');
  const [recipientType, setRecipientType] = useState<NotificationRecipientType>('users');
  const [templateId, setTemplateId] = useState('');
  const [audience, setAudience] = useState<NotificationAudience>('all_users');
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedProviders, setSelectedProviders] = useState<string[]>([]);
  const [userId, setUserId] = useState('');
  const [userOptions, setUserOptions] = useState<NotificationUserOption[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [partnerAudience, setPartnerAudience] =
    useState<PartnerNotificationAudience>('all_partners');
  const [selectedPartners, setSelectedPartners] = useState<NotificationPartnerOption[]>([]);
  const [partnerOptions, setPartnerOptions] = useState<NotificationPartnerOption[]>([]);
  const [isSearchingPartners, setIsSearchingPartners] = useState(false);
  const [partnerTitle, setPartnerTitle] = useState('');
  const [partnerMessage, setPartnerMessage] = useState('');
  const [sendInApp, setSendInApp] = useState(true);
  const [sendPush, setSendPush] = useState(true);
  const [sendEmail, setSendEmail] = useState(true);
  const [businessAudience, setBusinessAudience] =
    useState<BusinessNotificationAudience>('all_businesses');
  const [selectedBusinesses, setSelectedBusinesses] = useState<NotificationBusinessOption[]>([]);
  const [businessOptions, setBusinessOptions] = useState<NotificationBusinessOption[]>([]);
  const [isSearchingBusinesses, setIsSearchingBusinesses] = useState(false);
  const [businessTitle, setBusinessTitle] = useState('');
  const [businessMessage, setBusinessMessage] = useState('');
  const [banner, setBanner] = useState<string | null>(null);
  const [recipientPreview, setRecipientPreview] = useState({ count: 0, label: 'No audience selected' });

  const isPartnerSend = recipientType === 'partners';
  const isBusinessSend = recipientType === 'businesses';
  const isCustomSend = isPartnerSend || isBusinessSend;

  const tabs = useMemo(() => {
    const items: { id: string; label: string; badge?: number }[] = [
      { id: 'send', label: 'Send' },
    ];
    if (canViewHistory) {
      items.push({
        id: 'history',
        label: 'History',
        badge: historyPagination.total > 0 ? historyPagination.total : undefined,
      });
    }
    return items;
  }, [canViewHistory, historyPagination.total]);

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === templateId),
    [templates, templateId]
  );

  const templateOptions = useMemo(
    () => [
      { value: '', label: 'Choose a template…' },
      ...templates.map((template) => ({
        value: template.id,
        label: `${template.title} (${NOTIFICATION_CHANNEL_LABELS[template.channel]})`,
      })),
    ],
    [templates]
  );

  const audienceOptions = useMemo(
    () =>
      (Object.keys(AUDIENCE_HINTS) as NotificationAudience[]).map((id) => ({
        value: id,
        label:
          id === 'all_users'
            ? 'All users'
            : id === 'specific_state'
              ? 'Users in a state'
              : id === 'specific_disco'
                ? 'Users on a provider'
                : id === 'active_users'
                  ? 'Active users'
                  : id === 'dormant_users'
                    ? 'Dormant users'
                    : 'Single user',
      })),
    []
  );

  const partnerAudienceOptions = useMemo(
    () =>
      (Object.keys(PARTNER_AUDIENCE_HINTS) as PartnerNotificationAudience[]).map((id) => ({
        value: id,
        label:
          id === 'all_partners'
            ? 'All active partners'
            : id === 'selected_partners'
              ? 'Selected partners'
              : 'Single partner',
      })),
    []
  );

  const businessAudienceOptions = useMemo(
    () =>
      (Object.keys(BUSINESS_AUDIENCE_HINTS) as BusinessNotificationAudience[]).map((id) => ({
        value: id,
        label:
          id === 'all_businesses'
            ? 'All active businesses'
            : id === 'selected_businesses'
              ? 'Selected businesses'
              : 'Single business',
      })),
    []
  );

  const stateOptions = useMemo(
    () => states.map((state) => ({ value: state, label: state })),
    [states]
  );

  const providerOptions = useMemo(
    () => buildProviderDropdownOptions(providers),
    [providers]
  );

  const estimatePayload = useMemo(
    () => ({
      template_id: templateId,
      audience,
      states: audience === 'specific_state' ? selectedStates : undefined,
      providers: audience === 'specific_disco' ? selectedProviders : undefined,
      user_id: audience === 'single_user' ? userId : undefined,
    }),
    [templateId, audience, selectedStates, selectedProviders, userId]
  );

  const partnerEstimatePayload = useMemo(
    () => ({
      audience: partnerAudience,
      partner_id:
        partnerAudience === 'single_partner' ? selectedPartners[0]?.id : undefined,
      partner_ids:
        partnerAudience === 'selected_partners'
          ? selectedPartners.map((partner) => partner.id)
          : undefined,
    }),
    [partnerAudience, selectedPartners]
  );

  const businessEstimatePayload = useMemo(
    () => ({
      audience: businessAudience,
      business_id:
        businessAudience === 'single_business' ? selectedBusinesses[0]?.id : undefined,
      business_ids:
        businessAudience === 'selected_businesses'
          ? selectedBusinesses.map((business) => business.id)
          : undefined,
    }),
    [businessAudience, selectedBusinesses]
  );

  useEffect(() => {
    if (!canSend) {
      setRecipientPreview({ count: 0, label: 'No audience selected' });
      return;
    }

    if (!isCustomSend && !templateId) {
      setRecipientPreview({ count: 0, label: 'No audience selected' });
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const preview = isBusinessSend
          ? await estimateBusinessAudience(businessEstimatePayload)
          : isPartnerSend
            ? await estimatePartnerAudience(partnerEstimatePayload)
            : await estimateAudience(estimatePayload);
        if (!cancelled) setRecipientPreview(preview);
      } catch {
        if (!cancelled) {
          setRecipientPreview({ count: 0, label: 'Unable to estimate recipients' });
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    templateId,
    estimatePayload,
    estimateAudience,
    estimatePartnerAudience,
    estimateBusinessAudience,
    partnerEstimatePayload,
    businessEstimatePayload,
    canSend,
    refreshKey,
    isPartnerSend,
    isBusinessSend,
    isCustomSend,
  ]);

  const handleUserSearch = useCallback(
    async (query: string) => {
      setIsSearchingUsers(true);
      try {
        const users = await searchUsers(query);
        setUserOptions(users);
      } finally {
        setIsSearchingUsers(false);
      }
    },
    [searchUsers]
  );

  const handlePartnerSearch = useCallback(
    async (query: string) => {
      setIsSearchingPartners(true);
      try {
        const partners = await searchPartners(query);
        setPartnerOptions(partners);
      } finally {
        setIsSearchingPartners(false);
      }
    },
    [searchPartners]
  );

  const handleBusinessSearch = useCallback(
    async (query: string) => {
      setIsSearchingBusinesses(true);
      try {
        const businesses = await searchBusinesses(query);
        setBusinessOptions(businesses);
      } finally {
        setIsSearchingBusinesses(false);
      }
    },
    [searchBusinesses]
  );

  useEffect(() => {
    setHistoryPage(1);
  }, [historyScope]);

  useEffect(() => {
    const recipient = searchParams.get('recipient');
    const partnerId = searchParams.get('partnerId')?.trim();
    if (recipient !== 'partners' || !partnerId || !canSend) return;

    let cancelled = false;
    (async () => {
      setRecipientType('partners');
      setPartnerAudience('single_partner');
      setActiveTab('send');
      try {
        if (getAdminDemoMode()) {
          const match =
            getMockNotificationPartners('').find((partner) => partner.id === partnerId) ?? null;
          if (!cancelled && match) {
            setSelectedPartners([match]);
            setPartnerOptions([match]);
          }
          return;
        }

        const detail = canAccess('partners.detail')
          ? await getPartnerDetail(partnerId)
          : null;
        const fromSearch = (await searchPartners(partnerId))[0] ?? null;
        const option: NotificationPartnerOption | null = detail
          ? {
              id: detail.id,
              agent_full_name: detail.agentFullName,
              trading_name: detail.tradingName ?? null,
              business_name: detail.businessName,
              email: detail.email,
              display_name:
                detail.tradingName || detail.businessName || detail.agentFullName || detail.email,
              notify_news_updates: detail.notifyNewsUpdates !== false,
            }
          : fromSearch;
        if (!cancelled && option) {
          setSelectedPartners([option]);
          setPartnerOptions([option]);
        }
      } catch {
        if (!cancelled) {
          setSelectedPartners([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [canAccess, canSend, searchParams, searchPartners]);

  useEffect(() => {
    const recipient = searchParams.get('recipient');
    const businessId = searchParams.get('businessId')?.trim();
    if (recipient !== 'businesses' || !businessId || !canSend) return;

    let cancelled = false;
    (async () => {
      setRecipientType('businesses');
      setBusinessAudience('single_business');
      setActiveTab('send');
      try {
        if (getAdminDemoMode()) {
          const match =
            getMockNotificationBusinesses('').find(
              (business) => business.id === businessId || business.business_id === businessId
            ) ?? null;
          if (!cancelled && match) {
            setSelectedBusinesses([match]);
            setBusinessOptions([match]);
          }
          return;
        }

        const detail = canAccess('businesses.detail')
          ? await getBusinessDetail(businessId)
          : null;
        if (detail && detail.status !== 'active') {
          if (!cancelled) setSelectedBusinesses([]);
          return;
        }
        const fromSearch = (await searchBusinesses(businessId))[0] ?? null;
        const option: NotificationBusinessOption | null = detail
          ? {
              id: detail.id,
              business_id: detail.businessId,
              business_name: detail.businessName,
              email: detail.email,
              display_name: detail.businessName || detail.email,
            }
          : fromSearch;
        if (!cancelled && option) {
          setSelectedBusinesses([option]);
          setBusinessOptions([option]);
        }
      } catch {
        if (!cancelled) {
          setSelectedBusinesses([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [canAccess, canSend, searchBusinesses, searchParams]);

  const canSubmitUsers =
    canSend &&
    !!templateId &&
    recipientPreview.count > 0 &&
    (audience !== 'single_user' || !!userId) &&
    (audience !== 'specific_state' || selectedStates.length > 0) &&
    (audience !== 'specific_disco' || selectedProviders.length > 0);

  const canSubmitPartners =
    canSend &&
    partnerTitle.trim().length > 0 &&
    partnerMessage.trim().length > 0 &&
    (sendInApp || sendPush || sendEmail) &&
    recipientPreview.count > 0 &&
    (partnerAudience !== 'single_partner' || selectedPartners.length === 1) &&
    (partnerAudience !== 'selected_partners' || selectedPartners.length > 0);

  const canSubmitBusinesses =
    canSend &&
    businessTitle.trim().length > 0 &&
    businessMessage.trim().length > 0 &&
    (sendInApp || sendEmail) &&
    recipientPreview.count > 0 &&
    (businessAudience !== 'single_business' || selectedBusinesses.length === 1) &&
    (businessAudience !== 'selected_businesses' || selectedBusinesses.length > 0);

  const canSubmit = isBusinessSend
    ? canSubmitBusinesses
    : isPartnerSend
      ? canSubmitPartners
      : canSubmitUsers;

  const handleSend = async () => {
    if (!canSubmit) return;
    setBanner(null);

    try {
      if (isPartnerSend) {
        const result = await sendPartnerCampaign({
          audience: partnerAudience,
          title: partnerTitle.trim(),
          message: partnerMessage.trim(),
          partner_id:
            partnerAudience === 'single_partner' ? selectedPartners[0]?.id : undefined,
          partner_ids:
            partnerAudience === 'selected_partners'
              ? selectedPartners.map((partner) => partner.id)
              : undefined,
          send_in_app: sendInApp,
          send_push: sendPush,
          send_email: sendEmail,
          action_url: '/partners/notifications',
        });
        const inAppNote =
          result.in_app && result.in_app.delivered > 0
            ? ` In-app delivered to ${result.in_app.delivered.toLocaleString()} partner(s).`
            : '';
        const pushNote =
          result.push && result.push.delivered > 0
            ? ` Push delivered to ${result.push.delivered.toLocaleString()} partner(s).`
            : result.push && result.push.skipped_no_tokens > 0
              ? ' Push not sent — selected partner(s) have no registered device tokens.'
              : result.push && result.push.failed > 0
                ? ` Push failed for ${result.push.failed.toLocaleString()} partner(s).`
                : '';
        const emailNote =
          result.email && result.email.delivered > 0
            ? ` Email delivered to ${result.email.delivered.toLocaleString()} partner(s).`
            : '';
        const skippedEmailNote =
          result.email && (result.email.skipped_preference ?? 0) > 0
            ? ` Email skipped for ${result.email.skipped_preference?.toLocaleString()} partner(s) who turned off News & updates.`
            : '';
        const failedEmailNote =
          result.email && result.email.failed > 0
            ? ` Email failed for ${result.email.failed.toLocaleString()} partner(s).`
            : '';
        setBanner(
          `${result.message || `"${result.broadcast.template_title}" sent successfully.`}${inAppNote}${pushNote}${emailNote}${skippedEmailNote}${failedEmailNote}`
        );
      } else if (isBusinessSend) {
        const result = await sendBusinessCampaign({
          audience: businessAudience,
          title: businessTitle.trim(),
          message: businessMessage.trim(),
          business_id:
            businessAudience === 'single_business' ? selectedBusinesses[0]?.id : undefined,
          business_ids:
            businessAudience === 'selected_businesses'
              ? selectedBusinesses.map((business) => business.id)
              : undefined,
          send_in_app: sendInApp,
          send_email: sendEmail,
          action_url: '/business',
        });
        const inAppNote =
          result.in_app && result.in_app.delivered > 0
            ? ` In-app delivered to ${result.in_app.delivered.toLocaleString()} business(es).`
            : '';
        const emailNote =
          result.email && result.email.delivered > 0
            ? ` Email delivered to ${result.email.delivered.toLocaleString()} business(es).`
            : result.email && result.email.failed > 0
              ? ` Email failed for ${result.email.failed.toLocaleString()} business(es).`
              : '';
        setBanner(
          `${result.message || `"${result.broadcast.template_title}" sent successfully.`}${inAppNote}${emailNote}`
        );
      } else {
        const result = await sendCampaign(estimatePayload);
        const pushNote =
          result.push && result.push.delivered > 0
            ? ` Push delivered to ${result.push.delivered.toLocaleString()} device(s).`
            : result.push && result.push.skipped_no_tokens > 0
              ? ' Push not sent — selected user(s) have no registered device tokens.'
              : result.push && result.push.failed > 0
                ? ` Push failed for ${result.push.failed.toLocaleString()} user(s) — check Firebase/VAPID config.`
                : '';
        const emailNote =
          result.email && result.email.delivered > 0
            ? ` Email delivered to ${result.email.delivered.toLocaleString()} user(s).`
            : result.email && result.email.failed > 0
              ? ` Email failed for ${result.email.failed.toLocaleString()} user(s).`
              : '';
        setBanner(`${result.message || `"${result.broadcast.template_title}" sent successfully.`}${pushNote}${emailNote}`);
      }
      if (canViewHistory) {
        setActiveTab('history');
      }
    } catch {
      // error surfaced via hook state
    }
  };

  if (!canSend) {
    return (
      <div className="notifications_page">
        <h1>Notifications</h1>
        <p className="page_subtitle">You do not have permission to send notifications.</p>
      </div>
    );
  }

  return (
    <div className="notifications_page">
      <NotificationSendingOverlay
        open={isSending}
        isEmail={!isCustomSend && selectedTemplate?.channel === 'email'}
        isPartner={isPartnerSend}
        isBusiness={isBusinessSend}
      />
      <h1>Notifications</h1>
      <p className="page_subtitle">
        Send in-app, push, or email notifications to users, partners, and businesses. Choose an
        audience and deliver in one step.
      </p>

      {banner && (
        <div className="settings_banner settings_banner_success" role="status">
          <FaCheckCircle style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{banner}</span>
        </div>
      )}

      {error && (
        <div className="settings_banner settings_banner_error" role="alert">
          <span>{error}</span>
        </div>
      )}

      {canViewHistory && stats && (
        <section className="stats_section">
          <div className="stats_card border-green-200">
            <p>Sent today</p>
            <h2>{stats.sent_today.toLocaleString()}</h2>
          </div>
          <div className="stats_card border-purple-200">
            <p>Last broadcast reach</p>
            <h2>
              {stats.last_broadcast_reach !== null
                ? stats.last_broadcast_reach.toLocaleString()
                : '—'}
            </h2>
          </div>
        </section>
      )}

      <div className="admin_panel_card tabs_container">
        <AdminTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        {activeTab === 'send' && (
          <div className="tab_panel">
            <p className="tab_hint">
              Choose whether this send goes to users, partners, or businesses, then define the
              audience.
            </p>

            <div className="notif_form">
              <div className="notif_recipient_toggle" role="group" aria-label="Recipient type">
                <button
                  type="button"
                  className={recipientType === 'users' ? 'is_active' : ''}
                  onClick={() => setRecipientType('users')}
                >
                  Users
                </button>
                <button
                  type="button"
                  className={recipientType === 'partners' ? 'is_active' : ''}
                  onClick={() => setRecipientType('partners')}
                >
                  Partners
                </button>
                <button
                  type="button"
                  className={recipientType === 'businesses' ? 'is_active' : ''}
                  onClick={() => setRecipientType('businesses')}
                >
                  Businesses
                </button>
              </div>

              {isLoading && !isCustomSend ? (
                <p className="tab_hint">Loading templates and audience options…</p>
              ) : isBusinessSend ? (
                <>
                  <div className="notif_form_primary">
                    <div className="notif_field">
                      <label htmlFor="notif-business-title">Title</label>
                      <input
                        id="notif-business-title"
                        type="text"
                        value={businessTitle}
                        maxLength={200}
                        onChange={(event) => setBusinessTitle(event.target.value)}
                        placeholder="Business announcement title"
                      />
                    </div>
                    <div className="notif_field">
                      <label htmlFor="notif-business-audience">Audience</label>
                      <AdminDropdown
                        id="notif-business-audience"
                        value={businessAudience}
                        onChange={(value) => {
                          setBusinessAudience(value as BusinessNotificationAudience);
                          setSelectedBusinesses([]);
                        }}
                        options={businessAudienceOptions}
                        placeholder="Choose audience…"
                      />
                      <p className="notif_field_hint">{BUSINESS_AUDIENCE_HINTS[businessAudience]}</p>
                    </div>
                  </div>

                  <div className="notif_field">
                    <label htmlFor="notif-business-message">Message</label>
                    <textarea
                      id="notif-business-message"
                      value={businessMessage}
                      maxLength={2000}
                      onChange={(event) => setBusinessMessage(event.target.value)}
                      placeholder="Write the message businesses will see in-app and in email."
                    />
                  </div>

                  <div className="notif_field">
                    <label>Channels</label>
                    <div className="notif_channel_row">
                      <label className="notif_channel_option">
                        <input
                          type="checkbox"
                          checked={sendInApp}
                          onChange={(event) => setSendInApp(event.target.checked)}
                        />
                        In-app
                      </label>
                      <label className="notif_channel_option">
                        <input
                          type="checkbox"
                          checked={sendEmail}
                          onChange={(event) => setSendEmail(event.target.checked)}
                        />
                        Email
                      </label>
                    </div>
                    <p className="notif_field_hint">
                      Businesses receive in-app notices in the business portal and email at the
                      company address.
                    </p>
                  </div>

                  {(businessTitle.trim() || businessMessage.trim()) && (
                    <div className="notif_preview">
                      <div className="notif_preview_badge">
                        {sendInApp && <span className="pill pill_notif_push">In-app</span>}
                        {sendEmail && <span className="pill pill_notif_email">Email</span>}
                        <span className={`pill ${getNotificationKindPillClass('service_update')}`}>
                          {NOTIFICATION_KIND_LABELS.service_update}
                        </span>
                      </div>
                      <h3>{businessTitle.trim() || 'Untitled business notification'}</h3>
                      <p>{businessMessage.trim() || 'Write a message to preview it here.'}</p>
                    </div>
                  )}

                  {(businessAudience === 'single_business' ||
                    businessAudience === 'selected_businesses') && (
                    <div className="notif_target_section">
                      <h3 className="notif_target_title">Targeting</h3>
                      <div className="notif_field">
                        <label htmlFor="notif-business-search">
                          {businessAudience === 'single_business' ? 'Business' : 'Businesses'}
                        </label>
                        <NotificationBusinessSearch
                          businesses={businessOptions}
                          selectedBusinesses={selectedBusinesses}
                          multiple={businessAudience === 'selected_businesses'}
                          onSelect={(business) => {
                            setSelectedBusinesses((current) => {
                              if (businessAudience === 'single_business') return [business];
                              if (current.some((item) => item.id === business.id)) return current;
                              return [...current, business];
                            });
                          }}
                          onRemove={(businessId) =>
                            setSelectedBusinesses((current) =>
                              current.filter((business) => business.id !== businessId)
                            )
                          }
                          onSearch={handleBusinessSearch}
                          isSearching={isSearchingBusinesses}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : isPartnerSend ? (
                <>
                  <div className="notif_form_primary">
                    <div className="notif_field">
                      <label htmlFor="notif-partner-title">Title</label>
                      <input
                        id="notif-partner-title"
                        type="text"
                        value={partnerTitle}
                        maxLength={200}
                        onChange={(event) => setPartnerTitle(event.target.value)}
                        placeholder="Partner announcement title"
                      />
                    </div>
                    <div className="notif_field">
                      <label htmlFor="notif-partner-audience">Audience</label>
                      <AdminDropdown
                        id="notif-partner-audience"
                        value={partnerAudience}
                        onChange={(value) => {
                          setPartnerAudience(value as PartnerNotificationAudience);
                          setSelectedPartners([]);
                        }}
                        options={partnerAudienceOptions}
                        placeholder="Choose audience…"
                      />
                      <p className="notif_field_hint">{PARTNER_AUDIENCE_HINTS[partnerAudience]}</p>
                    </div>
                  </div>

                  <div className="notif_field">
                    <label htmlFor="notif-partner-message">Message</label>
                    <textarea
                      id="notif-partner-message"
                      value={partnerMessage}
                      maxLength={2000}
                      onChange={(event) => setPartnerMessage(event.target.value)}
                      placeholder="Write the message partners will see in-app, in push, and in email."
                    />
                  </div>

                  <div className="notif_field">
                    <label>Channels</label>
                    <div className="notif_channel_row">
                      <label className="notif_channel_option">
                        <input
                          type="checkbox"
                          checked={sendInApp}
                          onChange={(event) => setSendInApp(event.target.checked)}
                        />
                        In-app
                      </label>
                      <label className="notif_channel_option">
                        <input
                          type="checkbox"
                          checked={sendPush}
                          onChange={(event) => setSendPush(event.target.checked)}
                        />
                        Push
                      </label>
                      <label className="notif_channel_option">
                        <input
                          type="checkbox"
                          checked={sendEmail}
                          onChange={(event) => setSendEmail(event.target.checked)}
                        />
                        Email
                      </label>
                    </div>
                    <p className="notif_field_hint">
                      Email is skipped for partners who turned off News & updates. In-app and push
                      still send.
                    </p>
                  </div>

                  {(partnerTitle.trim() || partnerMessage.trim()) && (
                    <div className="notif_preview">
                      <div className="notif_preview_badge">
                        {sendInApp && <span className="pill pill_notif_push">In-app</span>}
                        {sendPush && <span className="pill pill_notif_push">Push</span>}
                        {sendEmail && <span className="pill pill_notif_email">Email</span>}
                        <span className={`pill ${getNotificationKindPillClass('service_update')}`}>
                          {NOTIFICATION_KIND_LABELS.service_update}
                        </span>
                      </div>
                      <h3>{partnerTitle.trim() || 'Untitled partner notification'}</h3>
                      <p>{partnerMessage.trim() || 'Write a message to preview it here.'}</p>
                    </div>
                  )}

                  {(partnerAudience === 'single_partner' ||
                    partnerAudience === 'selected_partners') && (
                    <div className="notif_target_section">
                      <h3 className="notif_target_title">Targeting</h3>
                      <div className="notif_field">
                        <label htmlFor="notif-partner-search">
                          {partnerAudience === 'single_partner' ? 'Partner' : 'Partners'}
                        </label>
                        <NotificationPartnerSearch
                          partners={partnerOptions}
                          selectedPartners={selectedPartners}
                          multiple={partnerAudience === 'selected_partners'}
                          onSelect={(partner) => {
                            setSelectedPartners((current) => {
                              if (partnerAudience === 'single_partner') return [partner];
                              if (current.some((item) => item.id === partner.id)) return current;
                              return [...current, partner];
                            });
                          }}
                          onRemove={(partnerId) =>
                            setSelectedPartners((current) =>
                              current.filter((partner) => partner.id !== partnerId)
                            )
                          }
                          onSearch={handlePartnerSearch}
                          isSearching={isSearchingPartners}
                        />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="notif_form_primary">
                    <div className="notif_field">
                      <label htmlFor="notif-template">Notification template</label>
                      <AdminDropdown
                        id="notif-template"
                        value={templateId}
                        onChange={setTemplateId}
                        options={templateOptions}
                        placeholder="Choose a template…"
                      />
                    </div>

                    <div className="notif_field">
                      <label htmlFor="notif-audience">Audience</label>
                      <AdminDropdown
                        id="notif-audience"
                        value={audience}
                        onChange={(value) => {
                          setAudience(value as NotificationAudience);
                          if (value !== 'single_user') setUserId('');
                          if (value !== 'specific_state') setSelectedStates([]);
                          if (value !== 'specific_disco') setSelectedProviders([]);
                        }}
                        options={audienceOptions}
                        placeholder="Choose audience…"
                      />
                      <p className="notif_field_hint">{AUDIENCE_HINTS[audience]}</p>
                    </div>
                  </div>

                  {selectedTemplate && (
                    <div className="notif_preview">
                      <div className="notif_preview_badge">
                        <span
                          className={`pill ${getNotificationChannelPillClass(selectedTemplate.channel)}`}
                        >
                          {NOTIFICATION_CHANNEL_LABELS[selectedTemplate.channel]}
                        </span>
                        <span
                          className={`pill ${getNotificationKindPillClass(selectedTemplate.kind)}`}
                        >
                          {NOTIFICATION_KIND_LABELS[selectedTemplate.kind]}
                        </span>
                      </div>
                      {selectedTemplate.channel === 'email' && selectedTemplate.email_subject ? (
                        <>
                          <h3>{selectedTemplate.email_subject}</h3>
                          <p className="notif_preview_label">Email preview</p>
                        </>
                      ) : (
                        <h3>{selectedTemplate.title}</h3>
                      )}
                      <p>{selectedTemplate.body}</p>
                    </div>
                  )}

                  {(audience === 'specific_state' ||
                    audience === 'specific_disco' ||
                    audience === 'single_user') && (
                    <div className="notif_target_section">
                      <h3 className="notif_target_title">Targeting</h3>

                      {audience === 'specific_state' && (
                        <div className="notif_field">
                          <label htmlFor="notif-state">States</label>
                          <AdminMultiSelect
                            id="notif-state"
                            values={selectedStates}
                            onChange={setSelectedStates}
                            options={stateOptions}
                            placeholder="Select one or more states"
                            aria-label="Select states"
                          />
                        </div>
                      )}

                      {audience === 'specific_disco' && (
                        <div className="notif_field">
                          <label htmlFor="notif-provider">Providers</label>
                          <AdminMultiSelect
                            id="notif-provider"
                            values={selectedProviders}
                            onChange={setSelectedProviders}
                            options={providerOptions}
                            placeholder="Select one or more providers"
                            aria-label="Select providers"
                          />
                        </div>
                      )}

                      {audience === 'single_user' && (
                        <div className="notif_field">
                          <label htmlFor="notif-user-search">User</label>
                          <NotificationUserSearch
                            users={userOptions}
                            selectedUserId={userId}
                            onSelect={setUserId}
                            onClear={() => setUserId('')}
                            onSearch={handleUserSearch}
                            isSearching={isSearchingUsers}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              <div className="notif_form_footer">
                <div className="recipient_estimate">
                  <div className="recipient_estimate_copy">
                    <span className="recipient_estimate_label">Estimated recipients</span>
                    <strong>{recipientPreview.label}</strong>
                  </div>
                  <strong className="recipient_estimate_count">
                    {isEstimating ? '…' : recipientPreview.count.toLocaleString()}
                  </strong>
                </div>

                <button
                  type="button"
                  className="btn_send_notif"
                  disabled={!canSubmit || isSending}
                  onClick={handleSend}
                  aria-busy={isSending}
                >
                  {isSending ? (
                    <>
                      Sending
                      <span className="notif_sending_dots" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      <FaPaperPlane />{' '}
                      {isBusinessSend
                        ? 'Send to businesses'
                        : isPartnerSend
                          ? 'Send to partners'
                          : selectedTemplate?.channel === 'email'
                            ? 'Send email'
                            : 'Send notification'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && canViewHistory && (
          <div className="tab_panel">
            <div className="notif_history_header">
              <p className="tab_hint">Notifications delivered from Command Center.</p>
              {stats?.can_view_all && (
                <AdminDropdown
                  id="notif-history-scope"
                  value={historyScope}
                  onChange={(value) => {
                    setHistoryScope(value as 'mine' | 'all');
                    setHistoryPage(1);
                  }}
                  options={[
                    { value: 'mine', label: 'My sends' },
                    { value: 'all', label: 'All admins' },
                  ]}
                  placeholder="Scope"
                />
              )}
            </div>
            <div className="history_table_wrap">
              <table className="admin_data_table">
                <thead>
                  <tr>
                    <th>Template</th>
                    <th>Type</th>
                    <th>Recipients</th>
                    <th>Channels</th>
                    <th>Audience</th>
                    <th>Reach</th>
                    <th>Sent by</th>
                    <th>Sent</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={8}>No notifications sent yet.</td>
                    </tr>
                  ) : (
                    history.map((row) => (
                      <tr key={row.id}>
                        <td>{row.template_title}</td>
                        <td>
                          <span className={`pill ${getNotificationKindPillClass(row.kind)}`}>
                            {NOTIFICATION_KIND_LABELS[row.kind]}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`pill ${
                              row.recipient_type === 'partners'
                                ? 'pill_notif_partners'
                                : row.recipient_type === 'businesses'
                                  ? 'pill_notif_businesses'
                                  : 'pill_notif_users'
                            }`}
                          >
                            {formatNotificationRecipientType(row.recipient_type)}
                          </span>
                        </td>
                        <td>{formatNotificationHistoryChannels(row.channels)}</td>
                        <td>{row.audience_label}</td>
                        <td>{row.recipient_count.toLocaleString()}</td>
                        <td>{row.sent_by}</td>
                        <td>{row.sent_at}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {historyPagination.total_pages > 1 ? (
              <div className="notif_history_pagination">
                <button
                  type="button"
                  className="btn_secondary"
                  disabled={historyPage <= 1}
                  onClick={() => setHistoryPage((page) => Math.max(1, page - 1))}
                >
                  Previous
                </button>
                <span>
                  Page {historyPagination.page} of {historyPagination.total_pages}
                </span>
                <button
                  type="button"
                  className="btn_secondary"
                  disabled={historyPage >= historyPagination.total_pages}
                  onClick={() =>
                    setHistoryPage((page) =>
                      Math.min(historyPagination.total_pages, page + 1)
                    )
                  }
                >
                  Next
                </button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
