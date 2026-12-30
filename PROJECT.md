# BrandCheck Project Context

This document is the source of truth for project scope, architecture, data contracts, and implementation decisions.

## Product Rule (Non-Negotiable)

BrandCheck must never automatically publish content or silently rewrite a creator's draft. AI may extract brand knowledge, review drafts, explain findings, and suggest corrections. People accept, edit, or dismiss suggestions, review and approve content, and make the final publication decision.

## JavaScript-Based Tech Stack

- **Frontend:** React 18 (`^18.3.1`), Vite 6, JavaScript (`.jsx`, `.js`), Tailwind CSS v3.4, React Router 6, Axios, Lucide React, React Hook Form, Zod, React Hot Toast
- **Backend:** Node.js, Express, JavaScript (CommonJS), Prisma ORM (`@prisma/client` v6), `@supabase/supabase-js`, `multer`, `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `cors`, `helmet`, `express-rate-limit`, `pino`, `zod`, `resend`
- **Database:** Supabase PostgreSQL (via Prisma `DATABASE_URL` pooler + `DIRECT_URL`; standard relational schema)
- **AI Service:** Python 3.12+, FastAPI, Uvicorn, OpenAI SDK, Pydantic, `pypdf`, `python-docx`, `python-pptx`, `tenacity`, Pytest, HTTPX, Ruff
- **Storage:** Supabase Storage (`brand-documents` private bucket with signed URLs; metadata fallback when unconfigured)
- **Email:** Resend (transactional invitation delivery; always returns direct `inviteLink`)
- **Testing:** Vitest + Supertest (Backend), Pytest + HTTPX (AI Service), Vite build + ESLint (Frontend)

*Constraint:* Frontend and backend application code must use JavaScript. TypeScript is strictly prohibited in frontend and backend. Python with type hints is expected in `ai-service`.

---

## Phase Roadmap & Library Policy

### Phase 0 — Project Setup (Complete)
- Monorepo structure, initial services, health checks, repo hygiene, GitHub Actions CI, Gitleaks secret scanning.

### Phase 1 — Authentication & Workspaces (Complete)
- **Backend:** `bcryptjs`, `jsonwebtoken`, `cookie-parser`, `zod`, `resend`, `@prisma/client`, `helmet`, `cors`, `express-rate-limit`, `pino`.
- **Frontend:** `react-hook-form`, `zod`, `@hookform/resolvers`, `react-hot-toast`, `lucide-react`, `axios`, `react-router-dom`.
- **AI Service:** `fastapi`, `uvicorn`, `openai`, `pydantic`, `pytest`, `httpx`, `ruff`.

### Phase 2 — Brand Knowledge Base (Complete)
- **Frontend:** File upload UI components, guideline rule editor, bulk approval workflow.
- **Backend:** `multer`, document parser security checks, Supabase storage integration.
- **AI Service:** `pypdf`, `python-docx`, `python-pptx`, OpenAI knowledge extraction with deterministic fallback.

### Phase 3 — Draft Intake (Complete)
- **Frontend:** Content editor with word/character counter, draft list view, search & status filters.
- **Backend:** Draft storage, workspace scoping, CRUD operations, audit logging.

### Phase 4 — Brand Check Review Engine (Complete)
- **Frontend:** Instant compliance score visualization, rule violation flags, suggested corrections, one-click accept & apply or dismiss actions.
- **Backend:** Rule checking pipeline, AI service integration (`aiClient.js`), deterministic fallback rule engine.
- **AI Service:** FastAPI `/ai/check-draft` endpoint, OpenAI LLM evaluation against approved workspace guidelines.

### Phase 5 — Review and Approval (Complete)
- **Frontend:** Review decision controls (Approve vs Changes Requested), reviewer notes, status badges.
- **Backend:** Review decision state transitions, role-based approval authority, immutable `AuditEvent` records.

### Phase 6 — Insights and Polish (Complete)
- **Frontend:** Analytics & Insights dashboard, compliance health metrics, content pipeline funnel, top violation distributions, and audit activity feed.
- **Backend:** Prisma aggregation queries, workspace analytics API (`GET /api/workspaces/analytics`), resolution rate tracking.

### Landing Experience — Cinematic 3D Story (Complete)
Loaded lazily on `/` only; no WebGL in dashboards. Versions are pinned exactly.
- `three@0.173.0` (step 1): renders the procedural ring and document scene. Alternative considered: 0.187.0, which is about 16 KB gzip larger and much newer than the drei 9 line.
- `@react-three/fiber@8.18.0` (step 1): React bindings and lifecycle for the scene. Alternative: v9, which requires React 19.
- `@react-three/drei@9.122.0` (step 1): `PerformanceMonitor` for stepping quality down. Alternative: v10, which requires fiber v9.
- `@react-three/postprocessing@2.19.1` (step 1): bloom and the aberration pulse (vignette and grain are CSS). Alternative: v3, which requires fiber v9.
- `framer-motion@14.14.0` (step 1): spring motion for the HUD, inside the lazy chunk. Alternative: CSS only, which cannot follow the pointer with inertia.
- `lenis@1.3.30` (step 1): eases wheel scrolling on top of native scroll. Alternative: CSS `scroll-behavior`, which does not affect wheel input.

App screens share `src/components/` (`FormField`, `Modal`/`ConfirmDialog`, `Skeleton`, `StatePanel`, `StatusBadge`, `AppToaster`) and the `brand.*` colour tokens in `tailwind.config.js`. No libraries were added for this step.

### Phase 7 — Production Deployment (Ready / Hybrid Active)
- Vite frontend hosted on Vercel, Express backend routed via `vercel.json` `/api/*` rewrite proxy to the hosted backend service, Supabase PostgreSQL & Storage, and FastAPI AI service configuration.

---

## Architecture & Security Principles

```text
┌─────────────────┐       HTTPS / Cookies       ┌────────────────────────┐
│  React Frontend │ ──────────────────────────> │ Node.js Express Backend│
└─────────────────┘                             └──────────┬─────────────┘
                                                           │
                      ┌────────────────────────────────────┼───────────────────────────┐
                      │ Internal HTTP + X-Internal-Key     │ Prisma ORM (Pooler/Direct)│
                      ▼                                    ▼                           ▼
            ┌──────────────────┐               ┌───────────────────────┐   ┌───────────────────┐
            │Python AI Service │               │ Supabase PostgreSQL   │   │  Resend Email API │
            └─────────┬────────┘               └───────────────────────┘   └───────────────────┘
                      │ OpenAI API
                      ▼
            ┌──────────────────┐
            │   OpenAI Cloud   │
            └──────────────────┘
```

1. **Frontend Isolation:** The frontend calls only the Node.js backend (`/api/*` in production, `VITE_API_BASE_URL` locally). The frontend NEVER communicates directly with the Python AI service or OpenAI.
2. **AI Service Hardening:** `CORSMiddleware` is completely removed from the AI service. All protected endpoints (`/ai/protected-probe`, `/ai/extract-text`, `/ai/extract-knowledge`, `/ai/check-draft`) require an `X-Internal-Key` header verified with constant-time `secrets.compare_digest`.
3. **Backend-to-AI Integration:** `backend/src/lib/aiClient.js` calls the FastAPI AI service using `AI_SERVICE_URL` and `INTERNAL_API_KEY`, falling back gracefully to deterministic extraction and rule-checking heuristics if the AI service is offline or OpenAI is unconfigured.
4. **Deployment Routing Boundaries:** `vercel.json` serves the Vite frontend at `/` and rewrites `/api/(.*)` to the configured production Express backend host so browser requests share the same origin. `ai-service` has no public frontend rewrite.
5. **Multi-Tenant Data Isolation:** Every workspace resource is partitioned by `workspaceId`. Backend queries enforce tenant scoping via the `scoped(req)` helper using the authenticated user's verified `Membership` (supports optional `X-Workspace-Id` header validated against the user's memberships). Cross-tenant access is rejected with `HTTP 403 Forbidden`.
6. **Token Security Model:**
   - **Access Tokens:** Short-lived JWTs (15 minutes) kept exclusively in frontend memory. Payload contains `userId` and `email` (`role` and `workspaceId` are resolved from the user's database `Membership` in `requireAuth`).
   - **Refresh Tokens:** Long-lived (7 days) cryptographically secure random tokens (64 bytes hex) stored hashed (`SHA-256`) in the `RefreshToken` table and delivered in `httpOnly`, `secure` (in production), `sameSite` (configurable via `COOKIE_SAME_SITE`, default `'lax'`) cookies with path `/api/auth`.
   - **Token Rotation & Reuse Revocation:** Refreshing rotates the token and sets `revokedAt` on the consumed token. If an already-revoked token is reused, all active refresh tokens for that `userId` are revoked immediately to prevent replay attacks.
7. **Constant-Time Timing Protection:** Password verification uses `bcryptjs`. If an email is not found, a constant-time comparison runs against a dummy hash to prevent user enumeration via timing attacks.
8. **HTTP Hardening:** Express applies `helmet`, strict origin `cors` (`FRONTEND_URL` + `credentials: true`), structured `pino-http` logging with secret redaction, and tiered `express-rate-limit` protections (global, auth login, and invitations).

---

## Finalized Data Models (Prisma)

Actual models defined in `backend/prisma/schema.prisma`:

### `User`
- `id` (cuid, PK), `email` (unique), `name`, `passwordHash` (bcrypt cost 12), `createdAt`, `updatedAt`
- Relations: `memberships`, `refreshTokens`, `brandDocuments`, `createdKnowledgeItems`, `approvedKnowledgeItems`, `createdDrafts`, `reviewedDrafts`, `auditEvents`

### `Workspace`
- `id` (cuid, PK), `name`, `createdById`, `createdAt`, `updatedAt`
- Index: `[createdById]`
- Relations: `members`, `invitations`, `brandDocuments`, `knowledgeItems`, `drafts`, `auditEvents`

### `Membership`
- `id` (cuid, PK), `userId` (FK -> `User.id`), `workspaceId` (FK -> `Workspace.id`), `role` (`ADMIN`, `CREATOR`, `REVIEWER`, default `CREATOR`), `createdAt`, `updatedAt`
- Unique: `[userId, workspaceId]`; Indexes: `[workspaceId]`, `[userId]`

### `Invitation`
- `id` (cuid, PK), `workspaceId` (FK -> `Workspace.id`), `email`, `role` (`ADMIN`, `CREATOR`, `REVIEWER`, default `CREATOR`), `tokenHash` (unique, SHA-256), `expiresAt`, `acceptedAt` (nullable), `createdAt`, `updatedAt`
- Indexes: `[workspaceId, email]`, `[tokenHash]`

### `RefreshToken`
- `id` (cuid, PK), `userId` (FK -> `User.id`), `tokenHash` (unique, SHA-256), `expiresAt`, `revokedAt` (nullable), `createdAt`
- Indexes: `[userId]`, `[tokenHash]`

### `BrandDocument`
- `id` (cuid, PK), `workspaceId` (FK), `uploadedById` (FK), `fileName`, `mimeType`, `sizeBytes`, `storagePath`, `status` (`UPLOADED`, `EXTRACTING`, `EXTRACTED`, `FAILED`), `errorCode`, `errorMessage`, `extractedText`, `pageCount`, `createdAt`, `updatedAt`
- Relations: `knowledgeItems`

### `KnowledgeItem`
- `id` (cuid, PK), `workspaceId` (FK), `documentId` (nullable FK), `type` (`RULE`, `TONE`, `TERM_APPROVED`, `TERM_BANNED`, `FACT`, `CLAIM`, `VISUAL`, `ACCESSIBILITY`, `DISCLOSURE`), `title`, `body`, `status` (`DRAFT`, `APPROVED`, `DISABLED`), `source` (`EXTRACTED`, `MANUAL`), `sourceQuote`, `sourcePage`, `sourceVerified`, `confidence`, `expiresAt`, `evidenceUrl`, `createdById`, `approvedById`, `approvedAt`, `createdAt`, `updatedAt`

### `Draft` & `DraftSuggestion`
- **`Draft`:** `id`, `workspaceId`, `creatorId`, `title`, `content`, `status` (`DRAFT`, `IN_REVIEW`, `APPROVED`, `CHANGES_REQUESTED`), `complianceScore`, `reviewedAt`, `reviewerId`, `reviewNote`, `createdAt`, `updatedAt`
- **`DraftSuggestion`:** `id`, `draftId`, `ruleId` (nullable FK -> `KnowledgeItem`), `category`, `severity` (`ERROR`, `WARNING`, `INFO`), `originalText`, `suggestedText`, `explanation`, `status` (`PENDING`, `ACCEPTED`, `DISMISSED`), `createdAt`

### `AuditEvent`
- `id` (cuid, PK), `workspaceId` (FK), `actorId` (FK), `entityType`, `entityId`, `action`, `meta` (`Json?`), `createdAt`
- Indexes: `[workspaceId, createdAt]`, `[actorId]`

---

## Finalized API Contracts

### Authentication APIs (`/api/auth`)
- `POST /api/auth/signup`: Creates user + workspace + `ADMIN` membership in one transaction. Sets refresh cookie, returns access token + user + workspace payload.
- `POST /api/auth/login`: Rate-limited. Authenticates credentials, issues rotated refresh cookie and 15-minute access token.
- `POST /api/auth/demo-login`: Supports demo personas (`ADMIN`, `CREATOR`, `REVIEWER`) with offline demo session fallback in `requireAuth`.
- `POST /api/auth/refresh`: Verifies `httpOnly` refresh cookie, rotates token (revoking all user tokens on reuse), and issues a new 15-minute access token.
- `POST /api/auth/logout`: Revokes refresh token in DB and clears cookie.
- `GET /api/me` (also `/api/auth/me`): Returns authenticated user profile, active workspace, and role.

### Workspace, Member & Invitation APIs
- `GET /api/workspaces/current`: Current workspace details and member count.
- `GET /api/workspaces/analytics`: Compliance health, pipeline funnel, top violation distributions, and audit activity feed.
- `GET /api/members` (also `/api/workspaces/members`): Admin-only workspace member list.
- `PATCH /api/members/:id/role` (also `/api/workspaces/members/:id/role`): Admin-only role update (protects sole admin from self-demotion).
- `POST /api/invitations`: Admin-only (rate-limited: 10 per 15 min per IP). Creates 7-day single-use SHA-256-hashed token, writes `invitation.created` `AuditEvent`, sends email via Resend after DB commit, and always returns `{ invitation, inviteLink, emailStatus }` (`inviteLink = FRONTEND_URL + "/accept-invitation?token=" + rawToken`).
- `GET /api/invitations`: Admin-only list of invitations in the workspace.
- `GET /api/invitations/preview?token=...`: Public. Returns only `{ workspaceName, role, email }` for valid pending tokens; generic `404` for invalid, expired, or accepted tokens.
- `GET /api/invitations/inspect/:token` & `GET /api/invitations/:token`: Legacy public aliases.
- `POST /api/invitations/accept`: Public. Accepts `{ token, name, password }`, rejects duplicate accounts with `409`, creates user (`bcryptjs` cost 12) + `Membership` in the invitation's workspace (never creates a new workspace) + `invitation.accepted` `AuditEvent` in one transaction, and issues access token + `httpOnly` refresh cookie.

### Brand Knowledge, Drafts & Review APIs
- **Brand Documents (`/api/brand-documents`):** `POST /` (Admin upload), `GET /`, `GET /:id`, `DELETE /:id` (Admin).
- **Knowledge Items (`/api/knowledge`):** `GET /`, `POST /` (Admin), `POST /bulk-approve` (Admin), `PATCH /:id` (Admin), `POST /:id/approve` (Admin), `POST /:id/disable` (Admin), `DELETE /:id` (Admin).
- **Drafts & Reviews (`/api/drafts`):** `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `POST /:id/check`, `POST /:id/suggestions/:suggestionId/action`, `POST /:id/submit`, `POST /:id/review`, `DELETE /:id`.

### Required Environment Variables (see `.env.example` files)
- **Backend:** `DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`, `TEST_DIRECT_URL`, `JWT_ACCESS_SECRET`, `COOKIE_SAME_SITE`, `FRONTEND_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_ANON_KEY`), `AI_SERVICE_URL`, `INTERNAL_API_KEY`, `RESEND_API_KEY`, `MAIL_FROM`, optional `RATE_LIMIT_*`.
- **AI Service:** `OPENAI_API_KEY`, `INTERNAL_API_KEY`, `LLM_MODEL_FAST`, `LLM_MODEL_REVIEW`, `EMBEDDING_MODEL`.
- **Frontend:** `VITE_API_BASE_URL` (defaults to `/api` in production builds).

### AI Service APIs (`/ai`)
- `GET /ai/health`: Unauthenticated probe returning service health, OpenAI configuration status, and model parameters (`LLM_MODEL_FAST`, `LLM_MODEL_REVIEW`, `EMBEDDING_MODEL`).
- `GET /ai/protected-probe`: Internal probe requiring `X-Internal-Key`.
- `POST /ai/extract-text`: Internal endpoint (`X-Internal-Key`) to extract raw text and pages from PDF, DOCX, or PPTX uploads.
- `POST /ai/extract-knowledge`: Internal endpoint (`X-Internal-Key`) returning structured brand knowledge items with heuristic fallback.
- `POST /ai/check-draft`: Internal endpoint (`X-Internal-Key`) auditing draft text against approved workspace rules.

---

## Unified Response Envelopes

### Success Envelope
```json
{
  "status": "success",
  "data": { ... }
}
```

### Error Envelope
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Human-readable explanation"
  }
}
```

Standard Error Codes: `BAD_REQUEST` (400), `VALIDATION_ERROR` (400), `UNAUTHENTICATED` / `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `UNPROCESSABLE_ENTITY` (422), `RATE_LIMITED` (429), `INTERNAL_SERVER_ERROR` (500).

---

## Testing & Quality Assurance Verification

1. **Backend Test Suite (Vitest + Supertest):**
   - 9 test files (`auth_and_workspaces`, `auth_endpoints`, `auth_middleware`, `brand_documents`, `demo_login`, `drafts`, `hardening`, `invitations_and_members`, `knowledge_items`), 89 test cases total.
   - Guarded by `backend/tests/setup.js`: runs exclusively against `TEST_DATABASE_URL` (aborts if missing or equal to `DATABASE_URL`).
   - Schema sync uses `npx prisma db push` (matching `.github/workflows/ci.yml`).
2. **AI Service Test Suite (Pytest + HTTPX):**
   - 3 test files (`test_health.py`, `test_extraction.py`, `test_review.py`), 16 test cases total.
   - Checked with `ruff` locally; CI currently runs `python -m compileall -q app`.
3. **Frontend Validation (Vite + ESLint):**
   - `npm run lint` (`eslint .`) and `npm run build` (`vite build`) produce a clean bundle in `frontend/dist/`.

---

## Current Status & Next Steps

* **Current Status:** Phases 0 through 6 are **complete**.
  - Multi-tenant workspace architecture with atomic transactions, Demo Mode, and role-based permissions (`ADMIN`, `CREATOR`, `REVIEWER`).
  - Document upload and ingestion (`PDF`, `DOCX`, `PPTX`, `TXT` via Supabase Storage & AI Service).
  - OpenAI-powered structured knowledge extraction and draft review with deterministic heuristic fallbacks.
  - Human-in-the-loop review studio for brand guidelines and marketing copy (one-click accept/dismiss; zero silent rewrites).
  - Formal Review & Approval workflow with reviewer notes and `AuditEvent` logging.
  - Analytics & Insights dashboard (`GET /api/workspaces/analytics`).
  - Invitation flow returns direct `inviteLink` with best-effort Resend delivery and `/accept-invitation` onboarding.
* **Next Steps:**
  - Sync future frontend UI branches (e.g. `frontend/feature/ui-cinematic-3d`) and keep this library log updated when new packages are approved and added.
  - Finalize production monitoring and Pitch It Up submission polish.
