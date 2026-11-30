-- Private staged business storage. No customer data is seeded.
CREATE TABLE IF NOT EXISTS workspaces (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS workspace_members (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id),
 member_id TEXT NOT NULL REFERENCES members(id),
 role TEXT NOT NULL CHECK(role IN ('owner','accounting','employee')),
 PRIMARY KEY(workspace_id,member_id)
);
CREATE TABLE IF NOT EXISTS business_records (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id),
 kind TEXT NOT NULL CHECK(kind IN ('job','ledger','customer','production','document')),
 id TEXT NOT NULL,
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 version INTEGER NOT NULL DEFAULT 1 CHECK(version>=1),
 created_by TEXT NOT NULL REFERENCES members(id),
 updated_by TEXT NOT NULL REFERENCES members(id),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(workspace_id,kind,id)
);
CREATE INDEX IF NOT EXISTS records_kind_updated ON business_records(workspace_id,kind,updated_at,id);
CREATE TABLE IF NOT EXISTS document_counters (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id),
 kind TEXT NOT NULL,
 year INTEGER NOT NULL,
 last_number INTEGER NOT NULL CHECK(last_number>=0),
 PRIMARY KEY(workspace_id,kind,year)
);
CREATE TABLE IF NOT EXISTS business_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id TEXT NOT NULL REFERENCES workspaces(id),
 member_id TEXT NOT NULL REFERENCES members(id),
 kind TEXT NOT NULL,
 record_id TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('create','update','export')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
