import { useQueryClient } from '@tanstack/react-query';

import { accountKeys } from '@/entities/account';
import { useIdempotentMutation } from '@/shared/api';

import { deposit } from '../api/deposit-api';

/** 모의 충전. 키 재사용 규칙은 `useIdempotentMutation` 이 맡는다. */
export function useDeposit() {
  const queryClient = useQueryClient();
  return useIdempotentMutation({
    mutationFn: deposit,
    onSettled: () => queryClient.invalidateQueries({ queryKey: accountKeys.all }),
  });
}
