-- =============================================================================
-- SoloFlow — Supabase / PostgreSQL Initialization Script
-- Paste and run in Supabase SQL Editor before deploying the backend.
-- Derived from: backend/src/docs/modelo-datos.md
-- =============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (Specialist Profile)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  role_title VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Clients
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(20),
  default_channel VARCHAR(80),
  hourly_rate DECIMAL(10,2) NOT NULL CHECK (hourly_rate >= 0),
  billing_cycle VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Reports (Official Weekly / Cycle Dispatch)
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  report_code VARCHAR(50) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  executive_tone VARCHAR(30) DEFAULT 'roi_business'
    CHECK (executive_tone IN ('roi_business', 'tech_exec', 'bullets')),
  total_billable_hours DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  hourly_rate_snapshot DECIMAL(10,2) NOT NULL CHECK (hourly_rate_snapshot >= 0),
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  markdown_preview TEXT,
  public_token VARCHAR(64) UNIQUE,
  is_public_enabled BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'draft'
    CHECK (status IN ('draft', 'approved', 'dispatched')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Milestones (High-Level Deliverables)
CREATE TABLE IF NOT EXISTS milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  report_id UUID REFERENCES reports(id) ON DELETE SET NULL,
  code VARCHAR(20),
  category VARCHAR(80),
  title VARCHAR(180) NOT NULL,
  description TEXT,
  impact_bullets TEXT[] DEFAULT '{}',
  consolidated_hours DECIMAL(5,2) DEFAULT 0.00,
  estimated_hours DECIMAL(5,2),
  status VARCHAR(20) DEFAULT 'active'
    CHECK (status IN ('active', 'in_review', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Draft Logs (Core Capture Entity)
CREATE TABLE IF NOT EXISTS draft_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  milestone_id UUID REFERENCES milestones(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  duration_minutes INT NOT NULL CHECK (duration_minutes > 0),
  tags TEXT[] DEFAULT '{}',
  logged_at TIMESTAMPTZ DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'pending'
    CHECK (status IN ('pending', 'grouped', 'discarded')),
  is_client_visible BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_draft_logs_client_status ON draft_logs(client_id, status);
CREATE INDEX IF NOT EXISTS idx_draft_logs_milestone ON draft_logs(milestone_id);
CREATE INDEX IF NOT EXISTS idx_milestones_client_status ON milestones(client_id, status);
CREATE INDEX IF NOT EXISTS idx_milestones_report ON milestones(report_id);
CREATE INDEX IF NOT EXISTS idx_reports_public_token ON reports(public_token) WHERE public_token IS NOT NULL;

-- =============================================================================
-- Default Specialist User (matches DEFAULT_USER_UUID in backend/src/models/client.model.js)
-- Required so POST /api/clients satisfies clients.user_id FK without auth.
-- =============================================================================
INSERT INTO users (id, name, role_title, email)
VALUES (
  '00000000-0000-0000-0000-000000000123',
  'Martín S.',
  'Sr. Engineer',
  'martin@soloflow.dev'
)
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- Optional Seed Clients (uncomment if you want initial demo clients in Supabase)
-- =============================================================================
-- INSERT INTO clients (id, user_id, name, code, default_channel, hourly_rate, billing_cycle)
-- VALUES
--   ('11111111-1111-4111-8111-000000000001', '00000000-0000-0000-0000-000000000123', 'Fintech Nova Inc.', 'FN', 'Slack #eng-core', 85.00, 'Facturación quincenal'),
--   ('11111111-1111-4111-8111-000000000002', '00000000-0000-0000-0000-000000000123', 'HealthPulse', 'HP', 'Discord #api-dev', 90.00, 'Facturación quincenal'),
--   ('11111111-1111-4111-8111-000000000003', '00000000-0000-0000-0000-000000000123', 'MetricFlow', 'MF', 'Slack #data-platform', 95.00, 'Facturación mensual')
-- ON CONFLICT (id) DO NOTHING;
