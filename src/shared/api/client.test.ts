import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { server } from '@/shared/lib/test';

import { apiClient } from './client';
import { useCurrentUserStore } from './current-user';
import { ApiError, canRetryWithSameKey, NetworkError } from './errors';

const API = 'http://localhost:8080/api/v1';

beforeEach(() => {
  useCurrentUserStore.setState({ userId: 1 });
});

describe('apiClient', () => {
  it('현재 사용자 ID 를 X-User-Id 헤더로 보낸다', async () => {
    let userIdHeader: string | null = null;
    server.use(
      http.get(`${API}/ping`, ({ request }) => {
        userIdHeader = request.headers.get('X-User-Id');
        return HttpResponse.json({});
      }),
    );

    useCurrentUserStore.getState().setUserId(42);
    await apiClient.get('/ping');

    expect(userIdHeader).toBe('42');
  });

  it('서버 에러 바디를 ApiError 로 바꾼다', async () => {
    server.use(
      http.post(`${API}/ping`, () =>
        HttpResponse.json(
          {
            code: 'C001',
            message: '잘못된 입력값입니다.',
            errors: [{ field: 'amount', reason: '0보다 커야 합니다' }],
          },
          { status: 400 },
        ),
      ),
    );

    const error = await apiClient.post('/ping', {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'C001',
      fieldErrors: [{ field: 'amount', reason: '0보다 커야 합니다' }],
    });
  });

  it('JSON 이 아닌 에러 응답도 상태 코드로 ApiError 를 만든다', async () => {
    server.use(http.get(`${API}/ping`, () => new HttpResponse('Bad Gateway', { status: 502 })));

    const error = await apiClient.get('/ping').catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 502, code: 'HTTP_502' });
  });

  it('응답을 받지 못하면 NetworkError 로 바꾼다', async () => {
    server.use(http.get(`${API}/ping`, () => HttpResponse.error()));

    const error = await apiClient.get('/ping').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(NetworkError);
  });
});

describe('canRetryWithSameKey', () => {
  const apiError = (status: number, code: string) =>
    new ApiError(status, { code, message: '', errors: [] });

  it('응답을 못 받았거나 서버가 처리 중 · 충돌 · 5xx 면 같은 키를 쓴다', () => {
    expect(canRetryWithSameKey(new NetworkError())).toBe(true);
    expect(canRetryWithSameKey(apiError(409, 'I002'))).toBe(true);
    expect(canRetryWithSameKey(apiError(409, 'C004'))).toBe(true);
    expect(canRetryWithSameKey(apiError(503, 'R002'))).toBe(true);
    // 201 을 받았지만 응답 파싱에 실패한 경우: 서버는 이미 처리했다.
    expect(canRetryWithSameKey(new Error('parse'))).toBe(true);
  });

  it('서버가 거절한 4xx 는 새 키를 쓴다', () => {
    expect(canRetryWithSameKey(apiError(422, 'A002'))).toBe(false);
    expect(canRetryWithSameKey(apiError(422, 'A005'))).toBe(false);
    expect(canRetryWithSameKey(apiError(400, 'C001'))).toBe(false);
  });
});
