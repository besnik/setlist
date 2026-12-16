# P-0010. The Setlist file

- **Status:** accepted
- **Date:** 2026-11-30
- **Decided by:** CEO (in chat, 2026-11-30)
- **Area:** product

## Context

M008 moves songs and setlists in and out of the app as files: a backup of everything, chosen songs, one song, a setlist ([import-export.md](../specs/import-export.md)). A file written today must still be readable by every later version of the app — a backup may sit untouched for years — so its shape is a lasting contract, like the stored data ([ADR P-0009](P-0009-song-storage.md)).

Forces:

- One import for every kind of file: the user should not need to know what made the file.
- A setlist shared with another device must bring its songs.
- Other apps read ChordPro (`.cho`), but ChordPro has no setlists, no notation and no ids, so it cannot carry a backup.
- No runtime dependency ([ARCHITECTURE.md](../../../ARCHITECTURE.md)); the reader lives in the pure `domain` layer.

## Options considered

1. **Our own JSON file for everything** (recommended) — one reader, every field of the app kept (ids, notation, times), so a re-import can tell the same song from another version. Readable by people and other programs. Not understood by other song apps.
2. **ChordPro for songs, JSON for setlists and backups** — other apps can read single songs, but two formats to read and check, and a ChordPro song loses the notation, the times and the id (a re-import cannot match it).
3. **A zip of files** — closest to a "folder of songs", but needs a zip library (a dependency) or our own zip code.

## Decision

Option 1. Exporting one song as ChordPro or plain text for other apps may come later as an extra export (inbox); the app does not read such files back.

The file is UTF-8 JSON, extension `.json`:

```json
{
  "app": "setlist",
  "jsonVersion": 1,
  "exportedAt": "2026-11-30T18:04:00.000Z",
  "songs": [
    { "id": "…", "title": "…", "artist": "…", "key": "G", "format": "chordpro", "notation": "german",
      "text": "…", "source": "akordy.sk", "importedAt": "2026-11-01",
      "createdAt": "2026-11-28T09:30:00.000Z", "updatedAt": "2026-11-29T10:00:00.000Z" }
  ],
  "setlists": [
    { "id": "…", "name": "Friday gig", "songIds": ["…"],
      "createdAt": "2026-11-29T12:00:00.000Z", "updatedAt": "2026-11-29T12:30:00.000Z" }
  ]
}
```

- `app: "setlist"` marks a Setlist file. `jsonVersion` is a whole number; this ADR defines version 1. Amended by [ADR P-0015](P-0015-data-versions-and-their-names.md) (CEO, 2026-12-16): the field was called `fileVersion` before; files with the old name are no longer read.
- Songs and setlists have the fields of the stored records (`Song` and `Setlist` types), checked on import exactly as records read from storage. `source` and `importedAt` are left out when a song has none.
- Readers ignore fields they do not know, so a later version may add optional fields without raising `jsonVersion`. A change that an older reader would read wrongly (a field renamed, its meaning changed) raises `jsonVersion`; the app refuses a file with a version higher than it knows and asks the user to update.
- Limits on import: 20 MB, 5000 songs, 1000 setlists.

## Consequences

- One reader and writer in `domain/library-file.js`; the import, every export and a later importer use it.
- Every later version of the app must read version 1 files (a test with a fixed version 1 file guards it).
- Changing the stored shape of a song or setlist (`dbVersion`) means deciding what the file does: usually nothing (extra fields are ignored) or a new `jsonVersion` with a reader for both.
- Files contain the user's songs in plain text; they are as private as the place the user sends them to.
