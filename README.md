# 하루곰 | 사리곰탕 Frontend

일기를 쓰며 곰을 인간으로 성장시키는 자기개발 서비스입니다. GDGoC SKHU 5기 그로우톤 4팀 프로젝트입니다.

## 실행

React + Vite + TypeScript, Node.js 22.12 이상(22/24 LTS 권장).

```powershell
npm.cmd ci
npm.cmd run dev
```

터미널에 표시된 Local 주소를 브라우저에서 엽니다. 일반적으로 http://localhost:5173 입니다.
macOS/Linux에서는 `npm.cmd` 대신 `npm`을 사용합니다.

## 실행 모드

설정 파일이 없으면 기존 Figma UI 38개 + 인증 UI 2개의 로컬 데모가 열립니다.
데모에서는 localStorage를 사용하며 실제 계정이나 비밀번호를 입력하지 않습니다.

실제 API를 사용할 때는 프로젝트 최상위에서 `.env.example`을 `.env.local`로 복사합니다.

```powershell
Copy-Item .env.example .env.local
```

VS Code에서 `.env.local`을 열고 다음과 같이 수정합니다. 아래 주소는 같은 컴퓨터에서 백엔드를 8080 포트로 실행하는 경우의 예시입니다. 실제 배포 주소는 백엔드 담당자에게 확인합니다.

```dotenv
VITE_API_MODE=server
VITE_API_BASE_URL=/api/v1
VITE_API_PROXY_TARGET=http://127.0.0.1:8080
```

Vite를 Ctrl+C로 종료한 후 다시 실행합니다.

```powershell
npm.cmd run dev
```

- `VITE_API_MODE=demo`: 기존 전체 UI 미리보기
- `VITE_API_MODE=server`: 서버 기반 MVP 화면(인증, 일기, 먹이, 성장, 도감)
- 개발 및 Vite preview는 /api/v1 요청을 설정된 백엔드로 프록시합니다.
- 배포 시에는 실제로 실행 중인 백엔드로 /api/v1 요청을 전달하는 동일 출처 역방향 프록시가 필요합니다. 또는 백엔드가 프론트 출처의 CORS를 허용하는 경우 `VITE_API_BASE_URL=https://실제-서버-주소/api/v1`로 빌드할 수 있습니다.
- 환경 변수에 백엔드 비밀 키, 토큰, DB 비밀번호를 입력하거나 Git에 업로드하지 않습니다.

## 백엔드 연결 범위

첨부된 백엔드 main ZIP의 실제 Java Controller와 DTO를 기준으로 작성했습니다.
목표 설계인 docs/openapi.yaml에는 아직 구현되지 않은 API도 포함되므로 소스코드와 대조했습니다.

| API | 요청 | 처리 |
| --- | --- | --- |
| /auth/signup | POST email, password | 가입 후 로그인 화면 |
| /auth/login | POST email, password | 접근·갱신 토큰 수신 |
| /auth/refresh | POST refreshToken | 인증 만료 시 갱신 후 요청 재시도 |
| /auth/me | GET | 사용자 계정 조회 |
| /auth/logout | POST | 서버 세션 해제 |
| /diaries | GET date, limit, cursor | 선택 날짜의 일기 조회 및 추가 페이지 |
| /diaries | POST content, category | 일기 저장, 서버 보상 표시 |
| /diaries/{id} | GET, PATCH, DELETE | 상세 조회, 수정, 삭제 |
| /food-rewards?state=AVAILABLE | GET | 보유 먹이 조회 |
| /characters | GET | 현재 곰 및 진화한 캐릭터 조회 |
| /characters/{id}/feedings | POST rewardId | 먹이 사용, 성장, 21회 진화 및 newBear |

모든 경로 앞에 /api/v1이 붙습니다. 인증은 Authorization: Bearer 접근 토큰을 사용합니다.
토큰은 같은 탭의 새로고침을 지원하도록 sessionStorage에 저장하며 로그아웃 시 삭제합니다.
일기 생성 및 먹이 요청에는 재시도 중복 처리를 위한 Idempotency-Key를 사용합니다.
서버 기준 날짜는 Asia/Seoul, 카테고리는 SUNLIGHT/MOONLIGHT/WISDOM/COURAGE/LOVE입니다.
회원가입 비밀번호는 이메일과 다른 15~128자입니다.

## 구현 범위와 확인 필요 항목

서버 연동 화면은 기존 동화책 공통 스타일과 이미지, UI 컴포넌트를 재사용합니다.
원래 40개 화면은 App.tsx의 데모 모드로 유지하고, 실제 구현된 핵심 기능은 ServerApp.tsx에서 실행합니다.

서버 연동 모드에서는 날짜별 일기 목록을 제공합니다. 월별 달력 도장, AI 분류 추천, 기억 회상, 닉네임 및 곰 이름 변경, 소셜 로그인, 가족/알 부화/꾸미기는 첨부 소스에 대응 Controller가 확인되지 않아 포함하지 않았습니다. 인간 진화 후 다음 아기곰은 서버가 자동으로 생성합니다.

백엔드 README와 실제 로컬 설정은 차이가 있습니다. 첨부본의 application-local.properties에는 DB_URL, DB_USERNAME, DB_PASSWORD가 필요하며, build.gradle의 런타임 의존성은 MySQL입니다. 로컬 DB 또는 배포 주소 구성은 백엔드 담당자가 확인합니다.
첨부 버전에는 CORS 설정이 확인되지 않으므로 개발 시 위의 Vite 프록시를 사용합니다.

## 코드 구조

```
src/
  App.tsx             기존 로컬 UI 데모
  ServerApp.tsx       서버 기반 MVP UI 및 이벤트
  main.tsx            실행 모드 선택
  screens.ts          Figma 화면 데이터
  components/UI.tsx   공통 UI 컴포넌트
  services/demo.ts    로컬 데모 데이터
  services/api.ts     HTTP 요청, 응답 및 오류
  services/server.ts  인증, API DTO, 일기, 먹이, 캐릭터 호출
  styles.css          공통 스타일
vite.config.ts        개발/preview API 프록시
.env.example          환경 변수 양식
```

## 확인 방법

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview
```

데모 및 서버 모드 빌드와 가상 fetch 응답 기반 API 요청/응답 테스트를 통과했습니다. 백엔드 Gradle 다운로드 및 로컬 브라우저 실행 제한으로 실제 Spring 서버와 화면의 종단 간 테스트는 남아 있습니다.

실서버가 준비되면 테스트 계정으로 회원가입 → 로그인 → 일기 저장 → 먹이 지급 → 일기 수정·삭제 → 먹이 사용 → 성장 → 다음 아기곰 생성 → 로그아웃 순으로 확인합니다. 서버가 21번째 먹이 테스트를 지원하는 시연 데이터를 제공하면 진화까지 검증할 수 있습니다.

## 협업

조직 프론트 저장소: https://github.com/GDGSariGomtang/sari-gomtang-frontend

백엔드 저장소: https://github.com/GDGSariGomtang/sari-gomtang-backend

각자 최신 main을 기준으로 작업하고, 같은 파일을 동시에 수정하기 전 팀원과 공유합니다. 변경 후 타입 검사 및 빌드를 실행하고 팀 합의에 따라 병합합니다.
