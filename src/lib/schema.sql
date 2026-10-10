-- SheRISE data model — implements Section 9 of the build spec exactly.
-- Engine: PostgreSQL (via the `postgres` npm package — a pure-JS client with
-- no native binary, so it runs identically on any contributor machine and
-- any serverless deploy target). Point DATABASE_URL at a local Postgres for
-- development or at a hosted Supabase/Postgres instance for staging/prod —
-- see README.md "Database setup" for exact commands. Table and field names
-- match the spec's Section 9 model 1:1.

-- Timestamp columns use TIMESTAMPTZ (not TEXT) — this is the idiomatic
-- Postgres type and lets us use NOW()/INTERVAL date math directly in
-- queries instead of SQLite's datetime() string functions.

CREATE TABLE IF NOT EXISTS users (
  id                    TEXT PRIMARY KEY,
  role                  TEXT NOT NULL CHECK (role IN ('participant','trainer','admin','sponsor')),
  first_name            TEXT NOT NULL,             -- public
  last_name             TEXT,                       -- PRIVATE — never selectable from participant/public queries
  phone                 TEXT UNIQUE,
  email                 TEXT UNIQUE,
  password_hash         TEXT NOT NULL,
  pin_hash              TEXT,                        -- panic-hide unlock PIN
  language              TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en','ha','yo','ig')),
  lga                   TEXT,
  avatar_url            TEXT,
  bio                   TEXT,
  is_verified_trainer   INTEGER NOT NULL DEFAULT 0,
  panic_hide_enabled    INTEGER NOT NULL DEFAULT 1,
  wifi_only_downloads   INTEGER NOT NULL DEFAULT 1,
  crosspost_fb_connected  INTEGER NOT NULL DEFAULT 0,
  crosspost_li_connected  INTEGER NOT NULL DEFAULT 0,
  xp_total              INTEGER NOT NULL DEFAULT 0,
  streak_count          INTEGER NOT NULL DEFAULT 0,
  last_lesson_date      TEXT,                        -- 'YYYY-MM-DD' string, compared by exact equality only
  skill_category        TEXT,                        -- chosen at onboarding (pick-path screen)
  age                   INTEGER,
  onboarding_complete   INTEGER NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sponsor_profiles (
  user_id               TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  -- Legacy manual count; eventually derive from active sponsor_sponsorships COUNT.
  women_sponsored_count INTEGER NOT NULL DEFAULT 0,
  sponsor_since_year    INTEGER
);

CREATE TABLE IF NOT EXISTS trainer_profiles (
  user_id               TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  rating                REAL NOT NULL DEFAULT 4.5,
  specialty             TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash            TEXT NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at            TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id                    TEXT PRIMARY KEY,
  destination           TEXT NOT NULL,   -- phone or email
  code                  TEXT NOT NULL,
  purpose               TEXT NOT NULL DEFAULT 'signup',
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at            TIMESTAMPTZ NOT NULL,
  consumed              INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS circles (
  id                    TEXT PRIMARY KEY,
  name                  TEXT NOT NULL,
  description           TEXT,
  lga                   TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS circle_members (
  circle_id             TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (circle_id, user_id)
);

CREATE TABLE IF NOT EXISTS posts (
  id                    TEXT PRIMARY KEY,
  author_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body                  TEXT NOT NULL,
  photo_url             TEXT,
  milestone_type        TEXT NOT NULL DEFAULT 'none' CHECK (milestone_type IN ('first_income','week_complete','new_skill','none')),
  crosspost_fb          INTEGER NOT NULL DEFAULT 0,
  crosspost_linkedin    INTEGER NOT NULL DEFAULT 0,
  crosspost_copy        TEXT,
  crosspost_fb_status   TEXT NOT NULL DEFAULT 'idle' CHECK (crosspost_fb_status IN ('idle','queued','sent','undone','failed')),
  crosspost_li_status   TEXT NOT NULL DEFAULT 'idle' CHECK (crosspost_li_status IN ('idle','queued','sent','undone','failed')),
  circle_id             TEXT REFERENCES circles(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reactions (
  id                    TEXT PRIMARY KEY,
  post_id               TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind                  TEXT NOT NULL CHECK (kind IN ('cheer','hold','celebrate')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id                    TEXT PRIMARY KEY,
  post_id               TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body                  TEXT NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pathways (
  id                    TEXT PRIMARY KEY,
  title                 TEXT NOT NULL,
  skill_category        TEXT NOT NULL,
  description           TEXT,
  order_index           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS lessons (
  id                    TEXT PRIMARY KEY,
  pathway_id            TEXT NOT NULL REFERENCES pathways(id) ON DELETE CASCADE,
  title                 TEXT NOT NULL,
  video_url_480p        TEXT,
  video_url_hd          TEXT,
  xp_value              INTEGER NOT NULL DEFAULT 10,
  order_index           INTEGER NOT NULL DEFAULT 0,
  duration_seconds      INTEGER NOT NULL DEFAULT 300,
  steps_json            TEXT NOT NULL DEFAULT '[]'  -- JSON array of step reflections
);

-- Keep existing languages and add Nigerian Pidgin without rewriting user rows.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'users'::regclass
    AND conname = 'users_language_check' AND pg_get_constraintdef(oid) LIKE '%pcm%') THEN
    ALTER TABLE users DROP CONSTRAINT IF EXISTS users_language_check;
    ALTER TABLE users ADD CONSTRAINT users_language_check CHECK (language IN ('en','ha','yo','ig','pcm'));
  END IF;
END $$;

-- Private trainer preparation library. Access uses custom server sessions,
-- never a public Storage URL or an anonymous Data API policy.
CREATE TABLE IF NOT EXISTS course_materials (
  id TEXT PRIMARY KEY,
  trainer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  pathway_id TEXT NOT NULL REFERENCES pathways(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 150),
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 52428800),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','ready')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS course_materials_trainer ON course_materials(trainer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS course_materials_pathway ON course_materials(pathway_id);
ALTER TABLE course_materials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON course_materials FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON course_materials FROM anon;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON course_materials FROM authenticated;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id             TEXT NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  status                TEXT NOT NULL DEFAULT 'locked' CHECK (status IN ('locked','current','done')),
  completed_at          TIMESTAMPTZ,
  downloaded_offline    INTEGER NOT NULL DEFAULT 0,
  accuracy              INTEGER,
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS milestones (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id               TEXT REFERENCES posts(id) ON DELETE SET NULL,
  type                  TEXT NOT NULL CHECK (type IN ('first_income','week_complete','new_skill')),
  amount                REAL,
  verifier_id           TEXT REFERENCES users(id) ON DELETE SET NULL,
  story                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS medals (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code                  TEXT NOT NULL,
  label                 TEXT NOT NULL,
  earned_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, code)
);

CREATE TABLE IF NOT EXISTS trainer_notes (
  id                    TEXT PRIMARY KEY,
  trainer_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body                  TEXT NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS dm_messages (
  id                    TEXT PRIMARY KEY,
  trainer_id            TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body                  TEXT NOT NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind                  TEXT NOT NULL CHECK (kind IN ('reaction','comment','milestone_verified','broadcast','trainer_message','circle')),
  actor_id              TEXT REFERENCES users(id) ON DELETE SET NULL,
  post_id               TEXT REFERENCES posts(id) ON DELETE CASCADE,
  body                  TEXT NOT NULL,
  read_at               TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS href TEXT;
-- Retain existing kinds while adding learning activity notifications.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'notifications'::regclass
    AND conname = 'notifications_kind_check' AND pg_get_constraintdef(oid) LIKE '%assignment%') THEN
    ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_kind_check;
    ALTER TABLE notifications ADD CONSTRAINT notifications_kind_check CHECK
      (kind IN ('reaction','comment','milestone_verified','broadcast','trainer_message','circle','assignment','course'));
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS notifications_unread ON notifications(user_id) WHERE read_at IS NULL;

CREATE TABLE IF NOT EXISTS learning_assignments (
  id TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 150),
  instructions TEXT NOT NULL CHECK (char_length(instructions) BETWEEN 1 AND 5000),
  due_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS learning_assignments_participant ON learning_assignments(participant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS learning_assignments_author ON learning_assignments(assigned_by);
ALTER TABLE learning_assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON learning_assignments FROM PUBLIC;
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON learning_assignments FROM anon;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON learning_assignments FROM authenticated;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS referrals (
  id                    TEXT PRIMARY KEY,
  participant_id        TEXT REFERENCES users(id) ON DELETE SET NULL,
  source                TEXT NOT NULL,
  lga                   TEXT NOT NULL,
  stage                 TEXT NOT NULL DEFAULT 'referred' CHECK (stage IN ('referred','screened','eligible','enrolled')),
  drop_off_reason       TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS survey_responses (
  id                    TEXT PRIMARY KEY,
  survey_wave           TEXT NOT NULL DEFAULT 'baseline' CHECK (survey_wave IN ('baseline','midline','endline')),
  lga                   TEXT NOT NULL,
  community             TEXT,
  respondent_gender     TEXT CHECK (respondent_gender IN ('female','male','other')),
  enumerator_id         TEXT,
  gps_lat               REAL,
  gps_lng               REAL,
  duration_seconds      INTEGER,
  is_duplicate          INTEGER NOT NULL DEFAULT 0,
  answers               JSONB NOT NULL DEFAULT '{}'::jsonb,
  collected_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS export_audit_log (
  id                    TEXT PRIMARY KEY,
  admin_id              TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  what                  TEXT NOT NULL,
  purpose               TEXT NOT NULL,
  exported_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS broadcasts (
  id                    TEXT PRIMARY KEY,
  sender_id             TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  audience_filter       TEXT NOT NULL,
  title                 TEXT NOT NULL,
  body                  TEXT NOT NULL,
  sent_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reach_count           INTEGER NOT NULL DEFAULT 0,
  open_count            INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS content_lessons_meta (
  lesson_id             TEXT PRIMARY KEY REFERENCES lessons(id) ON DELETE CASCADE,
  views                 INTEGER NOT NULL DEFAULT 0,
  completion_rate       REAL NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_circle ON posts(circle_id);
CREATE INDEX IF NOT EXISTS idx_reactions_post ON reactions(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON lesson_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_referrals_lga ON referrals(lga);
CREATE INDEX IF NOT EXISTS idx_survey_lga_wave ON survey_responses(lga, survey_wave);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
-- Additive and repeatable. Custom app sessions authorize server-side access.
-- Preserve historical rows even when an account is removed.
CREATE TABLE IF NOT EXISTS trainer_assignments (
  id TEXT PRIMARY KEY,
  trainer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  participant_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  unassigned_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS trainer_assignments_active_pair ON trainer_assignments(trainer_id, participant_id) WHERE unassigned_at IS NULL;
CREATE INDEX IF NOT EXISTS trainer_assignments_trainer ON trainer_assignments(trainer_id);
CREATE INDEX IF NOT EXISTS trainer_assignments_participant ON trainer_assignments(participant_id);
CREATE INDEX IF NOT EXISTS trainer_assignments_admin ON trainer_assignments(assigned_by);
CREATE TABLE IF NOT EXISTS sponsor_sponsorships (
  id TEXT PRIMARY KEY,
  sponsor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  participant_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  sponsored_since TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS sponsor_sponsorships_active_pair ON sponsor_sponsorships(sponsor_id, participant_id) WHERE ended_at IS NULL;
CREATE INDEX IF NOT EXISTS sponsor_sponsorships_sponsor ON sponsor_sponsorships(sponsor_id);
CREATE INDEX IF NOT EXISTS sponsor_sponsorships_participant ON sponsor_sponsorships(participant_id);
ALTER TABLE trainer_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsor_sponsorships ENABLE ROW LEVEL SECURITY;
-- No Data API policies: this app uses its own server-side session system.
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON trainer_assignments, sponsor_sponsorships FROM anon;
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON trainer_assignments, sponsor_sponsorships FROM authenticated;
  END IF;
END $$;

-- Client review: additive programme workflows. Existing records remain valid.
ALTER TABLE users ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS business TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS next_of_kin_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS next_of_kin_phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS next_of_kin_relationship TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS graduation_status TEXT NOT NULL DEFAULT 'learning' CHECK (graduation_status IN ('learning','nominated','graduated'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS graduated_at TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS users_role_state_lga ON users(role,state,lga);
CREATE TABLE IF NOT EXISTS sponsorship_requests (
 id TEXT PRIMARY KEY, sponsor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 participant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 support_type TEXT NOT NULL, amount NUMERIC(14,2), currency TEXT NOT NULL DEFAULT 'NGN',
 frequency TEXT NOT NULL, duration_months INTEGER NOT NULL CHECK(duration_months BETWEEN 1 AND 120),
 details TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'nominated' CHECK(status IN ('nominated','invited','accepted','declined','rejected','withdrawn')),
 reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL, review_note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 CHECK(amount IS NULL OR amount > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS sponsorship_requests_open_pair ON sponsorship_requests(sponsor_id,participant_id) WHERE status IN ('nominated','invited','accepted');
CREATE INDEX IF NOT EXISTS sponsorship_requests_participant ON sponsorship_requests(participant_id,status);
CREATE INDEX IF NOT EXISTS sponsorship_requests_status ON sponsorship_requests(status,created_at);
CREATE TABLE IF NOT EXISTS graduation_nominations (
 id TEXT PRIMARY KEY, participant_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 nominated_by TEXT REFERENCES users(id) ON DELETE SET NULL, reason TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL, review_note TEXT,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), reviewed_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS graduation_pending ON graduation_nominations(participant_id) WHERE status='pending';
ALTER TABLE learning_assignments ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'exercise' CHECK(kind IN ('exercise','test'));
ALTER TABLE learning_assignments ADD COLUMN IF NOT EXISTS submission TEXT;
ALTER TABLE learning_assignments ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;
ALTER TABLE learning_assignments ADD COLUMN IF NOT EXISTS score INTEGER CHECK(score BETWEEN 0 AND 100);
ALTER TABLE learning_assignments ADD COLUMN IF NOT EXISTS feedback TEXT;
ALTER TABLE learning_assignments ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE course_materials ADD COLUMN IF NOT EXISTS published BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS participant_id TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE survey_responses ADD COLUMN IF NOT EXISTS respondent_type TEXT NOT NULL DEFAULT 'community' CHECK(respondent_type IN ('community','participant'));
CREATE UNIQUE INDEX IF NOT EXISTS survey_participant_wave ON survey_responses(participant_id,survey_wave) WHERE participant_id IS NOT NULL;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS state TEXT;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS interest TEXT;
ALTER TABLE referrals ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS referrals_pending_phone ON referrals(phone) WHERE phone IS NOT NULL AND stage <> 'enrolled';
ALTER TABLE sponsorship_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE graduation_nominations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sponsorship_requests, graduation_nominations FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON sponsorship_requests,graduation_nominations FROM anon; END IF;
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON sponsorship_requests,graduation_nominations FROM authenticated; END IF;
END $$;

-- Backfill only LGAs that uniquely identify a state; ambiguous names stay unset.
UPDATE users u SET state=locations.state FROM (VALUES
('Aba North','Abia'),
('Aba South','Abia'),
('Arochukwu','Abia'),
('Bende','Abia'),
('Ikwuano','Abia'),
('Isiala Ngwa North','Abia'),
('Isiala Ngwa South','Abia'),
('Isuikwuato','Abia'),
('Obi Ngwa','Abia'),
('Ohafia','Abia'),
('Osisioma','Abia'),
('Ugwunagbo','Abia'),
('Ukwa East','Abia'),
('Ukwa West','Abia'),
('Umuahia North','Abia'),
('Umuahia South','Abia'),
('Umu Nneochi','Abia'),
('Demsa','Adamawa'),
('Fufure','Adamawa'),
('Ganye','Adamawa'),
('Gayuk','Adamawa'),
('Gombi','Adamawa'),
('Grie','Adamawa'),
('Hong','Adamawa'),
('Jada','Adamawa'),
('Larmurde','Adamawa'),
('Madagali','Adamawa'),
('Maiha','Adamawa'),
('Mayo Belwa','Adamawa'),
('Michika','Adamawa'),
('Mubi North','Adamawa'),
('Mubi South','Adamawa'),
('Numan','Adamawa'),
('Shelleng','Adamawa'),
('Song','Adamawa'),
('Toungo','Adamawa'),
('Yola North','Adamawa'),
('Yola South','Adamawa'),
('Abak','Akwa Ibom'),
('Eastern Obolo','Akwa Ibom'),
('Eket','Akwa Ibom'),
('Esit Eket','Akwa Ibom'),
('Essien Udim','Akwa Ibom'),
('Etim Ekpo','Akwa Ibom'),
('Etinan','Akwa Ibom'),
('Ibeno','Akwa Ibom'),
('Ibesikpo Asutan','Akwa Ibom'),
('Ibiono Ibom','Akwa Ibom'),
('Ika','Akwa Ibom'),
('Ikono','Akwa Ibom'),
('Ikot Abasi','Akwa Ibom'),
('Ikot Ekpene','Akwa Ibom'),
('Ini','Akwa Ibom'),
('Itu','Akwa Ibom'),
('Mbo','Akwa Ibom'),
('Mkpat Enin','Akwa Ibom'),
('Nsit Atai','Akwa Ibom'),
('Nsit Ibom','Akwa Ibom'),
('Nsit Ubium','Akwa Ibom'),
('Obot Akara','Akwa Ibom'),
('Okobo','Akwa Ibom'),
('Onna','Akwa Ibom'),
('Oron','Akwa Ibom'),
('Oruk Anam','Akwa Ibom'),
('Udung Uko','Akwa Ibom'),
('Ukanafun','Akwa Ibom'),
('Uruan','Akwa Ibom'),
('Urue-Offong/Oruko','Akwa Ibom'),
('Uyo','Akwa Ibom'),
('Aguata','Anambra'),
('Anambra East','Anambra'),
('Anambra West','Anambra'),
('Anaocha','Anambra'),
('Awka North','Anambra'),
('Awka South','Anambra'),
('Ayamelum','Anambra'),
('Dunukofia','Anambra'),
('Ekwusigo','Anambra'),
('Idemili North','Anambra'),
('Idemili South','Anambra'),
('Ihiala','Anambra'),
('Njikoka','Anambra'),
('Nnewi North','Anambra'),
('Nnewi South','Anambra'),
('Ogbaru','Anambra'),
('Onitsha North','Anambra'),
('Onitsha South','Anambra'),
('Orumba North','Anambra'),
('Orumba South','Anambra'),
('Oyi','Anambra'),
('Alkaleri','Bauchi'),
('Bauchi','Bauchi'),
('Bogoro','Bauchi'),
('Damban','Bauchi'),
('Darazo','Bauchi'),
('Dass','Bauchi'),
('Gamawa','Bauchi'),
('Ganjuwa','Bauchi'),
('Giade','Bauchi'),
('Itas/Gadau','Bauchi'),
('Jama''are','Bauchi'),
('Katagum','Bauchi'),
('Kirfi','Bauchi'),
('Misau','Bauchi'),
('Ningi','Bauchi'),
('Shira','Bauchi'),
('Tafawa Balewa','Bauchi'),
('Toro','Bauchi'),
('Warji','Bauchi'),
('Zaki','Bauchi'),
('Brass','Bayelsa'),
('Ekeremor','Bayelsa'),
('Kolokuma/Opokuma','Bayelsa'),
('Nembe','Bayelsa'),
('Ogbia','Bayelsa'),
('Sagbama','Bayelsa'),
('Southern Ijaw','Bayelsa'),
('Yenagoa','Bayelsa'),
('Ado','Benue'),
('Agatu','Benue'),
('Apa','Benue'),
('Buruku','Benue'),
('Gboko','Benue'),
('Guma','Benue'),
('Gwer East','Benue'),
('Gwer West','Benue'),
('Katsina-Ala','Benue'),
('Konshisha','Benue'),
('Kwande','Benue'),
('Logo','Benue'),
('Makurdi','Benue'),
('Ogbadibo','Benue'),
('Ohimini','Benue'),
('Oju','Benue'),
('Okpokwu','Benue'),
('Oturkpo','Benue'),
('Tarka','Benue'),
('Ukum','Benue'),
('Ushongo','Benue'),
('Vandeikya','Benue'),
('Abadam','Borno'),
('Askira/Uba','Borno'),
('Bama','Borno'),
('Bayo','Borno'),
('Biu','Borno'),
('Chibok','Borno'),
('Damboa','Borno'),
('Dikwa','Borno'),
('Gubio','Borno'),
('Guzamala','Borno'),
('Gwoza','Borno'),
('Hawul','Borno'),
('Jere','Borno'),
('Kaga','Borno'),
('Kala/Balge','Borno'),
('Konduga','Borno'),
('Kukawa','Borno'),
('Kwaya Kusar','Borno'),
('Mafa','Borno'),
('Magumeri','Borno'),
('Maiduguri','Borno'),
('Marte','Borno'),
('Mobbar','Borno'),
('Monguno','Borno'),
('Ngala','Borno'),
('Nganzai','Borno'),
('Shani','Borno'),
('Abi','Cross River'),
('Akamkpa','Cross River'),
('Akpabuyo','Cross River'),
('Bakassi','Cross River'),
('Bekwarra','Cross River'),
('Biase','Cross River'),
('Boki','Cross River'),
('Calabar Municipal','Cross River'),
('Calabar South','Cross River'),
('Etung','Cross River'),
('Ikom','Cross River'),
('Obanliku','Cross River'),
('Obubra','Cross River'),
('Obudu','Cross River'),
('Odukpani','Cross River'),
('Ogoja','Cross River'),
('Yakurr','Cross River'),
('Yala','Cross River'),
('Aniocha North','Delta'),
('Aniocha South','Delta'),
('Bomadi','Delta'),
('Burutu','Delta'),
('Ethiope East','Delta'),
('Ethiope West','Delta'),
('Ika North East','Delta'),
('Ika South','Delta'),
('Isoko North','Delta'),
('Isoko South','Delta'),
('Ndokwa East','Delta'),
('Ndokwa West','Delta'),
('Okpe','Delta'),
('Oshimili North','Delta'),
('Oshimili South','Delta'),
('Patani','Delta'),
('Sapele','Delta'),
('Udu','Delta'),
('Ughelli North','Delta'),
('Ughelli South','Delta'),
('Ukwuani','Delta'),
('Uvwie','Delta'),
('Warri North','Delta'),
('Warri South','Delta'),
('Warri South West','Delta'),
('Abakaliki','Ebonyi'),
('Afikpo North','Ebonyi'),
('Afikpo South','Ebonyi'),
('Ebonyi','Ebonyi'),
('Ezza North','Ebonyi'),
('Ezza South','Ebonyi'),
('Ikwo','Ebonyi'),
('Ishielu','Ebonyi'),
('Ivo','Ebonyi'),
('Izzi','Ebonyi'),
('Ohaozara','Ebonyi'),
('Ohaukwu','Ebonyi'),
('Onicha','Ebonyi'),
('Akoko-Edo','Edo'),
('Egor','Edo'),
('Esan Central','Edo'),
('Esan North-East','Edo'),
('Esan South-East','Edo'),
('Esan West','Edo'),
('Etsako Central','Edo'),
('Etsako East','Edo'),
('Etsako West','Edo'),
('Igueben','Edo'),
('Ikpoba Okha','Edo'),
('Orhionmwon','Edo'),
('Oredo','Edo'),
('Ovia North-East','Edo'),
('Ovia South-West','Edo'),
('Owan East','Edo'),
('Owan West','Edo'),
('Uhunmwonde','Edo'),
('Ado Ekiti','Ekiti'),
('Efon','Ekiti'),
('Ekiti East','Ekiti'),
('Ekiti South-West','Ekiti'),
('Ekiti West','Ekiti'),
('Emure','Ekiti'),
('Gbonyin','Ekiti'),
('Ido Osi','Ekiti'),
('Ijero','Ekiti'),
('Ikere','Ekiti'),
('Ikole','Ekiti'),
('Ilejemeje','Ekiti'),
('Irepodun/Ifelodun','Ekiti'),
('Ise/Orun','Ekiti'),
('Moba','Ekiti'),
('Oye','Ekiti'),
('Aninri','Enugu'),
('Awgu','Enugu'),
('Enugu East','Enugu'),
('Enugu North','Enugu'),
('Enugu South','Enugu'),
('Ezeagu','Enugu'),
('Igbo Etiti','Enugu'),
('Igbo Eze North','Enugu'),
('Igbo Eze South','Enugu'),
('Isi Uzo','Enugu'),
('Nkanu East','Enugu'),
('Nkanu West','Enugu'),
('Nsukka','Enugu'),
('Oji River','Enugu'),
('Udenu','Enugu'),
('Udi','Enugu'),
('Uzo Uwani','Enugu'),
('Akko','Gombe'),
('Balanga','Gombe'),
('Billiri','Gombe'),
('Dukku','Gombe'),
('Funakaye','Gombe'),
('Gombe','Gombe'),
('Kaltungo','Gombe'),
('Kwami','Gombe'),
('Nafada','Gombe'),
('Shongom','Gombe'),
('Yamaltu/Deba','Gombe'),
('Aboh Mbaise','Imo'),
('Ahiazu Mbaise','Imo'),
('Ehime Mbano','Imo'),
('Ezinihitte','Imo'),
('Ideato North','Imo'),
('Ideato South','Imo'),
('Ihitte/Uboma','Imo'),
('Ikeduru','Imo'),
('Isiala Mbano','Imo'),
('Isu','Imo'),
('Mbaitoli','Imo'),
('Ngor Okpala','Imo'),
('Njaba','Imo'),
('Nkwerre','Imo'),
('Nwangele','Imo'),
('Obowo','Imo'),
('Oguta','Imo'),
('Ohaji/Egbema','Imo'),
('Okigwe','Imo'),
('Onuimo','Imo'),
('Orlu','Imo'),
('Orsu','Imo'),
('Oru East','Imo'),
('Oru West','Imo'),
('Owerri Municipal','Imo'),
('Owerri North','Imo'),
('Owerri West','Imo'),
('Auyo','Jigawa'),
('Babura','Jigawa'),
('Biriniwa','Jigawa'),
('Birnin Kudu','Jigawa'),
('Buji','Jigawa'),
('Dutse','Jigawa'),
('Gagarawa','Jigawa'),
('Garki','Jigawa'),
('Gumel','Jigawa'),
('Guri','Jigawa'),
('Gwaram','Jigawa'),
('Gwiwa','Jigawa'),
('Hadejia','Jigawa'),
('Jahun','Jigawa'),
('Kafin Hausa','Jigawa'),
('Kaugama','Jigawa'),
('Kazaure','Jigawa'),
('Kiri Kasama','Jigawa'),
('Kiyawa','Jigawa'),
('Maigatari','Jigawa'),
('Malam Madori','Jigawa'),
('Miga','Jigawa'),
('Ringim','Jigawa'),
('Roni','Jigawa'),
('Sule Tankarkar','Jigawa'),
('Taura','Jigawa'),
('Yankwashi','Jigawa'),
('Birnin Gwari','Kaduna'),
('Chikun','Kaduna'),
('Giwa','Kaduna'),
('Igabi','Kaduna'),
('Ikara','Kaduna'),
('Jaba','Kaduna'),
('Jema''a','Kaduna'),
('Kachia','Kaduna'),
('Kaduna North','Kaduna'),
('Kaduna South','Kaduna'),
('Kagarko','Kaduna'),
('Kajuru','Kaduna'),
('Kaura','Kaduna'),
('Kauru','Kaduna'),
('Kubau','Kaduna'),
('Kudan','Kaduna'),
('Lere','Kaduna'),
('Makarfi','Kaduna'),
('Sabon Gari','Kaduna'),
('Sanga','Kaduna'),
('Soba','Kaduna'),
('Zangon Kataf','Kaduna'),
('Zaria','Kaduna'),
('Ajingi','Kano'),
('Albasu','Kano'),
('Bagwai','Kano'),
('Bebeji','Kano'),
('Bichi','Kano'),
('Bunkure','Kano'),
('Dala','Kano'),
('Dambatta','Kano'),
('Dawakin Kudu','Kano'),
('Dawakin Tofa','Kano'),
('Doguwa','Kano'),
('Fagge','Kano'),
('Gabasawa','Kano'),
('Garko','Kano'),
('Garun Mallam','Kano'),
('Gaya','Kano'),
('Gezawa','Kano'),
('Gwale','Kano'),
('Gwarzo','Kano'),
('Kabo','Kano'),
('Kano Municipal','Kano'),
('Karaye','Kano'),
('Kibiya','Kano'),
('Kiru','Kano'),
('Kumbotso','Kano'),
('Kunchi','Kano'),
('Kura','Kano'),
('Madobi','Kano'),
('Makoda','Kano'),
('Minjibir','Kano'),
('Rano','Kano'),
('Rimin Gado','Kano'),
('Rogo','Kano'),
('Shanono','Kano'),
('Sumaila','Kano'),
('Takai','Kano'),
('Tarauni','Kano'),
('Tofa','Kano'),
('Tsanyawa','Kano'),
('Tudun Wada','Kano'),
('Ungogo','Kano'),
('Warawa','Kano'),
('Wudil','Kano'),
('Bakori','Katsina'),
('Batagarawa','Katsina'),
('Batsari','Katsina'),
('Baure','Katsina'),
('Bindawa','Katsina'),
('Charanchi','Katsina'),
('Dandume','Katsina'),
('Danja','Katsina'),
('Dan Musa','Katsina'),
('Daura','Katsina'),
('Dutsi','Katsina'),
('Dutsin Ma','Katsina'),
('Faskari','Katsina'),
('Funtua','Katsina'),
('Ingawa','Katsina'),
('Jibia','Katsina'),
('Kafur','Katsina'),
('Kaita','Katsina'),
('Kankara','Katsina'),
('Kankia','Katsina'),
('Katsina','Katsina'),
('Kurfi','Katsina'),
('Kusada','Katsina'),
('Mai''Adua','Katsina'),
('Malumfashi','Katsina'),
('Mani','Katsina'),
('Mashi','Katsina'),
('Matazu','Katsina'),
('Musawa','Katsina'),
('Rimi','Katsina'),
('Sabuwa','Katsina'),
('Safana','Katsina'),
('Sandamu','Katsina'),
('Zango','Katsina'),
('Aleiro','Kebbi'),
('Arewa Dandi','Kebbi'),
('Argungu','Kebbi'),
('Augie','Kebbi'),
('Bagudo','Kebbi'),
('Birnin Kebbi','Kebbi'),
('Bunza','Kebbi'),
('Dandi','Kebbi'),
('Fakai','Kebbi'),
('Gwandu','Kebbi'),
('Jega','Kebbi'),
('Kalgo','Kebbi'),
('Koko/Besse','Kebbi'),
('Maiyama','Kebbi'),
('Ngaski','Kebbi'),
('Sakaba','Kebbi'),
('Shanga','Kebbi'),
('Suru','Kebbi'),
('Wasagu/Danko','Kebbi'),
('Yauri','Kebbi'),
('Zuru','Kebbi'),
('Adavi','Kogi'),
('Ajaokuta','Kogi'),
('Ankpa','Kogi'),
('Dekina','Kogi'),
('Ibaji','Kogi'),
('Idah','Kogi'),
('Igalamela Odolu','Kogi'),
('Ijumu','Kogi'),
('Kabba/Bunu','Kogi'),
('Kogi','Kogi'),
('Lokoja','Kogi'),
('Mopa Muro','Kogi'),
('Ofu','Kogi'),
('Ogori/Magongo','Kogi'),
('Okehi','Kogi'),
('Okene','Kogi'),
('Olamaboro','Kogi'),
('Omala','Kogi'),
('Yagba East','Kogi'),
('Yagba West','Kogi'),
('Asa','Kwara'),
('Baruten','Kwara'),
('Edu','Kwara'),
('Ekiti','Kwara'),
('Ilorin East','Kwara'),
('Ilorin South','Kwara'),
('Ilorin West','Kwara'),
('Isin','Kwara'),
('Kaiama','Kwara'),
('Moro','Kwara'),
('Offa','Kwara'),
('Oke Ero','Kwara'),
('Oyun','Kwara'),
('Pategi','Kwara'),
('Agege','Lagos'),
('Ajeromi-Ifelodun','Lagos'),
('Alimosho','Lagos'),
('Amuwo-Odofin','Lagos'),
('Apapa','Lagos'),
('Badagry','Lagos'),
('Epe','Lagos'),
('Eti Osa','Lagos'),
('Ibeju-Lekki','Lagos'),
('Ifako-Ijaiye','Lagos'),
('Ikeja','Lagos'),
('Ikorodu','Lagos'),
('Kosofe','Lagos'),
('Lagos Island','Lagos'),
('Lagos Mainland','Lagos'),
('Mushin','Lagos'),
('Ojo','Lagos'),
('Oshodi-Isolo','Lagos'),
('Somolu','Lagos'),
('Akwanga','Nasarawa'),
('Awe','Nasarawa'),
('Doma','Nasarawa'),
('Karu','Nasarawa'),
('Keana','Nasarawa'),
('Keffi','Nasarawa'),
('Kokona','Nasarawa'),
('Lafia','Nasarawa'),
('Nasarawa Egon','Nasarawa'),
('Toto','Nasarawa'),
('Wamba','Nasarawa'),
('Agaie','Niger'),
('Agwara','Niger'),
('Bida','Niger'),
('Borgu','Niger'),
('Bosso','Niger'),
('Chanchaga','Niger'),
('Edati','Niger'),
('Gbako','Niger'),
('Gurara','Niger'),
('Katcha','Niger'),
('Kontagora','Niger'),
('Lapai','Niger'),
('Lavun','Niger'),
('Magama','Niger'),
('Mariga','Niger'),
('Mashegu','Niger'),
('Mokwa','Niger'),
('Munya','Niger'),
('Paikoro','Niger'),
('Rafi','Niger'),
('Rijau','Niger'),
('Shiroro','Niger'),
('Suleja','Niger'),
('Tafa','Niger'),
('Wushishi','Niger'),
('Abeokuta North','Ogun'),
('Abeokuta South','Ogun'),
('Ado-Odo/Ota','Ogun'),
('Ewekoro','Ogun'),
('Ifo','Ogun'),
('Ijebu East','Ogun'),
('Ijebu North','Ogun'),
('Ijebu North East','Ogun'),
('Ijebu Ode','Ogun'),
('Ikenne','Ogun'),
('Imeko Afon','Ogun'),
('Ipokia','Ogun'),
('Obafemi Owode','Ogun'),
('Odeda','Ogun'),
('Odogbolu','Ogun'),
('Ogun Waterside','Ogun'),
('Remo North','Ogun'),
('Sagamu','Ogun'),
('Yewa North','Ogun'),
('Yewa South','Ogun'),
('Akoko North-East','Ondo'),
('Akoko North-West','Ondo'),
('Akoko South-East','Ondo'),
('Akoko South-West','Ondo'),
('Akure North','Ondo'),
('Akure South','Ondo'),
('Ese Odo','Ondo'),
('Idanre','Ondo'),
('Ifedore','Ondo'),
('Ilaje','Ondo'),
('Ile Oluji/Okeigbo','Ondo'),
('Irele','Ondo'),
('Odigbo','Ondo'),
('Okitipupa','Ondo'),
('Ondo East','Ondo'),
('Ondo West','Ondo'),
('Ose','Ondo'),
('Owo','Ondo'),
('Aiyedaade','Osun'),
('Aiyedire','Osun'),
('Atakunmosa East','Osun'),
('Atakunmosa West','Osun'),
('Boluwaduro','Osun'),
('Boripe','Osun'),
('Ede North','Osun'),
('Ede South','Osun'),
('Egbedore','Osun'),
('Ejigbo','Osun'),
('Ife Central','Osun'),
('Ife East','Osun'),
('Ife North','Osun'),
('Ife South','Osun'),
('Ifedayo','Osun'),
('Ila','Osun'),
('Ilesa East','Osun'),
('Ilesa West','Osun'),
('Irewole','Osun'),
('Isokan','Osun'),
('Iwo','Osun'),
('Obokun','Osun'),
('Odo Otin','Osun'),
('Ola Oluwa','Osun'),
('Olorunda','Osun'),
('Oriade','Osun'),
('Orolu','Osun'),
('Osogbo','Osun'),
('Afijio','Oyo'),
('Akinyele','Oyo'),
('Atiba','Oyo'),
('Atisbo','Oyo'),
('Egbeda','Oyo'),
('Ibadan North','Oyo'),
('Ibadan North-East','Oyo'),
('Ibadan North-West','Oyo'),
('Ibadan South-East','Oyo'),
('Ibadan South-West','Oyo'),
('Ibarapa Central','Oyo'),
('Ibarapa East','Oyo'),
('Ibarapa North','Oyo'),
('Ido','Oyo'),
('Irepo','Oyo'),
('Iseyin','Oyo'),
('Itesiwaju','Oyo'),
('Iwajowa','Oyo'),
('Kajola','Oyo'),
('Lagelu','Oyo'),
('Ogbomosho North','Oyo'),
('Ogbomosho South','Oyo'),
('Ogo Oluwa','Oyo'),
('Olorunsogo','Oyo'),
('Oluyole','Oyo'),
('Ona Ara','Oyo'),
('Orelope','Oyo'),
('Ori Ire','Oyo'),
('Oyo East','Oyo'),
('Oyo West','Oyo'),
('Saki East','Oyo'),
('Saki West','Oyo'),
('Barkin Ladi','Plateau'),
('Bokkos','Plateau'),
('Jos East','Plateau'),
('Jos North','Plateau'),
('Jos South','Plateau'),
('Kanam','Plateau'),
('Kanke','Plateau'),
('Langtang North','Plateau'),
('Langtang South','Plateau'),
('Mangu','Plateau'),
('Mikang','Plateau'),
('Pankshin','Plateau'),
('Qua''an Pan','Plateau'),
('Riyom','Plateau'),
('Shendam','Plateau'),
('Wase','Plateau'),
('Abua/Odual','Rivers'),
('Ahoada East','Rivers'),
('Ahoada West','Rivers'),
('Akuku-Toru','Rivers'),
('Andoni','Rivers'),
('Asari-Toru','Rivers'),
('Bonny','Rivers'),
('Degema','Rivers'),
('Eleme','Rivers'),
('Emuoha','Rivers'),
('Etche','Rivers'),
('Gokana','Rivers'),
('Ikwerre','Rivers'),
('Khana','Rivers'),
('Obio/Akpor','Rivers'),
('Ogba/Egbema/Ndoni','Rivers'),
('Ogu/Bolo','Rivers'),
('Okrika','Rivers'),
('Omuma','Rivers'),
('Opobo/Nkoro','Rivers'),
('Oyigbo','Rivers'),
('Port Harcourt','Rivers'),
('Tai','Rivers'),
('Binji','Sokoto'),
('Bodinga','Sokoto'),
('Dange Shuni','Sokoto'),
('Gada','Sokoto'),
('Goronyo','Sokoto'),
('Gudu','Sokoto'),
('Gwadabawa','Sokoto'),
('Illela','Sokoto'),
('Isa','Sokoto'),
('Kebbe','Sokoto'),
('Kware','Sokoto'),
('Rabah','Sokoto'),
('Sabon Birni','Sokoto'),
('Shagari','Sokoto'),
('Silame','Sokoto'),
('Sokoto North','Sokoto'),
('Sokoto South','Sokoto'),
('Tambuwal','Sokoto'),
('Tangaza','Sokoto'),
('Tureta','Sokoto'),
('Wamako','Sokoto'),
('Wurno','Sokoto'),
('Yabo','Sokoto'),
('Ardo Kola','Taraba'),
('Bali','Taraba'),
('Donga','Taraba'),
('Gashaka','Taraba'),
('Gassol','Taraba'),
('Ibi','Taraba'),
('Jalingo','Taraba'),
('Karim Lamido','Taraba'),
('Kurmi','Taraba'),
('Lau','Taraba'),
('Sardauna','Taraba'),
('Takum','Taraba'),
('Ussa','Taraba'),
('Wukari','Taraba'),
('Yorro','Taraba'),
('Zing','Taraba'),
('Bade','Yobe'),
('Bursari','Yobe'),
('Damaturu','Yobe'),
('Fika','Yobe'),
('Fune','Yobe'),
('Geidam','Yobe'),
('Gujba','Yobe'),
('Gulani','Yobe'),
('Jakusko','Yobe'),
('Karasuwa','Yobe'),
('Machina','Yobe'),
('Nangere','Yobe'),
('Nguru','Yobe'),
('Potiskum','Yobe'),
('Tarmuwa','Yobe'),
('Yunusari','Yobe'),
('Yusufari','Yobe'),
('Anka','Zamfara'),
('Bakura','Zamfara'),
('Birnin Magaji/Kiyaw','Zamfara'),
('Bukkuyum','Zamfara'),
('Bungudu','Zamfara'),
('Gummi','Zamfara'),
('Gusau','Zamfara'),
('Kaura Namoda','Zamfara'),
('Maradun','Zamfara'),
('Maru','Zamfara'),
('Shinkafi','Zamfara'),
('Talata Mafara','Zamfara'),
('Tsafe','Zamfara'),
('Zurmi','Zamfara'),
('Abaji','Federal Capital Territory'),
('Abuja Municipal Area Council','Federal Capital Territory'),
('Bwari','Federal Capital Territory'),
('Gwagwalada','Federal Capital Territory'),
('Kuje','Federal Capital Territory'),
('Kwali','Federal Capital Territory')
) AS locations(lga,state) WHERE u.state IS NULL AND u.lga=locations.lga;

-- These records use server-side application sessions, not anonymous Data API access.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_responses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON users, referrals, survey_responses FROM PUBLIC;
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON users,referrals,survey_responses FROM anon; END IF;
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON users,referrals,survey_responses FROM authenticated; END IF;
END $$;
