-- Safe, additive upgrade for projects that ran the original schema.sql already.
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Unknown';
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS screen_category TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS foreground_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS background_seconds INTEGER NOT NULL DEFAULT 0;
ALTER TABLE aurora_sessions ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ;

ALTER TABLE aurora_events ADD COLUMN IF NOT EXISTS background_seconds INTEGER CHECK (background_seconds IS NULL OR background_seconds >= 0);
ALTER TABLE aurora_events DROP CONSTRAINT IF EXISTS aurora_events_event_name_check;
ALTER TABLE aurora_events ADD CONSTRAINT aurora_events_event_name_check CHECK (event_name IN ('chapter_enter', 'chapter_visible', 'chapter_exit', 'chapter_duration', 'navigate_next', 'navigate_previous', 'interaction', 'heartbeat', 'session_end'));

CREATE INDEX IF NOT EXISTS aurora_sessions_last_activity_idx ON aurora_sessions (last_activity_at DESC);
CREATE INDEX IF NOT EXISTS aurora_events_created_idx ON aurora_events (created_at DESC);
