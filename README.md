# 🇰🇷 KExport App

> AI 기반 한국 제품 수출 콘텐츠 생성 플랫폼

한국 중소기업의 제품을 해외 시장에 수출할 때 필요한 상세페이지, SNS 콘텐츠, 마케팅 자료를 AI로 자동 생성해주는 올인원 플랫폼입니다.

---

## 📁 프로젝트 구조

```
kexport-app/
├─ apps/
│  ├─ web/              # Next.js 14 App Router (프론트엔드)
│  └─ api/              # NestJS REST + WebSocket (백엔드)
│     └─ prisma/        # Prisma 스키마 & 마이그레이션
├─ services/
│  └─ worker/           # 백그라운드 작업 (크롤링, AI 생성 등)
├─ packages/
│  ├─ ui/               # 공유 UI 컴포넌트 (shadcn + Tailwind)
│  ├─ config/           # 현지화 규칙, 스키마 설정
│  └─ lib/              # 공통 유틸리티 & 타입
├─ infra/
│  ├─ prisma/           # DB 시드 스크립트
│  ├─ docker/           # Docker Compose 설정
│  └─ terraform/        # IaC 프로비저닝
├─ turbo.json           # Turborepo 파이프라인 설정
├─ pnpm-workspace.yaml  # pnpm 워크스페이스 설정
└─ package.json         # 루트 패키지 설정
```

## 🚀 시작하기

### 사전 요구사항

- **Node.js** ≥ 20.0.0
- **pnpm** ≥ 9.0.0
- **Docker** & **Docker Compose** (로컬 DB용)

### 1. 의존성 설치

```bash
pnpm install
```

### 2. 로컬 데이터베이스 시작

```bash
docker compose -f infra/docker/docker-compose.dev.yml up -d
```

### 3. 환경변수 설정

```bash
cp apps/api/.env.example apps/api/.env
# .env 파일에서 DATABASE_URL 수정
```

### 4. 데이터베이스 마이그레이션

```bash
pnpm db:migrate
```

### 5. 개발 서버 실행

```bash
pnpm dev
```

- 🌐 **Web**: http://localhost:3000
- 🔌 **API**: http://localhost:4000

## 🗄️ 데이터베이스 스키마

| 모델 | 설명 |
|------|------|
| `User` | 사용자 계정 (이메일, 요금제 등) |
| `Project` | 수출 프로젝트 (제품별 생성) |
| `ProjectFile` | 업로드된 파일 (인증서, 이미지) |
| `GeneratedContent` | AI 생성 콘텐츠 (HTML 상세페이지) |
| `SnsPackage` | SNS 마케팅 패키지 (캡션, 해시태그) |

### Enum 타입

- **Plan**: `FREE` → `STARTER` → `PRO` → `ENTERPRISE`
- **ProjectStatus**: `DRAFT` → `PROCESSING` → `READY` → `COMPLETED`

## 🛠️ 기술 스택

| 영역 | 기술 |
|------|------|
| **프론트엔드** | Next.js 14, React 18, Tailwind CSS |
| **백엔드** | NestJS 10, Prisma, PostgreSQL |
| **패키지 관리** | pnpm + Turborepo |
| **인프라** | Docker, Terraform |

## 📜 주요 명령어

```bash
pnpm dev          # 모든 앱 개발 모드 실행
pnpm build        # 모든 앱 빌드
pnpm lint         # 모든 앱 린트
pnpm db:generate  # Prisma 클라이언트 생성
pnpm db:migrate   # DB 마이그레이션 실행
pnpm db:studio    # Prisma Studio 열기
```

## 📝 라이선스

Private - All Rights Reserved
