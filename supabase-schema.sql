-- ============================================================
-- HPS Reflect – Supabase Schema
-- Ausführen in: Supabase Dashboard → SQL Editor
-- ============================================================

-- ── Profiles ─────────────────────────────────────────────────
CREATE TABLE profiles (
  id        UUID REFERENCES auth.users PRIMARY KEY,
  full_name TEXT NOT NULL,
  role      TEXT DEFAULT 'client' CHECK (role IN ('client', 'advisor')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Reflexionen ───────────────────────────────────────────────
CREATE TABLE reflections (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          UUID REFERENCES auth.users NOT NULL,
  was_passiert     TEXT,
  rolle            TEXT,
  reaktion         TEXT,
  herausforderung  TEXT,
  bewertung        INTEGER CHECK (bewertung BETWEEN 1 AND 5),
  anders_machen    TEXT,
  mitnehmen        TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ── Ziele ─────────────────────────────────────────────────────
CREATE TABLE goals (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID REFERENCES auth.users NOT NULL,
  title       TEXT NOT NULL,
  description TEXT,
  progress    INTEGER DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  status      TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Row Level Security aktivieren ─────────────────────────────
ALTER TABLE profiles    ENABLE ROW LEVEL SECURITY;
ALTER TABLE reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals       ENABLE ROW LEVEL SECURITY;

-- ── Profiles – Policies ───────────────────────────────────────
-- Jeder Nutzer sieht/bearbeitet nur sein eigenes Profil
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Advisor darf alle Profile lesen
CREATE POLICY "Advisor reads all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'advisor'
    )
  );

-- ── Reflexionen – Policies ────────────────────────────────────
-- Nutzer verwaltet nur seine eigenen Reflexionen
CREATE POLICY "Users manage own reflections"
  ON reflections FOR ALL
  USING (auth.uid() = user_id);

-- Advisor darf alle Reflexionen lesen
CREATE POLICY "Advisor reads all reflections"
  ON reflections FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'advisor'
    )
  );

-- ── Ziele – Policies ──────────────────────────────────────────
-- Nutzer verwaltet nur seine eigenen Ziele
CREATE POLICY "Users manage own goals"
  ON goals FOR ALL
  USING (auth.uid() = user_id);

-- ============================================================
-- Trigger: updated_at bei goals automatisch setzen
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER goals_updated_at
  BEFORE UPDATE ON goals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MIGRATION: Fehlende Tabellen ergänzen
-- ============================================================

-- ── Daily Check-ins ───────────────────────────────────────────
CREATE TABLE daily_checkins (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id    UUID REFERENCES auth.users NOT NULL,
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  date       DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, date)
);

ALTER TABLE daily_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own checkins"
  ON daily_checkins FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Advisor reads all checkins"
  ON daily_checkins FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'advisor'
    )
  );

-- ── Personality Results ───────────────────────────────────────
CREATE TABLE personality_results (
  id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id             UUID REFERENCES auth.users NOT NULL,
  openness            INTEGER NOT NULL CHECK (openness BETWEEN 0 AND 100),
  conscientiousness   INTEGER NOT NULL CHECK (conscientiousness BETWEEN 0 AND 100),
  extraversion        INTEGER NOT NULL CHECK (extraversion BETWEEN 0 AND 100),
  agreeableness       INTEGER NOT NULL CHECK (agreeableness BETWEEN 0 AND 100),
  neuroticism         INTEGER NOT NULL CHECK (neuroticism BETWEEN 0 AND 100),
  answers             JSONB,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE personality_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own personality results"
  ON personality_results FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Advisor reads all personality results"
  ON personality_results FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND role = 'advisor'
    )
  );
