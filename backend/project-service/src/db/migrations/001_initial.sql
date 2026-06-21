-- ── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Users ──────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email               VARCHAR(255) UNIQUE NOT NULL,
  username            VARCHAR(50) UNIQUE NOT NULL,
  display_name        VARCHAR(100) NOT NULL,
  password_hash       TEXT NOT NULL,
  role                VARCHAR(30) NOT NULL DEFAULT 'freelancer',
  status              VARCHAR(30) NOT NULL DEFAULT 'active',
  stellar_public_key  VARCHAR(56),
  avatar_url          TEXT,
  bio                 TEXT,
  reputation_score    NUMERIC(5,2) NOT NULL DEFAULT 0,
  completed_milestones INTEGER NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Refresh Tokens ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token       TEXT UNIQUE NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Projects ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title           VARCHAR(200) NOT NULL,
  description     TEXT NOT NULL,
  client_id       UUID NOT NULL REFERENCES users(id),
  freelancer_id   UUID REFERENCES users(id),
  status          VARCHAR(30) NOT NULL DEFAULT 'draft',
  visibility      VARCHAR(20) NOT NULL DEFAULT 'private',
  total_budget    NUMERIC(20, 7) NOT NULL,
  currency        VARCHAR(10) NOT NULL DEFAULT 'XLM',
  tags            TEXT[] NOT NULL DEFAULT '{}',
  deadline        TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Milestones ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS milestones (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id                UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title                     VARCHAR(200) NOT NULL,
  description               TEXT NOT NULL,
  amount                    NUMERIC(20, 7) NOT NULL,
  currency                  VARCHAR(10) NOT NULL DEFAULT 'XLM',
  status                    VARCHAR(30) NOT NULL DEFAULT 'pending',
  verification_type         VARCHAR(30) NOT NULL DEFAULT 'client_approval',
  order_index               INTEGER NOT NULL DEFAULT 0,
  deadline                  TIMESTAMPTZ,
  rejection_reason          TEXT,
  escrow_transaction_hash   VARCHAR(64),
  payment_transaction_hash  VARCHAR(64),
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Milestone Deliverables ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS milestone_deliverables (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id  UUID NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
  title         VARCHAR(200) NOT NULL,
  description   TEXT,
  file_url      TEXT,
  ipfs_hash     VARCHAR(100),
  submitted_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Payments ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id                UUID NOT NULL REFERENCES projects(id),
  milestone_id              UUID NOT NULL REFERENCES milestones(id),
  payer_id                  UUID NOT NULL REFERENCES users(id),
  payee_id                  UUID NOT NULL REFERENCES users(id),
  amount                    NUMERIC(20, 7) NOT NULL,
  currency                  VARCHAR(10) NOT NULL DEFAULT 'XLM',
  status                    VARCHAR(30) NOT NULL DEFAULT 'pending',
  type                      VARCHAR(30) NOT NULL,
  stellar_transaction_hash  VARCHAR(64),
  stellar_escrow_account    VARCHAR(56),
  metadata                  JSONB,
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ────────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_freelancer_id ON projects(freelancer_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_milestones_project_id ON milestones(project_id);
CREATE INDEX IF NOT EXISTS idx_milestones_status ON milestones(status);
CREATE INDEX IF NOT EXISTS idx_payments_milestone_id ON payments(milestone_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
