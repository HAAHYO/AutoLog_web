# AutoLog Web

[AutoLog_SERVER](https://github.com/HAAHYO/AutoLog_SERVER)의 웹 프론트엔드. 실시간 환율 대시보드, 다통화 지갑(모의 충전), 즉시 환전(시장가), 지정가 자동 환전(서버 구현 후)을 보여 준다.

개인 프로젝트. **웹 전용 SPA**이고 별도 백엔드(Spring Boot REST + SSE)와 연동한다. 금융 정합성(중복 환전 방지, 금액 정밀도)이 이 프로젝트의 핵심이므로 화면 코드에서도 그대로 지킨다.

## 기술 스택

- **Vite 8 + React 19 + TypeScript 6** (strict, `noUncheckedIndexedAccess`)
- **라우팅**: React Router 8 (`createBrowserRouter`, `src/app/router/app-router.tsx`)
- **서버 상태**: TanStack Query 5 + axios (`@/shared/api` 의 `apiClient`)
- **클라이언트 상태**: zustand 5 — 서버 데이터는 절대 zustand 에 복사하지 않는다
- **폼 / 검증**: react-hook-form + zod 4 (`@hookform/resolvers/zod`)
- **테스트**: Vitest 5 + React Testing Library + MSW 3 (jsdom)
- **품질**: ESLint 10 (flat config) · Prettier · Husky + lint-staged · GitHub Actions CI
- 패키지 매니저는 **pnpm** 만 쓴다. npm / yarn 금지.
- 시세 차트 라이브러리(Lightweight Charts 등)는 대시보드를 만들 때 사용자 확인 후 추가한다.

## 명령

```bash
pnpm dev            # 개발 서버 (http://localhost:5173, /api 는 백엔드로 프록시)
pnpm check          # typecheck + lint + test + format:check (CI 가 PR 마다 돌린다. 사용자가 요청할 때만 로컬에서 실행)
pnpm test           # vitest run
pnpm test:watch
pnpm lint:fix
pnpm build
```

## 백엔드 연동 (AutoLog_SERVER)

- **API 문서는 서버 레포의 `docs/IMPLEMENTATION-STATUS.md`(API 표 · 실패 코드)가 기준이다.** 엔드포인트를 붙이기 전에 그 표와 서버의 요청/응답 DTO(`domain/*/dto`)를 확인한다. 서버 레포는 읽기만 하고 수정하지 않는다.
- **CORS 없음**: 서버에 CORS 설정이 없다. 개발 중에는 vite 프록시(`/api` → `API_PROXY_TARGET`)로 같은 origin 에서 부른다. `VITE_API_URL` 은 비워 둔다.
- **사용자 식별**: 인증(서버 Q8) 전까지 SSE 를 뺀 모든 요청에 `X-User-Id` 헤더가 필요하다(없으면 400 `U001`).
- **금액 · 환율은 문자열**: 서버가 `BigDecimal` 을 JSON 문자열로 보낸다. `Number()` · `parseFloat` 로 바꿔 계산하지 않는다. 자세한 규칙은 `fx-money` 스킬.
- **Idempotency-Key**: 충전 · 환전처럼 돈이 움직이는 POST 는 UUID 키 헤더가 필수다. 재시도 규칙은 `fx-money` 스킬.
- **실시간 시세**: `GET /api/v1/rates/stream` (SSE, 이벤트 이름 `rate`). 앱 전체에서 연결 하나를 공유한다. 규칙은 `rate-stream` 스킬.
- **에러 응답**: `{ code, message, errors[] }`. 화면 분기는 HTTP 상태가 아니라 `code`(`A002` 잔액 부족, `R002` 시세 없음 등)로 한다.

## 아키텍처: FSD (Feature-Sliced Design)

```
src/
├── app/        # 진입점(main.tsx) · providers · router · 전역 스타일
├── pages/      # 라우트 하나 = 슬라이스 하나
├── widgets/    # 여러 feature/entity 를 조합한 큰 UI
├── features/   # 사용자 행동 (deposit, market-buy …)
├── entities/   # 도메인 (account, rate, order …)
└── shared/     # 도메인 무관: api · config · ui · lib · hooks
```

**의존 방향**: `app → pages → widgets → features → entities → shared` (위에서 아래로만)

ESLint(`eslint.config.mjs` 의 `fsdLayerConfig`)가 다음을 **에러로** 막는다.

1. 하위 계층이 상위 계층을 import
2. 같은 계층의 다른 슬라이스를 import (`@/features/a` 안에서 `@/features/b`)
3. 슬라이스 내부로 직접 import (`@/entities/account/model/x` ✗ → `@/entities/account` ✓)

슬라이스 구조: `ui/ · model/ · api/ · lib/ · index.ts`(public API). 필요한 세그먼트만 만든다.
슬라이스 안에서는 상대 경로, 밖에서는 `@/` 별칭을 쓴다.

새 슬라이스를 만들 때는 `fsd-slice` 스킬, 백엔드 API 를 붙일 때는 `api-endpoint` 스킬, 금액 · 환율 · 환전 요청을 다룰 때는 `fx-money` 스킬, 시세 스트림을 다룰 때는 `rate-stream` 스킬을 따른다.

## 컨벤션

- 파일명 kebab-case (`rate-card.tsx`), 컴포넌트는 PascalCase **named export + 함수 선언**. default export 금지.
- 테스트는 대상 파일 옆에 `*.test.ts(x)`. 렌더링은 `renderWithProviders` (`@/shared/lib/test`).
- 백엔드 응답은 항상 zod 로 parse. query key 는 슬라이스의 key factory 로만 만든다.
- 타입 import 는 `import { type X }` (ESLint 가 자동 수정).
- 환경 변수는 `VITE_` 접두사만 번들에 들어간다. **비밀 값을 넣지 말 것.** 새 변수는
  `.env.example` 과 `src/shared/config/env.ts` 의 zod 스키마에 함께 추가한다.
- 주석 · 커밋 메시지 · UI 문구는 한국어.
- 시세 표기는 국내 관례를 따른다: 상승 빨강, 하락 파랑. JPY 는 100엔당 원화로 표기한다.

## 하네스 (자동으로 돌아가는 것)

`.claude/settings.json` 에 정의된 hook — 우회하지 말고 메시지대로 고친다.

| 시점             | 스크립트                          | 하는 일                                                  |
| ---------------- | --------------------------------- | -------------------------------------------------------- |
| 파일 수정 **전** | `.claude/hooks/protect-files.mjs` | `.env*`, `pnpm-lock.yaml`, `node_modules` 수정 차단      |
| 파일 수정 **후** | `.claude/hooks/lint-on-edit.mjs`  | ESLint --fix + Prettier. 남은 에러(FSD 위반 등)는 피드백 |

- **로컬 검사(`pnpm check` · 테스트 · 타입 검사)와 `fsd-reviewer` 리뷰는 돌리지 않는다**(토큰 절약). 검증은 PR 의 CI 로만 한다. CI 가 실패하면 로그를 보고 고친다. 사용자가 요청하면 그때만 실행한다.
- 의존성 추가(`pnpm add`)는 사용자 확인을 받는다.

### 스킬 · 에이전트

| 이름           | 종류     | 언제                                                        |
| -------------- | -------- | ----------------------------------------------------------- |
| `fsd-slice`    | 스킬     | 새 화면 · 기능 · 엔티티 슬라이스를 만들 때                  |
| `api-endpoint` | 스킬     | 서버 엔드포인트를 연동하거나 바꿀 때                        |
| `fx-money`     | 스킬     | 금액 · 환율 표시 · 계산, 충전 · 환전 요청(멱등성 키)        |
| `rate-stream`  | 스킬     | 실시간 시세 SSE 구독, 시세 카드 · 차트                      |
| `fsd-reviewer` | 에이전트 | 사용자가 "리뷰해줘"처럼 요청할 때만 (기본 흐름에 넣지 않음) |

## 브랜치 전략

```
feature/* ──▶ develop ──▶ main
```

- `main`: 배포 브랜치. **`develop` 에서만** 머지해 올린다. 직접 커밋하지 않는다.
- `develop`: 개발 통합 브랜치. 기능 개발이 끝난 브랜치는 여기로 머지한다.
- 작업 브랜치는 항상 `develop` 에서 딴다. 이름: `feature/<기능>` · `fix/<버그>` · `refactor/<대상>` · `chore/<작업>` (kebab-case)
- 작업 브랜치 → `develop` 은 PR. 기능 개발이 끝나면 `develop` → `main` 으로 올린다.

## 커밋 · PR

- 메시지는 `feat: …` / `fix: …` / `refactor: …` / `style: …` / `chore: …` / `test: …` / `docs: …` (영어 타입 + 한국어 요약, 마침표 없음).
- **한 번에 커밋할 작업은 3개의 커밋으로 쪼갠다.** 리뷰 · 되돌리기가 쉽도록 논리 단위로 나눈다.
  예) ① 설정 · 의존성 / 타입 · 스키마 → ② 구현 → ③ 테스트 · 문서. 각 커밋이 그 자체로 빌드되는 순서를 우선한다.
- PR 본문은 `.github/pull_request_template.md` 양식을 채운다. base 는 `develop`.
