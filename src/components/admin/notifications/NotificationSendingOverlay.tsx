'use client';

type NotificationSendingOverlayProps = {
  open: boolean;
  isEmail?: boolean;
  isPartner?: boolean;
  isBusiness?: boolean;
};

export function NotificationSendingOverlay({
  open,
  isEmail = false,
  isPartner = false,
  isBusiness = false,
}: NotificationSendingOverlayProps) {
  if (!open) return null;

  return (
    <div
      className="notif_sending_overlay"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Sending notification"
    >
      <div className="notif_sending_card">
        <h2>
          Sending
          <span className="notif_sending_dots" aria-hidden="true" />
        </h2>
        <p>
          {isPartner
            ? 'Delivering your partner notification across the selected channels. Please wait.'
            : isBusiness
              ? 'Delivering your business notification across the selected channels. Please wait.'
              : isEmail
                ? 'Delivering your email campaign to recipients. Please wait.'
                : 'Delivering your notification to recipients. Please wait.'}
        </p>
      </div>
    </div>
  );
}
