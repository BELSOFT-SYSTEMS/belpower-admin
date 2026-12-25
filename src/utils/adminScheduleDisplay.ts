import type { AdminBillSchedule, AdminScheduleStatus } from '@/types/adminSchedules';

export function formatScheduleStatusLabel(status: AdminScheduleStatus | string): string {
  switch (status) {
    case 'active':
      return 'Active';
    case 'paused':
      return 'Paused';
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status.charAt(0).toUpperCase() + status.slice(1);
  }
}

export function scheduleStatusClass(status: AdminScheduleStatus | string): string {
  switch (status) {
    case 'active':
      return 'pill pill_active';
    case 'paused':
      return 'pill pill_pending';
    case 'completed':
      return 'pill pill_inactive';
    case 'failed':
    case 'cancelled':
      return 'pill pill_failed';
    default:
      return 'pill';
  }
}

export function formatPauseReason(reason?: string | null): string {
  if (!reason) return '—';
  switch (reason) {
    case 'user_paused':
      return 'Paused by customer';
    case 'admin_paused':
      return 'Paused by support';
    case 'provider_down':
      return 'Provider temporarily unavailable';
    case 'wallet_exhausted':
      return 'Insufficient wallet balance';
    case 'user_cancelled':
      return 'Cancelled by customer';
    default:
      return reason.replace(/_/g, ' ');
  }
}

export function formatServiceTypeLabel(serviceType: string): string {
  switch (serviceType) {
    case 'airtime':
      return 'Airtime';
    case 'data':
      return 'Data';
    case 'electricity':
      return 'Electricity';
    case 'cable':
      return 'Cable TV';
    default:
      return serviceType.charAt(0).toUpperCase() + serviceType.slice(1);
  }
}

export function formatScheduleFrequency(frequency?: string | null, customDays?: number | null): string {
  if (!frequency) return '—';
  if (frequency === 'custom' && customDays) {
    return `Every ${customDays} day${customDays === 1 ? '' : 's'}`;
  }
  return frequency.charAt(0).toUpperCase() + frequency.slice(1);
}

export function scheduleOwnerName(schedule: AdminBillSchedule): string {
  if (schedule.audience === 'businesses') {
    return schedule.business?.businessName || schedule.business?.email || 'Unknown business';
  }
  if (!schedule.user) return 'Unknown user';
  return `${schedule.user.firstName} ${schedule.user.lastName}`.trim() || schedule.user.email;
}

export function scheduleOwnerMeta(schedule: AdminBillSchedule): string {
  if (schedule.audience === 'businesses') {
    const branch = schedule.branch?.name ? ` · ${schedule.branch.name}` : ' · Company wallet';
    return `${schedule.business?.businessId || schedule.business?.email || 'Business'}${branch}`;
  }
  return schedule.user?.email || schedule.user?.phone || 'User schedule';
}

export function scheduleRecipientLabel(schedule: AdminBillSchedule): string {
  if (schedule.serviceType === 'electricity') return 'Meter';
  if (schedule.serviceType === 'cable') return 'Smartcard';
  return 'Recipient';
}
