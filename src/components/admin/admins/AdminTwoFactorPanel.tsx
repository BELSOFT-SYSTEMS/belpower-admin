'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  getDemoTwoFactorEnabled,
  setupAdminTwoFactor,
  verifyAdminTwoFactor,
} from '@/lib/adminStaffSecurity';
import { getAdminDemoMode } from '@/lib/adminDemoMode';

type AdminTwoFactorPanelProps = {
  enabled: boolean;
  isOwnAccount: boolean;
  onEnabled?: () => void;
};

export function AdminTwoFactorPanel({
  enabled,
  isOwnAccount,
  onEnabled,
}: AdminTwoFactorPanelProps) {
  const [isEnabled, setIsEnabled] = useState(
    enabled || (getAdminDemoMode() && getDemoTwoFactorEnabled())
  );
  const [setup, setSetup] = useState<{ qrCodeUrl: string; secret: string } | null>(null);
  const [token, setToken] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [isStarting, setIsStarting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleStart = async () => {
    setIsStarting(true);
    try {
      const result = await setupAdminTwoFactor();
      setSetup(result);
      setBackupCodes([]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to start 2FA setup');
    } finally {
      setIsStarting(false);
    }
  };

  const handleVerify = async () => {
    if (!setup) return;
    setIsVerifying(true);
    try {
      const codes = await verifyAdminTwoFactor({ token: token.trim(), secret: setup.secret });
      setIsEnabled(true);
      setSetup(null);
      setToken('');
      setBackupCodes(codes);
      toast.success('Two-factor authentication enabled');
      onEnabled?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to verify 2FA code');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="admin_two_factor_panel">
      <h2 className="overview_section_title">Two-factor authentication</h2>
      <p className="activity_log_hint">
        Staff 2FA status is stored on the admin account. Setup is available for the signed-in
        staff member.
      </p>

      <div className="overview_fields_grid">
        <div className="overview_field">
          <span className="overview_label">Status</span>
          <span className="overview_value">
            {isEnabled ? (
              <span className="pill pill_active">Enabled</span>
            ) : (
              <span className="pill pill_pending">Not enabled</span>
            )}
          </span>
        </div>
      </div>

      {isOwnAccount && !isEnabled ? (
        <div className="admin_two_factor_setup">
          {!setup ? (
            <button
              type="button"
              className="btn_secondary"
              disabled={isStarting}
              onClick={() => void handleStart()}
            >
              {isStarting ? (
                <>
                  <Loader2 className="animate-spin" size={16} /> Preparing setup…
                </>
              ) : (
                'Set up authenticator app'
              )}
            </button>
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={setup.qrCodeUrl} alt="Two-factor QR code" className="admin_two_factor_qr" />
              <p className="admin_permission_key">Secret: {setup.secret}</p>
              <label className="admin_two_factor_label" htmlFor="admin-2fa-token">
                Enter the 6-digit code from your authenticator app
              </label>
              <input
                id="admin-2fa-token"
                className="admin_two_factor_input"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
              />
              <button
                type="button"
                className="btn_secondary"
                disabled={isVerifying || token.trim().length < 6}
                onClick={() => void handleVerify()}
              >
                {isVerifying ? 'Verifying…' : 'Verify and enable'}
              </button>
            </>
          )}
        </div>
      ) : null}

      {backupCodes.length > 0 ? (
        <div className="admin_two_factor_backup">
          <strong>Backup codes</strong>
          <p>Save these codes now. They will not be shown again.</p>
          <ul>
            {backupCodes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
