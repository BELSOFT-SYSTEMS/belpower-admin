import {
  ADMIN_NAV_ITEMS,
  type AdminNavItem,
} from '@/constants/adminNavPermissions';
import { canAccess } from '@/lib/adminAuth';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import type { AdminProfile } from '@/types/adminAuth';
import { canAccessAnalyticsReports } from '@/utils/adminAnalyticsAccess';
import { canAccessAdminManagement } from '@/utils/adminManagementAccess';
import { isSuperAdminActor } from '@/utils/adminInternalTestAccess';
import { isPublicAdminRoute } from '@/utils/adminPublicRoutes';

const HIDDEN_ADMIN_PATHS = ['/command-center/messages', '/command-center/schedules'] as const;

export function canAccessPermission(
  admin: AdminProfile | null,
  permissionKey: string
): boolean {
  if (!admin) return getAdminDemoMode();
  return canAccess(admin, permissionKey);
}

export function isAdminNavItemVisible(
  item: AdminNavItem,
  admin: AdminProfile | null
): boolean {
  if (item.analyticsAccess) {
    return canAccessAnalyticsReports(admin);
  }
  if (item.superAdminOnly) {
    return isSuperAdminActor(admin);
  }
  if (item.href === '/command-center/admins') {
    return canAccessAdminManagement(admin);
  }
  return !item.permission || canAccessPermission(admin, item.permission);
}

export function getVisibleAdminNavItems(admin: AdminProfile | null): AdminNavItem[] {
  return ADMIN_NAV_ITEMS.filter((item) => isAdminNavItemVisible(item, admin));
}

export function getDefaultAdminPath(admin: AdminProfile | null): string {
  return getVisibleAdminNavItems(admin)[0]?.href ?? '/command-center/notifications';
}

function matchesAdminPath(pathname: string, href: string): boolean {
  if (href === '/command-center') return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function canAccessAdminPath(
  pathname: string | null | undefined,
  admin: AdminProfile | null
): boolean {
  if (!pathname) return true;
  if (isPublicAdminRoute(pathname)) return true;
  if (HIDDEN_ADMIN_PATHS.some((path) => matchesAdminPath(pathname, path))) {
    return false;
  }

  if (pathname === '/command-center') {
    return canAccessPermission(admin, 'dashboard.view');
  }

  if (matchesAdminPath(pathname, '/command-center/meter-requests')) {
    return canAccessPermission(admin, 'meters.verify');
  }

  const matched = [...ADMIN_NAV_ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => matchesAdminPath(pathname, item.href));

  if (!matched) return true;
  return isAdminNavItemVisible(matched, admin);
}

export function resolveAdminLandingPath(
  from: string | null | undefined,
  admin: AdminProfile | null
): string {
  const fallback = getDefaultAdminPath(admin);
  if (!from) return fallback;

  const path = from.split('?')[0] || fallback;
  if (!path.startsWith('/command-center')) return fallback;
  if (isPublicAdminRoute(path)) return fallback;
  if (!canAccessAdminPath(path, admin)) return fallback;
  return from.startsWith('/command-center') ? from : fallback;
}
