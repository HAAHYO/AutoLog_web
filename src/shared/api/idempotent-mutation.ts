import { type MutateOptions, useMutation } from '@tanstack/react-query';

import { useCurrentUserId } from './current-user';
import { canRetryWithSameKey } from './errors';

interface IdempotentVariables<TBody> {
  body: TBody;
  userId: number;
  idempotencyKey: string;
}

interface Options<TBody, TData> {
  /** 키는 인자로 받는다. 재시도 때 같은 키를 써야 하므로 요청 함수 안에서 만들지 않는다. */
  mutationFn: (body: TBody, idempotencyKey: string) => Promise<TData>;
  /** 실패해도 서버가 처리했을 수 있으므로 성공 · 실패 모두 여기서 관련 쿼리를 갱신한다. */
  onSettled?: () => unknown;
}

/**
 * `Idempotency-Key` 가 필요한 돈 요청(충전 · 환전) mutation.
 *
 * 키 규칙(`fx-money` 스킬): 직전 요청이 "같은 키로 재시도" 대상 에러로 끝났고
 * 사용자 · 요청 내용이 같으면 그 키를 다시 쓴다. 그 밖에는(첫 요청, 성공 뒤, 거절된 뒤, 내용이 바뀜) 새 키를 만든다.
 */
export function useIdempotentMutation<TBody, TData>({
  mutationFn,
  onSettled,
}: Options<TBody, TData>) {
  const userId = useCurrentUserId();
  const mutation = useMutation<TData, Error, IdempotentVariables<TBody>>({
    mutationFn: ({ body, idempotencyKey }) => mutationFn(body, idempotencyKey),
    onSettled,
  });

  const retryKeyFor = (body: TBody): string | null => {
    const { error, variables } = mutation;
    if (!error || !variables || !canRetryWithSameKey(error)) return null;
    const sameRequest =
      variables.userId === userId && JSON.stringify(variables.body) === JSON.stringify(body);
    return sameRequest ? variables.idempotencyKey : null;
  };

  const submit = (
    body: TBody,
    options?: MutateOptions<TData, Error, IdempotentVariables<TBody>>,
  ) => {
    // 멱등성 키가 있어도 이중 클릭은 UI 에서 한 번 더 막는다.
    if (mutation.isPending) return;
    mutation.mutate(
      { body, userId, idempotencyKey: retryKeyFor(body) ?? crypto.randomUUID() },
      options,
    );
  };

  return {
    submit,
    /** 지금 이 내용으로 보내면 직전 실패 요청과 같은 키로 재시도하는가 */
    isRetryFor: (body: TBody) => retryKeyFor(body) !== null,
    data: mutation.data,
    error: mutation.error,
    isPending: mutation.isPending,
    reset: mutation.reset,
  };
}
