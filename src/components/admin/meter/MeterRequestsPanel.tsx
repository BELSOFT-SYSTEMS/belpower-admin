'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { AdminDropdown } from '@/components/admin/ui/AdminDropdown';
import { useAdminAuth } from '@/context/AdminAuthContext';
import {
  listMeterOwnershipClaims,
  listPrimaryMeterChangeRequests,
  updateMeterOwnershipClaimStatus,
  updatePrimaryMeterChangeStatus,
} from '@/lib/adminMeterOwnership';
import { formatRecordAdminDateTime } from '@/utils/formatAdminDate';
import { getAvatarBackground, getInitialsFromDisplayName } from '@/utils/userAvatar';
import '@/styles/adminMeterRequests.css';

type Tab = 'primary' | 'claims';

type PrimaryMeterUser = {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  status?: string;
};

type PrimaryMeterRequestRow = {
  id: string;
  status: string;
  reason?: string;
  old_meter_number?: string | null;
  new_meter_number?: string;
  new_disco?: string;
  new_vend_type?: string;
  eligible?: boolean;
  eligibility_days?: number;
  purchase_count?: number;
  admin_note?: string | null;
  created_at?: string;
  createdAt?: string;
  user?: PrimaryMeterUser | null;
};

type ClaimUser = {
  id?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
};

type MeterOwnershipClaimRow = {
  id: string;
  status: string;
  claim_type?: string;
  meter_number?: string;
  disco?: string | null;
  ocr_score?: number | string | null;
  attempt_count?: number;
  document_url?: string | null;
  admin_note?: string | null;
  belpower_user_id?: string | null;
  created_at?: string;
  createdAt?: string;
  belpowerUser?: ClaimUser | null;
};

const PAGE_SIZE = 20;

const PRIMARY_STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_review', label: 'In review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const CLAIM_STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'otp_verified', label: 'OTP verified' },
  { value: 'claim_auto_verified', label: 'Auto verified' },
  { value: 'needs_support', label: 'Needs support' },
  { value: 'merged', label: 'Merged' },
  { value: 'overturned', label: 'Overturned' },
  { value: 'rejected', label: 'Rejected' },
];

const OPEN_CLAIM_STATUSES = new Set([
  'pending',
  'otp_verified',
  'claim_auto_verified',
  'needs_support',
]);

function statusPillClass(status: string): string {
  if (['approved', 'merged', 'claim_auto_verified', 'otp_verified'].includes(status)) {
    return 'pill pill_success';
  }
  if (['rejected', 'cancelled', 'overturned'].includes(status)) {
    return 'pill pill_failed';
  }
  if (status === 'in_review' || status === 'needs_support') {
    return 'pill pill_requery';
  }
  return 'pill pill_pending';
}

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, ' ');
}

function claimUserName(row: MeterOwnershipClaimRow): string {
  const user = row.belpowerUser;
  const name = `${user?.first_name || ''} ${user?.last_name || ''}`.trim();
  return name || user?.email || row.belpower_user_id || 'Unknown user';
}

function claimUserId(row: MeterOwnershipClaimRow): string | null {
  return row.belpowerUser?.id || row.belpower_user_id || null;
}

function eligibilityPercent(days?: number): number {
  return Math.max(0, Math.min(100, Math.round(((days ?? 0) / 90) * 100)));
}

export function MeterRequestsPanel() {
  const { canAccess } = useAdminAuth();
  const canVerify = canAccess('meters.verify');

  const [tab, setTab] = useState<Tab>('primary');
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [primaryRows, setPrimaryRows] = useState<PrimaryMeterRequestRow[]>([]);
  const [claimRows, setClaimRows] = useState<MeterOwnershipClaimRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE) || 1), [total]);
  const statusOptions = tab === 'primary' ? PRIMARY_STATUS_OPTIONS : CLAIM_STATUS_OPTIONS;

  const load = useCallback(async () => {
    if (!canVerify) return;
    setLoading(true);
    setError(null);
    try {
      const offset = (page - 1) * PAGE_SIZE;
      if (tab === 'primary') {
        const res = await listPrimaryMeterChangeRequests({
          status: status || undefined,
          limit: PAGE_SIZE,
          offset,
        });
        const data = Array.isArray(res.data) ? (res.data as PrimaryMeterRequestRow[]) : [];
        setPrimaryRows(data);
        setClaimRows([]);
        setTotal(Number(res.total ?? data.length ?? 0));
      } else {
        const res = await listMeterOwnershipClaims({
          status: status || undefined,
          limit: PAGE_SIZE,
          offset,
        });
        const data = Array.isArray(res.data) ? (res.data as MeterOwnershipClaimRow[]) : [];
        setClaimRows(data);
        setPrimaryRows([]);
        setTotal(Number(res.total ?? data.length ?? 0));
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load meter requests';
      setError(message);
      setPrimaryRows([]);
      setClaimRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [canVerify, tab, status, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const actPrimary = async (id: string, next: string) => {
    setBusyId(id);
    try {
      await updatePrimaryMeterChangeStatus(id, { status: next, admin_note: note || undefined });
      toast.success(`Marked ${formatStatusLabel(next)}`);
      setNote('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const actClaim = async (id: string, next: string) => {
    setBusyId(id);
    try {
      await updateMeterOwnershipClaimStatus(id, { status: next, admin_note: note || undefined });
      toast.success(`Claim ${formatStatusLabel(next)}`);
      setNote('');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  if (!canVerify) {
    return <p className="empty_fallback">You do not have permission to review meter requests.</p>;
  }

  const rowsEmpty = tab === 'primary' ? primaryRows.length === 0 : claimRows.length === 0;

  return (
    <div className="meter_requests_panel">
      <p className="meter_requests_intro">
        Review primary meter changes after the 90-day purchase gate, and ownership claims that need
        support.
      </p>

      <div className="meter_requests_tabs" role="tablist" aria-label="Meter request type">
        <button
          type="button"
          className={`meter_requests_tab${tab === 'primary' ? ' is_active' : ''}`}
          onClick={() => {
            setTab('primary');
            setPage(1);
          }}
        >
          Primary meter changes
        </button>
        <button
          type="button"
          className={`meter_requests_tab${tab === 'claims' ? ' is_active' : ''}`}
          onClick={() => {
            setTab('claims');
            setPage(1);
          }}
        >
          Ownership claims
        </button>
      </div>

      <div className="meter_requests_toolbar">
        <div className="meter_requests_toolbar_filters">
          <AdminDropdown
            variant="filter"
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
            aria-label="Filter by status"
            options={statusOptions}
          />
        </div>
        <button type="button" className="btn_secondary" onClick={() => void load()} disabled={loading}>
          Refresh
        </button>
      </div>

      <label className="meter_requests_note">
        Admin note (optional)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="This note is saved with the next approve, reject, or review action"
        />
      </label>

      <p className="meter_requests_count">
        {total} item{total === 1 ? '' : 's'}
        {status ? ` · ${formatStatusLabel(status)}` : ''}
      </p>

      {loading ? (
        <div className="users_page_loading">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          <p>Loading meter requests…</p>
        </div>
      ) : error ? (
        <div className="users_page_error">
          <p>{error}</p>
          <button type="button" className="users_page_retry" onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : rowsEmpty ? (
        <p className="empty_fallback">No meter requests match this filter.</p>
      ) : tab === 'primary' ? (
        <div className="meter_request_list">
          {primaryRows.map((row) => {
            const userId = row.user?.id;
            const userLabel = row.user?.name || row.user?.email || 'Unknown user';
            const canAct = row.status === 'pending' || row.status === 'in_review';
            const days = row.eligibility_days ?? 0;
            return (
              <article key={row.id} className="meter_request_card">
                <div className="meter_request_card_top">
                  <div className="meter_request_identity">
                    <span
                      className="meter_request_avatar"
                      style={{ background: getAvatarBackground(userId || userLabel) }}
                    >
                      {getInitialsFromDisplayName(userLabel)}
                    </span>
                    <div>
                      <p className="meter_request_title">
                        {userId ? (
                          <Link href={`/command-center/users/${userId}`}>{userLabel}</Link>
                        ) : (
                          userLabel
                        )}
                      </p>
                      <p className="meter_request_sub">
                        {row.user?.email || 'No email'}
                        {row.user?.phone ? ` · ${row.user.phone}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="meter_request_pills">
                    <span className={statusPillClass(row.status)}>{formatStatusLabel(row.status)}</span>
                    <span className={row.eligible ? 'pill pill_success' : 'pill pill_pending'}>
                      {row.eligible ? 'Eligible' : 'Not eligible'}
                    </span>
                  </div>
                </div>

                <div className="meter_request_swap">
                  <div>
                    <span>Current meter</span>
                    <strong>{row.old_meter_number || 'None on file'}</strong>
                  </div>
                  <span className="meter_request_swap_arrow" aria-hidden>
                    →
                  </span>
                  <div>
                    <span>Requested meter</span>
                    <strong>{row.new_meter_number || 'New meter'}</strong>
                    <em>
                      {row.new_disco || 'Disco'} · {row.new_vend_type || 'type'}
                    </em>
                  </div>
                </div>

                <div className="meter_request_eligibility">
                  <div className="meter_request_eligibility_copy">
                    <span>Purchase history</span>
                    <strong>
                      {days}/90 days · {row.purchase_count ?? 0} purchases
                    </strong>
                  </div>
                  <div className="meter_request_eligibility_bar" aria-hidden>
                    <span style={{ width: `${eligibilityPercent(days)}%` }} />
                  </div>
                </div>

                {row.reason ? (
                  <p className="meter_request_reason">
                    <span>Reason</span>
                    {row.reason}
                  </p>
                ) : null}
                {row.admin_note ? <p className="meter_request_note">Note: {row.admin_note}</p> : null}
                <p className="meter_request_meta">
                  Submitted {formatRecordAdminDateTime(row, 'createdAt', 'created_at')}
                </p>
                {canAct ? (
                  <div className="meter_request_actions">
                    {row.status === 'pending' ? (
                      <button
                        type="button"
                        className="btn_secondary"
                        disabled={busyId === row.id}
                        onClick={() => void actPrimary(row.id, 'in_review')}
                      >
                        Mark in review
                      </button>
                    ) : null}
                    {row.status === 'in_review' ? (
                      <button
                        type="button"
                        className="btn_secondary"
                        disabled={busyId === row.id}
                        onClick={() => void actPrimary(row.id, 'pending')}
                      >
                        Return to pending
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn_primary"
                      disabled={busyId === row.id || !row.eligible}
                      title={
                        row.eligible
                          ? 'Approve and swap the primary meter'
                          : 'Cannot approve until the 90-day purchase history is met'
                      }
                      onClick={() => void actPrimary(row.id, 'approved')}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn_secondary meter_request_reject"
                      disabled={busyId === row.id}
                      onClick={() => void actPrimary(row.id, 'rejected')}
                    >
                      Reject
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="meter_request_list">
          {claimRows.map((row) => {
            const userId = claimUserId(row);
            const userLabel = claimUserName(row);
            const canAct = OPEN_CLAIM_STATUSES.has(row.status);
            return (
              <article key={row.id} className="meter_request_card">
                <div className="meter_request_card_top">
                  <div className="meter_request_identity">
                    <span
                      className="meter_request_avatar"
                      style={{ background: getAvatarBackground(userId || userLabel) }}
                    >
                      {getInitialsFromDisplayName(userLabel)}
                    </span>
                    <div>
                      <p className="meter_request_title">
                        {formatStatusLabel(row.claim_type || 'claim')} · {row.meter_number || 'Meter'}
                      </p>
                      <p className="meter_request_sub">
                        {userId ? (
                          <Link href={`/command-center/users/${userId}`} className="meter_request_link">
                            {userLabel}
                          </Link>
                        ) : (
                          userLabel
                        )}
                        {row.belpowerUser?.email ? ` · ${row.belpowerUser.email}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="meter_request_pills">
                    <span className={statusPillClass(row.status)}>{formatStatusLabel(row.status)}</span>
                  </div>
                </div>

                <div className="meter_request_claim_grid">
                  <div>
                    <span>Disco</span>
                    <strong>{row.disco || '—'}</strong>
                  </div>
                  <div>
                    <span>OCR score</span>
                    <strong>{row.ocr_score ?? 'n/a'}</strong>
                  </div>
                  <div>
                    <span>Attempts</span>
                    <strong>{row.attempt_count ?? 0}</strong>
                  </div>
                  <div>
                    <span>Submitted</span>
                    <strong>{formatRecordAdminDateTime(row, 'createdAt', 'created_at')}</strong>
                  </div>
                </div>

                {row.admin_note ? <p className="meter_request_note">Note: {row.admin_note}</p> : null}
                {row.document_url ? (
                  <p className="meter_request_meta">
                    <a
                      href={row.document_url}
                      target="_blank"
                      rel="noreferrer"
                      className="meter_request_link"
                    >
                      View uploaded document
                    </a>
                  </p>
                ) : null}
                {canAct ? (
                  <div className="meter_request_actions">
                    {row.status !== 'claim_auto_verified' ? (
                      <button
                        type="button"
                        className="btn_primary"
                        disabled={busyId === row.id}
                        onClick={() => void actClaim(row.id, 'claim_auto_verified')}
                      >
                        Confirm verified
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn_secondary"
                      disabled={busyId === row.id}
                      onClick={() => void actClaim(row.id, 'merged')}
                    >
                      Mark merged
                    </button>
                    <button
                      type="button"
                      className="btn_secondary"
                      disabled={busyId === row.id}
                      onClick={() => void actClaim(row.id, 'overturned')}
                    >
                      Overturn
                    </button>
                    <button
                      type="button"
                      className="btn_secondary meter_request_reject"
                      disabled={busyId === row.id}
                      onClick={() => void actClaim(row.id, 'rejected')}
                    >
                      Reject
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {!loading && !error && total > 0 ? (
        <div className="users_pagination_bar">
          <p className="users_pagination_meta">
            Page {page} of {totalPages} · {total.toLocaleString()} requests
          </p>
          <div className="pagination_section">
            <button
              type="button"
              className="pagination_btn"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </button>
            <span className="current btn_active">{page}</span>
            <button
              type="button"
              className="pagination_btn"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
