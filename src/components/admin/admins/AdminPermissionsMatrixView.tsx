'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ADMIN_PERMISSION_CATALOG } from '@/constants/adminPermissionCatalog';
import {
  fetchAdminPermissionsMatrix,
  type AdminPermissionsMatrix,
} from '@/lib/adminStaffSecurity';
import { ADMIN_ROLES, ADMIN_ROLE_LABELS } from '@/types/adminManagement';

export function AdminPermissionsMatrixView() {
  const [matrix, setMatrix] = useState<AdminPermissionsMatrix | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const result = await fetchAdminPermissionsMatrix();
        if (!cancelled) setMatrix(result);
      } catch (err) {
        if (!cancelled) {
          setMatrix(null);
          setError(err instanceof Error ? err.message : 'Failed to load permissions matrix');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const groupedCatalog = useMemo(() => {
    const groups = new Map<string, typeof ADMIN_PERMISSION_CATALOG>();
    for (const item of ADMIN_PERMISSION_CATALOG) {
      const list = groups.get(item.group) ?? [];
      list.push(item);
      groups.set(item.group, list);
    }
    return Array.from(groups.entries());
  }, []);

  if (isLoading) {
    return (
      <div className="empty_fallback" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
        <Loader2 className="animate-spin" size={18} />
        Loading permissions matrix…
      </div>
    );
  }

  if (error || !matrix) {
    return <p className="empty_fallback">{error || 'Permissions matrix unavailable.'}</p>;
  }

  return (
    <div className="admin_permissions_matrix">
      <div className="admin_permissions_matrix_roles">
        {ADMIN_ROLES.map((role) => (
          <div key={role} className="admin_permissions_matrix_role_card">
            <strong>{ADMIN_ROLE_LABELS[role]}</strong>
            <p>{matrix[role]?.description || '—'}</p>
            <span>{matrix[role]?.allAccess ? 'Full access' : 'Role defaults'}</span>
          </div>
        ))}
      </div>

      <div className="admin_permissions_matrix_scroll">
        <table className="admin_data_table">
          <thead>
            <tr>
              <th>Permission</th>
              {ADMIN_ROLES.map((role) => (
                <th key={role}>{ADMIN_ROLE_LABELS[role]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groupedCatalog.flatMap(([group, items]) => [
              <tr key={`${group}-heading`} className="admin_permissions_matrix_group">
                <td colSpan={ADMIN_ROLES.length + 1}>{group}</td>
              </tr>,
              ...items.map((item) => (
                <tr key={item.key}>
                  <td>
                    <div>{item.label}</div>
                    <div className="admin_permission_key">{item.key}</div>
                  </td>
                  {ADMIN_ROLES.map((role) => (
                    <td key={`${item.key}-${role}`}>
                      {matrix[role]?.permissions?.[item.key] ? 'Yes' : '—'}
                    </td>
                  ))}
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
    </div>
  );
}
