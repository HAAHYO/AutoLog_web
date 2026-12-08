import './wallet-page.css';

import { useQuery } from '@tanstack/react-query';

import { AccountBalanceList, accountsQueryOptions } from '@/entities/account';
import { DepositForm } from '@/features/deposit';
import { useCurrentUserId } from '@/shared/api';
import { Button, Card, ErrorAlert } from '@/shared/ui';

export function WalletPage() {
  const userId = useCurrentUserId();
  const accounts = useQuery(accountsQueryOptions(userId));

  return (
    <div className="wallet-page">
      <div>
        <h1 className="wallet-page__title">내 지갑</h1>
        <p className="wallet-page__desc">
          사용자 #{userId}의 다통화 계좌입니다. 계좌는 처음 거래할 때 자동으로 열립니다.
        </p>
      </div>

      <div className="wallet-page__grid">
        <Card
          title="잔액"
          actions={
            <Button
              variant="ghost"
              onClick={() => void accounts.refetch()}
              disabled={accounts.isFetching}
            >
              {accounts.isFetching ? '불러오는 중…' : '새로고침'}
            </Button>
          }
        >
          {accounts.isError ? (
            <ErrorAlert error={accounts.error} onRetry={() => void accounts.refetch()} />
          ) : (
            <AccountBalanceList accounts={accounts.data} />
          )}
        </Card>

        <Card title="원화 충전 (모의)">
          {/* 사용자를 바꾸면 폼 · 직전 결과 · 재시도 키를 모두 버린다. */}
          <DepositForm key={userId} />
        </Card>
      </div>
    </div>
  );
}
