# Core Beverages — design (proposal)

Live prototype: https://degree-as.github.io/Belmonte-Designs/core/
Design system: https://degree-as.github.io/Belmonte-Designs/core/design-system.html

Core is a new theme for the belmonte frontend. Like Bottinor and Provenance, the prototype uses **only components
that already exist in the app**: implementing it means adding a `core` entry to the theme style maps.

Source material: the logo package (PNG exports and `Logo Core Beverages.ai`) and, from the review on 2026-11-04, the
client's producer list with descriptions, the company text and the bios of the two main contacts. No colours or
typefaces were specified. **Ink `#0B0F0F` and Mist `#E0E1D8` are the colours used in the logo files**; the other
colours and the typefaces are proposals.

**Core sells spirits, not wine** (client, 2026-11-04). The wine-list positioning below was replaced in that review;
see "Review 2026-11-04".

## Files

| File | What it is |
|---|---|
| `design-system.html` | Design system page: logo, colours with live contrast ratios, typography, shapes, icons, component previews |
| `index.html` | Prototype entry, same routes as the other brands; `?dev` turns on the dev view |
| `assets/tokens.css`, `design-tokens.json` | Tokens (CSS custom properties and JSON) |
| `assets/core.css` | Theme: shared component base + a "Core variants" section per component |
| `assets/brand.js` | Content and sample data (home and article as CMS block lists) |
| `assets/full-*`, `wordmark-*`, `monogram-*` | Logo cut from the transparent PNG: full logo, CORE BEVERAGES wordmark and CB monogram, in Ink and Mist |
| `logos/` | Supplied PNG exports, renamed and resized to 1600 px |

## Proposed direction

- **Positioning (client text):** a curated portfolio of spirits "with a soul and a clear origin", from heritage houses
  to independent craft producers, for the Norwegian trade and Vinmonopolet.
- **Palette:** Mist page ground, Ink for the header (dark on every page), footer, menu and dark bands. Chalk for cards,
  Graphite as a second dark, Slate for secondary text. **Amber `#D4882B`** is the single accent, used for rules,
  underlines and the one call to action per page; it is never used for text on light backgrounds.
- **Type:** Archivo semi-expanded (width 112%) for headings and labels, echoing the wide CORE wordmark; labels are
  uppercase with wide tracking like BEVERAGES. Hanken Grotesk for body and UI.
- **Shape:** square corners and 1 px Ink frames around tiles, counters, filters and the product section.

## Components

Every row is a `core` entry in an existing `*.styles.ts` map, choosing among styles other themes already use.

| App component | Core styling | Precedent |
|---|---|---|
| `layout/header` + `LogoRenderer` | Ink header on every page, group logo + "part of…" left, Mist wordmark centred | CMS header colour Black |
| `HeaderDialog` | Ink, Mist links in Archivo, Amber on hover | — |
| `layout/footer` | Ink, Archivo primary links | default footer |
| `ThemedLink` | Uppercase 12 px, Amber underline, bold arrow | new arrow SVG |
| `blocks/banner` | Centred title, deep Ink overlay; home hero image is the Graphite landscape with agave fields (`assets/hero-landscape.svg`) | default |
| `blocks/intro` | Default left layout, Amber bar before the label | default |
| `blocks/rich-text`, `blocks/quote` | Upright Archivo quotes with Amber rule | — |
| `blocks/producer-list` | Box outline on hover instead of underline | pinnacle |
| `blocks/counter` | Adjacent framed counters | bona-fide / pinnacle |
| `blocks/newsletter` | Ink panel, Amber action | — |
| `ProductTile` | Framed Chalk card, Ink frame on hover | pinnacle |
| Products page | Framed filter accordion, open/hover state inverted to Ink, Ink filter tags | pinnacle / bona-fide |
| `ProductDetail` | Image left, **framed section with internal rules**, Amber Vinmonopolet button; default section order | magma layout + pinnacle frame |
| `AboutProducer` | Ink band, Amber label | magma |
| `SingleProducer` | Row inverts to Ink on hover, **no hover image** (client 2026-11-04) | provenance |
| `blocks/employee` | Main contacts as alternating rows (picture left, then right), then the sales team as tiles | bottinor |
| `ContactView` | Main contacts first, then the sales team, as two labelled groups | — |
| `ArticleTile` | Framed card, ruled title | pinnacle / bona-fide |
| `TeamMemberTile` | Framed tile, image ruled off | pinnacle |

## Code registration needed besides style maps

Same as any new theme: `ThemeKey` + `THEME_KEYS`, hostname in `theme-resolver.ts`, fonts in `src/fonts/index.ts`,
a `[data-domain="core"]` block in `globals.css`, the brand SVG in `brand-renderer.tsx`, the arrow in
`themed-actions-elements.tsx`, `core` in the group-logo branch of `logo-renderer.tsx`, entries in the
`Record<ThemeKey, …>` maps (cookie consent, GA, draft bar), and `domainOrder` in `TeamsView`.
In Crystallize: a `/core` folder (home, layout, articles, team, contact) and a `publishInDomains_Core` field on producers.

## Open questions for the client

- Brand colours and typefaces: everything except Ink and Mist is a proposal. In the review the client liked the
  black-and-white look with one colour that lights up the front page (Amber today).
- Only PNG logos were supplied; vector artwork is needed.
- All website copy will be rewritten by the client (English first; Norwegian/English to be decided). The home copy is
  written from the client's company text; articles and the sales team are samples.
- Spelling of Sabrina's surname: the client's bio text has "Spinicic-Stuvland", Degree has "Spincic-Stuvland" (used).
- Simon's surname: "Pizonni" (client's text) or "Pizzoni" (Belmonte's team page, used)?
- Prices for Brother's Bond (two products) and Salmari 300 cl, which are not at Vinmonopolet.

## Review 2026-10-27

Core was not discussed in the review (time ran out). In the meeting the group said all three new sites should start
from the Magma home layout.

## Review 2026-11-04 (Tor Arne Fuglestveit, Sabrina Spincic-Stuvland, Degree)

Agreed in the meeting and built in the prototype:

- **Core sells spirits, not wine.** Copy, products, producers, articles and placeholder art were changed to spirits.
- Producers: the 15 from the client's list, with the client's English descriptions. Key facts on the producer page
  are Founded, Based in and Known for (producer `attributes.properties`).
- Products: real products of these producers as listed at Vinmonopolet (name, number, price, volume, alcohol and
  photo, checked 2026-11-04), one or two per producer. Brother's Bond is not at Vinmonopolet and keeps the drawn
  bottle (the agreed fallback). The full list comes from the client.
- Home hero: title **"Quality at the heart of everything we do."** (from Sabrina by email after the meeting, "Core —
  quality at the heart of everything we do."; the logo above supplies "Core"), intro "Spirits with a soul and a clear
  origin, curated by people who know the trade." (proposal). Image: the original Graphite landscape with **agave
  fields instead of vine rows** ("perfekt"). Busier options (back bar, apothecary shelves, botanical plates, photos
  around the title) were tried and dropped as "too much".
- No cognac in Core's own copy.
- Team: Tor Arne Fuglestveit (Portfolio Director) and Sabrina Spincic-Stuvland (Managing Director) first, with
  bios, alternating left and right; then the sales team as tiles with email and phone only, and "Meet the team".
  The contact page shows the same two groups.
- News stays: mostly new agencies (producers) and Vinmonopolet tenders. Newsletter stays.
- Producers page: no hover image.
- **No links to producers' websites** (alcohol law: links and QR codes to producers count as advertising; the client
  had them before and removed them).

Needs app/CMS work (shown in the dev view as "NEW FIELD"):

- `employees`: choose which employee, picture on the right, several employees as tiles plus a team link.
- Contact page: the employee list in labelled groups (main contacts, sales team).
- Product taste profile: the app's meters are the wine ones (Tannins, Oak…); spirits need their own dimensions.

Data and next steps:

- The client sends a Word document with screenshots and comments, producer images in one folder per producer
  ("Bilde 1" for the hero, "Bilde 2" etc. for story images; producers with several brands can have more, one story
  section per brand) and the product list.
- Core is not yet its own company in the ERP (F&O); its products are under Belmonte Wine for You until Core has its
  approvals. Until then Degree loads the products into Crystallize manually (with AI); about 50 more come in the new
  year. Product photos come from Vinmonopolet by product number.
- The sales team's details are on Belmonte's website (in Norwegian).

## Content update 2026-11-10 (client's product list and producer photos)

- **Products:** the 49 products of the client's "products for web" list replace the sample selection. Name, type,
  price, volume, alcohol, sugar, ingredients, taste values, description and pairing come from Vinmonopolet by product
  number (translated to English); photos are Vinmonopolet's. Mathilde is Maison Ferrand, Seven Keys and Razel's are
  Perola, Suro and Fontbonne are Gabriel Boudier, Zafiro and the sherries are Williams & Humbert (as Vinmonopolet
  lists them). Not at Vinmonopolet: Brother's Bond (both, "January" in the list) and Salmari 300 cl. Their packshots,
  mash bills and descriptions come from brothersbondbourbon.com and a retailer listing of the Salmari 3 L XL
  bottle; price, taste values and serves are samples. WhistlePig has no product in the list, so its page has no product section.
- Vinmonopolet gives two or three taste values per spirit (Fylde, Friskhet, Sødme, Fat, Krydder/Urt, Frukt, Røyk);
  they are mapped onto the app's wine meters and the others are 0. Some values look odd for the style (Pando Fino and
  Manzanilla have sweetness 8 at under 3 g/l sugar); they are shown as Vinmonopolet has them. Barsol Pisco
  Quebranta has none (sample values).
- **Producer photos:** hero and story image from the client's folders (resized for the web in `assets/photos/`). Alias
  Smith and Henkell-Freixenet only sent logos besides one photo, so their story image is still the illustration. The
  producer page has one hero and one story image (`producer.hero`, `story[0].firstImage`); more photos per producer
  need more story sections in the CMS. Logos and the "Stemningsbilder" mood photos are not used yet.
- **News:** the client's nine articles replace the samples, title and text as supplied (no subtitles; "Ian Somerhalder,
  Paul Wesley and Brother's Bond" is a heading in the Brother's Bond Bourbon article). Each article has its own body
  (article `blocks[]`, one rich text); covers are producer photos, Tenders keeps an illustration. The Takamaka text
  says twice that the swimming pool cooled the condenser (second and third paragraphs); left as supplied.
- **Team:** Stein-Erik Helverschou-Treverket (CEO) and Simon Pizzoni (Brand Director) added after Tor Arne and Sabrina
  on home (alternating rows), the team page and the contact page. Bios from the client; all four portraits from
  belmonte.vercel.app/team. The client wrote "Pizonni"; Belmonte's team page has "Pizzoni" (used).

## Proposed 2026-12: Tenders (Sabrina's tender hub)

Sabrina built a tender hub prototype with ChatGPT (core-wine-tender-hub, a `chatgpt.site` page) and asked for it as a
tab on the Core site, with an email to Core when a producer applies and the tenders editable by Core. Her prototype
keeps tenders and applications only in the visitor's browser and "applies" by opening an email draft, so it cannot be
used as it is. The Core prototype now shows the full version, with her four sample tenders:

- **Tenders tab** in the header, menu and footer (`#tenders`): intro, search, category filter, tender cards (category,
  reference, title, region · country, vintage, deadline, status "Open" / "n days left" / "Closed"). Open tenders
  first by deadline; closed ones after, dimmed.
- **Tender page** (`#t.<slug>`): reference, title, key facts (vintage, max sugar, deadline, status), requirements,
  required documents, evaluation rules, and the application form: producer, contact person, email, phone, wine,
  country, region, vintage, sugar, ex-cellar price (EUR), available bottles, technical sheet upload, notes, consent.
  After the deadline the form is replaced by "This tender is closed".
- **On submit** the prototype shows the confirmation and, in a dashed prototype-only box, the email the app would
  send (to Core, with a receipt copy to the producer).

This is new structure, so it needs app and CMS work before it can go live (the dev view labels it "NEW"):

- **Crystallize:** a `tenders` folder shape under `/core` (title, intro module, notify email) and a `tender` shape
  (reference, title, category, country, region, vintage, max sugar, deadline, deadline label, requirements,
  documents, rules as rich text). Core creates and edits tenders there and publishes them; tenders past their
  deadline close automatically.
- **App:** a tenders view and a tender view (styled per theme), and the application form: a server action that
  validates, emails the application with the attachments to the tender's notify address and a receipt to the
  producer, with spam protection (honeypot field, rate limit, Turnstile if needed). Needs an email sending service.
- **Privacy:** applications hold personal data; the consent line should link to Core's privacy policy, and the app
  should not store applications beyond the email unless Core wants an application list (could be added later).
- Open questions for Core: who receives the email (one address, or per tender), whether applications should also be
  listed somewhere for Core, and whether the tab should be in Norwegian or English.

## Proposed 2026-12: Core Studio (a light content tool for Core)

Sabrina wants to post news herself, update tenders and get applications, without working in the Crystallize
backend. `studio.html` is a prototype of a small content tool in Core's own look, built on the content model that
`/core` already uses in Crystallize (checked in the catalogue, 2026-12-01: layout, contact, team with 16 employees,
9 articles, front page blocks; producers and products in `/bbg/producers`).

| Studio screen | Crystallize source | What Core can do |
|---|---|---|
| Overview | — | New applications, open tenders, shortcuts |
| News | `/core/articles › article` (title, subtitle, thumbnail, blocks › rich-text-module) | Write, publish, unpublish, delete |
| Tenders | `/core/tenders › tender` (**new shapes**, see Tenders above) | Create, publish, close by deadline; notify address and page intro |
| Applications | **new**: from the tender form | Read, set status, reply by email, export CSV |
| Front page | `/core › blocks` | Edit texts of each section, change the order |
| Team | `/core/team › employee` | Add, edit, remove, reorder; mark main contacts |
| Contact page | `/core/contact` (intro-module, employee-list) | Edit texts |
| Menu & links | `/core/layout` (header-links, menu-links, footer-links) | Add, rename, reorder links, e.g. "Vinmonopolet tender submission" |
| Producers | `/bbg/producers › producer` | Hero image and intro (title and country from D365, locked) |
| Products | `default-product` | Short description and food pairing (name, price, alcohol, Vinmonopolet number from D365, locked) |

"Show Crystallize mapping" in the Studio sidebar shows the shape and component behind every screen and field.

**In the prototype** edits are saved in the browser (localStorage) and `assets/cms-overrides.js` applies them to
the prototype site in the same browser, so a published news item or tender appears on the site, and an application
sent on the site appears in the Studio inbox. "Reset prototype data" clears it.

**To build it in the app:**

- A `/studio` route in the belmonte app, signed in (Core's Microsoft accounts or e-mail links), limited to the Core
  domain.
- Saving writes to Crystallize through the Core API: `updateComponent` per field (never `components` arrays, which
  replace everything), images uploaded and registered first, then `publishItem`. Drafts stay unpublished.
- ERP-owned fields stay read-only (D365 overwrites them). Producers are shared by all sites; Studio edits only the
  editor-owned fields.
- Tenders and applications need the new shapes and the form endpoint described under Tenders.
- Rough size: the tenders feature plus Studio is a few weeks of development, not days; Studio can start with News and
  Tenders (what Sabrina asked for) and grow.

Sabrina's requests that this covers (emails, Nov–Dec 2026): post news herself; a menu tab "Vinmonopoly Tender
Submission" (Studio → Menu & links adds it as "Vinmonopolet tender submission"); a tender page where producers apply
and Core gets an email; updating tenders when Vinmonopolet publishes them. Still open: access to the domain
corebeverages.no, which she asked about.
