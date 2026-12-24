'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminAuth } from '@/context/AdminAuthContext';
import {
  fetchAdminStaffSessions,
  revokeAdminStaffSession,
  type AdminStaffSession,
} from '@/lib/adminStaffSecurity';
import { formatAdminDateTime } from '@/utils/formatAdminDate';

type AdminSessionsPanelProps = {
  adminId?: string;
  title?: string;
};

export function AdminSessionsPanel({
  adminId,
  title = 'Active sessions',
}: AdminSessionsPanelProps) {
  const { admin: actor } = useAdminAuth();
  const canRevoke = actor?.role === 'super_admin' || Boolean(actor?.allAccess);
  const [sessions, setSessions] = useState<AdminStaffSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchAdminStaffSessions(adminId);
      setSessions(result);
    } catch (err) {
      setSessions([]);
      setError(err instanceof Error ? err.message : 'Failed to load sessions');
    } finally {
      setIsLoading(false);
    }
  }, [adminId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRevoke = async (session: AdminStaffSession) => {
    setRevokingId(session.id);
    try {
      await revokeAdminStaffSession(session.id);
      toast.success('Session revoked');
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to revoke session');
    } finally {
      setRevokingId(null);
    }
  };

  return (
    <div className="admin_sessions_panel">
      <h2 className="overview_section_title">{title}</h2>
      <p className="activity_log_hint">
        Current sign-in sessions for this staff account. Super admins can revoke a session to force
        sign-out.
      </p>

      {isLoading ? (
        <div className="empty_fallback" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <Loader2 className="animate-spin" size={18} />
          Loading sessions…
        </div>
      ) : error ? (
        <p className="empty_fallback">{error}</p>
      ) : sessions.length === 0 ? (
        <p className="empty_fallback">No active sessions.</p>
      ) : (
        <table className="admin_data_table">
          <thead>
            <tr>
              <th>Device</th>
              <th>IP</th>
              <th>Started</th>
              <th>Expires</th>
              <th>Status</th>
              {canRevoke ? <th>Action</th> : null}
            </tr>
          </thead>
          <tbody>
            {sessions.map((session) => (
              <tr key={session.id}>
                <td>{session.userAgent}</td>
                <td>{session.ipAddress}</td>
                <td>{session.createdAt ? formatAdminDateTime(session.createdAt) : '—'}</td>
                <td>{session.expiresAt ? formatAdminDateTime(session.expiresAt) : '—'}</td>
                <td>
                  {session.isCurrent ? (
                    <span className="pill pill_active">Current</span>
                  ) : (
                    <span className="pill">Active</span>
                  )}
                </td>
                {canRevoke ? (
                  <td>
                    <button
                      type="button"
                      className="btn_secondary"
                      disabled={revokingId === session.id || session.isCurrent}
                      onClick={() => void handleRevoke(session)}
                    >
                      {revokingId === session.id ? 'Revoking…' : 'Revoke'}
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
