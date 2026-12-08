import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => {
  // VITE_ 접두사가 없는 값은 번들에 들어가지 않는다. 개발 서버 설정에만 쓴다.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 5173,
      // AutoLog_SERVER 에는 CORS 설정이 없다. 개발 중에는 /api 를 백엔드로 프록시해 같은 origin 으로 부른다.
      proxy: {
        '/api': { target: env.API_PROXY_TARGET || 'http://localhost:8080', changeOrigin: true },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./vitest.setup.ts'],
      css: false,
      // 테스트에서는 .env 대신 고정값을 쓴다. 실제 요청은 MSW 가 가로챈다.
      env: {
        VITE_API_URL: 'http://localhost:8080',
      },
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/shared/lib/test/**', 'src/app/main.tsx'],
      },
    },
  };
});
