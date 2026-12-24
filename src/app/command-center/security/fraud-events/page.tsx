'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FaExclamationTriangle, FaShieldAlt, FaUserSlash, FaSync } from 'react-icons/fa';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import '@/styles/adminShared.css';
import '@/styles/adminFraudEvents.css';
import { ProtectedRoute } from '@/components/admin/ProtectedRoute';
import { RunFraudScanModal } from '@/components/admin/fraud/RunFraudScanModal';
import { IpAddressesTab } from '@/components/admin/fraud/IpAddressesTab';
import {
  AdminBulkSelectToolbar,
  type AdminBulkAction,
} from '@/components/admin/ui/AdminBulkSelectToolbar';
import { AdminRowCheckbox } from '@/components/admin/ui/AdminRowCheckbox';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useAdminFraudEvents } from '@/hooks/useAdminFraudEvents';
import { useAdminTransactionDetail } from '@/hooks/useAdminTransactionDetail';
import { useFraudScanRunner } from '@/hooks/useFraudScanRunner';
import { useBulkSelection } from '@/hooks/useBulkSelection';
import { bulkReviewFraudEvents, getFraudEventById, reviewFraudEvent } from '@/lib/adminFraud';
import { formatPrice } from '@/utils/FormatPrice';
import { formatLastActive } from '@/utils/formatLastActive';
import { formatAdminDateTime } from '@/utils/formatAdminDate';
import {
  buildFraudEventsReturn,
  withAdminReturn,
} from '@/utils/adminReturnNavigation';
import type { FraudEvent, FraudReviewStatus, FraudSeverity } from '@/types/adminFraud';

const SEVERITY_OPTIONS: Array<{ value: FraudSeverity | ''; label: string }> = [
  { value: '', label: 'All severities' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const REVIEW_OPTIONS: Array<{ value: FraudReviewStatus | ''; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open' },
  { value: 'reviewed', label: 'Reviewed' },
  { value: 'dismissed', label: 'Dismissed' },
];

function severityPillClass(severity: FraudSeverity): string {
  return `pill pill_severity_${severity}`;
}

function actionLabel(action: FraudEvent['actionTaken']): string {
  if (action === 'blocked_and_suspended') return 'Blocked + auto-suspended';
  if (action === 'flagged_only') return 'Flagged for review (test account)';
  if (action === 'detected') return 'Detected — flagged for review';
  return 'Blocked';
}

function formatEventType(value: string): string {
  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function FraudEventsContent({ hidePageHeader = false }: { hidePageHeader?: boolean }) {
  const searchParams = useSearchParams();
  const { canAccess, admin } = useAdminAuth();
  const isSuperAdmin = Boolean(admin?.allAccess || admin?.role === 'super_admin');
  const eventIdParam = searchParams.get('eventId') ?? undefined;
  const userIdFilter = searchParams.get('userId') ?? undefined;

  const [page, setPage] = useState(1);
  const [severityFilter, setSeverityFilter] = useState<FraudSeverity | ''>('');
  const [reviewFilter, setReviewFilter] = useState<FraudReviewStatus | ''>('open');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [fetchedEvent, setFetchedEvent] = useState<FraudEvent | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [showScanModal, setShowScanModal] = useState(false);
  const {
    steps: scanSteps,
    isScanning: scanBusy,
    result: scanResult,
    error: scanError,
    run: runFraudScanFlow,
    reset: resetFraudScan,
  } = useFraudScanRunner();
  const [bulkBusy, setBulkBusy] = useState(false);

  const { events, pagination, stats, isLoading, error, refresh } = useAdminFraudEvents({
    page,
    severity: severityFilter || undefined,
    reviewStatus: reviewFilter || undefined,
    userId: userIdFilter,
  });

  useEffect(() => {
    setPage(1);
  }, [severityFilter, reviewFilter, userIdFilter]);

  useEffect(() => {
    if (eventIdParam) setSelectedEventId(eventIdParam);
  }, [eventIdParam]);

  useEffect(() => {
    if (!selectedEventId) {
      setFetchedEvent(null);
      setDetailError(null);
      setDetailLoading(false);
      return;
    }

    let cancelled = false;
    setDetailLoading(true);
    setDetailError(null);

    getFraudEventById(selectedEventId)
      .then((event) => {
        if (!cancelled) setFetchedEvent(event);
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchedEvent(null);
          setDetailError(err instanceof Error ? err.message : 'Failed to load fraud event');
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedEventId]);

  const selectedEvent = useMemo(() => {
    if (fetchedEvent && fetchedEvent.id === selectedEventId) return fetchedEvent;
    return events.find((event) => event.id === selectedEventId) ?? null;
  }, [events, fetchedEvent, selectedEventId]);

  const needsLinkedTransaction =
    Boolean(selectedEvent?.transactionId) &&
    (selectedEvent?.amount == null ||
      !selectedEvent.meterOrPhone ||
      !selectedEvent.paymentMethod ||
      !selectedEvent.serviceLabel);
  const { detail: linkedTransaction } = useAdminTransactionDetail(
    needsLinkedTransaction ? selectedEvent?.transactionId ?? '' : ''
  );

  const investigationAmount = selectedEvent?.amount ?? linkedTransaction?.amount ?? null;
  const investigationMeterOrPhone =
    selectedEvent?.meterOrPhone ||
    linkedTransaction?.meterNumber ||
    linkedTransaction?.phoneNumber ||
    linkedTransaction?.smartcardNumber ||
    null;
  const investigationPaymentMethod =
    selectedEvent?.paymentMethod || linkedTransaction?.paymentMethod || null;
  const investigationService =
    selectedEvent?.serviceLabel ||
    selectedEvent?.paymentFor ||
    linkedTransaction?.type ||
    null;

  const fraudEventsReturn = useMemo(() => {
    const params = new URLSearchParams();
    if (userIdFilter) params.set('userId', userIdFilter);
    if (eventIdParam) params.set('eventId', eventIdParam);
    return buildFraudEventsReturn(params.toString() || undefined);
  }, [userIdFilter, eventIdParam]);

  const canReview = canAccess('fraud.review');

  const selectableEventIds = useMemo(
    () => events.filter((event) => event.reviewStatus === 'open').map((event) => event.id),
    [events]
  );

  const {
    selectionMode,
    selectedIds,
    selectedCount,
    allVisibleSelected,
    toggleSelectionMode,
    toggleItem,
    toggleSelectAll,
    isSelected,
    exitSelectionMode,
  } = useBulkSelection(selectableEventIds);

  const runBulkReview = useCallback(
    async (reviewStatus: 'reviewed' | 'dismissed') => {
      if (!canReview || selectedIds.length === 0) return;

      setBulkBusy(true);
      try {
        const result = await bulkReviewFraudEvents({
          eventIds: selectedIds,
          reviewStatus,
        });

        toast.success(
          `${result.updated} event${result.updated === 1 ? '' : 's'} ${
            reviewStatus === 'reviewed' ? 'marked reviewed' : 'dismissed'
          }`
        );

        if (result.failed.length > 0) {
          toast.warning(`${result.failed.length} event(s) could not be updated`);
        }

        exitSelectionMode();
        await refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to update events');
      } finally {
        setBulkBusy(false);
      }
    },
    [canReview, selectedIds, exitSelectionMode, refresh]
  );

  const bulkActions = useMemo<AdminBulkAction[]>(
    () => [
      {
        key: 'reviewed',
        label: 'Mark reviewed',
        variant: 'primary',
        onClick: () => runBulkReview('reviewed'),
      },
      {
        key: 'dismissed',
        label: 'Dismiss',
        onClick: () => runBulkReview('dismissed'),
      },
    ],
    [runBulkReview]
  );

  const filterControls = (
    <>
      <select
        value={severityFilter}
        onChange={(e) => setSeverityFilter(e.target.value as FraudSeverity | '')}
        aria-label="Filter by severity"
      >
        {SEVERITY_OPTIONS.map((option) => (
          <option key={option.label} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <select
        value={reviewFilter}
        onChange={(e) => setReviewFilter(e.target.value as FraudReviewStatus | '')}
        aria-label="Filter by review status"
      >
        {REVIEW_OPTIONS.map((option) => (
          <option key={option.label} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  );

  const handleEventRowClick = (event: FraudEvent) => {
    if (selectionMode) {
      if (event.reviewStatus === 'open') {
        toggleItem(event.id);
      }
      return;
    }
    setSelectedEventId(event.id);
  };

  const openScanModal = () => {
    resetFraudScan();
    setShowScanModal(true);
  };

  const closeScanModal = () => {
    if (scanBusy) return;
    setShowScanModal(false);
    resetFraudScan();
  };

  const handleRunScan = async () => {
    try {
      const result = await runFraudScanFlow();
      toast.success(
        `Fraud scan complete — ${result.created} new event${result.created === 1 ? '' : 's'}`
      );
      await refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to run fraud scan';
      toast.error(message);
    }
  };

  const handleReview = async (reviewStatus: 'reviewed' | 'dismissed') => {
    if (!selectedEvent || !canReview) return;

    setReviewBusy(true);
    setReviewError(null);

    try {
      await reviewFraudEvent(selectedEvent.id, {
        reviewStatus,
        reviewNotes: reviewNotes.trim() || undefined,
      });
      setReviewNotes('');
      await refresh();
      if (selectedEventId) {
        const updated = await getFraudEventById(selectedEventId);
        setFetchedEvent(updated);
      }
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Failed to update event');
    } finally {
      setReviewBusy(false);
    }
  };

  if (!canAccess('fraud.view')) {
    return (
      <div className="fraud_events_page">
        <h1>Fraud Events</h1>
        <p className="empty_fallback">You do not have access to fraud events.</p>
      </div>
    );
  }

  return (
    <div className="fraud_events_page">
      {!hidePageHeader && (
      <header className="fraud_events_header">
        <div>
          <h1>Fraud Events</h1>
          <p className="fraud_events_subtitle">
            Blocked attempts, auto-suspensions, and suspicious activity flags
          </p>
        </div>
        {isSuperAdmin && (
          <div className="fraud_events_header_actions">
            <button
              type="button"
              className="fraud_run_scan_btn"
              onClick={openScanModal}
              disabled={scanBusy}
            >
              {scanBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FaSync className="h-4 w-4" />
              )}
              Run fraud scan
            </button>
          </div>
        )}
      </header>
      )}

      {isSuperAdmin && hidePageHeader && (
        <div className="fraud_events_header_actions fraud_events_header_actions_inline">
          <button
            type="button"
            className="fraud_run_scan_btn"
            onClick={openScanModal}
            disabled={scanBusy}
          >
            {scanBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FaSync className="h-4 w-4" />
            )}
            Run fraud scan
          </button>
        </div>
      )}

      {userIdFilter && (
        <p className="fraud_events_filter_note">
          Showing events for user <code>{userIdFilter}</code>.
        </p>
      )}

      <section className="stats_section">
        {isLoading && !stats
          ? Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="stats_card border-gray-200">
                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                <div>
                  <h2>—</h2>
                  <p>Loading…</p>
                </div>
              </div>
            ))
          : (
            <>
              <div className="stats_card border-red-200">
                <FaExclamationTriangle className="text-red-500 text-2xl" />
                <div>
                  <h2>{stats?.criticalOpen ?? 0}</h2>
                  <p>Critical open</p>
                </div>
              </div>
              <div className="stats_card border-orange-200">
                <FaShieldAlt className="text-orange-500 text-2xl" />
                <div>
                  <h2>{stats?.openCount ?? 0}</h2>
                  <p>Open events</p>
                </div>
              </div>
              <div className="stats_card border-blue-200">
                <FaShieldAlt className="text-blue-500 text-2xl" />
                <div>
                  <h2>{stats?.last24h ?? 0}</h2>
                  <p>Last 24 hours</p>
                </div>
              </div>
              <div className="stats_card border-purple-200">
                <FaUserSlash className="text-purple-500 text-2xl" />
                <div>
                  <h2>{stats?.autoSuspended24h ?? 0}</h2>
                  <p>Auto-suspended (24h)</p>
                </div>
              </div>
            </>
          )}
      </section>

      <div className="fraud_events_filters">
        {canReview ? (
          <AdminBulkSelectToolbar
            selectionMode={selectionMode}
            selectedCount={selectedCount}
            isBusy={bulkBusy || reviewBusy}
            actions={bulkActions}
            allVisibleSelected={allVisibleSelected}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelectionMode={toggleSelectionMode}
            filters={filterControls}
          />
        ) : (
          filterControls
        )}
      </div>

      {error && (
        <div className="admin_alert admin_alert_warning">
          <p>{error}</p>
          <button type="button" onClick={() => refresh()}>
            Retry
          </button>
        </div>
      )}

      <div className="fraud_events_layout">
        <section className="fraud_events_list_panel admin_panel_card">
          {isLoading && events.length === 0 ? (
            <div className="fraud_events_loading">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            </div>
          ) : events.length === 0 ? (
            <p className="empty_fallback">No fraud events match your filters.</p>
          ) : (
            <div className="fraud_events_list">
              {events.map((event) => {
                const isActive = !selectionMode && selectedEventId === event.id;
                const canSelectRow = selectionMode && event.reviewStatus === 'open';
                const userLabel =
                  event.userName || event.userEmail || event.userId || 'Unknown user';

                return (
                  <div
                    key={event.id}
                    className={`fraud_event_row fraud_event_row_${event.severity}${
                      isActive ? ' fraud_event_row_active' : ''
                    }${canSelectRow ? ' fraud_event_row_with_checkbox' : ''}${
                      selectionMode && isSelected(event.id) ? ' fraud_event_row_selected' : ''
                    }`}
                  >
                    {canSelectRow && (
                      <AdminRowCheckbox
                        checked={isSelected(event.id)}
                        label={`Select fraud event ${event.eventType}`}
                        onChange={() => toggleItem(event.id)}
                      />
                    )}
                    <button
                      type="button"
                      className="fraud_event_row_button"
                      onClick={() => handleEventRowClick(event)}
                    >
                      <div className="fraud_event_row_main">
                        <div className="fraud_event_row_title">
                          <span className={severityPillClass(event.severity)}>{event.severity}</span>
                          <strong>{formatEventType(event.eventType)}</strong>
                          {event.isInternalTestAccount && (
                            <span className="pill pill_internal_test">Internal test</span>
                          )}
                        </div>
                        <p className="fraud_event_row_message">{event.message}</p>
                        <div className="fraud_event_row_chips">
                          <span>{userLabel}</span>
                          {event.serviceLabel ? <span>{event.serviceLabel}</span> : null}
                          {event.amount != null ? (
                            <span className="fraud_event_amount">{formatPrice(event.amount)}</span>
                          ) : null}
                        </div>
                      </div>
                      <div className="fraud_event_row_side">
                        <span className={`pill pill_review_${event.reviewStatus}`}>
                          {event.reviewStatus}
                        </span>
                        <div className="fraud_event_row_times">
                          {event.transactionCreatedAt && (
                            <span className="fraud_event_row_txn_time" title="Transaction date">
                              Txn {formatLastActive(event.transactionCreatedAt)}
                            </span>
                          )}
                          <span className="fraud_event_row_detected_time" title="Detected">
                            Detected {formatLastActive(event.createdAt)}
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="fraud_events_pagination">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>

        <aside className="fraud_event_detail_panel admin_panel_card fraud_investigation_card">
          {detailLoading && !selectedEvent ? (
            <p className="empty_fallback">Loading investigation…</p>
          ) : detailError && !selectedEvent ? (
            <p className="empty_fallback">{detailError}</p>
          ) : !selectedEvent ? (
            <p className="empty_fallback">Select an event to view details.</p>
          ) : (
            <>
              <div className={`fraud_investigation_banner fraud_investigation_banner_${selectedEvent.severity}`}>
                <div>
                  <p className="fraud_investigation_kicker">Investigation</p>
                  <h2>{formatEventType(selectedEvent.eventType)}</h2>
                </div>
                <div className="fraud_investigation_banner_pills">
                  <span className={severityPillClass(selectedEvent.severity)}>
                    {selectedEvent.severity}
                  </span>
                  <span className={`pill pill_review_${selectedEvent.reviewStatus}`}>
                    {selectedEvent.reviewStatus}
                  </span>
                </div>
              </div>
              <p className="fraud_event_detail_message">{selectedEvent.message}</p>

              <div className="fraud_investigation_hero">
                <div>
                  <span className="fraud_detail_label">Amount</span>
                  <strong>
                    {investigationAmount != null ? formatPrice(investigationAmount) : '—'}
                  </strong>
                </div>
                <div>
                  <span className="fraud_detail_label">Action taken</span>
                  <strong>{actionLabel(selectedEvent.actionTaken)}</strong>
                </div>
              </div>

              <section className="fraud_investigation_section">
                <h3>Payment</h3>
                <div className="fraud_event_detail_grid">
                  <div>
                    <span className="fraud_detail_label">Service</span>
                    <span>{investigationService || '—'}</span>
                  </div>
                  <div>
                    <span className="fraud_detail_label">Meter or phone</span>
                    <span>{investigationMeterOrPhone || '—'}</span>
                  </div>
                  <div>
                    <span className="fraud_detail_label">Payment method</span>
                    <span>{investigationPaymentMethod || '—'}</span>
                  </div>
                  <div>
                    <span className="fraud_detail_label">Transaction</span>
                    {selectedEvent.transactionId ? (
                      <Link
                        href={withAdminReturn(
                          `/command-center/transactions/${selectedEvent.transactionId}`,
                          fraudEventsReturn
                        )}
                      >
                        {selectedEvent.transactionReference || selectedEvent.transactionId}
                      </Link>
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                </div>
              </section>

              <section className="fraud_investigation_section">
                <h3>Account and device</h3>
                <div className="fraud_event_detail_grid">
                  {selectedEvent.userId ? (
                    <div>
                      <span className="fraud_detail_label">User</span>
                      <Link
                        href={withAdminReturn(
                          `/command-center/users/${selectedEvent.userId}`,
                          fraudEventsReturn
                        )}
                      >
                        {selectedEvent.userName || selectedEvent.userEmail || selectedEvent.userId}
                      </Link>
                    </div>
                  ) : (
                    <div>
                      <span className="fraud_detail_label">User</span>
                      <span>Unknown user</span>
                    </div>
                  )}
                  <div>
                    <span className="fraud_detail_label">Code</span>
                    <span>{selectedEvent.code}</span>
                  </div>
                  <div>
                    <span className="fraud_detail_label">IP</span>
                    <span>{selectedEvent.ipAddress || '—'}</span>
                  </div>
                  {selectedEvent.requestPath ? (
                    <div>
                      <span className="fraud_detail_label">Request path</span>
                      <span>{selectedEvent.requestPath}</span>
                    </div>
                  ) : null}
                  <div className="fraud_detail_full">
                    <span className="fraud_detail_label">Device</span>
                    <span>{selectedEvent.userAgent || '—'}</span>
                  </div>
                </div>
              </section>

              <section className="fraud_investigation_section">
                <h3>Timeline</h3>
                <div className="fraud_event_detail_grid">
                  {selectedEvent.transactionCreatedAt ? (
                    <div>
                      <span className="fraud_detail_label">Transaction date</span>
                      <span>{formatAdminDateTime(selectedEvent.transactionCreatedAt)}</span>
                    </div>
                  ) : null}
                  <div>
                    <span className="fraud_detail_label">Detected</span>
                    <span>{formatAdminDateTime(selectedEvent.createdAt)}</span>
                  </div>
                </div>
              </section>

              <details className="fraud_raw_details">
                <summary>Raw extra details</summary>
                <pre>
                  {selectedEvent.payload
                    ? JSON.stringify(selectedEvent.payload, null, 2)
                    : 'No extra details recorded.'}
                </pre>
              </details>

              {selectedEvent.isInternalTestAccount && (
                <div className="admin_alert admin_alert_warning">
                  Internal test account — flagged for review only. No auto-suspend or block was
                  applied.
                </div>
              )}

              {canReview && selectedEvent.reviewStatus === 'open' && (
                <div className="fraud_event_review_form">
                  <label htmlFor="fraud-review-notes">Review notes (optional)</label>
                  <textarea
                    id="fraud-review-notes"
                    rows={3}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Investigation notes…"
                  />
                  {reviewError && <p className="fraud_review_error">{reviewError}</p>}
                  <div className="fraud_event_review_actions">
                    <button
                      type="button"
                      className="btn_primary"
                      disabled={reviewBusy}
                      onClick={() => handleReview('reviewed')}
                    >
                      Mark reviewed
                    </button>
                    <button
                      type="button"
                      className="btn_secondary"
                      disabled={reviewBusy}
                      onClick={() => handleReview('dismissed')}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {selectedEvent.reviewNotes && (
                <div className="fraud_event_review_notes">
                  <span className="fraud_detail_label">Review notes</span>
                  <p>{selectedEvent.reviewNotes}</p>
                </div>
              )}
            </>
          )}
        </aside>
      </div>

      <RunFraudScanModal
        open={showScanModal}
        isScanning={scanBusy}
        steps={scanSteps}
        result={scanResult}
        error={scanError}
        onClose={closeScanModal}
        onConfirm={handleRunScan}
      />
    </div>
  );
}

type SecurityTab = 'events' | 'ips';

function SecurityFraudPage() {
  const [activeTab, setActiveTab] = useState<SecurityTab>('events');

  return (
    <div className="fraud_events_page">
      <header className="fraud_events_header">
        <div>
          <h1>Fraud Events</h1>
          <p className="fraud_events_subtitle">
            Review suspicious activity, manage blocked IPs, and maintain whitelist entries
          </p>
        </div>
      </header>

      <div className="fraud_security_tabs" role="tablist" aria-label="Fraud security sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'events'}
          className={`fraud_security_tab ${activeTab === 'events' ? 'active' : ''}`}
          onClick={() => setActiveTab('events')}
        >
          Fraud Events
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ips'}
          className={`fraud_security_tab ${activeTab === 'ips' ? 'active' : ''}`}
          onClick={() => setActiveTab('ips')}
        >
          IP Addresses
        </button>
      </div>

      {activeTab === 'events' ? <FraudEventsContent hidePageHeader /> : <IpAddressesTab />}
    </div>
  );
}

export default function FraudEventsPage() {
  return (
    <ProtectedRoute>
      <SecurityFraudPage />
    </ProtectedRoute>
  );
}
