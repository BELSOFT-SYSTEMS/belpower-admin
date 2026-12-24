import type { PartnerStatus } from '@/types/adminPartners';

export function buildPartnersStatusFilterOptions(
  filters: { statuses?: PartnerStatus[] } | null,
  pendingReviewCount = 0
) {
  const statuses = filters?.statuses ?? [
    'pending_review',
    'active',
    'rejected',
    'blocked',
    'deactivated',
  ];

  return [
    { value: '__all__', label: 'All statuses' },
    ...statuses.map((status) => {
      const baseLabel = status.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
      const label =
        status === 'pending_review' && pendingReviewCount > 0
          ? `${baseLabel} (${pendingReviewCount})`
          : baseLabel;
      return { value: status, label };
    }),
    { value: 'refunds_blocked', label: 'Refunds blocked' },
  ];
}
