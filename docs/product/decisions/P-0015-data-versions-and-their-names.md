# P-0015. Three data versions and their names

- **Status:** accepted
- **Date:** 2026-12-16
- **Decided by:** CEO
- **Area:** product

## Context

The app has three version numbers of data, each with its own lasting contract:

- the version of the database on the device (the IndexedDB version, [P-0009](P-0009-song-storage.md)) — called "data version" so far;
- `fileVersion` of the Setlist file, the JSON of every export and import ([P-0010](P-0010-setlist-file.md));
- `syncVersion` of the sync file in the user's cloud ([P-0014](P-0014-sync-with-the-users-own-cloud.md)).

T-170 turns the database upgrade into a list of steps and makes the check require a new database version for every change of the stored shape ([ARCHITECTURE.md — Stored data and dbVersion](../../../ARCHITECTURE.md#stored-data-and-dbversion)). Open: how the file's version relates to the database's, whether an import of an older file goes through the database's steps, and what the versions are called. Clear names matter for debugging and support: a log line, an error or a file must say at once which version it means. The app is not shared yet, so a rename is still cheap.

## Options considered

1. **Independent versions with names that say what they version** (chosen) — `dbVersion` (the database on the device), `jsonVersion` (the JSON of the Setlist file, today `fileVersion`), `syncVersion` (what a sync file adds). A change of the database (e.g. a new store for sync) does not touch the file, and the other way round. An older file is read by the file's reader, which turns it into today's `Song` and `Setlist`; it never goes through the database steps. Where one change hits both (e.g. a renamed field), the conversion of one record is one pure function in the domain layer, used by the database step and by the reader of the older file — one source of truth.
2. **One version for the file and the database** — simple to explain, but every internal change of storage would raise the file's version, and older apps would refuse files they could read.
3. **Import through the database steps** — reuses the steps, but they work on IndexedDB stores, not on records of a file, and would tie the domain's file reader to the data layer.

Open within option 1 — files that already carry the old name `fileVersion` (the CEO's own exports and backups, and the sync file in the CEO's Google Drive, which the app would otherwise report as damaged and never overwrite):

- **a. The reader also accepts `fileVersion` as the old name of `jsonVersion` 1** — one line in the reader of the Setlist file, kept forever as part of version 1; the app writes only `jsonVersion`, and the sync file gets the new name at the next sync that writes it. Old files keep working.
- **b. A clean rename** (chosen) — no trace of the old name; old exports must be made again and the sync file in Google Drive deleted by hand before the next sync (Drive: Settings → Manage apps → Setlist → Options → Delete hidden app data).

## Decision

Option 1 with a clean rename (b), decided by the CEO on 2026-12-16 while the app is not shared yet: three independent versions named `dbVersion`, `jsonVersion` and `syncVersion`, in the files, the code (`DB_VERSION`, `JSON_VERSION`, `SYNC_VERSION`) and the docs. A file with `fileVersion` is not a Setlist file any more (the CEO deleted the sync file in Google Drive).

- `dbVersion` rises with every change of the stored shape (ARCHITECTURE.md, rule 17 of the check).
- `jsonVersion` rises with a change of the file that an older reader would read wrongly (P-0010); a new optional field does not raise it.
- `syncVersion` rises with every new field of `Song` or `Setlist`, so an older app on another device does not drop it (P-0014).
- A new field of `Song` or `Setlist` therefore raises `dbVersion` and `syncVersion`, and usually not `jsonVersion`.
- An import of an older file goes through the file's reader, never through the database steps; a conversion needed by both is one pure function in the domain layer.

## Consequences

- The Setlist file and the sync file are renamed: `fileVersion` becomes `jsonVersion` (value 1); P-0010, P-0014, import-export.md, sync.md and the test fixtures follow.
- Every place that names a version names which one: logs, errors, docs and tests.
- A field added to `Song` or `Setlist` needs a database step, a new `syncVersion`, and a decision on `jsonVersion` — the check enforces the first.
