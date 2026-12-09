CREATE TABLE IF NOT EXISTS tat_registrations (
 request_id TEXT PRIMARY KEY,
 first_name TEXT NOT NULL,
 last_name TEXT NOT NULL,
 phone TEXT NOT NULL,
 email TEXT NOT NULL,
 organization TEXT NOT NULL DEFAULT '',
 address TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL
);
