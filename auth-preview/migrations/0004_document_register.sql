CREATE TABLE IF NOT EXISTS document_register (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  job TEXT NOT NULL,
  customer TEXT NOT NULL,
  reference TEXT NOT NULL,
  draft TEXT NOT NULL CHECK(json_valid(draft)),
  satang INTEGER NOT NULL CHECK(satang > 0),
  step INTEGER NOT NULL DEFAULT 0 CHECK(step BETWEEN 0 AND 6),
  history TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(history)),
  updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS document_register_owner_updated ON document_register(owner_id, updated DESC, id DESC);
