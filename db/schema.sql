-- Run once in Neon SQL Editor (or with your migration tool) before enabling analytics.
CREATE TABLE IF NOT EXISTS aurora_sessions (
  id TEXT PRIMARY KEY,
  visitor_id TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  max_chapter INTEGER NOT NULL DEFAULT 0 CHECK (max_chapter >= 0),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  device_category TEXT NOT NULL CHECK (device_category IN ('mobile', 'tablet', 'desktop')),
  browser_category TEXT NOT NULL,
  incomplete BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS aurora_sessions_started_at_idx ON aurora_sessions (started_at DESC);
CREATE INDEX IF NOT EXISTS aurora_sessions_visitor_idx ON aurora_sessions (visitor_id);

-- Safe additive migration for existing installations.
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ;
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS screen_category TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS foreground_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS background_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Unknown';

CREATE TABLE IF NOT EXISTS aurora_events (
  id BIGSERIAL PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES aurora_sessions(id) ON DELETE CASCADE,
  event_key TEXT NOT NULL UNIQUE,
  event_name TEXT NOT NULL CHECK (event_name IN ('chapter_enter', 'chapter_visible', 'chapter_exit', 'chapter_duration', 'navigate_next', 'navigate_previous', 'interaction', 'heartbeat', 'session_end')),
  chapter_id TEXT,
  duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
  background_seconds INTEGER CHECK (background_seconds IS NULL OR background_seconds >= 0),
  interaction_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS aurora_events_session_idx ON aurora_events (session_id, created_at);

-- This rate table intentionally stores only the caller's random session identifier, never an IP address.
CREATE TABLE IF NOT EXISTS aurora_rate_limits (
  key TEXT PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  event_count INTEGER NOT NULL DEFAULT 0
);
