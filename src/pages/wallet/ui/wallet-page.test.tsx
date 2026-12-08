import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { useCurrentUserStore } from '@/shared/api';
import { renderWithProviders, server } from '@/shared/lib/test';

import { WalletPage } from './wallet-page';

const ACCOUNTS = 'http://localhost:8080/api/v1/accounts';

beforeEach(() => {
  useCurrentUserStore.setState({ userId: 1 });
});

describe('WalletPage', () => {
  it('통화별 잔액을 보여 주고 아직 없는 계좌는 0으로 둔다', async () => {
    server.use(
      http.get(ACCOUNTS, () =>
        HttpResponse.json({ accounts: [{ accountId: 10, currency: 'KRW', balance: '863500' }] }),
      ),
    );
    renderWithProviders(<WalletPage />);

    expect(await screen.findByText('863,500원')).toBeInTheDocument();
    expect(screen.getByText('0 USD')).toBeInTheDocument();
    expect(screen.getAllByText('첫 거래 때 개설')).toHaveLength(3);
  });

  it('조회에 실패하면 에러 코드와 안내를 보여 준다', async () => {
    server.use(
      http.get(ACCOUNTS, () =>
        HttpResponse.json(
          { code: 'U001', message: 'X-User-Id 헤더가 없거나 올바르지 않습니다.', errors: [] },
          { status: 400 },
        ),
      ),
    );
    renderWithProviders(<WalletPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('U001');
    expect(screen.getByRole('button', { name: '다시 불러오기' })).toBeInTheDocument();
  });
});
