# Bona Fide Wines — design (copy of the live theme)

Live site: https://belmonte-bona-fide.vercel.app/
Prototype: https://degree-as.github.io/Belmonte-Designs/bona-fide/
Design system: https://degree-as.github.io/Belmonte-Designs/bona-fide/design-system.html

Bona Fide is already a theme in the belmonte app. Unlike the other brands here, this prototype is not a proposal: it
copies the live theme and content (November 2026) so design changes can be tried locally before they go into the app.

## Sources

- **Styles:** the live app's stylesheet: colours (`--color-deep-purple` `#400845`, `--color-orange` `#F96339`), the
  `[data-domain="bona-fide"]` type scale, and the two typefaces `bona` and `global`. The fonts are the app's own files,
  loaded from the live app (served with `Access-Control-Allow-Origin: *`), not copied into this public repo.
- **Content:** Belmonte's public Crystallize catalogue API, tenant `belmonte`, language `no`: `/bona-fide` (home
  blocks, layout, team, contact, About) and the 158 producers in `/bbg/producers` published to Bona Fide (117 with hero,
  intro, story and attributes). Images are linked from `media.crystallize.com`.
- **Products:** the live site lists no wines yet. The prototype shows 17 real wines from nine Bona Fide producers as
  listed at Vinmonopolet (name, number, price, volume, alcohol, sugar, taste values, photo).
- **Logos:** the BONA FIDE WINES wordmark and the BBG group mark, taken from the live footer SVGs and recoloured
  (`assets/wordmark-*.svg`, `assets/belmonte-group-logo-*.svg`).

`tools/` holds the scripts that build `assets/brand.js` from these sources; see `tools/README.md`.

## Pages

| Route | Live page | Notes |
|---|---|---|
| `#home` | `/` | banner-gallery (purple hero, wordmark), centred intro, newsletter, producer list (50), single image |
| `#producers` | `/producers` | search + country select, rows sorted by country then name, descending (as live) |
| `#pr.<slug>` | `/producers/<slug>` | name + "Alle viner", hero, intro, attribute boxes, story (image + paragraph per item) |
| `#a.about` | `/about` | About is an article: title, subtitle, intro, two rich texts, group image; no cover |
| `#team` | `/team` | four framed tiles with bios |
| `#contact` | `/contact` | centred intro, the four tiles, "Team" link |
| `#articles` | `/articles` | "Nyheter" is empty on the live site; the prototype lists the About article |
| `#products`, `#p.<slug>` | — | not on the live site; Vinmonopolet wines in the Bona Fide style |

## Components

| App component | Bona Fide styling |
|---|---|
| `layout/header` | White, deep purple artwork; group mark + "en del av Belmonte Beverage Group"; wordmark centred (hidden on home); "Produsenter" + "MENY" |
| `HeaderDialog` | Deep purple, white group mark, "LUKK", centred orange links in a wrapping row |
| `layout/footer` | Deep purple, no links (none in the CMS); orange group mark, wordmark, copyright |
| `blocks/banner-gallery` | Full-width purple ("Brand" background), title top left in white, intro bottom right in orange, wordmark large in the middle (no images in the CMS) |
| `blocks/intro` | `textAlignment: Center`: one centred column, large `bona` lead with a bold run |
| `blocks/newsletter` | Grey panel, centred title, stacked checkboxes, underline e-mail field |
| `blocks/producer-list` | Names inline in `bona`, no separators; outlined "PRODUSENTER" pill |
| `SingleProducer` | No rules or hover image; name, country, district right |
| `ProducerDetail` | Name left, "ALLE VINER ↓" right, `#Country \| #District`, hero, indented intro, adjacent framed attribute boxes (label above value), story rows |
| `TeamMemberTile` | 2px black frame, black-and-white portrait, name and role in `bona`, bio, underlined contact |
| `ArticleTitle` (About) | Left aligned, large title, small subtitle |
| `ProductTile`, `ProductDetail` | Framed white cards, Vinmonopolet photos, purple pill to Vinmonopolet (prototype only) |

## Engine options used (see `CLAUDE.md`)

`ui` (Norwegian labels), `menu` and `footerLinks` (layout links), `producerList.max`, producer `story[]` with images
and `facts`, `introHtml`, `teamTileBio`, article `cover: false`, intro `leadHtml` and `layout: "center"`, `tasteMeters`.
These mirror what the app already renders for Bona Fide; none is a proposed new CMS field.

## Known differences from the live site

- Interface labels follow the app's Norwegian wording where it was visible; a few (product page, filters) are our
  translations.
- Producers without a hero image show a placeholder illustration.
- The live producer list loads 50 at a time; the prototype shows all 158.
