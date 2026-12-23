import type { PartnerListItem, PartnerLowBalanceLevel } from '@/types/adminPartners';

const WARNING_THRESHOLD = 50000;
const CRITICAL_THRESHOLD = 10000;

export type PartnerLowBalanceIndicator = {
  key: 'utility' | 'betting';
  walletLabel: string;
  level: PartnerLowBalanceLevel;
  label: string;
};

function resolveLevel(balance: number | undefined): PartnerLowBalanceLevel | null {
  if (balance == null || !Number.isFinite(balance)) return null;
  if (balance <= CRITICAL_THRESHOLD) return 'critical';
  if (balance < WARNING_THRESHOLD) return 'warning';
  return null;
}

function indicatorLabel(walletLabel: string, level: PartnerLowBalanceLevel): string {
  return level === 'critical' ? `${walletLabel} ≤ ₦10,000` : `${walletLabel} low`;
}

export function getPartnerLowBalanceIndicators(
  partner: Pick<
    PartnerListItem,
    | 'walletBalance'
    | 'utilityWalletBalance'
    | 'bettingWalletBalance'
    | 'bettingWalletInUse'
    | 'utilityLowBalanceLevel'
    | 'bettingLowBalanceLevel'
  >
): PartnerLowBalanceIndicator[] {
  const utilityBalance = partner.utilityWalletBalance ?? partner.walletBalance;
  const bettingBalance = partner.bettingWalletBalance ?? 0;
  const bettingInUse =
    partner.bettingWalletInUse ?? (Number.isFinite(bettingBalance) && bettingBalance > 0);

  const utilityLevel = partner.utilityLowBalanceLevel ?? resolveLevel(utilityBalance);
  const bettingLevel =
    partner.bettingLowBalanceLevel ?? (bettingInUse ? resolveLevel(bettingBalance) : null);

  const indicators: PartnerLowBalanceIndicator[] = [];
  if (utilityLevel) {
    indicators.push({
      key: 'utility',
      walletLabel: 'Utility',
      level: utilityLevel,
      label: indicatorLabel('Utility', utilityLevel),
    });
  }
  if (bettingLevel) {
    indicators.push({
      key: 'betting',
      walletLabel: 'Betting',
      level: bettingLevel,
      label: indicatorLabel('Betting', bettingLevel),
    });
  }
  return indicators;
}

export function partnerHasLowBalance(
  partner: Parameters<typeof getPartnerLowBalanceIndicators>[0]
): boolean {
  return getPartnerLowBalanceIndicators(partner).length > 0;
}

export function partnerLowBalanceClass(level: PartnerLowBalanceLevel | null | undefined): string {
  if (level === 'critical') return 'pill pill_failed';
  if (level === 'warning') return 'pill pill_pending';
  return '';
}

export function partnerWalletAmountClass(level: PartnerLowBalanceLevel | null | undefined): string {
  if (level === 'critical') return 'partner_wallet_amount partner_wallet_amount_critical';
  if (level === 'warning') return 'partner_wallet_amount partner_wallet_amount_low';
  return 'partner_wallet_amount';
}
