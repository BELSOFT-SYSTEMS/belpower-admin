'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FaBolt, FaCalendarAlt, FaPhone, FaSearch, FaTv, FaWifi } from 'react-icons/fa';
import { Loader2 } from 'lucide-react';
import '@/styles/adminSchedules.css';
import { AdminDropdown } from '@/components/admin/ui/AdminDropdown';
import { AdminCriticalAlert } from '@/components/admin/ui/AdminCriticalAlert';
import { AdminTabs } from '@/components/admin/ui/AdminTabs';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useAdminSchedulesList } from '@/hooks/useAdminSchedulesList';
import { formatAdminDate } from '@/utils/formatAdminDate';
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
import type { AdminBillSchedule, AdminScheduleAudience } from '@/types/adminSchedules';

const STATUS_OPTIONS = [
  { value: '__all__', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const SERVICE_OPTIONS = [
  { value: '__all__', label: 'All services' },
  { value: 'airtime', label: 'Airtime' },
  { value: 'data', label: 'Data' },
  { value: 'electricity', label: 'Electricity' },
  { value: 'cable', label: 'Cable TV' },
];

const FREQUENCY_OPTIONS = [
  { value: '__all__', label: 'All frequencies' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

function serviceIcon(serviceType: string) {
  if (serviceType === 'airtime') return <FaPhone />;
  if (serviceType === 'data') return <FaWifi />;
  if (serviceType === 'electricity') return <FaBolt />;
  if (serviceType === 'cable') return <FaTv />;
  return <FaCalendarAlt />;
}

function scheduleHref(schedule: AdminBillSchedule) {
  const audience = schedule.audience === 'businesses' ? 'businesses' : 'users';
  return `/command-center/schedules/${schedule.id}?audience=${audience}`;
}

function SchedulesPageContent() {
  const { canAccess } = useAdminAuth();
  const searchParams = useSearchParams();
  const userIdFilter = searchParams.get('userId') ?? undefined;
  const businessIdFilter = searchParams.get('businessId') ?? undefined;
  const audienceParam = searchParams.get('audience');
  const initialAudience: AdminScheduleAudience =
    audienceParam === 'businesses' || businessIdFilter ? 'businesses' : 'users';

  const [audience, setAudience] = useState<AdminScheduleAudience>(initialAudience);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('__all__');
  const [serviceFilter, setServiceFilter] = useState('__all__');
  const [frequencyFilter, setFrequencyFilter] = useState('__all__');
  const [page, setPage] = useState(1);

  const { schedules, stats, pagination, isLoading, error } = useAdminSchedulesList({
    search: searchTerm,
    statusFilter,
    serviceFilter,
    frequencyFilter,
    audience,
    userId: audience === 'users' ? userIdFilter : undefined,
    businessId: audience === 'businesses' ? businessIdFilter : undefined,
    page,
  });

  useEffect(() => {
    setAudience(initialAudience);
  }, [initialAudience]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, serviceFilter, frequencyFilter, audience, userIdFilter, businessIdFilter]);

  if (!canAccess('transactions.list')) {
    return (
      <AdminCriticalAlert
        title="Access denied"
        message="You do not have permission to view scheduled purchases."
        severity="danger"
      />
    );
  }

  return (
    <div className="admin_schedules_page">
      <div className="admin_schedules_header">
        <div>
          <h1>Scheduled Purchases</h1>
          <p className="admin_schedules_subtitle">
            Recurring airtime, data, electricity, and cable purchases for users and businesses.
          </p>
        </div>
      </div>

      <div className="admin_schedules_stats">
        <div className="admin_schedules_stat">
          <span>Total schedules</span>
          <strong>{stats.total}</strong>
        </div>
        <div className="admin_schedules_stat">
          <span>Active</span>
          <strong>{stats.active}</strong>
        </div>
        <div className="admin_schedules_stat">
          <span>Paused</span>
          <strong>{stats.paused}</strong>
        </div>
        <div className="admin_schedules_stat">
          <span>Failed</span>
          <strong>{stats.failed}</strong>
        </div>
      </div>

      <AdminTabs
        tabs={[
          { id: 'users', label: 'Users' },
          { id: 'businesses', label: 'Businesses' },
        ]}
        activeTab={audience}
        onChange={(id) => setAudience(id as AdminScheduleAudience)}
      />

      {userIdFilter && audience === 'users' ? (
        <p className="admin_schedules_filter_note">
          Showing schedules for this user.{' '}
          <Link href={`/command-center/users/${userIdFilter}`}>Open user profile</Link>
        </p>
      ) : null}
      {businessIdFilter && audience === 'businesses' ? (
        <p className="admin_schedules_filter_note">
          Showing schedules for this business.{' '}
          <Link href={`/command-center/businesses/${businessIdFilter}`}>Open business profile</Link>
        </p>
      ) : null}

      <div className="admin_schedules_toolbar">
        <div className="admin_schedules_search">
          <FaSearch />
          <input
            type="search"
            placeholder={
              audience === 'businesses'
                ? 'Search business, branch, recipient, or provider…'
                : 'Search user, recipient, or provider…'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <AdminDropdown
          value={statusFilter}
          onChange={setStatusFilter}
          options={STATUS_OPTIONS}
          variant="filter"
          aria-label="Filter by status"
        />
        <AdminDropdown
          value={serviceFilter}
          onChange={setServiceFilter}
          options={SERVICE_OPTIONS}
          variant="filter"
          aria-label="Filter by service"
        />
        <AdminDropdown
          value={frequencyFilter}
          onChange={setFrequencyFilter}
          options={FREQUENCY_OPTIONS}
          variant="filter"
          aria-label="Filter by frequency"
        />
      </div>

      {error ? (
        <AdminCriticalAlert title="Failed to load schedules" message={error} severity="danger" />
      ) : null}

      {isLoading ? (
        <div className="admin_schedules_loading">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : schedules.length === 0 ? (
        <div className="admin_schedules_empty">No scheduled purchases found.</div>
      ) : (
        <div className="admin_schedules_list">
          {schedules.map((schedule) => (
            <Link key={schedule.id} href={scheduleHref(schedule)} className="admin_schedule_card">
              <div className="admin_schedule_card_top">
                <div className="admin_schedule_identity">
                  <span className="admin_schedule_icon" aria-hidden>
                    {serviceIcon(schedule.serviceType)}
                  </span>
                  <div className="admin_schedule_copy">
                    <p className="admin_schedule_kicker">
                      {formatServiceTypeLabel(schedule.serviceType)} · {schedule.serviceProvider}
                    </p>
                    <p className="admin_schedule_title">{scheduleOwnerName(schedule)}</p>
                    <p className="admin_schedule_sub">{scheduleOwnerMeta(schedule)}</p>
                  </div>
                </div>
                <div>
                  <p className="admin_schedule_amount">{formatPrice(Number(schedule.amount))}</p>
                  <div className="admin_schedule_pills">
                    <span className={scheduleStatusClass(schedule.status)}>
                      {formatScheduleStatusLabel(schedule.status)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="admin_schedule_meta_grid">
                <div className="admin_schedule_meta_item">
                  <span>{scheduleRecipientLabel(schedule)}</span>
                  <strong>{schedule.recipient}</strong>
                </div>
                <div className="admin_schedule_meta_item">
                  <span>Frequency</span>
                  <strong>{formatScheduleFrequency(schedule.scheduleFrequency, schedule.customDays)}</strong>
                </div>
                <div className="admin_schedule_meta_item">
                  <span>Next run</span>
                  <strong>{formatAdminDate(schedule.nextRunAt || schedule.nextPurchase)}</strong>
                </div>
                <div className="admin_schedule_meta_item">
                  <span>Plan</span>
                  <strong>{schedule.planName || '—'}</strong>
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
            </Link>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 ? (
        <div className="admin_schedules_pagination">
          <button
            type="button"
            className="btn_secondary"
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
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
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function SchedulesPage() {
  return (
    <Suspense
      fallback={
        <div className="admin_schedules_loading">
          <Loader2 className="animate-spin" size={28} />
        </div>
      }
    >
      <SchedulesPageContent />
    </Suspense>
  );
}
