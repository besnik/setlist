# Icons

App icon (product spec [install-offline.md](../../../docs/product/specs/install-offline.md#app-icon-and-install), chosen in T-280): a guitar pick with a setlist in it, off-white on a diagonal blend of orange from `#ff7a47` (top left) to `#d64213` (bottom right).

Every file here is made from one of the two sources in [docs/product/design/logo/](../../../docs/product/design/logo/); change the source, then make the files again:

| File | Size | Source | Shape | Used by |
|---|---|---|---|---|
| `icon-192.png` | 192 × 192 | `logo.svg` | rounded corners | browsers, Windows (manifest, `purpose: any`), the About screen |
| `icon-512.png` | 512 × 512 | `logo.svg` | rounded corners | browsers, Windows (manifest, `purpose: any`) |
| `icon-maskable-512.png` | 512 × 512 | `logo.svg` | full bleed square | Android, which cuts its own shape (manifest, `purpose: maskable`) |
| `apple-touch-icon-180.png` | 180 × 180 | `logo.svg` | full bleed square | iPhone home screen, which rounds the corners itself (the HTML pages) |
| `favicon-48.png` | 48 × 48 | `logo-small.svg` | rounded corners | the browser tab (the HTML pages) |

- `logo.svg` (full bleed) keeps the whole drawing inside the central 80 % circle, the safe zone of a maskable icon, so one source serves every shape.
- `logo-small.svg` is the simpler drawing for small sizes: a thicker outline, three lines, no shadow, almost to the edge. It has its rounded corners already.

Made by showing the source in Chromium at four times the size of the file (corner radius 22 % on the rounded ones), saving a screenshot with a transparent background and scaling it down.
Tokens: [design guidelines](../../../docs/product/design/guidelines.md).
