# P-0012. No screen reader support

- **Status:** accepted
- **Date:** 2026-12-07
- **Decided by:** CEO
- **Area:** product

## Context

Setlist is a tool for musicians who read chords on a phone or tablet, often on stage. The CEO expects that it will never be used with a screen reader (CEO, 2026-12-07). Until now some screens got ARIA work beyond what the platform gives: accessible names and descriptions, roles, `aria-*` states. Each piece costs code, tests and review time, and makes views harder to read. The design lead's prompt already said "no dedicated accessibility work unless the CEO asks", but the code and the architecture did not record it.

## Options considered

1. **Full screen reader support** — correct names, descriptions and states everywhere / more code and tests on every screen for users the app does not have.
2. **No dedicated screen reader work; native HTML and ARIA only where it helps the app work** — simpler views and tests / a screen reader reads the app less well.

## Decision

Option 2. The app has no dedicated screen reader support:

- Build with **native, semantic HTML** (`button`, `a`, `label`, `input`, `fieldset`, `dialog`, headings): it is the simplest code and gives the keyboard, the focus and tap targets for free.
- Add an ARIA attribute **only where it serves the app's own behavior or its tests**: e.g. an icon-only button needs a name so tests can find it (`aria-label`), the button of a dialog names it (`aria-controls`), a button that must keep the keyboard focus while it does nothing (`aria-disabled`), the marked row (`aria-current`).
- No accessible descriptions, live regions, extra roles or other screen-reader-only work, and no tests of it.
- Good defaults still apply: contrast, readable text sizes, big touch targets, the keyboard and the focus outline (design guidelines).

## Consequences

- Views and tests stay simpler; specs and UX sections do not describe screen reader behavior.
- Existing ARIA stays where it is; it is removed only when the code around it changes and it is in the way. No cleanup task.
- E2e tests may find elements by role and visible name, by label text, or by a selector; they do not assert accessible names or descriptions for their own sake.
- If the CEO ever wants screen reader support, this ADR is superseded and it becomes a milestone.
