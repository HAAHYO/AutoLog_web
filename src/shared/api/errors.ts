import axios from 'axios';
import { z } from 'zod';

/** 서버 `ErrorResponse` */
const errorResponseSchema = z.object({
  code: z.string(),
  message: z.string(),
  errors: z.array(z.object({ field: z.string(), reason: z.string() })).default([]),
});

type ErrorResponse = z.infer<typeof errorResponseSchema>;

/** 서버 `ErrorCode` 중 사용자가 무엇을 해야 하는지 덧붙일 것만 */
const HINTS: Record<string, string> = {
  A002: '원화 잔액이 부족합니다. 먼저 충전해 주세요.',
  A005: '계좌 잔액 한도를 넘습니다. 금액을 줄여 주세요.',
  C004: '다른 요청과 겹쳤습니다. 같은 요청으로 다시 시도해 주세요.',
  I002: '같은 요청이 아직 처리 중입니다. 잠시 후 같은 요청으로 다시 시도해 주세요.',
  O002: '받을 외화가 0이 됩니다. 금액을 늘려 주세요.',
  R002: '실시간 시세가 없거나 10초 넘게 갱신되지 않았습니다.',
  U001: '상단에서 사용자 ID를 확인해 주세요.',
};

/** 같은 Idempotency-Key 로 다시 보내도 되는 4xx (서버가 아직 처리하지 않았거나 겹쳤다) */
const SAME_KEY_RETRY_CODES = new Set(['I002', 'C004']);

/** 서버가 에러 응답을 보냈다. 화면 분기는 `status` 가 아니라 `code` 로 한다. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: ErrorResponse['errors'];

  constructor(status: number, body: ErrorResponse) {
    super(body.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.fieldErrors = body.errors;
  }
}

/** 응답을 받지 못했다(연결 실패 · 타임아웃). 서버가 이미 처리했을 수 있다. */
export class NetworkError extends Error {
  constructor(options?: ErrorOptions) {
    super('서버에 연결하지 못했습니다. 백엔드가 실행 중인지 확인해 주세요.', options);
    this.name = 'NetworkError';
  }
}

/** axios 에러를 `ApiError` · `NetworkError` 로 바꾼다. 요청 취소는 그대로 둔다. */
export function toApiError(error: unknown): unknown {
  if (!axios.isAxiosError(error) || axios.isCancel(error)) return error;

  const { response } = error;
  if (!response) return new NetworkError({ cause: error });

  const body = errorResponseSchema.safeParse(response.data);
  if (body.success) return new ApiError(response.status, body.data);

  // JSON 이 아닌 응답: 개발 서버 프록시가 백엔드에 못 붙으면 502/504 를 준다.
  const message =
    response.status === 502 || response.status === 504
      ? '백엔드 서버에 연결하지 못했습니다. 서버가 실행 중인지 확인해 주세요.'
      : `요청이 실패했습니다 (${response.status}).`;
  return new ApiError(response.status, { code: `HTTP_${response.status}`, message, errors: [] });
}

/**
 * 실패한 돈 요청(충전 · 환전)을 **같은 Idempotency-Key** 로 다시 보내야 하는가.
 * 서버가 거절한 4xx 만 새 키를 쓴다. 나머지(응답 없음, 5xx, I002 · C004, 응답 파싱 실패)는
 * 서버가 이미 처리했을 수 있으므로 같은 키로 보내야 중복 처리되지 않는다.
 */
export function canRetryWithSameKey(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true;
  return error.status >= 500 || SAME_KEY_RETRY_CODES.has(error.code);
}

/** 화면에 보여 줄 에러 문구 */
export function describeError(error: unknown): { message: string; hint?: string; code?: string } {
  if (error instanceof ApiError) {
    const fields = error.fieldErrors.map((e) => `${e.field}: ${e.reason}`).join(', ');
    return {
      message: fields ? `${error.message} (${fields})` : error.message,
      hint: HINTS[error.code],
      code: error.code,
    };
  }
  if (error instanceof NetworkError) return { message: error.message };
  return { message: '알 수 없는 오류가 발생했습니다.' };
}
