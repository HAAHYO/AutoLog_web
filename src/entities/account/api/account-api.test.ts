import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { server } from '@/shared/lib/test';

import { fetchAccounts } from './account-api';

const API = 'http://localhost:8080/api/v1';

describe('fetchAccounts', () => {
  it('응답을 스키마로 파싱한다', async () => {
    server.use(
      http.get(`${API}/accounts`, () =>
        HttpResponse.json({
          accounts: [
            { accountId: 1, currency: 'KRW', balance: '863500' },
            { accountId: 2, currency: 'USD', balance: '99.37' },
          ],
        }),
      ),
    );

    await expect(fetchAccounts()).resolves.toEqual([
      { accountId: 1, currency: 'KRW', balance: '863500' },
      { accountId: 2, currency: 'USD', balance: '99.37' },
    ]);
  });

  it('금액이 숫자로 오면 실패한다', async () => {
    server.use(
      http.get(`${API}/accounts`, () =>
        HttpResponse.json({ accounts: [{ accountId: 1, currency: 'KRW', balance: 1000000 }] }),
      ),
    );

    await expect(fetchAccounts()).rejects.toThrow();
  });
});
