'use client';

import { Suspense, use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FaPause, FaPlay, FaTrash } from 'react-icons/fa';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import '@/styles/adminSchedules.css';
import { AdminBackButton } from '@/components/admin/ui/AdminBackButton';
import { AdminConfirmModal } from '@/components/admin/admins/AdminConfirmModal';
import { AdminCriticalAlert } from '@/components/admin/ui/AdminCriticalAlert';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { canManageScheduleActions } from '@/utils/adminScheduleActions';
import {
  cancelAdminSchedule,
  getScheduleDetail,
  getScheduleHistory,
  pauseAdminSchedule,
  resumeAdminSchedule,
} from '@/lib/adminSchedules';
import { formatAdminDateTime } from '@/utils/formatAdminDate';
import { formatPrice } from '@/utils/FormatPrice';
import {
  formatPauseReason,
  formatScheduleFrequency,
  formatScheduleStatusLabel,
  formatServiceTypeLabel,
  scheduleOwnerMeta,
  scheduleOwnerName,
  scheduleRecipientLabel,
  scheduleStatusClass,
} from '@/utils/adminScheduleDisplay';
import type {
  AdminBillSchedule,
  AdminScheduleAudience,
  ScheduleHistoryItem,
} from '@/types/adminSchedules';

type PendingAction = 'pause' | 'resume' | 'cancel';

function ScheduleDetailContent({ scheduleId }: { scheduleId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const audience: AdminScheduleAudience =
    searchParams.get('audience') === 'businesses' ? 'businesses' : 'users';
  const { admin, canAccess } = useAdminAuth();
  const canManageActions = canManageScheduleActions(admin);

  const [schedule, setSchedule] = useState<AdminBillSchedule | null>(null);
  const [history, setHistory] = useState<ScheduleHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [detail, historyRows] = await Promise.all([
        getScheduleDetail(scheduleId, audience),
        getScheduleHistory(scheduleId, audience),
      ]);
      setSchedule(detail);
      setHistory(historyRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load schedule');
      setSchedule(null);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  }, [scheduleId, audience]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async () => {
    if (!schedule || !pendingAction) return;
    setIsSubmitting(true);
    try {
      if (pendingAction === 'pause') {
        await pauseAdminSchedule(schedule.id, audience);
        toast.success('Schedule paused');
      } else if (pendingAction === 'resume') {
        await resumeAdminSchedule(schedule.id, audience);
        toast.success('Schedule resumed');
      } else {
        await cancelAdminSchedule(schedule.id, audience);
        toast.success('Schedule cancelled');
        router.push(
          audience === 'businesses'
            ? '/command-center/schedules?audience=businesses'
            : '/command-center/schedules'
        );
        return;
      }
      setPendingAction(null);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!canAccess('transactions.list')) {
    return (
      <AdminCriticalAlert
        title="Access denied"
        message="You do not have permission to view this schedule."
        severity="danger"
      />
    );
  }

  if (isLoading) {
    return (
      <div className="admin_schedules_loading">
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  if (error || !schedule) {
    return (
      <AdminCriticalAlert
        title="Schedule not found"
        message={error ?? 'This schedule could not be loaded.'}
        severity="danger"
      />
    );
  }

  const ownerHref =
    audience === 'businesses' && schedule.business?.id
      ? `/command-center/businesses/${schedule.business.id}`
      : schedule.user?.id
        ? `/command-center/users/${schedule.user.id}`
        : null;

  return (
    <div className="admin_schedule_detail_page">
      <div className="admin_schedule_detail_top">
        <AdminBackButton
          defaultHref={
            audience === 'businesses'
              ? '/command-center/schedules?audience=businesses'
              : '/command-center/schedules'
          }
          defaultLabel="Back to schedules"
        />
        {canManageActions ? (
          <div className="admin_schedule_detail_actions">
            {schedule.status === 'active' ? (
              <button type="button" className="btn_secondary" onClick={() => setPendingAction('pause')}>
                <FaPause className="inline mr-1" /> Pause
              </button>
            ) : null}
            {schedule.status === 'paused' ? (
              <button type="button" className="btn_secondary" onClick={() => setPendingAction('resume')}>
                <FaPlay className="inline mr-1" /> Resume
              </button>
            ) : null}
            {schedule.status !== 'cancelled' && schedule.status !== 'completed' ? (
              <button type="button" className="btn_danger" onClick={() => setPendingAction('cancel')}>
                <FaTrash className="inline mr-1" /> Cancel
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="admin_schedule_detail_hero">
        <div>
          <p className="admin_schedule_kicker">
            {audience === 'businesses' ? 'Business schedule' : 'User schedule'}
          </p>
          <h1>
            {formatServiceTypeLabel(schedule.serviceType)} · {schedule.serviceProvider}
          </h1>
          <p className="admin_schedule_sub">
            {scheduleOwnerName(schedule)} · {scheduleOwnerMeta(schedule)}
          </p>
        </div>
        <div>
          <p className="admin_schedule_amount">{formatPrice(Number(schedule.amount))}</p>
          <span className={scheduleStatusClass(schedule.status)}>
            {formatScheduleStatusLabel(schedule.status)}
          </span>
        </div>
      </div>

      {schedule.status === 'paused' && schedule.pauseReason ? (
        <p className="admin_schedule_note is_pause">
          {formatPauseReason(schedule.pauseReason)}
        </p>
      ) : null}
      {schedule.lastError ? (
        <p className="admin_schedule_note is_error">Last error: {schedule.lastError}</p>
      ) : null}

      <div className="admin_schedule_detail_grid">
        <div className="admin_schedule_detail_card">
          <h3>{scheduleRecipientLabel(schedule)}</h3>
          <p>{schedule.recipient}</p>
          {schedule.planName ? <p>{schedule.planName}</p> : null}
        </div>
        <div className="admin_schedule_detail_card">
          <h3>Frequency</h3>
          <p>{formatScheduleFrequency(schedule.scheduleFrequency, schedule.customDays)}</p>
        </div>
        <div className="admin_schedule_detail_card">
          <h3>Next run</h3>
          <p>{formatAdminDateTime(schedule.nextRunAt || schedule.nextPurchase)}</p>
        </div>
        <div className="admin_schedule_detail_card">
          <h3>Last run</h3>
          <p>{formatAdminDateTime(schedule.lastRunAt || schedule.lastPurchase)}</p>
        </div>
        <div className="admin_schedule_detail_card">
          <h3>Payment</h3>
          <p className="capitalize">{schedule.paymentMethod || 'wallet'}</p>
        </div>
        <div className="admin_schedule_detail_card">
          <h3>Retries</h3>
          <p>
            {schedule.retryCount ?? 0} of {schedule.maxRetries ?? 3}
          </p>
        </div>
        <div className="admin_schedule_detail_card">
          <h3>{audience === 'businesses' ? 'Business' : 'User'}</h3>
          <p>{scheduleOwnerName(schedule)}</p>
          <p>{audience === 'businesses' ? schedule.business?.email : schedule.user?.email}</p>
          {ownerHref ? <Link href={ownerHref}>Open profile</Link> : null}
        </div>
        {audience === 'businesses' ? (
          <div className="admin_schedule_detail_card">
            <h3>Wallet / branch</h3>
            <p>{schedule.branch?.name || 'Company wallet'}</p>
            {schedule.createdBy ? (
              <p>
                Created by {`${schedule.createdBy.firstName} ${schedule.createdBy.lastName}`.trim() ||
                  schedule.createdBy.email}
              </p>
            ) : null}
          </div>
        ) : null}
        {schedule.transaction?.id ? (
          <div className="admin_schedule_detail_card">
            <h3>Linked transaction</h3>
            <p>{schedule.transaction.reference || schedule.transaction.orderId}</p>
            <Link href={`/command-center/transactions/${schedule.transaction.id}`}>
              View transaction
            </Link>
          </div>
        ) : null}
        {schedule.vendType ? (
          <div className="admin_schedule_detail_card">
            <h3>Vend type</h3>
            <p className="capitalize">{schedule.vendType}</p>
          </div>
        ) : null}
        {audience === 'users' && schedule.isNotificationEnabled != null ? (
          <div className="admin_schedule_detail_card">
            <h3>Reminders</h3>
            <p>
              {schedule.isNotificationEnabled
                ? `${schedule.notificationDaysBefore ?? 1} day${
                    (schedule.notificationDaysBefore ?? 1) === 1 ? '' : 's'
                  } before`
                : 'Off'}
            </p>
          </div>
        ) : null}
      </div>

      <div className="admin_schedule_history">
        <h2>Execution history</h2>
        {audience === 'businesses' && history.length === 0 ? (
          <p className="admin_schedule_muted">
            Business schedule runs are stored on the schedule. Purchase history will appear here once
            execution records are linked.
          </p>
        ) : history.length === 0 ? (
          <p className="admin_schedule_muted">No execution history yet.</p>
        ) : (
          <div className="admin_schedule_history_list">
            {history.map((item) => (
              <article key={item.id} className="admin_schedule_history_row">
                <div>
                  <Link href={`/command-center/transactions/${item.id}`}>
                    {item.reference || item.orderId || item.id.slice(0, 8)}
                  </Link>
                  <p>{formatAdminDateTime(item.createdAt)}</p>
                  {item.failureReason ? <p className="is_error">{item.failureReason}</p> : null}
                </div>
                <div>
                  <strong>{formatPrice(Number(item.amount))}</strong>
                  <span className="capitalize">{item.status}</span>
                  <p>{item.completedAt ? formatAdminDateTime(item.completedAt) : 'Pending completion'}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <AdminConfirmModal
        open={pendingAction !== null}
        title={
          pendingAction === 'pause'
            ? 'Pause schedule'
            : pendingAction === 'resume'
              ? 'Resume schedule'
              : 'Cancel schedule'
        }
        message={
          pendingAction === 'pause'
            ? 'This schedule will stop running until resumed. The customer will be notified when this is a user schedule.'
            : pendingAction === 'resume'
              ? 'This schedule will resume on its next run date.'
              : 'This will permanently cancel the schedule. This action cannot be undone.'
        }
        confirmLabel={pendingAction === 'cancel' ? 'Cancel schedule' : 'Confirm'}
        danger={pendingAction === 'cancel'}
        onClose={() => !isSubmitting && setPendingAction(null)}
        onConfirm={runAction}
      />
    </div>
  );
}

export default function ScheduleDetailPage({
  params,
}: {
  params: Promise<{ scheduleId: string }>;
}) {
  const { scheduleId } = use(params);
  return (
    <Suspense
      fallback={
        <div className="admin_schedules_loading">
          <Loader2 className="animate-spin" size={32} />
        </div>
      }
    >
      <ScheduleDetailContent scheduleId={scheduleId} />
    </Suspense>
  );
}
