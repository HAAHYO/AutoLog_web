import axios from 'axios';

import { env } from '@/shared/config';

import { getCurrentUserId } from './current-user';
import { toApiError } from './errors';

/**
 * 백엔드(AutoLog_SERVER) 공용 axios 인스턴스.
 * 슬라이스별 요청 함수(`entities/*\/api`, `features/*\/api`)는 모두 이것을 쓴다.
 */
export const apiClient = axios.create({
  baseURL: `${env.VITE_API_URL}/api/v1`,
  // XHR 대신 fetch 를 쓴다. MSW(node)는 jsdom 의 XHR 을 가로채지 못해서,
  // 테스트와 실제 환경이 같은 경로로 요청하도록 fetch 로 통일한다.
  adapter: 'fetch',
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

// 인증(서버 Q8) 전까지 모든 요청에 사용자 ID 를 싣는다. 없으면 서버가 400 U001 을 준다.
apiClient.interceptors.request.use((config) => {
  config.headers.set('X-User-Id', String(getCurrentUserId()));
  return config;
});

// 서버 에러 바디({ code, message, errors })는 ApiError 로, 응답 없음은 NetworkError 로 바꾼다.
apiClient.interceptors.response.use(undefined, (error: unknown) =>
  Promise.reject(toApiError(error)),
);
