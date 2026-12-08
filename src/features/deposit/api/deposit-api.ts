import { apiClient } from '@/shared/api';

import { type DepositRequest, depositResponseSchema } from '../model/deposit';

/** `POST /api/v1/accounts/deposits` — 모의 충전(KRW). 같은 키 + 같은 요청이면 서버가 처음 응답을 돌려준다. */
export async function deposit(body: DepositRequest, idempotencyKey: string) {
  const { data } = await apiClient.post('/accounts/deposits', body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return depositResponseSchema.parse(data);
}
