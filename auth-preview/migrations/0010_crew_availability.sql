-- Crew invitations and availability. No production records are seeded.
CREATE TABLE IF NOT EXISTS crew_jobs (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  name TEXT NOT NULL,
  days TEXT NOT NULL CHECK (json_valid(days)),
  expires_at INTEGER NOT NULL,
  closed INTEGER NOT NULL DEFAULT 0 CHECK(closed IN (0,1)),
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS crew_responses (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES crew_jobs(id),
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  available_on TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','declined')),
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER,
  UNIQUE(job_id,email)
);
CREATE INDEX IF NOT EXISTS crew_jobs_owner_created ON crew_jobs(owner_id,created_at);
CREATE INDEX IF NOT EXISTS crew_replies_job_status ON crew_responses(job_id,status);
