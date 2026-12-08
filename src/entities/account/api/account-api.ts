import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api';

import { accountListSchema } from '../model/account';

export const accountKeys = {
  all: ['account'] as const,
  list: (userId: number) => [...accountKeys.all, 'list', userId] as const,
};

/** `GET /api/v1/accounts` — 내 계좌 목록과 잔액. 계좌는 처음 쓸 때 서버가 연다. */
export async function fetchAccounts() {
  const { data } = await apiClient.get('/accounts');
  return accountListSchema.parse(data).accounts;
}

export const accountsQueryOptions = (userId: number) =>
  queryOptions({ queryKey: accountKeys.list(userId), queryFn: fetchAccounts });
