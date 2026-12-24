import type {
  NotificationChannel,
  NotificationHistoryChannel,
  NotificationKind,
  NotificationRecipientType,
} from '@/types/adminNotifications';

export const NOTIFICATION_KIND_LABELS: Record<NotificationKind, string> = {
  promotional: 'Promotional',
  transactional: 'Transactional',
  security: 'Security',
  maintenance: 'Maintenance',
  payment: 'Payment',
  service_update: 'Service update',
};

export function getNotificationKindPillClass(kind: NotificationKind): string {
  return `pill_notif_${kind}`;
}

export const NOTIFICATION_CHANNEL_LABELS: Record<NotificationChannel, string> = {
  push: 'Push & in-app',
  email: 'Email',
};

export function getNotificationChannelPillClass(channel: NotificationChannel): string {
  return channel === 'email' ? 'pill_notif_email' : 'pill_notif_push';
}

export const NOTIFICATION_HISTORY_CHANNEL_LABELS: Record<NotificationHistoryChannel, string> = {
  in_app: 'In-app',
  push: 'Push',
  email: 'Email',
};

export function formatNotificationHistoryChannels(
  channels: NotificationHistoryChannel[] | undefined
): string {
  if (!channels?.length) return '—';
  return channels.map((channel) => NOTIFICATION_HISTORY_CHANNEL_LABELS[channel]).join(', ');
}

export function formatNotificationRecipientType(type: NotificationRecipientType | undefined): string {
  if (type === 'partners') return 'Partners';
  if (type === 'businesses') return 'Businesses';
  return 'Users';
}
