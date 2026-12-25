'use client';

import { FaUniversity, FaWallet } from 'react-icons/fa';
import type { BusinessDetail } from '@/types/adminBusinesses';
import { formatPrice } from '@/utils/FormatPrice';

type BusinessWallet = BusinessDetail['wallets'][number];

function walletStatusClass(status: string, isFrozen?: boolean) {
  if (isFrozen || status === 'frozen') return 'pill pill_suspended';
  if (status === 'active') return 'pill pill_active';
  return 'pill pill_inactive';
}

function WalletCard({
  wallet,
  featured = false,
}: {
  wallet: BusinessWallet;
  featured?: boolean;
}) {
  const title =
    wallet.scope === 'company'
      ? 'Company wallet'
      : wallet.branchName || 'Branch wallet';

  return (
    <article className={`business_wallet_card${featured ? ' is_featured' : ''}`}>
      <div className="business_wallet_card_top">
        <span className="business_wallet_icon" aria-hidden>
          {wallet.scope === 'company' ? <FaUniversity /> : <FaWallet />}
        </span>
        <div>
          <p className="business_wallet_kicker">
            {wallet.scope === 'company' ? 'Head office' : 'Branch'}
          </p>
          <h3>{title}</h3>
        </div>
        <span className={walletStatusClass(wallet.status, wallet.isFrozen)}>
          {wallet.isFrozen || wallet.status === 'frozen' ? 'Frozen' : wallet.status}
        </span>
      </div>
      <p className="business_wallet_balance">{formatPrice(wallet.availableBalance)}</p>
      <p className="business_wallet_balance_label">Available balance</p>
      <dl className="business_wallet_meta">
        <div>
          <dt>Ledger balance</dt>
          <dd>{formatPrice(wallet.balance)}</dd>
        </div>
        {wallet.dailyLimit != null ? (
          <div>
            <dt>Daily limit</dt>
            <dd>{formatPrice(wallet.dailyLimit)}</dd>
          </div>
        ) : null}
        {wallet.virtualAccount?.accountNumber ? (
          <div>
            <dt>Virtual account</dt>
            <dd>
              {wallet.virtualAccount.bankName || 'Bank'} · {wallet.virtualAccount.accountNumber}
            </dd>
          </div>
        ) : null}
      </dl>
    </article>
  );
}

export function BusinessWalletsPanel({ business }: { business: BusinessDetail }) {
  const wallets = business.wallets?.length
    ? business.wallets
    : business.companyWallet
      ? [
          {
            id: business.companyWallet.id,
            scope: 'company',
            branchId: null,
            branchName: 'Head Office',
            availableBalance: business.companyWallet.availableBalance,
            balance: business.companyWallet.balance,
            status: business.companyWallet.status,
            isFrozen: business.companyWallet.isFrozen,
          },
        ]
      : [];

  const companyWallets = wallets.filter((wallet) => wallet.scope === 'company');
  const branchWallets = wallets.filter((wallet) => wallet.scope !== 'company');
  const totalAvailable = wallets.reduce(
    (sum, wallet) => sum + Number(wallet.availableBalance || 0),
    0
  );

  return (
    <section className="detail_panel overview_account_panel business_wallets_panel">
      <div className="business_wallets_header">
        <div>
          <h2 className="overview_section_title">Wallets</h2>
          <p className="business_wallets_subtitle">
            Company and branch balances for this business.
          </p>
        </div>
        <div className="business_wallets_total">
          <span>Total available</span>
          <strong>{formatPrice(totalAvailable)}</strong>
        </div>
      </div>

      {wallets.length === 0 ? (
        <p className="empty_fallback">No wallets found for this business.</p>
      ) : (
        <>
          {companyWallets.length > 0 ? (
            <div className="business_wallet_grid">
              {companyWallets.map((wallet) => (
                <WalletCard key={wallet.id} wallet={wallet} featured />
              ))}
            </div>
          ) : null}

          <div className="business_wallets_branch_block">
            <div className="business_section_heading">
              <h3>Branch wallets</h3>
              <span>{branchWallets.length}</span>
            </div>
            {branchWallets.length === 0 ? (
              <p className="empty_fallback">No branch wallets yet.</p>
            ) : (
              <div className="business_branch_wallet_list">
                {branchWallets.map((wallet) => (
                  <article key={wallet.id} className="business_branch_wallet_row">
                    <div className="business_branch_wallet_main">
                      <span className="business_wallet_icon" aria-hidden>
                        <FaWallet />
                      </span>
                      <div>
                        <p className="business_wallet_kicker">Branch wallet</p>
                        <h4>{wallet.branchName || 'Branch wallet'}</h4>
                        <p className="business_branch_wallet_meta">
                          Ledger {formatPrice(wallet.balance)}
                          {wallet.dailyLimit != null
                            ? ` · Daily limit ${formatPrice(wallet.dailyLimit)}`
                            : ''}
                        </p>
                        {wallet.virtualAccount?.accountNumber ? (
                          <p className="business_branch_wallet_meta">
                            {wallet.virtualAccount.bankName || 'Bank'} ·{' '}
                            {wallet.virtualAccount.accountNumber}
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <div className="business_branch_wallet_side">
                      <strong>{formatPrice(wallet.availableBalance)}</strong>
                      <span className={walletStatusClass(wallet.status, wallet.isFrozen)}>
                        {wallet.isFrozen || wallet.status === 'frozen' ? 'Frozen' : wallet.status}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
