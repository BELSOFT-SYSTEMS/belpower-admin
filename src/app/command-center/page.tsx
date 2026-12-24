'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  FaHome,
  FaUsers,
  FaClipboardList,
  FaClock,
  FaExpand,
  FaShieldAlt,
  FaHandshake,
  FaBuilding,
  FaWallet,
} from 'react-icons/fa';
import { AdminDemoToggle } from '@/components/admin/ui/AdminDemoToggle';
import { useIsAdminDemoMode } from '@/context/AdminDemoContext';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import { Loader2 } from 'lucide-react';
import '@/styles/adminHome.css';
import '@/styles/adminShared.css';
import { formatPrice } from '@/utils/FormatPrice';
import { formatLastActive } from '@/utils/formatLastActive';
import { getInitialsFromDisplayName } from '@/utils/userAvatar';
import { ProtectedRoute } from '@/components/admin/ProtectedRoute';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { getDefaultAdminPath } from '@/utils/adminNavAccess';
import { formatAdminRole, getRolePillClass } from '@/utils/adminRoleDisplay';
import { useDashboardOverview } from '@/hooks/useDashboardOverview';
import {
  mapCountChartPoints,
  mapRevenueChartPoints,
  showRevenueChart,
  showTotalPayments,
} from '@/lib/adminDashboard';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildDashboardReturn, withAdminReturn } from '@/utils/adminReturnNavigation';
import {
  HOME_AUDIENCE_OPTIONS,
  readStoredHomeAudiences,
  resolveHomeAudiences,
  writeStoredHomeAudiences,
  type HomeAudience,
} from '@/utils/adminHomeAudience';

type StatCard = {
  key: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  border: string;
  href: string;
};

function DashboardHome() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const userIdFilter = searchParams.get('userId') ?? undefined;
  const { displayName, admin, canAccess } = useAdminAuth();
  const canViewDashboard = canAccess('dashboard.view');
  const canViewFraud = canAccess('fraud.view');
  const canViewUsers = canAccess('users.list');
  const canViewPartners = canAccess('partners.list');
  const canViewBusinesses = canAccess('businesses.list');
  const [expandedChart, setExpandedChart] = useState<string | null>(null);
  const demoMode = useIsAdminDemoMode();
  const skipPathRefreshRef = useRef(true);
  const allowedAudiences = useMemo<HomeAudience[]>(() => {
    const next: HomeAudience[] = [];
    if (canViewUsers) next.push('users');
    if (canViewPartners) next.push('partners');
    if (canViewBusinesses) next.push('business');
    return next;
  }, [canViewUsers, canViewPartners, canViewBusinesses]);
  const [audiences, setAudiences] = useState<HomeAudience[]>(() =>
    resolveHomeAudiences([], allowedAudiences)
  );
  const { data, isLoading, error, refresh } = useDashboardOverview({
    userId: userIdFilter,
    audiences,
  });

  useEffect(() => {
    setAudiences(resolveHomeAudiences(readStoredHomeAudiences(), allowedAudiences));
  }, [allowedAudiences]);

  const showUsers = audiences.includes('users');
  const showPartners = audiences.includes('partners') && Boolean(data?.partnersOps?.visible);
  const showBusinesses = audiences.includes('business') && Boolean(data?.businessesOps?.visible);
  const splitCharts = audiences.length > 1;
  const growthLabel =
    data?.charts?.growthLabel ||
    data?.filters?.growthLabel ||
    (audiences.length === 1
      ? audiences[0] === 'partners'
        ? 'Partner growth'
        : audiences[0] === 'business'
          ? 'Business growth'
          : 'User growth'
      : 'Audience growth');
  const activeLabel =
    audiences.length === 1
      ? audiences[0] === 'partners'
        ? 'Active Partners'
        : audiences[0] === 'business'
          ? 'Active Businesses'
          : 'Active Users'
      : 'Active accounts';

  const toggleAudience = (audience: HomeAudience) => {
    setAudiences((current) => {
      const selected = current.includes(audience)
        ? current.filter((item) => item !== audience)
        : [...current, audience];
      const next = selected.length > 0 ? selected : current;
      writeStoredHomeAudiences(next);
      return next;
    });
  };

  useEffect(() => {
    if (getAdminDemoMode()) return;

    if (skipPathRefreshRef.current) {
      skipPathRefreshRef.current = false;
      return;
    }

    if (pathname === '/command-center') {
      refresh({ silent: true });
    }
  }, [pathname, refresh]);

  const showInternalTestBadge = Boolean(data?.filters?.canViewInternalTestUsers);
  const appliedUserId = data?.filters?.appliedUserId ?? userIdFilter ?? null;

  const showPayments = showTotalPayments(data?.stats);
  const showRevenue = showRevenueChart(data?.charts);
  const dashboardReturn = useMemo(() => buildDashboardReturn(), []);

  const revenueData = useMemo(
    () =>
      mapRevenueChartPoints(data?.charts).map((point) => ({
        month: point.label,
        revenue: point.value,
        users: point.users ?? 0,
        partners: point.partners ?? 0,
        business: point.business ?? 0,
      })),
    [data?.charts]
  );

  const userGrowthData = useMemo(
    () =>
      mapCountChartPoints(data?.charts?.userGrowth).map((point) => ({
        month: point.label,
        users: splitCharts ? point.users ?? 0 : point.value,
        partners: point.partners ?? 0,
        business: point.business ?? 0,
        total: point.value,
      })),
    [data?.charts?.userGrowth, splitCharts]
  );

  const transactionVolumeData = useMemo(
    () =>
      mapCountChartPoints(data?.charts?.transactionVolume).map((point) => ({
        month: point.label,
        volume: point.value,
        users: point.users ?? 0,
        partners: point.partners ?? 0,
        business: point.business ?? 0,
      })),
    [data?.charts?.transactionVolume]
  );

  const statCards = useMemo<StatCard[]>(() => {
    if (!data?.stats) return [];

    const cards: StatCard[] = [];

    if (showPayments) {
      cards.push({
        key: 'totalPayments',
        icon: <FaHome className="text-green-500 text-2xl" />,
        label: 'Total Payments',
        value: formatPrice(data.stats.totalPayments.amount),
        border: 'border-green-200',
        href: showUsers ? '/command-center/wallet' : '/command-center/transactions',
      });
    }

    cards.push(
      {
        key: 'totalTransactions',
        icon: <FaClipboardList className="text-blue-500 text-2xl" />,
        label: 'Total Transactions',
        value: data.stats.totalTransactions.toLocaleString(),
        border: 'border-blue-200',
        href: '/command-center/transactions',
      },
      {
        key: 'activeUsers',
        icon: <FaUsers className="text-purple-500 text-2xl" />,
        label: activeLabel,
        value: data.stats.activeUsers.toLocaleString(),
        border: 'border-purple-200',
        href:
          audiences.length === 1 && audiences[0] === 'partners'
            ? '/command-center/partners'
            : audiences.length === 1 && audiences[0] === 'business'
              ? '/command-center/businesses'
              : '/command-center/users',
      },
      {
        key: 'pendingTransactions',
        icon: <FaClock className="text-yellow-500 text-2xl" />,
        label: 'Pending Transactions',
        value: data.stats.pendingTransactions.toLocaleString(),
        border: 'border-yellow-200',
        href: '/command-center/transactions?status=pending',
      }
    );

    if (showUsers) {
      if (canViewFraud && data.fraudSummary?.visible) {
        cards.push({
          key: 'fraudAlerts',
          icon: <FaShieldAlt className="text-red-500 text-2xl" />,
          label: 'Fraud Alerts',
          value: (data.fraudSummary.openCount ?? 0).toLocaleString(),
          border: 'border-red-200',
          href: '/command-center/security/fraud-events',
        });
      }
    }

    if (showPartners && data.partnersOps) {
      cards.push(
        {
          key: 'pendingPartnerReviews',
          icon: <FaHandshake className="text-orange-500 text-2xl" />,
          label: 'Pending partner reviews',
          value: (data.partnersOps.pendingReviews ?? 0).toLocaleString(),
          border: 'border-orange-200',
          href: '/command-center/partners?status=pending_review',
        },
        {
          key: 'lowPartnerBalances',
          icon: <FaWallet className="text-amber-500 text-2xl" />,
          label: 'Low partner balances',
          value: (data.partnersOps.lowBalanceCount ?? 0).toLocaleString(),
          border: 'border-amber-200',
          href: '/command-center/partners',
        }
      );

      if (data.partnersOps.pendingDeposits != null) {
        cards.push({
          key: 'pendingPartnerDeposits',
          icon: <FaWallet className="text-emerald-500 text-2xl" />,
          label: 'Pending partner deposits',
          value: data.partnersOps.pendingDeposits.toLocaleString(),
          border: 'border-emerald-200',
          href: '/command-center/partners',
        });
      }
    }

    if (showBusinesses && data.businessesOps) {
      cards.push(
        {
          key: 'totalBusinesses',
          icon: <FaBuilding className="text-indigo-500 text-2xl" />,
          label: 'Businesses',
          value: (data.businessesOps.total ?? 0).toLocaleString(),
          border: 'border-indigo-200',
          href: '/command-center/businesses',
        },
        {
          key: 'suspendedBusinesses',
          icon: <FaBuilding className="text-rose-500 text-2xl" />,
          label: 'Suspended businesses',
          value: (data.businessesOps.suspended ?? 0).toLocaleString(),
          border: 'border-rose-200',
          href: '/command-center/businesses?status=suspended',
        }
      );
    }

    return cards;
  }, [
    data?.stats,
    data?.fraudSummary,
    data?.partnersOps,
    data?.businessesOps,
    showPayments,
    canViewFraud,
    showUsers,
    showPartners,
    showBusinesses,
    activeLabel,
    audiences,
  ]);

  useEffect(() => {
    if (!canViewDashboard) {
      router.replace(getDefaultAdminPath(admin));
    }
  }, [admin, canViewDashboard, router]);

  if (!canViewDashboard) {
    return (
      <div className="admin_homePage admin_home_loading">
        <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
      </div>
    );
  }

  if (isLoading && !data) {
    return (
      <div className="admin_homePage admin_home_loading">
        <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
        <p>Loading dashboard…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin_homePage admin_home_loading">
        <p className="admin_home_error">{error}</p>
        <button type="button" className="admin_home_retry" onClick={() => refresh()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="admin_homePage">
      <div className="admin_home_welcome_row">
        <div className="admin_home_welcome">
          <h1>Welcome, {displayName}</h1>
          {admin?.role ? (
            <span className={getRolePillClass(admin.role)}>{formatAdminRole(admin.role)}</span>
          ) : null}
        </div>
        <AdminDemoToggle />
      </div>

      {appliedUserId && !demoMode && showUsers && (
        <p className="dashboard_user_filter_note">
          Recent transactions filtered to user <code>{appliedUserId}</code>. Stats and charts remain
          global.
        </p>
      )}

      {allowedAudiences.length > 0 ? (
        <fieldset className="home_audience_filters">
          <legend>Show on home</legend>
          {HOME_AUDIENCE_OPTIONS.filter((option) => allowedAudiences.includes(option.id)).map(
            (option) => (
              <label key={option.id} className="home_audience_option">
                <input
                  type="checkbox"
                  checked={audiences.includes(option.id)}
                  onChange={() => toggleAudience(option.id)}
                />
                <span>{option.label}</span>
              </label>
            )
          )}
        </fieldset>
      ) : null}

      <section className="stats_section">
        {statCards.length > 0 ? (
          statCards.map((stat) => (
            <Link
              key={stat.key}
              href={stat.href}
              className={`stats_card stats_card_link ${stat.border}`}
            >
              <div>{stat.icon}</div>
              <div>
                <h2>{stat.value}</h2>
                <p>{stat.label}</p>
              </div>
            </Link>
          ))
        ) : (
          <div className="empty_fallback">No stats available</div>
        )}
      </section>

      <div className="content_grid">
        <div className="left_column">
          <div className="card">
            <h2>Recent Transactions</h2>
            <div className="card_list">
              {data?.recentTransactions?.length ? (
                data.recentTransactions.map((tx) => (
                  <Link
                    key={tx.id}
                    href={withAdminReturn(
                      `/command-center/transactions/${tx.id}`,
                      dashboardReturn
                    )}
                    className="card_item card_item_link"
                  >
                    <div className="card_avatar">{getInitialsFromDisplayName(tx.userName)}</div>
                    <div className="card_content">
                      <p className="card_name">{tx.userName}</p>
                      <p className="card_amount">{formatPrice(tx.amount)}</p>
                    </div>
                    <div className="card_meta">
                      {showInternalTestBadge && tx.isInternalTestAccount && (
                        <span className="pill pill_internal_test" title="Internal test account">
                          Internal test
                        </span>
                      )}
                      <p className="card_time">{formatLastActive(tx.createdAt)}</p>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="empty_fallback">No recent transactions</p>
              )}
            </div>
          </div>

          {showUsers ? (
          <div className="card">
            <h2>New Users</h2>
            <div className="card_list">
              {data?.newUsers?.length ? (
                data.newUsers.map((user) => (
                  <Link
                    key={user.id}
                    href={withAdminReturn(`/command-center/users/${user.id}`, dashboardReturn)}
                    className="card_item card_item_link"
                  >
                    <div className="card_avatar">{getInitialsFromDisplayName(user.fullName)}</div>
                    <div className="card_content">
                      <p className="card_name">{user.fullName}</p>
                    </div>
                    <div className="card_meta">
                      {showInternalTestBadge && user.isInternalTestAccount && (
                        <span className="pill pill_internal_test" title="Internal test account">
                          Internal test
                        </span>
                      )}
                      <p className="card_time">{formatLastActive(user.createdAt)}</p>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="empty_fallback">No new users</p>
              )}
            </div>
          </div>
          ) : null}

          {showPartners ? (
            <div className="card">
              <h2>Pending partner reviews</h2>
              <div className="card_list">
                {data?.partnersOps?.recentPendingReviews?.length ? (
                  data.partnersOps.recentPendingReviews.map((partner) => (
                    <Link
                      key={partner.id}
                      href={withAdminReturn(
                        `/command-center/partners/${partner.id}`,
                        dashboardReturn
                      )}
                      className="card_item card_item_link"
                    >
                      <div className="card_avatar">
                        {getInitialsFromDisplayName(partner.displayName)}
                      </div>
                      <div className="card_content">
                        <p className="card_name">{partner.displayName}</p>
                        <p className="card_amount">{partner.email}</p>
                      </div>
                      <div className="card_meta">
                        <p className="card_time">{formatLastActive(partner.createdAt)}</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="empty_fallback">No pending partner reviews</p>
                )}
              </div>
            </div>
          ) : null}

          {showBusinesses ? (
            <div className="card">
              <h2>Recent businesses</h2>
              <div className="card_list">
                {data?.businessesOps?.recent?.length ? (
                  data.businessesOps.recent.map((business) => (
                    <Link
                      key={business.id}
                      href={withAdminReturn(
                        `/command-center/businesses/${business.id}`,
                        dashboardReturn
                      )}
                      className="card_item card_item_link"
                    >
                      <div className="card_avatar">
                        {getInitialsFromDisplayName(business.businessName)}
                      </div>
                      <div className="card_content">
                        <p className="card_name">{business.businessName}</p>
                        <p className="card_amount">{business.email}</p>
                      </div>
                      <div className="card_meta">
                        <p className="card_time">
                          {business.createdAt ? formatLastActive(business.createdAt) : '—'}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <p className="empty_fallback">No businesses yet</p>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="right_column">
          {showRevenue && (
            <div className="chart_card">
              <h2>Revenue Overview</h2>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                  <YAxis stroke="#6b7280" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '0.5rem',
                    }}
                    formatter={(value: unknown) =>
                      typeof value === 'number' ? formatPrice(value) : String(value || '')
                    }
                  />
                  <Legend />
                  {splitCharts ? (
                    <>
                      <Line type="monotone" dataKey="revenue" name="Total" stroke="#000041" strokeWidth={2} dot={false} />
                      {showUsers ? <Line type="monotone" dataKey="users" name="Users" stroke="#0064FF" strokeWidth={2} dot={false} /> : null}
                      {audiences.includes('partners') ? <Line type="monotone" dataKey="partners" name="Partners" stroke="#f59e0b" strokeWidth={2} dot={false} /> : null}
                      {audiences.includes('business') ? <Line type="monotone" dataKey="business" name="Business" stroke="#6366f1" strokeWidth={2} dot={false} /> : null}
                    </>
                  ) : (
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke="#0064FF"
                      strokeWidth={2}
                      dot={{ fill: '#0064FF' }}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
              <button className="view_button" onClick={() => setExpandedChart('revenue')}>
                <FaExpand /> View
              </button>
            </div>
          )}

          <div className="chart_card">
            <h2>{growthLabel}</h2>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={userGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                  }}
                />
                <Legend />
                {splitCharts ? (
                  <>
                    {showUsers ? <Bar dataKey="users" name="Users" fill="#0064FF" radius={[4, 4, 0, 0]} /> : null}
                    {audiences.includes('partners') ? <Bar dataKey="partners" name="Partners" fill="#f59e0b" radius={[4, 4, 0, 0]} /> : null}
                    {audiences.includes('business') ? <Bar dataKey="business" name="Business" fill="#6366f1" radius={[4, 4, 0, 0]} /> : null}
                  </>
                ) : (
                  <Bar dataKey="users" fill="#0064FF" radius={[4, 4, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
            <button className="view_button" onClick={() => setExpandedChart('userGrowth')}>
              <FaExpand /> View
            </button>
          </div>

          <div className="chart_card">
            <h2>Transaction Volume</h2>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={transactionVolumeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                <YAxis stroke="#6b7280" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.5rem',
                  }}
                />
                <Legend />
                {splitCharts ? (
                  <>
                    <Area type="monotone" dataKey="volume" name="Total" stroke="#000041" fill="#000041" fillOpacity={0.12} />
                    {showUsers ? <Area type="monotone" dataKey="users" name="Users" stroke="#0064FF" fill="#0064FF" fillOpacity={0.18} /> : null}
                    {audiences.includes('partners') ? <Area type="monotone" dataKey="partners" name="Partners" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.18} /> : null}
                    {audiences.includes('business') ? <Area type="monotone" dataKey="business" name="Business" stroke="#6366f1" fill="#6366f1" fillOpacity={0.18} /> : null}
                  </>
                ) : (
                  <Area
                    type="monotone"
                    dataKey="volume"
                    stroke="#0064FF"
                    fill="#0064FF"
                    fillOpacity={0.3}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
            <button className="view_button" onClick={() => setExpandedChart('transactionVolume')}>
              <FaExpand /> View
            </button>
          </div>
        </div>
      </div>

      {expandedChart && (
        <div className="chart_modal" onClick={() => setExpandedChart(null)}>
          <div className="chart_modal_content" onClick={(e) => e.stopPropagation()}>
            <button className="close_modal" onClick={() => setExpandedChart(null)}>
              ✕
            </button>
            {expandedChart === 'revenue' && showRevenue && (
              <>
                <h2>Revenue Overview</h2>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={revenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#6b7280" fontSize={14} />
                    <YAxis stroke="#6b7280" fontSize={14} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                      }}
                      formatter={(value: unknown) =>
                        typeof value === 'number' ? formatPrice(value) : String(value || '')
                      }
                    />
                    <Legend />
                    {splitCharts ? (
                      <>
                        <Line type="monotone" dataKey="revenue" name="Total" stroke="#000041" strokeWidth={3} />
                        {showUsers ? <Line type="monotone" dataKey="users" name="Users" stroke="#0064FF" strokeWidth={3} /> : null}
                        {audiences.includes('partners') ? <Line type="monotone" dataKey="partners" name="Partners" stroke="#f59e0b" strokeWidth={3} /> : null}
                        {audiences.includes('business') ? <Line type="monotone" dataKey="business" name="Business" stroke="#6366f1" strokeWidth={3} /> : null}
                      </>
                    ) : (
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#0064FF"
                        strokeWidth={3}
                        dot={{ fill: '#0064FF', r: 6 }}
                      />
                    )}
                  </LineChart>
                </ResponsiveContainer>
              </>
            )}
            {expandedChart === 'userGrowth' && (
              <>
                <h2>{growthLabel}</h2>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={userGrowthData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#6b7280" fontSize={14} />
                    <YAxis stroke="#6b7280" fontSize={14} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                      }}
                    />
                    <Legend />
                    {splitCharts ? (
                      <>
                        {showUsers ? <Bar dataKey="users" name="Users" fill="#0064FF" radius={[8, 8, 0, 0]} /> : null}
                        {audiences.includes('partners') ? <Bar dataKey="partners" name="Partners" fill="#f59e0b" radius={[8, 8, 0, 0]} /> : null}
                        {audiences.includes('business') ? <Bar dataKey="business" name="Business" fill="#6366f1" radius={[8, 8, 0, 0]} /> : null}
                      </>
                    ) : (
                      <Bar dataKey="users" fill="#0064FF" radius={[8, 8, 0, 0]} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
            {expandedChart === 'transactionVolume' && (
              <>
                <h2>Transaction Volume</h2>
                <ResponsiveContainer width="100%" height={400}>
                  <AreaChart data={transactionVolumeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" stroke="#6b7280" fontSize={14} />
                    <YAxis stroke="#6b7280" fontSize={14} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '0.5rem',
                      }}
                    />
                    <Legend />
                    {splitCharts ? (
                      <>
                        <Area type="monotone" dataKey="volume" name="Total" stroke="#000041" fill="#000041" fillOpacity={0.12} />
                        {showUsers ? <Area type="monotone" dataKey="users" name="Users" stroke="#0064FF" fill="#0064FF" fillOpacity={0.18} /> : null}
                        {audiences.includes('partners') ? <Area type="monotone" dataKey="partners" name="Partners" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.18} /> : null}
                        {audiences.includes('business') ? <Area type="monotone" dataKey="business" name="Business" stroke="#6366f1" fill="#6366f1" fillOpacity={0.18} /> : null}
                      </>
                    ) : (
                      <Area
                        type="monotone"
                        dataKey="volume"
                        stroke="#0064FF"
                        fill="#0064FF"
                        fillOpacity={0.3}
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute>
      <DashboardHome />
    </ProtectedRoute>
  );
}
