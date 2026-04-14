-- DRAFTGRIDIRN Supabase Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- PROSPECTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS prospects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  position TEXT NOT NULL,
  school TEXT NOT NULL,
  conference TEXT,
  class_year TEXT,
  draft_year INT DEFAULT 2026,
  height_in INT,
  weight_lbs INT,
  forty_time DECIMAL(4,2),
  vertical_in DECIMAL(4,1),
  broad_jump_in INT,
  three_cone DECIMAL(4,2),
  shuttle DECIMAL(4,2),
  wingspan_in DECIMAL(4,1),
  hand_size_in DECIMAL(3,1),
  ras_score DECIMAL(4,2),
  composite_grade INT NOT NULL,
  upside_grade INT,
  floor_grade INT,
  pff_grade DECIMAL(4,1),
  overall_rank INT NOT NULL,
  positional_rank INT,
  round_projection TEXT,
  player_comp TEXT,
  trend TEXT DEFAULT '--',
  headshot_url TEXT,
  summary TEXT,
  offensive_summary TEXT,
  defensive_summary TEXT,
  risk_factors TEXT,
  slug TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prospects_position ON prospects(position);
CREATE INDEX IF NOT EXISTS idx_prospects_draft_year ON prospects(draft_year);
CREATE INDEX IF NOT EXISTS idx_prospects_overall_rank ON prospects(overall_rank);
CREATE INDEX IF NOT EXISTS idx_prospects_slug ON prospects(slug);

-- =============================================
-- PROSPECT PERCENTILES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS prospect_percentiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prospect_id UUID REFERENCES prospects(id) ON DELETE CASCADE,
  metric_name TEXT NOT NULL,
  percentile_value INT NOT NULL,
  positional_context TEXT,
  UNIQUE(prospect_id, metric_name)
);

CREATE INDEX IF NOT EXISTS idx_percentiles_prospect ON prospect_percentiles(prospect_id);

-- =============================================
-- MOCK DRAFTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS mock_drafts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  draft_year INT NOT NULL DEFAULT 2026,
  pick_number INT NOT NULL,
  team_abbr TEXT NOT NULL,
  prospect_id UUID REFERENCES prospects(id),
  analyst TEXT DEFAULT 'user',
  session_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mock_drafts_session ON mock_drafts(session_id);
CREATE INDEX IF NOT EXISTS idx_mock_drafts_year ON mock_drafts(draft_year);

-- =============================================
-- TEAM NEEDS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS team_needs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_abbr TEXT NOT NULL,
  team_name TEXT NOT NULL,
  pick_number INT,
  need_position TEXT NOT NULL,
  need_tier INT DEFAULT 2,
  draft_year INT DEFAULT 2026,
  UNIQUE(team_abbr, need_position, draft_year)
);

CREATE INDEX IF NOT EXISTS idx_team_needs_team ON team_needs(team_abbr);

-- =============================================
-- COLLEGE STATS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS college_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  prospect_id UUID REFERENCES prospects(id) ON DELETE CASCADE,
  season_year INT NOT NULL,
  games INT,
  receptions INT,
  rec_yards INT,
  rec_tds INT,
  rush_att INT,
  rush_yards INT,
  rush_tds INT,
  completions INT,
  pass_att INT,
  pass_yards INT,
  pass_tds INT,
  interceptions INT,
  tackles INT,
  sacks DECIMAL(3,1),
  tfl DECIMAL(3,1),
  pass_def INT,
  forced_fumbles INT,
  interceptions_def INT,
  pff_grade DECIMAL(4,1),
  snap_count INT,
  dominator_pct DECIMAL(4,1),
  UNIQUE(prospect_id, season_year)
);

CREATE INDEX IF NOT EXISTS idx_college_stats_prospect ON college_stats(prospect_id);

-- =============================================
-- SEED DATA — 2026 Prospects
-- =============================================
INSERT INTO prospects (name, position, school, conference, class_year, draft_year, height_in, weight_lbs, forty_time, ras_score, composite_grade, upside_grade, floor_grade, overall_rank, positional_rank, round_projection, player_comp, trend, slug, summary, risk_factors, pff_grade)
VALUES
  ('Fernando Mendoza', 'QB', 'Indiana', 'Big Ten', 'Sr', 2026, 77, 236, 4.87, 7.21, 97, 96, 88, 1, 1, 'R1', 'Kirk Cousins', 'up', 'fernando-mendoza',
   'Elite pocket passer who redefined Indiana football. Exceptional processing speed and anticipatory throws. Starter-ready Day 1 with legitimate franchise upside.',
   'Limited athletic profile; scheme-dependent; small sample against elite competition.', 92.1),
  ('Arvell Reese', 'LB', 'Ohio State', 'Big Ten', 'Jr', 2026, 76, 241, 4.46, 9.62, 95, 97, 85, 2, 1, 'R1', 'Micah Parsons', 'up', 'arvell-reese',
   'Generational athletic profile for the linebacker position. Elite first-step quickness and bend around the edge. Can line up anywhere on the defense.',
   'Coverage technique still developing; may test as EDGE at combine.', 91.4),
  ('Caleb Downs', 'S', 'Ohio State', 'Big Ten', 'Jr', 2026, 71, 206, 4.43, 9.11, 94, 93, 86, 3, 1, 'R1', 'Derwin James', 'up', 'caleb-downs',
   'The most complete safety prospect since Derwin James. Elite range, elite instincts, elite physicality. Can play any spot in a secondary and make the calls.',
   'Size concerns vs. true inline tight ends. Frame may limit physical ceiling.', 90.8),
  ('Jeremiyah Love', 'RB', 'Notre Dame', 'ACC', 'Jr', 2026, 72, 210, 4.38, 9.34, 93, 94, 84, 4, 1, 'R1', 'De''Von Achane', 'up', 'jeremiyah-love',
   'Explosive playmaker who combines elite speed with terrific contact balance. Three-down back who can change games after the catch.',
   'Position value debate for Day 1. Production somewhat system-aided at Notre Dame.', 89.3),
  ('Francis Mauigoa', 'OT', 'Miami', 'ACC', 'Jr', 2026, 77, 323, 5.12, 8.77, 92, 93, 83, 5, 1, 'R1', 'Trent Williams', 'up', 'francis-mauigoa',
   'Massive frame with rare movement skills for his size. Generates devastating push as a run blocker. Pass protection technique is advanced for his age.',
   'Limited Big Ten/SEC competition. Needs to clean up anchor against elite power rushers.', 88.6),
  ('Monroe Freeling', 'OT', 'Georgia', 'SEC', 'Jr', 2026, 78, 310, 5.19, 8.44, 91, 90, 82, 6, 2, 'R1', 'Lane Johnson', '--', 'monroe-freeling',
   'Long, rangy tackle who dominated SEC competition. Elite mirror skills in pass protection. Great feet allow him to recover from early leverage losses.',
   'Run blocking power still developing. Can be late off the snap vs. speed rushers.', 87.9),
  ('Sonny Styles', 'LB', 'Ohio State', 'Big Ten', 'Jr', 2026, 76, 235, 4.51, 9.44, 90, 92, 79, 7, 2, 'R1', 'Patrick Queen', 'up', 'sonny-styles',
   'Long, rangy linebacker with elite range in coverage. Used as a chess piece in Ohio State''s defense. Rare athlete who can matchup with tight ends.',
   'Instincts and tackle technique still developing. Scheme-dependent to reach ceiling.', 87.1),
  ('Emeka Egbuka', 'WR', 'Ohio State', 'Big Ten', 'Sr', 2026, 73, 205, 4.41, 8.93, 89, 88, 80, 8, 1, 'R1', 'Stefon Diggs', 'up', 'emeka-egbuka',
   'Complete receiver who excels at every level of the route tree. Elite body control and contested catch skills. Mature route runner who creates separation with precision.',
   'Speed may not test elite. Relies more on technique than pure athleticism.', 86.7),
  ('Kenyon Sadiq', 'TE', 'Oregon', 'Big Ten', 'Sr', 2026, 77, 248, 4.59, 8.11, 88, 90, 78, 9, 1, 'R1', 'Travis Kelce', 'up', 'kenyon-sadiq',
   'Dominant receiving tight end with the athleticism to threaten every level. Elite separation in the middle of the field.',
   'Blocking technique is a work in progress. Limited experience in-line.', 86.0),
  ('Ty Simpson', 'QB', 'West Virginia', 'Big 12', 'Jr', 2026, 73, 211, 4.61, 8.03, 87, 86, 76, 10, 2, 'R1', 'Jordan Love', 'dn', 'ty-simpson',
   'Athletic dual-threat with a live arm and excellent improvisation skills. Developed into a legitimate pocket passer at WVU.',
   'Conference level concerns. Decision-making inconsistency vs. zone coverage.', 84.2),
  ('Darius Alexander', 'IDL', 'Toledo', 'American', 'Sr', 2026, 76, 305, 4.92, 9.55, 86, 88, 75, 11, 1, 'R1', 'Dexter Lawrence', 'up', 'darius-alexander',
   'Explosive interior disruptor with elite athletic traits for his size. Wrecks run games and generates consistent pressure on passing downs.',
   'Competition level is a legitimate concern. Technique still developing.', 85.8),
  ('Landon Jackson', 'EDGE', 'Arkansas', 'SEC', 'Jr', 2026, 78, 265, 4.68, 8.89, 85, 87, 73, 12, 1, 'R1', 'Myles Garrett', 'up', 'landon-jackson',
   'Elite size-speed combination off the edge. Long arms that are a nightmare in the pass rush. Legitimate Myles Garrett body comp.',
   'Counter-move repertoire still developing. Can be neutralized by elite tackle technique.', 85.3),
  ('Marcus Mbow', 'IOL', 'Purdue', 'Big Ten', 'Jr', 2026, 74, 302, 5.05, 8.22, 84, 83, 77, 13, 1, 'R1', 'Quenton Nelson', '--', 'marcus-mbow',
   'Dominant guard with elite power and finishing ability. Generates movement on every snap. Rare athlete for the position.',
   'Height will be a focus at the combine. Limited reps vs. elite 1-tech defenders.', 84.9),
  ('Luther Burden III', 'WR', 'Missouri', 'SEC', 'Jr', 2026, 71, 198, 4.43, 8.67, 83, 85, 74, 14, 2, 'R1', 'Ja''Marr Chase', 'up', 'luther-burden-iii',
   'Electric after the catch with exceptional burst and acceleration. Natural hands catcher who wins at the intermediate level.',
   'Routes at the top still need refinement. Size limits outside WR ceiling.', 83.7),
  ('Jabbar Muhammad', 'CB', 'Oregon', 'Big Ten', 'Jr', 2026, 72, 185, 4.37, 9.08, 82, 84, 73, 15, 1, 'R1', 'Marshon Lattimore', '--', 'jabbar-muhammad',
   'Elite athlete with shutdown corner potential. Long, twitchy frame that creates natural advantages in man coverage.',
   'Coverage technique can be exploited on double moves. Tackling needs improvement.', 83.1)
ON CONFLICT (slug) DO NOTHING;

-- Enable Row Level Security (optional)
ALTER TABLE prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE prospect_percentiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mock_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_needs ENABLE ROW LEVEL SECURITY;
ALTER TABLE college_stats ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "Public read prospects" ON prospects FOR SELECT USING (true);
CREATE POLICY "Public read percentiles" ON prospect_percentiles FOR SELECT USING (true);
CREATE POLICY "Public read mock_drafts" ON mock_drafts FOR SELECT USING (true);
CREATE POLICY "Public read team_needs" ON team_needs FOR SELECT USING (true);
CREATE POLICY "Public read college_stats" ON college_stats FOR SELECT USING (true);

-- Allow inserts for mock drafts (users can save their drafts)
CREATE POLICY "Public insert mock_drafts" ON mock_drafts FOR INSERT WITH CHECK (true);
