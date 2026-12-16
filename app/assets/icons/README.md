# Icons

App icon (product spec [install-offline.md](../../../docs/product/specs/install-offline.md#app-icon-and-install), chosen in T-155): a white "S" in Bricolage Grotesque 700 with a soft shadow (black, 18 %), on a diagonal blend of orange from `#ff7a4d` (top left) to `#d23f10` (bottom right), centered, well inside the central 80 % circle (the maskable one has the letter at 90 % of its size).

| File | Size | Shape | Used by |
|---|---|---|---|
| `icon-192.png` | 192 × 192 | rounded corners | browsers, Windows (manifest, `purpose: any`) |
| `icon-512.png` | 512 × 512 | rounded corners | browsers, Windows (manifest, `purpose: any`) |
| `icon-maskable-512.png` | 512 × 512 | full bleed square | Android, which cuts its own shape (manifest, `purpose: maskable`) |
| `apple-touch-icon-180.png` | 180 × 180 | full bleed square | iPhone home screen, which rounds the corners itself (`index.html`) |

Made by rendering the letter in Chromium (an SVG with the blend and the letter at 66 % of the icon, corner radius 22 % on the rounded ones) and saving a screenshot; the rounded ones have a transparent background.
