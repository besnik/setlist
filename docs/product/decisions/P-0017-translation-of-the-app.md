# P-0017. Translation of the app

- **Status:** proposed
- **Date:** 2026-12-25
- **Decided by:** CEO
- **Area:** product

## Context

The app gets Slovak and Czech ([M310](../../plan/milestones/M310-slovak-and-czech.md)), later perhaps German, Polish, Spanish and others. Today about 600 English texts sit in about 75 files of `ui/` and `domain/`.

What the CEO asked for (2026-12-25): each language kept in one place as keys and values, a unit test that every required text is filled in, English when a translation is missing, and the freedom to leave a text in English on purpose.

What the app sets: no build step and no runtime dependencies ([P-0004](P-0004-tech-stack-and-architecture.md)), offline from the first start, all output escaped, older iPads and iPhones as music stands.

## Options considered

**How the texts are translated**

1. **A small module of our own** (recommended): `t(key, values)` over one dictionary per language. The browser already knows the plural forms (`Intl.PluralRules`) and the dates (`Intl.DateTimeFormat`) of every language. About 100 lines to own and test.
2. **A library** (i18next, FormatJS, Fluent): more features than the app needs (namespaces, nested messages, plugins), a copy of its code to keep in the repository and update, and the first runtime dependency.

**How a dictionary is stored**

| Option | For | Against |
|---|---|---|
| a. **A JavaScript module that holds only keys and values**, `export default { 'songs.title': 'Piesne', … }` (recommended) | Loads in every browser we support, in Node tests without any setup, and offline like every other file; comments for the translator are allowed | Not a format of translation services; a later export to JSON is a few lines |
| b. JSON read with `fetch` | A standard format | No comments; English too arrives only after a request, so a failed one leaves an app without texts; every unit test of a view must load it first |
| c. JSON read with `import … with { type: 'json' }` | A standard format, loaded like code | Needs Safari 17.2: on a device that ends at iOS 16 (iPhone 8 and X, iPad 5th generation) the app would not start at all; no comments |

## Decision

Proposed: **option 1 with a**.

- `ui/texts/en.js` is the source and is always loaded. The dictionary of the chosen language is loaded before the first screen.
- A text missing in the chosen language is shown in English. A dictionary that cannot be loaded means the whole app in English, and a line in the log.
- Texts live only in the `ui` layer. `domain/` and `data/` return codes and values, never sentences.
- A dictionary holds plain text, never HTML. A sentence with a link or bold text has a placeholder, and the view puts the safe piece in.
- A text left in English on purpose is named in a list in the language's file. A unit test fails for a key that is neither translated nor on that list.

## Consequences

- A new language is one file and one row in the list of languages; the tests check it without any change.
- Every new or changed text of the app needs all offered languages in the same pull request. Each further language makes every later change of texts a little more expensive.
- About 600 texts move first, with no change of behavior; the existing tests, which look for the English texts, guard the move.
- The server stays free of languages: it already sends codes. Only the reserved nicknames are shared.
