CREATE TABLE schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL, sql_hash TEXT NOT NULL) STRICT;
CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL) STRICT;
CREATE TABLE entries(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('run','annotation')),
 run_id TEXT NOT NULL, stage TEXT, status TEXT,
 payload_hash TEXT NOT NULL, payload TEXT NOT NULL, committed_at TEXT NOT NULL
) STRICT;
CREATE INDEX entries_run ON entries(run_id,committed_at);
CREATE TABLE quarantine(id TEXT PRIMARY KEY,raw TEXT NOT NULL,reason TEXT NOT NULL,raw_hash TEXT NOT NULL,received_at TEXT NOT NULL) STRICT;
CREATE TRIGGER entries_no_update BEFORE UPDATE ON entries BEGIN SELECT RAISE(ABORT,'immutable entries'); END;
CREATE TRIGGER entries_no_delete BEFORE DELETE ON entries BEGIN SELECT RAISE(ABORT,'immutable entries'); END;
CREATE TRIGGER quarantine_no_update BEFORE UPDATE ON quarantine BEGIN SELECT RAISE(ABORT,'immutable quarantine'); END;
CREATE TRIGGER quarantine_no_delete BEFORE DELETE ON quarantine BEGIN SELECT RAISE(ABORT,'immutable quarantine'); END;
PRAGMA user_version=1;
