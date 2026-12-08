import './account.css';

import { CURRENCIES, CURRENCY_META, formatAmount } from '@/shared/lib/money';
import { Skeleton } from '@/shared/ui';

import { type Account } from '../model/account';

interface Props {
  /** 아직 불러오는 중이면 undefined */
  accounts: Account[] | undefined;
}

/** 지원 통화를 고정 순서로 보여 준다. 아직 없는 계좌(첫 거래 전)는 0으로 둔다. */
export function AccountBalanceList({ accounts }: Props) {
  return (
    <ul className="account-list" aria-busy={accounts === undefined}>
      {CURRENCIES.map((currency) => {
        const account = accounts?.find((a) => a.currency === currency);
        const meta = CURRENCY_META[currency];
        return (
          <li key={currency} className="account-list__item">
            <span className="account-list__currency">
              <span aria-hidden="true">{meta.flag}</span> {meta.name}
              <span className="account-list__code">{currency}</span>
            </span>
            {accounts === undefined ? (
              <Skeleton width="6rem" height="1.25rem" />
            ) : (
              <span className="account-list__balance">
                <span className="tabular">{formatAmount(account?.balance ?? '0', currency)}</span>
                {!account && <span className="account-list__note">첫 거래 때 개설</span>}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
