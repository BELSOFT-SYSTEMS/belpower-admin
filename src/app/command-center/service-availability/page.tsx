'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { FaCheckCircle, FaTimesCircle, FaCircle, FaSyncAlt } from 'react-icons/fa';
import { Loader2 } from 'lucide-react';
import '@/styles/adminServiceAvailability.css';
import '@/styles/adminShared.css';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { useAdminServiceReliability } from '@/hooks/useAdminServiceReliability';
import { useAdminDiscoStatus } from '@/hooks/useAdminDiscoStatus';
import { formatAdminDateTime } from '@/utils/formatAdminDate';
import type { ReliabilityFilter } from '@/types/adminServiceReliability';
import {
  RELIABILITY_FILTERS,
  filterReliabilityProviders,
  getReliabilityHealthConfig,
  getReliabilityProviderIcon,
  getReliabilityProviderName,
} from '@/utils/serviceReliabilityDisplay';

const HEALTH_ICONS = {
  healthy: FaCheckCircle,
  watch: FaCircle,
  degraded: FaCircle,
  offline: FaTimesCircle,
} as const;

function formatPercent(value: number | null | undefined) {
  return value == null ? '—' : `${value}%`;
}

function networkBarWidths(network: {
  successPercentage: number | null;
  failurePercentage: number | null;
  pendingPercentage: number;
}) {
  const success = network.successPercentage ?? 0;
  const failure = network.failurePercentage ?? 0;
  const pending = network.pendingPercentage ?? 0;
  const total = success + failure + pending;
  if (total <= 0) return { success: 0, failure: 0, pending: 0 };
  return {
    success: (success / total) * 100,
    failure: (failure / total) * 100,
    pending: (pending / total) * 100,
  };
}

export default function ServiceAvailabilityPage() {
  const { canAccess } = useAdminAuth();
  const canViewPage = canAccess('services.availability');
  const canViewDisco = canAccess('disco.manage') || canViewPage;
  const canCheckDisco = canAccess('disco.manage');
  const [activeFilter, setActiveFilter] = useState<ReliabilityFilter>('ALL');
  const [networkOpen, setNetworkOpen] = useState(false);

  const { data, isLoading, isRefreshing, error, refresh } = useAdminServiceReliability({
    enabled: canViewPage,
  });
  const disco = useAdminDiscoStatus(canViewPage && canViewDisco);

  const filteredProviders = useMemo(() => {
    if (!data) return [];
    return filterReliabilityProviders(data.providers, activeFilter);
  }, [data, activeFilter]);

  const network = data?.networkAvailability ?? null;
  const NetworkHealthIcon = network ? HEALTH_ICONS[network.health] : FaCircle;
  const networkBars = network ? networkBarWidths(network) : null;

  const summary = data?.summary ?? {
    healthy: 0,
    watch: 0,
    degraded: 0,
    offline: 0,
    total: 0,
  };

  const availabilityStats = [
    {
      key: 'healthy',
      icon: <FaCheckCircle className="text-green-500 text-xl" />,
      label: 'Healthy',
      value: String(summary.healthy),
      border: 'border-green-200',
    },
    {
      key: 'watch',
      icon: <FaCircle className="text-amber-500 text-xl" />,
      label: 'Watch',
      value: String(summary.watch),
      border: 'border-amber-200',
    },
    {
      key: 'degraded',
      icon: <FaCircle className="text-orange-500 text-xl" />,
      label: 'Degraded',
      value: String(summary.degraded),
      border: 'border-orange-200',
    },
    {
      key: 'offline',
      icon: <FaTimesCircle className="text-red-500 text-xl" />,
      label: 'Offline',
      value: String(summary.offline),
      border: 'border-red-200',
    },
  ];

  if (!canViewPage) {
    return (
      <div className="service_availability_page">
        <h1>Service Availability</h1>
        <p className="empty_fallback">You do not have access to service availability.</p>
      </div>
    );
  }

  return (
    <div className="service_availability_page">
      <div className="service_page_header">
        <div>
          <h1>Service Availability</h1>
          <p className="page_subtitle">
            Live BelPower network and provider reliability for electricity, data, cable TV, and airtime.
          </p>
        </div>
        <div className="service_page_actions">
          {data?.fetchedAt && (
            <p className="service_last_updated">
              Updated {new Date(data.fetchedAt).toLocaleString()}
            </p>
          )}
          <button
            type="button"
            className="service_refresh_btn"
            onClick={() => {
              refresh();
              if (canViewDisco) void disco.refresh();
            }}
            disabled={isLoading || isRefreshing || disco.isLoading}
          >
            {isRefreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FaSyncAlt />
            )}
            Refresh
          </button>
        </div>
      </div>

      {network ? (
        <button
          type="button"
          className={`network_card health_${network.health}`}
          onClick={() => setNetworkOpen(true)}
        >
          <div className="network_card_main">
            <div className="network_card_score">
              <p className="network_card_kicker">BelPower network</p>
              <div className="network_card_headline">
                <h2>{formatPercent(network.availabilityPercentage)}</h2>
                <span className="network_health_pill">
                  <NetworkHealthIcon aria-hidden />
                  {network.healthLabel}
                </span>
              </div>
              <p className="network_card_hint">
                Last {network.windowMinutes} minutes · View details
              </p>
            </div>
            <div className="network_mini_stats">
              <div>
                <span>Success</span>
                <strong>{formatPercent(network.successPercentage)}</strong>
              </div>
              <div>
                <span>Failure</span>
                <strong>{formatPercent(network.failurePercentage)}</strong>
              </div>
              <div>
                <span>Pending</span>
                <strong>{formatPercent(network.pendingPercentage)}</strong>
              </div>
            </div>
          </div>
          <div className="reliability_bar" aria-hidden>
            <span
              className="reliability_bar_success"
              style={{ width: `${networkBars?.success ?? 0}%` }}
            />
            <span
              className="reliability_bar_pending"
              style={{ width: `${networkBars?.pending ?? 0}%` }}
            />
            <span
              className="reliability_bar_failure"
              style={{ width: `${networkBars?.failure ?? 0}%` }}
            />
          </div>
        </button>
      ) : isLoading && !data ? (
        <div className="network_card border-gray-200">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
          <h2>—</h2>
        </div>
      ) : null}

      <section className="stats_section">
        {isLoading && !data
          ? Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="stats_card border-gray-200">
                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
                <h2>—</h2>
              </div>
            ))
          : availabilityStats.map((stat) => (
              <div key={stat.key} className={`${stat.border} stats_card`}>
                <div className="stats_card_top">
                  <p>{stat.label}</p>
                  {stat.icon}
                </div>
                <h2>{stat.value}</h2>
              </div>
            ))}
      </section>

      <div className="filter_bar">
        {RELIABILITY_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            className={`filter_btn ${activeFilter === filter.value ? 'active' : ''}`}
            onClick={() => setActiveFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="service_error_panel">
          <p>{error}</p>
          <button type="button" className="service_refresh_btn" onClick={() => refresh()}>
            Try again
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="service_loading_panel">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          <p>Loading provider reliability…</p>
        </div>
      ) : (
        <div className="services_grid">
          {filteredProviders.length > 0 ? (
            filteredProviders.map((provider) => {
              const health = getReliabilityHealthConfig(provider.health);
              const HealthIcon = HEALTH_ICONS[provider.health];

              return (
                <article
                  key={`${provider.vertical}-${provider.discoCode}`}
                  className="service_card"
                >
                  <div className="service_card_header">
                    <div className="service_identity">
                      <div className="service_logo_wrap">
                        <Image
                          src={getReliabilityProviderIcon(provider)}
                          alt={getReliabilityProviderName(provider)}
                          width={40}
                          height={40}
                          onError={(e) => {
                            e.currentTarget.src = '/electricity.png';
                          }}
                        />
                      </div>
                      <div>
                        <h3>{getReliabilityProviderName(provider)}</h3>
                        <p>
                          {provider.verticalLabel} · {provider.discoCode}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className={`service_avail_badge ${health.badgeClass}`}>
                    {health.badge}
                  </div>

                  <dl className="service_meta">
                    <div>
                      <dt>Success</dt>
                      <dd>{provider.successPercentage}%</dd>
                    </div>
                    <div>
                      <dt>Failure</dt>
                      <dd>{provider.failurePercentage}%</dd>
                    </div>
                    <div>
                      <dt>Pending</dt>
                      <dd>{provider.pendingPercentage}%</dd>
                    </div>
                    <div>
                      <dt>Online</dt>
                      <dd>{provider.providerOnline ? 'Yes' : 'No'}</dd>
                    </div>
                  </dl>

                  <div className="reliability_bar" aria-hidden>
                    <span
                      className="reliability_bar_success"
                      style={{ width: `${provider.successPercentage}%` }}
                    />
                    <span
                      className="reliability_bar_pending"
                      style={{ width: `${provider.pendingPercentage}%` }}
                    />
                    <span
                      className="reliability_bar_failure"
                      style={{ width: `${provider.failurePercentage}%` }}
                    />
                  </div>

                  <div className={`service_health_status ${health.statusClass}`}>
                    <HealthIcon className="service_health_icon" aria-hidden />
                    <span>{health.label}</span>
                  </div>
                </article>
              );
            })
          ) : (
            <p className="empty_fallback">
              {data?.providersUnavailable
                ? 'Provider reliability is unavailable right now.'
                : 'No providers match this filter.'}
            </p>
          )}
        </div>
      )}

      {canViewDisco ? (
        <section className="disco_status_section">
          <div className="disco_status_header">
            <div>
              <h2>Disco Status</h2>
              <p>Live availability checks for electricity, mobile, and cable providers.</p>
            </div>
            {canCheckDisco ? (
              <button
                type="button"
                className="service_refresh_btn"
                onClick={() => void disco.runCheck()}
                disabled={disco.isChecking || disco.isLoading}
              >
                {disco.isChecking ? <Loader2 className="h-4 w-4 animate-spin" /> : <FaSyncAlt />}
                Check now
              </button>
            ) : null}
          </div>

          {disco.error ? (
            <div className="service_error_panel">
              <p>{disco.error}</p>
              <button type="button" className="service_refresh_btn" onClick={() => void disco.refresh()}>
                Try again
              </button>
            </div>
          ) : disco.isLoading ? (
            <div className="service_loading_panel">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
              <p>Loading disco status…</p>
            </div>
          ) : disco.items.length === 0 ? (
            <p className="empty_fallback">No disco status records yet.</p>
          ) : (
            <div className="disco_status_table_wrap">
              <table className="admin_data_table disco_status_table">
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Online</th>
                    <th>Success</th>
                    <th>Failure</th>
                    <th>Pending</th>
                    <th>Last checked</th>
                    <th>History</th>
                  </tr>
                </thead>
                <tbody>
                  {disco.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.discoName}</strong>
                        <span className="disco_status_code">{item.discoId}</span>
                      </td>
                      <td>{item.serviceType || '—'}</td>
                      <td>
                        <span className={`pill ${item.status ? 'pill_active' : 'pill_inactive'}`}>
                          {item.status ? 'Available' : 'Down'}
                        </span>
                      </td>
                      <td>
                        {item.providerOnline == null ? '—' : item.providerOnline ? 'Yes' : 'No'}
                      </td>
                      <td>{formatPercent(item.successPercentage)}</td>
                      <td>{formatPercent(item.failurePercentage)}</td>
                      <td>{formatPercent(item.pendingPercentage)}</td>
                      <td>{item.lastChecked ? formatAdminDateTime(item.lastChecked) : '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="disco_history_btn"
                          onClick={() => void disco.loadHistory(item.discoId)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {disco.selectedDiscoId ? (
            <div className="disco_history_panel">
              <h3>History · {disco.selectedDiscoId}</h3>
              {disco.isHistoryLoading ? (
                <p className="empty_fallback">Loading history…</p>
              ) : disco.history.length === 0 ? (
                <p className="empty_fallback">No history recorded for this provider.</p>
              ) : (
                <table className="admin_data_table">
                  <thead>
                    <tr>
                      <th>Checked</th>
                      <th>Status</th>
                      <th>Success</th>
                      <th>Failure</th>
                      <th>Pending</th>
                    </tr>
                  </thead>
                  <tbody>
                    {disco.history.map((row) => (
                      <tr key={`${row.id}-${row.updatedAt ?? row.lastChecked ?? ''}`}>
                        <td>
                          {row.lastChecked || row.updatedAt
                            ? formatAdminDateTime(row.lastChecked || row.updatedAt || '')
                            : '—'}
                        </td>
                        <td>{row.status ? 'Available' : 'Down'}</td>
                        <td>{formatPercent(row.successPercentage)}</td>
                        <td>{formatPercent(row.failurePercentage)}</td>
                        <td>{formatPercent(row.pendingPercentage)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          ) : null}
        </section>
      ) : null}

      {networkOpen && network ? (
        <div className="admin_modal_overlay" role="presentation" onClick={() => setNetworkOpen(false)}>
          <div
            className="admin_modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="network-availability-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin_modal_header">
              <div>
                <h2 id="network-availability-title">BelPower network</h2>
                <p className="network_modal_copy">
                  Live bill purchases from the last {network.windowMinutes} minutes. Wallet funding,
                  deposits, sandbox, and customer-side failures are left out of this sample.
                </p>
              </div>
              <button
                type="button"
                className="admin_modal_close"
                onClick={() => setNetworkOpen(false)}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>
            <div className="admin_modal_body">
              <div className="network_modal">
                <div className={`network_modal_hero health_${network.health}`}>
                  <div>
                    <p>Availability</p>
                    <h3>{formatPercent(network.availabilityPercentage)}</h3>
                  </div>
                  <span className="network_health_pill">
                    <NetworkHealthIcon aria-hidden />
                    {network.healthLabel}
                  </span>
                </div>
                <div className="network_metric_row">
                  <div>
                    <span>Success</span>
                    <strong>{formatPercent(network.successPercentage)}</strong>
                  </div>
                  <div>
                    <span>Failure</span>
                    <strong>{formatPercent(network.failurePercentage)}</strong>
                  </div>
                  <div>
                    <span>Pending</span>
                    <strong>{formatPercent(network.pendingPercentage)}</strong>
                  </div>
                </div>
                <dl className="network_facts">
                  <div>
                    <dt>Window</dt>
                    <dd>Last {network.windowMinutes} minutes</dd>
                  </div>
                  <div>
                    <dt>Cause</dt>
                    <dd>{network.causeLabel}</dd>
                  </div>
                  <div className="network_fact_wide network_sample">
                    <dt>Sample</dt>
                    <dd className="network_sample_grid">
                      <div>
                        <span>Purchases</span>
                        <strong>{network.sampleSize}</strong>
                      </div>
                      <div>
                        <span>Completed</span>
                        <strong>{network.completed}</strong>
                      </div>
                      <div>
                        <span>Failed</span>
                        <strong>{network.failed}</strong>
                      </div>
                      <div>
                        <span>Pending</span>
                        <strong>{network.pending}</strong>
                      </div>
                      <div>
                        <span>Excluded</span>
                        <strong>{network.excluded}</strong>
                      </div>
                    </dd>
                    {network.sampleSize === 0 ? (
                      <p className="network_sample_empty">
                        No live bill purchases landed in this {network.windowMinutes}-minute window.
                        A transaction from earlier today will not appear here.
                      </p>
                    ) : null}
                  </div>
                  <div className="network_fact_wide">
                    <dt>Updated</dt>
                    <dd>{network.lastUpdated ? new Date(network.lastUpdated).toLocaleString() : '—'}</dd>
                  </div>
                </dl>
                <div className="network_checks">
                  <span className={network.platformGate.database ? 'check_ok' : 'check_bad'}>
                    Database {network.platformGate.database ? 'up' : 'down'}
                  </span>
                  <span className={network.platformGate.purchasesEnabled ? 'check_ok' : 'check_bad'}>
                    Purchases {network.platformGate.purchasesEnabled ? 'on' : 'paused'}
                  </span>
                  <span className={network.platformGate.buyPowerReachable ? 'check_ok' : 'check_bad'}>
                    Upstream {network.platformGate.buyPowerReachable ? 'reachable' : 'unreachable'}
                  </span>
                </div>
              </div>
            </div>
            <div className="admin_modal_footer">
              <button
                type="button"
                className="service_refresh_btn"
                onClick={() => setNetworkOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
