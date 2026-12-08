---
name: api-endpoint
description: AutoLog_SERVER 엔드포인트를 연동한다 (zod 응답 스키마, 요청 함수, TanStack Query 훅, MSW 테스트까지). 새 API 를 붙이거나 기존 API 를 수정할 때 사용한다. 예) "계좌 목록 API 연동해줘", "시장가 매수 붙여줘", "충전 API 연결"
---

# 백엔드 엔드포인트 연동

## 0. 계약 확인 (추측 금지)

서버 레포 [AutoLog_SERVER](https://github.com/HAAHYO/AutoLog_SERVER) 에서 다음을 읽고 시작한다. 서버 레포는 **읽기만** 한다.

1. `docs/IMPLEMENTATION-STATUS.md` 의 **API 표**와 **주요 실패** 목록 — 메서드 · 경로 · 필요한 헤더 · 성공 상태 코드 · 에러 코드
2. 요청/응답 DTO: `src/main/java/com/autolog/server/domain/<도메인>/dto/{request,response}/*.java`
3. 에러 코드 전체: `global/exception/ErrorCode.java`

표에 없거나 DTO 와 표가 다르면 사용자에게 물어본다. 서버에 아직 없는 API 는 임의로 만들지 않고 화면에 "준비 중"으로 둔다.

## 어디에 두나

- 조회(GET) — 도메인 데이터 → `entities/<entity>/api` (예: `entities/account`)
- 변경(POST) — 사용자 행동 → `features/<feature>/api` (예: `features/deposit`, `features/market-buy`)
- 응답 스키마 · 타입 → 해당 슬라이스의 `model/`

## 1. 스키마 (model)

Java 타입 → zod 매핑:

| Java (DTO)                 | zod                                    | 비고                          |
| -------------------------- | -------------------------------------- | ----------------------------- |
| `BigDecimal` (금액 · 환율) | `decimalString` (`@/shared/lib/money`) | **문자열**. `z.number()` 금지 |
| `Long` / `Integer`         | `z.number().int()`                     |                               |
| `Instant`                  | `z.iso.datetime({ offset: true })`     | UTC 문자열 그대로 둔다        |
| `enum` (`CurrencyCode` 등) | `z.enum([...])`                        | 값 목록은 서버 enum 과 같게   |
| `String` (UUID 등)         | `z.string()`                           |                               |
| `List<T>` 를 감싼 record   | `z.object({ items: z.array(...) })`    | 서버는 컬렉션을 감싸서 준다   |

```ts
// entities/account/model/account.ts
import { z } from 'zod';

import { currencyCodeSchema, decimalString } from '@/shared/lib/money';

export const accountSchema = z.object({
  accountId: z.number().int(),
  currency: currencyCodeSchema,
  balance: decimalString,
});

export const accountListSchema = z.object({ accounts: z.array(accountSchema) });

export type Account = z.infer<typeof accountSchema>;
```

`decimalString` · `currencyCodeSchema` 가 아직 없으면 `fx-money` 스킬을 따라 `shared/lib/money` 에 먼저 만든다.

## 2. 요청 함수 + query options (api)

응답은 **반드시 zod 로 parse** 한다. 서버 DTO 가 바뀌면 여기서 바로 드러난다.

```ts
// entities/account/api/account-api.ts
import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/shared/api';

import { accountListSchema } from '../model/account';

export const accountKeys = {
  all: ['account'] as const,
  list: (userId: number) => [...accountKeys.all, 'list', userId] as const,
};

export async function fetchAccounts() {
  const { data } = await apiClient.get('/accounts');
  return accountListSchema.parse(data).accounts;
}

export const accountsQueryOptions = (userId: number) =>
  queryOptions({ queryKey: accountKeys.list(userId), queryFn: fetchAccounts });
```

- `apiClient` 의 baseURL 은 이미 `/api/v1` 까지다. 경로는 `/accounts` 처럼 그 뒤부터 쓴다.
- `X-User-Id` 는 `apiClient` 인터셉터가 붙인다. 요청 함수마다 직접 넣지 않는다.
- 사용자마다 데이터가 다르므로 **query key 에 userId 를 넣는다.** 사용자를 바꾸면 다른 캐시를 본다.
- 컴포넌트에서는 `useQuery(accountsQueryOptions(userId))`. 래퍼 훅이 꼭 필요할 때만 `model/` 에 만든다.
- query key 는 반드시 key factory 로만 만든다. 문자열 배열을 직접 쓰지 않는다.

### 돈이 움직이는 POST (충전 · 환전)

- `Idempotency-Key` 헤더가 필수다. 키를 언제 새로 만들고 언제 재사용하는지는 **`fx-money` 스킬의 멱등성 절**을 따른다.
- 요청 함수는 키를 인자로 받는다. 함수 안에서 키를 만들지 않는다(재시도 때 같은 키를 써야 하므로).
- `features/*/model` 의 `useMutation` 훅에서 `onSettled` 로 관련 쿼리(잔액 등)를 invalidate 한다. 실패해도 서버가 처리했을 수 있으므로 `onSuccess` 가 아니라 `onSettled` 다.

```ts
// features/deposit/api/deposit-api.ts
export async function deposit(body: DepositRequest, idempotencyKey: string) {
  const { data } = await apiClient.post('/accounts/deposits', body, {
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  return depositResponseSchema.parse(data);
}
```

### 에러

서버 에러 바디는 `{ code, message, errors: [{ field, reason }] }` 다. 화면 분기는 HTTP 상태가 아니라 `code` 로 한다.
`apiClient` 인터셉터가 에러를 `ApiError`(서버 응답) · `NetworkError`(응답 없음)로 바꾸고, 문구는 `describeError` · `ErrorAlert`(`@/shared/ui`)가 만든다. 새 코드의 안내 문구는 `shared/api/errors.ts` 의 `HINTS` 에 추가한다.

| code          | 상태 | 화면 처리                                         |
| ------------- | ---- | ------------------------------------------------- |
| `A002`        | 422  | 잔액 부족 — 충전 안내                             |
| `O002`        | 422  | 금액이 너무 작음 — 받을 외화가 0                  |
| `A005`        | 422  | 잔액 한도 초과 — 금액을 줄이라고 안내             |
| `R002`        | 503  | 시세 없음/지연 — 시세 연결 상태 안내              |
| `I002`        | 409  | 같은 요청 처리 중 — **같은 키로** 잠시 후 재시도  |
| `I003`        | 422  | 같은 키로 다른 요청 — 버그. 키 관리 코드를 고친다 |
| `C001`        | 400  | 입력 오류 — `errors[]` 를 필드별로 보여 준다      |
| `U001`/`I001` | 400  | 헤더 누락 — 버그. 인터셉터 · 요청 함수를 고친다   |

## 3. public API

```ts
// entities/account/index.ts
export { accountKeys, accountsQueryOptions, fetchAccounts } from './api/account-api';
export { type Account, accountSchema } from './model/account';
```

## 4. 테스트 (MSW)

실제 백엔드에 요청하지 않는다. 처리되지 않은 요청은 테스트를 실패시키도록 설정되어 있다.
응답 예시는 서버 DTO 그대로(금액은 문자열) 쓴다.

```ts
// entities/account/api/account-api.test.ts
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { server } from '@/shared/lib/test';

import { fetchAccounts } from './account-api';

const API = 'http://localhost:8080/api/v1';

describe('fetchAccounts', () => {
  it('응답을 스키마로 파싱한다', async () => {
    server.use(
      http.get(`${API}/accounts`, () =>
        HttpResponse.json({ accounts: [{ accountId: 1, currency: 'KRW', balance: '1000000' }] }),
      ),
    );
    await expect(fetchAccounts()).resolves.toEqual([
      { accountId: 1, currency: 'KRW', balance: '1000000' },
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
```

돈이 움직이는 POST 는 `Idempotency-Key` · `X-User-Id` 헤더가 실렸는지도 핸들러에서 확인한다.

## 5. 마무리

검증은 PR 의 CI 로 한다(로컬 `pnpm check` 는 사용자가 요청할 때만).
