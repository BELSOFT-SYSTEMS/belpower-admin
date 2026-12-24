import type { AdminProfile } from '@/types/adminAuth';

const SCHEDULE_ACTION_ROLES = new Set(['super_admin', 'admin', 'support']);

export function canManageScheduleActions(admin: AdminProfile | null): boolean {
  if (!admin) return false;
  if (admin.allAccess || admin.role === 'super_admin') return true;
  return SCHEDULE_ACTION_ROLES.has(admin.role);
}
