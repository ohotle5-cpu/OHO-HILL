ALTER TABLE document_register ADD COLUMN draft_revision INTEGER NOT NULL DEFAULT 0;
CREATE TABLE document_register_drafts (
  job_id TEXT NOT NULL REFERENCES document_register(id),
  kind TEXT NOT NULL CHECK(kind IN ('quote','invoice','receipt')),
  version INTEGER NOT NULL CHECK(version>0),
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  total_satang INTEGER NOT NULL CHECK(total_satang>=0),
  actor_id TEXT NOT NULL,
  updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (job_id,kind)
);
