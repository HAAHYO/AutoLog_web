# AutoLog Web

[AutoLog_SERVER](https://github.com/HAAHYO/AutoLog_SERVER)(실시간 환율 스트리밍 + 복식부기 원장 + 환전)의 웹 프론트엔드입니다.
Vite + React + TypeScript SPA 이고, 구조는 **FSD(Feature-Sliced Design)** 를 따릅니다.

## 요구 사항

- Node.js 24 (`.nvmrc`)
- pnpm 12 (`corepack enable pnpm`)
- 로컬 백엔드: AutoLog_SERVER (`http://localhost:8080`). 실행 방법은 서버 README 참고.
  Docker(Redis · Kafka)가 없으면 `SPRING_PROFILES_ACTIVE=local,no-infra` 로 띄웁니다(시세 스트림에 시세는 오지 않음).

## 시작하기

```bash
pnpm install
cp .env.example .env   # 백엔드 주소가 기본값(localhost:8080)과 다를 때만 API_PROXY_TARGET 수정
pnpm dev               # http://localhost:5173
```

백엔드에 CORS 설정이 없어서, 개발 서버가 `/api` 요청을 백엔드로 프록시합니다(`vite.config.ts`).

## 화면

| 경로      | 화면                                                                | 서버 API                                   |
| --------- | ------------------------------------------------------------------- | ------------------------------------------ |
| `/`       | 홈 (준비 중 — 실시간 시세 대시보드 예정)                            | —                                          |
| `/wallet` | 내 지갑: 통화별 잔액, 원화 모의 충전                                | `GET /accounts`, `POST /accounts/deposits` |
| 상단 바   | 사용자 ID 전환 (인증 전 임시, `X-User-Id` 헤더 · localStorage 저장) | —                                          |

충전은 `Idempotency-Key` 를 붙여 보냅니다. 응답을 못 받았을 때 다시 시도하면 같은 키를 보내므로 두 번 충전되지 않습니다.

## 스크립트

| 명령                 | 설명                                           |
| -------------------- | ---------------------------------------------- |
| `pnpm dev`           | 개발 서버                                      |
| `pnpm build`         | 프로덕션 빌드 (`dist/`)                        |
| `pnpm preview`       | 빌드 결과 미리보기                             |
| `pnpm check`         | typecheck + lint + test + format:check 한 번에 |
| `pnpm typecheck`     | `tsc --noEmit`                                 |
| `pnpm lint` / `:fix` | ESLint (FSD 의존 방향 규칙 포함)               |
| `pnpm test`          | Vitest + React Testing Library + MSW           |
| `pnpm test:coverage` | 커버리지                                       |
| `pnpm format`        | Prettier                                       |

## 구조

```
src/
├── app/        # 진입점 · providers · router · 전역 스타일
├── pages/      # 화면
├── widgets/    # 여러 기능을 조합한 큰 UI
├── features/   # 사용자 행동 (충전, 환전 …)
├── entities/   # 도메인 (계좌, 시세, 주문 …)
└── shared/     # api · config · ui · lib · hooks
```

의존 방향은 `app → pages → widgets → features → entities → shared` 이며, ESLint 가 위반을 에러로 막습니다.
자세한 규칙은 [CLAUDE.md](./CLAUDE.md) 를 참고하세요.

## 브랜치

`feature/*` → `develop` → `main`. 작업은 `develop` 에서 브랜치를 따서 하고, 끝나면 `develop` 에 PR 로 머지합니다.
배포할 때 `develop` 을 `main` 으로 올립니다.

## 품질 장치

- **pre-commit**: lint-staged 가 스테이징된 파일만 ESLint --fix + Prettier
- **CI** (`.github/workflows/ci.yml`): push / PR 마다 typecheck · lint · format · test · build
- **Claude Code 하네스** (`.claude/`)
  - hook: 편집할 때 자동 lint · 포맷, `.env` · lockfile 보호
  - 스킬: `fsd-slice`(슬라이스 만들기), `api-endpoint`(서버 API 연동), `fx-money`(금액 · 환율 · 멱등성 키), `rate-stream`(실시간 시세 SSE)
  - 에이전트: `fsd-reviewer`(요청할 때만 코드 리뷰)
