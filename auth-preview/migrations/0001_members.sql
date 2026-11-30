CREATE TABLE IF NOT EXISTS members (
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('owner','accounting','employee')),
 status TEXT NOT NULL CHECK(status IN ('pending','active','revoked')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CHECK(role <> 'owner' OR status = 'active')
);
CREATE UNIQUE INDEX IF NOT EXISTS members_single_owner ON members(role) WHERE role='owner';
CREATE INDEX IF NOT EXISTS members_status_idx ON members(status);
CREATE TABLE IF NOT EXISTS member_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor_id TEXT NOT NULL REFERENCES members(id),
 target_id TEXT NOT NULL REFERENCES members(id),
 action TEXT NOT NULL CHECK(action IN ('approve','revoke')),
 role TEXT NOT NULL CHECK(role IN ('accounting','employee')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
