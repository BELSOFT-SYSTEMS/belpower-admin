'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FaSearch } from 'react-icons/fa';
import '@/styles/adminCheckMeter.css';
import '@/styles/adminShared.css';
import { AdminDropdown } from '@/components/admin/ui/AdminDropdown';
import { AdminTabs } from '@/components/admin/ui/AdminTabs';
import { useElectricityDiscos } from '@/hooks/useElectricityDiscos';
import { getMockMeterVerification } from '@/data/adminDemoMocks';
import { getAdminDemoMode } from '@/lib/adminDemoMode';
import { verifyMeter } from '@/lib/meterVerification';
import type { MeterVerifyResult } from '@/types/meterVerification';
import { MeterVerificationResultView } from '@/components/admin/meter/MeterVerificationResult';
import { MeterRequestsPanel } from '@/components/admin/meter/MeterRequestsPanel';
import { AdminBackButton } from '@/components/admin/ui/AdminBackButton';
import { useAdminAuth } from '@/context/AdminAuthContext';
import { buildCheckMeterReturn } from '@/utils/adminReturnNavigation';

type CheckMeterTab = 'verify' | 'requests';

function CheckMeterPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { canAccess } = useAdminAuth();
  const activeTab: CheckMeterTab =
    searchParams.get('tab') === 'requests' ? 'requests' : 'verify';
  const { discos, dropdownOptions, isLoading: discosLoading, error: discosError } =
    useElectricityDiscos();
  const initialMeter = searchParams.get('meter') ?? '';
  const initialDisco = (searchParams.get('disco') ?? '').toUpperCase();
  const initialType = (searchParams.get('type') ?? 'prepaid').toUpperCase();

  const [meterNumber, setMeterNumber] = useState(initialMeter);
  const [disco, setDisco] = useState('');
  const [vendType, setVendType] = useState<'PREPAID' | 'POSTPAID'>(
    initialType === 'POSTPAID' ? 'POSTPAID' : 'PREPAID'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MeterVerifyResult | null>(null);

  const canVerify = canAccess('meters.verify');

  const checkMeterReturn = useMemo(() => {
    const params = new URLSearchParams();
    if (initialMeter) params.set('meter', initialMeter);
    if (initialDisco) params.set('disco', initialDisco);
    if (initialType) params.set('type', initialType);
    return buildCheckMeterReturn(params.toString() || undefined);
  }, [initialMeter, initialDisco, initialType]);

  useEffect(() => {
    if (!initialDisco || discos.length === 0) return;
    if (discos.some((item) => item.code === initialDisco)) {
      setDisco(initialDisco);
    }
  }, [initialDisco, discos]);

  const meterTypeOptions = useMemo(
    () => [
      { value: 'PREPAID', label: 'Prepaid' },
      { value: 'POSTPAID', label: 'Postpaid' },
    ],
    []
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!canVerify) return;

      setError(null);
      setResult(null);
      setLoading(true);
      try {
        if (getAdminDemoMode()) {
          setResult(getMockMeterVerification());
          return;
        }

        const response = await verifyMeter({
          meter: meterNumber,
          disco,
          vendType,
        });
        setResult(response);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Verification failed');
      } finally {
        setLoading(false);
      }
    },
    [meterNumber, disco, vendType, canVerify]
  );

  const handleReset = () => {
    setMeterNumber('');
    setDisco('');
    setVendType('PREPAID');
    setError(null);
    setResult(null);
  };

  const handleTabChange = (tabId: string) => {
    const nextTab = tabId === 'requests' ? 'requests' : 'verify';
    const params = new URLSearchParams(searchParams.toString());
    if (nextTab === 'requests') {
      params.set('tab', 'requests');
    } else {
      params.delete('tab');
    }
    const query = params.toString();
    router.replace(query ? `/command-center/check-meter?${query}` : '/command-center/check-meter');
  };

  if (!canVerify) {
    return (
      <div className="check_meter_page">
        <h1>Check Meter</h1>
        <p className="empty_fallback">You do not have permission to verify meters.</p>
      </div>
    );
  }

  return (
    <div className="check_meter_page">
      <AdminBackButton
        defaultHref="/command-center/check-meter"
        defaultLabel="Back to check meter"
      />
      <h1>Check Meter</h1>
      <p className="check_meter_subtitle">
        Verify a customer meter, or review meter change and ownership requests.
      </p>

      <div className="check_meter_tabs_wrap">
        <AdminTabs
          tabs={[
            { id: 'verify', label: 'Verify meter' },
            { id: 'requests', label: 'Meter requests' },
          ]}
          activeTab={activeTab}
          onChange={handleTabChange}
        />
      </div>

      {activeTab === 'requests' ? (
        <MeterRequestsPanel />
      ) : (
      <>
      <form className="check_meter_form_card" onSubmit={handleSubmit}>
        <div className="check_meter_form_grid">
          <div className="check_meter_field_meter">
            <label className="check_meter_label" htmlFor="meter_number">
              Meter number
            </label>
            <input
              id="meter_number"
              type="text"
              className="check_meter_input check_meter_input_mono"
              placeholder="Enter meter number"
              value={meterNumber}
              onChange={(e) => setMeterNumber(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              autoComplete="off"
              required
            />
          </div>
          <div>
            <label className="check_meter_label" htmlFor="disco">
              Disco
            </label>
            <AdminDropdown
              id="disco"
              value={disco}
              onChange={setDisco}
              options={dropdownOptions}
              placeholder={discosLoading ? 'Loading discos…' : 'Select disco'}
              disabled={discosLoading || dropdownOptions.length <= 1}
            />
            {discosError && (
              <p className="check_meter_subtitle" style={{ marginTop: '0.35rem', color: '#b45309' }}>
                {discosError} Showing fallback disco list.
              </p>
            )}
          </div>
          <div>
            <label className="check_meter_label" htmlFor="vend_type">
              Meter type
            </label>
            <AdminDropdown
              id="vend_type"
              value={vendType}
              onChange={(value) => setVendType(value as 'PREPAID' | 'POSTPAID')}
              options={meterTypeOptions}
            />
          </div>
        </div>
        <div className="check_meter_form_actions">
          <button
            type="submit"
            className="check_meter_submit"
            disabled={loading || !meterNumber || !disco}
          >
            <FaSearch style={{ marginRight: 6 }} />
            {loading ? 'Verifying…' : 'Verify'}
          </button>
          <button type="button" className="check_meter_reset" onClick={handleReset}>
            Clear
          </button>
        </div>
        {error && <p className="check_meter_error">{error}</p>}
      </form>

      {result && (
        <MeterVerificationResultView result={result} detailReturnContext={checkMeterReturn} />
      )}
      </>
      )}
    </div>
  );
}

export default function CheckMeterPage() {
  return (
    <Suspense
      fallback={
        <div className="check_meter_page">
          <h1>Check Meter</h1>
          <p className="check_meter_subtitle">Loading…</p>
        </div>
      }
    >
      <CheckMeterPageContent />
    </Suspense>
  );
}
