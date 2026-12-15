# SplitSmart — Modern Shared & Personal Expense Management

> **Good times. Shared expenses. Zero awkward math.**

SplitSmart is a full-stack shared and personal expense management platform designed with editorial typography, chapter-based storytelling, and calm fintech precision. Built for managing shared trips, work offsites, restaurant tabs, roommate expenses, and personal cash flow.

---

## Key Features

- **Editorial Public Experience**: Chapter-based storytelling landing flow with an interactive expense-splitting demonstration and responsive product preview.
- **Groups & Role-Based Governance**: Create groups across `TRIP`, `WORK`, `FOOD`, `HOME`, and `OTHER` categories with automatic `OWNER` assignment and strict `OWNER` / `ADMIN` / `MEMBER` boundaries.
- **Four Precision Split Strategies**: Support for Equal (paise remainder reconciled via `BigDecimal`), Custom Amount, Percentage, and Itemized splitting, validated both client-side and on the Java backend.
- **Financial Integrity Engine**: `BigDecimal` arithmetic (`scale = 2`, `RoundingMode.HALF_UP`), positive amount constraints, exact split-sum verification, partial settlement support, and overpayment rejection.
- **Interactive Dashboard & Analytics**: Live totals (total expenses, owed to you, you owe), active groups, monthly spending charts, and category breakdowns in Indian Rupee (`₹` / `INR`) formatting.
- **Settlements & Debt Simplification**: Computed net balances per group, greedy suggested settlement transfers, settlement history, and participant/admin completion workflows.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Recharts, Lucide React |
| **Backend** | Java 21, Spring Boot 4.2, Spring Security (JWT + BCrypt), Spring Data JPA, Hibernate, Maven |
| **Database & Migrations** | PostgreSQL 15+, HikariCP, Flyway (`V1__init_schema.sql`, `V2__default_currency_inr.sql`) |
| **API & Testing** | Springdoc OpenAPI / Swagger UI (dev/test only), Spring Boot Test, MockMvc, H2, Embedded PostgreSQL (`zonky`) |
| **Deployment Target (Configured)** | Vercel (Frontend SPA), Render (Docker Web Service), Neon (Managed PostgreSQL) |

---

## Architecture Overview

```
Splitsmart/
├── frontend/                   # React 19 + Vite + TypeScript + Tailwind CSS v4
│   ├── src/
│   │   ├── api/                # Centralized typed Fetch client, auth/group/expense/settlement/dashboard APIs
│   │   ├── components/
│   │   │   ├── app/            # Workspace shell, AddExpenseModal (4 split modes), CreateGroupModal
│   │   │   ├── auth/           # Editorial split-column AuthLayout & route guards
│   │   │   ├── common/         # BrandMark, EditorialReveal, StaggeredHeadline
│   │   │   └── landing/        # LandingNav, ChapterRail, InteractiveSplitDemo, ProductPreviewShowcase, EditorialFooter
│   │   ├── context/            # AuthContext (sessionStorage JWT + /auth/me restoration)
│   │   ├── pages/              # Route-split pages: Landing, Login, Signup, ForgotPassword, Dashboard, Groups, GroupDetail, Expenses, Settlements
│   │   ├── styles/             # tokens.css (editorial color palette, Geist typography, cubic-bezier(0.2, 0.7, 0.1, 1) motion)
│   │   ├── types/              # Domain TypeScript interfaces
│   │   └── utils/              # Monetary rounding & INR formatting helpers
│   ├── .env.example
│   ├── vercel.json             # SPA history fallback rewrites & security headers
│   └── package.json
├── backend/                    # Java 21 + Spring Boot 4.2 + Spring Security + JPA + Flyway + PostgreSQL
│   ├── src/main/java/com/splitsmart/api/
│   │   ├── common/             # ApiResponse envelope & GlobalExceptionHandler
│   │   ├── config/             # CorsConfig, Flyway/PostgreSQL config & OpenApiConfig (Swagger Bearer JWT)
│   │   ├── controller/         # AuthController, DashboardController, UserController, GroupController, ExpenseController, SettlementController, HealthController
│   │   ├── domain/             # JPA entities: User, ExpenseGroup, GroupMember, Expense, ExpenseSplit, Settlement
│   │   ├── dto/                # Bean-validated request/response records
│   │   ├── exception/          # BusinessRuleException, DuplicateResourceException, ResourceNotFoundException
│   │   ├── repository/         # Spring Data JPA repositories with ownership & join-fetch queries
│   │   ├── security/           # JwtService, JwtAuthenticationFilter, CustomUserDetailsService, SecurityConfig, EntryPoint/DeniedHandler
│   │   └── service/            # AuthService, DashboardService, UserService, GroupService, ExpenseService, SettlementService
│   ├── src/main/resources/
│   │   ├── db/migration/       # Flyway SQL migrations (V1__init_schema.sql, V2__default_currency_inr.sql)
│   │   └── application.yml     # Dev/Prod/Test profiles, PostgreSQL HikariCP datasource, proxy headers, JWT & Swagger config
│   ├── .env.example
│   ├── Dockerfile              # Multi-stage Temurin 21 JDK build -> JRE container for Render
│   └── pom.xml
├── render.yaml                 # Render Docker web service Blueprint
└── README.md
```

---

## Authentication & Security Architecture (Phase 3)

### JWT Flow
1. **Registration (`POST /api/v1/auth/register`)**: Normalizes email (trimmed lowercase), rejects duplicates (`409 Conflict`), hashes passwords with BCrypt, persists the `User`, and returns a signed HMAC-SHA256 (`HS256`) JWT plus sanitized `UserResponse`.
2. **Login (`POST /api/v1/auth/login`)**: Delegates credential verification to Spring Security's `AuthenticationManager` (`DaoAuthenticationProvider` + `CustomUserDetailsService` + `BCryptPasswordEncoder`), returning `401 Unauthorized` on bad credentials and a signed JWT on success.
3. **Stateless Request Verification**: `JwtAuthenticationFilter` inspects `Authorization: Bearer <token>`, validates signature and expiration via `JwtService`, loads `AuthenticatedUser`, and populates `SecurityContextHolder` (`SessionCreationPolicy.STATELESS`). Malformed, tampered, or expired tokens are rejected with `401 Unauthorized` by `RestAuthenticationEntryPoint`.
4. **Identity & Authorization**:
   - Protected controllers derive identity from `@AuthenticationPrincipal AuthenticatedUser` rather than trusting client-supplied user IDs.
   - `GET /api/v1/users/{userId}` and `/user/{userId}` queries enforce self-only access (`403 Forbidden` otherwise).
   - Group reads, expenses, and balances enforce group membership (`403 Forbidden` for non-members).
   - Administrative group operations (adding members, updating member roles) require `GroupRole.OWNER` or `GroupRole.ADMIN`.
   - Swagger UI (`/swagger-ui.html`, `/v3/api-docs`) is enabled in `dev`/`test` and disabled in `prod`.

### Security Decisions & Current Limitations
- **Pending Password Recovery Email Delivery**: `/forgot-password` is documented as pending; password-reset dispatch is intentionally disabled until a transactional email provider (e.g., Resend / SMTP) is wired up.
- **Session-Based JWT Storage**: Frontend authentication stores the Bearer JWT in browser `sessionStorage` and restores sessions via `GET /api/v1/auth/me`. Multi-device refresh-token rotation and token revocation lists remain a planned enhancement.
- **Deployment Status**: Deployment manifests ([`frontend/vercel.json`](frontend/vercel.json), [`backend/Dockerfile`](backend/Dockerfile), and [`render.yaml`](render.yaml)) are configured and audited, **not yet deployed** to live cloud infrastructure.
- **No Hardcoded Production Secrets**: `prod` profile requires `JWT_SECRET` (minimum 256-bit / 32-byte key) and database credentials from the environment without fallback defaults.

---

## Backend API Endpoints

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Service health & readiness metadata |
| `POST` | `/api/v1/auth/register` | Public | Register account & issue JWT |
| `POST` | `/api/v1/auth/login` | Public | Authenticate credentials & issue JWT |
| `GET` | `/api/v1/auth/me` | Authenticated | Current user profile from security context |
| `GET` | `/api/v1/dashboard` | Authenticated | Aggregated totals, owed/owing, monthly & category analytics |
| `GET` | `/api/v1/users/{userId}` | Self only | Retrieve own user profile |
| `POST` | `/api/v1/groups` | Authenticated | Create group (principal becomes `OWNER`) |
| `GET` | `/api/v1/groups` | Authenticated | List groups the user belongs to |
| `GET` | `/api/v1/groups/user/{userId}` | Self only | Find groups belonging to the user |
| `GET` | `/api/v1/groups/{groupId}` | Group members | Get group metadata |
| `POST` | `/api/v1/groups/{groupId}/members` | `OWNER` / `ADMIN` | Add member to group |
| `PATCH` | `/api/v1/groups/{groupId}/members/{userId}/role` | `OWNER` / `ADMIN` | Update member role (`OWNER` immutable) |
| `GET` | `/api/v1/groups/{groupId}/members` | Group members | List group members |
| `POST` | `/api/v1/expenses` | Group members / Self | Record expense & validate split sum |
| `GET` | `/api/v1/expenses` | Authenticated | List all group and personal expenses visible to user |
| `GET` | `/api/v1/expenses/group/{groupId}` | Group members | List group expenses |
| `GET` | `/api/v1/expenses/paid-by/{userId}` | Self only | List expenses paid by user |
| `POST` | `/api/v1/settlements` | Group party | Record settlement within owed limits |
| `GET` | `/api/v1/settlements` | Authenticated | List all settlements involving the authenticated user |
| `GET` | `/api/v1/settlements/suggested` | Authenticated | Simplified suggested transfers across user's groups |
| `GET` | `/api/v1/settlements/group/{groupId}/suggested` | Group members | Simplified suggested transfers for a specific group |
| `PATCH` | `/api/v1/settlements/{settlementId}/complete` | Party / `ADMIN` | Mark settlement as `COMPLETED` |
| `GET` | `/api/v1/settlements/group/{groupId}` | Group members | List group settlements |
| `GET` | `/api/v1/settlements/group/{groupId}/balances` | Group members | Net member balances in group |
| `GET` | `/api/v1/settlements/user/{userId}` | Self only | Settlements involving user |

---

## Setup & Local Execution

### Prerequisites
- **Node.js** 20+ and **npm**
- **Java 21** (OpenJDK 21+)
- **PostgreSQL** 15+ (local or Neon cloud PostgreSQL)

### 1. Environment Variables (`backend/.env.example`)
```dotenv
SPRING_PROFILES_ACTIVE=dev
PORT=8080
DATABASE_URL=jdbc:postgresql://localhost:5432/splitsmart
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=postgres
DB_POOL_MAX_SIZE=5
DB_POOL_MIN_IDLE=1
FRONTEND_URL=http://localhost:5173
# Optional comma-separated origins override if deploying multiple preview URLs
# CORS_ALLOWED_ORIGINS=http://localhost:5173
JWT_SECRET=replace-with-a-cryptographically-strong-256-bit-secret
JWT_EXPIRATION=86400000
```

Frontend (`frontend/.env.example`):
```dotenv
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

### 2. Backend Commands (`backend/`)
Run the full automated integration test suite (16 tests spanning JWT security, domain persistence, `BigDecimal` financial edge cases, API workflows, and real PostgreSQL + Flyway compatibility):
```powershell
cd backend
.\mvnw.cmd test
```

Run locally against PostgreSQL (Flyway applies `V1` and `V2` automatically on startup):
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
- Health endpoint: `http://localhost:8080/api/v1/health`
- Swagger UI (`dev` profile only; disabled in `prod`): `http://localhost:8080/swagger-ui.html`

### 3. Frontend Setup (`frontend/`)
```powershell
cd frontend
npm install
npm run dev
```
The Vite dev server starts at `http://localhost:5173`. Production build & lint checks: `npm run build` and `npm run lint`.

---

## Production Deployment Architecture (Vercel + Render + Neon)

1. **PostgreSQL Database (Neon)**:
   - Create a Neon PostgreSQL project/database (e.g. `splitsmart`).
   - Use the JDBC connection string with SSL enabled (`jdbc:postgresql://<host>/<db>?sslmode=require`), username, and password.
   - **Database Migration Startup Procedure**: On boot in `prod` (`ddl-auto: validate`), Spring Boot runs Flyway automatically against `classpath:db/migration` (`V1__init_schema.sql`, `V2__default_currency_inr.sql`) before Hibernate validates the JPA entity schema.

2. **Backend API (Render Docker Web Service via `render.yaml` & `backend/Dockerfile`)**:
   - Connect the repository to Render or deploy using `render.yaml` (`rootDir: backend`, `runtime: docker`, `healthCheckPath: /api/v1/health`).
   - Set environment variables in Render Dashboard (`SPRING_PROFILES_ACTIVE=prod`, `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DB_POOL_MAX_SIZE=5`, `DB_POOL_MIN_IDLE=1`, `FRONTEND_URL`, `JWT_SECRET`, `JWT_EXPIRATION=86400000`).
   - Note: `server.forward-headers-strategy=framework` handles Render's reverse-proxy `X-Forwarded-*` headers, and Swagger UI is automatically disabled when `SPRING_PROFILES_ACTIVE=prod`.

3. **Frontend App (Vercel via `frontend/vercel.json`)**:
   - Import the repository in Vercel with Root Directory set to `frontend` (`Framework Preset: Vite`, Build Command: `npm run build`, Output Directory: `dist`).
   - Set `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`.
   - `frontend/vercel.json` rewrites SPA routes (`/login`, `/app/*`, etc.) to `/index.html` and attaches baseline security headers.
   - Update Render's `FRONTEND_URL` (or `CORS_ALLOWED_ORIGINS`) to match your Vercel origin (`https://<your-app>.vercel.app`) and redeploy the backend.

---

## Roadmap Status
- **Phase 1 (Complete)**: Editorial frontend landing experience, auth UI, interactive dashboard, groups, itemized/percentage/custom splitting, and settlement preview.
- **Phase 2 (Complete)**: PostgreSQL + HikariCP + Flyway migrations (`V1`, `V2`), JPA entities, repositories, `BigDecimal` business rules, and REST DTOs.
- **Phase 3 (Complete)**: Stateless JWT authentication, BCrypt `CustomUserDetailsService`, Spring Security filter chain, resource-level authorization & isolation, and MockMvc integration tests.
- **Phase 4 (Complete)**: Full-stack React + Spring Boot integration (`AuthContext`, `src/api/*`, real dashboard analytics, 4 split strategies, INR formatting, live settlement calculations).
- **Phase 5 (Complete)**: Financial precision & overpayment edge-case suite, owner privilege escalation fix, real `EmbeddedPostgres` + Flyway compatibility suite, Vite route code-splitting, and Vercel/Render/Neon deployment configs.
- **Future Enhancements**: Transactional email delivery for `/forgot-password`, receipt image uploads, and multi-currency FX conversion.
