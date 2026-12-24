'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Clock3, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatPrice } from '@/utils/FormatPrice';
import { AuthApiError } from '@/lib/adminAuth';
import {
  approvePartnerDepositRequest,
  fetchPartnerDepositProof,
  fetchPartnerDepositRequests,
  rejectPartnerDepositRequest,
  type PartnerDepositRequestAdminItem,
} from '@/lib/adminPartnerWalletCredit';
import { PartnerDepositRejectModal } from '@/components/admin/partners/walletCredit/PartnerDepositRejectModal';
import { formatRecordAdminDateTime } from '@/utils/formatAdminDate';
import '@/styles/adminUserPurchases.css';
import '@/styles/adminPartners.css';
import '@/styles/adminModals.css';

type DepositStatusFilter = 'pending' | 'approved' | 'rejected' | 'all';

type Props = {
  partnerId?: string;
  onUpdated?: () => void;
  showPartnerLink?: boolean;
};

const STATUS_FILTERS: { value: DepositStatusFilter; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AuthApiError) {
    if (error.code === 'PROOF_OF_PAYMENT_NOT_FOUND') {
      return 'No proof of payment was uploaded for this deposit request.';
    }
    return error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

function statusLabel(status: string): string {
  if (status === 'approved' || status === 'completed') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  if (status === 'pending') return 'Pending';
  return status;
}

export function PartnerDepositRequestsPanel({
  partnerId,
  onUpdated,
  showPartnerLink = false,
}: Props) {
  const [items, setItems] = useState<PartnerDepositRequestAdminItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<DepositStatusFilter>('pending');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [proofLoadingId, setProofLoadingId] = useState<string | null>(null);
  const [proofErrors, setProofErrors] = useState<Record<string, string>>({});
  const [rejectTarget, setRejectTarget] = useState<PartnerDepositRequestAdminItem | null>(null);
  const [approveTarget, setApproveTarget] = useState<PartnerDepositRequestAdminItem | null>(null);
  const [proofPreview, setProofPreview] = useState<{
    open: boolean;
    imageUrl: string;
    title: string;
  }>({ open: false, imageUrl: '', title: '' });

  const load = async (nextPage = page, nextStatus = statusFilter) => {
    setIsLoading(true);
    try {
      const data = await fetchPartnerDepositRequests({
        status: nextStatus,
        partnerId,
        page: nextPage,
        limit: 20,
      });
      setItems(data.items);
      setPagination(data.pagination);
      setProofErrors({});
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load deposit requests'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    void load(1, statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partnerId, statusFilter]);

  useEffect(() => {
    if (page === 1) return;
    void load(page, statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleApprove = async (item: PartnerDepositRequestAdminItem) => {
    setBusyId(item.id);
    try {
      const submittedReference = item.bankReference?.trim() || undefined;
      await approvePartnerDepositRequest(item.id, {
        adminNote: 'Approved partner bank transfer deposit',
        bankReference: submittedReference,
        notifyPartner: true,
      });
      toast.success(
        `Deposit approved. ${item.walletLabel || 'Wallet'} credited ${formatPrice(
          item.expectedWalletCredit ?? item.amount
        )}${item.feeWaived ? ' in full' : ''}`
      );
      setApproveTarget(null);
      await load();
      onUpdated?.();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to approve deposit'));
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectConfirm = async (reason: string) => {
    if (!rejectTarget) return;

    setBusyId(rejectTarget.id);
    try {
      await rejectPartnerDepositRequest(rejectTarget.id, { reason });
      toast.success('Deposit request rejected');
      setRejectTarget(null);
      await load();
      onUpdated?.();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to reject deposit'));
    } finally {
      setBusyId(null);
    }
  };

  const handleViewProof = async (item: PartnerDepositRequestAdminItem) => {
    if (item.proofOfPayment?.imageUrl) {
      setProofErrors((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      setProofPreview({
        open: true,
        imageUrl: item.proofOfPayment.imageUrl,
        title: item.partner?.businessName || 'Partner deposit proof',
      });
      return;
    }

    setProofLoadingId(item.id);
    setProofErrors((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    try {
      const proof = await fetchPartnerDepositProof(item.id);
      if (!proof.proofOfPayment?.imageUrl) {
        const message = 'No proof of payment was uploaded for this deposit request.';
        setProofErrors((prev) => ({ ...prev, [item.id]: message }));
        toast.error(message);
        return;
      }

      setProofPreview({
        open: true,
        imageUrl: proof.proofOfPayment.imageUrl,
        title: item.partner?.businessName || 'Partner deposit proof',
      });
    } catch (error) {
      const message = getErrorMessage(error, 'Failed to load proof of payment');
      setProofErrors((prev) => ({ ...prev, [item.id]: message }));
      toast.error(message);
    } finally {
      setProofLoadingId(null);
    }
  };

  const emptyCopy =
    statusFilter === 'pending'
      ? partnerId
        ? 'No pending deposit requests for this partner.'
        : 'No pending partner deposit requests.'
      : 'No deposit requests match this filter.';

  return (
    <section className="partner_wallet_credit_panel partner_wallet_credit_panel_deposits">
      <header className="partner_wallet_credit_panel_header">
        <div>
          <span className="partner_wallet_credit_eyebrow">Deposit queue</span>
          <h3 className="partner_wallet_credit_title">
            {partnerId ? 'Partner deposit requests' : 'All partner deposit requests'}
          </h3>
          <p className="partner_wallet_credit_intro">
            Review bank transfers submitted from the partner portal. Approve after verifying the
            payment on your bank statement.
          </p>
        </div>
        {!isLoading && pagination.total > 0 ? (
          <span className="partner_wallet_credit_count" aria-label={`${pagination.total} requests`}>
            {pagination.total}
          </span>
        ) : null}
      </header>

      <div className="partner_deposit_status_filters" role="tablist" aria-label="Deposit status">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={`partner_deposit_status_filter${
              statusFilter === filter.value ? ' is_active' : ''
            }`}
            onClick={() => setStatusFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="partner_wallet_credit_loading">
          <Loader2 className="animate-spin" aria-hidden />
          Loading deposit requests…
        </div>
      ) : items.length === 0 ? (
        <div className="partner_wallet_credit_empty">
          <p>{emptyCopy}</p>
        </div>
      ) : (
        <ul className="partner_deposit_request_list">
          {items.map((item) => {
            const creditAmount = item.expectedWalletCredit ?? Math.max(0, item.amount - 50);
            const submittedAt = formatRecordAdminDateTime(item, 'createdAt', 'created_at');
            const isBusy = busyId === item.id || proofLoadingId === item.id;
            const isPending = item.status === 'pending';
            const partnerName = item.partner?.businessName || 'Partner';

            return (
              <li key={item.id} className="partner_deposit_request_card">
                <div className="partner_deposit_request_top">
                  <div>
                    <p className="partner_deposit_request_amount">{formatPrice(item.amount)}</p>
                    <p className="partner_deposit_request_partner">
                      {showPartnerLink && item.partnerId ? (
                        <Link href={`/command-center/partners/${item.partnerId}`}>{partnerName}</Link>
                      ) : (
                        partnerName
                      )}
                      {' · '}
                      <span className="font-medium text-gray-700">
                        {item.walletLabel ||
                          (item.walletType === 'betting' ? 'Betting Wallet' : 'Utility Wallet')}
                      </span>
                    </p>
                    <p className="partner_deposit_request_meta">{item.partner?.email}</p>
                  </div>
                  <span
                    className={
                      item.feeWaived
                        ? 'partner_deposit_request_badge partner_deposit_request_badge_waived'
                        : 'partner_deposit_request_badge'
                    }
                  >
                    {isPending
                      ? item.feeWaived
                        ? 'Fee waived'
                        : `Credits ${formatPrice(creditAmount)}`
                      : statusLabel(item.status)}
                  </span>
                </div>

                {isPending ? (
                  <p className="partner_deposit_request_credit_line">
                    {item.feeWaived
                      ? `Full ${formatPrice(item.amount)} will be credited (deposit charge waived above ₦100,000).`
                      : `₦50 deposit charge applies — wallet receives ${formatPrice(creditAmount)}.`}
                  </p>
                ) : item.adminNote ? (
                  <p className="partner_deposit_request_credit_line">{item.adminNote}</p>
                ) : null}

                <div className="partner_deposit_submitted_block">
                  <p className="partner_deposit_submitted_label">Submitted bank reference</p>
                  <p className="partner_deposit_submitted_value">
                    {item.bankReference || 'No bank reference submitted'}
                  </p>
                  {item.proofOfPayment?.imageUrl ? (
                    <button
                      type="button"
                      className="partner_deposit_proof_thumb"
                      onClick={() => void handleViewProof(item)}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.proofOfPayment.imageUrl} alt="Proof of payment screenshot" />
                    </button>
                  ) : (
                    <p className="partner_deposit_request_meta">No payment screenshot uploaded</p>
                  )}
                </div>

                {submittedAt !== '—' ? (
                  <p className="partner_deposit_request_time">
                    <Clock3 size={14} aria-hidden />
                    Submitted {submittedAt}
                  </p>
                ) : null}

                {proofErrors[item.id] ? (
                  <p className="partner_deposit_proof_error" role="alert">
                    {proofErrors[item.id]}
                  </p>
                ) : null}

                <div className="partner_deposit_request_actions">
                  <button
                    type="button"
                    className="partner_wallet_credit_btn partner_wallet_credit_btn_info"
                    disabled={isBusy}
                    onClick={() => void handleViewProof(item)}
                  >
                    {proofLoadingId === item.id ? 'Loading proof…' : 'View proof'}
                  </button>
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        className="partner_wallet_credit_btn partner_wallet_credit_btn_primary"
                        disabled={isBusy}
                        onClick={() => setApproveTarget(item)}
                      >
                        Approve &amp; credit wallet
                      </button>
                      <button
                        type="button"
                        className="partner_wallet_credit_btn partner_wallet_credit_btn_danger"
                        disabled={isBusy}
                        onClick={() => setRejectTarget(item)}
                      >
                        Reject
                      </button>
                    </>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pagination.totalPages > 1 ? (
        <div className="admin_pagination partner_deposit_pagination">
          <button
            type="button"
            className="btn_secondary"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </button>
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            className="btn_secondary"
            disabled={page >= pagination.totalPages || isLoading}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      ) : null}

      <PartnerDepositRejectModal
        open={Boolean(rejectTarget)}
        partnerName={rejectTarget?.partner?.businessName || 'Partner'}
        amount={rejectTarget?.amount || 0}
        isSubmitting={Boolean(rejectTarget && busyId === rejectTarget.id)}
        onClose={() => {
          if (busyId) return;
          setRejectTarget(null);
        }}
        onConfirm={(reason) => void handleRejectConfirm(reason)}
      />

      {approveTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-5">
            <h4 className="text-base font-semibold text-gray-900">Approve deposit</h4>
            <p className="mt-2 text-sm text-gray-600">
              Confirm the partner transfer before crediting{' '}
              {approveTarget.partner?.businessName || 'this partner'}.
            </p>
            <div className="partner_deposit_submitted_block">
              <p className="partner_deposit_submitted_label">Submitted bank reference</p>
              <p className="partner_deposit_submitted_value">
                {approveTarget.bankReference || 'No bank reference submitted'}
              </p>
              {approveTarget.proofOfPayment?.imageUrl ? (
                <div className="partner_deposit_approve_modal_preview">
                  <Image
                    src={approveTarget.proofOfPayment.imageUrl}
                    alt="Proof of payment"
                    fill
                    className="object-contain"
                    unoptimized
                  />
                </div>
              ) : (
                <p className="partner_deposit_request_meta">No payment screenshot uploaded</p>
              )}
            </div>
            <div className="partner_deposit_request_actions">
              <button
                type="button"
                className="partner_wallet_credit_btn partner_wallet_credit_btn_info"
                disabled={busyId === approveTarget.id}
                onClick={() => setApproveTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="partner_wallet_credit_btn partner_wallet_credit_btn_primary"
                disabled={busyId === approveTarget.id}
                onClick={() => void handleApprove(approveTarget)}
              >
                {busyId === approveTarget.id ? 'Approving…' : 'Approve & credit wallet'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {proofPreview.open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-3xl rounded-xl bg-white p-4">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-gray-900">{proofPreview.title}</h4>
              <button
                type="button"
                className="partner_wallet_credit_btn partner_wallet_credit_btn_info"
                onClick={() => setProofPreview({ open: false, imageUrl: '', title: '' })}
              >
                Close
              </button>
            </div>
            <div className="relative h-[70vh] w-full">
              <Image
                src={proofPreview.imageUrl}
                alt="Proof of payment"
                fill
                className="rounded-lg object-contain"
                unoptimized
              />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
