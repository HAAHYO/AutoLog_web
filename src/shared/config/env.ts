import { z } from 'zod';

const envSchema = z.object({
  // 비어 있으면 같은 origin 으로 요청한다 (개발 중에는 vite 프록시가 백엔드로 넘긴다).
  VITE_API_URL: z.union([z.url(), z.literal('')]).default(''),
});

// 앱 시작 시점에 한 번 검증한다. 값이 잘못돼 있으면 여기서 바로 터진다.
export const env = envSchema.parse(import.meta.env);
