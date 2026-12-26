-- HUKUM 2: Database Schema (PostgreSQL)

-- Enable pgcrypto for gen_random_uuid if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id VARCHAR(64) PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  preferred_subtitle_mode TEXT DEFAULT 'tanglish_with_english',
  total_aura_score BIGINT DEFAULT 0,
  highest_level_unlocked INT DEFAULT 1 CHECK (highest_level_unlocked BETWEEN 1 AND 10),
  last_played_level INT DEFAULT 1,
  password_hash TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure columns exist if table already created
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_played_level INT DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Launch outreach consent & unsubscribe tracking (existing users default to NOT consented)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS outreach_consent BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS outreach_consented_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS outreach_consent_source TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS outreach_unsubscribed_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS outreach_token_nonce VARCHAR(64);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS outreach_unsubscribe_token_hash VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_outreach_unsub_hash
  ON public.profiles(outreach_unsubscribe_token_hash)
  WHERE outreach_unsubscribe_token_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_outreach_consent
  ON public.profiles(outreach_consent, outreach_unsubscribed_at);

-- Per-level user progress
CREATE TABLE IF NOT EXISTS public.level_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id VARCHAR(64) REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  level_number INT NOT NULL CHECK (level_number BETWEEN 1 AND 10),
  status TEXT DEFAULT 'unlocked',
  best_aura_score INT DEFAULT 0,
  stars_earned INT DEFAULT 0 CHECK (stars_earned BETWEEN 0 AND 3),
  fastest_clear_time_ms INT,
  spectacle_flips_used INT DEFAULT 0,
  cameos_used JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, level_number)
);

-- Cameo and cosmetics unlock tracking
CREATE TABLE IF NOT EXISTS public.player_unlocks (
  user_id VARCHAR(64) REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  unlocked_cameos JSONB DEFAULT '["vimal_taxi"]'::jsonb,
  unlocked_outfits JSONB DEFAULT '["driver_veshti"]'::jsonb,
  achievements JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_aura ON public.profiles(total_aura_score DESC);
CREATE INDEX IF NOT EXISTS idx_progress_user ON public.level_progress(user_id);

-- First-party site usage telemetry across kash.sh, Hukum 2, Stocks Analyzer, and Breaking Bats
CREATE TABLE IF NOT EXISTS public.site_events (
  id BIGSERIAL PRIMARY KEY,
  app TEXT NOT NULL,
  event_type TEXT NOT NULL,
  path TEXT,
  meta JSONB DEFAULT '{}'::jsonb,
  user_id VARCHAR(64),
  visitor_hash VARCHAR(64),
  referrer TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_site_events_created ON public.site_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_events_app ON public.site_events(app, event_type);

CREATE TABLE IF NOT EXISTS public.password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(64) NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  code_preview TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  attempts INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reset_tokens_user ON public.password_reset_tokens(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(64) NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  key_prefix VARCHAR(24) NOT NULL,
  key_hash TEXT UNIQUE NOT NULL,
  scopes TEXT[] NOT NULL DEFAULT ARRAY['stocks:read', 'options:read', 'options:simulate'],
  rate_limit_rpm INTEGER NOT NULL DEFAULT 60,
  rate_limit_exempt BOOLEAN NOT NULL DEFAULT FALSE,
  daily_soft_cap INTEGER NOT NULL DEFAULT 10000,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user ON public.api_keys(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON public.api_keys(key_hash);

CREATE TABLE IF NOT EXISTS public.api_audit_logs (
  id BIGSERIAL PRIMARY KEY,
  key_id UUID,
  user_id VARCHAR(64),
  endpoint TEXT NOT NULL,
  ticker VARCHAR(16),
  status_code INT NOT NULL,
  latency_ms INT NOT NULL,
  request_id VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_audit_created ON public.api_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_audit_key_created ON public.api_audit_logs(key_id, created_at DESC);
