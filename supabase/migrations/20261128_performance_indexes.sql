-- ==============================================================================
-- Migration: 20261128_performance_indexes.sql
-- Description: Production-grade indexes for high-frequency queries, joins, and order-by clauses
-- Strategy: Standard index creation (safe for Supabase SQL Editor and CLI migration runners)
-- Overhead considerations: Partial indexes used where selectivity is high to minimize write overhead
-- ==============================================================================

-- 1. Checkins & Occupancy
-- Partial index for active check-ins (live occupancy count query: WHERE checked_out_at IS NULL)
CREATE INDEX IF NOT EXISTS idx_checkins_active 
ON checkins (id) 
WHERE checked_out_at IS NULL;

-- Composite index for user check-in history sorted by date
CREATE INDEX IF NOT EXISTS idx_checkins_user_date 
ON checkins (user_id, checked_in_at DESC);

-- Index for admin recent check-in telemetry feed
CREATE INDEX IF NOT EXISTS idx_checkins_checked_in_at 
ON checkins (checked_in_at DESC);


-- 2. Workout Sessions & Sets
-- Composite index for user session history
CREATE INDEX IF NOT EXISTS idx_workout_sessions_user_started 
ON workout_sessions (user_id, started_at DESC);

-- Foreign key indexes for relational joins in nested queries
CREATE INDEX IF NOT EXISTS idx_workout_sets_session_id 
ON workout_sets (session_id);

CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise_id 
ON workout_sets (exercise_id);


-- 3. Workout Plans & Day Sequencing
-- User plan lookups
CREATE INDEX IF NOT EXISTS idx_workout_plans_user_created 
ON workout_plans (user_id, created_at DESC);

-- Plan days ordering by sequence position
CREATE INDEX IF NOT EXISTS idx_plan_days_plan_position 
ON plan_days (plan_id, position ASC);

-- Plan exercises sequencing
CREATE INDEX IF NOT EXISTS idx_plan_exercises_day_position 
ON plan_exercises (plan_day_id, position ASC);


-- 4. Classes & Studio Bookings
-- Partial index for active upcoming classes (avoids scanning historical or cancelled classes)
CREATE INDEX IF NOT EXISTS idx_classes_upcoming 
ON classes (starts_at ASC) 
WHERE is_cancelled = false;

-- Composite index for user bookings query
CREATE INDEX IF NOT EXISTS idx_class_bookings_user_status 
ON class_bookings (user_id, status, created_at DESC);

-- Class booking count query
CREATE INDEX IF NOT EXISTS idx_class_bookings_class_status 
ON class_bookings (class_id, status);


-- 5. Community Jukebox & Song Votes
-- Partial index for currently playing song
CREATE INDEX IF NOT EXISTS idx_song_requests_playing 
ON song_requests (created_at DESC) 
WHERE status = 'playing';

-- Song requests feed ordering
CREATE INDEX IF NOT EXISTS idx_song_requests_created 
ON song_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_song_requests_requested_by 
ON song_requests (requested_by);

-- Composite unique vote lookup (prevents duplicate votes and speeds up vote count)
CREATE UNIQUE INDEX IF NOT EXISTS idx_song_votes_song_user 
ON song_votes (song_id, user_id);


-- 6. Equipment Maintenance & Reports
CREATE INDEX IF NOT EXISTS idx_machine_reports_created 
ON machine_reports (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_machine_reports_machine_id 
ON machine_reports (machine_id);

CREATE INDEX IF NOT EXISTS idx_machines_name 
ON machines (name ASC);


-- 7. Member Metrics & Payment Ledgers
CREATE INDEX IF NOT EXISTS idx_body_measurements_user_date 
ON body_measurements (user_id, measured_on ASC);

CREATE INDEX IF NOT EXISTS idx_payments_user_paid 
ON payments (user_id, paid_at DESC);

CREATE INDEX IF NOT EXISTS idx_announcements_published 
ON announcements (published_at DESC);
